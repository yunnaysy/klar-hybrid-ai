import "./styles.css";
import { extractEntry, fileToInline } from "./ai";
import { getAppCheckMode, hasFirebaseConfig, probeOnDeviceAvailability } from "./firebase";
import {
  currentMonth,
  exportCsv,
  formatMoney,
  loadEntries,
  monthKey,
  saveEntries,
  uid,
} from "./store";
import {
  CATEGORIES,
  categoryLabel,
  type Category,
  type Draft,
  type Entry,
  type InferenceSource,
} from "./types";

type View = "ledger" | "capture" | "insights" | "settings";

const PRIVACY =
  "Your saved ledger stays in your browser. When Gemini Nano is available, extraction happens on-device. If it isn't, Klar uses Firebase AI Logic's cloud fallback.";

const app = document.querySelector<HTMLDivElement>("#app")!;
const defaultCurrency = localStorage.getItem("klar.currency") ?? "IDR";
let entries = loadEntries();
let view: View = "ledger";
let month = currentMonth();
let busy = false;
let toastTimer = 0;
let draftNote = "";
let draftImage: File | null = null;
let lastSource: InferenceSource | null = null;
let pending: { draft: Draft; source: InferenceSource; rawInput: string; hasImage: boolean } | null = null;

function toast(message: string) {
  clearTimeout(toastTimer);
  const el = document.querySelector(".toast");
  if (el) el.remove();
  const node = document.createElement("div");
  node.className = "toast";
  node.textContent = message;
  document.body.append(node);
  toastTimer = window.setTimeout(() => node.remove(), 4200);
}

function monthEntries(): Entry[] {
  return entries
    .filter((entry) => monthKey(entry.date) === month)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}

function totals(list: Entry[]) {
  const byCurrency = new Map<string, number>();
  for (const entry of list) {
    byCurrency.set(entry.currency, (byCurrency.get(entry.currency) ?? 0) + entry.amount);
  }
  return byCurrency;
}

function primaryTotal(list: Entry[]): string {
  const map = totals(list);
  if (map.size === 0) return formatMoney(0, defaultCurrency);
  const [currency, amount] = [...map.entries()].sort((a, b) => b[1] - a[1])[0];
  const extra = map.size > 1 ? ` + ${map.size - 1} more` : "";
  return formatMoney(amount, currency) + extra;
}

function deviceShare(list: Entry[]): string {
  if (!list.length) return "—";
  const n = list.filter((e) => e.source === "ON_DEVICE").length;
  return `${Math.round((n / list.length) * 100)}% on-device`;
}

function render() {
  if (!hasFirebaseConfig() && view !== "settings") {
    app.innerHTML = setupScreen();
    bindNav();
    return;
  }
  app.innerHTML = `
    <div class="shell">
      ${header()}
      ${view === "ledger" ? ledgerView() : ""}
      ${view === "capture" ? captureView() : ""}
      ${view === "insights" ? insightsView() : ""}
      ${view === "settings" ? settingsView() : ""}
    </div>
    <nav class="pill-nav" aria-label="Primary">
      <button data-view="ledger" ${aria("ledger")}>Ledger</button>
      <button data-view="capture" ${aria("capture")}>Capture</button>
      <button data-view="insights" ${aria("insights")}>Insights</button>
      <button data-view="settings" ${aria("settings")}>Settings</button>
    </nav>
  `;
  bindNav();
  if (view === "capture") bindCapture();
  if (view === "ledger") bindLedger();
  if (view === "settings") bindSettings();
}

function aria(id: View): string {
  return view === id ? 'aria-current="page"' : "";
}

function header(): string {
  return `
    <header class="hero">
      <div>
        <p class="eyebrow">Klar</p>
        <h1>${headline()}</h1>
        <p class="lede">${lede()}</p>
      </div>
      <div>${sourceBadge(lastSource)}</div>
    </header>
  `;
}

function headline(): string {
  if (view === "capture") return pending ? "Review this entry." : "Capture a cost.";
  if (view === "insights") return "See the month.";
  if (view === "settings") return "How Klar treats your data.";
  return "A private-first ledger.";
}

function lede(): string {
  if (view === "capture") {
    return pending
      ? "Check the extracted fields before they are saved. AI output is a draft, not verified bookkeeping."
      : "Type a note or drop a JPEG or PNG receipt. Klar prefers Gemini Nano on compatible Chrome desktops, and uses Firebase AI Logic's cloud fallback when the on-device model cannot run.";
  }
  if (view === "insights") {
    return "Spending by category and inference source for the selected month, from entries stored in this browser.";
  }
  if (view === "settings") {
    return "Saved ledger entries live in local storage. Firebase AI Logic is used only to read a note or receipt.";
  }
  return "AI where it belongs. A quiet bookkeeping assistant for freelancers and studio work — not certified accounting or tax software.";
}

function sourceBadge(source: InferenceSource | null): string {
  if (!source) {
    return `<span class="badge">Hybrid ready</span>`;
  }
  if (source === "ON_DEVICE") {
    return `<span class="badge badge-stack dot device"><strong>On-device</strong><em>Processed locally with Gemini Nano</em></span>`;
  }
  if (source === "IN_CLOUD") {
    return `<span class="badge badge-stack dot cloud"><strong>Cloud fallback</strong><em>Processed using Firebase AI Logic cloud fallback</em></span>`;
  }
  return `<span class="badge badge-stack"><strong>Source unknown</strong><em>The SDK did not report inferenceSource</em></span>`;
}

function privacyNotice(): string {
  return `<p class="notice" role="note">${PRIVACY}</p>`;
}

function ledgerView(): string {
  const list = monthEntries();
  const device = list.filter((e) => e.source === "ON_DEVICE").length;
  const cloud = list.filter((e) => e.source === "IN_CLOUD").length;
  const empty = `
    <div class="empty-state">
      <p class="empty">No entries this month yet. Klar turns a short payment note or a JPEG/PNG receipt into a structured ledger row you can review, then keeps the saved record in this browser.</p>
      <button class="btn" data-sample>Try a sample note</button>
    </div>`;
  return `
    <section class="grid stats">
      <article class="card">
        <div class="metric">${primaryTotal(list)}<span>Spent in ${month}</span></div>
      </article>
      <article class="card quiet">
        <div class="metric">${list.length}<span>Entries this month</span></div>
      </article>
      <article class="card quiet">
        <div class="metric">${device}/${cloud}<span>On-device / cloud</span></div>
      </article>
    </section>
    <section class="card" style="margin-top:16px">
      <div class="row-actions" style="justify-content:space-between;align-items:center;margin-bottom:14px">
        <label style="flex-direction:row;align-items:center;gap:10px">Month
          <input id="month" type="month" value="${month}" />
        </label>
        <div class="row-actions">
          <button class="btn ghost" id="export">Export CSV</button>
          <button class="btn" data-view="capture">New entry</button>
        </div>
      </div>
      ${list.length ? `<div class="list">${list.map(entryRow).join("")}</div>` : empty}
    </section>
  `;
}

function entryRow(entry: Entry): string {
  return `
    <article class="entry" data-id="${entry.id}">
      <div>
        <div class="vendor">${escapeHtml(entry.vendor)}</div>
        <div class="meta">${entry.date} · ${categoryLabel(entry.category)}${entry.notes ? " · " + escapeHtml(entry.notes) : ""}</div>
      </div>
      <div>
        <div class="amt">${formatMoney(entry.amount, entry.currency)}</div>
        <div class="meta" style="text-align:right">${entry.source === "ON_DEVICE" ? "On-device" : entry.source === "IN_CLOUD" ? "Cloud" : "—"} · <button class="tiny" data-del="${entry.id}">Remove</button></div>
      </div>
    </article>
  `;
}

function captureView(): string {
  if (pending) return reviewView(pending);
  const preview = draftImage ? URL.createObjectURL(draftImage) : "";
  return `
    <section class="split">
      <article class="card">
        ${privacyNotice()}
        <form class="form" id="capture-form">
          <label>Note
            <textarea id="note" placeholder="Canva Pro annual, 1.499.000 IDR, paid 12 Nov">${escapeHtml(draftNote)}</textarea>
          </label>
          <div class="drop" id="drop">Drop a JPEG or PNG receipt, or click to choose.
            <input id="file" type="file" accept="image/jpeg,image/png" hidden />
          </div>
          ${preview ? `<img class="preview" alt="Receipt preview" src="${preview}" />` : ""}
          ${draftImage ? `<p class="notice warn">If Gemini Nano is not available, this receipt image will be sent to Firebase AI Logic's cloud fallback. You will be asked to confirm before that happens.</p>` : ""}
          <div class="row-actions">
            <button class="btn" id="read" ${busy ? "disabled" : ""}>${busy ? "Reading…" : "Read with hybrid AI"}</button>
            <button class="btn ghost" type="button" id="clear-image" ${draftImage ? "" : "hidden"}>Remove image</button>
          </div>
        </form>
      </article>
      <article class="card quiet">
        <h2 style="margin-bottom:8px">Why this is a ledger, not a chat</h2>
        <p class="lede" style="margin-top:0">Freelancers already paste notes into a chatbot and copy the result into a spreadsheet. Klar is the workflow around that extraction: review the fields, save a monthly record, see spending by category, and export CSV. Hybrid inference is how the read stays on-device when Chrome can run Gemini Nano, and still works when it cannot.</p>
        <p class="meta" style="margin-top:18px;color:var(--muted);font-size:13px;line-height:1.5">On-device path needs Chrome 139+ on desktop with the Gemini Nano multimodal Prompt API flag enabled, and the local model downloaded. The first run may take several minutes. A successful response is not proof of on-device inference — only the SDK <code>inferenceSource</code> is.</p>
      </article>
    </section>
  `;
}

function reviewView(item: NonNullable<typeof pending>): string {
  const d = item.draft;
  const options = CATEGORIES.map(
    ({ id, label }) => `<option value="${id}" ${d.category === id ? "selected" : ""}>${label}</option>`,
  ).join("");
  return `
    <section class="split">
      <article class="card">
        ${privacyNotice()}
        ${sourceBadge(item.source)}
        <form class="form" id="review-form">
          <label>Vendor <input id="r-vendor" value="${escapeHtml(d.vendor)}" /></label>
          <div class="row-actions" style="gap:12px">
            <label>Amount <input id="r-amount" inputmode="decimal" value="${escapeHtml(String(d.amount))}" /></label>
            <label>Currency <input id="r-currency" maxlength="8" value="${escapeHtml(d.currency)}" /></label>
          </div>
          <label>Date <input id="r-date" type="date" value="${escapeHtml(d.date)}" /></label>
          <label>Category <select id="r-category">${options}</select></label>
          <label>Notes <input id="r-notes" value="${escapeHtml(d.notes)}" /></label>
          <p class="meta">Model confidence ${Math.round(d.confidence * 100)}%. Review these fields before they become a ledger entry.</p>
          <div class="row-actions">
            <button class="btn" id="save-entry" type="submit">Save to ledger</button>
            <button class="btn ghost" id="discard-entry" type="button">Discard</button>
          </div>
        </form>
      </article>
      <article class="card quiet">
        <h2 style="margin-bottom:8px">Original input</h2>
        <p class="lede" style="margin-top:0">${item.rawInput ? escapeHtml(item.rawInput) : item.hasImage ? "A JPEG or PNG receipt was attached." : "No note was typed."}</p>
      </article>
    </section>
  `;
}

function insightsView(): string {
  const list = monthEntries();
  const byCat = new Map<Category, number>();
  for (const entry of list) {
    const key = entry.category;
    byCat.set(key, (byCat.get(key) ?? 0) + (entry.currency === largestCurrency(list) ? entry.amount : 0));
  }
  const max = Math.max(1, ...byCat.values());
  const rows = CATEGORIES.map(({ id, label }) => {
    const value = byCat.get(id) ?? 0;
    return `<div class="bar-row"><span>${label}</span><div class="bar"><i style="width:${(value / max) * 100}%"></i></div><span>${value ? formatMoney(value, largestCurrency(list)) : "—"}</span></div>`;
  }).join("");
  return `
    <section class="grid stats">
      <article class="card"><div class="metric">${primaryTotal(list)}<span>Spent in the primary currency</span></div></article>
      <article class="card quiet"><div class="metric">${deviceShare(list)}<span>Share of entries read on-device</span></div></article>
      <article class="card quiet"><div class="metric">${list.filter((e) => e.hasImage).length}<span>Receipt images</span></div></article>
    </section>
    <section class="card" style="margin-top:16px">
      <h2>Categories in ${largestCurrency(list)}</h2>
      <div class="bars">${list.length ? rows : `<p class="empty">Capture a few entries to see the mix.</p>`}</div>
    </section>
  `;
}

function largestCurrency(list: Entry[]): string {
  const map = totals(list);
  if (!map.size) return defaultCurrency;
  return [...map.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

function settingsView(): string {
  const mode = getAppCheckMode();
  const modeLabel =
    mode === "recaptcha-v3"
      ? "reCAPTCHA v3 (ReCaptchaV3Provider, production site key configured)"
      : mode === "debug"
        ? "Firebase App Check debug provider (FIREBASE_APPCHECK_DEBUG_TOKEN). Official rules accept debug tokens. Register the token printed in the Chrome console if enforcement is on."
        : "Firebase is not configured in this build.";
  return `
    <section class="split">
      <article class="card">
        ${privacyNotice()}
        <form class="form" id="settings-form">
          <label>Default currency
            <input id="currency" maxlength="3" value="${escapeHtml(defaultCurrency)}" />
          </label>
          <p class="meta" style="color:var(--muted);font-size:13px;line-height:1.5">Firebase project: ${import.meta.env.VITE_FIREBASE_PROJECT_ID || "not configured yet"}</p>
          <p class="meta" style="color:var(--muted);font-size:13px;line-height:1.5">App Check: ${modeLabel}</p>
          <div class="row-actions">
            <button class="btn" type="submit">Save</button>
            <button class="btn ghost" type="button" id="wipe">Clear local ledger</button>
          </div>
        </form>
      </article>
      <article class="card quiet">
        <h2>Chrome setup for on-device inference</h2>
        <ol>
          <li>Use Chrome 139 or later on desktop.</li>
          <li>Enable <code>chrome://flags/#prompt-api-for-gemini-nano-multimodal-input</code>.</li>
          <li>Restart Chrome. Optionally run <code>await LanguageModel.create()</code> in DevTools to pre-download Gemini Nano. The download can take several minutes.</li>
          <li>A successful extraction is not proof of on-device inference. Check the source badge, which reflects the SDK <code>inferenceSource</code>.</li>
        </ol>
      </article>
    </section>
  `;
}

function setupScreen(): string {
  return `
    <section class="setup card">
      <p class="eyebrow">Klar · #BuildHybridAI</p>
      <h1>Connect Firebase AI Logic to finish setup.</h1>
      <p class="lede">The app is built and the hybrid SDK is wired. It needs a Firebase project with AI Logic and App Check before it can call Gemini Nano or the cloud fallback.</p>
      <ol>
        <li>Create or open a Firebase project and start Firebase AI Logic with the Gemini Developer API.</li>
        <li>Register a web app and copy the config into a <code>.env</code> file from <code>.env.example</code>.</li>
        <li>Initialize App Check. Debug tokens are accepted for this hackathon. A reCAPTCHA v3 site key is optional for production.</li>
        <li>Rebuild and deploy. Saved ledger entries stay in the browser.</li>
      </ol>
      <div class="row-actions" style="margin-top:18px">
        <a class="btn" href="https://firebase.google.com/docs/ai-logic/hybrid/web/get-started" target="_blank" rel="noreferrer">Open the hybrid guide</a>
        <button class="btn ghost" data-view="settings">View settings</button>
      </div>
    </section>
    <nav class="pill-nav" aria-label="Primary">
      <button data-view="settings" aria-current="page">Settings</button>
    </nav>
  `;
}

function bindNav() {
  app.querySelectorAll("[data-view]").forEach((button) => {
    button.addEventListener("click", () => {
      view = (button.getAttribute("data-view") as View) ?? "ledger";
      render();
    });
  });
}

function bindLedger() {
  const monthInput = app.querySelector<HTMLInputElement>("#month");
  monthInput?.addEventListener("change", () => {
    month = monthInput.value || currentMonth();
    render();
  });
  app.querySelector("#export")?.addEventListener("click", () => {
    const blob = new Blob([exportCsv(monthEntries())], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `klar-${month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  });
  app.querySelector("[data-sample]")?.addEventListener("click", () => {
    draftNote = "Canva Pro annual, 1.499.000 IDR, paid 12 Nov 2026";
    view = "capture";
    render();
  });
  app.querySelectorAll("[data-del]").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.getAttribute("data-del");
      entries = entries.filter((entry) => entry.id !== id);
      saveEntries(entries);
      render();
    });
  });
}

function bindCapture() {
  if (pending) {
    bindReview();
    return;
  }
  const note = app.querySelector<HTMLTextAreaElement>("#note")!;
  const drop = app.querySelector<HTMLDivElement>("#drop")!;
  const file = app.querySelector<HTMLInputElement>("#file")!;
  note.addEventListener("input", () => {
    draftNote = note.value;
  });
  drop.addEventListener("click", () => file.click());
  drop.addEventListener("dragover", (event) => {
    event.preventDefault();
    drop.classList.add("hot");
  });
  drop.addEventListener("dragleave", () => drop.classList.remove("hot"));
  drop.addEventListener("drop", (event) => {
    event.preventDefault();
    drop.classList.remove("hot");
    const next = event.dataTransfer?.files[0];
    if (next) setImage(next);
  });
  file.addEventListener("change", () => {
    const next = file.files?.[0];
    if (next) setImage(next);
  });
  app.querySelector("#clear-image")?.addEventListener("click", () => {
    draftImage = null;
    render();
  });
  app.querySelector("#capture-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!draftNote.trim() && !draftImage) {
      toast("Add a note or a receipt photo first.");
      return;
    }
    if (draftImage) {
      const availability = await probeOnDeviceAvailability();
      if (availability !== "available") {
        const ok = confirm(
          "Gemini Nano is not available in this browser, so this receipt image will be sent to Firebase AI Logic's cloud fallback. Your saved ledger still stays in the browser. Continue?",
        );
        if (!ok) return;
      }
    }
    busy = true;
    render();
    try {
      const image = draftImage ? await fileToInline(draftImage) : undefined;
      const { draft, source } = await extractEntry({
        text: draftNote,
        image,
        defaultCurrency,
      });
      lastSource = source;
      pending = {
        draft,
        source,
        rawInput: draftNote,
        hasImage: Boolean(draftImage),
      };
      toast(source === "ON_DEVICE" ? "Read on-device. Review before saving." : "Read with cloud fallback. Review before saving.");
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not read that entry.");
    } finally {
      busy = false;
      render();
    }
  });
}

function bindReview() {
  app.querySelector("#discard-entry")?.addEventListener("click", () => {
    pending = null;
    render();
  });
  app.querySelector("#review-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!pending) return;
    const amount = Number(app.querySelector<HTMLInputElement>("#r-amount")!.value);
    if (!Number.isFinite(amount) || amount < 0) {
      toast("Enter a valid amount before saving.");
      return;
    }
    const category = app.querySelector<HTMLSelectElement>("#r-category")!.value as Category;
    const entry: Entry = {
      id: uid(),
      vendor: app.querySelector<HTMLInputElement>("#r-vendor")!.value.trim() || "Unknown",
      amount,
      currency: app.querySelector<HTMLInputElement>("#r-currency")!.value.trim().toUpperCase() || defaultCurrency,
      date: app.querySelector<HTMLInputElement>("#r-date")!.value || pending.draft.date,
      category: CATEGORIES.some((item) => item.id === category) ? category : "other",
      notes: app.querySelector<HTMLInputElement>("#r-notes")!.value.trim(),
      confidence: pending.draft.confidence,
      source: pending.source,
      createdAt: new Date().toISOString(),
      rawInput: pending.rawInput,
      hasImage: pending.hasImage,
    };
    entries = [entry, ...entries];
    saveEntries(entries);
    draftNote = "";
    draftImage = null;
    pending = null;
    month = monthKey(entry.date);
    view = "ledger";
    toast("Saved in this browser.");
    render();
  });
}

function setImage(file: File) {
  if (!["image/jpeg", "image/png"].includes(file.type)) {
    toast("On-device inference accepts JPEG and PNG only.");
    return;
  }
  draftImage = file;
  render();
}

function bindSettings() {
  app.querySelector("#settings-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = app.querySelector<HTMLInputElement>("#currency")!.value.trim().toUpperCase() || "IDR";
    localStorage.setItem("klar.currency", value);
    toast("Currency saved.");
    location.reload();
  });
  app.querySelector("#wipe")?.addEventListener("click", () => {
    if (!confirm("Clear every locally stored entry?")) return;
    entries = [];
    saveEntries(entries);
    toast("Local ledger cleared.");
    render();
  });
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

render();
