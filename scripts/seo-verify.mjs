// One command for every check before a pull request: `npm run seo:verify`.
//
//   1. every part of `npm run check`, at the same time
//   2. production build without a database, with the same settings as ci-cd.yml
//   3. crawl of the built site, plus a redirect test for pages that were removed
//   4. private-numbers check and its own tests
//
// If this folder holds a real .env.production or .env.local (a developer's
// computer), Next.js would load live settings, so everything runs in a
// temporary copy without them. The copy is deleted at the end.

import { execFileSync, spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statfsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { SITE } from "./seo-agent-config.mjs";

const ROOT = process.cwd();
const PORT = process.env.SEO_VERIFY_PORT ?? "3217";
const ENV = {
  ...process.env,
  NEXT_TELEMETRY_DISABLED: "1",
  NEXT_PUBLIC_SITE_LIVE: "true",
  NEXT_PUBLIC_SITE_URL: SITE,
  NEXT_PUBLIC_MEDIA_BASE_URL: `${SITE}/media`,
  DATABASE_URL: "postgres://ci:ci@127.0.0.1:1/ci",
};
const git = (...args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 64e6 });

let dir = ROOT;
let server = null;
function cleanUp() {
  if (server) {
    server.kill();
    server = null;
  }
  if (dir !== ROOT) {
    rmSync(dir, { recursive: true, force: true });
    dir = ROOT;
  }
}
function fail(message) {
  console.error(`\n[seo-verify] FAIL: ${message}`);
  cleanUp();
  process.exit(1);
}
process.on("SIGINT", () => fail("stopped"));

/** Runs a command; its output is shown only when it fails. */
function run(label, command, args, cwd = dir) {
  const started = Date.now();
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd, env: ENV });
    let output = "";
    child.stdout.on("data", (chunk) => (output += chunk));
    child.stderr.on("data", (chunk) => (output += chunk));
    child.on("error", (error) => resolve({ label, ok: false, output: error.message }));
    child.on("close", (code) => {
      console.log(`[seo-verify] ${code === 0 ? "pass" : "FAIL"}  ${label} (${Math.round((Date.now() - started) / 1000)}s)`);
      resolve({ label, ok: code === 0, output });
    });
  });
}
function report(results) {
  const failed = results.filter((result) => !result.ok);
  for (const { label, output } of failed) console.error(`\n--- ${label} ---\n${output.trim().split("\n").slice(-60).join("\n")}`);
  if (failed.length) fail(failed.map((result) => result.label).join(", "));
}

function isolatedCopy() {
  const { bavail, bsize } = statfsSync(tmpdir());
  if (bavail * bsize < 3e9) fail("less than 3 GB of disk space is free; the build needs room");
  dir = mkdtempSync(join(tmpdir(), "seo-verify-"));
  // Tracked files, plus new ones where site code and docs live. Other untracked
  // files here are private documents and are never copied.
  const tracked = git("ls-files", "-z").split("\0");
  const fresh = git("ls-files", "-z", "--others", "--exclude-standard", "--", "src", "scripts", ".github", "docs/seo-log.md").split("\0");
  for (const file of [...tracked, ...fresh]) {
    if (!file || !existsSync(join(ROOT, file)) || /^public\/properties\.zip$/.test(file)) continue;
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    cpSync(join(ROOT, file), join(dir, file));
  }
  // On a Mac this clone shares disk blocks, so it takes almost no space.
  execFileSync("cp", [process.platform === "darwin" ? "-cR" : "-R", join(ROOT, "node_modules"), join(dir, "node_modules")]);
  console.log("[seo-verify] using a temporary copy without the live settings file");
}

async function startServer() {
  const app = join(dir, ".next/standalone");
  cpSync(join(dir, ".next/static"), join(app, ".next/static"), { recursive: true });
  if (existsSync(join(dir, "public"))) cpSync(join(dir, "public"), join(app, "public"), { recursive: true });
  server = spawn(process.execPath, ["server.js"], { cwd: app, env: { ...ENV, NODE_ENV: "production", PORT, HOSTNAME: "127.0.0.1" }, stdio: "ignore" });
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(`http://127.0.0.1:${PORT}/robots.txt`)).ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  fail("the built site did not start");
}

/** Every page that was in the sitemap at HEAD must still open or redirect permanently. */
async function removedPagesRedirect() {
  const file = "src/lib/data/sitemap-dates.json";
  const before = Object.keys(JSON.parse(git("show", `HEAD:${file}`)));
  const after = JSON.parse(readFileSync(join(dir, file), "utf8"));
  const bad = [];
  for (const path of before.filter((p) => !(p in after))) {
    const response = await fetch(`http://127.0.0.1:${PORT}${path}`, { redirect: "manual" });
    if (![301, 308].includes(response.status)) bad.push(`${path} -> ${response.status}`);
  }
  if (bad.length) fail(`removed pages without a permanent redirect: ${bad.join(", ")}`);
}

if (existsSync(".env.production") || existsSync(".env.local")) isolatedCopy();

const { scripts } = JSON.parse(readFileSync("package.json", "utf8"));
const parts = scripts.check.split("&&").map((part) => part.trim().match(/^npm run ([\w:-]+)$/)?.[1]);
const checks = parts.every(Boolean) ? parts : ["check"];
report(
  await Promise.all([
    ...checks.map((name) => run(name, "npm", ["run", "--silent", name])),
    run("private-numbers tests", process.execPath, ["scripts/test-private-numbers.mjs"]),
    run("private-numbers check", process.execPath, ["scripts/check-private-numbers.mjs", ...(dir === ROOT ? [] : ["--site-only"])], ROOT),
  ]),
);
report([await run("build", "npm", ["run", "--silent", "build"])]);
await startServer();
const crawl = await run("crawl of the built site", "npm", ["run", "--silent", "check:seo-crawl", "--", "--base", `http://127.0.0.1:${PORT}`]);
report([crawl]);
console.log(crawl.output.trim().split("\n").slice(-3).join("\n"));
await removedPagesRedirect();
cleanUp();
console.log("\n[seo-verify] PASS: checks, build, crawl, redirects and private numbers");
