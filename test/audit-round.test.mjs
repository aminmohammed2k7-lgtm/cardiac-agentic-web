import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { withBootDeadline } from "../packages/core-tools/boot-deadline.mjs";
import { planLivePeerContact } from "../packages/core-tools/peer-gate.mjs";
import { STRINGS } from "../origin1-cardiac-companion/i18n.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (rel) => JSON.parse(readFileSync(path.join(root, rel), "utf8"));

test("assistant boot deadline resolves before a hung start", async () => {
  let release;
  const hung = new Promise((resolve) => {
    release = resolve;
  });
  const raced = await withBootDeadline(hung, 15);
  assert.equal(raced.timedOut, true);
  release({ ok: true });
  const later = await raced.finished;
  assert.equal(later.ok, true);
  assert.equal(later.value.ok, true);
});

test("live peer contact does not fetch before Allow", () => {
  assert.equal(planLivePeerContact({ allow: true, consent: "not-asked" }).mayFetch, false);
  assert.equal(planLivePeerContact({ allow: true, consent: "decline" }).mayFetch, false);
  assert.equal(planLivePeerContact({ allow: false, consent: "allow" }).mayFetch, false);
  assert.equal(planLivePeerContact({ allow: true, consent: "allow" }).mayFetch, true);
});

test("Origin 1 language packs share the same keys", () => {
  const keys = Object.keys(STRINGS.en).sort();
  assert.deepEqual(Object.keys(STRINGS.am).sort(), keys);
  assert.deepEqual(Object.keys(STRINGS.om).sort(), keys);
  assert.ok(keys.includes("demoPagumeProof"));
  assert.match(STRINGS.en.demoPagumeProof, /computed on this device/);
});

test("both origins send nosniff and do not block the Origin 2 bridge", () => {
  for (const rel of ["origin1-cardiac-companion/vercel.json", "origin2-ethio-rhd-reference/vercel.json"]) {
    const vercel = readJson(rel);
    const all = vercel.headers.find((rule) => rule.source === "/(.*)");
    const nosniff = all.headers.find((header) => header.key === "X-Content-Type-Options");
    const referrer = all.headers.find((header) => header.key === "Referrer-Policy");
    assert.equal(all.headers[0].key, "Access-Control-Allow-Origin");
    assert.equal(all.headers[0].value, "*");
    assert.equal(nosniff.value, "nosniff");
    assert.equal(referrer.value, "strict-origin-when-cross-origin");
    const frameOptions = vercel.headers.flatMap((rule) => rule.headers).some((header) => header.key.toLowerCase() === "x-frame-options");
    assert.equal(frameOptions, false);
  }
  const origin2 = readJson("origin2-ethio-rhd-reference/vercel.json");
  const bridge = origin2.headers.find((rule) => rule.source === "/bridge/action-bridge.html");
  const csp = bridge.headers.find((header) => header.key === "Content-Security-Policy");
  assert.match(csp.value, /frame-ancestors \*/);
});
