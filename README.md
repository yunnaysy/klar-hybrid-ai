# Klar

Private books that think on your device.

Klar is a privacy-first ledger for freelancers and small studios, built for the [#BuildHybridAI 2026](https://firebasehybridaihackathon.devpost.com/) hackathon. It uses [Firebase AI Logic hybrid inference](https://firebase.google.com/docs/ai-logic/hybrid/web/get-started): short notes and JPEG/PNG receipts are read with Gemini Nano on Chrome when the on-device model is available, and fall back to a cloud Gemini model only when they are not. Every saved entry shows whether it was read **on-device** or with a **cloud fallback**. Entries themselves are stored in the browser, not in Firestore.

## Why this exists

Freelancers already photograph receipts and type messy notes. Sending every amount to a cloud model is unnecessary when Chrome can classify a short note locally. Klar keeps the everyday path on-device for privacy, speed, and zero inference cost, and keeps a cloud path so the product still works on machines that have not downloaded Gemini Nano yet.

## Features

- Capture a typed note or a JPEG/PNG receipt
- Structured extraction: vendor, amount, currency, date, category, confidence
- Visible on-device / cloud source badge after every read
- Monthly ledger, category insights, and CSV export
- Local-only storage; default currency is IDR and can be changed
- Firebase App Check hook (debug token on localhost; reCAPTCHA v3 site key in production, when configured)

## Stack

- Vite 7, TypeScript, Firebase JS SDK 12.6+ (`getGenerativeModel` with `InferenceMode.PREFER_ON_DEVICE`)
- Chrome Prompt API via Firebase AI Logic for on-device inference (Chrome 139+ desktop)
- Cloud fallback: `gemini-3.5-flash-lite` through the Gemini Developer API
- Firebase project: `klar-hybrid-ai-2026` (Spark / no billing), web app registered, AI Logic enabled

## Setup

1. Use Chrome 139 or later on desktop.
2. Enable `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` and restart Chrome.
3. Optionally pre-download the on-device model in DevTools:

```js
await LanguageModel.create();
```

4. Copy `.env.example` to `.env` and fill in the Firebase web config for project `klar-hybrid-ai-2026` (from the Firebase console, or `firebase apps:sdkconfig WEB`).
5. For local development, initialize App Check in debug mode and register the debug token printed in the console. For production, add a reCAPTCHA v3 site key as `VITE_FIREBASE_APPCHECK_SITE_KEY` and add your hosting domain in App Check and authorized domains.
6. Install and run:

```bash
npm install
npm run dev
```

Production build: `npm run build`. Preview: `npm run preview`.

The public demo is at [klar-hybrid-ai.vercel.app](https://klar-hybrid-ai.vercel.app).

## Honest limits

- On-device inference only runs in Chrome 139+ on desktop with the Prompt API flag enabled and Gemini Nano downloaded. Other browsers fall back to the cloud path, or fail if App Check is enforced and no token is present.
- Production App Check with reCAPTCHA v3 still needs a site key and domain registration in the Firebase console. Until that click is done, some cloud calls may be rejected.
- Entries are stored in `localStorage` only. There is no account sync and no Firestore write of amounts.
- This app is a bookkeeping helper, not tax advice and not a certified accounting product.

## Hackathon submission notes

- Platform category: **Best Web/Chrome App** (and eligible for the Grand Prize).
- The repository is public with this Apache-2.0 `LICENSE` visible on GitHub.
- Judges should open the hosted app in Chrome desktop, enable the Prompt API flag, and capture at least one note. The source badge must change to On-device or Cloud fallback.
- A demo video (≤ 3 minutes, public YouTube, English or English subtitles) is required. The file is `video/demo.mp4`.
- Devpost paste draft: [`submission/DEVPOST-DRAFT.md`](submission/DEVPOST-DRAFT.md)
- ChatGPT critique prompt: [`submission/CHATGPT-CRITIQUE-PROMPT.md`](submission/CHATGPT-CRITIQUE-PROMPT.md)

## License

Apache License 2.0.
