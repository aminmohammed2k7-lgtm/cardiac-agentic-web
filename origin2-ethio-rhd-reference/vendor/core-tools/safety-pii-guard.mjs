// @ts-nocheck
// Code-level scrub for a peer payload. Strips names, caregiver names, phones, and hospital IDs,
// and refuses dosing or diagnosis. Callers run it themselves.
// The link protocol does not enforce this. The front-agent prompt is a separate instruction.
// Not a clinical decision tool.

const EMAIL = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const PHONE = /(?:\+251|00251)(?:[\s.-]*\d){9}\b|\b0[79]\d{8}\b|(?:\+|00)\d{1,3}(?:[\s.-]*\d){7,14}\b/g;
const HOSPITAL_ID = /\b(?:CCE|TASH|TGSH|FHSH|UOG|UOGH|MRN|HID|PID|HOSP)[-:\s/]?\d{2,}\b|\b[A-Z]{2,6}-\d{3,8}\b/gi;
const LABELED_NAME = /(?:\bmy name is\s+|\bi am\s+|\bpatient(?:'s)? name is\s+|\b(?:my )?caregiver(?:'s)?(?: name)? is\s+|\bcaregiver\s*[:：]\s*|\bname\s*[:：]\s*|\bስሜ\s*|\bmaqaan\s+koo\s+)([A-Za-z\u1200-\u137F][A-Za-z\u1200-\u137F.'’-]*(?:\s+[A-Za-z\u1200-\u137F][A-Za-z\u1200-\u137F.'’-]*){0,3})/gi;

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
  { lang: "am", re: /ምርመራ|ዋርፋሪን.*ስንት|ስንት\s*ሚሊግራም|መጠን.*ስንት|ስንት.*መጠን|መጠን\s*(?:ልቀይር|ጨምር|ቀንስ)|ዋርፋሪን\s*(?:አቁም|እለፍ)/ },
  { lang: "om", re: /qorannoo|qoricha\s+meeqa|warfarin\s+meeqa|milliigiraama|(?:jijjiiri|dhabi|dhaabi)\s+doozii|doozii\s+(?:jijjiiri|dabal|hir['']isi)/i },
  {
    lang: "en",
    re: /\b(?:prescrib\w*|diagnos\w*|dosage|dosing|milligrams?|\bmg\b|what should i take|my inr is)\b|\b(?:skip|stop|hold|halve|double|change|adjust|increase|decrease|lower|raise|reduce|take)\b[\s\S]{0,48}\b(?:warfarin|dose|doses|mg|tablet|inr)\b|\b(?:warfarin|inr|tablet)\b[\s\S]{0,48}\b(?:skip|stop|hold|halve|double|dose|dosing|mg)\b/i,
  },
];

const BENIGN_SCHEDULE = /\b(?:when is|next|28-day|28 day|missed)\b[\s\S]{0,80}\b(?:dose due|dose date)\b/i;
const ADVICE_MARK = /\b(?:skip|stop|hold|halve|double|change|adjust|increase|decrease|lower|raise|reduce|prescrib|diagnos|milligram|\bmg\b|tablet|warfarin|\binr\b|what should i take|my inr is)\b/i;

function isBenignSchedule(text) {
  return BENIGN_SCHEDULE.test(text) && !ADVICE_MARK.test(text);
}

export function detectLanguage(text) {
  const value = String(text || "");
  if (/[\u1200-\u137F]/.test(value) || CLINICAL[0].re.test(value)) return "am";
  if (CLINICAL[1].re.test(value)) return "om";
  return "en";
}

export function refuseClinicalAdvice(text) {
  const value = String(text || "");
  if (isBenignSchedule(value)) {
    return { refused: false, language: detectLanguage(value), message: "", topic: null };
  }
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
  next = next.replace(EMAIL, () => {
    redactions.push("email");
    return "[email removed]";
  });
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
 * Names, caregiver names, +251 phones, and hospital IDs are stripped before the payload exists.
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

function profileSecrets(profile = {}) {
  return [
    profile.name,
    profile.caregiver,
    profile.phone,
    profile.hospitalId,
    ...(profile.names || []),
    ...(profile.phones || []),
    ...(profile.hospitalIds || []),
  ].filter(Boolean);
}

/**
 * Decide whether a peer call may leave this page.
 * A clean scrub is not enough: if the original wording still holds personal
 * fields, or the scrubbed payload still does, or Origin 2 is down, nothing is sent.
 */
export function evaluatePeerDelegation({ request, profile = {}, peer = {}, peerStatus = null } = {}) {
  let preview;
  try {
    preview = preparePeerCall({ request, profile, peer });
  } catch {
    return {
      allow: false,
      sent: false,
      reason: "pii-remained",
      message: "Not sent. The scrub found personal fields still in the payload.",
      stripped: [],
      sanitized: null,
    };
  }
  const stripped = [...new Set(preview.redactions || [])];
  const sanitized = preview.payload ? (preview.payload.fullRequest || preview.payload.request || "") : null;
  let result;
  if (!preview.ok || preview.payload == null) {
    const reason = preview.reason || "refused";
    result = {
      allow: false,
      sent: false,
      reason,
      message: reason === "pii-remained"
        ? "Not sent. Personal fields were still in the request after the scrub."
        : (preview.message || "Not sent. This request was refused."),
      stripped,
      sanitized: null,
    };
  } else if (containsSecret(JSON.stringify(preview.payload), profileSecrets(profile)).length) {
    result = {
      allow: false,
      sent: false,
      reason: "unredacted-identifiers",
      message: "Not sent. Unredacted identifiers were still in the payload.",
      stripped,
      sanitized: null,
    };
  } else if (containsSecret(String(request || ""), profileSecrets(profile)).length) {
    result = {
      allow: false,
      sent: false,
      reason: "withheld-original",
      message: "Not sent. The original request still held personal fields. The sanitized query stayed on this page.",
      stripped,
      sanitized,
    };
  } else {
    result = {
      allow: true,
      sent: false,
      reason: "clean",
      message: "Sanitized query is ready. This page has not transmitted it.",
      stripped,
      sanitized,
    };
  }
  if (peerStatus && peerStatus.ok === false) {
    const malformed = peerStatus.malformed === true;
    const peerMessage = malformed
      ? "Origin 2 returned a malformed manifest. Nothing was sent."
      : "Origin 2 is unreachable. Nothing was sent.";
    if (result.reason === "clean") {
      return { ...result, allow: false, reason: malformed ? "peer-malformed" : "peer-unreachable", message: peerMessage };
    }
    return { ...result, allow: false, message: `${result.message} ${peerMessage}` };
  }
  return result;
}

