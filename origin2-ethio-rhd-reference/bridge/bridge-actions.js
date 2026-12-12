// Public reads shared with every caller. No patient fields.
import { convertCalendar, bpgNextDue, vitaminKFoods, listCardiacCenters } from "../reference-data.mjs";

const lang = { type: "string", enum: ["en", "am", "om"], description: "Reply language." };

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
        properties: {
          gregorian: { type: "string", description: "Gregorian date YYYY-MM-DD." },
          ethiopian: { type: "string", description: "Ethiopian date, for example 2 Tahsas 2019." },
          lang,
        },
      },
      execute: (args) => convertCalendar(args),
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
          lastInjection: { type: "string", description: "Last injection YYYY-MM-DD." },
          asOf: { type: "string", description: "Optional today YYYY-MM-DD." },
          intervalDays: { type: "integer", minimum: 1, maximum: 56, description: "Days between doses. Default 28." },
        },
      },
      execute: (args) => bpgNextDue(args),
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
          query: { type: "string", description: "Optional food name." },
          lang,
        },
      },
      execute: (args) => vitaminKFoods(args),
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
          city: { type: "string", description: "Optional city, such as Bahir Dar." },
          lang,
        },
      },
      execute: (args) => listCardiacCenters(args),
    });
  }
}

export const registerActions = BridgeActions.registerActions;
