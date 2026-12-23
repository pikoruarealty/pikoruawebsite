// Compares our key pages with the pages that compete for the same searches, and
// measures our mobile speed with Lighthouse. Public pages only, no credentials.
//
//   node scripts/seo-page-checks.mjs
//   SKIP_LIGHTHOUSE=1 node scripts/seo-page-checks.mjs     rivals only
//
// Writes data/seo/competitors.json and data/seo/speed.json (git-ignored).
// A page that blocks us or times out is recorded as an error, never fatal.

import { execFile } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";
import { OUT_DIR, SITE, SPEED_PAGES, TOPICS } from "./seo-agent-config.mjs";

const run = promisify(execFile);
const LIGHTHOUSE = "lighthouse@13.9.1";

const strip = (html) =>
  html
    .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
const count = (html, pattern) => (html.match(pattern) ?? []).length;

async function outline(url) {
  try {
    const response = await fetch(url, {
      headers: { "user-agent": "Mozilla/5.0 (compatible; seo-page-check/1.0)", accept: "text/html" },
      signal: AbortSignal.timeout(25_000),
    });
    if (!response.ok) return { url, error: `HTTP ${response.status}` };
    const html = await response.text();
    const body = html.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, " ");
    const text = strip(body);
    const words = text.split(" ").length;
    if (words < 150) return { url, error: "page has almost no text without a browser" };
    const schema = new Set();
    for (const [, json] of html.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/gi))
      for (const [, type] of json.matchAll(/"@type"\s*:\s*"([^"]+)"/g)) schema.add(type);
    const form = body.search(/data-lead-form|<form\b/i);
    return {
      url,
      title: strip(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? ""),
      words,
      images: count(body, /<img\b/gi),
      tables: count(body, /<table\b/gi),
      questions: count(html, /"@type"\s*:\s*"Question"/g),
      showsPrices: /₹\s?\d|Rs\.?\s?\d|\d\s?(?:cr|crore|lakh)\b/i.test(text),
      officialSourceLinks: count(body, /href="https?:\/\/[^"]*(?:gov\.in|rbi\.org\.in|nic\.in|incometax)/gi),
      firstFormAt: form < 0 ? "none" : `${Math.round((100 * form) / body.length)}% down the page`,
      showsDate: /(?:updated|reviewed|published)[^.]{0,30}\b20\d\d\b/i.test(text),
      schema: [...schema],
      headings: [...body.matchAll(/<h([1-3])[^>]*>([\s\S]*?)<\/h\1>/gi)]
        .map(([, level, heading]) => `h${level}: ${strip(heading)}`)
        .filter((heading) => heading.length > 4)
        .slice(0, 50),
    };
  } catch (error) {
    return { url, error: error.name === "TimeoutError" ? "timed out" : "could not be reached" };
  }
}

async function speed(path) {
  const file = join(OUT_DIR, "lighthouse.tmp.json");
  try {
    await run(
      "npx",
      [
        "--yes",
        LIGHTHOUSE,
        `${SITE}${path}`,
        "--quiet",
        "--chrome-flags=--headless=new --no-sandbox",
        // Test loads must not reach our own statistics.
        "--blocked-url-patterns=*google-analytics.com*",
        "--blocked-url-patterns=*google.com/g/collect*",
        "--blocked-url-patterns=*clarity.ms*",
        "--only-categories=performance,accessibility,seo,best-practices",
        "--output=json",
        `--output-path=${file}`,
      ],
      { timeout: 120_000 },
    );
    const { categories, audits } = JSON.parse(readFileSync(file, "utf8"));
    return {
      path,
      scores: Object.fromEntries(Object.values(categories).map(({ id, score }) => [id, Math.round(score * 100)])),
      largestContentfulPaint: audits["largest-contentful-paint"].displayValue,
      layoutShift: audits["cumulative-layout-shift"].displayValue,
      blockingTime: audits["total-blocking-time"].displayValue,
      failedAudits: Object.values(audits)
        .filter((audit) => audit.score !== null && audit.score < 0.5)
        .map((audit) => audit.title),
    };
  } catch (error) {
    const text = String(error.stderr || error.message);
    const reason = /No Chrome installations/.test(text) ? "Chrome is not installed (or set CHROME_PATH)" : (text.match(/Runtime error encountered: (.*)/)?.[1] ?? "Lighthouse failed");
    return { path, error: reason.slice(0, 160) };
  } finally {
    rmSync(file, { force: true });
  }
}

mkdirSync(OUT_DIR, { recursive: true });
const topics = await Promise.all(
  TOPICS.map(async ({ topic, ours, rivals }) => ({
    topic,
    ours: await Promise.all(ours.map((path) => outline(`${SITE}${path}`))),
    rivals: await Promise.all(rivals.map(outline)),
  })),
);
writeFileSync(join(OUT_DIR, "competitors.json"), `${JSON.stringify(topics, null, 1)}\n`);

// One at a time: parallel runs slow each other down and distort the scores.
const speeds = [];
if (process.env.SKIP_LIGHTHOUSE !== "1") for (const path of SPEED_PAGES) speeds.push(await speed(path));
writeFileSync(join(OUT_DIR, "speed.json"), `${JSON.stringify(speeds, null, 1)}\n`);

const pages = topics.flatMap(({ ours, rivals }) => [...ours, ...rivals]);
console.log(`[seo-pages] compared ${pages.filter((page) => !page.error).length} of ${pages.length} pages`);
console.log(`[seo-pages] speed measured on ${speeds.filter((page) => !page.error).length} of ${speeds.length} pages`);
for (const item of [...pages, ...speeds].filter((entry) => entry.error)) console.log(`[seo-pages] skipped ${item.url ?? item.path}: ${item.error}`);
