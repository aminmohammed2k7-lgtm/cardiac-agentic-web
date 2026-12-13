import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const skipDir = new Set([".git", "node_modules", "runtime"]);
const textExt = new Set([".js", ".mjs", ".html", ".css", ".json", ".md", ".hocon", ".txt", ".svg"]);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (skipDir.has(name)) continue;
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const files = walk(root);
let dashes = 0;
for (const file of files) {
  if (!textExt.has(path.extname(file))) continue;
  const buf = readFileSync(file);
  if (buf.includes(Buffer.from("\u2014")) || buf.includes(Buffer.from("\u2013"))) {
    console.error(`dash: ${path.relative(root, file)}`);
    dashes += 1;
  }
}
if (dashes) process.exit(1);

const mode = process.argv[2] || "lint";
const js = files.filter((file) => file.endsWith(".js") || file.endsWith(".mjs"));
let failed = 0;
for (const file of js) {
  const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  if (result.status !== 0) {
    console.error(path.relative(root, file));
    if (result.stderr) console.error(result.stderr.trim());
    failed += 1;
  }
}
if (failed) process.exit(1);
if (mode === "typecheck") {
  console.log(`No TypeScript sources. node --check parsed ${js.length} first-party JavaScript files.`);
} else {
  console.log(`No em or en dashes outside runtime. node --check parsed ${js.length} first-party JavaScript files.`);
}
