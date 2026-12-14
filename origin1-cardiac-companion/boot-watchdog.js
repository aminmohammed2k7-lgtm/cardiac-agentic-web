window.__assistantBoot = { done: false };

function redactBootMessage(value) {
  return String(value || "script error")
    .replace(/\b(?:sk-|gsk_|AIza|otari_|otk_)[A-Za-z0-9_-]{8,}\b/g, "[key removed]")
    .replace(/Bearer\s+\S+/gi, "Bearer [key removed]")
    .slice(0, 240);
}

window.addEventListener("error", (event) => {
  if (window.__assistantBoot.done) return;
  showBootFault(event && event.message);
});

window.addEventListener("unhandledrejection", (event) => {
  if (window.__assistantBoot.done) return;
  const reason = event && event.reason;
  const message = reason && reason.message ? reason.message : "unhandled rejection";
  showBootFault(message);
});

function bootPhrase(key, fallback) {
  try {
    const fn = window.__originPhrase;
    if (typeof fn === "function") {
      const value = fn(key);
      if (value && value !== key) return value;
    }
  } catch {
    // Keep the English fallback when the page script has not started.
  }
  return fallback;
}

function showBootFault(message) {
  const box = document.getElementById("assistant-diagnostic");
  if (box && !box.textContent) {
    box.hidden = false;
    const detail = redactBootMessage(message);
    box.textContent = bootPhrase("bootFault", "Assistant did not start: {detail}").replace("{detail}", detail);
  }
  const badge = document.getElementById("mount-badge");
  if (badge && badge.dataset.state === "checking") {
    badge.dataset.state = "page-only";
    badge.textContent = bootPhrase("badgePageOnly", "Page works without the assistant");
  }
}
