import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { preparePeerCall } from "../packages/core-tools/safety-pii-guard.mjs";
import { buildPrivacyReceipt, gatePeerFetch, receiptText, safePeerPayload } from "../packages/core-tools/peer-gate.mjs";
import { filterSlyData, allowedDownstreamSly } from "../origin1-cardiac-companion/runtime/kernel.js";
import { RemoteRegistry } from "../origin1-cardiac-companion/runtime/remote.js";
import { consumeRemoteBudget } from "../origin1-cardiac-companion/runtime/runner.js";
import { manifestAllowsPeer } from "../origin1-cardiac-companion/runtime/engine.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (rel) => JSON.parse(readFileSync(path.join(root, rel), "utf8"));
const PEER = "https://ethio-rhd-reference.vercel.app";
const MANIFEST_URL = `${PEER}/agent-manifest.json`;
const KEY = "sk-testboundarykey9f3a";

function manifestResponse(body, ok = true) {
  return { ok, json: async () => body };
}

function allowManifest() {
  return manifestResponse({ networks: [{ name: "ethio_rhd_reference", front_man: "reference_guide" }] });
}

test("consent before contact: no fetch to Origin 2 before Allow", async () => {
  let calls = 0;
  const fetchImpl = async (url) => {
    calls += 1;
    assert.equal(url, MANIFEST_URL);
    return allowManifest();
  };
  const shared = { url: MANIFEST_URL, allowedPeers: [PEER], fetchImpl, maxDepth: 1, chain: [] };
  const waiting = await gatePeerFetch({ ...shared, consent: "not-asked" });
  const declined = await gatePeerFetch({ ...shared, consent: "decline" });
  assert.equal(calls, 0);
  assert.equal(waiting.fetched, false);
  assert.equal(waiting.reason, "not-asked");
  assert.equal(declined.fetched, false);
  assert.equal(declined.reason, "declined");
  const allowed = await gatePeerFetch({ ...shared, consent: "allow" });
  assert.equal(calls, 1);
  assert.equal(allowed.fetched, true);
  assert.equal(allowed.reason, "ready");
  assert.equal(allowed.sent, false);
});

test("BYOK key isolation: the key never appears in peer payloads, receipts, or logs", async () => {
  const prepared = preparePeerCall({
    request: `Which foods are high in vitamin K? key ${KEY}`,
    profile: { name: "Abebe Bekele" },
  });
  const payload = safePeerPayload(prepared.payload, KEY);
  const logs = [];
  let calls = 0;
  const gated = await gatePeerFetch({
    consent: "allow",
    url: MANIFEST_URL,
    allowedPeers: [PEER],
    fetchImpl: async (url, init) => {
      calls += 1;
      const packed = JSON.stringify({ url: String(url), init: init || {} });
      assert.equal(packed.includes(KEY), false);
      assert.equal(JSON.stringify(init?.headers || {}).includes(KEY), false);
      return allowManifest();
    },
    outbound: `vitamin K ${KEY}`,
    apiKey: KEY,
    slyData: { backend_token: KEY, name: "Abebe Bekele" },
    allowedSlyKeys: [],
    logs,
  });
  const receipt = buildPrivacyReceipt({
    original: `My name is Abebe. ${KEY}`,
    outbound: payload.fullRequest,
    consent: "allow",
    peerOrigin: PEER,
    apiKey: KEY,
    at: "2026-12-12T00:00:00.000Z",
  });
  const packed = JSON.stringify({ payload, receipt, logs, text: receiptText(receipt), gated });
  assert.equal(packed.includes(KEY), false);
  assert.equal(receipt.key, "No key sent");
  assert.equal(calls, 1);
  assert.equal(JSON.stringify(gated.slyData), "{}");
});

test("sly_data exclusion from downstream peer data", () => {
  const secret = { backend_token: "sekret-token", name: "Abebe Bekele" };
  const net = readJson("origin1-cardiac-companion/cardiac_companion.network.json");
  const guard = net.tools.find((agent) => agent.name === "privacy_safety_guard");
  const front = net.tools.find((agent) => agent.name === "care_front_agent");
  assert.deepEqual(guard.allow.to_downstream.sly_data, []);
  assert.deepEqual(filterSlyData(secret, allowedDownstreamSly(guard) || []), {});
  assert.deepEqual(filterSlyData(secret, allowedDownstreamSly(front) || []), {});
  assert.equal(JSON.stringify(filterSlyData(secret, [])).includes("sekret-token"), false);
  assert.equal(JSON.stringify(filterSlyData(secret, [])).includes("Abebe"), false);
  const nested = {
    profile: { name: "Abebe Bekele", phones: ["+251900000000"] },
    notes: ["sekret-token", { hospitalId: "TASH-10428" }],
  };
  assert.deepEqual(filterSlyData(nested, []), {});
  assert.equal(JSON.stringify(filterSlyData(nested, [])).includes("Abebe"), false);
  assert.equal(JSON.stringify(filterSlyData(nested, [])).includes("sekret-token"), false);
  assert.equal(JSON.stringify(filterSlyData([nested], [])).includes("TASH"), false);
});

test("denied origin fail closed: peer not in allowed_peers", async () => {
  const manifest = readJson("origin1-cardiac-companion/agent-manifest.json");
  assert.equal(manifestAllowsPeer("https://evil.example/other_network", manifest), false);
  assert.equal(manifestAllowsPeer(`${PEER}/ethio_rhd_reference`, manifest), true);
  let calls = 0;
  const gated = await gatePeerFetch({
    consent: "allow",
    url: "https://evil.example/agent-manifest.json",
    allowedPeers: manifest.allowed_peers,
    fetchImpl: async () => {
      calls += 1;
      return allowManifest();
    },
  });
  assert.equal(calls, 0);
  assert.equal(gated.fetched, false);
  assert.equal(gated.reason, "denied-origin");
});

test("malformed peer response fail closed", async () => {
  let calls = 0;
  const gated = await gatePeerFetch({
    consent: "allow",
    url: MANIFEST_URL,
    allowedPeers: [PEER],
    fetchImpl: async () => {
      calls += 1;
      return manifestResponse({ networks: [{ unexpected: true }] });
    },
  });
  assert.equal(calls, 1);
  assert.equal(gated.reason, "peer-malformed");
  assert.equal(gated.sent, false);
  const broken = await gatePeerFetch({
    consent: "allow",
    url: MANIFEST_URL,
    allowedPeers: [PEER],
    fetchImpl: async () => {
      calls += 1;
      return { ok: true, json: async () => { throw new Error("not json"); } };
    },
  });
  assert.equal(broken.reason, "peer-malformed");
  assert.equal(broken.sent, false);
  for (const status of [404, 500]) {
    const httpFail = await gatePeerFetch({
      consent: "allow",
      url: MANIFEST_URL,
      allowedPeers: [PEER],
      fetchImpl: async () => ({ ok: false, status, json: async () => ({ networks: [{ name: "x", front_man: "y" }] }) }),
    });
    assert.equal(httpFail.reason, "peer-unreachable");
    assert.equal(httpFail.sent, false);
    assert.equal(httpFail.status, status);
  }
  const missing = await gatePeerFetch({
    consent: "allow",
    url: MANIFEST_URL,
    allowedPeers: [PEER],
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({}) }),
  });
  assert.equal(missing.reason, "peer-malformed");
  assert.equal(missing.sent, false);
  const invalid = await gatePeerFetch({
    consent: "allow",
    url: MANIFEST_URL,
    allowedPeers: [PEER],
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ networks: "invalid" }) }),
  });
  assert.equal(invalid.reason, "peer-malformed");
  assert.equal(invalid.sent, false);
});

test("cycle or repeated hop guard", () => {
  const registry = new RemoteRegistry({ maxDepth: 5 });
  const origin = PEER;
  assert.throws(
    () => registry.checkCycle([`${origin}::ethio_rhd_reference`], origin, "ethio_rhd_reference"),
    (error) => error.code === "COMPOSITION_CYCLE",
  );
  const composition = {
    deadline: Date.now() + 5000,
    remoteCalls: 0,
    maxRemoteCalls: 4,
    maxCallsPerPeer: 1,
    peerCalls: new Map(),
  };
  assert.equal(consumeRemoteBudget(composition, `${origin}::ethio_rhd_reference`), null);
  assert.match(consumeRemoteBudget(composition, `${origin}::ethio_rhd_reference`), /already consulted/);
});

test("hop or budget limit", async () => {
  const registry = new RemoteRegistry({ maxDepth: 1 });
  assert.throws(
    () => registry.checkCycle([`${PEER}::ethio_rhd_reference`], "https://other.example", "next_network"),
    (error) => error.code === "COMPOSITION_DEPTH",
  );
  const composition = {
    deadline: Date.now() + 5000,
    remoteCalls: 1,
    maxRemoteCalls: 1,
    maxCallsPerPeer: 4,
    peerCalls: new Map(),
  };
  assert.match(consumeRemoteBudget(composition, "another-peer"), /per-query limit/);
  let calls = 0;
  const gated = await gatePeerFetch({
    consent: "allow",
    url: MANIFEST_URL,
    allowedPeers: [PEER],
    chain: [PEER],
    maxDepth: 1,
    fetchImpl: async () => {
      calls += 1;
      return allowManifest();
    },
  });
  assert.equal(calls, 0);
  assert.equal(gated.reason, "cycle");
  const overBudget = await gatePeerFetch({
    consent: "allow",
    url: MANIFEST_URL,
    allowedPeers: [PEER],
    chain: ["https://other.example"],
    maxDepth: 1,
    fetchImpl: async () => {
      calls += 1;
      return allowManifest();
    },
  });
  assert.equal(calls, 0);
  assert.equal(overBudget.reason, "hop-budget");
});

test("two local ports keep the key out of the peer request", async () => {
  const seen = [];
  const peer = createServer((req, res) => {
    seen.push({ url: req.url, authorization: req.headers.authorization || "" });
    res.writeHead(200, {
      "content-type": "application/json",
      "access-control-allow-origin": "http://127.0.0.1",
    });
    res.end(JSON.stringify({ networks: [{ name: "ethio_rhd_reference", front_man: "reference_guide" }] }));
  });
  await new Promise((resolve) => peer.listen(0, "127.0.0.1", resolve));
  const peerPort = peer.address().port;
  const caller = createServer((req, res) => {
    res.writeHead(200, { "content-type": "text/plain", "access-control-allow-origin": "*" });
    res.end("caller");
  });
  await new Promise((resolve) => caller.listen(0, "127.0.0.1", resolve));
  try {
    const peerOrigin = `http://127.0.0.1:${peerPort}`;
    const callerOrigin = `http://127.0.0.1:${caller.address().port}`;
    const url = `${peerOrigin}/agent-manifest.json`;
    const callerRead = await fetch(`${callerOrigin}/`);
    assert.equal(callerRead.status, 200);
    const gated = await gatePeerFetch({
      consent: "allow",
      url,
      allowedPeers: [peerOrigin],
      apiKey: KEY,
      outbound: `vitamin K foods ${KEY}`,
      fetchImpl: (target, init) => {
        const packed = JSON.stringify({ target, init: init || {} });
        assert.equal(packed.includes(KEY), false);
        return fetch(target, init);
      },
    });
    assert.equal(gated.fetched, true);
    assert.equal(gated.reason, "ready");
    assert.equal(gated.outbound.includes(KEY), false);
    assert.equal(seen.length, 1);
    assert.equal(seen[0].url.includes(KEY), false);
    assert.equal(seen[0].authorization.includes(KEY), false);
    assert.equal(seen[0].authorization, "");
  } finally {
    peer.close();
    caller.close();
  }
});
