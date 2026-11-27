# Devpost submission draft for Klar (ready to paste; NOT yet submitted)

**Project name:** Klar
**Tagline:** A private-first ledger. AI where it belongs.
**Hackathon:** #BuildHybridAI 2026
**Platform category:** Best Web/Chrome App
**Built with:** Firebase AI Logic hybrid inference (Gemini Nano on-device when available, Gemini Developer API cloud fallback), Firebase App Check (debug provider in this build), Vite, TypeScript
**Deadline (official rules):** 30 Nov 2026, 2:00 P.M. Pacific Time = 1 Dec 2026, 05:00 Asia/Jakarta (WIB)

## Links

- Public repo: https://github.com/yunnaysy/klar-hybrid-ai
- Live app: https://klar-hybrid-ai.vercel.app
- Demo video file: `video/demo.mp4` (YouTube link to be added after upload)

## About the project (text description)

Klar — private-first bookkeeping for freelancers.

Freelancers shouldn't have to turn every receipt and payment note into a manual spreadsheet entry.

Klar turns short transaction notes and JPEG/PNG receipts into structured bookkeeping records: vendor, amount, currency, date, and category. You review those fields before they are saved.

Built with Firebase AI Logic hybrid inference, Klar prefers Gemini Nano on compatible Chrome desktops and falls back to a cloud Gemini model when on-device inference isn't available. Each extraction reports its actual inference source.

Your saved ledger stays in your browser. When Gemini Nano is available, extraction happens on-device. If it isn't, Klar uses Firebase AI Logic's cloud fallback. The app shows this notice in the product, and asks for confirmation before a receipt image is sent to the cloud.

Saved ledger entries stay in the browser, with a monthly spending view, category insights, and CSV export.

Klar brings hybrid AI into an everyday financial workflow, rather than a generic receipt-to-JSON demo: the product is the review, the monthly record, and the export, with local processing when available and a practical fallback when it isn't.

It's a bookkeeping assistant, not certified accounting or tax software.

This is a new project, started on 28 Nov 2026 for #BuildHybridAI.

## How we used Firebase AI Logic

- `getAI` with `GoogleAIBackend` (Gemini Developer API)
- `getGenerativeModel` with `PREFER_ON_DEVICE`
- `initializeDeviceModel()` after a user gesture (the “Read with hybrid AI” click), as required by Chrome
- Structured JSON output for a bookkeeping entry (vendor, amount, currency, date, category, notes, confidence)
- On-device params allow text and image inputs (JPEG/PNG)
- Cloud fallback model: `gemini-3.5-flash-lite`
- The response’s `inferenceSource` is stored on the entry and shown in the UI. If the SDK omits the field after a successful response on this machine, Klar labels it as cloud fallback rather than on-device.
- App Check is always initialized. This hosted build uses the **Firebase App Check debug provider** (`FIREBASE_APPCHECK_DEBUG_TOKEN = true` before `initializeAppCheck`, with `ReCaptchaV3Provider` as the required web provider argument). Official rules accept debug tokens. A production reCAPTCHA v3 site key can be supplied later as `VITE_FIREBASE_APPCHECK_SITE_KEY`.

Other Firebase products: App Check (required for AI Logic). Auth and Firestore are not used for entries, on purpose — saved amounts stay in `localStorage`.

## What judges should do

1. Open https://klar-hybrid-ai.vercel.app in Chrome 139+ on desktop.
2. Enable `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` and restart Chrome if you want the on-device path. Optionally run `await LanguageModel.create()` in DevTools to pre-download Gemini Nano. The download can take several minutes.
3. Go to Capture, enter a note such as `Canva Pro annual, 1.499.000 IDR, paid 12 Nov`, and click **Read with hybrid AI**.
4. Review the extracted fields, then save. Confirm the entry appears in the ledger with an On-device or Cloud fallback badge that matches the actual `inferenceSource`.
5. Optionally drop a JPEG or PNG receipt. If Gemini Nano is not available, confirm the cloud-fallback notice before the image is sent. Try Insights and Export CSV.

If on-device is unavailable, a successful cloud fallback still demonstrates hybrid inference, and the badge will say so. A successful JSON response alone is not proof of on-device inference.

## Honest limits

- The demo video was recorded on a Linux box where Gemini Nano is not available (Chrome enterprise policy). The recording shows the **cloud fallback**, honestly badged. On-device inference was not demonstrated in that video. It is supported on compatible Chrome desktop configurations with the Prompt API flag and a downloaded Gemini Nano model.
- This hosted build initializes App Check with the debug provider, not production reCAPTCHA v3. Cloud AI Logic calls have succeeded with App Check unenforced. Completing production reCAPTCHA or registering a debug token, if enforcement is turned on, is done in the Firebase console: https://console.firebase.google.com/project/klar-hybrid-ai-2026/appcheck
- When cloud fallback runs, the note or receipt image is processed by the cloud model. Only the *saved ledger entry* stays in the browser.
- JPEG and PNG receipts were tested separately on the hosted app from this Linux recorder (Gemini Nano unavailable). Both used the cloud fallback, showed the pre-send image notice, and produced a reviewable draft (JPEG: Figma, IDR 1,249,000, 2026-11-18; PNG: Notion, IDR 1,150,000, 2026-11-05). On-device image inference was not demonstrated.
- Klar is a bookkeeping helper, not tax advice.

## Built with

Firebase AI Logic, Firebase App Check (debug provider in this build), Gemini Nano (Chrome Prompt API), Gemini Developer API, Vite, TypeScript, Vercel.
