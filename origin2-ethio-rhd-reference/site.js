import { CENTERS, bpgNextDue, convertCalendar } from "./reference-data.mjs";
import { withBootDeadline, ASSISTANT_BOOT_MS } from "./vendor/core-tools/boot-deadline.mjs";
import { FOODS } from "./vendor/core-tools/vitk-ethiopia.mjs";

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
  static GREETING = "I can convert Ethiopian and Gregorian dates, give the next 28-day penicillin date, explain vitamin K in staple foods, and list cardiac follow-up centers. I cannot set a dose.";

  /**
   * The confirmation dialog's words for each irreversible action. Name each button after
   * what it does, so that "Cancel" never has two meanings. With no irreversible action,
   * leave this empty.
   */
  static DIALOGS = {};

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
    const raced = await withBootDeadline(work, ASSISTANT_BOOT_MS);
    if (raced.timedOut) {
      AssistantMount.booting = false;
      if (status) status.textContent = "The assistant did not finish loading. You can still use the page directly.";
      setOriginBadge("page-only");
      if (retry) retry.hidden = false;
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
    if (status) {
      status.textContent = needsKey
        ? "Assistant needs your AI provider key. Add it in AI model settings below."
        : "Assistant connected to this page.";
    }
    if (!needsKey) AssistantMount.greet();
    const retry = document.querySelector("#assistant-retry");
    if (retry) retry.hidden = true;
    setOriginBadge(needsKey ? "needs-key" : "ready");
    if (typeof window !== "undefined") window.__assistantBoot = { done: true };
    return booted.engine;
  }

  static failBoot(status, error) {
    if (status) status.textContent = "The assistant could not load. You can still use the page directly.";
    setOriginBadge("page-only");
    const retry = document.querySelector("#assistant-retry");
    if (retry) retry.hidden = false;
    console.error("Assistant startup failed", error);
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
  static reviewDetails() {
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

function setOriginBadge(state) {
  const badge = document.getElementById("mount-badge");
  if (!badge) return;
  const words = {
    checking: "Assistant loading",
    ready: "Assistant ready",
    "needs-key": "Assistant needs a key",
    "page-only": "Assistant unavailable",
  };
  badge.dataset.state = state;
  badge.textContent = words[state] || words.checking;
}

// Boot only in a browser. Node tests import this file to check the dialog's words.
if (typeof window !== "undefined") {
  document.getElementById("assistant-retry")?.addEventListener("click", () => {
    const status = document.querySelector("#assistant-status");
    if (status) status.textContent = "The assistant is loading again.";
    setOriginBadge("checking");
    AssistantMount.start();
  });
  try {
    renderReference();
  } catch (error) {
    console.error("Reference tables failed", error);
  }
  await AssistantMount.start();
}

function renderReference() {
  if (document.querySelector("#ref-calendar tbody tr")) return;
  const calendarBody = document.querySelector("#ref-calendar tbody");
  calendarBody.replaceChildren();
  const calendarRows = [
    ["Gregorian to Ethiopian", "2024-09-11"],
    ["Gregorian to Ethiopian", "2023-09-12"],
    ["Gregorian to Ethiopian", "2023-09-11"],
    ["Ethiopian to Gregorian", "6 Pagume 2015"],
    ["Gregorian to Ethiopian", "2026-12-11"],
    ["Ethiopian to Gregorian", "5 Pagume 2016"],
    ["Ethiopian to Gregorian", "2 Tahsas 2019"],
  ];
  for (const [direction, value] of calendarRows) {
    const converted = direction.startsWith("Gregorian")
      ? convertCalendar({ gregorian: value })
      : convertCalendar({ ethiopian: value });
    addRow(calendarBody, [direction, converted.gregorian, converted.label]);
  }

  const bpgBody = document.querySelector("#ref-bpg tbody");
  bpgBody.replaceChildren();
  for (const [last, asOf] of [["2024-08-13", "2024-09-10"], ["2026-11-13", "2026-12-11"], ["2026-01-01", "2026-01-20"]]) {
    const due = bpgNextDue({ lastInjection: last, asOf });
    addRow(bpgBody, [last, asOf, due.nextDue, due.nextDueEthiopian.label, due.status]);
  }

  const foodBody = document.querySelector("#ref-foods tbody");
  foodBody.replaceChildren();
  for (const food of FOODS) {
    const row = document.createElement("tr");
    row.append(cell(food.names.en), cell(food.names.am, "am"), cell(food.names.om), bandCell(food.vitaminK), cell(food.notes.en));
    foodBody.append(row);
  }

  const centerBody = document.querySelector("#ref-centers tbody");
  centerBody.replaceChildren();
  for (const center of CENTERS) {
    const row = document.createElement("tr");
    row.append(cell(center.names.en), cell(center.names.am, "am"), cell(center.names.om), cell(center.city.en), cell(center.focus));
    centerBody.append(row);
  }
}

function addRow(body, values) {
  const row = document.createElement("tr");
  for (const value of values) row.append(cell(value));
  body.append(row);
}

function cell(value, lang) {
  const node = document.createElement("td");
  node.textContent = value;
  if (lang) {
    node.lang = lang;
    node.className = lang;
  }
  return node;
}

function bandCell(band) {
  const node = document.createElement("td");
  node.className = `band band-${band}`;
  node.textContent = band;
  return node;
}

