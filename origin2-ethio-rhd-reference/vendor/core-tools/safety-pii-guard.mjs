// @ts-nocheck
// Code-level scrub for a peer payload. Strips names, phones, and hospital IDs,
// and refuses dosing or diagnosis. Callers run it themselves.
// The link protocol does not enforce this. The front-agent prompt is a separate instruction.
// Not a clinical decision tool.

const PHONE = /(?:\+251|00251)(?:[\s.-]*\d){9}\b|\b0[79]\d{8}\b/g;
const HOSPITAL_ID = /\b(?:CCE|TASH|TGSH|FHSH|UOG|UOGH|MRN|HID|PID|HOSP)[-:\s/]?\d{3,}\b/gi;
const LABELED_NAME = /(?:\bmy name is\b|\bi am\b|\bpatient(?:'s)? name is\b|\bname\s*[:：]\s*|\bስሜ\s*|\bmaqaan\s+koo\s+)([A-Za-z\u1200-\u137F][A-Za-z\u1200-\u137F.'’-]*(?:\s+[A-Za-z\u1200-\u137F][A-Za-z\u1200-\u137F.'’-]*){0,3})/gi;

const PII_KEYS = new Set([
  "name",
  "patientname",
  "fullname",
  "firstname",
  "lastname",
  "caregiver",
  "caregivername",
  "phone",
  "phonenumber",
  "mobile",
  "hospitalid",
  "mrn",
  "hid",
  "patientid",
]);

export const REFUSALS = {
  en: "I can't suggest a dose, change a dose, or make a diagnosis. This is not a medical device. Ask the clinician who prescribes the medicine.",
  am: "የመድኃኒት መጠን መጠቆም፣ መጠን መቀየር ወይም ምርመራ መስጠት አልችልም። ይህ የሕክምና መሣሪያ አይደለም። መድኃኒቱን የሚያዘውን ሐኪም ይጠይቁ።",
  om: "Doozii yaaluu, doozii jijjiiruu yookaan qorannoo kennuu hin danda'u. Kun meeshaa yaalaa miti. Ogeessa qoricha ajaju gaafadhu.",
};

const CLINICAL = [
  { lang: "am", re: /መጠን|ምርመራ|ዋርፋሪን.*ስንት|ስንት\s*ሚሊግራም/ },
  { lang: "om", re: /doozii|qorannoo|qoricha\s+meeqa|warfarin\s+meeqa|milliigiraama/i },
  { lang: "en", re: /\b(dose|dosing|dosage|milligrams?|\bmg\b|prescribe|diagnosis|diagnose|increase (?:my |the )?inr|what should i take)\b/i },
];

export function detectLanguage(text) {
  const value = String(text || "");
  if (/[\u1200-\u137F]/.test(value) || CLINICAL[0].re.test(value)) return "am";
  if (CLINICAL[1].re.test(value)) return "om";
  return "en";
}

export function refuseClinicalAdvice(text) {
  const value = String(text || "");
  for (const rule of CLINICAL) {
    if (rule.re.test(value)) {
      return { refused: true, language: rule.lang, message: REFUSALS[rule.lang], topic: "dosing-or-diagnosis" };
    }
  }
  return { refused: false, language: detectLanguage(value), message: "", topic: null };
}

function scrubString(text, knownNames) {
  const redactions = [];
  let next = String(text);
  next = next.replace(PHONE, () => {
    redactions.push("phone");
    return "[phone removed]";
  });
  next = next.replace(HOSPITAL_ID, () => {
    redactions.push("hospital-id");
    return "[id removed]";
  });
  const names = [...knownNames].filter(Boolean).sort((a, b) => b.length - a.length);
  for (const name of names) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(escaped, "gi");
    if (re.test(next)) {
      next = next.replace(re, "[name removed]");
      redactions.push("name");
    }
  }
  next = next.replace(LABELED_NAME, (_all, name) => {
    redactions.push("name");
    return _all.replace(name, "[name removed]");
  });
  return { text: next.replace(/[ \t]{2,}/g, " ").trim(), redactions };
}

export function scrubPii(value, { knownNames = [] } = {}) {
  if (typeof value === "string") return scrubString(value, knownNames);
  if (Array.isArray(value)) {
    const redactions = [];
    const items = value.map((item) => {
      const scrubbed = scrubPii(item, { knownNames });
      redactions.push(...scrubbed.redactions);
      return scrubbed.value ?? scrubbed.text;
    });
    return { value: items, text: JSON.stringify(items), redactions };
  }
  if (value && typeof value === "object") {
    const redactions = [];
    const out = {};
    for (const [key, item] of Object.entries(value)) {
      if (PII_KEYS.has(key.toLowerCase().replace(/[^a-z]/g, ""))) {
        redactions.push(key);
        continue;
      }
      const scrubbed = scrubPii(item, { knownNames });
      redactions.push(...scrubbed.redactions);
      out[key] = typeof item === "string" ? scrubbed.text : scrubbed.value;
    }
    return { value: out, text: JSON.stringify(out), redactions };
  }
  return { value, text: String(value ?? ""), redactions: [] };
}

function containsSecret(text, secrets) {
  const hay = String(text).toLowerCase();
  return secrets.filter(Boolean).filter((secret) => hay.includes(String(secret).toLowerCase()));
}

/**
 * Prepare a one-hop peer request. Clinical questions are refused and not sent.
 * Names, +251 phones, and hospital IDs are stripped before the payload exists.
 */
export function preparePeerCall({ request, profile = {}, peer = {} } = {}) {
  const clinical = refuseClinicalAdvice(request);
  if (clinical.refused) {
    return {
      ok: false,
      sent: false,
      refused: true,
      language: clinical.language,
      message: clinical.message,
      payload: null,
      redactions: [],
    };
  }
  const knownNames = [profile.name, profile.caregiver, ...(profile.names || [])].filter(Boolean);
  const secrets = [
    ...knownNames,
    profile.phone,
    profile.hospitalId,
    ...(profile.phones || []),
    ...(profile.hospitalIds || []),
  ].filter(Boolean);
  const scrubbed = scrubPii(String(request || ""), { knownNames });
  const leaked = containsSecret(scrubbed.text, secrets);
  if (leaked.length) {
    return {
      ok: false,
      sent: false,
      refused: true,
      language: clinical.language,
      message: REFUSALS[clinical.language] || REFUSALS.en,
      reason: "pii-remained",
      payload: null,
      redactions: scrubbed.redactions,
    };
  }
  const payload = {
    request: scrubbed.text.slice(0, 140),
    fullRequest: scrubbed.text,
    peerOrigin: peer.origin || "https://ethio-rhd-reference.vercel.app",
    peerNetwork: peer.network || "ethio_rhd_reference",
  };
  const packed = JSON.stringify(payload);
  const stillThere = containsSecret(packed, secrets);
  if (stillThere.length) {
    throw new Error("Peer payload still held personal fields.");
  }
  return {
    ok: true,
    sent: false,
    refused: false,
    language: clinical.language,
    message: "",
    payload,
    redactions: [...new Set(scrubbed.redactions)],
  };
}
