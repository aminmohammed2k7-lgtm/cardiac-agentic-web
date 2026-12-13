// Public reads shared with every caller. No patient fields.
import { convertCalendar, bpgNextDue, vitaminKFoods, listCardiacCenters } from "../reference-data.mjs";

const lang = { type: "string", enum: ["en", "am", "om"], description: "Reply language." };
const isoDate = {
  type: "string",
  maxLength: 80,
  format: "date",
  "x-pattern": "^\\d{4}-\\d{2}-\\d{2}$",
  description: "Gregorian date YYYY-MM-DD.",
};

function guarded(fn) {
  return (args) => {
    try {
      const value = fn(args || {});
      if (value && typeof value === "object" && value.ok === false) return value;
      if (value && typeof value === "object") return { ok: true, ...value };
      return { ok: true, result: value };
    } catch (err) {
      return { ok: false, reason: err && err.message ? err.message : "The read failed." };
    }
  };
}

// The vendored action checker accepts format "date" and maxLength, and rejects
// pattern and anyOf. format "date" enforces YYYY-MM-DD. convert_calendar still
// refuses an empty object because neither gregorian nor ethiopian was sent.

class BridgeActions {
  static registerActions(actions) {
    actions.register({
      name: "convert_calendar",
      description: "Convert a Gregorian YYYY-MM-DD date to the Ethiopian calendar, or an Ethiopian date such as 2 Tahsas 2019 to Gregorian. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: ["*"],
      inputSchema: {
        type: "object",
        additionalProperties: false,
        "x-anyOf": [{ required: ["gregorian"] }, { required: ["ethiopian"] }],
        properties: {
          gregorian: isoDate,
          ethiopian: { type: "string", maxLength: 80, description: "Ethiopian date, for example 2 Tahsas 2019." },
          lang,
        },
      },
      execute: guarded(convertCalendar),
    });
    actions.register({
      name: "bpg_next_due",
      description: "Given the last benzathine penicillin injection date, return the next date 28 days later. Changes nothing. Does not choose a dose.",
      effect: "read",
      availability: "bridge",
      callerOrigins: ["*"],
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["lastInjection"],
        properties: {
          lastInjection: { ...isoDate, description: "Last injection YYYY-MM-DD." },
          asOf: { ...isoDate, description: "Optional today YYYY-MM-DD." },
          intervalDays: { type: "integer", minimum: 1, maximum: 56, description: "Days between doses. Default 28." },
        },
      },
      execute: guarded(bpgNextDue),
    });
    actions.register({
      name: "vitamin_k_foods",
      description: "Educational vitamin K notes for Ethiopian staple foods. Changes nothing. Not a diet order.",
      effect: "read",
      availability: "bridge",
      callerOrigins: ["*"],
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          query: { type: "string", maxLength: 80, description: "Optional food name." },
          lang,
        },
      },
      execute: guarded(vitaminKFoods),
    });
    actions.register({
      name: "list_cardiac_centers",
      description: "Public directory of cardiac follow-up centers. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: ["*"],
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          city: { type: "string", maxLength: 80, description: "Optional city, such as Bahir Dar." },
          lang,
        },
      },
      execute: guarded(listCardiacCenters),
    });
  }
}

export const registerActions = BridgeActions.registerActions;
