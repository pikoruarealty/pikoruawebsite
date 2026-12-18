export const revalidate = 86400;

import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";
import { CORE_SITEMAP_PAGES } from "@/lib/data/core-sitemap-pages";
import { sitemapLastMod } from "@/lib/sitemap-dates";

/**
 * Core-page sitemap (/sitemap.xml) — hand-built hub pages only.
 *
 * Generated pages live in the sub-sitemaps listed by /sitemap/index.xml
 * (content, blog, geo, properties, p-N), served by
 * src/app/xml-sitemap/[id]/route.ts. Both sitemaps are declared in
 * robots.txt. Sub-sitemap files are not listed here: a <urlset> may only
 * contain page URLs.
 *
 * Each <lastmod> is the day the page's content last changed
 * (src/lib/sitemap-dates.ts; kept current by `npm run sitemap:dates`).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return CORE_SITEMAP_PAGES.map((page) => ({
    url: absoluteUrl(page.path === "/" ? "" : page.path),
    lastModified: sitemapLastMod(page.path),
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }));
}
