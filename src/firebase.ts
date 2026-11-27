import { initializeApp, type FirebaseApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaV3Provider, type AppCheck } from "firebase/app-check";
import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceMode,
  type GenerativeModel,
  Schema,
} from "firebase/ai";

export type AppCheckMode = "recaptcha-v3" | "debug";

export interface FirebaseBundle {
  app: FirebaseApp;
  appCheck: AppCheck;
  appCheckMode: AppCheckMode;
  model: GenerativeModel;
  configured: true;
}

export function hasFirebaseConfig(): boolean {
  return Boolean(import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_PROJECT_ID && import.meta.env.VITE_FIREBASE_APP_ID);
}

export const expenseSchema = Schema.object({
  properties: {
    vendor: Schema.string(),
    amount: Schema.number(),
    currency: Schema.string(),
    date: Schema.string(),
    category: Schema.enumString({
      enum: [
        "design",
        "software",
        "travel",
        "meals",
        "contractors",
        "supplies",
        "rent",
        "utilities",
        "marketing",
        "other",
      ],
    }),
    notes: Schema.string(),
    confidence: Schema.number(),
  },
  optionalProperties: ["notes"],
});

let bundle: FirebaseBundle | null = null;
let deviceReady = false;

export function getFirebaseConfig() {
  return {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string,
    appId: import.meta.env.VITE_FIREBASE_APP_ID as string,
  };
}

export function initFirebase(): FirebaseBundle {
  if (bundle) return bundle;
  if (!hasFirebaseConfig()) {
    throw new Error("Firebase config is missing. Add VITE_FIREBASE_* keys and rebuild.");
  }

  const app = initializeApp(getFirebaseConfig());

  // App Check is required for Firebase AI Logic. Official hackathon rules
  // accept debug tokens. A production reCAPTCHA v3 site key is used only
  // when VITE_FIREBASE_APPCHECK_SITE_KEY is set. Do not ship a reusable
  // debug token in the public bundle.
  const siteKey = (import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY as string | undefined)?.trim();
  let appCheckMode: AppCheckMode;
  if (siteKey) {
    appCheckMode = "recaptcha-v3";
  } else {
    appCheckMode = "debug";
    // Official web debug path: set this before initializeAppCheck().
    // @ts-expect-error debug flag is a supported Firebase App Check hook
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }

  const appCheck = initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(siteKey || "unused-debug-mode"),
    isTokenAutoRefreshEnabled: true,
  });

  const ai = getAI(app, { backend: new GoogleAIBackend() });
  const model = getGenerativeModel(ai, {
    mode: InferenceMode.PREFER_ON_DEVICE,
    inCloudParams: {
      model: "gemini-3.5-flash-lite",
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: expenseSchema,
        temperature: 0.2,
      },
    },
    onDeviceParams: {
      createOptions: {
        expectedInputs: [
          { type: "text", languages: ["en"] },
          { type: "image" },
        ],
        expectedOutputs: [{ type: "text", languages: ["en"] }],
        initialPrompts: [
          {
            role: "system",
            content: [
              {
                type: "text",
                value:
                  "You extract bookkeeping entries from short notes or receipt photos. Reply with JSON only. Prefer the user's local currency if it is mentioned; otherwise use the currency symbol or ISO code in the input. Indonesian amounts may use dots as thousands separators (1.499.000 means 1499000). Categories must be one of: design, software, travel, meals, contractors, supplies, rent, utilities, marketing, other. Dates must be YYYY-MM-DD. Amounts are numbers, not strings. confidence is 0 to 1.",
              },
            ],
          },
        ],
      },
    },
  });

  bundle = { app, appCheck, appCheckMode, model, configured: true };
  return bundle;
}

export function getAppCheckMode(): AppCheckMode | "unconfigured" {
  if (!hasFirebaseConfig()) return "unconfigured";
  return initFirebase().appCheckMode;
}

export async function ensureOnDevice(model: GenerativeModel): Promise<void> {
  if (deviceReady) return;
  await model.initializeDeviceModel();
  deviceReady = true;
}

export async function probeOnDeviceAvailability(): Promise<"available" | "unavailable" | "unknown"> {
  try {
    const LM = (globalThis as unknown as { LanguageModel?: { availability?: () => Promise<string> } }).LanguageModel;
    if (!LM?.availability) return "unavailable";
    const status = await LM.availability();
    return status === "available" ? "available" : "unavailable";
  } catch {
    return "unknown";
  }
}
