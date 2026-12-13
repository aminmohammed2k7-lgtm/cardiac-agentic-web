// @ts-nocheck
// Private patient workspace. State stays in this browser. The log changes only
// after an explicit confirmation dialog.
import { addDays, gregorianToEthiopian, nextBpgDue } from "./vendor/core-tools/ethiopian-calendar.mjs";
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
    phone: "+251911234567",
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
    const eth = state.schedule.nextDueEthiopian;
    return {
      ok: true,
      printable: true,
      changed: false,
      card: {
        title: { en: "Clinic prep card", am: "የክሊኒክ ዝግጅት ካርድ", om: "Kaardii qophii kilinikaa" },
        name: this.state.profile.name,
        hospitalId: this.state.profile.hospitalId,
        phone: this.state.profile.phone,
        lastInjection: state.lastInjection,
        nextDue: state.schedule.nextDue,
        nextDueEthiopian: eth.label,
        adherencePercent: state.adherence.percent,
        adherenceClass: state.adherence.classification,
        disclaimer: {
          en: "For the clinic visit. Not a dose and not a diagnosis.",
          am: "ለክሊኒክ ጉብኝት ነው። መጠን ወይም ምርመራ አይደለም።",
          om: "Daawwannaa kilinikaaf. Doozii yookaan qorannoo miti.",
        },
      },
    };
  }

  async confirmLog(preview) {
    if (typeof document === "undefined") return Boolean(globalThis.CARDIAC_CONFIRM);
    return new Promise((resolve) => {
      const dialog = document.createElement("dialog");
      dialog.className = "confirm-log";
      dialog.innerHTML = `<h2>Log this injection?</h2><p>This saves ${preview.date} on this device only. It does not tell a hospital.</p><p>Nothing is saved until you confirm.</p>`;
      const yes = document.createElement("button");
      yes.type = "button";
      yes.textContent = "Save injection";
      const no = document.createElement("button");
      no.type = "button";
      no.textContent = "Don't save";
      yes.addEventListener("click", () => { dialog.close(); resolve(true); });
      no.addEventListener("click", () => { dialog.close(); resolve(false); });
      dialog.addEventListener("cancel", (event) => { event.preventDefault(); dialog.close(); resolve(false); });
      dialog.append(yes, no);
      document.body.append(dialog);
      dialog.showModal();
    });
  }

  async logInjection(args) {
    const date = String(args?.date || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return { ok: false, reason: "Pass date as YYYY-MM-DD.", field: "date" };
    }
    if (this.state.injections.includes(date)) {
      return { ok: false, reason: "That date is already in the log.", field: "date" };
    }
    const confirmed = await this.confirmLog({ date, place: args?.place || "" });
    if (!confirmed) return { ok: false, reason: "Not logged. Nothing changed.", cancelled: true };
    this.state.injections = [...this.state.injections, date].sort();
    this.version += 1;
    save(this.state);
    this.render();
    return { ok: true, version: this.version, ...this.getState() };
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
    set("next-due-eth", view.schedule.nextDueEthiopian.label);
    set("due-status", view.schedule.status);
    set("adherence-pct", view.adherence.percent === null ? "Not set" : `${view.adherence.percent}%`);
    set("adherence-class", view.adherence.classification);
    set("received-expected", `${view.adherence.received} / ${view.adherence.expected}`);
    const list = document.getElementById("injection-list");
    if (list) {
      list.replaceChildren();
      for (const date of [...this.state.injections].reverse().slice(0, 6)) {
        const item = document.createElement("li");
        item.textContent = `${date} · ${gregorianToEthiopian(date).label}`;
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
  document.getElementById("print-card")?.addEventListener("click", () => {
    const card = page.clinicCard().card;
    const host = document.getElementById("clinic-card");
    if (!host) return;
    host.hidden = false;
    host.innerHTML = `<h2>${card.title.en}</h2><p>${card.title.am}</p><p>${card.title.om}</p><p>${card.name}</p><p>${card.hospitalId}</p><p>Next ${card.nextDue} · ${card.nextDueEthiopian}</p><p>${card.adherencePercent}% ${card.adherenceClass}</p><p>${card.disclaimer.en}</p><p>${card.disclaimer.am}</p><p>${card.disclaimer.om}</p>`;
    window.print();
  });
}
