# Devpost submission draft for Klar (ready to paste; NOT yet submitted)

**Project name:** Klar
**Tagline:** Private books that think on your device.
**Hackathon:** #BuildHybridAI 2026
**Platform category:** Best Web/Chrome App
**Built with:** Firebase AI Logic hybrid inference (Gemini Nano on-device, Gemini Developer API cloud fallback), Vite, TypeScript

## Links

- Public repo: https://github.com/yunnaysy/klar-hybrid-ai
- Live app: https://klar-hybrid-ai.vercel.app
- Demo video file: `video/demo.mp4` (YouTube link to be added after upload)

## About the project (text description)

Klar is a privacy-first ledger for freelancers and small studios. You type a messy payment note or drop a JPEG/PNG receipt. Klar extracts the vendor, amount, currency, date, and category, then files the entry in a monthly ledger that never leaves the browser.

The AI path is hybrid, using Firebase AI Logic with `InferenceMode.PREFER_ON_DEVICE`. When Chrome can run Gemini Nano, the note or receipt is read on the device. When it cannot, Klar falls back to a cloud Gemini model. Every saved entry shows which path ran — on-device or cloud fallback — so the hybrid behavior is visible, not hidden.

This is a new project, started on 28 Nov 2026 for #BuildHybridAI.

## How we used Firebase AI Logic

- `getAI` with `GoogleAIBackend` (Gemini Developer API)
- `getGenerativeModel` with `PREFER_ON_DEVICE`
- `initializeDeviceModel()` after a user gesture (the “Read with hybrid AI” click), as required by Chrome
- Structured JSON output for a bookkeeping entry (vendor, amount, currency, date, category, notes, confidence)
- On-device params allow text and image inputs (JPEG/PNG)
- Cloud fallback model: `gemini-3.5-flash-lite`
- The response’s `inferenceSource` is stored on the entry and shown in the UI
- App Check is wired: debug provider on localhost; reCAPTCHA v3 site key for production when configured

Other Firebase products used or prepared: App Check (required for AI Logic). Auth and Firestore are not used for entries, on purpose — amounts stay in `localStorage`.

## What judges should do

1. Open https://klar-hybrid-ai.vercel.app in Chrome 139+ on desktop.
2. Enable `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` and restart Chrome if you want the on-device path. Optionally run `await LanguageModel.create()` in DevTools to pre-download Gemini Nano.
3. Go to Capture, enter a note such as `Canva Pro annual, 1.499.000 IDR, paid 12 Nov`, and click **Read with hybrid AI**.
4. Confirm the entry appears in the ledger with an On-device or Cloud fallback badge.
5. Optionally drop a JPEG or PNG receipt and repeat. Try Insights and Export CSV.

If on-device is unavailable, a successful cloud fallback still demonstrates hybrid inference, and the badge will say so.

## Honest limits

- The demo video was recorded on a Linux box. That environment may not have Gemini Nano available, so the recording may show the cloud fallback, the setup of a capture, or an App Check failure rather than a successful on-device read. We will not label a cloud result as on-device.
- Production App Check with reCAPTCHA v3 may still need a site key and the Vercel domain registered in the Firebase console. If a live cloud call is blocked, that is an App Check configuration issue, not a fake UI.
- Klar is a bookkeeping helper, not tax advice.

## Built with

Firebase AI Logic, Firebase App Check, Gemini Nano (Chrome Prompt API), Gemini Developer API, Vite, TypeScript, Vercel.
