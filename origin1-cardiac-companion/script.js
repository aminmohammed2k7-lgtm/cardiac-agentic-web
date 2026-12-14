// @ts-nocheck
// Private patient workspace. State stays in this browser. The log changes only
// after an explicit confirmation dialog.
import { addDays, diffDays, gregorianToEthiopian, nextBpgDue, pagumeWindow } from "./vendor/core-tools/ethiopian-calendar.mjs";
import { summarizeAdherence } from "./vendor/core-tools/bpg-adherence.mjs";
import { preparePeerCall } from "./vendor/core-tools/safety-pii-guard.mjs";
import { t as i18nT } from "./i18n.mjs";

const STORAGE_KEY = "cardiac-companion-log-v1";

function todayIso() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function sampleSchedule(today = todayIso()) {
  const last = addDays(today, -10);
  const injections = [];
  for (let step = 12; step >= 0; step -= 1) injections.push(addDays(last, -28 * step));
  return { anchor: injections[0], injections };
}

const SAMPLE_DATES = sampleSchedule();
const SAMPLE = {
  lang: "en",
  profile: {
    name: "Abebe Bekele",
    caregiver: "Almaz Tadesse",
    phone: "+251 900 000 000",
    hospitalId: "TASH-10428",
  },
  anchor: SAMPLE_DATES.anchor,
  injections: SAMPLE_DATES.injections,
};

function load() {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(SAMPLE);
    const parsed = JSON.parse(raw);
    return { ...structuredClone(SAMPLE), ...parsed, profile: { ...SAMPLE.profile, ...(parsed.profile || {}) } };
  } catch {
    return structuredClone(SAMPLE);
  }
}

function save(state) {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Private mode can refuse storage. The tab still shows the change.
  }
}

class Page {
  constructor() {
    this.state = load();
    this.version = 1;
    this.showAllLog = false;
  }

  ethiopianLabel(iso, lang = this.state.lang || "en") {
    return gregorianToEthiopian(iso, lang).label;
  }

  injectionProblem(date) {
    const today = todayIso();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { key: "dateFormat", reason: "Pass date as YYYY-MM-DD." };
    if (diffDays(today, date) > 0) return { key: "dateFuture", reason: "A future date cannot be logged." };
    if (this.state.injections.includes(date)) return { key: "dateDuplicate", reason: "That date is already in the log." };
    for (const existing of this.state.injections) {
      if (Math.abs(diffDays(existing, date)) < 21) return { key: "dateTooClose", reason: "That date is under 21 days from another injection." };
    }
    return null;
  }

  getState() {
    const asOf = todayIso();
    const due = nextBpgDue(this.state.injections.at(-1) || this.state.anchor, asOf, 28);
    const adherence = summarizeAdherence({
      anchor: this.state.anchor,
      injections: this.state.injections,
      asOf,
    });
    return {
      ok: true,
      version: this.version,
      lang: this.state.lang,
      asOf,
      asOfEthiopian: gregorianToEthiopian(asOf).label,
      schedule: due,
      adherence: {
        rate: adherence.rateRounded,
        percent: adherence.percent,
        classification: adherence.classification,
        expected: adherence.expected,
        received: adherence.received,
        missedCount: adherence.missedCount,
        lateCount: adherence.lateCount,
      },
      injectionCount: this.state.injections.length,
      lastInjection: this.state.injections.at(-1) || null,
      partnerLink: "https://ethio-rhd-reference.vercel.app/",
      cannot: "This page cannot choose a dose, diagnose, or book a hospital.",
    };
  }

  adherence() {
    const summary = summarizeAdherence({
      anchor: this.state.anchor,
      injections: this.state.injections,
      asOf: todayIso(),
    });
    return { ok: true, ...summary };
  }

  clinicCard() {
    const state = this.getState();
    return {
      ok: true,
      printable: true,
      changed: false,
      card: {
        title: { en: "Clinic prep card", am: "የክሊኒክ ዝግጅት ካርድ", om: "Kaardii qophii kilinikaa" },
        lastInjection: state.lastInjection,
        nextDue: state.schedule.nextDue,
        nextDueEthiopian: this.ethiopianLabel(state.schedule.nextDue),
        adherencePercent: state.adherence.percent,
        adherenceClass: state.adherence.classification,
        lateCount: state.adherence.lateCount,
        missedCount: state.adherence.missedCount,
        disclaimer: {
          en: "For the clinic visit. Not a dose and not a diagnosis.",
          am: "ለክሊኒክ ጉብኝት ነው። መጠን ወይም ምርመራ አይደለም።",
          om: "Daawwannaa kilinikaaf. Doozii yookaan qorannoo miti.",
        },
      },
    };
  }

  printCardModel() {
    const card = this.clinicCard().card;
    return {
      ...card,
      name: this.state.profile.name,
      caregiver: this.state.profile.caregiver,
      phone: this.state.profile.phone,
      hospitalId: this.state.profile.hospitalId,
    };
  }

  async confirmLog(preview) {
    if (typeof document === "undefined") return Boolean(globalThis.CARDIAC_CONFIRM);
    return new Promise((resolve) => {
      const returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const dialog = document.createElement("dialog");
      dialog.className = "confirm-log";
      const removing = preview.place === "remove";
      const lang = this.state.lang || "en";
      const title = document.createElement("h2");
      title.id = "confirm-log-title";
      title.textContent = removing ? i18nT(lang, "confirmRemoveTitle") : i18nT(lang, "confirmLogTitle");
      const sentence = document.createElement("p");
      sentence.textContent = (removing ? i18nT(lang, "confirmRemoveBody") : i18nT(lang, "confirmLogBody")).replace("{date}", preview.date);
      const extra = document.createElement("p");
      extra.textContent = i18nT(lang, "confirmExtra");
      const yes = document.createElement("button");
      yes.type = "button";
      yes.textContent = removing ? i18nT(lang, "confirmRemove") : i18nT(lang, "confirmSave");
      const no = document.createElement("button");
      no.type = "button";
      no.className = "button-quiet";
      no.textContent = removing ? i18nT(lang, "confirmKeep") : i18nT(lang, "confirmDont");
      const actions = document.createElement("div");
      actions.className = "confirm-actions";
      actions.append(yes, no);
      let settled = false;
      const finish = (accepted) => {
        if (settled) return;
        settled = true;
        dialog.close();
        dialog.remove();
        if (returnFocus?.isConnected) returnFocus.focus();
        resolve(accepted);
      };
      yes.addEventListener("click", () => finish(true));
      no.addEventListener("click", () => finish(false));
      dialog.addEventListener("cancel", (event) => { event.preventDefault(); finish(false); });
      dialog.setAttribute("aria-labelledby", "confirm-log-title");
      dialog.append(title, sentence, extra, actions);
      document.body.append(dialog);
      dialog.showModal();
      no.focus();
    });
  }

  async logInjection(args) {
    const date = String(args?.date || "").trim();
    const problem = this.injectionProblem(date);
    if (problem) return { ok: false, reason: problem.reason, reasonKey: problem.key, field: "date" };
    const confirmed = await this.confirmLog({ date, place: args?.place || "" });
    if (!confirmed) return { ok: false, reason: "Not logged. Nothing changed.", reasonKey: "logCancelled", cancelled: true };
    this.state.injections = [...this.state.injections, date].sort();
    this.version += 1;
    save(this.state);
    this.render();
    return { ok: true, version: this.version, ...this.getState() };
  }

  async removeLastInjection() {
    const date = this.state.injections.at(-1);
    if (!date) return { ok: false, reason: "The log is already empty.", reasonKey: "logEmpty" };
    const confirmed = await this.confirmLog({ date, place: "remove" });
    if (!confirmed) return { ok: false, reason: "Not removed. Nothing changed.", reasonKey: "removeCancelled", cancelled: true };
    this.state.injections = this.state.injections.slice(0, -1);
    this.version += 1;
    save(this.state);
    this.render();
    return { ok: true, removed: date, ...this.getState() };
  }

  loadOverdueSample() {
    const today = todayIso();
    const last = addDays(today, -40);
    const series = [];
    for (let step = 12; step >= 0; step -= 1) series.push(addDays(last, -28 * step));
    const lateIndex = series.length - 2;
    const lateSlot = series[lateIndex];
    const pagume = pagumeWindow(today).pagumeIso;
    const nearest = series.reduce((best, iso) => {
      if (!best) return iso;
      return Math.abs(diffDays(pagume, iso)) < Math.abs(diffDays(pagume, best)) ? iso : best;
    }, "");
    const index = series.indexOf(nearest);
    if (index > 0 && index < lateIndex) series[index] = pagume;
    series[lateIndex] = addDays(lateSlot, 5);
    this.state.anchor = series[0];
    this.state.injections = [...series].sort();
    this.version += 1;
    save(this.state);
    this.render();
    return { ...this.getState(), pagume };
  }

  restoreSample() {
    this.state = structuredClone(SAMPLE);
    this.showAllLog = false;
    this.version += 1;
    save(this.state);
    this.render();
    return this.getState();
  }

  // Code-level scrub used before a peer payload is built. Not a protocol rule.
  // The care_front_agent prompt is a separate instruction to omit personal fields.
  peerPreview(request) {
    return preparePeerCall({
      request,
      profile: this.state.profile,
      peer: { origin: "https://ethio-rhd-reference.vercel.app", network: "ethio_rhd_reference" },
    });
  }

  render() {
    if (typeof document === "undefined") return;
    const view = this.getState();
    const lang = this.state.lang || "en";
    const set = (id, text) => {
      const node = document.getElementById(id);
      if (node) node.textContent = text;
    };
    set("next-due", view.schedule.nextDue);
    set("due-status", i18nT(lang, `status_${view.schedule.status}`));
    set("adherence-pct", view.adherence.percent === null ? i18nT(lang, "class_insufficient") : `${view.adherence.percent}%`);
    set("adherence-class", i18nT(lang, `class_${view.adherence.classification}`));
    set("received-expected", `${view.adherence.received} / ${view.adherence.expected}`);
    const ethNode = document.getElementById("next-due-eth");
    if (ethNode) {
      ethNode.textContent = this.ethiopianLabel(view.schedule.nextDue);
      if (lang === "am") ethNode.lang = "am";
      else ethNode.removeAttribute("lang");
    }
    const flags = document.getElementById("adherence-flags");
    if (flags) {
      const late = view.adherence.lateCount || 0;
      const missed = view.adherence.missedCount || 0;
      const text = late || missed
        ? i18nT(lang, "flagsLine").replace("{late}", String(late)).replace("{missed}", String(missed))
        : "";
      flags.textContent = text;
      flags.hidden = text.length === 0;
    }
    const all = [...this.state.injections].reverse();
    const visible = this.showAllLog ? all : all.slice(0, 6);
    const caption = document.getElementById("log-caption");
    if (caption) {
      caption.textContent = i18nT(lang, "logCaption")
        .replaceAll("{which}", i18nT(lang, visible.length === all.length ? "logWhichAll" : "logWhichLatest"))
        .replaceAll("{shown}", String(visible.length))
        .replaceAll("{total}", String(all.length))
        .replaceAll("{days}", String(all.length * 28));
    }
    const toggle = document.getElementById("log-toggle");
    if (toggle) {
      toggle.textContent = this.showAllLog ? i18nT(lang, "logShowLatest") : i18nT(lang, "logShowAll");
    }
    const list = document.getElementById("injection-list");
    if (list) {
      list.replaceChildren();
      for (const date of visible) {
        const item = document.createElement("li");
        item.textContent = `${date} · ${this.ethiopianLabel(date)}`;
        if (lang === "am") item.lang = "am";
        list.append(item);
      }
    }
  }
}

export const App = { page: new Page() };

function noteText(page, result) {
  if (result && result.reasonKey) return i18nT(page.state.lang, result.reasonKey);
  return result ? result.reason : "";
}

let notePainter = null;

function showNote(page, painter) {
  notePainter = painter;
  setLogNote(painter.text(page.state.lang || "en"), painter.error);
}

function repaintLogNote() {
  if (!notePainter) return;
  showNote(App.page, notePainter);
}

if (typeof window !== "undefined") window.__repaintLogNote = repaintLogNote;

function setLogNote(text, isError) {
  const note = document.getElementById("log-note");
  const input = document.getElementById("injection-date");
  const clean = String(text || "").trim();
  if (note) {
    note.textContent = clean;
    note.hidden = clean.length === 0;
    note.classList.toggle("is-error", Boolean(isError) && clean.length > 0);
  }
  if (input) {
    if (isError && clean) {
      input.setAttribute("aria-invalid", "true");
      input.setAttribute("aria-describedby", "log-note");
    } else {
      input.removeAttribute("aria-invalid");
      input.removeAttribute("aria-describedby");
    }
  }
}

if (typeof document !== "undefined") {
  const page = App.page;
  page.render();
  document.getElementById("log-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const result = await page.logInjection({ date: String(data.get("date") || "") });
    showNote(page, {
      error: !result.ok,
      text: (code) => (result.ok ? i18nT(code, "logSaved") : noteText({ state: { lang: code } }, result)),
    });
  });
  document.getElementById("log-toggle")?.addEventListener("click", () => {
    page.showAllLog = !page.showAllLog;
    page.render();
  });
  document.getElementById("log-overdue")?.addEventListener("click", () => {
    const result = page.loadOverdueSample();
    showNote(page, {
      error: false,
      text: (code) => i18nT(code, "logOverdueNote")
        .replace("{status}", i18nT(code, `status_${result.schedule.status}`))
        .replace("{pagume}", result.pagume),
    });
  });
  document.getElementById("log-restore")?.addEventListener("click", () => {
    page.restoreSample();
    showNote(page, {
      error: false,
      text: (code) => i18nT(code, "logRestored"),
    });
  });
  document.getElementById("log-undo")?.addEventListener("click", async () => {
    const result = await page.removeLastInjection();
    showNote(page, {
      error: !result.ok,
      text: (code) => (result.ok
        ? i18nT(code, "logRemoved").replace("{date}", result.removed)
        : noteText({ state: { lang: code } }, result)),
    });
  });
  document.getElementById("print-card")?.addEventListener("click", () => {
    const card = page.printCardModel();
    const host = document.getElementById("clinic-card");
    if (!host) return;
    host.hidden = false;
    host.replaceChildren();
    const title = document.createElement("h2");
    title.textContent = card.title.en;
    host.append(title);
    const rows = [
      { text: card.title.am, lang: "am" },
      { text: card.title.om, lang: "om" },
      { text: card.name },
      { text: card.caregiver },
      { text: `${card.phone} (demo)` },
      { text: card.hospitalId },
    ];
    for (const code of ["en", "am", "om"]) {
      const klassKey = `class_${card.adherenceClass}`;
      const klass = i18nT(code, klassKey);
      const pct = card.adherencePercent === null ? i18nT(code, "class_insufficient") : `${card.adherencePercent}%`;
      const word = klass === klassKey ? card.adherenceClass : klass;
      const eth = page.ethiopianLabel(card.nextDue, code);
      rows.push({
        text: `${i18nT(code, "labelNext")}: ${card.nextDue} · ${eth}. ${pct} ${word}.`,
        lang: code === "en" ? "" : code,
      });
    }
    rows.push(
      { text: card.disclaimer.en },
      { text: card.disclaimer.am, lang: "am" },
      { text: card.disclaimer.om, lang: "om" },
    );
    for (const line of rows) {
      const row = document.createElement("p");
      row.textContent = line.text;
      if (line.lang) row.lang = line.lang;
      host.append(row);
    }
    window.print();
  });
}
