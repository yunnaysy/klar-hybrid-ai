# Klar

A private-first ledger. AI where it belongs.

Klar is a bookkeeping assistant for freelancers and small studios, built for the [#BuildHybridAI 2026](https://firebasehybridaihackathon.devpost.com/) hackathon. It uses [Firebase AI Logic hybrid inference](https://firebase.google.com/docs/ai-logic/hybrid/web/get-started): short notes and JPEG/PNG receipts are read with Gemini Nano on Chrome when the on-device model is available, and fall back to a cloud Gemini model when they are not. Every extraction shows whether it was read **on-device** or with a **cloud fallback**, using the SDK `inferenceSource`. You review the fields before they are saved. Saved ledger entries stay in the browser, not in Firestore.

**Your saved ledger stays in your browser. When Gemini Nano is available, extraction happens on-device. If it isn't, Klar uses Firebase AI Logic's cloud fallback.**

## Why this exists

Freelancers already photograph receipts and type messy payment notes, then copy the result into a spreadsheet. Sending every amount to a cloud model is unnecessary when Chrome can extract a short note locally — but a chatbot plus a spreadsheet is still a lot of steps. Klar is the workflow around the extraction: review the vendor, amount, currency, date, and category; file a monthly record; see spending by category; export CSV. Hybrid inference is how the read stays on-device when it can, and still works when it cannot.

Klar is not certified accounting or tax software.

## Features

- Capture a typed note or a JPEG/PNG receipt
- Structured extraction: vendor, amount, currency, date, category, confidence
- Editable review before an entry is saved
- Visible on-device / cloud source badge after every read (from SDK `inferenceSource`)
- An in-app notice, plus a confirm step before a receipt image is sent to the cloud fallback
- Monthly spending ledger, category insights, and CSV export
- Local-only storage; default currency is IDR and can be changed
- Firebase App Check is always initialized. This hosted build uses the **debug provider** (`FIREBASE_APPCHECK_DEBUG_TOKEN`) unless a reCAPTCHA v3 site key is supplied as `VITE_FIREBASE_APPCHECK_SITE_KEY`. Official hackathon rules accept debug tokens.

## Stack

- Vite 7, TypeScript, Firebase JS SDK 12.6+ (`getGenerativeModel` with `InferenceMode.PREFER_ON_DEVICE`)
- Chrome Prompt API via Firebase AI Logic for on-device inference (Chrome 139+ desktop)
- Cloud fallback: `gemini-3.5-flash-lite` through the Gemini Developer API
- Firebase project: `klar-hybrid-ai-2026` (Spark / no billing), web app registered, AI Logic enabled

## Setup

1. Use Chrome 139 or later on **desktop**.
2. Enable `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` and restart Chrome.
3. Optionally pre-download the on-device model in DevTools. The download can take several minutes:

```js
await LanguageModel.create();
```

4. Copy `.env.example` to `.env` and fill in the Firebase web config for project `klar-hybrid-ai-2026` (from the Firebase console, or `firebase apps:sdkconfig WEB`).
5. App Check: for local development, the app initializes the **debug provider**. Register the debug token printed in the Chrome console if App Check enforcement is on. For production reCAPTCHA v3, add a site key as `VITE_FIREBASE_APPCHECK_SITE_KEY` and add your hosting domain in App Check and authorized domains.
6. Install and run:

```bash
npm install
npm run dev
```

Production build: `npm run build`. Preview: `npm run preview`.

The public demo is at [klar-hybrid-ai.vercel.app](https://klar-hybrid-ai.vercel.app).

## Honest limits

- On-device inference only runs in Chrome 139+ on desktop with the Prompt API flag enabled and Gemini Nano downloaded and ready. Calling `initializeDeviceModel()` or getting a JSON response does not prove the on-device path. Only `inferenceSource === "ON_DEVICE"` does. Other browsers, or Chrome without Nano, use the cloud fallback (or fail if App Check is enforced and no token is accepted).
- **On-device inference was not demonstrated in the submitted demo video.** The recording machine could not run Gemini Nano (Chrome enterprise policy on the Linux recorder). The video shows a successful **cloud fallback**, honestly badged.
- This hosted build initializes App Check with the **debug provider**, not production reCAPTCHA v3, because a reCAPTCHA site key was not configured in the Firebase console from this environment. Cloud AI Logic calls have succeeded with App Check unenforced. To switch to reCAPTCHA v3, add a site key in [App Check](https://console.firebase.google.com/project/klar-hybrid-ai-2026/appcheck) and rebuild.
- Saved entries are stored in `localStorage` only. There is no account sync and no Firestore write of amounts. A cloud fallback still sends the *input* (the note or receipt) to the cloud model.
- On-device image inputs supported by the SDK are JPEG and PNG. Other formats may cause a cloud fallback or an error.
- JPEG and PNG receipt extraction were tested separately against the hosted app on 28 Nov 2026 (Asia/Jakarta) from this Linux Chrome recorder, where Gemini Nano is unavailable. Both used the cloud fallback, showed the pre-send image notice, and produced a reviewable draft: JPEG receipt → Figma, IDR 1,249,000, 2026-11-18, Design; PNG receipt → Notion, IDR 1,150,000, 2026-11-05, Software. On-device image inference was not demonstrated.

- This app is a bookkeeping helper, not tax advice and not a certified accounting product.

## Hackathon submission notes

- Platform category: **Best Web/Chrome App** (and eligible for the Grand Prize).
- Official submission deadline: **30 Nov 2026, 2:00 P.M. Pacific Time (PST, UTC−8) = 1 Dec 2026, 05:00 Asia/Jakarta (WIB)**.
- The repository is public with this Apache-2.0 `LICENSE` visible on GitHub.
- Judges should open the hosted app in Chrome desktop, enable the Prompt API flag, capture a note, review the extracted fields, and save. The source badge must change to On-device or Cloud fallback, matching `inferenceSource`.
- A demo video (≤ 3 minutes, public YouTube, English or English subtitles) is required. The file is `video/demo.mp4`.
- Devpost paste draft: [`submission/DEVPOST-DRAFT.md`](submission/DEVPOST-DRAFT.md)
- ChatGPT critique and prompt: [`submission/chatgpt-critique.md`](submission/chatgpt-critique.md), [`submission/CHATGPT-CRITIQUE-PROMPT.md`](submission/CHATGPT-CRITIQUE-PROMPT.md)

## License

Apache License 2.0.
