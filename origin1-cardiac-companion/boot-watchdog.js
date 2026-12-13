window.__assistantBoot = { done: false };

function redactBootMessage(value) {
  return String(value || "script error")
    .replace(/\b(?:sk-|gsk_|AIza|otari_|otk_)[A-Za-z0-9_-]{8,}\b/g, "[key removed]")
    .replace(/Bearer\s+\S+/gi, "Bearer [key removed]")
    .slice(0, 240);
}

window.addEventListener("error", (event) => {
  if (window.__assistantBoot.done) return;
  const box = document.getElementById("assistant-diagnostic");
  if (box && !box.textContent) box.textContent = `Assistant did not start: ${redactBootMessage(event && event.message)}`;
});

window.addEventListener("unhandledrejection", (event) => {
  if (window.__assistantBoot.done) return;
  const reason = event && event.reason;
  const message = reason && reason.message ? reason.message : "unhandled rejection";
  const box = document.getElementById("assistant-diagnostic");
  if (box && !box.textContent) box.textContent = `Assistant did not start: ${redactBootMessage(message)}`;
});
