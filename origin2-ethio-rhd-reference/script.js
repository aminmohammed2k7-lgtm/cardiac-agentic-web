// @ts-nocheck
import { convertCalendar, bpgNextDue, vitaminKFoods, listCardiacCenters } from "./reference-data.mjs";
import { pagumeWindow } from "./vendor/core-tools/ethiopian-calendar.mjs";

function mount(id, node) {
  const host = document.getElementById(id);
  if (host) {
    host.replaceChildren(node);
  }
}

function line(text, kind) {
  const node = document.createElement("p");
  node.textContent = text;
  if (kind) node.className = kind;
  return node;
}

function showCalendar(value) {
  const wrap = document.createElement("div");
  if (!value?.ok) {
    wrap.append(line(value?.reason || "Could not convert that date.", "result-error"));
    return wrap;
  }
  wrap.append(line(`${value.gregorian} is ${value.label}.`));
  return wrap;
}

function showDue(value) {
  const wrap = document.createElement("div");
  if (!value?.ok) {
    wrap.append(line(value?.reason || "Could not compute that date.", "result-error"));
    return wrap;
  }
  wrap.append(line(`Next date ${value.nextDue}, ${value.nextDueEthiopian.label}.`));
  wrap.append(line(`Status ${value.status}. Interval ${value.intervalDays} days.`));
  return wrap;
}

function showCenters(value) {
  const wrap = document.createElement("div");
  if (!value?.centers?.length) {
    wrap.append(line(value?.note || "No centers matched.", "result-error"));
    return wrap;
  }
  for (const center of value.centers) {
    const row = document.createElement("p");
    const name = document.createElement("strong");
    name.textContent = center.name;
    if (value.lang === "am") name.lang = "am";
    row.append(name, document.createTextNode(` ${center.city}. ${center.focus}`));
    wrap.append(row);
  }
  wrap.append(line(value.note));
  return wrap;
}
function showFoods(value) {
  const wrap = document.createElement("div");
  if (!value?.foods?.length) {
    wrap.append(line("No foods matched.", "result-error"));
    return wrap;
  }
  for (const food of value.foods) {
    const row = document.createElement("p");
    const name = document.createElement("strong");
    name.textContent = food.name;
    if (value.lang === "am") name.lang = "am";
    row.append(name, document.createTextNode(` (${food.vitaminK}). ${food.note}`));
    wrap.append(row);
  }
  return wrap;
}

if (typeof document !== "undefined") {
  document.getElementById("cal-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const gregorian = String(data.get("gregorian") || "");
    const ethiopian = String(data.get("ethiopian") || "");
    mount("cal-out", showCalendar(convertCalendar(gregorian ? { gregorian } : { ethiopian })));
  });
  document.getElementById("bpg-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    mount("bpg-out", showDue(bpgNextDue({ lastInjection: String(data.get("last") || "") })));
  });
  document.getElementById("food-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    mount("food-out", showFoods(vitaminKFoods({ query: String(data.get("q") || ""), lang: String(data.get("lang") || "en") })));
  });
  document.getElementById("center-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    mount("center-out", showCenters(listCardiacCenters({
      city: String(data.get("city") || ""),
      lang: String(data.get("lang") || "en"),
    })));
  });
  document.getElementById("run-reference")?.addEventListener("click", () => {
    const today = localToday();
    const sample = pagumeWindow(today);
    mount("cal-out", showCalendar(convertCalendar({ gregorian: sample.pagumeIso })));
    mount("bpg-out", showDue(bpgNextDue({ lastInjection: sample.lastInjection, asOf: today })));
    mount("food-out", showFoods(vitaminKFoods({ query: "gomen", lang: "en" })));
    mount("center-out", showCenters(listCardiacCenters({ city: "Bahir Dar", lang: "om" })));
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

