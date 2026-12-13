// Privacy receipt for one cross-origin call. Nothing here is transmitted.

const KEY_SHAPE = /\b(?:sk-[A-Za-z0-9]{8,}|AIza[0-9A-Za-z\-_]{16,}|gsk_[A-Za-z0-9]{8,})\b/g;

export function stripKeys(text, apiKey = "") {
  let next = String(text ?? "");
  if (apiKey) next = next.split(apiKey).join("[key removed]");
  return next.replace(KEY_SHAPE, "[key removed]");
}

export function consentLabel(consent) {
  if (consent === "allow" || consent === "always") return "Allowed";
  if (consent === "decline") return "Declined";
  return "Not asked";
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
    `Original, redacted: ${receipt.originalRedacted}`,
    `Scrubbed outbound: ${receipt.outbound}`,
    `Consent: ${receipt.consent}`,
    `Peer origin: ${receipt.peerOrigin}`,
    `Key: ${receipt.key}`,
    `Timestamp: ${receipt.timestamp}`,
  ].join("\n");
}
