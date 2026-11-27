import "./styles.css";
import { extractEntry, fileToInline } from "./ai";
import { hasFirebaseConfig } from "./firebase";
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
  type Entry,
  type InferenceSource,
} from "./types";

type View = "ledger" | "capture" | "insights" | "settings";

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

function toast(message: string) {
  clearTimeout(toastTimer);
  const el = document.querySelector(".toast");
  if (el) el.remove();
  const node = document.createElement("div");
  node.className = "toast";
  node.textContent = message;
  document.body.append(node);
  toastTimer = window.setTimeout(() => node.remove(), 3200);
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
  if (view === "capture") return "Capture a cost.";
  if (view === "insights") return "See the month.";
  if (view === "settings") return "Keep it private.";
  return "Your books, on your machine.";
}

function lede(): string {
  if (view === "capture") {
    return "Type a note or drop a receipt. Klar prefers Gemini Nano on this Chrome, and only falls back to the cloud when the on-device model cannot run.";
  }
  if (view === "insights") {
    return "Category mix and inference source for the selected month. Nothing leaves this browser unless a cloud fallback is required.";
  }
  if (view === "settings") {
    return "Entries live in local storage. Firebase AI Logic is used only to read a note or receipt, with App Check in front of the API.";
  }
  return "A quiet ledger for freelancers and studio work. Receipts stay on this device whenever Chrome can run Gemini Nano.";
}

function sourceBadge(source: InferenceSource | null): string {
  if (!source) {
    return `<span class="badge">Hybrid ready</span>`;
  }
  if (source === "ON_DEVICE") {
    return `<span class="badge badge dot device">On-device</span>`;
  }
  if (source === "IN_CLOUD") {
    return `<span class="badge badge dot cloud">Cloud fallback</span>`;
  }
  return `<span class="badge">Source unknown</span>`;
}

function ledgerView(): string {
  const list = monthEntries();
  const device = list.filter((e) => e.source === "ON_DEVICE").length;
  const cloud = list.filter((e) => e.source === "IN_CLOUD").length;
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
      ${list.length ? `<div class="list">${list.map(entryRow).join("")}</div>` : `<p class="empty">No entries this month yet. Capture a note or receipt to start the ledger.</p>`}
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
  const preview = draftImage ? URL.createObjectURL(draftImage) : "";
  return `
    <section class="split">
      <article class="card">
        <form class="form" id="capture-form">
          <label>Note
            <textarea id="note" placeholder="Canva Pro annual, 1.499.000 IDR, paid 12 Nov">${escapeHtml(draftNote)}</textarea>
          </label>
          <div class="drop" id="drop">Drop a JPEG or PNG receipt, or click to choose.
            <input id="file" type="file" accept="image/jpeg,image/png" hidden />
          </div>
          ${preview ? `<img class="preview" alt="Receipt preview" src="${preview}" />` : ""}
          <div class="row-actions">
            <button class="btn" id="read" ${busy ? "disabled" : ""}>${busy ? "Reading…" : "Read with hybrid AI"}</button>
            <button class="btn ghost" type="button" id="clear-image" ${draftImage ? "" : "hidden"}>Remove image</button>
          </div>
        </form>
      </article>
      <article class="card quiet">
        <h2 style="margin-bottom:8px">Why hybrid</h2>
        <p class="lede" style="margin-top:0">Short notes and receipt photos can be classified on-device, so amounts never have to leave the laptop. Long or unusual documents fall back to Gemini in the cloud, and Klar always shows which path ran.</p>
        <p class="meta" style="margin-top:18px;color:var(--muted);font-size:13px;line-height:1.5">On-device path needs Chrome 139+ on desktop with the Gemini Nano multimodal Prompt API flag enabled. The first run may download the local model.</p>
      </article>
    </section>
  `;
}

function insightsView(): string {
  const list = monthEntries();
  const byCat = new Map<Category, number>();
  for (const entry of list) {
    const key = entry.currency === largestCurrency(list) ? entry.category : entry.category;
    byCat.set(key, (byCat.get(key) ?? 0) + (entry.currency === largestCurrency(list) ? entry.amount : 0));
  }
  const max = Math.max(1, ...byCat.values());
  const rows = CATEGORIES.map(({ id, label }) => {
    const value = byCat.get(id) ?? 0;
    return `<div class="bar-row"><span>${label}</span><div class="bar"><i style="width:${(value / max) * 100}%"></i></div><span>${value ? formatMoney(value, largestCurrency(list)) : "—"}</span></div>`;
  }).join("");
  return `
    <section class="grid stats">
      <article class="card"><div class="metric">${primaryTotal(list)}<span>Primary currency this month</span></div></article>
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
  return `
    <section class="split">
      <article class="card">
        <form class="form" id="settings-form">
          <label>Default currency
            <input id="currency" maxlength="3" value="${escapeHtml(defaultCurrency)}" />
          </label>
          <p class="meta" style="color:var(--muted);font-size:13px;line-height:1.5">Firebase project: ${import.meta.env.VITE_FIREBASE_PROJECT_ID || "not configured yet"}</p>
          <div class="row-actions">
            <button class="btn" type="submit">Save</button>
            <button class="btn ghost" type="button" id="wipe">Clear local ledger</button>
          </div>
        </form>
      </article>
      <article class="card quiet">
        <h2>Chrome setup</h2>
        <ol>
          <li>Use Chrome 139 or later on desktop.</li>
          <li>Enable <code>chrome://flags/#prompt-api-for-gemini-nano-multimodal-input</code>.</li>
          <li>Restart Chrome. Optionally run <code>await LanguageModel.create()</code> in DevTools to pre-download Gemini Nano.</li>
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
        <li>Enforce App Check for AI Logic. Use a debug token on localhost; add a reCAPTCHA v3 site key for the production domain.</li>
        <li>Rebuild and deploy. Entries still stay in the browser unless a cloud fallback is required.</li>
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
      const entry: Entry = {
        id: uid(),
        ...draft,
        source,
        createdAt: new Date().toISOString(),
        rawInput: draftNote,
        hasImage: Boolean(draftImage),
      };
      entries = [entry, ...entries];
      saveEntries(entries);
      draftNote = "";
      draftImage = null;
      month = monthKey(entry.date);
      view = "ledger";
      toast(source === "ON_DEVICE" ? "Read on-device and saved." : "Read with cloud fallback and saved.");
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not read that entry.");
    } finally {
      busy = false;
      render();
    }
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
