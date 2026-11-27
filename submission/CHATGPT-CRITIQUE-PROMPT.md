# ChatGPT critique prompt — Klar (#BuildHybridAI 2026)

You are a strict hackathon judge and editor. Critique this #BuildHybridAI 2026 web entry before it is submitted on Devpost. Be blunt. Do not flatter. Score it 0–100 and list concrete fixes, in priority order, that can still be done before the deadline (1 Dec 2026, 2:00 pm PST).

## Context

- Hackathon: #BuildHybridAI 2026 (Firebase / Google)
- Category we want: Best Web/Chrome App ($3,000); also eligible for Grand Prize ($10,000)
- Judging: Technological Implementation, Design, Potential Impact, Quality of the Idea
- Requirement: a working Gen AI app using Firebase AI Logic **hybrid inference** (on-device Gemini Nano 4 in Chrome, cloud fallback). App Check is required. The repo must be public, OSI-licensed, and must import and call the SDK at runtime, not only mention it in the README. Demo video ≤ 3 minutes, English or English subtitles, public on YouTube.

## What we claim, and what we do not

We claim:

- A new web app, Klar, that extracts bookkeeping entries from short notes or JPEG/PNG receipts.
- Real Firebase AI Logic usage: `PREFER_ON_DEVICE`, `initializeDeviceModel()` after a click, structured JSON, `inferenceSource` shown in the UI.
- Local-only storage of amounts (privacy).
- A public repo and a hosted app at https://klar-hybrid-ai.vercel.app.

We do not claim:

- That the demo video was recorded with Gemini Nano on-device if the recording machine could not run it. If only cloud fallback or a blocked call appears, we will say so.
- That production App Check / reCAPTCHA is fully finished if a site key has not been registered in the console.
- That Klar is tax software or a certified accounting product.

## Materials to review

I will paste or attach:

1. The README
2. The Devpost draft (`submission/DEVPOST-DRAFT.md`)
3. `src/firebase.ts`, `src/ai.ts`, `src/main.ts`
4. The live URL and the demo video, or a shot-by-shot description of `video/demo.mp4`

## Please answer

1. Overall score (0–100) and whether this can realistically win Best Web/Chrome, a runner-up, or nothing, and why.
2. Claim audit: any overclaim, especially around hybrid inference, on-device, and App Check.
3. Technological implementation: is the Firebase AI Logic usage real, complete, and visible? What would a judge try to break?
4. Design: is this a coherent product, or a thin demo around a model call?
5. Idea and impact: is “private freelance bookkeeping” distinct enough from the notes-app example in the brief?
6. Demo video and presentation: what must be recut or captioned more honestly?
7. A punch-list of edits, ordered by impact, that we can finish before the deadline.
8. A rewritten Devpost short description (≤ 150 words) you would submit, if ours is weak.
