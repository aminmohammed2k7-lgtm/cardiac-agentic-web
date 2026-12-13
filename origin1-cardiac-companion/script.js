// @ts-nocheck
// Private patient workspace. State stays in this browser. The log changes only
// after an explicit confirmation dialog.
import { addDays, diffDays, ETHIOPIAN_MONTHS, gregorianToEthiopian, nextBpgDue, pagumeWindow } from "./vendor/core-tools/ethiopian-calendar.mjs";
import { summarizeAdherence } from "./vendor/core-tools/bpg-adherence.mjs";
import { preparePeerCall } from "./vendor/core-tools/safety-pii-guard.mjs";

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

  ethiopianLabel(iso) {
    const eth = gregorianToEthiopian(iso);
    const lang = this.state.lang || "en";
    const month = ETHIOPIAN_MONTHS.find((item) => item.en === eth.monthName);
    const name = month?.[lang] || eth.monthName;
    return `${eth.day} ${name} ${eth.year}`;
  }

  injectionProblem(date) {
    const today = todayIso();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "Pass date as YYYY-MM-DD.";
    if (diffDays(today, date) > 0) return "A future date cannot be logged.";
    if (this.state.injections.includes(date)) return "That date is already in the log.";
    for (const existing of this.state.injections) {
      if (Math.abs(diffDays(existing, date)) < 21) return "That date is under 21 days from another injection.";
    }
    return "";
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
      const dialog = document.createElement("dialog");
      dialog.className = "confirm-log";
      const removing = preview.place === "remove";
      const title = document.createElement("h2");
      title.textContent = removing ? "Remove this injection?" : "Log this injection?";
      const sentence = document.createElement("p");
      sentence.textContent = removing
        ? `This removes ${preview.date} from this device only.`
        : `This saves ${preview.date} on this device only. It does not tell a hospital.`;
      const extra = document.createElement("p");
      extra.textContent = "Nothing changes until you confirm.";
      const yes = document.createElement("button");
      yes.type = "button";
      yes.textContent = removing ? "Remove injection" : "Save injection";
      const no = document.createElement("button");
      no.type = "button";
      no.className = "button-quiet";
      no.textContent = removing ? "Keep it" : "Don't save";
      yes.addEventListener("click", () => { dialog.close(); resolve(true); });
      no.addEventListener("click", () => { dialog.close(); resolve(false); });
      dialog.addEventListener("cancel", (event) => { event.preventDefault(); dialog.close(); resolve(false); });
      dialog.append(title, sentence, extra, yes, no);
      document.body.append(dialog);
      dialog.showModal();
    });
  }

  async logInjection(args) {
    const date = String(args?.date || "").trim();
    const problem = this.injectionProblem(date);
    if (problem) return { ok: false, reason: problem, field: "date" };
    const confirmed = await this.confirmLog({ date, place: args?.place || "" });
    if (!confirmed) return { ok: false, reason: "Not logged. Nothing changed.", cancelled: true };
    this.state.injections = [...this.state.injections, date].sort();
    this.version += 1;
    save(this.state);
    this.render();
    return { ok: true, version: this.version, ...this.getState() };
  }

  async removeLastInjection() {
    const date = this.state.injections.at(-1);
    if (!date) return { ok: false, reason: "The log is already empty." };
    const confirmed = await this.confirmLog({ date, place: "remove" });
    if (!confirmed) return { ok: false, reason: "Not removed. Nothing changed.", cancelled: true };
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
    const set = (id, text) => {
      const node = document.getElementById(id);
      if (node) node.textContent = text;
    };
    set("next-due", view.schedule.nextDue);
    set("due-status", view.schedule.status);
    set("adherence-pct", view.adherence.percent === null ? "Not set" : `${view.adherence.percent}%`);
    set("adherence-class", view.adherence.classification);
    set("received-expected", `${view.adherence.received} / ${view.adherence.expected}`);
    set("next-due-eth", this.ethiopianLabel(view.schedule.nextDue));
    const flags = document.getElementById("adherence-flags");
    if (flags) {
      const late = view.adherence.lateCount || 0;
      const missed = view.adherence.missedCount || 0;
      flags.textContent = late || missed ? `Late injections: ${late}. Missed slots: ${missed}.` : "";
    }
    const all = [...this.state.injections].reverse();
    const visible = this.showAllLog ? all : all.slice(0, 6);
    const lang = this.state.lang || "en";
    const caption = document.getElementById("log-caption");
    if (caption) {
      const days = all.length * 28;
      const which = visible.length === all.length ? "all" : "latest";
      caption.textContent = lang === "am"
        ? `ከ${all.length} መርፌዎች ${visible.length} እየታዩ ነው (${all.length} የ28 ቀን ዑደቶች = ${days} ቀናት)።`
        : lang === "om"
          ? `Lilmoota ${all.length} keessaa ${visible.length} agarsiifama (${all.length} marsaa guyyaa 28 = ${days} guyyaa).`
          : `Showing ${which} ${visible.length} of ${all.length} injections (${all.length} twenty-eight-day cycles = ${days} days).`;
    }
    const toggle = document.getElementById("log-toggle");
    if (toggle) {
      const showAll = lang === "am" ? "ሁሉንም መርፌዎች አሳይ" : lang === "om" ? "Lilmoota hunda agarsiisi" : "Show all injections";
      const showLatest = lang === "am" ? "የቅርብ 6 አሳይ" : lang === "om" ? "Dhiyoo 6 agarsiisi" : "Show latest 6";
      toggle.textContent = this.showAllLog ? showLatest : showAll;
    }
    const list = document.getElementById("injection-list");
    if (list) {
      list.replaceChildren();
      for (const date of visible) {
        const item = document.createElement("li");
        item.textContent = `${date} · ${this.ethiopianLabel(date)}`;
        list.append(item);
      }
    }
  }
}

export const App = { page: new Page() };

if (typeof document !== "undefined") {
  const page = App.page;
  page.render();
  document.getElementById("log-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const result = await page.logInjection({ date: String(data.get("date") || "") });
    const note = document.getElementById("log-note");
    if (note) note.textContent = result.ok ? "Saved on this device." : result.reason;
  });
  document.getElementById("log-toggle")?.addEventListener("click", () => {
    page.showAllLog = !page.showAllLog;
    page.render();
  });
  document.getElementById("log-overdue")?.addEventListener("click", () => {
    const result = page.loadOverdueSample();
    const note = document.getElementById("log-note");
    if (note) note.textContent = `Overdue sample loaded. Status ${result.schedule.status}. Pagume date ${result.pagume}.`;
  });
  document.getElementById("log-restore")?.addEventListener("click", () => {
    page.restoreSample();
    const note = document.getElementById("log-note");
    if (note) note.textContent = "Restored the sample log on this device.";
  });
  document.getElementById("log-undo")?.addEventListener("click", async () => {
    const result = await page.removeLastInjection();
    const note = document.getElementById("log-note");
    if (note) note.textContent = result.ok ? `Removed ${result.removed} on this device.` : result.reason;
  });
  document.getElementById("print-card")?.addEventListener("click", () => {
    const card = page.printCardModel();
    const host = document.getElementById("clinic-card");
    if (!host) return;
    host.hidden = false;
    host.innerHTML = `<h2>${card.title.en}</h2><p>${card.title.am}</p><p>${card.title.om}</p><p>${card.name}</p><p>${card.hospitalId}</p><p>Next ${card.nextDue} · ${card.nextDueEthiopian}</p><p>${card.adherencePercent}% ${card.adherenceClass}</p><p>${card.disclaimer.en}</p><p>${card.disclaimer.am}</p><p>${card.disclaimer.om}</p>`;
    window.print();
  });
}
