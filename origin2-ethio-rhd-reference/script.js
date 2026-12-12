// @ts-nocheck
import { convertCalendar, bpgNextDue, vitaminKFoods } from "./reference-data.mjs";

function mount(id, node) {
  const host = document.getElementById(id);
  if (host) {
    host.replaceChildren(node);
  }
}

function line(text) {
  const node = document.createElement("p");
  node.textContent = text;
  return node;
}

function showCalendar(value) {
  const wrap = document.createElement("div");
  if (!value?.ok) {
    wrap.append(line(value?.reason || "Could not convert that date."));
    return wrap;
  }
  wrap.append(line(`${value.gregorian} is ${value.label}.`));
  return wrap;
}

function showDue(value) {
  const wrap = document.createElement("div");
  if (!value?.ok) {
    wrap.append(line(value?.reason || "Could not compute that date."));
    return wrap;
  }
  wrap.append(line(`Next date ${value.nextDue}, ${value.nextDueEthiopian.label}.`));
  wrap.append(line(`Status ${value.status}. Interval ${value.intervalDays} days.`));
  return wrap;
}

function showFoods(value) {
  const wrap = document.createElement("div");
  if (!value?.foods?.length) {
    wrap.append(line("No foods matched."));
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
}
