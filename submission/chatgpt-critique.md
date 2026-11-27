# **Klar — Strict #BuildHybridAI 2026 Judge Review**



Provisional score: 64/100

Not yet submission-ready



**My verdict: Potential runner-up, but currently not a convincing Best Web/Chrome App winner.**

The biggest issue isn't the idea. It's the gap between what Klar promises and what the submitted evidence can actually prove.

You have a legitimate product direction: private bookkeeping with hybrid AI inference. But right now, the submission reads more like a technically relevant prototype than a complete product that demonstrates why hybrid inference matters.

There are three risks:

1. **On-device inference isn't convincingly demonstrated.** The README describes it, but the demo may only show cloud fallback.
2. **App Check isn't fully configured.** This is particularly dangerous because Firebase AI Logic is central to the project, not an optional integration.
3. **The product differentiation is weak.** Extracting structured information from text and images is a familiar AI use case. A ledger makes it more useful, but you need to demonstrate the difference.

One important qualification: you supplied the README and Devpost draft, but not the actual TypeScript source files, live-site observations, or playable demo. This is therefore a submission-level review, not a verified technical audit.

## **1. Score breakdown**

| Judging criterion            | Score      | Assessment                                               |
| ---------------------------- | ---------- | -------------------------------------------------------- |
| Technological Implementation | 15/25      | Relevant Firebase integration, but runtime proof missing |
| Design                       | 15/25      | Coherent product concept; actual UI unverified           |
| Potential Impact             | 17/25      | Real freelancer problem, but impact isn't demonstrated   |
| Quality of Idea              | 17/25      | Useful application, insufficient differentiation         |
| **Total**                    | **64/100** | **Promising prototype**                                  |

My competitive assessment:

- **Best Web/Chrome:** Possible runner-up if you fix the evidence and demonstrate genuine on-device inference. Winning is currently unlikely.
- **Grand Prize:** Unlikely at this stage. The technical and product execution need to be substantially stronger.
- **Nothing:** A realistic outcome if the judges cannot reproduce the on-device path or cloud fallback.

These are my subjective judging estimates, not predictions based on actual competitor submissions.

## **2. Critical deadline and eligibility issues**

I checked the official #BuildHybridAI 2026 rules rather than relying solely on the supplied prompt.

**Your deadline is incorrect.**

The official deadline is **November 30, 2026, at 2:00 PM Pacific Time**, not December 1.

At UTC−8, that is December 1 at 6:00 AM WIB.

Do not plan around December 1 at 2 PM PST. That would be too late.

Source: Official Devpost rules.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://firebasehybridaihackathon.devpost.com\&sz=32)

Devpost+1



There is another important correction:

**Production reCAPTCHA configuration is not explicitly required for hackathon eligibility.**

The official rules explicitly accept Firebase App Check debug tokens in submissions. So you do not need to risk breaking a working application by rushing production reCAPTCHA configuration.

However, you must demonstrate that App Check is actually initialized and that the AI Logic requests work under the configured App Check setup.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://firebasehybridaihackathon.devpost.com\&sz=32)

Devpost+1



Your category selection is appropriate. Best Web/Chrome is a legitimate category, and an outstanding single-platform application can still win the Grand Prize. Multiplatform is encouraged, not mandatory.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://firebasehybridaihackathon.devpost.com\&sz=32)

Devpost



## **3. Claim audit — important corrections**

These are the statements I would challenge as a judge.

| Current claim                            | Verdict                              | Recommended correction                                 |
| ---------------------------------------- | ------------------------------------ | ------------------------------------------------------ |
| Private books that think on your device  | Slightly misleading                  | On-device when available                               |
| Amounts never leave the browser          | Overstated                           | Saved ledger entries remain local                      |
| Every entry shows inference source       | Good, if actual SDK metadata is used | Keep                                                   |
| On-device extraction of receipts         | Plausible, needs testing             | Demonstrate JPEG and PNG separately                    |
| Cloud fallback through Firebase AI Logic | Good, if SDK handles the fallback    | Verify source code                                     |
| App Check wired                          | Ambiguous                            | State exactly which provider is initialized            |
| Gemini Nano on Chrome                    | Needs qualification                  | Chrome desktop with supported Prompt API configuration |

### **The biggest privacy problem**

Your Devpost description says:

> then files the entry in a monthly ledger that never leaves the browser.

This is potentially misleading.

There are two different things:

1. **Inference input:** the note or receipt sent to the AI model.
2. **Saved bookkeeping record:** the extracted entry stored in localStorage.

When `PREFER_ON_DEVICE` falls back to the cloud, the inference input is processed by the cloud model. It is not private from the cloud simply because the final ledger entry is stored locally.

I would rewrite your privacy promise as:

**"Your saved ledger stays in your browser. When Gemini Nano is available, extraction happens on-device. If it isn't, Klar uses Firebase AI Logic's cloud fallback."**

This is more technically defensible.

I would also add a small notice before cloud processing, explaining that the note or receipt may be sent to the cloud model.

Do not imply that every user's financial information remains on their device.

### **Your tagline needs changing**

CURRENT

~~Private books that think on your device.~~

RECOMMENDED

**A private-first ledger. AI where it belongs.**

Alternative: Your books stay local. AI runs locally when it can.

The first alternative is more memorable, while the second is more technically explicit.

## **4. Firebase AI Logic — what is technically correct?**

I checked the current Firebase documentation.

Your proposed architecture is valid in principle.

**Klar's intended inference architecture**

**User capture**

Typed note or JPEG/PNG receipt

**Firebase AI Logic**

PREFER_ON_DEVICE

initializeDeviceModel() after user interaction

**Gemini Nano**

Local

When available and ready

**Cloud Gemini**

Fallback

When local inference isn't available

**Structured bookkeeping JSON**

Vendor · Amount · Currency · Date · Category · Confidence

**Browser localStorage**

Saved ledger, monthly insights and CSV export

Firebase explicitly supports `PREFER_ON_DEVICE`, cloud fallback, structured output, and `inferenceSource` reporting. The `inferenceSource` response property is available starting with Firebase JS SDK 12.5.0.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://firebase.google.com\&sz=32)

Firebase+1



Your stated SDK version of 12.6+ is therefore compatible with that metadata capability.

But there is one technical detail I want you to pay particular attention to:

**Model initialization and inference are not the same thing.**

Firebase documentation explains that the device model can take several minutes to download. With `PREFER_ON_DEVICE`, a request made before initialization finishes can go to the cloud automatically.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://firebase.google.com\&sz=32)

Firebase+1



This means:

- Clicking the button does not prove local inference.
- Calling `initializeDeviceModel()` does not prove local inference.
- A successful JSON response does not prove local inference.
- Only the returned `inferenceSource` can substantiate which inference path actually ran.

### **What I would test before submission**

| Test                                | Expected result                       |
| ----------------------------------- | ------------------------------------- |
| Chrome, Nano downloaded             | `ON_DEVICE`                           |
| Chrome, Nano unavailable            | `IN_CLOUD`                            |
| Cloud fallback disabled/unavailable | Clear error, no fake success          |
| JPEG receipt                        | Valid structured extraction           |
| PNG receipt                         | Valid structured extraction           |
| Invalid image                       | Understandable error                  |
| Malformed model response            | Validation error, no corrupted ledger |
| Refresh browser                     | Saved ledger persists                 |
| Export CSV                          | Correct amounts and currency          |

One particularly important detail: the SDK documentation says image inputs supported by on-device inference include JPEG and PNG. Other image/document input formats may cause cloud fallback.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://firebase.google.com\&sz=32)

Firebase



Do not silently claim local processing for an image unless the response confirms it.

### **App Check: do not overcomplicate this**

Your README currently makes production reCAPTCHA sound like a requirement for completion.

I would change that.

The rules accept debug tokens. Your priority should be:

1. Confirm `initializeAppCheck()` actually executes.
2. Confirm the debug provider works locally.
3. Register the debug token in Firebase Console.
4. Confirm a Firebase AI Logic request succeeds with App Check.
5. Document how judges can reproduce this.

Production reCAPTCHA is a useful improvement, but it is not worth destabilizing the submission over.

### **What I would try to break in your source code**

I need `firebase.ts`, `ai.ts`, and `main.ts` before I can certify any of these.

- **SDK initialization:** Is Firebase initialized once, or can multiple instances be created?
- **App Check:** Is the provider initialized before AI Logic requests?
- **Device initialization:** Is `initializeDeviceModel()` called after a genuine user gesture and before inference?
- **Race conditions:** Can users click twice while the model is downloading?
- **Source metadata:** Are you reading the actual `response.inferenceSource`, rather than inferring the source from browser capability?
- **JSON validation:** What happens when the model returns malformed JSON or missing amounts?
- **Currency parsing:** Does `1.499.000 IDR` become 1499000, rather than 1.499?
- **Image handling:** Are JPEG/PNG files passed correctly to the SDK?
- **Cloud configuration:** Is the cloud fallback configured inside Firebase AI Logic, without a direct Gemini API call elsewhere?
- **Secrets:** Are any production API keys exposed in Vite environment variables or committed to GitHub?

One particularly important point: Vite variables prefixed with `VITE_` are exposed to browser code. Firebase web configuration is not equivalent to a private server secret, but API keys and other credentials must not be treated as secret merely because they are in `.env`.

## **5. Design — product or model-call wrapper?**

I cannot fairly score the actual visual design from the text files. The live URL was reachable as a web address, but I couldn't retrieve its rendered interface for visual inspection. [Open Klar](https://klar-hybrid-ai.vercel.app/?utm_source=chatgpt.com).

However, I can evaluate the product structure.

Your existing features are a reasonable foundation:

- Capture
- AI extraction
- Monthly ledger
- Category insights
- CSV export
- Local persistence

That is more substantial than a simple prompt-and-response application.

But there is a fundamental product question:

**Why would a freelancer use Klar instead of ChatGPT plus Google Sheets?**

Your answer should be the workflow, not the model.

A freelancer doesn't want to repeatedly prompt an AI to identify vendors and amounts. They want to record transactions, verify them, understand spending, and export clean records.

I would prioritize these product improvements:



High priority

**1. Extraction review before saving**



[brex.com](https://www.brex.com/platform/intelligent-finance?utm_source=chatgpt.com)

Show the extracted information in editable fields before the user saves it.

For example:

- Vendor: Canva
- Amount: IDR 1,499,000
- Category: Software
- Date: 12 November 2026

The user should be able to correct mistakes.

Do not automatically treat an AI-generated amount as verified financial data.

**2. Make the inference source part of the experience.**

Don't just display a tiny badge.

Show something like:

ON DEVICE

Processed locally with Gemini Nano

CLOUD

Processed using Firebase AI Logic cloud fallback

Make the distinction understandable to nontechnical users.

**3. Make the ledger genuinely useful.**

The most important information should be visible immediately:

- Total income
- Total expenses
- Net balance
- Spending by category
- Monthly transaction history

Only include figures that your current data model supports correctly.

**4. Add a meaningful empty state.**

Don't let the application look like a dashboard waiting for someone to populate it.

Explain what Klar does and give users an example transaction they can try.

**5. Polish the details.**

Prioritize currency formatting, date formatting, responsive layout, loading states, errors, and confirmation messages.

I would not spend your remaining time adding more decorative animations.

## **6. Is the idea sufficiently original?**

My answer: **Yes, potentially, but the current positioning is not strong enough.**

The hackathon brief itself gives a notes app as an example of hybrid inference: local summarization with cloud handling for longer documents.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://firebasehybridaihackathon.devpost.com\&sz=32)

Devpost



Klar is different in its intended outcome:

| Example notes app      | Klar                   |
| ---------------------- | ---------------------- |
| General notes          | Financial records      |
| Summarization          | Transaction extraction |
| Text-focused           | Text and receipts      |
| Reading assistance     | Bookkeeping workflow   |
| Local/cloud processing | Local/cloud processing |

The technical architecture is not particularly original. The product application is where you can differentiate.

Your strongest argument is:

**Financial records are among the most sensitive everyday documents freelancers handle. Klar makes routine bookkeeping easier without requiring every transaction to be sent to a cloud model.**

That is a better value proposition than simply saying it's an AI-powered expense tracker.

However, avoid claiming that all processing is private or local.

### **What would make Klar more competitive?**

I would focus on three things rather than inventing new features.

1. **Financial context:** Demonstrate that Klar understands transaction-specific information, not just generic text extraction.
2. **Trust:** Show actual inference source, editable extraction, and explicit cloud-fallback disclosure.
3. **Continuity:** Demonstrate how one capture becomes a useful monthly financial record.

The distinction should be that Klar is a bookkeeping product designed around hybrid inference, rather than an AI demo that happens to save JSON entries.

## **7. Demo video — this is a major weakness**

Your Linux recording environment is a problem for demonstrating the most important technical feature.

You have two options:

**Option A — Best:** Find access to a compatible Chrome desktop machine with Gemini Nano available, complete the model download, and record an actual `ON_DEVICE` inference.

**Option B — Acceptable:** Record the working cloud fallback honestly, then show the source code and explain the on-device path. But understand that this is weaker evidence.

Do not fabricate an on-device recording or add an `ON DEVICE` label to a cloud result.

### **My recommended video structure**

**Target duration**

# **2:30**

1. **0:00–0:15 — The problem**

   Show a messy freelancer payment note and a receipt.

   Narration: "Freelancers shouldn't have to manually organize every transaction."
2. **0:15–0:45 — Product experience**

   Open Klar, capture a note, extract structured information, edit and save the entry.
3. **0:45–1:15 — Hybrid inference**

   Demonstrate the actual `ON_DEVICE` result if possible. Explain the cloud fallback and show the real source badge.
4. **1:15–1:45 — Receipt extraction**

   Upload a JPEG/PNG receipt and demonstrate the resulting transaction.
5. **1:45–2:10 — The product**

   Show the ledger, monthly insights and CSV export.
6. **2:10–2:30 — Technical proof**

   Show Firebase AI Logic integration, App Check initialization and the public repository.

If you cannot get on-device inference working before the deadline, use an honest caption:

"Cloud fallback demonstrated in this recording. On-device inference is supported on compatible Chrome desktop configurations."

But don't make the entire video about setup instructions. Judges need to see the product working.

## **8. Final punch-list — priority order**

You have roughly two days. Do not rebuild Klar. Fix the things that determine whether judges trust it.

P0 — Submission blockers

**Submission checklist**

0/17 completed

**P0 · Must complete**

Verify the official deadline and submit before November 30, 2 PM PST.

Verify Firebase AI Logic is imported and actually called at runtime.

Verify App Check initialization and a successful authenticated AI Logic request.

Verify the live cloud fallback works from the hosted Vercel domain.

Verify the public GitHub repository and Apache-2.0 license visibility in GitHub About.

Upload the demo to YouTube publicly and add its URL to Devpost.

**P1 · Biggest scoring improvements**

Get one genuine ON_DEVICE inference recording if technically possible.

Audit inferenceSource and prove that badges reflect actual SDK responses.

Fix the privacy wording: distinguish cloud-processed input from locally stored entries.

Demonstrate editable extraction before saving a transaction.

Demonstrate both a text note and a JPEG/PNG receipt.

Make the monthly ledger and insights look like a complete bookkeeping product.

**P2 · Polish**

Improve loading, download progress, errors and empty states.

Test currency parsing, especially Indonesian number formatting.

Add a clear cloud-processing disclosure.

Improve README setup instructions and troubleshooting.

Make the Devpost screenshots show real product functionality.

My recommendation: spend the first half of your remaining time on technical verification, the next quarter on the demo, and the remainder on submission polish.

Don't introduce Firebase Auth, Firestore, or another complicated feature just to increase the number of technologies in your stack. They are not mandatory.

## **9. Rewritten Devpost short description**

Recommended submission copy

Approximately 105 words · Under the 150-word limit

**Klar — Private-first bookkeeping for freelancers.**

Freelancers shouldn't have to turn every receipt and payment note into a manual spreadsheet entry.

Klar turns short transaction notes and JPEG/PNG receipts into structured bookkeeping records: vendor, amount, currency, date, and category.

Built with Firebase AI Logic hybrid inference, Klar prefers Gemini Nano on compatible Chrome desktops and falls back to a cloud Gemini model when on-device inference isn't available. Each extraction reports its actual inference source.

Saved ledger entries stay in the browser, with a monthly transaction view, category insights, and CSV export.

Klar brings hybrid AI into an everyday financial workflow, balancing local processing when available with a practical fallback when it isn't.

It's a bookkeeping assistant, not certified accounting or tax software.

This description is stronger because it explains the audience, workflow, technical implementation, and product value without claiming that every inference happens locally.

## **10. What I need to give you a final technical score**

There are three things I haven't been able to verify: the implementation, actual interface, and demo behavior.

Please provide these files (you can attach them together as a ZIP):

| File              | What I want to inspect                             |
| ----------------- | -------------------------------------------------- |
| `src/firebase.ts` | Firebase initialization and App Check              |
| `src/ai.ts`       | Hybrid inference, JSON output, model configuration |
| `src/main.ts`     | Actual user flow, source badges, persistence       |
| `package.json`    | SDK version and dependencies                       |
| `video/demo.mp4`  | Actual claims and evidence in the recording        |

I would also like the current `submission/DEVPOST-DRAFT.md` if you have changed it since this version.

**My final judgment for now:**

Klar has a viable hackathon concept, but its strongest selling point is also its biggest judging vulnerability: hybrid inference.

If the judges see genuine on-device inference, a working fallback, reliable financial extraction, and a coherent ledger, the project becomes much more competitive.

If they see a cloud-only demonstration, a source badge, and a README claiming Gemini Nano works, the technological implementation score will suffer.

**Don't spend your remaining time making Klar bigger. Make the existing experience demonstrably real.**

I can do the next-stage review as a strict technical judge, checking the three TypeScript files line by line and identifying exactly what needs changing before submission.