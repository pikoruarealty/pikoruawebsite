/**
 * Sitemap <lastmod> dates for pages whose content lives in the code.
 *
 *   npx tsx scripts/sitemap-dates.ts           check: fails if any page changed
 *                                               without its date (npm run check)
 *   npx tsx scripts/sitemap-dates.ts --write   stamp changed pages with today
 *                                               (npm run sitemap:dates)
 *   npx tsx scripts/sitemap-dates.ts --dump    print { path: fingerprint }
 *
 * A page's fingerprint covers its own data (the geo / content-hub object and
 * its buyer-page links) or, for hand-built pages, the text of its source
 * files. A change to a shared template is not seen: after one that changes
 * the main content of many pages, stamp them with `--write --touch <prefix>`.
 *
 * Imports are dynamic with fallbacks so the same fingerprints can be taken
 * from older commits (used once to seed the dates from git history).
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const DATES_FILE = "src/lib/data/sitemap-dates.json";
type Dates = Record<string, { hash: string; lastmod: string }>;

const sha = (text: string) => createHash("sha1").update(text).digest("hex").slice(0, 16);

async function optional<T>(load: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await load();
  } catch {
    return fallback;
  }
}

function sourceText(path: string): string {
  if (!existsSync(path)) return `missing:${path}`;
  if (statSync(path).isDirectory()) {
    return readdirSync(path)
      .sort()
      .map((name) => sourceText(join(path, name)))
      .join("\n");
  }
  return `${path}\n${readFileSync(path, "utf8")}`;
}

export async function fingerprints(): Promise<Record<string, string>> {
  const out: Record<string, string> = {};

  const buyerLinks = await optional(
    async () => (await import("../src/lib/data/buyer-page-links")).BUYER_PAGE_LINKS as Record<string, unknown>,
    {} as Record<string, unknown>,
  );
  const dataPrint = (href: string, page: unknown) => sha(JSON.stringify(page) + "|" + JSON.stringify(buyerLinks[href] ?? []));

  // Geo landing pages (/sitemap/geo.xml)
  const geo = await optional(async () => {
    const routes = await import("../src/lib/data/public-routes");
    return routes.getRenderableGeoPages() as { href: string }[];
  }, [] as { href: string }[]);
  for (const page of geo) out[page.href] ??= dataPrint(page.href, page);

  // Content hub pages (/sitemap/content.xml)
  const hubs = await optional(
    async () => (await import("../src/lib/data/content-hubs")).ALL_CONTENT_HUB_PAGES as { href: string }[],
    [] as { href: string }[],
  );
  for (const page of hubs) out[page.href] ??= dataPrint(page.href, page);

  // Hand-built hub pages (/sitemap.xml)
  const core = await optional(
    async () => (await import("../src/lib/data/core-sitemap-pages")).CORE_SITEMAP_PAGES,
    [] as { path: string; sources: string[] }[],
  );
  for (const page of core) out[page.path] = sha(page.sources.map(sourceText).join("\n"));

  // Kept /p pages (/sitemap/p-N.xml)
  const combos = await optional(
    async () => (await import("../src/lib/data/combo-seeder")).getComboSitemapBatch(0, 100000) as string[],
    [] as string[],
  );
  const comboRoute = sourceText("src/app/p/[...combo]/page.tsx");
  for (const href of combos) out[href] = sha(href + comboRoute);

  return out;
}

function todayInIndia(): string {
  return new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
}

async function main() {
  const args = process.argv.slice(2);
  const prints = await fingerprints();

  if (args.includes("--dump")) {
    console.log(JSON.stringify(prints));
    return;
  }

  const stored: Dates = JSON.parse(readFileSync(DATES_FILE, "utf8"));
  const changed = Object.keys(prints).filter((path) => stored[path]?.hash !== prints[path]);
  const removed = Object.keys(stored).filter((path) => !(path in prints));
  const touchAt = args.indexOf("--touch");
  const touchPrefix = touchAt > -1 ? args[touchAt + 1] : undefined;

  if (!args.includes("--write")) {
    if (changed.length || removed.length) {
      console.error(
        `Sitemap dates are out of date: ${changed.length} page(s) changed or new, ${removed.length} gone.\n` +
          changed.slice(0, 20).map((p) => `  changed: ${p}`).join("\n") +
          (removed.length ? "\n" + removed.slice(0, 20).map((p) => `  gone: ${p}`).join("\n") : "") +
          "\nRun: npm run sitemap:dates",
      );
      process.exit(1);
    }
    console.log(`Sitemap dates: ${Object.keys(prints).length} pages up to date.`);
    return;
  }

  const today = todayInIndia();
  const next: Dates = {};
  for (const path of Object.keys(prints).sort()) {
    const touched = touchPrefix !== undefined && path.startsWith(touchPrefix);
    const same = stored[path]?.hash === prints[path];
    next[path] = { hash: prints[path], lastmod: same && !touched ? stored[path].lastmod : today };
  }
  writeFileSync(DATES_FILE, JSON.stringify(next, null, 2) + "\n");
  const touchedCount = touchPrefix ? Object.keys(next).filter((p) => p.startsWith(touchPrefix)).length : 0;
  console.log(`Sitemap dates written: ${changed.length} changed, ${removed.length} removed, ${touchedCount} touched, dated ${today}.`);
}

if (process.argv[1]?.endsWith("sitemap-dates.ts")) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
