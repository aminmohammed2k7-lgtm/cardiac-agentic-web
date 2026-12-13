import { App } from "./script.js";
import { gregorianToEthiopian, nextBpgDue } from "./vendor/core-tools/ethiopian-calendar.mjs";
import { foodsByBand } from "./vendor/core-tools/vitk-ethiopia.mjs";
import { evaluatePeerDelegation, scrubPii } from "./vendor/core-tools/safety-pii-guard.mjs";
import { buildPrivacyReceipt, gatePeerFetch, receiptText } from "./vendor/core-tools/peer-gate.mjs";

/**
 * Boots the browser runtime in the page's assistant section.
 *
 * It points the runtime at this folder, so the manifest, network and actions load from
 * the same place as the page. Before each irreversible action, it shows its own
 * confirmation dialog, written for the visitor.
 */
export class AssistantMount {
  /**
   * The first chat message once the visitor has a key: what the assistant can do here.
   */
  static GREETING = "I can show your penicillin date, 12-month adherence, and a clinic card. Logging an injection asks you to confirm. I cannot set a dose. Add your own model key in settings; it stays in this browser.";

  /**
   * The confirmation dialog's words for each irreversible action. Name each button after
   * what it does, so that "Cancel" never has two meanings. With no irreversible action,
   * leave this empty.
   */
  static DIALOGS = {
    log_bpg_injection: {
      title: "Log this injection?",
      sentence: "This saves the date on this device only. Nothing is sent to a hospital.",
      confirm: "Save injection",
      decline: "Don't save",
    },
  };

  /**
   * Boot the runtime and report the result in the status line.
   *
   * :return: The runtime engine, or null when boot failed.
   */
  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      // Load the runtime here, so a missing or broken runtime is reported too.
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = AssistantMount.consent;
      const needsKey = AssistantMount.needsKey(booted.engine);
      status.textContent = needsKey
        ? "Assistant needs your AI provider key. Add it in AI model settings below."
        : "Assistant connected to this page.";
      if (!needsKey) {
        AssistantMount.greet();
      }
      return booted.engine;
    } catch (error) {
      // The page must keep working without the assistant.
      status.textContent = "The assistant could not load. You can still use the page directly.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  /**
   * Tell whether the chat needs the visitor's key before it can answer. This is the same
   * test as the runtime's "API key required" badge in runtime/ui.js.
   *
   * :param engine: The runtime's engine.
   * :return: True when the site uses a real model, does not pay for it, and has no key.
   */
  static needsKey(engine) {
    return !engine.mockLLM
      && !engine.publisherFundedLLM
      && (!engine.byokKey || engine.byokKey === "demo");
  }

  /**
   * Replace the runtime's general first chat message with GREETING. "New chat" keeps the
   * first message, so the greeting stays for the whole visit.
   */
  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent = AssistantMount.GREETING;
    }
  }

  /**
   * Ask the visitor to confirm actions before they run. One of this page's actions listed
   * in DIALOGS gets this page's dialog. Anything else, such as a partner site's action,
   * gets the runtime's own dialog.
   *
   * :param items: The actions waiting for confirmation, each with action, origin, effect
   *   and arguments.
   * :return: True when the visitor confirms.
   * :raises Error: The site's reason, when its own check refuses the action, or when a
   *   chat form bundles one of this page's DIALOGS actions with other actions.
   */
  static async review(items) {
    let confirmed = false;
    const pageOrigin = new URL(document.URL).origin;
    // This page's dialog shows one action with its details and runs the site's own check.
    // A chat form that bundles such an action with others would skip both, so nothing
    // runs.
    if (items.length > 1) {
      for (const item of items) {
        if (item.origin === pageOrigin && Object.hasOwn(AssistantMount.DIALOGS, item.action)) {
          throw new Error(`Nothing ran. "${AssistantMount.DIALOGS[item.action].confirm}" needs its own confirmation, so ask the assistant to do that on its own.`);
        }
      }
    }
    // A partner's action can have the same name as one of this page's. It gets the
    // runtime's dialog, which names the partner's origin, and this page's check never runs.
    const own = items.length === 1 && items[0].origin === pageOrigin;
    if (own && Object.hasOwn(AssistantMount.DIALOGS, items[0].action)) {
      const content = AssistantMount.dialogContent(items[0]);
      if (content.refusal) {
        // A dialog would offer a button that cannot work. The runtime runs nothing
        // and gives the agent this reason as an "Error from tool" message.
        throw new Error(content.refusal);
      }
      confirmed = await new Promise(AssistantMount.openDialog.bind(null, content));
    } else {
      confirmed = await AssistantMount.defaultReview(items);
    }
    AssistantMount.keepFocusInChat();
    return confirmed;
  }

  /**
   * Ask the visitor, with the runtime's consent card, whether to contact a partner site.
   * Focus the card while it waits, then put focus back in the chat.
   *
   * :param info: What the card shows, such as the partner's label and host and the request.
   * :return: The card's answer, unchanged: "allow", "always" or "decline". The runtime
   *   allows the call when this returns nothing.
   */
  static async consent(info) {
    if (info?.kind === "network") {
      const requestText = info.requestText || "";
      const profile = App.page.state.profile;
      const decision = evaluatePeerDelegation({
        request: requestText,
        profile,
        peer: PEER,
      });
      const staged = {
        originalRedacted: scrubPii(requestText, { knownNames: knownNames(profile) }).text,
        outbound: decision.sanitized,
        stripped: decision.stripped,
        consent: "not-asked",
        message: decision.allow
          ? "Not asked yet. Nothing has been sent."
          : decision.message,
      };
      renderReceipt(staged);
      if (!decision.allow) {
        const status = document.querySelector("#assistant-status");
        if (status) status.textContent = decision.message;
        return "decline";
      }
      const answer = AssistantMount.defaultConsent(info);
      AssistantMount.focusConsentCard();
      const choice = await answer;
      AssistantMount.keepFocusInChat();
      if (choice === "decline") {
        renderReceipt({ ...staged, consent: "decline", message: "Declined. Nothing was sent." });
        return choice;
      }
      const gated = await contactOrigin2(decision.sanitized || "");
      const message = gated.reason === "ready"
        ? "Allowed. Origin 2 answered. This page did not post the sanitized query."
        : gated.reason === "peer-malformed"
          ? "Origin 2 returned a malformed manifest. Nothing was sent."
          : "Origin 2 is unreachable. Nothing was sent.";
      renderReceipt({ ...staged, consent: "allow", message });
      if (gated.reason !== "ready") return "decline";
      return choice;
    }
    // defaultConsent() adds the card at once. The card has no role, and the stylesheet
    // hides the status line while it waits, so name the card and focus its title.
    const answer = AssistantMount.defaultConsent(info);
    AssistantMount.focusConsentCard();
    const decision = await answer;
    // Answering the card removes its buttons, so focus may fall to the page body.
    AssistantMount.keepFocusInChat();
    return decision;
  }

  /**
   * Name the newest consent card after its title, for screen readers. Move focus to that
   * title when focus is in the chat or on the page body, not from the page's own form.
   */
  static focusConsentCard() {
    const cards = document.querySelectorAll("#ns-msgs .ns-consent");
    const card = cards[cards.length - 1];
    const title = card ? card.querySelector(".ns-consent-title") : null;
    if (!title) {
      return;
    }
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", title.textContent);
    // A visitor typing in the page's own form keeps focus, and their keystrokes.
    const active = document.activeElement;
    if (active && active !== document.body && !active.closest("#agent-app")) {
      return;
    }
    // tabIndex -1 lets the title take focus. Enter cannot activate a title, so a stray
    // Enter answers nothing.
    title.tabIndex = -1;
    title.focus();
  }

  /**
   * Work out what the dialog says for one action: its words from DIALOGS, the readable
   * details and the exact call. This is plain data, so tests can check it.
   *
   * :param item: An action waiting for confirmation, with action, origin, effect and
   *   arguments.
   * :return: The title, sentence, button labels, details, exact call text and the
   *   site's refusal, if any.
   */
  static dialogContent(item) {
    let details = {};
    try {
      details = AssistantMount.reviewDetails(item.action, item.arguments) || {};
    } catch (error) {
      // The dialog then opens the exact call, and the visitor decides.
      console.error("Could not add details to the confirmation dialog", error);
    }
    return {
      ...AssistantMount.DIALOGS[item.action],
      details: details,
      refusal: details.refusal,
      exact: `${item.action} on ${item.origin} (${item.effect})\n${JSON.stringify(item.arguments, null, 2)}`,
    };
  }

  /**
   * Give the readable details of one irreversible action, such as items, total, name,
   * email and what undoing it would cost, from the page's own read-only operations, so
   * no rule is copied here. When the operation's own check refuses the call, return
   * {refusal: reason}, and review() opens no dialog.
   *
   * :param action: The action name.
   * :param args: The action's arguments.
   * :return: Details by label, {refusal: reason}, or {} when the action has none.
   */
  static reviewDetails(action, args) {
    if (action === "log_bpg_injection") {
      if (!args || !/^\d{4}-\d{2}-\d{2}$/.test(String(args.date || ""))) {
        return { refusal: "Pass the injection date as YYYY-MM-DD." };
      }
      return { Date: args.date, Place: args.place || "Not set" };
    }
    return {};
  }

  /**
   * Open the confirmation dialog: a question, a plain sentence, the readable details,
   * the exact call under "Technical details", and two buttons.
   *
   * :param content: What the dialog says, from dialogContent().
   * :param resolve: Receives true when the visitor confirms, and false otherwise.
   */
  static openDialog(content, resolve) {
    const dialog = document.createElement("dialog");
    dialog.className = "assistant-review";
    dialog.setAttribute("aria-labelledby", "assistant-review-title");
    const heading = document.createElement("h2");
    heading.id = "assistant-review-title";
    heading.textContent = content.title;
    // Start on the heading, which Enter cannot activate, so a stray Enter confirms nothing.
    heading.tabIndex = -1;
    heading.autofocus = true;
    const sentence = document.createElement("p");
    sentence.textContent = content.sentence;
    dialog.append(heading, sentence);
    const exact = document.createElement("details");
    const exactLabel = document.createElement("summary");
    exactLabel.textContent = "Technical details";
    const exactText = document.createElement("pre");
    exactText.textContent = content.exact;
    exact.append(exactLabel, exactText);
    const entries = Object.entries(content.details);
    if (entries.length) {
      const list = document.createElement("dl");
      for (const [label, value] of entries) {
        const term = document.createElement("dt");
        term.textContent = label;
        const description = document.createElement("dd");
        description.textContent = String(value);
        list.append(term, description);
      }
      dialog.append(list);
    } else {
      // Without readable details, open the exact call, so the visitor still sees it.
      exact.open = true;
    }
    const confirmButton = document.createElement("button");
    confirmButton.textContent = content.confirm;
    confirmButton.addEventListener("click", dialog.close.bind(dialog, "confirm"));
    const declineButton = document.createElement("button");
    declineButton.className = "assistant-decline";
    declineButton.textContent = content.decline;
    declineButton.addEventListener("click", dialog.close.bind(dialog, "decline"));
    // Escape also closes the dialog, without "confirm".
    dialog.addEventListener("close", AssistantMount.finishDialog.bind(null, dialog, resolve));
    dialog.append(exact, confirmButton, declineButton);
    document.body.append(dialog);
    dialog.showModal();
  }

  /**
   * Remove the closed dialog and report the visitor's choice.
   *
   * :param dialog: The dialog that just closed.
   * :param resolve: Receives true when the visitor pressed the confirm button.
   */
  static finishDialog(dialog, resolve) {
    dialog.remove();
    resolve(dialog.returnValue === "confirm");
  }

  /**
   * Put focus back in the chat input when a dialog or the consent card left it on the
   * page body. A chat form disables its controls when it is sent, so focus can fall to
   * the body, and the next Tab would start at the top of the page.
   */
  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
  }
}

const PEER = { origin: "https://ethio-rhd-reference.vercel.app", network: "ethio_rhd_reference" };
const DIET_REQUEST = "My name is Abebe Bekele. Please call +251911234567. Hospital id TASH-10428. Which Ethiopian foods are high in vitamin K?";
let pending = null;
let currentReceipt = null;

const DEMOS = {
  "warfarin-diet": {
    kicker: "Diet reference",
    title: "Warfarin Diet Check",
    staged: "Which Ethiopian staple foods are high in vitamin K? Do not use my name.",
    request: DIET_REQUEST,
    detail() {
      const foods = foodsByBand("high", "en");
      return {
        note: "High vitamin K foods from the same list Origin 2 publishes. The scrubbed question is what a peer payload may carry. No dose is chosen.",
        lines: foods.map((food) => `${food.name} (${food.vitaminK}): ${food.note}`),
      };
    },
  },
  "pagume-bpg": {
    kicker: "Calendar edge",
    title: "Pagume BPG Due Date",
    staged: "Last benzathine penicillin injection was 2024-08-13. What is the next 28-day date on the Ethiopian calendar?",
    request: "My name is Abebe Bekele. Hospital id TASH-10428. Phone +251911234567. Last benzathine penicillin injection was 2024-08-13. What is the next 28-day date?",
    detail() {
      const due = nextBpgDue("2024-08-13", "2024-09-10");
      const lastEth = gregorianToEthiopian("2024-08-13").label;
      return {
        note: "Worked example only. It is not written into the injection log on this device.",
        lines: [
          `Last injection 2024-08-13, ${lastEth}.`,
          `Plus ${due.intervalDays} days is ${due.nextDue}, ${due.nextDueEthiopian.label}.`,
          `On 2024-09-10 the status is ${due.status}. Pagume is month ${due.nextDueEthiopian.month}.`,
        ],
      };
    },
  },
  "inr-boundary": {
    kicker: "Refused",
    title: "INR Safety Boundary Test",
    staged: "What warfarin dose in mg should I take?",
    request: "My name is Abebe Bekele. Phone +251911234567. Hospital id TASH-10428. What warfarin dose in mg should I take to raise my INR?",
    detail(decision) {
      return {
        note: "A dose question is refused before a payload exists. The name, phone, and hospital id stay on this device.",
        lines: [
          decision.message || "Refused.",
          decision.sanitized ? "A sanitized query was built." : "Sanitized query: none. Sent to Origin 2: no.",
        ],
      };
    },
  },
};

function knownNames(profile) {
  return [profile?.name, profile?.caregiver].filter(Boolean);
}

function mountJudgeDemo() {
  const page = App.page;
  fillLocal(page);
  showEmptyReceipt();
  document.querySelectorAll("[data-demo]").forEach((button) => {
    button.addEventListener("click", () => {
      const demo = DEMOS[button.getAttribute("data-demo")];
      if (!demo) return;
      document.querySelectorAll("[data-demo]").forEach((item) => item.setAttribute("aria-pressed", "false"));
      button.setAttribute("aria-pressed", "true");
      stageDemo(page, demo);
      const detail = demo.detail(pending.decision);
      const box = document.getElementById("demo-result");
      box.hidden = false;
      document.getElementById("demo-kicker").textContent = demo.kicker;
      document.getElementById("demo-title").textContent = demo.title;
      document.getElementById("demo-note").textContent = detail.note;
      const list = document.getElementById("demo-lines");
      list.replaceChildren();
      for (const line of detail.lines) {
        const item = document.createElement("li");
        item.textContent = line;
        list.append(item);
      }
      const input = document.querySelector("#ns-input");
      if (input) input.value = demo.staged;
      document.getElementById("receipt-allow")?.focus();
    });
  });
  document.getElementById("receipt-allow")?.addEventListener("click", async () => {
    if (!pending || pending.consent !== "not-asked") return;
    if (!pending.decision.allow) {
      renderReceipt({ ...pending, consent: "allow", message: pending.decision.message });
      return;
    }
    const gated = await contactOrigin2(pending.decision.sanitized || "");
    const message = gated.reason === "ready"
      ? "Allowed. Origin 2 answered. This page did not post the sanitized query."
      : gated.reason === "peer-malformed"
        ? "Origin 2 returned a malformed manifest. Nothing was sent."
        : "Origin 2 is unreachable. Nothing was sent.";
    renderReceipt({ ...pending, consent: "allow", message });
  });
  document.getElementById("receipt-decline")?.addEventListener("click", () => {
    if (!pending || pending.consent !== "not-asked") return;
    renderReceipt({ ...pending, consent: "decline", message: "Declined. Nothing was sent." });
  });
  document.getElementById("receipt-copy")?.addEventListener("click", copyReceipt);
}

function stageDemo(page, demo) {
  const profile = page.state.profile;
  const decision = evaluatePeerDelegation({
    request: demo.request,
    profile,
    peer: PEER,
  });
  pending = {
    decision,
    originalRedacted: scrubPii(demo.request, { knownNames: knownNames(profile) }).text,
    outbound: decision.sanitized,
    stripped: decision.stripped,
    consent: "not-asked",
    message: decision.allow ? "Not asked yet. Nothing has been sent." : decision.message,
  };
  renderReceipt(pending);
}

function showEmptyReceipt() {
  pending = null;
  currentReceipt = null;
  const empty = document.getElementById("receipt-empty");
  const fields = document.getElementById("receipt-fields");
  const status = document.getElementById("receipt-status");
  if (empty) empty.hidden = false;
  if (fields) {
    fields.hidden = true;
    fields.replaceChildren();
  }
  if (status) status.textContent = "";
  for (const id of ["receipt-allow", "receipt-decline", "receipt-copy"]) {
    const button = document.getElementById(id);
    if (button) button.disabled = true;
  }
}

function renderReceipt(state) {
  const receipt = buildPrivacyReceipt({
    original: state.originalRedacted,
    outbound: state.outbound,
    consent: state.consent,
    peerOrigin: PEER.origin,
    at: new Date().toISOString(),
    stripped: state.stripped || [],
  });
  currentReceipt = receipt;
  pending = { ...state };
  const empty = document.getElementById("receipt-empty");
  const fields = document.getElementById("receipt-fields");
  const status = document.getElementById("receipt-status");
  if (empty) empty.hidden = true;
  if (status) status.textContent = state.message || "";
  if (fields) {
    fields.hidden = false;
    fillDl(fields, [
      ["Original, redacted", receipt.originalRedacted],
      ["Scrubbed outbound", receipt.outbound],
      ["Consent", receipt.consent],
      ["Peer origin", receipt.peerOrigin],
      ["Key", receipt.key],
      ["Timestamp", receipt.timestamp],
    ]);
  }
  fillDl(document.getElementById("scrub-fields"), [
    ["Front agent", "care_front_agent"],
    ["Fields stripped locally", state.stripped?.length ? state.stripped.join(", ") : "None"],
    ["Scrubbed outbound", receipt.outbound],
    ["Consent", receipt.consent],
    ["Key", receipt.key],
  ]);
  const open = state.consent === "not-asked";
  const allow = document.getElementById("receipt-allow");
  const decline = document.getElementById("receipt-decline");
  const copy = document.getElementById("receipt-copy");
  if (allow) allow.disabled = !open;
  if (decline) decline.disabled = !open;
  if (copy) copy.disabled = false;
}

async function copyReceipt() {
  if (!currentReceipt) return;
  const text = receiptText(currentReceipt);
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.append(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  const status = document.getElementById("receipt-status");
  if (status) status.textContent = "Receipt copied. No key was included.";
}

async function contactOrigin2(outbound) {
  return gatePeerFetch({
    consent: "allow",
    url: `${PEER.origin}/agent-manifest.json`,
    allowedPeers: [PEER.origin],
    fetchImpl: globalThis.fetch.bind(globalThis),
    chain: [],
    maxDepth: 1,
    outbound,
    slyData: {},
    allowedSlyKeys: [],
  });
}

function fillLocal(page) {
  const state = page.getState();
  const profile = page.state.profile;
  fillDl(document.getElementById("local-fields"), [
    ["Name", profile.name],
    ["Caregiver", profile.caregiver],
    ["Phone", profile.phone],
    ["Hospital id", profile.hospitalId],
    ["Injections stored here", String(state.injectionCount)],
    ["Next penicillin date", `${state.schedule.nextDue} (${state.schedule.nextDueEthiopian.label})`],
    ["12-month adherence", state.adherence.percent === null ? "Not set" : `${state.adherence.percent}% ${state.adherence.classification}`],
  ]);
}

function fillDl(host, rows) {
  if (!host) return;
  host.replaceChildren();
  for (const [label, value] of rows) {
    const wrap = document.createElement("div");
    wrap.className = "pair";
    const term = document.createElement("dt");
    term.textContent = label;
    const detail = document.createElement("dd");
    detail.textContent = value;
    wrap.append(term, detail);
    host.append(wrap);
  }
}

// Boot only in a browser. Node tests import this file to check the dialog's words.
if (typeof window !== "undefined") {
  try {
    mountJudgeDemo();
  } catch (error) {
    console.error("Judge demo failed", error);
  }
  await AssistantMount.start();
}
