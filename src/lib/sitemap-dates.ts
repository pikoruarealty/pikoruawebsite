import dates from "@/lib/data/sitemap-dates.json";

/**
 * Last-changed dates for sitemap pages whose content lives in the code
 * (core hub pages, geo landing pages, content hubs, /p pages).
 *
 * src/lib/data/sitemap-dates.json holds, for each path, a fingerprint of the
 * page's content and the day that fingerprint last changed. It is written by
 * `npm run sitemap:dates` and checked by `npm run check`, so a content edit
 * cannot ship with a stale date. Listings and blog posts use their database
 * dates instead.
 */
export const SITEMAP_FLOOR_DATE = "2026-07-21";

const DATES = dates as Record<string, { hash: string; lastmod: string }>;

/** The page's last-changed day (YYYY-MM-DD), or the floor date if unknown. */
export function sitemapLastMod(path: string): string {
  return DATES[path]?.lastmod ?? SITEMAP_FLOOR_DATE;
}

/** The newest of several YYYY-MM-DD or ISO dates. */
export function newestDate(values: string[]): string {
  return values.reduce((a, b) => (new Date(b) > new Date(a) ? b : a), SITEMAP_FLOOR_DATE);
}
