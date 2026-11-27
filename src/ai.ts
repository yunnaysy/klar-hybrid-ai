import type { Draft, InferenceSource } from "./types";
import { isCategory } from "./types";
import { ensureOnDevice, initFirebase } from "./firebase";

const SYSTEM = `Extract a single bookkeeping entry from the user's note or receipt.
Return JSON only, no markdown, with this shape:
{
  "vendor": string,
  "amount": number,
  "currency": string,
  "date": "YYYY-MM-DD",
  "category": "design" | "software" | "travel" | "meals" | "contractors" | "supplies" | "rent" | "utilities" | "marketing" | "other",
  "notes": string,
  "confidence": number
}
Rules:
- amount is the total paid, not tax alone.
- If the date is missing, use today's date: {today}.
- If currency is missing, use {currency}.
- Indonesian amounts may use dots as thousands separators (1.499.000 means 1499000), not a decimal.
- Keep notes short. Do not invent a vendor; use "Unknown" if you cannot read one.
- confidence is between 0 and 1.`;

export async function extractEntry(input: {
  text: string;
  image?: { mimeType: "image/jpeg" | "image/png"; data: string };
  defaultCurrency: string;
}): Promise<{ draft: Draft; source: InferenceSource; raw: string }> {
  const { model } = initFirebase();
  // Chrome requires initializeDeviceModel() after a user gesture.
  await ensureOnDevice(model);

  const prompt = SYSTEM.replace("{today}", todayIso()).replace("{currency}", input.defaultCurrency);
  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
    { text: `${prompt}\n\nUser input:\n${input.text || "(see attached receipt image)"}` },
  ];
  if (input.image) {
    parts.push({ inlineData: { mimeType: input.image.mimeType, data: input.image.data } });
  }

  const result = await model.generateContent(parts);
  const raw = result.response.text();
  const reported = (result.response as { inferenceSource?: string }).inferenceSource;
  // Chrome without Gemini Nano will not report ON_DEVICE. If the SDK omits the
  // field after a successful response, treat it as a cloud fallback rather than
  // leaving the source unknown.
  const source: InferenceSource =
    reported === "ON_DEVICE" || reported === "IN_CLOUD" ? reported : "IN_CLOUD";
  return { draft: parseDraft(raw, input.defaultCurrency), source, raw };
}

export function parseDraft(raw: string, defaultCurrency: string): Draft {
  const json = raw.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  const start = json.indexOf("{");
  const end = json.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("The model did not return JSON.");
  const data = JSON.parse(json.slice(start, end + 1)) as Record<string, unknown>;

  const amount = Number(data.amount);
  if (!Number.isFinite(amount) || amount < 0) throw new Error("The model returned an invalid amount.");

  const category = String(data.category ?? "other");
  return {
    vendor: String(data.vendor ?? "Unknown").trim() || "Unknown",
    amount,
    currency: String(data.currency ?? defaultCurrency).trim().toUpperCase() || defaultCurrency,
    date: normalizeDate(String(data.date ?? todayIso())),
    category: isCategory(category) ? category : "other",
    notes: String(data.notes ?? "").trim(),
    confidence: clamp(Number(data.confidence ?? 0.5)),
  };
}

function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function normalizeDate(value: string): string {
  const match = value.match(/(\d{4}-\d{2}-\d{2})/);
  return match?.[1] ?? todayIso();
}

function clamp(value: number): number {
  if (!Number.isFinite(value)) return 0.5;
  return Math.min(1, Math.max(0, value));
}

export function fileToInline(file: File): Promise<{ mimeType: "image/jpeg" | "image/png"; data: string }> {
  const mime = file.type === "image/png" ? "image/png" : "image/jpeg";
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the image."));
    reader.onload = () => {
      const result = String(reader.result ?? "");
      const data = result.includes(",") ? result.split(",")[1] : result;
      resolve({ mimeType: mime, data });
    };
    reader.readAsDataURL(file);
  });
}
