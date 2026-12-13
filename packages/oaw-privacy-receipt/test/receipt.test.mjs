import assert from "node:assert/strict";
import test from "node:test";
import { buildPrivacyReceipt, receiptText } from "../index.mjs";
import { buildPrivacyReceipt as coreReceipt } from "../../core-tools/peer-gate.mjs";

const KEY = "sk-testboundarykey9f3a";

test("receipt matches the core gate and never includes a model key", () => {
  const input = {
    original: `My name is Abebe. ${KEY}`,
    outbound: `Which foods are high in vitamin K? ${KEY}`,
    consent: "allow",
    peerOrigin: "https://ethio-rhd-reference.vercel.app",
    apiKey: KEY,
    at: "2026-12-12T00:00:00.000Z",
    stripped: ["name"],
  };
  const receipt = buildPrivacyReceipt(input);
  assert.deepEqual(receipt, coreReceipt(input));
  assert.equal(receipt.consent, "Allowed");
  assert.equal(receipt.key, "No key sent");
  assert.equal(JSON.stringify(receipt).includes(KEY), false);
  assert.equal(receiptText(receipt).includes(KEY), false);
  assert.equal(buildPrivacyReceipt({ ...input, consent: "not-asked", apiKey: "", original: "Vitamin K?", outbound: null }).consent, "Not asked");
  assert.equal(buildPrivacyReceipt({ consent: "decline", at: input.at }).consent, "Declined");
});
