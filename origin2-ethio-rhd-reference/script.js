// @ts-nocheck
import { convertCalendar, bpgNextDue, vitaminKFoods, listCardiacCenters, CENTERS } from "./reference-data.mjs";
import { pagumeWindow, gregorianToEthiopian } from "./vendor/core-tools/ethiopian-calendar.mjs";
import { fill, lang, t } from "./i18n.mjs";

const shown = { cal: null, due: null, food: null, center: null };

function mount(id, node) {
  const host = document.getElementById(id);
  if (host) host.replaceChildren(node);
}

function line(text, kind) {
  const node = document.createElement("p");
  node.textContent = text;
  if (kind) node.className = kind;
  return node;
}

function setInvalid(ids, invalid) {
  for (const id of ids) {
    const node = document.getElementById(id);
    if (!node) continue;
    if (invalid) node.setAttribute("aria-invalid", "true");
    else node.removeAttribute("aria-invalid");
  }
}

function showCalendar(value) {
  const wrap = document.createElement("div");
  if (!value?.ok) {
    wrap.append(line(t(lang(), "errConvert"), "result-error"));
    return wrap;
  }
  wrap.append(line(fill(lang(), "lineIs", { gregorian: value.gregorian, label: value.label })));
  return wrap;
}

function showDue(value) {
  const wrap = document.createElement("div");
  if (!value?.ok) {
    wrap.append(line(t(lang(), "errDue"), "result-error"));
    return wrap;
  }
  const status = t(lang(), `status_${value.status}`);
  wrap.append(line(fill(lang(), "lineNext", { date: value.nextDue, label: value.nextDueEthiopian.label })));
  wrap.append(line(fill(lang(), "lineStatus", {
    status: status === `status_${value.status}` ? value.status : status,
    days: value.intervalDays,
  })));
  return wrap;
}

function showCenters(value) {
  const wrap = document.createElement("div");
  if (!value?.centers?.length) {
    wrap.append(line(t(lang(), "errNoCenter"), "result-error"));
    return wrap;
  }
  for (const center of value.centers) {
    const row = document.createElement("p");
    if (value.lang === "am") row.lang = "am";
    const name = document.createElement("strong");
    name.textContent = center.name;
    row.append(name, document.createTextNode(` ${center.city}. ${center.focus}`));
    wrap.append(row);
  }
  wrap.append(line(t(lang(), "centerNote"), "result-empty"));
  return wrap;
}

function showFoods(value) {
  const wrap = document.createElement("div");
  if (!value?.foods?.length) {
    wrap.append(line(t(lang(), "errNoFood"), "result-error"));
    return wrap;
  }
  for (const food of value.foods) {
    const row = document.createElement("p");
    if (value.lang === "am") row.lang = "am";
    const name = document.createElement("strong");
    name.textContent = food.name;
    const bandKey = { high: "bandHigh", moderate: "bandModerate", low: "bandLow", variable: "bandVariable" }[food.vitaminK];
    const band = bandKey ? t(value.lang, bandKey) : food.vitaminK;
    row.append(name, document.createTextNode(` (${band}). ${food.note}`));
    wrap.append(row);
  }
  wrap.append(line(t(lang(), "foodDisclaimer"), "result-empty"));
  return wrap;
}

function paintShown() {
  if (shown.cal) mount("cal-out", showCalendar(shown.cal));
  if (shown.due) mount("bpg-out", showDue(shown.due));
  if (shown.food) mount("food-out", showFoods(shown.food));
  if (shown.center) mount("center-out", showCenters(shown.center));
  const run = document.getElementById("run-status");
  if (run && !run.hidden) run.textContent = t(lang(), "runDone");
}

function paintStaticTables(code) {
  const chosen = ["en", "am", "om"].includes(code) ? code : "en";
  for (const food of vitaminKFoods({ lang: chosen }).foods) {
    const cell = document.querySelector(`[data-food-note="${food.id}"]`);
    if (!cell) continue;
    cell.textContent = food.note;
    if (chosen === "am") cell.lang = "am";
    else cell.removeAttribute("lang");
  }
  for (const center of CENTERS) {
    const cell = document.querySelector(`[data-center-focus="${center.id}"]`);
    if (!cell) continue;
    cell.textContent = center.focus[chosen] || center.focus.en;
    if (chosen === "am") cell.lang = "am";
    else cell.removeAttribute("lang");
    const cityCell = document.querySelector(`[data-center-city="${center.id}"]`);
    if (!cityCell) continue;
    const city = center.city[chosen] || center.city.en;
    cityCell.textContent = city;
    if (chosen === "am") cityCell.lang = "am";
    else cityCell.removeAttribute("lang");
  }
  const foodLang = document.getElementById("food-lang");
  const centerLang = document.getElementById("center-lang");
  if (foodLang) foodLang.value = chosen;
  if (centerLang) centerLang.value = chosen;
  if (shown.food) {
    const query = document.getElementById("food-q")?.value || "";
    shown.food = vitaminKFoods({ query, lang: chosen });
  }
  if (shown.center) {
    const city = document.getElementById("center-city")?.value || "";
    shown.center = listCardiacCenters({ city, lang: chosen });
  }
  if (shown.cal) {
    const gregorian = document.getElementById("cal-gregorian")?.value?.trim() || shown.cal.gregorian || "";
    const ethiopian = document.getElementById("cal-ethiopian")?.value?.trim() || "";
    if (gregorian) shown.cal = convertCalendar({ gregorian, lang: chosen });
    else if (ethiopian) shown.cal = convertCalendar({ ethiopian, lang: chosen });
  }
  if (shown.due?.lastInjection || document.getElementById("bpg-last")?.value) {
    const last = document.getElementById("bpg-last")?.value?.trim() || shown.due?.lastInjection || "";
    if (last) {
      shown.due = bpgNextDue({
        lastInjection: last,
        asOf: shown.due?.asOf || last,
        lang: chosen,
      });
    }
  }
  for (const cell of document.querySelectorAll("[data-eth-from]")) {
    const iso = cell.getAttribute("data-eth-from");
    cell.textContent = gregorianToEthiopian(iso, chosen).label;
    if (chosen === "am") cell.lang = "am";
    else cell.removeAttribute("lang");
  }
}

if (typeof document !== "undefined") {
  window.__repaintTables = () => paintStaticTables(lang());
  window.__repaintReference = paintShown;
  document.getElementById("cal-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const gregorian = String(data.get("gregorian") || "").trim();
    const ethiopian = String(data.get("ethiopian") || "").trim();
    const value = convertCalendar({ ...(gregorian ? { gregorian } : { ethiopian }), lang: lang() });
    const usedGregorian = gregorian.length > 0;
    shown.cal = value;
    setInvalid(["cal-gregorian"], (usedGregorian || ethiopian.length === 0) && !value.ok);
    setInvalid(["cal-ethiopian"], !usedGregorian && ethiopian.length > 0 && !value.ok);
    mount("cal-out", showCalendar(value));
  });
  document.getElementById("bpg-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = bpgNextDue({ lastInjection: String(data.get("last") || "").trim(), lang: lang() });
    shown.due = value;
    setInvalid(["bpg-last"], !value.ok);
    mount("bpg-out", showDue(value));
  });
  document.getElementById("food-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = vitaminKFoods({ query: String(data.get("q") || "").trim(), lang: String(data.get("lang") || "en") });
    shown.food = value;
    setInvalid(["food-q"], !value.foods?.length);
    mount("food-out", showFoods(value));
  });
  document.getElementById("center-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = listCardiacCenters({
      city: String(data.get("city") || "").trim(),
      lang: String(data.get("lang") || "en"),
    });
    shown.center = value;
    setInvalid(["center-city"], !value.centers?.length);
    mount("center-out", showCenters(value));
  });
  document.getElementById("run-reference")?.addEventListener("click", () => {
    const today = localToday();
    const sample = pagumeWindow(today);
    const code = lang();
    const gregorian = document.getElementById("cal-gregorian");
    const ethiopian = document.getElementById("cal-ethiopian");
    const last = document.getElementById("bpg-last");
    const foodQ = document.getElementById("food-q");
    const foodLang = document.getElementById("food-lang");
    const cityInput = document.getElementById("center-city");
    const centerLang = document.getElementById("center-lang");
    if (gregorian) gregorian.value = sample.pagumeIso;
    if (ethiopian) ethiopian.value = "";
    if (last) last.value = sample.lastInjection;
    if (foodQ) foodQ.value = "gomen";
    if (foodLang) foodLang.value = code;
    if (cityInput) cityInput.value = "Bahir Dar";
    if (centerLang) centerLang.value = code;
    shown.cal = convertCalendar({ gregorian: sample.pagumeIso, lang: code });
    shown.due = bpgNextDue({ lastInjection: sample.lastInjection, asOf: today, lang: code });
    shown.food = vitaminKFoods({ query: "gomen", lang: code });
    shown.center = listCardiacCenters({ city: "Bahir Dar", lang: code });
    setInvalid(["cal-gregorian", "cal-ethiopian", "bpg-last", "food-q", "center-city"], false);
    paintShown();
    const run = document.getElementById("run-status");
    if (run) {
      run.hidden = false;
      run.textContent = t(lang(), "runDone");
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("try-heading")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  });
}

function localToday() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}
