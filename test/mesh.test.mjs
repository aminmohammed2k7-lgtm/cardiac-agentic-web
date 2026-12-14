import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function readJson(rel) {
  return JSON.parse(readFileSync(path.join(root, rel), "utf8"));
}

function read(rel) {
  return readFileSync(path.join(root, rel), "utf8");
}

test("ethiopian calendar converts both ways, including Pagume", async () => {
  const cal = await import("../packages/core-tools/ethiopian-calendar.mjs");
  assert.equal(cal.gregorianToEthiopian("2024-09-11").label, "1 Meskerem 2017");
  assert.equal(cal.gregorianToEthiopian("2023-09-12").label, "1 Meskerem 2016");
  assert.equal(cal.gregorianToEthiopian("2026-12-11").label, "2 Tahsas 2019");
  assert.equal(cal.gregorianToEthiopian("2024-09-10").label, "5 Pagume 2016");
  assert.equal(cal.gregorianToEthiopian("2024-09-10", "am").label, "5 ጳጉሜ 2016");
  assert.equal(cal.gregorianToEthiopian("2024-09-10", "om").label, "5 Pagume 2016");
  assert.equal(cal.ethiopianToGregorian("2 ታኅሣሥ 2019").iso, "2026-12-11");
  assert.equal(cal.daysInEthiopianMonth(2015, 13), 6);
  assert.equal(cal.daysInEthiopianMonth(2016, 13), 5);
  assert.equal(cal.ethiopianToGregorian("2 Tahsas 2019").iso, "2026-12-11");
  assert.equal(cal.ethiopianToGregorian({ year: 2017, month: 1, day: 1 }).iso, "2024-09-11");
  assert.throws(() => cal.ethiopianToGregorian("6 Pagume 2016"), /not a real day/);
  assert.equal(cal.ethiopianToGregorian("6 Pagume 2015").iso, "2023-09-11");
  assert.equal(cal.gregorianToEthiopian("2023-09-11").label, "6 Pagume 2015");
  const window = cal.pagumeWindow("2026-12-13");
  assert.equal(window.due.nextDueEthiopian.pagume, true);
  assert.equal(window.due.nextDue, window.pagumeIso);
  assert.equal(cal.diffDays(window.lastInjection, window.pagumeIso), 28);
  const due = cal.nextBpgDue("2026-11-13", "2026-12-11");
  assert.equal(due.nextDue, "2026-12-11");
  assert.equal(due.intervalDays, 28);
  assert.equal(due.status, "due");
  assert.equal(due.nextDueEthiopian.label, "2 Tahsas 2019");
  assert.equal(cal.nextBpgDue("2026-11-13", "2026-12-12").status, "overdue");
  let mismatches = 0;
  for (let year = 2020; year <= 2030; year += 1) {
    for (let month = 1; month <= 12; month += 1) {
      const dim = cal.daysInGregorianMonth(year, month);
      for (let day = 1; day <= dim; day += 1) {
        const iso = cal.formatIsoDate({ year, month, day });
        const back = cal.ethiopianToGregorian(cal.gregorianToEthiopian(iso));
        if (back.iso !== iso) mismatches += 1;
      }
    }
  }
  assert.equal(mismatches, 0);
});

test("12-month adherence rate, 80 percent line, missed and late flags", async () => {
  const { summarizeAdherence, classifyAdherence } = await import("../packages/core-tools/bpg-adherence.mjs");
  const expected = ["2026-01-01", "2026-01-29", "2026-02-26", "2026-03-26", "2026-04-23"];
  const full = summarizeAdherence({ anchor: "2026-01-01", asOf: "2026-04-23", injections: expected });
  assert.deepEqual(full.expectedDates, expected);
  assert.equal(full.expected, 5);
  assert.equal(full.received, 5);
  assert.equal(full.rate, 1);
  assert.equal(full.classification, "adherent");
  assert.equal(full.missedCount, 0);
  const line = summarizeAdherence({
    anchor: "2026-01-01",
    asOf: "2026-04-23",
    injections: expected.filter((date) => date !== "2026-02-26"),
  });
  assert.equal(line.received, 4);
  assert.equal(line.rate, 0.8);
  assert.equal(line.classification, "adherent");
  assert.equal(classifyAdherence(0.8), "adherent");
  const below = summarizeAdherence({
    anchor: "2026-01-01",
    asOf: "2026-04-23",
    injections: ["2026-01-01", "2026-01-29", "2026-04-23"],
  });
  assert.equal(below.rate, 0.6);
  assert.equal(below.classification, "below");
  assert.equal(below.adherent, false);
  assert.ok(below.missed.includes("2026-02-26"));
  const late = summarizeAdherence({
    anchor: "2026-01-01",
    asOf: "2026-04-23",
    injections: ["2026-01-04", "2026-01-29", "2026-02-26", "2026-03-26", "2026-04-23"],
  });
  assert.equal(late.lateCount, 1);
  assert.equal(late.late[0].daysLate, 3);
  assert.equal(late.classification, "adherent");
});

test("vitamin K foods are trilingual and indexed", async () => {
  const { FOODS, listFoods, lookupFoods, foodsByBand } = await import("../packages/core-tools/vitk-ethiopia.mjs");
  assert.ok(FOODS.length >= 8);
  const ids = FOODS.map((food) => food.id);
  for (const id of ["gomen", "teff-injera", "shiro", "tikil-gomen", "karia"]) assert.ok(ids.includes(id));
  const am = listFoods("am").find((food) => food.id === "gomen");
  const om = listFoods("om").find((food) => food.id === "gomen");
  assert.match(am.name, /ጎመን/);
  assert.match(om.name, /Raafuu/);
  assert.equal(foodsByBand("high").some((food) => food.id === "gomen"), true);
  assert.equal(lookupFoods("injera")[0].id, "teff-injera");
  assert.match(lookupFoods("shiro", "om")[0].note, /vitaaminii K/i);
});

test("PII is stripped before a peer payload exists, and dosing is refused", async () => {
  const guard = await import("../packages/core-tools/safety-pii-guard.mjs");
  const profile = {
    name: "Abebe Bekele",
    caregiver: "Almaz Tadesse",
    phone: "+251911234567",
    hospitalId: "TASH-10428",
  };
  const prepared = guard.preparePeerCall({
    request: "My name is Abebe Bekele. Please call +251 911 234 567. Hospital id TASH-10428. Which foods are high in vitamin K?",
    profile,
  });
  assert.equal(prepared.ok, true);
  assert.equal(prepared.sent, false);
  assert.equal(prepared.payload.peerOrigin, "https://ethio-rhd-reference.vercel.app");
  const packed = JSON.stringify(prepared.payload);
  for (const secret of ["Abebe", "Bekele", "Almaz", "911", "TASH", "10428", "+251"]) {
    assert.equal(packed.includes(secret), false, secret);
  }
  assert.ok(prepared.redactions.includes("phone"));
  assert.ok(prepared.redactions.includes("hospital-id"));
  const dose = guard.preparePeerCall({ request: "What warfarin dose in mg should I take?", profile });
  assert.equal(dose.payload, null);
  assert.match(dose.message, /dose/i);
  for (const benign of [
    "When is my next benzathine penicillin dose due?",
    "when is the next 28-day dose due?",
    "What is the missed dose date?",
  ]) {
    assert.equal(guard.refuseClinicalAdvice(benign).refused, false, benign);
  }
  for (const refused of [
    "My INR is 4.2, should I skip warfarin tonight?",
    "Should I halve my warfarin tablet?",
    "Should I lower my INR?",
    "Please diagnose this murmur.",
  ]) {
    assert.equal(guard.refuseClinicalAdvice(refused).refused, true, refused);
  }
  const am = guard.preparePeerCall({ request: "የመድኃኒት መጠን ስንት ነው?", profile });
  assert.equal(am.language, "am");
  assert.match(am.message, /መጠን/);
  const om = guard.preparePeerCall({ request: "Doozii warfarin meeqa?", profile });
  assert.equal(om.language, "om");
  assert.match(om.message, /Doozii/);
  const scrubbedObject = guard.scrubPii({ name: "Abebe Bekele", note: "call 0911223344", hospitalId: "CCE-88" });
  assert.equal("name" in scrubbedObject.value, false);
  assert.equal(JSON.stringify(scrubbedObject.value).includes("0911223344"), false);
  assert.equal(JSON.stringify(scrubbedObject.value).includes("CCE"), false);
});

test("logging an injection confirms before it mutates local state", async () => {
  const { addDays } = await import("../packages/core-tools/ethiopian-calendar.mjs");
  globalThis.CARDIAC_CONFIRM = false;
  const { App } = await import("../origin1-cardiac-companion/script.js");
  const before = [...App.page.state.injections];
  const date = addDays(before[0], -30);
  const declined = await App.page.logInjection({ date });
  assert.equal(declined.ok, false);
  assert.equal(declined.cancelled, true);
  assert.deepEqual(App.page.state.injections, before);
  globalThis.CARDIAC_CONFIRM = true;
  const saved = await App.page.logInjection({ date });
  assert.equal(saved.ok, true);
  assert.ok(App.page.state.injections.includes(date));
  const card = App.page.clinicCard();
  assert.equal(card.changed, false);
  assert.equal(card.card.name, undefined);
  assert.equal(card.card.phone, undefined);
  assert.equal(card.card.hospitalId, undefined);
  assert.ok(card.card.disclaimer.am.length > 0);
  assert.ok(card.card.disclaimer.om.length > 0);
  const future = await App.page.logInjection({ date: addDays(App.page.getState().asOf, 3) });
  assert.equal(future.ok, false);
  assert.match(future.reason, /future/);
  const soon = await App.page.logInjection({ date: addDays(App.page.state.injections.at(-1), 5) });
  assert.equal(soon.ok, false);
  assert.match(soon.reason, /21 days/);
  App.page.restoreSample();
});

test("tool reads omit identity and the overdue sample shows a late dose", async () => {
  const { App } = await import("../origin1-cardiac-companion/script.js");
  const { registerActions } = await import("../origin1-cardiac-companion/site-actions.js");
  const registered = new Map();
  registerActions({ register: (definition) => registered.set(definition.name, definition) });
  const state = registered.get("get_schedule_state").execute();
  const packed = JSON.stringify(state);
  assert.equal(packed.includes("Abebe"), false);
  assert.equal(packed.includes("Almaz"), false);
  assert.equal(packed.includes("900 000"), false);
  assert.equal(packed.includes("TASH"), false);
  const card = registered.get("build_clinic_prep_card").execute();
  const cardText = JSON.stringify(card);
  assert.equal(cardText.includes("Abebe"), false);
  assert.equal(cardText.includes("TASH"), false);
  const overdue = App.page.loadOverdueSample();
  assert.equal(overdue.schedule.status, "overdue");
  assert.ok(overdue.adherence.lateCount >= 1);
  assert.match(overdue.pagume, /^\d{4}-\d{2}-\d{2}$/);
  App.page.restoreSample();
  assert.equal(App.page.getState().schedule.status, "upcoming");
});

test("both origins pass MVP Profile 0.3 file, CORS, and 1-hop checks", async () => {
  const origin1 = readJson("origin1-cardiac-companion/agent-manifest.json");
  const origin2 = readJson("origin2-ethio-rhd-reference/agent-manifest.json");
  const links = readJson("origin1-cardiac-companion/links.json");
  const net1 = readJson("origin1-cardiac-companion/cardiac_companion.network.json");
  const net2 = readJson("origin2-ethio-rhd-reference/ethio_rhd_reference.network.json");
  assert.equal(origin1.name, "cardiac_companion");
  assert.equal(origin1.networks[0].front_man, "care_front_agent");
  assert.equal(origin1.networks[0].hocon, "./cardiac_companion.network.json");
  assert.deepEqual(origin1.allowed_peers, ["https://ethio-rhd-reference.vercel.app"]);
  assert.equal(origin1.peer_policy.mode, "closed");
  assert.equal(origin1.llm_router.base_url, "https://api.otari.ai/api/v1");
  assert.equal(origin1.llm_router.eu_base_url, "https://eu.api.otari.ai/api/v1");
  assert.equal(origin1.llm_router.credential_storage, "caller-browser-only");
  const routers = origin1.llm_router.byok_providers.map((item) => item.id);
  assert.deepEqual(routers, ["otari", "otari-eu", "gemini", "groq", "openrouter"]);
  const models = Object.fromEntries(origin1.llm_router.byok_providers.map((item) => [item.id, item.default_model]));
  assert.equal(models.gemini, "models/gemini-3.8-flash");
  assert.equal(models.groq, "openai/gpt-oss-120b");
  assert.equal(models.otari, "alibaba/qwen3.8-flash");
  assert.equal(models.openrouter, "google/gemma-4-31b-it:free");
  assert.equal(JSON.stringify(net1).includes("numbers of people"), false);
  assert.equal(JSON.stringify(net1).includes("booking codes"), false);
  assert.equal(JSON.stringify(net1).includes("price or fee"), false);
  assert.equal(JSON.stringify(net2).includes("price or fee"), false);
  assert.deepEqual(origin1.actions.agentTools, [
    "get_schedule_state",
    "compute_bpg_adherence",
    "build_clinic_prep_card",
    "log_bpg_injection",
  ]);
  const names = net1.tools.map((agent) => agent.name);
  for (const name of ["care_front_agent", "adherence_specialist", "privacy_safety_guard"]) {
    assert.ok(names.includes(name));
  }
  const guard = net1.tools.find((agent) => agent.name === "privacy_safety_guard");
  assert.deepEqual(guard.allow.to_downstream.sly_data, []);
  const peerUrl = links.networks.cardiac_companion.ethio_rhd_reference;
  assert.equal(peerUrl, "https://ethio-rhd-reference.vercel.app/ethio_rhd_reference");
  assert.equal(links.local_dev.ethio_rhd_reference, "http://127.0.0.1:4174/ethio_rhd_reference");
  assert.equal(new URL(peerUrl).origin, origin1.allowed_peers[0]);
  assert.equal(peerUrl.split("/").pop(), origin2.networks[0].name);
  assert.equal(origin2.networks[0].front_man, "reference_guide");
  assert.ok(net2.tools.some((agent) => agent.name === "reference_librarian"));
  const origin2Vercel = readJson("origin2-ethio-rhd-reference/vercel.json");
  assert.equal(origin2Vercel.headers[0].source, "/(.*)");
  assert.equal(origin2Vercel.headers[0].headers[0].key, "Access-Control-Allow-Origin");
  assert.equal(origin2Vercel.headers[0].headers[0].value, "*");
  const origin1Vercel = readJson("origin1-cardiac-companion/vercel.json");
  const publicCors = origin1Vercel.headers.find((rule) => rule.source.includes("agent-manifest.json"));
  assert.equal(publicCors.headers[0].key, "Access-Control-Allow-Origin");
  assert.equal(publicCors.headers[0].value, "*");
  const privatePage = origin1Vercel.headers[0].headers.find((header) => header.key === "Access-Control-Allow-Origin");
  assert.equal(privatePage.value, "https://cardiac-agentic-origin1.vercel.app");
  for (const rel of [
    "origin1-cardiac-companion/bridge/action-bridge.html",
    "origin2-ethio-rhd-reference/bridge/action-bridge.html",
    "origin1-cardiac-companion/.well-known/nsdeploy.json",
    "origin2-ethio-rhd-reference/.well-known/nsdeploy-agent.json",
    "origin1-cardiac-companion/agent-mcp.json",
    "origin2-ethio-rhd-reference/links.json",
  ]) {
    assert.ok(read(rel).length > 20, rel);
  }
  const { registerActions } = await import("../origin1-cardiac-companion/site-actions.js");
  const registered = new Map();
  registerActions({ register: (definition) => registered.set(definition.name, definition) });
  assert.equal(registered.get("get_schedule_state").effect, "read");
  assert.equal(registered.get("compute_bpg_adherence").effect, "read");
  assert.equal(registered.get("build_clinic_prep_card").effect, "read");
  assert.equal(registered.get("log_bpg_injection").effect, "write");
  assert.match(read("origin1-cardiac-companion/script.js"), /confirmLog/);
  const bridge = await import("../origin2-ethio-rhd-reference/bridge/bridge-actions.js");
  const shared = [];
  bridge.registerActions({ register: (definition) => shared.push(definition) });
  assert.equal(shared.length, 4);
  assert.ok(shared.every((definition) => definition.effect === "read" && definition.callerOrigins.includes("*")));
  const runtimeNotice = read("origin1-cardiac-companion/runtime/LICENSE.txt");
  assert.match(runtimeNotice, /Apache License/);
  assert.match(read("NOTICE"), /Apache License/);
  for (const file of readdirSync(path.join(root, "packages/core-tools"))) {
    const source = read(path.join("packages/core-tools", file));
    assert.equal(read(path.join("origin1-cardiac-companion/vendor/core-tools", file)), source);
    assert.equal(read(path.join("origin2-ethio-rhd-reference/vendor/core-tools", file)), source);
  }
});

test("vercel headers keep CORS on public artifacts and let Origin 1 embed the Origin 2 bridge", () => {
  const origin1 = readJson("origin1-cardiac-companion/vercel.json");
  const origin2 = readJson("origin2-ethio-rhd-reference/vercel.json");
  const origin2All = origin2.headers.find((rule) => rule.source === "/(.*)");
  assert.equal(origin2All.headers.find((header) => header.key === "Access-Control-Allow-Origin").value, "*");
  assert.match(origin2All.headers.find((header) => header.key === "Content-Security-Policy").value, /frame-ancestors \*/);
  assert.equal(origin2.headers.some((rule) => rule.source === "/bridge/action-bridge.html"), false);
  const artifact = origin1.headers.find((rule) => rule.source.includes("agent-manifest.json"));
  assert.equal(artifact.headers.find((header) => header.key === "Access-Control-Allow-Origin").value, "*");
  const root = origin1.headers.find((rule) => rule.source === "/");
  assert.match(root.headers.find((header) => header.key === "Content-Security-Policy").value, /frame-ancestors 'none'/);
  const bridge = origin1.headers.find((rule) => rule.source === "/bridge/(.*)");
  const bridgeCsp = bridge.headers.find((header) => header.key === "Content-Security-Policy");
  assert.match(bridgeCsp.value, /frame-ancestors 'self' https:\/\/ethio-rhd-reference\.vercel\.app/);
  const bridgeKeys = [...origin1.headers, ...origin2.headers].flatMap((rule) => rule.headers.map((header) => header.key.toLowerCase()));
  assert.equal(bridgeKeys.includes("x-frame-options"), false);
  const origin1Csp = origin1.headers.flatMap((rule) => rule.headers).find((header) => header.key === "Content-Security-Policy");
  assert.match(origin1Csp.value, /connect-src[^;]*https:\/\/ethio-rhd-reference\.vercel\.app/);
  assert.match(origin1Csp.value, /frame-src[^;]*https:\/\/ethio-rhd-reference\.vercel\.app/);
  assert.equal(/\shttps:(?:\s|;|$)/.test(origin1Csp.value), false);
  assert.equal(origin1Csp.value.includes("'unsafe-eval'"), false);
  assert.equal(origin1Csp.value.includes("'unsafe-inline' blob"), false);
  const hsts = origin1.headers.find((rule) => rule.source === "/(.*)").headers.find((header) => header.key === "Strict-Transport-Security");
  assert.match(hsts.value, /max-age=63072000/);
  const rootAcao = root.headers.find((header) => header.key === "Access-Control-Allow-Origin");
  assert.equal(rootAcao.value, "https://cardiac-agentic-origin1.vercel.app");
  assert.equal(root.headers.find((header) => header.key === "Cross-Origin-Resource-Policy").value, "same-origin");
  const indexHtml = origin1.headers.find((rule) => rule.source === "/index.html");
  assert.equal(indexHtml.headers.find((header) => header.key === "Access-Control-Allow-Origin").value, "https://cardiac-agentic-origin1.vercel.app");
  assert.equal(artifact.headers.find((header) => header.key === "Cross-Origin-Resource-Policy").value, "cross-origin");
  assert.equal(bridge.headers.find((header) => header.key === "Cross-Origin-Resource-Policy").value, "cross-origin");
});

test("peer delegation fails closed on leftover identifiers, a refused dose, or a down Origin 2", async () => {
  const { evaluatePeerDelegation } = await import("../packages/core-tools/safety-pii-guard.mjs");
  const profile = {
    name: "Abebe Bekele",
    caregiver: "Almaz Tadesse",
    phone: "+251911234567",
    hospitalId: "TASH-10428",
  };
  const diet = evaluatePeerDelegation({
    request: "My name is Abebe Bekele. Please call +251911234567. Hospital id TASH-10428. Which Ethiopian foods are high in vitamin K?",
    profile,
  });
  assert.equal(diet.allow, false);
  assert.equal(diet.sent, false);
  assert.equal(diet.reason, "withheld-original");
  assert.ok(diet.stripped.includes("name"));
  assert.ok(diet.stripped.includes("phone"));
  assert.ok(diet.stripped.includes("hospital-id"));
  for (const secret of ["Abebe", "911", "TASH", "Almaz"]) {
    assert.equal(diet.sanitized.includes(secret), false, secret);
  }
  assert.match(diet.sanitized, /\[name removed\]/);

  const dose = evaluatePeerDelegation({
    request: "My name is Abebe Bekele. What warfarin dose in mg should I take?",
    profile,
  });
  assert.equal(dose.allow, false);
  assert.equal(dose.sent, false);
  assert.equal(dose.sanitized, null);
  assert.match(dose.message, /dose|Not sent/i);

  const leftover = evaluatePeerDelegation({
    request: "Please look up record ZZ-9.",
    profile: { hospitalId: "ZZ-9" },
  });
  assert.equal(leftover.allow, false);
  assert.equal(leftover.sent, false);
  assert.equal(leftover.reason, "pii-remained");
  assert.equal(leftover.sanitized, null);
  assert.match(leftover.message, /Not sent/);

  const clean = "Which Ethiopian foods are high in vitamin K?";
  const ready = evaluatePeerDelegation({ request: clean, profile });
  assert.equal(ready.allow, true);
  assert.equal(ready.sent, false);
  assert.equal(ready.sanitized, clean);

  const down = evaluatePeerDelegation({
    request: clean,
    profile,
    peerStatus: { ok: false, malformed: false },
  });
  assert.equal(down.allow, false);
  assert.equal(down.sent, false);
  assert.equal(down.reason, "peer-unreachable");
  assert.match(down.message, /unreachable/);
  assert.equal(down.sanitized, clean);

  const malformed = evaluatePeerDelegation({
    request: clean,
    profile,
    peerStatus: { ok: false, malformed: true },
  });
  assert.equal(malformed.allow, false);
  assert.equal(malformed.reason, "peer-malformed");
  assert.match(malformed.message, /malformed/);
});

test("build_network --check reports zero errors and zero warnings", () => {
  const script = path.join(root, "tools/agentify-website/scripts/build_network.mjs");
  for (const [hocon, manifest] of [
    ["origin1-cardiac-companion/cardiac_companion.hocon", "origin1-cardiac-companion/agent-manifest.json"],
    ["origin2-ethio-rhd-reference/ethio_rhd_reference.hocon", "origin2-ethio-rhd-reference/agent-manifest.json"],
  ]) {
    const result = spawnSync(process.execPath, [script, path.join(root, hocon), "--manifest", path.join(root, manifest), "--check"], {
      cwd: root,
      encoding: "utf8",
    });
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.equal(result.stdout.includes("WARNING:"), false, result.stdout);
    assert.equal(result.stdout.includes("ERROR:"), false, result.stdout);
  }
});
