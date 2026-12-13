// Zero-dependency scrub for text that may be delegated to another origin.
// Same matching rules as packages/core-tools/safety-pii-guard.mjs.
// The link protocol does not enforce this. Callers run it themselves.

const EMAIL = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const PHONE = /(?:\+251|00251)(?:[\s.-]*\d){9}\b|\b0[79]\d{8}\b|(?:\+|00)\d{1,3}(?:[\s.-]*\d){7,14}\b/g;
const HOSPITAL_ID = /\b(?:CCE|TASH|TGSH|FHSH|UOG|UOGH|MRN|HID|PID|HOSP)[-:\s/]?\d{2,}\b|\b[A-Z]{2,6}-\d{3,8}\b/gi;
const LABELED_NAME = /(?:\bmy name is\s+|\bi am\s+|\bpatient(?:'s)? name is\s+|\b(?:my )?caregiver(?:'s)?(?: name)? is\s+|\bcaregiver\s*[:：]\s*|\bname\s*[:：]\s*|\bስሜ\s*|\bmaqaan\s+koo\s+)([A-Za-z\u1200-\u137F][A-Za-z\u1200-\u137F.'’-]*(?:\s+[A-Za-z\u1200-\u137F][A-Za-z\u1200-\u137F.'’-]*){0,3})/gi;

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

function namesOf(options = {}) {
  return options.knownNames || [];
}

/** Return text with phones, hospital IDs, known names, caregiver labels, and other labeled names removed. */
export function scrubText(text, options = {}) {
  return scrubString(text, namesOf(options)).text;
}

/** List identifier matches in the original text. Does not modify it. */
export function findIdentifiers(text, options = {}) {
  const value = String(text ?? "");
  const found = [];
  for (const match of value.matchAll(new RegExp(EMAIL.source, "gi"))) {
    found.push({ kind: "email", value: match[0] });
  }
  for (const match of value.matchAll(new RegExp(PHONE.source, "g"))) {
    found.push({ kind: "phone", value: match[0] });
  }
  for (const match of value.matchAll(new RegExp(HOSPITAL_ID.source, "gi"))) {
    found.push({ kind: "hospital-id", value: match[0] });
  }
  const names = [...namesOf(options)].filter(Boolean).sort((a, b) => b.length - a.length);
  for (const name of names) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    for (const match of value.matchAll(new RegExp(escaped, "gi"))) {
      found.push({ kind: "name", value: match[0] });
    }
  }
  for (const match of value.matchAll(new RegExp(LABELED_NAME.source, "gi"))) {
    if (match[1]) found.push({ kind: "name", value: match[1] });
  }
  return found;
}

/**
 * Scrub delegated request text and count what was removed.
 * redactions is one entry per kind, in the order the kinds were found.
 */
export function redactAndReport(text, options = {}) {
  const result = scrubString(text, namesOf(options));
  const counts = new Map();
  for (const kind of result.redactions) {
    counts.set(kind, (counts.get(kind) || 0) + 1);
  }
  return {
    scrubbed: result.text,
    redactions: [...counts.entries()].map(([kind, count]) => ({ kind, count })),
  };
}
