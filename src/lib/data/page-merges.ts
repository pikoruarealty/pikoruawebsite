/**
 * page-merges.ts
 *
 * Duplicate pages merged into one page per search intent (keyword
 * cannibalisation, docs/seo/KEYWORD_EXPANSION_2026-10-30.md §5). Each key
 * 301-redirects to its value (next.config.ts), drops out of the sitemaps and
 * generated internal links (public-routes.ts), and must not be linked by hand.
 *
 * Winners were picked from Search Console (28 Jul–28 Oct 2026): the page with
 * the clicks and impressions wins. Groups containing a protected URL
 * (docs/SEO_AEO_MASTER_PLAN.md Appendix C) are not merged here without a
 * separate decision.
 *
 * This file has no imports: next.config.ts reads it directly.
 */
export const PAGE_MERGES: Readonly<Record<string, string>> = {
  // Penthouses (winner: 38 clicks / 2,375 impressions)
  "/ahmedabad/penthouses": "/penthouses-ahmedabad",
  "/ahmedabad/penthouses/3-bhk": "/penthouses-ahmedabad",
  "/ahmedabad/penthouses/4-bhk": "/penthouses-ahmedabad",
  "/ahmedabad/penthouses/5-bhk": "/penthouses-ahmedabad",
  "/ahmedabad/5-bhk-penthouses": "/penthouses-ahmedabad",
  "/private-client-advisory/luxury-penthouses-ahmedabad": "/penthouses-ahmedabad",
  // Luxury flats / apartments (winner: 80 clicks / 11,179 impressions; protected)
  "/ahmedabad/luxury-flats": "/luxury-apartments-ahmedabad",
  // 4 BHK and 5 BHK
  "/ahmedabad/4-bhk-luxury-flats": "/luxury-4bhk-ahmedabad",
  "/ahmedabad/luxury-flats/4-bhk": "/luxury-4bhk-ahmedabad",
  "/ahmedabad/luxury-flats/5-bhk": "/luxury-5bhk-ahmedabad",
  // 3 BHK (7 Nov 2026): two pages targeted the same search; neither had
  // impressions. The loser's title promised "Under 2 Cr" while its text said
  // ₹2.5–5.5 Cr.
  "/ahmedabad/3-bhk-luxury-flats": "/ahmedabad/luxury-flats/3-bhk",
  // Single-area /p/ filter pages that duplicated an area guide (2 Nov 2026).
  // Held back: /p/ambli (no matching area page),
  // /p/prahlad-nagar-garden (a sub-area), /p/drive-in-road (no area page).
  "/p/thaltej": "/locations/thaltej",
  // 13 Dec 2026: 394 impressions / 0 clicks in 28 days, splitting "iscon ambli
  // road" with the area page (480 / 4).
  "/p/iscon-ambli-road": "/locations/iskon-ambli",
  "/p/bodakdev": "/locations/bodakdev",
  "/p/shilaj": "/locations/shilaj",
  "/p/vastrapur": "/locations/vastrapur",
  // Villas and bungalows (merged 2 Nov 2026: both pages listed the same homes;
  // villas had 50 clicks / 3,301 impressions vs 20 / 1,509)
  "/ahmedabad/villas": "/luxury-villas-ahmedabad",
  "/luxury-bungalows-ahmedabad": "/luxury-villas-ahmedabad",
  "/private-client-advisory/luxury-bungalows-ahmedabad": "/luxury-villas-ahmedabad",
  // High-ROI and investment property
  "/ahmedabad/high-roi-investment-properties": "/invest/high-roi-luxury-property-ahmedabad",
  "/ahmedabad/luxury-flats/high-roi": "/invest/high-roi-luxury-property-ahmedabad",
  "/ahmedabad/investment-properties": "/investment-property-ahmedabad",
  "/ahmedabad/luxury-flats/for-investment": "/investment-property-ahmedabad",
  // Market trend
  "/ahmedabad/real-estate-trends-2026": "/ahmedabad-luxury-property-market-report",
  "/invest/ahmedabad-luxury-market-outlook-2026": "/ahmedabad-luxury-property-market-report",
  // Ready-to-move vs under-construction (near-identical pages)
  "/ahmedabad/ready-to-move-vs-under-construction": "/compare/under-construction-vs-ready-to-move",
  // Sindhu Bhavan Road (12 Dec 2026): the blog guide took "sindhu bhavan
  // road" (2,878 impressions / 7 clicks in 14 days, pos 8.8) from the area
  // page (828 / 9, pos 8.4), which has the listings and enquiry form. Its
  // unique points moved into the area page's FAQs and title.
  "/blog/sindhu-bhavan-road-luxury-market-guide": "/locations/sindhu-bhavan",
  // Luxury homes umbrella
  "/luxury-homes-ahmedabad": "/luxury-real-estate-ahmedabad",
  "/ahmedabad/luxury-homes": "/luxury-real-estate-ahmedabad",
  "/ahmedabad/premium-properties": "/luxury-real-estate-ahmedabad",
  // NRI buying process (winner: 7 clicks, position 5.4; the others had 0 clicks).
  // The winner gained short sections covering the retired pages' topics.
  "/nri-home-buying-process-india": "/learn/how-to-buy-property-as-nri-ahmedabad",
  "/nri-buying-property-in-ahmedabad": "/learn/how-to-buy-property-as-nri-ahmedabad",
  // UK buying steps (31 Dec 2026): Google never indexed this page ("Discovered -
  // currently not indexed" since it went into the sitemap). It repeated the
  // UK hub, which already covers time zones, signing in the UK, the payment
  // route and video viewings for the same search.
  "/nri/uk/buy-property-ahmedabad": "/nri/uk",
  // Ultra-luxury: the full guide (~630 words) is kept; the thin private-client
  // page (~250 words, 1 click in 3 months) redirects into it.
  "/private-client-advisory/ultra-luxury-property-ahmedabad": "/ultra-luxury-properties-ahmedabad",
  // Plots (winner: 9 clicks / 576 impressions vs 2 / 98); villa-plot guidance moved in.
  "/private-client-advisory/villa-plots-ahmedabad": "/luxury-plots-ahmedabad",
  // Flat filter pages (14 Dec 2026): in the 28 days to 12 Dec these ten got 1
  // click from 286 impressions, mostly for "luxury flats/apartments in
  // ahmedabad" at positions 25–55, splitting that search with the flats page
  // (59 clicks, position 7.2). The ready-to-move FAQ moved to the flats page.
  "/ahmedabad/luxury-flats/2-bhk": "/luxury-apartments-ahmedabad",
  "/ahmedabad/luxury-flats/ready-to-move": "/luxury-apartments-ahmedabad",
  "/ahmedabad/luxury-flats/under-construction": "/luxury-apartments-ahmedabad",
  "/ahmedabad/luxury-flats/new-launch": "/luxury-apartments-ahmedabad",
  "/ahmedabad/luxury-flats/for-self-use": "/luxury-apartments-ahmedabad",
  "/ahmedabad/luxury-flats/under-2-cr": "/luxury-apartments-ahmedabad",
  "/ahmedabad/luxury-flats/under-3-cr": "/luxury-apartments-ahmedabad",
  "/ahmedabad/luxury-flats/under-5-cr": "/luxury-apartments-ahmedabad",
  "/ahmedabad/luxury-flats/above-5-cr": "/luxury-apartments-ahmedabad",
  "/ahmedabad/luxury-flats/rental-income": "/investment-property-ahmedabad",
  // Budget guides (14 Dec 2026): 0 clicks and 15 impressions in 28 days.
  "/invest/luxury-property-ahmedabad-below-3-crore": "/luxury-real-estate-ahmedabad",
  "/invest/luxury-homes-ahmedabad-3-to-5-crore": "/luxury-real-estate-ahmedabad",
  "/invest/luxury-properties-ahmedabad-5-to-10-crore": "/luxury-real-estate-ahmedabad",
  "/invest/ahmedabad-penthouses-above-15-crore": "/penthouses-ahmedabad",
  // Blog posts competing with buyer pages (14 Dec 2026): 0 clicks in 28 days
  // (107 and 18 impressions at position ~25).
  "/blog/top-luxury-4-5-bhk-flats-in-ahmedabad-for-premium-living-2026-guide": "/luxury-4bhk-ahmedabad",
  "/blog/best-luxury-properties-in-ahmedabad": "/luxury-real-estate-ahmedabad",
  // Blog clean-up (14 Dec 2026, user-approved list). Locality guides that
  // target the same search as an area page (as the Sindhu Bhavan guide did):
  "/blog/vaishno-devi-circle-locality-guide": "/locations/vaishno-devi",
  "/blog/rajpath-rangoli-road-bodakdev-buyers-guide": "/locations/rajpath-rangoli-road",
  // Posts with 0–5 Google impressions in the 90 days to 12 Dec, each folded
  // into the page that covers its topic. They stay in the blogs table (the
  // editorial queue counts their briefs as used).
  "/blog/nri-guide-asset-curation-gujarat": "/learn/how-to-buy-property-as-nri-ahmedabad",
  "/blog/nri-residential-buying-checklist-gujarat": "/learn/how-to-buy-property-as-nri-ahmedabad",
  "/blog/nri-due-diligence-checklist-ahmedabad": "/learn/how-to-buy-property-as-nri-ahmedabad",
  "/blog/straightforward-advice-nri-property-ahmedabad": "/learn/how-to-buy-property-as-nri-ahmedabad",
  "/blog/ahmedabad-luxury-real-estate-infrastructure-growth": "/ahmedabad-luxury-property-market-report",
  "/blog/the-universe-venus-group-ahmedabad-luxury": "/ahmedabad-luxury-property-market-report",
  "/blog/million-minds-tech-city-ahmedabad-luxury-real-estate": "/ahmedabad-luxury-property-market-report",
  "/blog/ahmedabad-luxury-real-estate-resilience-investors": "/ahmedabad-luxury-property-market-report",
  "/blog/ahmedabad-luxury-real-estate-boom-2026-hni-nri": "/ahmedabad-luxury-property-market-report",
  "/blog/ahmedabad-luxury-waterfront-redevelopment-blueprint": "/ahmedabad-luxury-property-market-report",
  "/blog/ahmedabad-luxury-housing-market-discerning-investor-perspective": "/ahmedabad-luxury-property-market-report",
  "/blog/ahmedabad-luxury-real-estate-industrial-to-high-rise": "/ahmedabad-luxury-property-market-report",
  "/blog/ahmedabad-luxury-real-estate-marketing-narrative": "/ahmedabad-luxury-property-market-report",
  "/blog/ahmedabad-luxury-real-estate-defies-affordable-housing-narrative": "/ahmedabad-luxury-property-market-report",
  "/blog/ahmedabad-luxury-real-estate-aspiration": "/ahmedabad-luxury-property-market-report",
  "/blog/rise-of-single-floor-penthouses": "/penthouses-ahmedabad",
  "/blog/5-bhk-vs-penthouse-ahmedabad": "/luxury-5bhk-ahmedabad",
  "/blog/4bhk-vs-5bhk-luxury-home-ahmedabad": "/luxury-4bhk-ahmedabad",
  "/blog/ahmedabad-commonwealth-games-luxury-real-estate": "/invest/commonwealth-games-2030-ahmedabad-property",
  "/blog/ahmedabad-luxury-real-estate-75-lakh-budget": "/luxury-real-estate-ahmedabad",
  "/blog/ahmedabad-rental-market-luxury-investor-view": "/investment-property-ahmedabad",
  "/blog/south-bopal-resset-group-land-acquisition-ahmedabad-luxury-market": "/locations/shela",
  "/blog/rupee-weakness-nri-investment-ahmedabad-luxury-market-advantage": "/nri",
  "/blog/ahmedabad-nri-luxury-real-estate-boom": "/nri",
  "/blog/discretion-in-high-value-transactions": "/private-client-advisory",
};

/** The page `href` now lives at (itself when it was not merged). */
export function mergedHref(href: string): string {
  return PAGE_MERGES[href] ?? href;
}

/**
 * /p/ filter pages (14 Dec 2026). Every page below an area (/p/<area>/<type>/
 * <BHK>/<budget>/<purpose>) redirects to that area's page, and so do the
 * single-area pages of areas that have their own page elsewhere. 430 of them
 * were in the sitemap (64% of the site); in the 28 days to 12 Dec 108 were
 * shown in Google, 9 got a click, 16 clicks in all. Google's spam policies
 * treat near-identical area-and-type pages as doorways.
 *
 * /p/ambli and /p/drive-in-road stay: no other page covers those areas (5
 * clicks, 672 impressions in the same 28 days). Areas with no page of their
 * own go to /locations. Every area in seo-dimensions.ts SEO_LOCATIONS must be
 * listed (scripts/test-seo-routing.ts checks it).
 */
export const COMBO_AREA_PAGES: Readonly<Record<string, string>> = {
  ambli: "/p/ambli",
  "drive-in-road": "/p/drive-in-road",
  "iscon-ambli-road": "/locations/iskon-ambli",
  "sindhubhavan-road": "/locations/sindhu-bhavan",
  bodakdev: "/locations/bodakdev",
  thaltej: "/locations/thaltej",
  satellite: "/locations/satellite",
  prahladnagar: "/locations/prahlad-nagar",
  "prahlad-nagar-garden": "/locations/prahlad-nagar",
  "sg-highway": "/locations/sg-highway",
  "science-city": "/locations/science-city",
  vastrapur: "/locations/vastrapur",
  shela: "/locations/shela",
  "south-bopal": "/locations/shela",
  shilaj: "/locations/shilaj",
  navrangpura: "/locations/navrangpura",
  "cg-road": "/locations/cg-road",
  sanand: "/locations/sanand",
  "gift-city": "/gift-city",
  gandhinagar: "/locations",
  bopal: "/locations",
  makarba: "/locations",
  jodhpur: "/locations",
  vejalpur: "/locations",
  gota: "/locations",
  chandkheda: "/locations",
  motera: "/locations",
  bhat: "/locations",
  "new-ranip": "/locations",
  sabarmati: "/locations",
  "ashram-road": "/locations",
  gurukul: "/locations",
  anandnagar: "/locations",
  sola: "/locations",
  naranpura: "/locations",
  nikol: "/locations",
  naroda: "/locations",
  vastral: "/locations",
  oganaj: "/locations",
  tragad: "/locations",
  kudasan: "/locations",
  infocity: "/locations",
  adalaj: "/locations",
  kathwada: "/locations",
  randesan: "/locations",
  ognaj: "/locations",
  bavla: "/locations",
  narol: "/locations",
  bareja: "/locations",
  dhandhuka: "/locations",
};

/**
 * Where a /p/ URL (canonical order: area first) now redirects, or undefined
 * when it still renders or isn't a /p/ URL of a known area.
 */
export function comboRedirect(path: string): string | undefined {
  const match = /^\/p\/(.+?)\/?$/.exec(path.split(/[?#]/)[0]);
  if (!match) return undefined;
  const segments = match[1].split("/").filter(Boolean);
  const target = COMBO_AREA_PAGES[segments[0]];
  if (!target) return undefined;
  const href = `/p/${segments.join("/")}`;
  if (href === target) return undefined;
  return segments.length === 1 ? (PAGE_MERGES[href] ?? target) : target;
}

const SITE_ORIGIN = "https://www.pikorua.in";

function mergedTarget(path: string): string | undefined {
  const clean = path.replace(/\/+$/, "") || "/";
  return PAGE_MERGES[clean] ?? comboRedirect(clean);
}

/**
 * Points internal links in stored post text (HTML href="…" and markdown
 * "](…)") at the page a merged URL now redirects to, so older posts never
 * link through a redirect.
 */
export function rewriteMergedLinks(text: string): string {
  return text
    .replace(/href="((?:https:\/\/www\.pikorua\.in)?)(\/[^"#?]*)([^"]*)"/g, (match, origin, path, rest) => {
      const target = mergedTarget(path);
      return target ? `href="${origin ? SITE_ORIGIN : ""}${target}${rest}"` : match;
    })
    .replace(/\]\(((?:https:\/\/www\.pikorua\.in)?)(\/[^)\s#?]*)([^)\s]*)\)/g, (match, origin, path, rest) => {
      const target = mergedTarget(path);
      return target ? `](${origin ? SITE_ORIGIN : ""}${target}${rest})` : match;
    });
}

/** False for a page that now redirects to another one. */
export function isLivePage(page: { href: string }): boolean {
  return !PAGE_MERGES[page.href];
}
