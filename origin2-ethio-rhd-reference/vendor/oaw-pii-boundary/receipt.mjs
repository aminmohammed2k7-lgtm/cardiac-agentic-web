import { findIdentifiers, redactAndReport } from "./index.mjs";

/** SHA-256 hex of the exact string a caller may delegate. */
export async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(String(text ?? ""));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function uniqueFields(items) {
  const seen = new Set();
  const out = [];
  for (const item of items) {
    const key = `${item.kind}\n${item.value}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ kind: item.kind, value: item.value });
  }
  return out;
}

/**
 * Scrub delegated request text with this package and hash the sanitized string.
 * Returns the exact fields removed and the exact payload a peer may receive.
 */
export async function prepareDelegatedPayload({ text, knownNames = [] } = {}) {
  const source = String(text ?? "");
  const report = redactAndReport(source, { knownNames });
  const stripped = uniqueFields(findIdentifiers(source, { knownNames }));
  return {
    stripped,
    redactions: report.redactions,
    sanitized: report.scrubbed,
    digest: await sha256Hex(report.scrubbed),
  };
}

export function secretsInText(text, secrets = []) {
  const hay = String(text ?? "").toLowerCase();
  return secrets.filter(Boolean).filter((secret) => hay.includes(String(secret).toLowerCase()));
}

/**
 * The real cross-origin path. Replaces the peer request text with the sanitized
 * payload from prepareDelegatedPayload. Refuses when `refuse` is set or when a
 * known secret is still in that payload.
 */
export async function scrubLivePeerRequest(request, { knownNames = [], secrets = [], refuse = "" } = {}) {
  const text = request?.user_message?.text || "";
  const prepared = await prepareDelegatedPayload({ text, knownNames });
  const leaked = secretsInText(prepared.sanitized, secrets);
  if (refuse || leaked.length) {
    const error = new Error(refuse || "Not sent. Personal fields were still in the request after the scrub.");
    error.code = "pii-boundary";
    error.prepared = { ...prepared, sanitized: null, digest: "" };
    throw error;
  }
  return {
    request: {
      ...request,
      user_message: { ...(request?.user_message || {}), text: prepared.sanitized },
    },
    prepared,
  };
}
