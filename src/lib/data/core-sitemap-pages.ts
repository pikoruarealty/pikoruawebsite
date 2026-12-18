import type { MetadataRoute } from "next";

/**
 * Hand-built hub pages listed in /sitemap.xml (src/app/sitemap.ts).
 *
 * `sources` are the files whose text decides the page's main content. The
 * sitemap date check (scripts/sitemap-dates.ts) fingerprints them, so editing
 * one of them moves the page's <lastmod> to the day of the change. Pages whose
 * content also comes from the database (home, about, contact) take their
 * database edits into account only through these files.
 */
export interface CoreSitemapPage {
  path: string;
  changeFrequency: NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;
  priority: number;
  sources: string[];
}

const route = (path: string) => (path === "/" ? "src/app/page.tsx" : `src/app${path}/page.tsx`);

function page(
  path: string,
  changeFrequency: CoreSitemapPage["changeFrequency"],
  priority: number,
  extraSources: string[] = [],
): CoreSitemapPage {
  return { path, changeFrequency, priority, sources: [route(path), ...extraSources] };
}

export const CORE_SITEMAP_PAGES: CoreSitemapPage[] = [
  page("/", "weekly", 1.0, ["src/components/home"]),
  page("/properties", "weekly", 0.9),
  page("/about", "monthly", 0.8),
  page("/testimonials", "monthly", 0.75),
  page("/contact", "monthly", 0.8, ["src/components/contact"]),
  page("/blog", "weekly", 0.7),
  page("/locations", "weekly", 0.88),
  page("/property-types", "weekly", 0.88),
  page("/gift-city", "weekly", 0.88),
  page("/nri", "weekly", 0.95, ["src/components/nri"]),
  // /nri-property-investment-ahmedabad and /nri-property-consultant-ahmedabad
  // are geo landing pages, listed in /sitemap/geo.xml — not repeated here.
  page("/compare", "monthly", 0.72),
  page("/invest", "monthly", 0.75),
  page("/invest/rental-yield-calculator-ahmedabad", "monthly", 0.7),
  page("/nri/property-budget-currency-converter", "daily", 0.75),
  page("/luxury-living-ahmedabad", "monthly", 0.7),
  page("/learn", "monthly", 0.72),
  page("/private-client-advisory", "monthly", 0.85),
  page("/private-property-advisory-public-figures", "monthly", 0.78),
  page("/ahmedabad-luxury-property-market-report", "monthly", 0.75),
  page("/press", "monthly", 0.6),
  page("/privacy", "yearly", 0.3),
  page("/terms", "yearly", 0.3),
];
