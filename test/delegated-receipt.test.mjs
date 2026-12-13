import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prepareDelegatedPayload, scrubLivePeerRequest, sha256Hex } from "../packages/oaw-pii-boundary/receipt.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(path.join(root, rel), "utf8");

const REQUEST = "My name is Abebe Bekele. Please call +251911234567. Hospital id TASH-10428. Which Ethiopian foods are high in vitamin K?";
const NAMES = ["Abebe Bekele", "Almaz Tadesse"];

test("real cross-origin path scrubs with oaw-pii-boundary and records a SHA-256 receipt", async () => {
  assert.equal(await sha256Hex(""), "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  const prepared = await prepareDelegatedPayload({ text: REQUEST, knownNames: NAMES });
  assert.equal(prepared.sanitized.includes("Abebe"), false);
  assert.equal(prepared.sanitized.includes("911"), false);
  assert.equal(prepared.sanitized.includes("TASH"), false);
  assert.equal(prepared.digest, await sha256Hex(prepared.sanitized));
  assert.match(prepared.digest, /^[0-9a-f]{64}$/);
  assert.ok(prepared.stripped.some((item) => item.kind === "phone" && item.value.includes("251")));
  assert.ok(prepared.stripped.some((item) => item.kind === "hospital-id" && item.value.includes("TASH")));
  assert.ok(prepared.stripped.some((item) => item.kind === "name" && item.value.includes("Abebe")));

  const live = await scrubLivePeerRequest(
    { user_message: { text: REQUEST }, sly_data: { name: "Abebe Bekele" } },
    { knownNames: NAMES, secrets: ["Abebe Bekele", "+251911234567", "TASH-10428"] },
  );
  assert.equal(live.request.user_message.text, prepared.sanitized);
  assert.equal(live.prepared.digest, prepared.digest);
  assert.equal(JSON.stringify(live.request.user_message).includes("Abebe"), false);
  assert.equal(live.request.sly_data.name, "Abebe Bekele");

  await assert.rejects(
    () => scrubLivePeerRequest(
      { user_message: { text: "What warfarin dose in mg should I take?" } },
      { knownNames: NAMES, refuse: "I can't suggest a dose." },
    ),
    (error) => error.code === "pii-boundary" && error.prepared.sanitized === null,
  );

  const site = read("origin1-cardiac-companion/site.js");
  assert.match(site, /prepareDelegatedPayload/);
  assert.match(site, /scrubLivePeerRequest/);
  assert.match(site, /resolveRemote/);
  const packageReceipt = read("packages/oaw-pii-boundary/receipt.mjs");
  assert.equal(read("origin1-cardiac-companion/vendor/oaw-pii-boundary/receipt.mjs"), packageReceipt);
  assert.equal(read("origin1-cardiac-companion/vendor/oaw-pii-boundary/index.mjs"), read("packages/oaw-pii-boundary/index.mjs"));
});

test("Origin 2 reference tables are filled before JavaScript and expose four reads", () => {
  const html = read("origin2-ethio-rhd-reference/index.html");
  for (const id of ["ref-calendar", "ref-bpg", "ref-foods", "ref-centers"]) {
    const block = html.split(`id="${id}"`)[1].split("</table>")[0];
    assert.match(block, /<tbody>[\s\S]*<tr>/, id);
  }
  assert.match(html, /5 Pagume 2016/);
  assert.match(html, /id="run-reference"/);
  assert.match(html, /id="cal-form"/);
  assert.match(html, /id="bpg-form"/);
  assert.match(html, /id="food-form"/);
  assert.match(html, /id="center-form"/);
  assert.match(html, /computes the patient's next penicillin date locally/);
  assert.match(read("origin1-cardiac-companion/index.html"), /computed on this device/);
  assert.match(read("README.md"), /computed locally/);
});
