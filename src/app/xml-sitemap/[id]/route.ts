/**
 * Sub-sitemap route for combinatorial pages.
 *
 * /sitemap/[id].xml — each file contains up to 2,500 combo page URLs.
 * The main /sitemap.xml (see sitemap.ts) acts as the index listing these.
 *
 * Example:
 *   /sitemap/p-0.xml → first 2,500 combo URLs (highest priority)
 *   /sitemap/p-1.xml → next 2,500
 *   /sitemap/geo.xml → existing GEO landing pages
 *   /sitemap/blog.xml → published blog posts (DB + static fallback posts)
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getComboSitemapBatch, getTotalComboBatches } from "@/lib/data/combo-seeder";
import { getRenderableGeoPages, getSitemapPropertySlugs } from "@/lib/data/public-routes";
import { STATIC_PROPERTIES } from "@/lib/data/properties";
import { getPublishedBlogPosts } from "@/lib/data/blog";
import { ALL_CONTENT_HUB_PAGES } from "@/lib/data/content-hubs";
import { getSupabaseAllPropertySlugsWithDates, getSupabaseBlogs } from "@/lib/db/queries";
import { absoluteUrl } from "@/lib/seo";
import { newestDate, sitemapLastMod } from "@/lib/sitemap-dates";

const BATCH_SIZE = 2500;

// Fallback when a listing or post has no usable date. Code-defined pages take
// their real last-changed day from src/lib/sitemap-dates.ts.
const LAST_MOD = "2026-07-21T12:00:00+05:30";

type SitemapUrl = { loc: string; lastmod: string; priority: string };

/** A DB timestamp or date string as a sitemap <lastmod>, else the default. */
function toLastMod(value: string | undefined): string {
  if (!value) return LAST_MOD;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? LAST_MOD : date.toISOString();
}

function xmlEscape(str: string) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildSitemapXml(urls: SitemapUrl[]): string {
  const items = urls
    .map(
      ({ loc, lastmod, priority }) =>
        `  <url>\n    <loc>${xmlEscape(loc)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <priority>${priority}</priority>\n  </url>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</urlset>`;
}

function buildIndexXml(sitemaps: { loc: string; lastmod: string }[]): string {
  const items = sitemaps
    .map(
      ({ loc, lastmod }) =>
        `  <sitemap>\n    <loc>${xmlEscape(loc)}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </sitemap>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</sitemapindex>`;
}

// ── URL lists for each sub-sitemap ─────────────────────────────────────────

/** Content hub authority pages (/sitemap/content.xml). */
function contentUrls(): SitemapUrl[] {
  return ALL_CONTENT_HUB_PAGES.map((page) => ({
    loc: absoluteUrl(page.href),
    lastmod: sitemapLastMod(page.href),
    priority: "0.82",
  }));
}

/**
 * GEO landing pages (/sitemap/geo.xml). Only pages that render at their
 * href — 29 data-defined hrefs 404 (see src/lib/data/public-routes.ts).
 */
function geoUrls(): SitemapUrl[] {
  return getRenderableGeoPages().map((page) => ({
    loc: absoluteUrl(page.href),
    lastmod: sitemapLastMod(page.href),
    priority: "0.72",
  }));
}

/**
 * Property detail pages (/sitemap/properties.xml): active DB properties plus
 * static entries that have no DB row (see getSitemapPropertySlugs).
 */
async function propertyUrls(): Promise<SitemapUrl[]> {
  const dbProperties = await getSupabaseAllPropertySlugsWithDates();
  const updatedAt = new Map(dbProperties.map((p) => [p.slug, p.updatedAt]));
  const slugs = getSitemapPropertySlugs(dbProperties, STATIC_PROPERTIES.map((p) => p.slug));
  return slugs.map((slug) => ({
    loc: absoluteUrl(`/properties/${slug}`),
    lastmod: toLastMod(updatedAt.get(slug)),
    priority: "0.60",
  }));
}

/**
 * Published blog posts (/sitemap/blog.xml): published DB posts, plus static
 * posts that have no DB row at all (a DB row that is inactive or pending
 * review means the post was taken down).
 */
async function blogUrls(): Promise<SitemapUrl[]> {
  const dbPosts = await getSupabaseBlogs(false);
  return getPublishedBlogPosts(dbPosts).map((post) => ({
    loc: absoluteUrl(`/blog/${post.slug}`),
    lastmod: toLastMod(post.updatedAt || post.publishedAt),
    priority: "0.65",
  }));
}

/** One batch of kept /p combo pages (/sitemap/p-N.xml). */
function comboUrls(batchIndex: number): SitemapUrl[] {
  return getComboSitemapBatch(batchIndex, BATCH_SIZE).map((href, idx) => ({
    loc: absoluteUrl(href),
    lastmod: sitemapLastMod(href),
    // Higher batch = lower priority (first batch = highest priority)
    priority: batchIndex === 0 ? (idx < 500 ? "0.70" : "0.55") : "0.50",
  }));
}

const newest = (urls: SitemapUrl[]) => newestDate(urls.map((u) => u.lastmod));

function xmlResponse(body: string, cacheControl = "public, max-age=86400") {
  return new NextResponse(body, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": cacheControl },
  });
}

export const dynamic = "force-static";
export const revalidate = 86400; // regenerate sub-sitemaps daily

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await params;
  // Strip .xml extension — support both /sitemap/index and /sitemap/index.xml
  const id = rawId.replace(/\.xml$/, "");

  // ── /sitemap/index.xml — sitemap index; each entry's <lastmod> is the
  // newest page date in that sub-sitemap ────────────────────────────────────
  if (id === "index") {
    const sitemaps = [
      { loc: absoluteUrl("/sitemap/content.xml"), lastmod: newest(contentUrls()) },
      { loc: absoluteUrl("/sitemap/blog.xml"), lastmod: newest(await blogUrls()) },
      { loc: absoluteUrl("/sitemap/geo.xml"), lastmod: newest(geoUrls()) },
      { loc: absoluteUrl("/sitemap/properties.xml"), lastmod: newest(await propertyUrls()) },
    ];
    const totalBatches = getTotalComboBatches(BATCH_SIZE);
    for (let i = 0; i < totalBatches; i++) {
      sitemaps.push({ loc: absoluteUrl(`/sitemap/p-${i}.xml`), lastmod: newest(comboUrls(i)) });
    }
    return xmlResponse(buildIndexXml(sitemaps), "public, max-age=86400, stale-while-revalidate=3600");
  }

  if (id === "content") return xmlResponse(buildSitemapXml(contentUrls()));
  if (id === "geo") return xmlResponse(buildSitemapXml(geoUrls()));
  if (id === "properties") return xmlResponse(buildSitemapXml(await propertyUrls()));
  if (id === "blog") return xmlResponse(buildSitemapXml(await blogUrls()), "public, max-age=3600");

  // ── /sitemap/p-[n].xml — combo page batches ───────────────────────────────
  const batchMatch = id.match(/^p-(\d+)$/);
  if (batchMatch) {
    const batchIndex = parseInt(batchMatch[1], 10);
    if (batchIndex >= getTotalComboBatches(BATCH_SIZE)) {
      return new NextResponse("Not Found", { status: 404 });
    }
    return xmlResponse(buildSitemapXml(comboUrls(batchIndex)));
  }

  return new NextResponse("Not Found", { status: 404 });
}
