import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const scriptPath = path.join(root, "tools/agentify-website/scripts/check_partner.mjs");

test("check_partner imports resolve to a vendored runtime", async () => {
  const source = readFileSync(scriptPath, "utf8");
  const specs = [...source.matchAll(/^import\s+\{([^}]+)\}\s+from\s+"([^"]+runtime\/[^"]+)";/gm)];
  assert.ok(specs.length >= 5);
  for (const [, names, spec] of specs) {
    assert.doesNotMatch(spec, /^\.\.\/runtime\//);
    assert.match(spec, /origin1-cardiac-companion\/runtime\//);
    const href = new URL(spec, pathToFileURL(scriptPath)).href;
    assert.match(href, /\/origin1-cardiac-companion\/runtime\//);
    const loaded = await import(href);
    for (const name of names.split(",").map((part) => part.trim()).filter(Boolean)) {
      assert.equal(typeof loaded[name], "function", `${spec} exports ${name}`);
    }
  }
  const partner = await import(pathToFileURL(scriptPath).href);
  assert.equal(typeof partner.PartnerCheck, "function");
});
