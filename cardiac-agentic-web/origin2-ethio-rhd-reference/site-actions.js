// Public read actions for the Ethio RHD reference node.
import { convertCalendar, bpgNextDue, vitaminKFoods, listCardiacCenters } from "./reference-data.mjs";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.convert());
    actions.register(SiteActions.bpg());
    actions.register(SiteActions.foods());
    actions.register(SiteActions.centers());
  }

  static convert() {
    return {
      name: "convert_calendar",
      description: "Convert a Gregorian YYYY-MM-DD date to the Ethiopian calendar, or an Ethiopian date such as 2 Tahsas 2019 to Gregorian. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          gregorian: { type: "string", description: "Gregorian date YYYY-MM-DD." },
          ethiopian: { type: "string", description: "Ethiopian date, for example 2 Tahsas 2019." },
          lang: { type: "string", enum: ["en", "am", "om"], description: "Reply language." },
        },
      },
      execute: (args) => convertCalendar(args),
    };
  }

  static bpg() {
    return {
      name: "bpg_next_due",
      description: "Given the last benzathine penicillin injection date, return the next date 28 days later and the Ethiopian calendar label. Changes nothing. Does not choose a dose.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["lastInjection"],
        properties: {
          lastInjection: { type: "string", description: "Last injection YYYY-MM-DD." },
          asOf: { type: "string", description: "Optional today YYYY-MM-DD, for due or overdue." },
          intervalDays: { type: "integer", minimum: 1, maximum: 56, description: "Days between doses. Default 28." },
        },
      },
      execute: (args) => bpgNextDue(args),
    };
  }

  static foods() {
    return {
      name: "vitamin_k_foods",
      description: "Educational vitamin K notes for Ethiopian staple foods such as gomen, teff injera, shiro, tikil gomen, and green chili, in English, Amharic, or Afaan Oromo. Changes nothing. Not a diet order.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          query: { type: "string", description: "Optional food or vitamin K band." },
          lang: { type: "string", enum: ["en", "am", "om"], description: "Reply language." },
        },
      },
      execute: (args) => vitaminKFoods(args),
    };
  }

  static centers() {
    return {
      name: "list_cardiac_centers",
      description: "Public directory of cardiac follow-up centers: Cardiac Center Ethiopia, Tikur Anbessa, Tibebe Ghion, Felege Hiwot, and University of Gondar. Optional city filter. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          city: { type: "string", description: "Optional city, such as Bahir Dar." },
          lang: { type: "string", enum: ["en", "am", "om"], description: "Reply language." },
        },
      },
      execute: (args) => listCardiacCenters(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;
