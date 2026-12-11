// @ts-nocheck
import { convertCalendar, bpgNextDue, vitaminKFoods, listCardiacCenters } from "./reference-data.mjs";

function print(id, value) {
  const node = document.getElementById(id);
  if (node) node.textContent = typeof value === "string" ? value : JSON.stringify(value, null, 2);
}

if (typeof document !== "undefined") {
  document.getElementById("cal-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const gregorian = String(data.get("gregorian") || "");
    const ethiopian = String(data.get("ethiopian") || "");
    print("cal-out", convertCalendar(gregorian ? { gregorian } : { ethiopian }));
  });
  document.getElementById("bpg-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    print("bpg-out", bpgNextDue({ lastInjection: String(data.get("last") || "") }));
  });
  document.getElementById("food-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    print("food-out", vitaminKFoods({ query: String(data.get("q") || ""), lang: String(data.get("lang") || "en") }));
  });
  print("centers-out", listCardiacCenters({}));
}
