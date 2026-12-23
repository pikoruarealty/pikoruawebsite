// Blocks changes the weekly SEO agent is not allowed to make (docs/SEO_AGENT.md).
//
//   node scripts/seo-guard.mjs        run from the repository root
//
// Compares the working tree with HEAD. Fails when:
//   - a file outside the allow-list in seo-agent-config.mjs was touched;
//   - a page that is still being measured (FROZEN_PAGES) changed;
//   - an enquiry form, WhatsApp button or disclosure was taken off a page;
//   - a sitemap page disappeared without a permanent redirect;
//   - a project RERA number was added, or too many changes were logged.
// Writes .seo-run/review-notes.md: new prices and percentages, and pages changed
// again within 28 days, for the reviewer to check.
//
// The workflow runs a copy of this file taken before Claude started.

import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ALLOWED, FORBIDDEN, FROZEN_PAGES, MAX_LOG_ENTRIES, PROTECTED_MARKERS, RUN_DIR } from "./seo-agent-config.mjs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 64e6, stdio: ["ignore", "pipe", "ignore"] });
const atHead = (file) => {
  try {
    return git("show", `HEAD:${file}`);
  } catch {
    return "";
  }
};
const now = (file) => (existsSync(file) ? readFileSync(file, "utf8") : "");
const names = (...args) => git(...args, "-z").split("\0").filter(Boolean);
const count = (text, needle) => text.split(needle).length - 1;

const problems = [];
const notes = [];
const today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);

const changed = [...new Set([...names("diff", "--name-only", "--no-renames", "HEAD"), ...names("ls-files", "--others", "--exclude-standard")])];

for (const file of changed) {
  if (!ALLOWED.some((p) => p.test(file)) || FORBIDDEN.some((p) => p.test(file))) problems.push(`not allowed to change: ${file}`);
  else if (existsSync(file) && lstatSync(file).isSymbolicLink()) problems.push(`links to other files are not allowed: ${file}`);
}

// Enquiry and disclosure pieces: may be added, never taken away.
for (const file of changed.filter((f) => /\.tsx?$/.test(f))) {
  const before = atHead(file);
  const after = now(file);
  for (const marker of PROTECTED_MARKERS)
    if (count(after, marker) < count(before, marker)) problems.push(`an enquiry or disclosure element was removed (${marker}): ${file}`);
}

// Pages changed, from the page fingerprints that `npm run sitemap:dates` stamps.
const DATES = "src/lib/data/sitemap-dates.json";
const before = JSON.parse(atHead(DATES) || "{}");
const after = JSON.parse(now(DATES) || "{}");
const changedPages = Object.keys(after).filter((path) => after[path].hash !== before[path]?.hash);
for (const { path, until } of FROZEN_PAGES)
  if (today < until && changedPages.includes(path)) problems.push(`${path} is still being measured; do not change it before ${until}`);
for (const path of changedPages) {
  const last = before[path]?.lastmod;
  if (last && (Date.parse(today) - Date.parse(last)) / 86_400_000 < 28) notes.push(`${path} was already changed on ${last}, less than 28 days ago. Is the reason in the pull request?`);
}

const redirects = now("src/lib/data/page-merges.ts");
for (const path of Object.keys(before))
  if (!(path in after) && !redirects.includes(`"${path}":`)) problems.push(`${path} left the sitemap without a permanent redirect in page-merges.ts`);

// New prices and percentages in page content need a person's eye; project RERA numbers are not allowed.
for (const file of changed.filter((f) => /^src\/.*\.tsx?$/.test(f))) {
  const old = atHead(file);
  const oldLines = new Set(old.split("\n").map((l) => l.trim()));
  for (const line of now(file).split("\n")) {
    if (oldLines.has(line.trim())) continue;
    if (/\b(?:PR|MAA|CAA|RAA)\/GJ\//i.test(line)) problems.push(`a project RERA number was added: ${file}`);
    for (const figure of line.match(/₹\s?[\d,.]+(?:\s*(?:Cr|crore|lakh|L)\b)?|\d+(?:\.\d+)?\s?%/gi) ?? [])
      if (!old.includes(figure)) notes.push(`New figure in ${file}: ${figure.trim()}. Check its source.`);
  }
}

const headings = (text) => (text.match(/^### \d{4}-\d\d-\d\d/gm) ?? []).length;
const added = headings(now("docs/seo-log.md")) - headings(atHead("docs/seo-log.md"));
const siteChanged = changed.some((file) => file.startsWith("src/"));
if (added > MAX_LOG_ENTRIES) problems.push(`${added} changes were logged; the limit is ${MAX_LOG_ENTRIES}`);
if (added < 0) problems.push("entries were deleted from docs/seo-log.md");
if (siteChanged && added === 0) problems.push("pages changed but nothing was added to docs/seo-log.md");

if (existsSync(RUN_DIR) || notes.length) {
  mkdirSync(RUN_DIR, { recursive: true });
  writeFileSync(join(RUN_DIR, "review-notes.md"), notes.length ? `${[...new Set(notes)].map((n) => `- ${n}`).join("\n")}\n` : "");
}
if (problems.length) {
  console.error("[seo-guard] FAIL");
  for (const problem of [...new Set(problems)]) console.error(`  ${problem}`);
  process.exit(1);
}
console.log(`[seo-guard] PASS: ${changed.length} file(s), ${changedPages.length} page(s) changed`);
