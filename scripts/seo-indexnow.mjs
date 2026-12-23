// Sends pages whose live sitemap date is today to IndexNow (Bing, Copilot).
//   node scripts/seo-indexnow.mjs             send
//   node scripts/seo-indexnow.mjs --dry-run   only list them
import { readFileSync, readdirSync } from "node:fs";
import { SITE } from "./seo-agent-config.mjs";

const key = readdirSync("public")
  .map((file) => file.match(/^([0-9a-f]{32,128})\.txt$/)?.[1])
  .find((name) => name && readFileSync(`public/${name}.txt`, "utf8").trim() === name);
if (!key) {
  console.log("[indexnow] skipped: no key file in public/");
  process.exit(0);
}

const get = async (url) => {
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${url} answered HTTP ${response.status}`);
  return response.text();
};
const day = (ms) => new Date(ms + 5.5 * 3600e3).toISOString().slice(0, 10); // India time
const today = day(Date.now());

const children = [...(await get(`${SITE}/sitemap/index.xml`)).matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
const sitemaps = await Promise.all([`${SITE}/sitemap.xml`, ...children].map(get));
const urls = new Set();
for (const xml of sitemaps)
  for (const [, block] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const url = block.match(/<loc>(.*?)<\/loc>/)?.[1];
    const lastmod = block.match(/<lastmod>(.*?)<\/lastmod>/)?.[1];
    if (url && lastmod && (lastmod.length === 10 ? lastmod : day(Date.parse(lastmod))) === today) urls.add(url);
  }

if (!urls.size) console.log("[indexnow] no page changed today");
else if (process.argv.includes("--dry-run")) console.log(`[indexnow] would send:\n${[...urls].join("\n")}`);
else {
  const response = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(SITE).host, key, keyLocation: `${SITE}/${key}.txt`, urlList: [...urls] }),
    signal: AbortSignal.timeout(30_000),
  });
  console.log(`[indexnow] sent ${urls.size} page(s): HTTP ${response.status}`);
  if (!response.ok) process.exit(1);
}
