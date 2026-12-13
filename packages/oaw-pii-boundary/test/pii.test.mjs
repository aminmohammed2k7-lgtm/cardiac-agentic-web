import assert from "node:assert/strict";
import test from "node:test";
import { findIdentifiers, redactAndReport, scrubText } from "../index.mjs";
import { scrubPii } from "../../core-tools/safety-pii-guard.mjs";

const SAMPLES = [
  {
    text: "My name is Abebe Bekele. Please call +251911234567. Hospital id TASH-10428. Which foods are high in vitamin K?",
    knownNames: ["Abebe Bekele", "Almaz Tadesse"],
  },
  {
    text: "call 0911223344 about CCE-88",
    knownNames: [],
  },
  {
    text: "No personal fields in this vitamin K question.",
    knownNames: ["Abebe Bekele"],
  },
  {
    text: "ስሜ Abebe",
    knownNames: [],
  },
  {
    text: "maqaan koo Almaz Tadesse. Phone 00251 911 234 567.",
    knownNames: ["Almaz Tadesse"],
  },
];

function counted(redactions) {
  const counts = new Map();
  for (const kind of redactions) counts.set(kind, (counts.get(kind) || 0) + 1);
  return [...counts.entries()].map(([kind, count]) => ({ kind, count }));
}

test("scrubText matches the core guard on delegated request text", () => {
  for (const sample of SAMPLES) {
    const guard = scrubPii(sample.text, { knownNames: sample.knownNames });
    assert.equal(scrubText(sample.text, sample), guard.text);
  }
});

test("redactAndReport returns scrubbed text and kind counts", () => {
  for (const sample of SAMPLES) {
    const guard = scrubPii(sample.text, { knownNames: sample.knownNames });
    const report = redactAndReport(sample.text, sample);
    assert.equal(report.scrubbed, guard.text);
    assert.deepEqual(report.redactions, counted(guard.redactions));
  }
  const report = redactAndReport(SAMPLES[0].text, SAMPLES[0]);
  assert.equal(report.scrubbed.includes("Abebe"), false);
  assert.equal(report.scrubbed.includes("911"), false);
  assert.equal(report.scrubbed.includes("TASH"), false);
  assert.ok(report.redactions.some((item) => item.kind === "phone" && item.count >= 1));
  assert.ok(report.redactions.some((item) => item.kind === "hospital-id" && item.count === 1));
  assert.ok(report.redactions.some((item) => item.kind === "name" && item.count >= 1));
});

test("caregiver name never survives scrubbing", () => {
  const named = scrubText("Please tell Almaz Tadesse the next date.", { knownNames: ["Abebe Bekele", "Almaz Tadesse"] });
  assert.equal(named.includes("Almaz"), false);
  assert.equal(named.includes("Tadesse"), false);
  const labeled = scrubText("My caregiver is Almaz Tadesse. Which foods are high in vitamin K?", {});
  assert.equal(labeled.includes("Almaz"), false);
  assert.equal(labeled.includes("Tadesse"), false);
  assert.equal(labeled.includes("vitamin K"), true);
  assert.match(labeled, /caregiver is \[name removed\]/i);
  const patient = scrubText("My name is Abebe Bekele. Which foods are high in vitamin K?", {});
  assert.equal(patient.includes("Abebe"), false);
  assert.equal(patient.includes("vitamin K"), true);
  assert.equal(scrubPii("My name is Abebe Bekele. Which foods are high in vitamin K?", {}).text, patient);
  const structured = scrubPii(
    { caregiver: "Almaz Tadesse", note: "Ask Almaz Tadesse about vitamin K." },
    { knownNames: ["Almaz Tadesse"] },
  );
  assert.equal("caregiver" in structured.value, false);
  assert.equal(JSON.stringify(structured.value).includes("Almaz"), false);
});

test("free-text email, phone, and hospital id are scrubbed without a fixture match", () => {
  const text = "Email nurse@clinic.et about BHDR-44021 and call +44 7700 900123. Which foods are high in vitamin K?";
  const scrubbed = scrubText(text, { knownNames: [] });
  assert.equal(scrubbed.includes("nurse@clinic.et"), false);
  assert.equal(scrubbed.includes("BHDR-44021"), false);
  assert.equal(scrubbed.includes("7700"), false);
  assert.equal(scrubbed.includes("vitamin K"), true);
  assert.equal(scrubPii(text, { knownNames: [] }).text, scrubbed);
  const found = findIdentifiers(text, { knownNames: [] });
  assert.equal(found.some((item) => item.kind === "email"), true);
  assert.equal(found.some((item) => item.kind === "hospital-id"), true);
  assert.equal(found.some((item) => item.kind === "phone"), true);
});

test("findIdentifiers lists phones, hospital ids, and names without changing the text", () => {
  const sample = SAMPLES[0];
  const found = findIdentifiers(sample.text, sample);
  assert.equal(found.some((item) => item.kind === "phone" && item.value.includes("251")), true);
  assert.equal(found.some((item) => item.kind === "hospital-id" && item.value.includes("TASH")), true);
  assert.equal(found.some((item) => item.kind === "name" && item.value.includes("Abebe")), true);
  assert.equal(sample.text.includes("Abebe Bekele"), true);
});
