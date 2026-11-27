import type { Entry } from "./types";

const KEY = "klar.entries.v1";

export function loadEntries(): Entry[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Entry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveEntries(entries: Entry[]): void {
  localStorage.setItem(KEY, JSON.stringify(entries));
}

export function uid(): string {
  return crypto.randomUUID();
}

export function monthKey(date: string): string {
  return date.slice(0, 7);
}

export function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function exportCsv(entries: Entry[]): string {
  const header = [
    "date",
    "vendor",
    "amount",
    "currency",
    "category",
    "notes",
    "source",
    "confidence",
  ];
  const rows = entries.map((entry) =>
    [
      entry.date,
      csv(entry.vendor),
      entry.amount,
      entry.currency,
      entry.category,
      csv(entry.notes),
      entry.source,
      entry.confidence,
    ].join(","),
  );
  return [header.join(","), ...rows].join("\n");
}

function csv(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replaceAll('"', '""')}"`;
  return value;
}
