import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { withBootDeadline } from "../packages/core-tools/boot-deadline.mjs";
import { planLivePeerContact } from "../packages/core-tools/peer-gate.mjs";
import { STRINGS } from "../origin1-cardiac-companion/i18n.mjs";
import { STRINGS as ORIGIN2 } from "../origin2-ethio-rhd-reference/i18n.mjs";
import { corsListed } from "../origin1-cardiac-companion/site.js";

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
  const html = readFileSync(path.join(root, "origin1-cardiac-companion/index.html"), "utf8");
  assert.match(html, /name, caregiver, phone, and hospital ID/);
  assert.match(html, /Zero-key demos ready/);
  assert.match(html, /id="assistant-status"[^>]*>The schedule and clinic card work on this page/);
  assert.equal(html.includes("Zero-key demos are ready"), false);
  assert.match(html, /id="assistant-diagnostic"[^>]*hidden/);
  assert.match(html, /id="mount-badge"[^>]*data-state="checking"/);
  assert.match(html, /id="adherence-flags"[^>]*hidden/);
  assert.match(html, /id="log-note"[^>]*hidden/);
  assert.equal(STRINGS.en.connecting.includes("Zero-key"), false);
  assert.equal(STRINGS.en.assistantNeedsKey.includes("Zero-key"), false);
  assert.equal(STRINGS.am.placeBadge, "ይህ አሳሽ");
  assert.notEqual(STRINGS.om.placeBadge, STRINGS.en.placeBadge);
  assert.match(html, /Your next injection, 12-month record, and clinic card stay in this browser/);
  assert.notEqual(STRINGS.am.badgeReady, STRINGS.en.badgeReady);
  assert.notEqual(STRINGS.om.badgeReady, STRINGS.en.badgeReady);
  const origin2 = readFileSync(path.join(root, "origin2-ethio-rhd-reference/index.html"), "utf8");
  assert.match(origin2, /aria-labelledby="cal-heading"/);
  assert.match(origin2, /<th scope="col"/);
  const lede = origin2.match(/<p class="lede"[^>]*>([\s\S]*?)<\/p>/);
  assert.ok(lede);
  assert.match(lede[1], /Not a medical device/);
  assert.equal(lede[1].includes("reference_guide"), false);
  assert.match(origin2, /<summary[^>]*>Spec files<\/summary>/);
  assert.match(origin2, /id="assistant-diagnostic"[^>]*hidden/);
  assert.match(origin2, /data-state="checking"/);
  const origin2Watch = readFileSync(path.join(root, "origin2-ethio-rhd-reference/boot-watchdog.js"), "utf8");
  assert.match(origin2Watch, /unhandledrejection/);
  const origin1Css = readFileSync(path.join(root, "origin1-cardiac-companion/styles.css"), "utf8");
  const origin2Css = readFileSync(path.join(root, "origin2-ethio-rhd-reference/styles.css"), "utf8");
  assert.equal(origin1Css.includes("opacity: 0.55"), false);
  assert.equal(origin2Css.includes("opacity: 0.55"), false);
  assert.match(origin1Css, /button:disabled/);
  assert.match(readFileSync(path.join(root, "origin1-cardiac-companion/script.js"), "utf8"), /flags\.hidden/);
  assert.equal(html.includes('aria-disabled="true"'), false);
  assert.match(html, /id="receipt-allow"[^>]*disabled/);
  assert.match(html, /id="patient-workspace"/);
  assert.match(html, /id="judge-inspector"/);
  assert.match(html, /Skip to main content/);
  assert.match(html, /rel="noopener noreferrer"/);
  assert.match(html, /packages\/oaw-pii-boundary/);
  assert.match(html, /packages\/oaw-ethiopian-calendar/);
  assert.match(html, /packages\/oaw-privacy-receipt/);
  assert.match(html, /Local clinic record/);
  assert.match(html, /\+251 900 000 000 \(demo\)/);
  assert.match(html, /class="demo-primary"/);
  assert.match(html, /Showing latest 6 of 13 injections/);
  assert.match(html, /id="log-overdue"/);
  assert.match(html, /id="section6-run"/);
  assert.match(html, /malformed manifest/);
  assert.equal(html.includes("npm publication is pending"), false);
  assert.equal(html.includes("+251911234567"), false);
  assert.equal(html.includes("Assistant loading"), false);
});

test("Origin 2 chrome and the confirm dialog share language keys", () => {
  const keys = Object.keys(ORIGIN2.en).sort();
  assert.deepEqual(Object.keys(ORIGIN2.am).sort(), keys);
  assert.deepEqual(Object.keys(ORIGIN2.om).sort(), keys);
  assert.notEqual(ORIGIN2.am.lede, ORIGIN2.en.lede);
  assert.notEqual(ORIGIN2.om.lede, ORIGIN2.en.lede);
  assert.match(ORIGIN2.en.calIntro, /computes the patient's next penicillin date locally/);
  assert.notEqual(STRINGS.am.confirmLogTitle, STRINGS.en.confirmLogTitle);
  assert.notEqual(STRINGS.om.dateFuture, STRINGS.en.dateFuture);
  assert.match(STRINGS.en.dateFuture, /future/);
  assert.match(STRINGS.en.dateTooClose, /21 days/);
  assert.notEqual(STRINGS.am.greeting, STRINGS.en.greeting);
  const origin2 = readFileSync(path.join(root, "origin2-ethio-rhd-reference/index.html"), "utf8");
  assert.match(origin2, /data-lang="am"/);
  assert.match(origin2, /data-i18n="lede"/);
  assert.match(origin2, /data-i18n-aria="langGroup"/);
  assert.match(origin2, /data-i18n="dirToEth"/);
  const status = origin2.match(/<p id="assistant-status"[^>]*>/);
  assert.ok(status);
  assert.equal(status[0].includes("data-i18n"), false);
  const badge = origin2.match(/<span id="mount-badge"[^>]*>/);
  assert.ok(badge);
  assert.equal(badge[0].includes("data-i18n"), false);
  const origin1Css = readFileSync(path.join(root, "origin1-cardiac-companion/styles.css"), "utf8");
  const origin2Css = readFileSync(path.join(root, "origin2-ethio-rhd-reference/styles.css"), "utf8");
  for (const css of [origin1Css, origin2Css]) {
    assert.match(css, /#agent-app \.ns-inputbar button:disabled/);
    assert.match(css, /#agent-app \.ns-w-btn:disabled/);
    assert.match(css, /#agent-app \.ns-w-choice:disabled/);
  }
  assert.equal(origin2Css.includes("Swipe sideways to see every column."), false);
  assert.match(origin2Css, /\.swipe-hint/);
  const script = readFileSync(path.join(root, "origin1-cardiac-companion/script.js"), "utf8");
  assert.match(script, /function noteText/);
  assert.match(script, /reasonKey: problem\.key/);
  const site = readFileSync(path.join(root, "origin1-cardiac-companion/site.js"), "utf8");
  assert.match(site, /i18nT\(lang, "confirmLogTitle"\)/);
  assert.match(site, /i18nT\(lang, "greeting"\)/);
  assert.match(script, /logCaption/);
  const bridge1 = readFileSync(path.join(root, "origin1-cardiac-companion/bridge/action-bridge.html"), "utf8");
  const bridge2 = readFileSync(path.join(root, "origin2-ethio-rhd-reference/bridge/action-bridge.html"), "utf8");
  assert.match(bridge1, /shares no actions/);
  assert.match(bridge1, /https:\/\/cardiac-agentic-origin1\.vercel\.app\//);
  assert.equal(bridge1.includes("shares public reads"), false);
  assert.equal(bridge1.includes("__BRIDGE_"), false);
  assert.match(bridge2, /shares public reads/);
  assert.match(bridge2, /https:\/\/ethio-rhd-reference\.vercel\.app\//);
  assert.match(origin1Css, /:lang\(am\) \.mesh/);
  assert.match(origin2Css, /:lang\(am\) \.mesh/);
});

test("cross-origin CORS success does not require the hidden ACAO header", () => {
  const hidden = { ok: true, type: "cors", headers: { get: () => null } };
  const star = { ok: true, type: "basic", headers: { get: () => "*" } };
  const missingLocal = { ok: true, type: "basic", headers: { get: () => null } };
  const wrong = { ok: true, type: "cors", headers: { get: () => "https://evil.example" } };
  assert.equal(corsListed(hidden), true);
  assert.equal(corsListed(star), true);
  assert.equal(corsListed(missingLocal), false);
  assert.equal(corsListed(wrong), false);
  assert.notEqual(STRINGS.am.status_overdue, STRINGS.en.status_overdue);
  assert.equal(STRINGS.en.s6Pass, "Pass");
});

test("both origins send nosniff and do not block the Origin 2 bridge", () => {
  for (const rel of ["origin1-cardiac-companion/vercel.json", "origin2-ethio-rhd-reference/vercel.json"]) {
    const vercel = readJson(rel);
    const all = vercel.headers.find((rule) => rule.source === "/(.*)");
    const nosniff = all.headers.find((header) => header.key === "X-Content-Type-Options");
    const referrer = all.headers.find((header) => header.key === "Referrer-Policy");
    assert.equal(nosniff.value, "nosniff");
    assert.equal(referrer.value, "strict-origin-when-cross-origin");
    const frameOptions = vercel.headers.flatMap((rule) => rule.headers).some((header) => header.key.toLowerCase() === "x-frame-options");
    assert.equal(frameOptions, false);
  }
  const origin2 = readJson("origin2-ethio-rhd-reference/vercel.json");
  const all = origin2.headers.find((rule) => rule.source === "/(.*)");
  assert.equal(all.headers[0].key, "Access-Control-Allow-Origin");
  assert.equal(all.headers[0].value, "*");
  assert.match(all.headers.find((header) => header.key === "Content-Security-Policy").value, /frame-ancestors \*/);
  const origin1 = readJson("origin1-cardiac-companion/vercel.json");
  const pageCsp = origin1.headers.find((rule) => rule.source === "/").headers.find((header) => header.key === "Content-Security-Policy").value;
  assert.match(pageCsp, /connect-src 'self' https:\/\/ethio-rhd-reference\.vercel\.app https:\/\/api\.otari\.ai/);
  assert.match(pageCsp, /frame-src 'self' https:\/\/ethio-rhd-reference\.vercel\.app;/);
  assert.equal(/\shttps:(?:\s|;|$)/.test(pageCsp), false);
  assert.equal(pageCsp.includes("'unsafe-eval'"), false);
  assert.equal(pageCsp.includes("script-src 'self' blob:"), true);
  assert.match(pageCsp, /frame-ancestors 'none'/);
  assert.equal(pageCsp.includes("require-trusted-types-for"), false);
  assert.equal(origin1.headers.filter((rule) => rule.source === "/bridge/(.*)").length, 1);
});
