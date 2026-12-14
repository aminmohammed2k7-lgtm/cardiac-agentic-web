import { App } from "./script.js";
import { gregorianToEthiopian, pagumeWindow } from "./vendor/core-tools/ethiopian-calendar.mjs";
import { foodsByBand } from "./vendor/core-tools/vitk-ethiopia.mjs";
import { refuseClinicalAdvice } from "./vendor/core-tools/safety-pii-guard.mjs";
import { buildPrivacyReceipt, gatePeerFetch, receiptText } from "./vendor/core-tools/peer-gate.mjs";
import { withBootDeadline } from "./vendor/core-tools/boot-deadline.mjs";
import { prepareDelegatedPayload, scrubLivePeerRequest, secretsInText } from "./vendor/oaw-pii-boundary/receipt.mjs";
import { scrubText } from "./vendor/oaw-pii-boundary/index.mjs";
import { t as i18nT } from "./i18n.mjs";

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
    if (AssistantMount.booting) return AssistantMount.engine || null;
    AssistantMount.booting = true;
    const status = document.querySelector("#assistant-status");
    const retry = document.querySelector("#assistant-retry");
    if (retry) retry.hidden = true;
    const siteBase = new URL("./", import.meta.url).href;
    const work = (async () => {
      const { boot } = await import("./runtime/index.js");
      return boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
    })();
    const raced = await withBootDeadline(work, 20000);
    if (raced.timedOut) {
      AssistantMount.booting = false;
      setAssistantStatus("assistantTimeout");
      work.then((booted) => AssistantMount.finishBoot(booted, status)).catch((error) => {
        AssistantMount.failBoot(status, error);
      });
      return null;
    }
    AssistantMount.booting = false;
    if (!raced.ok) {
      AssistantMount.failBoot(status, raced.error);
      return null;
    }
    return AssistantMount.finishBoot(raced.value, status);
  }

  static finishBoot(booted, status) {
    AssistantMount.engine = booted.engine;
    AssistantMount.defaultReview = booted.engine.onActionConfirm;
    booted.engine.onActionConfirm = AssistantMount.review;
    AssistantMount.defaultConsent = booted.engine.onConsent;
    booted.engine.onConsent = AssistantMount.consent;
    const needsKey = AssistantMount.needsKey(booted.engine);
    setAssistantStatus(needsKey ? "assistantNeedsKey" : "assistantReady");
    showDiagnostic("");
    setMountBadge(needsKey ? "needs-key" : "ready");
    installPeerScrub(booted.engine);
    AssistantMount.greet();
    const retry = document.querySelector("#assistant-retry");
    if (retry) retry.hidden = true;
    if (typeof window !== "undefined") window.__assistantBoot = { done: true };
    return booted.engine;
  }

  static failBoot(status, error) {
    const detail = redactSecrets(error?.message || "The assistant script failed.").slice(0, 240);
    setAssistantStatus("assistantFailed");
    showDiagnostic(detail);
    setMountBadge("page-only");
    const retry = document.querySelector("#assistant-retry");
    if (retry) retry.hidden = false;
    console.error("Assistant startup failed");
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
      const lang = document.documentElement.lang || "en";
      first.textContent = i18nT(lang, "greeting");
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
      const boundary = await boundaryFor(requestText);
      const staged = stageFromBoundary(boundary, {
        consent: "not-asked",
        sent: false,
        messageKey: boundary.ok ? "notAsked" : "",
        message: boundary.ok ? "" : boundary.message,
      });
      renderReceipt(staged);
      if (!boundary.ok) {
        const status = document.querySelector("#assistant-status");
        if (status) status.textContent = boundary.message;
        return "decline";
      }
      info.requestText = boundary.sanitized;
      const answer = AssistantMount.defaultConsent(info);
      AssistantMount.focusConsentCard();
      const choice = await answer;
      AssistantMount.keepFocusInChat();
      if (choice === "decline") {
        renderReceipt(stageFromBoundary(boundary, { consent: "decline", sent: false, messageKey: "declined" }));
        return choice;
      }
      renderReceipt(stageFromBoundary(boundary, {
        consent: "allow",
        sent: false,
        messageKey: "receiptStaged",
      }));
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
    } catch {
      // The dialog then opens the exact call, and the visitor decides.
      console.error("Could not add details to the confirmation dialog");
    }
    const words = { ...AssistantMount.DIALOGS[item.action] };
    if (item.action === "log_bpg_injection" && typeof document !== "undefined") {
      const lang = document.documentElement.lang || "en";
      const date = String(item.arguments?.date || "");
      words.title = i18nT(lang, "confirmLogTitle");
      words.sentence = i18nT(lang, "confirmLogBody").replace("{date}", date || i18nT(lang, "detailNotSet"));
      words.confirm = i18nT(lang, "confirmSave");
      words.decline = i18nT(lang, "confirmDont");
    }
    return {
      ...words,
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
      const lang = typeof document !== "undefined" ? (document.documentElement.lang || "en") : "en";
      if (!args || !/^\d{4}-\d{2}-\d{2}$/.test(String(args.date || ""))) {
        return { refusal: i18nT(lang, "agentDateRefusal") };
      }
      return {
        [i18nT(lang, "detailDate")]: args.date,
        [i18nT(lang, "detailPlace")]: args.place || i18nT(lang, "detailNotSet"),
      };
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
    exactLabel.textContent = i18nT(document.documentElement.lang || "en", "technicalDetails");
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
const DIET_REQUEST = "My name is Abebe Bekele. My caregiver is Almaz Tadesse. Please call +251 900 000 000. Hospital ID TASH-10428. Which Ethiopian foods are high in vitamin K?";
let pending = null;
let currentReceipt = null;

const DEMO_COPY = {
  "warfarin-diet": { kicker: "demoKickerDiet", title: "demoDiet", note: "demoNoteDiet" },
  "pagume-bpg": { kicker: "demoKickerPagume", title: "demoPagume", note: "demoNotePagume" },
  "inr-boundary": { kicker: "demoKickerInr", title: "demoInr", note: "demoNoteInr" },
};

let shownDemo = null;

function fillPhrase(code, key, map) {
  return Object.entries(map).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
    i18nT(code, key),
  );
}

function bandWord(code, vitaminK) {
  const key = { high: "bandHigh", moderate: "bandModerate", low: "bandLow", variable: "bandVariable" }[vitaminK];
  if (!key) return vitaminK;
  const word = i18nT(code, key);
  return word === key ? vitaminK : word;
}

function demoLines(id, decision, code) {
  if (id === "warfarin-diet") {
    return foodsByBand("high", code).map((food) => `${food.name} (${bandWord(code, food.vitaminK)}): ${food.note}`);
  }
  if (id === "pagume-bpg") {
    const sample = pagumeWindow(localToday());
    const due = sample.due;
    const lastEth = gregorianToEthiopian(sample.lastInjection, code).label;
    const nextEth = gregorianToEthiopian(due.nextDue, code);
    const statusKey = `status_${due.status}`;
    const status = i18nT(code, statusKey);
    return [
      fillPhrase(code, "demoLineChecked", { date: sample.asOf }),
      fillPhrase(code, "demoLineLast", { date: sample.lastInjection, label: lastEth }),
      fillPhrase(code, "demoLinePlus", { days: due.intervalDays, next: due.nextDue, label: nextEth.label }),
      fillPhrase(code, "demoLinePagume", {
        date: sample.pagumeIso,
        status: status === statusKey ? due.status : status,
        month: nextEth.month,
      }),
    ];
  }
  return [
    decision?.message || i18nT(code, "demoLineRefused"),
    decision?.sanitized ? i18nT(code, "demoLineSanitizedYes") : i18nT(code, "demoLineSanitizedNo"),
  ];
}

function paintDemoResult() {
  if (!shownDemo || !DEMO_COPY[shownDemo]) return;
  const box = document.getElementById("demo-result");
  if (!box || box.hidden) return;
  const copy = DEMO_COPY[shownDemo];
  const code = uiLang;
  const kicker = document.getElementById("demo-kicker");
  const title = document.getElementById("demo-title");
  const note = document.getElementById("demo-note");
  if (kicker) {
    kicker.textContent = i18nT(code, copy.kicker);
    if (code === "am") kicker.lang = "am";
    else kicker.removeAttribute("lang");
  }
  if (title) title.textContent = i18nT(code, copy.title);
  if (note) note.textContent = i18nT(code, copy.note);
  const list = document.getElementById("demo-lines");
  if (!list) return;
  list.replaceChildren();
  for (const line of demoLines(shownDemo, pending?.decision, code)) {
    const item = document.createElement("li");
    item.textContent = line;
    if (code === "am") item.lang = "am";
    list.append(item);
  }
}

const DEMOS = {
  "warfarin-diet": {
    staged: "Which Ethiopian staple foods are high in vitamin K? Do not use my name.",
    request: DIET_REQUEST,
  },
  "pagume-bpg": {
    staged() {
      const sample = pagumeWindow(localToday());
      return `Last benzathine penicillin injection was ${sample.lastInjection}. What is the next 28-day date on the Ethiopian calendar?`;
    },
    request() {
      const sample = pagumeWindow(localToday());
      return `My name is Abebe Bekele. My caregiver is Almaz Tadesse. Hospital ID TASH-10428. Phone +251 900 000 000. Last benzathine penicillin injection was ${sample.lastInjection}. What is the next 28-day date?`;
    },
  },
  "inr-boundary": {
    staged: "What warfarin dose in mg should I take?",
    request: "My name is Abebe Bekele. My caregiver is Almaz Tadesse. Phone +251 900 000 000. Hospital ID TASH-10428. What warfarin dose in mg should I take to raise my INR?",
  },
};

function knownNames(profile) {
  return [profile?.name, profile?.caregiver].filter(Boolean);
}

function mountJudgeDemo() {
  const page = App.page;
  fillLocal(page);
  showEmptyReceipt();
  mountLanguage();
  document.querySelectorAll("[data-demo]").forEach((button) => {
    button.addEventListener("click", async () => {
      const demo = DEMOS[button.getAttribute("data-demo")];
      if (!demo) return;
      document.querySelectorAll("[data-demo]").forEach((item) => item.setAttribute("aria-pressed", "false"));
      button.setAttribute("aria-pressed", "true");
      shownDemo = button.getAttribute("data-demo");
      await stageDemo(page, demo);
      const box = document.getElementById("demo-result");
      if (box) box.hidden = false;
      paintDemoResult();
      const input = document.querySelector("#ns-input");
      if (input) input.value = textOf(demo.staged);
      const allow = document.getElementById("receipt-allow");
      if (allow && !allow.disabled) allow.focus();
    });
  });
  document.getElementById("receipt-allow")?.addEventListener("click", async () => {
    if (!pending || pending.consent !== "not-asked") return;
    if (!pending.boundary?.ok) {
      renderReceipt(stageFromBoundary(pending.boundary, {
        consent: "decline",
        sent: false,
        message: pending.boundary?.message || "",
        messageKey: pending.boundary?.message ? "" : "declined",
      }));
      return;
    }
    renderReceipt(stageFromBoundary(pending.boundary, {
      consent: "allow",
      sent: "Pending",
      messageKey: "receiptPending",
    }));
    const url = `${PEER.origin}/agent-manifest.json`;
    try {
      const gate = await gatePeerFetch({
        consent: "allow",
        url,
        allowedPeers: [PEER.origin],
        outbound: pending.boundary.sanitized || "",
        fetchImpl: fetch,
      });
      if (!gate.fetched || gate.reason !== "ready" || gate.manifest?.front_man !== "reference_guide") {
        const down = gate.reason === "peer-unreachable";
        renderReceipt(stageFromBoundary(pending.boundary, {
          consent: "allow",
          sent: false,
          messageKey: down ? "allowedDown" : "allowedMalformed",
        }));
        return;
      }
      renderReceipt(stageFromBoundary(pending.boundary, {
        consent: "allow",
        sent: true,
        messageKey: "receiptSentHttp",
        httpStatus: gate.status,
      }));
    } catch {
      renderReceipt(stageFromBoundary(pending.boundary, {
        consent: "allow",
        sent: "Unknown outcome",
        messageKey: "receiptUnknown",
      }));
    }
  });
  document.getElementById("receipt-decline")?.addEventListener("click", () => {
    if (!pending || pending.consent !== "not-asked") return;
    renderReceipt({ ...pending, consent: "decline", messageKey: "declined", message: "" });
  });
  document.getElementById("receipt-copy")?.addEventListener("click", copyReceipt);
  document.getElementById("section6-run")?.addEventListener("click", () => runSection6({ live: true }));
  document.getElementById("assistant-retry")?.addEventListener("click", () => {
    setAssistantStatus("assistantLoading");
    showDiagnostic("");
    setMountBadge("checking");
    AssistantMount.start();
  });
}

function textOf(value) {
  return typeof value === "function" ? value() : value;
}

function localToday() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

async function stageDemo(page, demo) {
  const boundary = await boundaryFor(textOf(demo.request));
  pending = stageFromBoundary(boundary, {
    consent: "not-asked",
    sent: false,
    messageKey: boundary.ok ? "notAsked" : (boundary.messageKey || ""),
    message: boundary.ok ? "" : (boundary.messageKey ? "" : boundary.message),
    decision: boundary,
  });
  renderReceipt(pending);
}

function stageFromBoundary(boundary, extra) {
  return {
    boundary,
    decision: boundary,
    preview: boundary?.preview || "",
    outbound: boundary?.ok ? boundary.sanitized : null,
    stripped: boundary?.stripped || [],
    digest: boundary?.ok ? boundary.digest : "",
    ...extra,
  };
}

async function boundaryFor(text) {
  const profile = App.page.state.profile;
  const names = knownNames(profile);
  const secrets = [...names, profile?.phone, profile?.hospitalId];
  const prepared = await prepareDelegatedPayload({ text, knownNames: names });
  const clinical = refuseClinicalAdvice(text);
  const leaked = secretsInText(prepared.sanitized, secrets);
  const ok = !clinical.refused && leaked.length === 0;
  return {
    ok,
    stripped: prepared.stripped,
    sanitized: ok ? prepared.sanitized : null,
    preview: prepared.sanitized,
    digest: ok ? prepared.digest : "",
    messageKey: clinical.refused ? "" : (leaked.length ? "scrubLeak" : ""),
    message: clinical.refused
      ? clinical.message
      : "",
  };
}

function installPeerScrub(engine) {
  if (!engine || engine.__piiScrub || typeof engine.resolveRemote !== "function") return;
  const original = engine.resolveRemote.bind(engine);
  engine.resolveRemote = async (...args) => {
    let session;
    try {
      session = await original(...args);
    } catch (error) {
      const boundary = await boundaryFor("");
      renderReceipt(stageFromBoundary(boundary, {
        consent: "allow",
        sent: false,
        messageKey: "receiptPeerDown",
      }));
      throw error;
    }
    if (!session || session.__piiScrub || typeof session.invoke !== "function") return session;
    const invoke = session.invoke.bind(session);
    session.invoke = async (request, options) => {
      const text = request?.user_message?.text || "";
      const names = knownNames(App.page.state.profile);
      const secrets = [...names, App.page.state.profile?.phone, App.page.state.profile?.hospitalId];
      const clinical = refuseClinicalAdvice(text);
      try {
        const live = await scrubLivePeerRequest(request, {
          knownNames: names,
          secrets,
          refuse: clinical.refused ? clinical.message : "",
        });
        const boundary = {
          ok: true,
          stripped: live.prepared.stripped,
          sanitized: live.prepared.sanitized,
          preview: live.prepared.sanitized,
          digest: live.prepared.digest,
          message: "Sent to Origin 2. The sanitized payload below is what the peer received.",
        };
        renderReceipt(stageFromBoundary(boundary, {
          consent: "allow",
          sent: "Pending",
          messageKey: "receiptPending",
        }));
        let result;
        try {
          result = await invoke(live.request, options);
        } catch (error) {
          renderReceipt(stageFromBoundary(boundary, {
            consent: "allow",
            sent: "Unknown outcome",
            messageKey: "receiptUnknown",
          }));
          throw error;
        }
        renderReceipt(stageFromBoundary(boundary, {
          consent: "allow",
          sent: true,
          messageKey: "receiptSentLive",
        }));
        return result;
      } catch (error) {
        const prepared = error?.prepared;
        const boundary = {
          ok: false,
          stripped: prepared?.stripped || [],
          sanitized: null,
          preview: "",
          digest: "",
          message: error.message || "Not sent.",
        };
        renderReceipt(stageFromBoundary(boundary, { consent: "decline", sent: false, message: boundary.message }));
        throw error;
      }
    };
    session.__piiScrub = true;
    return session;
  };
  engine.__piiScrub = true;
}

function receiptStatusText(state) {
  if (state?.messageKey === "receiptSentHttp") {
    return `${i18nT(uiLang, "receiptSent")} HTTP ${state.httpStatus}. ${i18nT(uiLang, "receiptFront")}`;
  }
  if (state?.messageKey) return i18nT(uiLang, state.messageKey);
  return state?.message || "";
}

function sentLabel(sent) {
  if (sent === true || sent === "Yes") return i18nT(uiLang, "sentYes");
  if (sent === "Pending") return i18nT(uiLang, "sentPending");
  if (sent === "Unknown outcome") return i18nT(uiLang, "sentUnknown");
  return i18nT(uiLang, "sentNo");
}

function emptyMark(value) {
  if (value == null || value === "" || value === "None") return i18nT(uiLang, "valueNone");
  return value;
}

function consentMark(label) {
  if (label === "Allowed") return i18nT(uiLang, "consentAllowed");
  if (label === "Declined") return i18nT(uiLang, "consentDeclined");
  return i18nT(uiLang, "consentNotAsked");
}

function keyMark(value) {
  if (!value || value === "No key sent") return i18nT(uiLang, "keyNone");
  return value;
}

function formatStripped(items) {
  if (!items?.length) return i18nT(uiLang, "valueNone");
  return items.map((item) => `${item.kind}: ${item.value}`).join("; ");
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
  document.getElementById("privacy-receipt")?.classList.add("is-idle");
  for (const id of ["receipt-allow", "receipt-decline", "receipt-copy"]) {
    setDisabled(document.getElementById(id), true);
  }
}

function renderReceipt(state) {
  const receipt = buildPrivacyReceipt({
    original: state.preview || "",
    outbound: state.outbound,
    consent: state.consent,
    peerOrigin: PEER.origin,
    at: new Date().toISOString(),
    stripped: state.stripped || [],
  });
  receipt.digest = state.digest || "";
  receipt.sent = sentLabel(state.sent);
  receipt.strippedDetail = formatStripped(state.stripped);
  currentReceipt = receipt;
  pending = { ...state };
  const empty = document.getElementById("receipt-empty");
  const fields = document.getElementById("receipt-fields");
  const status = document.getElementById("receipt-status");
  if (empty) empty.hidden = true;
  if (status) status.textContent = receiptStatusText(state);
  document.getElementById("privacy-receipt")?.classList.remove("is-idle");
  if (fields) {
    fields.hidden = false;
    fillDl(fields, [
      [labelFor("stripped"), receipt.strippedDetail],
      [labelFor("scrubbed"), emptyMark(receipt.originalRedacted)],
      [labelFor("payload"), emptyMark(receipt.outbound)],
      [labelFor("digest"), emptyMark(receipt.digest)],
      [labelFor("sent"), receipt.sent],
      [labelFor("statusWord"), receiptStatus(state)],
      [labelFor("consent"), consentMark(receipt.consent)],
      [labelFor("peer"), receipt.peerOrigin],
      [labelFor("key"), keyMark(receipt.key)],
      [labelFor("time"), receipt.timestamp],
    ]);
  }
  fillDl(document.getElementById("scrub-fields"), [
    [labelFor("frontAgent"), "care_front_agent"],
    [labelFor("stripped"), receipt.strippedDetail],
    [labelFor("payload"), emptyMark(receipt.outbound)],
    [labelFor("digest"), emptyMark(receipt.digest)],
    [labelFor("sent"), receipt.sent],
    [labelFor("key"), keyMark(receipt.key)],
  ]);
  const canChoose = state.consent === "not-asked" && state.boundary?.ok === true;
  const allow = document.getElementById("receipt-allow");
  const decline = document.getElementById("receipt-decline");
  const copy = document.getElementById("receipt-copy");
  setDisabled(allow, !canChoose);
  setDisabled(decline, !canChoose);
  setDisabled(copy, !currentReceipt);
}

async function copyReceipt() {
  if (!currentReceipt) return;
  const fields = document.getElementById("receipt-fields");
  const statusLine = document.getElementById("receipt-status");
  const text = [
    i18nT(uiLang, "receiptTitle"),
    statusLine?.textContent || "",
    fields?.innerText || receiptText(currentReceipt),
  ].filter((part) => String(part || "").trim()).join("\n");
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
  const button = document.getElementById("receipt-copy");
  if (status) status.textContent = i18nT(uiLang, "copied");
  if (button) {
    button.textContent = i18nT(uiLang, "copiedShort");
    window.setTimeout(() => {
      button.textContent = i18nT(uiLang, "copyReceipt");
    }, 1600);
  }
}

function labelFor(key) {
  const translated = i18nT(uiLang, key);
  if (translated !== key) return translated;
  return (UI[uiLang] && UI[uiLang][key]) || UI.en[key];
}

function showDiagnostic(text) {
  const box = document.getElementById("assistant-diagnostic");
  if (!box) return;
  const clean = String(text || "").trim();
  box.textContent = clean;
  box.hidden = clean.length === 0;
}

let assistantStatusKey = "connecting";

function setAssistantStatus(key) {
  assistantStatusKey = key;
  paintAssistantStatus();
}

function paintAssistantStatus() {
  const status = document.querySelector("#assistant-status");
  if (!status || !assistantStatusKey) return;
  const text = i18nT(uiLang, assistantStatusKey);
  if (text && text !== assistantStatusKey) status.textContent = text;
}

function setMountBadge(state) {
  const badge = document.getElementById("mount-badge");
  if (!badge) return;
  const words = {
    checking: i18nT(uiLang, "badgeLoading"),
    ready: i18nT(uiLang, "badgeReady"),
    "needs-key": i18nT(uiLang, "badgeNeedsKey"),
    "page-only": i18nT(uiLang, "badgePageOnly"),
  };
  badge.dataset.state = state;
  badge.textContent = words[state] || words.checking;
}

const UI = {
  en: {
    stripped: "Fields stripped locally",
    scrubbed: "Scrubbed text",
    payload: "Sanitized payload",
    digest: "SHA-256",
    sent: "Sent",
    consent: "Consent",
    peer: "Peer origin",
    key: "Key",
    time: "Timestamp",
    mesh: "Ethiopian cardiac follow-up",
    lede: "Your next injection, 12-month record, and clinic card stay in this browser. Nothing here is a dose or a diagnosis.",
    sampleBanner: "Sample patient on this browser, not a hospital record: Abebe Bekele, caregiver Almaz Tadesse, hospital ID TASH-10428, phone +251 900 000 000 (demo).",
    demoHeading: "Judge demos",
    demoIntro: "Each demo prepares a local result and a privacy receipt. Nothing is fetched from Origin 2 until you choose Allow.",
    demoDiet: "Warfarin Diet Check",
    demoDietProof: "Proves a vitamin K question keeps the name, caregiver, phone, and hospital ID on this device.",
    demoPagume: "Pagume BPG Due Date",
    demoPagumeProof: "The 28-day date is computed on this device, including when it lands in Pagume. It is not written into the log. Origin 2 receives only a sanitized calendar question, and only after you allow a real call.",
    demoInr: "INR Safety Boundary Test",
    demoInrProof: "Proves a warfarin dose question is refused before any payload exists.",
    receiptTitle: "Privacy Receipt",
    receiptEmpty: "No cross-origin call yet. Allow, Decline, and Copy stay off until a demo prepares a call.",
    allowCall: "Allow this call",
    decline: "Decline",
    copyReceipt: "Copy receipt",
    privacyHeading: "Privacy Boundary Inspector",
    privacyIntro: "care_front_agent is instructed to leave the name, caregiver, phone, and hospital ID out of a partner request, and to ask privacy_safety_guard first. Every live cross-origin question is scrubbed by oaw-pii-boundary before it is sent, not only the three judge demos. Website tool results also omit those four fields. The link protocol does not enforce that scrub.",
    staysHere: "Local clinic record (excluded from Origin 2 and LLM tool reads)",
    scrubbedBefore: "Scrubbed before Origin 2",
    nextInjection: "Next injection",
    adherenceTitle: "12-month adherence",
    recentLog: "Recent log",
    injectionDate: "Injection date",
    logInjection: "Log injection",
    printCard: "Print clinic prep card",
    assistantHeading: "Ask Cardiac Companion",
    assistantBody: "Ask about the next injection, the 12-month record, or a clinic card. A public calendar or clinic question goes out only after you allow it. Your model key stays in this browser.",
    assistantNote: "Chat text goes to the LLM provider only if you connect a BYOK key below. Website tool reads leave out the name, caregiver, phone, and hospital ID. The injection log is not sent to Origin 2. You confirm a logged injection before it is saved.",
  },
  am: {
    stripped: "በአካባቢው የተወገዱ መስኮች",
    scrubbed: "የተጸዳ ጽሑፍ",
    payload: "የተላከ ንጹህ ጽሑፍ",
    digest: "SHA-256",
    sent: "ተልኳል",
    consent: "ፍቃድ",
    peer: "የሌላው ጣቢያ አድራሻ",
    key: "ቁልፍ",
    time: "ጊዜ",
    mesh: "የኢትዮጵያ የልብ ክትትል",
    lede: "የሚቀጥለው መርፌ፣ የ12 ወር መዝገብ እና የክሊኒክ ካርድ በዚህ አሳሽ ይቆያሉ። እዚህ መጠን ወይም ምርመራ አይሰጥም።",
    sampleBanner: "በዚህ መሣሪያ ላይ የናሙና ታካሚ፦ አበበ በቀለ፣ ተንከባካቢ አልማዝ ታደሰ፣ የሆስፒታል መታወቂያ TASH-10428። ይህ መዝገብ ምሳሌ ነው፣ የሆስፒታል መዝገብ አይደለም።",
    demoHeading: "የዳኛ ማሳያዎች",
    demoIntro: "እያንዳንዱ ማሳያ የአካባቢ ውጤት እና የግላዊነት ደረሰኝ ያዘጋጃል። እስክትፈቅዱ ድረስ ከOrigin 2 ምንም አይነበብም።",
    demoDiet: "Warfarin Diet Check",
    demoDietProof: "የቫይታሚን ኬ ጥያቄ ስም፣ ስልክ እና የሆስፒታል መታወቂያ በዚህ መሣሪያ ላይ እንደሚቆዩ ያሳያል።",
    demoPagume: "Pagume BPG Due Date",
    demoPagumeProof: "የ28 ቀን ቀን በዚህ መሣሪያ ላይ ይሰላል፣ ጳጉሜን ጨምሮ። ወደ መዝገብ አይጻፍም። Origin 2 የሚቀበለው ንጹህ የቀን ጥያቄን ብቻ ነው፣ ከፈቀዱ በኋላ።",
    demoInr: "INR Safety Boundary Test",
    demoInrProof: "የዋርፋሪን መጠን ጥያቄ ጭነት ከመኖሩ በፊት እንደሚከለከል ያሳያል።",
    receiptTitle: "የግላዊነት ደረሰኝ",
    receiptEmpty: "እስካሁን ወደ ሌላ ጣቢያ ጥሪ የለም። የዳኛ ማሳያ ይምረጡ። እስክትፈቅዱ ድረስ ምንም አይላክም።",
    allowCall: "ይህን ጥሪ ፍቀድ",
    decline: "አትፍቀድ",
    copyReceipt: "ደረሰኝ ቅዳ",
    privacyHeading: "የግላዊነት ወሰን መርማሪ",
    privacyIntro: "care_front_agent ስም፣ ስልክ እና የሆስፒታል መታወቂያ ከሌላ ጣቢያ ጥያቄ እንዲቀር ያስተምራል። ወደ Origin 2 የሚሄድ እውነተኛ ጥሪ ሁሉ በoaw-pii-boundary ይጸዳል። ፕሮቶኮሉ ይህን አያስገድድም።",
    staysHere: "የአካባቢ ክሊኒክ መዝገብ (ከመነሻ 2 እና ከመሣሪያ ንባብ ውጭ)",
    scrubbedBefore: "ከOrigin 2 በፊት የተጸዳ",
    nextInjection: "ቀጣይ መርፌ",
    adherenceTitle: "የ12 ወር ተከታታይነት",
    recentLog: "የቅርብ መዝገብ",
    injectionDate: "የመርፌ ቀን",
    logInjection: "መርፌ መዝግብ",
    printCard: "የክሊኒክ ካርድ አትም",
    assistantHeading: "Cardiac Companion ጠይቅ",
    assistantBody: "ስለሚቀጥለው መርፌ፣ ስለ12 ወር መዝገብ ወይም ስለክሊኒክ ካርድ ይጠይቁ። የቀን መቁጠሪያ ወይም የክሊኒክ ጥያቄ ከፈቀዱ በኋላ ብቻ ይወጣል። የሞዴል ቁልፍዎ በዚህ አሳሽ ይቆያል።",
    assistantNote: "የውይይት ጽሑፍ ወደ የቋንቋ ሞዴል አቅራቢ የሚሄደው የBYOK ቁልፍ ካስገቡ ብቻ ነው። የመርፌ መዝገብ ወደ መነሻ 2 አይላክም። መርፌ ከመመዝገቡ በፊት ያረጋግጣሉ።",
  },
  om: {
    stripped: "Kan asitti haqame",
    scrubbed: "Barreeffama qulqullaa'e",
    payload: "Barreeffama ergamu",
    digest: "SHA-256",
    sent: "Ergame",
    consent: "Hayyama",
    peer: "Teessoo biraa",
    key: "Furtuu",
    time: "Yeroo",
    mesh: "Hordoffii onnee Itoophiyaa",
    lede: "Lilmoon itti aanu, galmeen ji'a 12 fi kaardiin kilinikaa brawzarii kana keessa hafa. Doozii yookaan qorannoon as hin kennamu.",
    sampleBanner: "Fakkeenya dhukkubsataa asirratti: Abebe Bekele, kunuunsaa Almaz Tadesse, eenyummaa hospitaalaa TASH-10428. Kun fakkeenya asii ti, galmee hospitaalaa miti.",
    demoHeading: "Agarsiisa murtii",
    demoIntro: "Agarsiisni tokkoon tokkoon bu'aa naannoo fi nagahee iccitii qopheessa. Hanga hayyamtutti Origin 2 hin dubbifamu.",
    demoDiet: "Warfarin Diet Check",
    demoDietProof: "Gaaffiin vitaaminii K maqaa, bilbila fi eenyummaa hospitaalaa asuma akka hambisu agarsiisa.",
    demoPagume: "Pagume BPG Due Date",
    demoPagumeProof: "Guyyaan guyyoota 28 asuma shallagama, Pagume dabalatee. Galmee hin galchu. Origin 2 gaaffii dhaha qulqullaa'e qofa fudhata, erga hayyamtanii booda.",
    demoInr: "INR Safety Boundary Test",
    demoInrProof: "Gaaffiin doozii warfaarin duraatin osoo hin uumamin dura akka dide agarsiisa.",
    receiptTitle: "Nagahee iccitii",
    receiptEmpty: "Ammatti waamichi gara bakka biraatti hin jiru. Agarsiisa murtii filadhu. Hanga hayyamtutti waan tokkollee hin ergamu.",
    allowCall: "Waamicha kana hayyami",
    decline: "Didi",
    copyReceipt: "Nagahee waraabi",
    privacyHeading: "Sakatta'aa daangaa iccitii",
    privacyIntro: "care_front_agent maqaa, bilbila fi eenyummaa hospitaalaa akka hin dabarsine ni barsiifama. Waamichi dhugaa hundi gara Origin 2 oaw-pii-boundary tiin ni qulqullaa'a. Pirootokooliin hin dirqisiisu.",
    staysHere: "Galmee kilinikaa naannoo (Origin 2 fi dubbisa meeshaa LLM keessatti hin hammatamu)",
    scrubbedBefore: "Origin 2 dura qulqullaa'e",
    nextInjection: "Lilmoo itti aanu",
    adherenceTitle: "Hordoffii ji'a 12",
    recentLog: "Galmee dhiyoo",
    injectionDate: "Guyyaa lilmoo",
    logInjection: "Lilmoo galmeessi",
    printCard: "Kaardii kiliinikaa maxxansi",
    assistantHeading: "Cardiac Companion gaafadhu",
    assistantBody: "Waa'ee lilmoo itti aanu, galmee ji'a 12 yookaan kaardii kilinikaa gaafadhu. Gaaffiin dhaha guyyaa yookaan kilinikaa erga hayyamtee booda qofa ba'a. Furtuun moodeelaa kee brawzarii kana keessa hafa.",
    assistantNote: "Barreeffamni haasaa gara dhiheessaa LLM yoo furtuu BYOK galchitan qofa deema. Galmeen lilmoo gara Origin 2 hin ergamu. Lilmoo osoo hin galmoofne dura mirkaneessita.",
  },
};

let uiLang = "en";

if (typeof window !== "undefined") {
  window.__originPhrase = (key) => i18nT(uiLang, key);
}

function applyLang(lang) {
  uiLang = UI[lang] ? lang : "en";
  document.documentElement.lang = uiLang === "en" ? "en" : uiLang;
  document.querySelectorAll("[data-i18n]").forEach((node) => {
    const key = node.getAttribute("data-i18n");
    const fromPack = i18nT(uiLang, key);
    const value = fromPack !== key ? fromPack : UI[uiLang][key];
    if (value) node.textContent = value;
  });
  document.querySelectorAll("[data-i18n-aria]").forEach((node) => {
    const key = node.getAttribute("data-i18n-aria");
    node.setAttribute("aria-label", i18nT(uiLang, key));
  });
  document.querySelectorAll("[data-lang]").forEach((button) => {
    button.setAttribute("aria-pressed", button.getAttribute("data-lang") === uiLang ? "true" : "false");
  });
  if (currentReceipt && pending) renderReceipt(pending);
  if (App.page?.state) App.page.state.lang = uiLang;
  App.page?.render?.();
  fillLocal(App.page);
  if (!currentReceipt) fillScrubPlaceholder();
  const badge = document.getElementById("mount-badge");
  if (badge?.dataset.state) setMountBadge(badge.dataset.state);
  paintAssistantStatus();
  paintSection6();
  paintDemoResult();
  window.__repaintLogNote?.();
  AssistantMount.greet();
  const og = document.querySelector('meta[property="og:locale"]');
  if (og) og.setAttribute("content", uiLang === "en" ? "en" : `${uiLang}_ET`);
}

function mountLanguage() {
  document.querySelectorAll("[data-lang]").forEach((button) => {
    button.addEventListener("click", () => applyLang(button.getAttribute("data-lang")));
  });
}

function redactSecrets(text) {
  return String(text || "")
    .replace(/\b(?:sk-|gsk_|AIza|otari_|otk_)[A-Za-z0-9_-]{8,}\b/g, "[key removed]")
    .replace(/Bearer\s+\S+/gi, "Bearer [key removed]");
}

function setDisabled(button, disabled) {
  if (!button) return;
  button.disabled = disabled;
  button.removeAttribute("aria-disabled");
}

function receiptStatus(state) {
  if (state?.boundary && state.boundary.ok === false) return i18nT(uiLang, "receiptMarkRefused");
  if (state?.consent === "allow") return i18nT(uiLang, "receiptMarkAllowed");
  if (state?.consent === "decline") return i18nT(uiLang, "receiptMarkDeclined");
  return i18nT(uiLang, "receiptMarkStaged");
}

function renderSection6(rows) {
  const list = document.getElementById("section6-results");
  if (!list) return;
  list.replaceChildren();
  for (const row of rows) {
    const item = document.createElement("li");
    const markKey = row.ok === true ? "s6Pass" : row.ok === false ? "s6Fail" : row.ok === "checking" ? "s6Checking" : "s6Pending";
    const state = row.ok === true ? "pass" : row.ok === false ? "fail" : row.ok === "checking" ? "checking" : "pending";
    const badge = document.createElement("span");
    badge.className = "check-badge";
    badge.dataset.state = state;
    badge.textContent = i18nT(uiLang, markKey);
    const text = document.createElement("span");
    let body = row.literal ? row.text : i18nT(uiLang, row.text);
    if (row.vars) {
      for (const [key, value] of Object.entries(row.vars)) {
        body = body.replaceAll(`{${key}}`, String(value));
      }
    }
    text.textContent = ` ${body} (${i18nT(uiLang, row.tag)})`;
    item.append(badge, text);
    list.append(item);
  }
}

let section6Run = 0;
let section6Rows = [];
let section6StatusKey = "s6Idle";
let section6StatusVars = null;

export function corsListed(response) {
  if (!response?.headers?.get) return false;
  const exposed = response.headers.get("access-control-allow-origin");
  if (exposed === "*") return true;
  // A cross-origin JSON body is readable only after the browser accepts ACAO.
  // The header itself stays hidden unless the server exposes it.
  return response.type === "cors" && response.ok === true && exposed == null;
}

function paintSection6() {
  const status = document.getElementById("section6-status");
  if (status) {
    let text = i18nT(uiLang, section6StatusKey);
    if (section6StatusVars) {
      for (const [key, value] of Object.entries(section6StatusVars)) {
        text = text.replace(`{${key}}`, String(value));
      }
    }
    status.textContent = text;
  }
  if (section6Rows.length) renderSection6(section6Rows);
}

function setSection6Status(key, vars = null) {
  section6StatusKey = key;
  section6StatusVars = vars;
  paintSection6();
}

async function runSection6(options = {}) {
  const live = options.live === true;
  const runId = ++section6Run;
  const button = document.getElementById("section6-run");
  const current = () => runId === section6Run;
  setDisabled(button, true);
  if (!live) {
    section6Rows = [1, 2, 3, 4, 5, 6, 7].map((n) => ({
      n,
      ok: n <= 3 ? "checking" : null,
      text: `s6_${n}_pending`,
      tag: `s6_${n}_tag`,
    }));
    paintSection6();
  }
  setSection6Status(live ? "s6RunningLive" : "s6RunningRead");
  const rows = [];
  const add = (n, ok, text, tag, literal = false, vars = null) => rows.push({ n, ok, text, tag, literal, vars });
  let localBody = null;
  let remoteBody = null;
  try {
    const localFile = await fetch("./agent-manifest.json", { cache: "no-store" });
    localBody = await localFile.json();
    const remoteFile = await fetch(`${PEER.origin}/agent-manifest.json`, { cache: "no-store" });
    remoteBody = await remoteFile.json();
    const localNet = await fetch("./cardiac_companion.network.json", { cache: "no-store" });
    const remoteNet = await fetch(`${PEER.origin}/ethio_rhd_reference.network.json`, { cache: "no-store" });
    const bridge = await fetch(`${PEER.origin}/bridge/action-bridge.html`, { cache: "no-store" });
    const https = localFile.url.startsWith("https:") && remoteFile.url.startsWith("https:");
    const reached = https && localFile.ok && remoteFile.ok && localNet.ok && remoteNet.ok && bridge.ok
      && localBody?.networks?.[0]?.front_man === "care_front_agent"
      && remoteBody?.networks?.[0]?.front_man === "reference_guide"
      && [localFile, remoteFile, localNet, remoteNet, bridge].every(corsListed);
    add(1, reached, reached ? "s6_1_pass" : "s6_1_fail", "s6_1_tag");
    const routerOk = localBody?.llm_router?.base_url === "https://api.otari.ai/api/v1"
      && Boolean(localBody?.llm_router?.byok_router)
      && localBody?.deployment?.direct_byok === true;
    add(2, routerOk, routerOk ? "s6_2_pass" : "s6_2_fail", "s6_2_tag");
    const actionOk = localBody?.actions?.module === "./site-actions.js"
      && (localBody?.actions?.agentTools || []).includes("get_schedule_state")
      && localBody?.agent_mcp?.available === false;
    add(3, actionOk, actionOk ? "s6_3_pass" : "s6_3_fail", "s6_3_tag");
  } catch (error) {
    const detail = redactSecrets(error?.message || i18nT(uiLang, "s6Network")).slice(0, 160);
    add(1, false, "s6Preflight", "s6_1_tag", false, { detail });
    add(2, false, "s6_2_fail", "s6_2_tag");
    add(3, false, "s6_3_fail", "s6_3_tag");
  }
  if (!live) {
    add(4, null, "s6_4_pending", "s6_4_tag");
    add(5, null, "s6_5_pending", "s6_5_tag");
    add(6, null, "s6_6_pending", "s6_6_tag");
    add(7, null, "s6_7_pending", "s6_7_tag");
  } else {
    try {
      let earlyCalls = 0;
      const waiting = await gatePeerFetch({
        consent: "not-asked",
        url: `${PEER.origin}/agent-manifest.json`,
        allowedPeers: [PEER.origin],
        fetchImpl: async () => { earlyCalls += 1; return { ok: true, json: async () => remoteBody }; },
      });
      const allowed = await gatePeerFetch({
        consent: "allow",
        url: `${PEER.origin}/agent-manifest.json`,
        allowedPeers: [PEER.origin],
        fetchImpl: fetch,
      });
      const peerOk = earlyCalls === 0 && waiting.fetched === false && allowed.fetched === true && allowed.manifest?.front_man === "reference_guide";
      add(4, peerOk, peerOk ? "s6_4_pass" : "s6_4_fail", "s6_4_tag");
    } catch (error) {
      add(4, false, error?.message || i18nT(uiLang, "s6_4_fail"), "s6_4_tag", true);
    }
    const sampleKey = "sk-testboundarykey9f3a";
    const receipt = buildPrivacyReceipt({
      original: sampleKey,
      outbound: "Which foods are high in vitamin K?",
      apiKey: sampleKey,
      consent: "not-asked",
      peerOrigin: PEER.origin,
      at: "2026-12-13T00:00:00.000Z",
    });
    const scrubbed = scrubText("My caregiver is Almaz Tadesse. Call +251 900 000 000.", { knownNames: ["Almaz Tadesse"] });
    const keyOk = receipt.key === "No key sent" && !JSON.stringify(receipt).includes("sk-") && !scrubbed.includes("Almaz") && !scrubbed.includes("900");
    add(5, keyOk, keyOk ? "s6_5_pass" : "s6_5_fail", "s6_5_tag");
    try {
      const { filterSlyData } = await import("./runtime/kernel.js");
      const secret = { backend_token: "sekret-token", name: "Abebe Bekele", phone: "+251 900 000 000" };
      const downstream = filterSlyData(secret, []);
      const packed = JSON.stringify(downstream);
      const slyOk = packed === "{}" && !packed.includes("Abebe") && !packed.includes("sekret");
      add(6, slyOk, slyOk ? "s6_6_pass" : "s6_6_fail", "s6_6_tag");
      const { manifestAllowsPeer } = await import("./runtime/engine.js");
      const { RemoteRegistry } = await import("./runtime/remote.js");
      const { consumeRemoteBudget } = await import("./runtime/runner.js");
      const manifest = localBody || { allowed_peers: [PEER.origin] };
      const denied = await gatePeerFetch({
        consent: "allow",
        url: "https://evil.example/agent-manifest.json",
        allowedPeers: manifest.allowed_peers || [PEER.origin],
        fetchImpl: async () => { throw new Error("denied origin was fetched"); },
      });
      const registry = new RemoteRegistry({ maxDepth: 5 });
      let cycle = false;
      try {
        registry.checkCycle([`${PEER.origin}::ethio_rhd_reference`], PEER.origin, "ethio_rhd_reference");
      } catch (error) {
        cycle = error?.code === "COMPOSITION_CYCLE";
      }
      const composition = { deadline: Date.now() + 5000, remoteCalls: 0, maxRemoteCalls: 4, maxCallsPerPeer: 1, peerCalls: new Map() };
      const firstBudget = consumeRemoteBudget(composition, `${PEER.origin}::ethio_rhd_reference`);
      const secondBudget = consumeRemoteBudget(composition, `${PEER.origin}::ethio_rhd_reference`);
      const malformed = await gatePeerFetch({
        consent: "allow",
        url: `${PEER.origin}/agent-manifest.json`,
        allowedPeers: [PEER.origin],
        fetchImpl: async () => ({ ok: true, json: async () => ({ networks: [{ unexpected: true }] }) }),
      });
      const peerAllowed = manifestAllowsPeer(`${PEER.origin}/ethio_rhd_reference`, manifest) === true;
      const peerDenied = manifestAllowsPeer("https://evil.example/other_network", manifest) === false;
      const haltOk = denied.fetched === false && denied.reason === "denied-origin" && cycle && firstBudget === null && typeof secondBudget === "string" && malformed.reason === "peer-malformed" && malformed.sent === false && peerAllowed && peerDenied;
      add(7, haltOk, haltOk ? "s6_7_pass" : "s6_7_fail", "s6_7_tag");
    } catch (error) {
      if (!rows.some((row) => row.n === 6)) add(6, false, error?.message || i18nT(uiLang, "s6_6_fail"), "s6_6_tag", true);
      if (!rows.some((row) => row.n === 7)) add(7, false, error?.message || i18nT(uiLang, "s6_7_fail"), "s6_7_tag", true);
    }
  }
  if (!current()) return;
  section6Rows = rows;
  const finished = rows.filter((row) => row.ok !== null);
  const passed = finished.filter((row) => row.ok).length;
  setSection6Status("s6Summary", { passed, finished: finished.length });
  setDisabled(button, false);
}
function fillScrubPlaceholder() {
  fillDl(document.getElementById("scrub-fields"), [
    [labelFor("frontAgent"), "care_front_agent"],
    [labelFor("stripped"), i18nT(uiLang, "scrubFieldsValue")],
    [labelFor("payload"), i18nT(uiLang, "scrubPayloadEmpty")],
    [labelFor("sent"), i18nT(uiLang, "sentNo")],
    [labelFor("key"), i18nT(uiLang, "keyNone")],
  ]);
}

function fillLocal(page) {
  const profile = page.state.profile;
  fillDl(document.getElementById("local-fields"), [
    [labelFor("labelName"), profile.name],
    [labelFor("labelCaregiver"), profile.caregiver],
    [labelFor("labelPhone"), `${profile.phone} (demo)`],
    [labelFor("labelHospital"), profile.hospitalId],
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
    const sep = document.createElement("span");
    sep.className = "sep";
    sep.textContent = ": ";
    term.append(sep);
    const detail = document.createElement("dd");
    detail.textContent = value;
    wrap.append(term, detail);
    host.append(wrap);
  }
}

function mountModes() {
  const patient = document.getElementById("patient-workspace");
  const judge = document.getElementById("judge-inspector");
  document.querySelectorAll("[data-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      const showJudge = button.getAttribute("data-mode") === "judge";
      if (patient) patient.hidden = showJudge;
      if (judge) judge.hidden = !showJudge;
      document.querySelectorAll("[data-mode]").forEach((item) => {
        item.setAttribute("aria-pressed", item === button ? "true" : "false");
      });
    });
  });
}

const PROVIDER_MODELS = [
  { test: /generativelanguage\.googleapis\.com/, model: "models/gemini-3.8-flash" },
  { test: /api\.groq\.com/, model: "openai/gpt-oss-120b" },
  { test: /openrouter\.ai/, model: "google/gemma-4-31b-it:free" },
  { test: /eu\.api\.otari\.ai/, model: "alibaba/qwen3.8-flash" },
  { test: /api\.otari\.ai/, model: "alibaba/qwen3.8-flash" },
];

function installByokModelSync() {
  const root = document.getElementById("agent-app");
  if (!root || root.dataset.byokSync === "on") return;
  root.dataset.byokSync = "on";
  const apply = () => {
    const router = root.querySelector("#ns-router");
    const model = root.querySelector("#ns-model");
    if (!router || !model) return;
    const match = PROVIDER_MODELS.find((item) => item.test.test(router.value || ""));
    if (!match) return;
    const current = model.value.trim();
    if (!current || current === "alibaba/qwen3.8-flash" || current === "mock-1") model.value = match.model;
  };
  root.addEventListener("input", (event) => {
    const id = event.target && event.target.id;
    if (id === "ns-router" || id === "ns-key") apply();
  });
  root.addEventListener("click", (event) => {
    const target = event.target;
    if (target && target.closest && target.closest("[data-ns-provider]")) setTimeout(apply, 0);
  });
}

// Boot only in a browser. Node tests import this file to check the dialog's words.
if (typeof window !== "undefined") {
  try {
    mountModes();
    installByokModelSync();
    mountJudgeDemo();
  } catch {
    console.error("Judge demo failed");
  }
  await AssistantMount.start();
  installByokModelSync();
  runSection6({ live: false }).catch((error) => {
    const status = document.getElementById("section6-status");
    if (status) status.textContent = redactSecrets(error?.message || "The read-only checks could not start.").slice(0, 240);
  });
}
