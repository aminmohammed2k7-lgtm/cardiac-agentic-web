// Fail-closed gate for one cross-origin read.
// Consent, the allow-list, hop depth, and a clean manifest are checked
// before any later use of the body. This file does not send a model key.

const KEY_SHAPE = /\b(?:sk-|gsk_|AIza|otari_|otk_)[A-Za-z0-9_-]{8,}\b/g;

export function stripKeys(text, apiKey = "") {
  let next = String(text ?? "");
  if (apiKey) next = next.split(apiKey).join("[key removed]");
  next = next.replace(/Bearer\s+\S+/gi, "Bearer [key removed]");
  return next.replace(KEY_SHAPE, "[key removed]");
}

export function consentLabel(consent) {
  if (consent === "allow" || consent === "always") return "Allowed";
  if (consent === "decline") return "Declined";
  return "Not asked";
}

/**
 * A live partner call may fetch only after the visitor allows it and the scrub accepts it.
 * Before that choice, and after a decline or a refused scrub, nothing is fetched.
 */
export function planLivePeerContact({ allow = false, consent = "not-asked" } = {}) {
  const permitted = consent === "allow" || consent === "always";
  return {
    scrubFirst: true,
    mayFetch: allow === true && permitted,
    consent: consentLabel(consent),
  };
}

export function buildPrivacyReceipt({
  original = "",
  outbound = null,
  consent = "not-asked",
  peerOrigin = "",
  apiKey = "",
  at = new Date().toISOString(),
  stripped = [],
} = {}) {
  const receipt = {
    originalRedacted: stripKeys(original, apiKey) || "None",
    outbound: outbound == null || outbound === "" ? "None" : stripKeys(outbound, apiKey),
    consent: consentLabel(consent),
    peerOrigin,
    key: "No key sent",
    timestamp: at,
    stripped: [...stripped],
  };
  const packed = JSON.stringify(receipt);
  if (apiKey && packed.includes(apiKey)) {
    throw new Error("Receipt held a model key.");
  }
  return receipt;
}

export function receiptText(receipt) {
  return [
    "Privacy Receipt",
    `Fields stripped locally: ${receipt.strippedDetail || "None"}`,
    `Scrubbed text: ${receipt.originalRedacted || "None"}`,
    `Sanitized payload: ${receipt.outbound || "None"}`,
    `SHA-256: ${receipt.digest || "None"}`,
    `Sent: ${receipt.sent || "No"}`,
    `Consent: ${receipt.consent}`,
    `Peer origin: ${receipt.peerOrigin}`,
    `Key: ${receipt.key}`,
    `Timestamp: ${receipt.timestamp}`,
  ].join("\n");
}

export function safePeerPayload(payload, apiKey = "") {
  if (!payload) return null;
  const next = {
    request: stripKeys(payload.request, apiKey),
    fullRequest: stripKeys(payload.fullRequest, apiKey),
    peerOrigin: payload.peerOrigin,
    peerNetwork: payload.peerNetwork,
  };
  const packed = JSON.stringify(next);
  if (apiKey && packed.includes(apiKey)) {
    throw new Error("Peer payload held a model key.");
  }
  return next;
}

function originOf(url) {
  try {
    return new URL(url).origin;
  } catch {
    return "";
  }
}

function note(logs, event) {
  logs.push({ event });
}

/**
 * Read a peer URL only after an explicit allow.
 * Returns before fetch when consent is missing, the origin is not listed,
 * the chain repeats, the hop budget is spent, or a key is still in the outbound text.
 */
export async function gatePeerFetch({
  consent = "not-asked",
  url,
  allowedPeers = [],
  fetchImpl,
  chain = [],
  maxDepth = 1,
  apiKey = "",
  outbound = "",
  slyData = null,
  allowedSlyKeys = [],
  logs = [],
} = {}) {
  const cleanOutbound = stripKeys(outbound, apiKey);
  const downstream = {};
  for (const key of allowedSlyKeys) {
    if (slyData && Object.prototype.hasOwnProperty.call(slyData, key)) downstream[key] = slyData[key];
  }
  const packedSly = JSON.stringify(downstream);
  if ((apiKey && (cleanOutbound.includes(apiKey) || packedSly.includes(apiKey))) || /\bsk-|AIza|gsk_/.test(packedSly)) {
    note(logs, "key-present");
    return { fetched: false, sent: false, reason: "key-present", logs, slyData: {}, outbound: cleanOutbound };
  }
  if (consent !== "allow" && consent !== "always") {
    const reason = consent === "decline" ? "declined" : "not-asked";
    note(logs, reason);
    return { fetched: false, sent: false, reason, logs, slyData: downstream, outbound: cleanOutbound };
  }
  const origin = originOf(url);
  const allowed = allowedPeers.map((item) => originOf(item) || item);
  if (!origin || !allowed.includes(origin)) {
    note(logs, "denied-origin");
    return { fetched: false, sent: false, reason: "denied-origin", logs, slyData: downstream, outbound: cleanOutbound };
  }
  if (chain.includes(origin)) {
    note(logs, "cycle");
    return { fetched: false, sent: false, reason: "cycle", logs, slyData: downstream, outbound: cleanOutbound };
  }
  if (chain.length >= maxDepth) {
    note(logs, "hop-budget");
    return { fetched: false, sent: false, reason: "hop-budget", logs, slyData: downstream, outbound: cleanOutbound };
  }
  note(logs, "fetch");
  let response;
  try {
    response = await fetchImpl(url);
  } catch {
    return { fetched: true, sent: false, reason: "peer-unreachable", logs, slyData: downstream, outbound: cleanOutbound };
  }
  if (!response || response.ok === false) {
    return { fetched: true, sent: false, reason: "peer-unreachable", status: response?.status ?? 0, logs, slyData: downstream, outbound: cleanOutbound };
  }
  let body;
  try {
    body = await response.json();
  } catch {
    return { fetched: true, sent: false, reason: "peer-malformed", logs, slyData: downstream, outbound: cleanOutbound };
  }
  const entry = body?.networks?.[0];
  if (!entry || typeof entry.name !== "string" || typeof entry.front_man !== "string") {
    return { fetched: true, sent: false, reason: "peer-malformed", logs, slyData: downstream, outbound: cleanOutbound };
  }
  return {
    fetched: true,
    sent: false,
    reason: "ready",
    status: response.status,
    logs,
    manifest: { name: entry.name, front_man: entry.front_man },
    slyData: downstream,
    outbound: cleanOutbound,
  };
}
