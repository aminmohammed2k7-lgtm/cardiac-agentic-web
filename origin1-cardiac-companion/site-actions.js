// Local actions for the private workspace. log_bpg_injection is a write.
// execute asks the visitor to confirm before the log changes.
// Tool results omit name, caregiver, phone, and hospital ID. The page keeps
// those fields in memory for the visitor. The link protocol does not enforce this.
import { scrubText } from "./vendor/oaw-pii-boundary/index.mjs";
import { App } from "./script.js";

const IDENTITY = /^(name|caregiver|caregivername|phone|phonenumber|hospitalid|patientname|fullname|firstname|lastname)$/;

function stripTool(value) {
  const profile = App.page.state.profile || {};
  const knownNames = [profile.name, profile.caregiver].filter(Boolean);
  if (Array.isArray(value)) return value.map((item) => stripTool(item));
  if (value && typeof value === "object") {
    const out = {};
    for (const [key, item] of Object.entries(value)) {
      if (IDENTITY.test(key.toLowerCase().replace(/[^a-z]/g, ""))) continue;
      out[key] = stripTool(item);
    }
    return out;
  }
  if (typeof value === "string") return scrubText(value, { knownNames });
  return value;
}

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.schedule());
    actions.register(SiteActions.adherence());
    actions.register(SiteActions.card());
    actions.register(SiteActions.log());
  }

  static schedule() {
    return {
      name: "get_schedule_state",
      description: "Read today's date, the next 28-day benzathine penicillin date, adherence class, and the partner link. Call it before answering about the schedule. The log can change on the page. Does not return a dose.",
      effect: "read",
      inputSchema: { type: "object", additionalProperties: false, properties: {} },
      execute: () => stripTool(App.page.getState()),
    };
  }

  static adherence() {
    return {
      name: "compute_bpg_adherence",
      description: "Compute the 12-month adherence rate as received divided by expected. 80 percent or more is adherent. Below 80 percent is below. Includes missed and late flags. Changes nothing.",
      effect: "read",
      inputSchema: { type: "object", additionalProperties: false, properties: {} },
      execute: () => stripTool(App.page.adherence()),
    };
  }

  static card() {
    return {
      name: "build_clinic_prep_card",
      description: "Build a printable clinic prep card in English, Amharic, and Afaan Oromo. Changes nothing and does not choose a dose.",
      effect: "read",
      inputSchema: { type: "object", additionalProperties: false, properties: {} },
      execute: () => stripTool(App.page.clinicCard()),
    };
  }

  static log() {
    return {
      name: "log_bpg_injection",
      description: "Call it only when the visitor asks to record a benzathine penicillin injection. Pass date as YYYY-MM-DD. The page opens a confirmation dialog and saves nothing if they decline. Does not contact a hospital.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["date"],
        properties: {
          date: { type: "string", description: "Injection date YYYY-MM-DD from the visitor." },
          place: { type: "string", maxLength: 80, description: "Optional place name. Not a hospital booking." },
        },
      },
      execute: async (args) => stripTool(await App.page.logInjection(args)),
    };
  }
}

export const registerActions = SiteActions.registerActions;
