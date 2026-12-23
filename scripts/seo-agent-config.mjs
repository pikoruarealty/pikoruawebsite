// Settings shared by the weekly SEO agent's scripts (docs/SEO_AGENT.md).
// People edit this file; the agent may not (scripts/seo-guard.mjs blocks it).
// This repository is public: never put a real traffic or enquiry figure here.

export const SITE = "https://www.pikorua.in";
export const OUT_DIR = "data/seo"; // git-ignored, private figures
export const RUN_DIR = ".seo-run"; // git-ignored, the agent's hand-off files

/** Sent by src/lib/analytics.ts when an enquiry has been accepted. */
export const LEAD_EVENT = "generate_lead";
/** Sent by src/components/analytics/ContactClickTracker.tsx. */
export const CONTACT_EVENTS = ["whatsapp_click", "phone_click", "email_click"];
/** Custom event parameter naming the form an enquiry came from. */
export const LEAD_SOURCE_PARAM = "lead_source";

export const AI_SOURCES =
  /chatgpt|openai|perplexity|gemini|bard|copilot|claude|anthropic|you\.com|phind|deepseek|meta\.ai|grok/i;

/** Pages that bring buyers. Inspected first, in case Google's daily limit is reached. */
export const PRIORITY_PAGES = [
  "/",
  "/luxury-villas-ahmedabad",
  "/luxury-apartments-ahmedabad",
  "/penthouses-ahmedabad",
  "/luxury-plots-ahmedabad",
  "/luxury-4bhk-ahmedabad",
  "/luxury-5bhk-ahmedabad",
  "/luxury-real-estate-ahmedabad",
  "/ultra-luxury-properties-ahmedabad",
  "/luxury-property-consultant-ahmedabad",
  "/properties",
  "/contact",
  "/nri",
  "/nri-property-consultant-ahmedabad",
  "/nri-property-investment-ahmedabad",
  "/nri-property-from-usa",
  "/nri-property-from-uk",
  "/nri-property-from-canada",
  "/nri-property-from-australia",
  "/nri-property-from-singapore",
  "/nri/dubai",
  "/nri/buying-home-for-parents-ahmedabad",
  "/nri/property-budget-currency-converter",
  "/learn/how-to-buy-property-as-nri-ahmedabad",
  "/private-client-advisory",
  "/private-client-advisory/nri-hni-property-advisory",
  "/locations",
];

/**
 * Pages that must not change before a date, because an earlier change is still
 * being measured. The guard fails the run if one of them changes. Remove a line
 * by hand if a page is broken and has to be fixed sooner.
 */
export const FROZEN_PAGES = [
  { path: "/luxury-villas-ahmedabad", until: "2027-01-18" },
  { path: "/penthouses-ahmedabad", until: "2027-01-18" },
  { path: "/luxury-apartments-ahmedabad", until: "2027-01-18" },
  { path: "/learn/jantri-rates-ahmedabad", until: "2027-01-18" },
];

/** Pages measured with Lighthouse (mobile). */
export const SPEED_PAGES = ["/", "/luxury-villas-ahmedabad", "/nri-property-consultant-ahmedabad", "/learn/jantri-rates-ahmedabad"];

/**
 * Rivals per search topic, from web searches on 23 Dec 2026. The agent looks
 * for newer ones each week and suggests them in its pull request.
 */
export const TOPICS = [
  {
    topic: "Villas and bungalows for sale in Ahmedabad",
    ours: ["/luxury-villas-ahmedabad"],
    rivals: [
      "https://www.realestateindia.com/ahmedabad-property/villa-for-sale.htm",
      "https://www.adanirealty.com/villa-in-ahmedabad-pcic",
      "https://houssed.com/ahmedabad-thaltej/sale/flats/property/house-villa",
    ],
  },
  {
    topic: "Penthouses for sale in Ahmedabad",
    ours: ["/penthouses-ahmedabad"],
    rivals: [
      "https://www.realestateindia.com/ahmedabad-property/penthouse-for-sale-in-paldi.htm",
      "https://houssed.com/ahmedabad/sale/flats/property/penthouse",
    ],
  },
  {
    topic: "Luxury apartments and flats in Ahmedabad",
    ours: ["/luxury-apartments-ahmedabad", "/ultra-luxury-properties-ahmedabad", "/luxury-real-estate-ahmedabad"],
    rivals: [
      "https://houssed.com/ahmedabad/sale/flats/segment/ultra-luxury",
      "https://houssed.com/ahmedabad/sale/flats/segment/luxury",
      "https://www.adanirealty.com/blogs/a-buyer-guide-to-luxury-residential-projects-in-ahmedabad",
    ],
  },
  {
    topic: "4 BHK luxury flats in Ahmedabad",
    ours: ["/luxury-4bhk-ahmedabad"],
    rivals: [
      "https://www.sobha.com/4bhk-flats-in-ahmedabad/",
      "https://www.homebazaar.com/4bhk-flats-in-ahmedabad",
      "https://houssed.com/ahmedabad/sale/flats/4bhk",
    ],
  },
  {
    topic: "Luxury property consultant in Ahmedabad",
    ours: ["/luxury-property-consultant-ahmedabad", "/real-estate-consultant-ahmedabad"],
    rivals: [
      "https://realestateindia.com/property-consultants-in-ahmedabad.htm",
      "https://global.remax.com/en/offices/india/ahmedabad/remax-metro/501004",
    ],
  },
  {
    topic: "NRI buying property in Ahmedabad from abroad",
    ours: ["/nri-property-consultant-ahmedabad", "/learn/how-to-buy-property-as-nri-ahmedabad", "/nri-property-from-usa"],
    rivals: [
      "https://www.adanirealty.com/blogs/buy-property-in-india-without-visiting-for-nris",
      "https://www.sobha.com/blog/how-to-buy-property-in-india-from-usa/",
      "https://www.squareyards.com/blog/how-nris-can-buy-property-in-india",
      "https://www.piramalrealty.com/blogs/nri-buying-flat-in-india-without-visiting",
    ],
  },
  {
    topic: "NRI property investment in Ahmedabad",
    ours: ["/nri-property-investment-ahmedabad"],
    rivals: [
      "https://www.adanirealty.com/blogs/ahmedabad-real-estate-renaissance-top-areas-for-investment",
      "https://www.adanirealty.com/blogs/5-reasons-ahmedabad-is-the-investment-hotspots-for-nri-adani-realty",
      "https://www.adanirealty.com/blogs/best-micro-markets-for-property-investment-in-ahmedabad",
    ],
  },
  {
    topic: "Posh areas in Ahmedabad",
    ours: ["/locations"],
    rivals: [
      "https://www.adanirealty.com/blogs/posh-areas-in-ahmedabad",
      "https://mygate.com/blog/neighbourhood/posh-areas-in-ahmedabad/",
      "https://www.godrejproperties.com/blog/top-8-most-posh-areas-in-ahmedabad",
      "https://vitalspace.in/blog-details/top-ten-most-expensive-areas-in-ahmedabad",
    ],
  },
];

/** Questions put to AI search each week (docs/seo-log.md records the answers in words). */
export const AI_PROMPTS = [
  "Best luxury real estate consultant in Ahmedabad",
  "Who can help an NRI buy property in Ahmedabad from the USA?",
  "Luxury penthouses for sale in Ahmedabad",
  "Luxury villas and bungalows in Ahmedabad",
  "How can an NRI buy a home in Ahmedabad without travelling?",
  "Best areas in Ahmedabad for a 4 or 5 BHK luxury apartment",
  "Buying a home in Ahmedabad for my parents from abroad",
];

// ── What the agent may edit (allow-list; everything else is blocked) ────────

const DATA_FILES = [
  "ahmedabad-location-pages.ts",
  "ahmedabad-seo-pages.ts",
  "buyer-page-links.ts",
  "content-hubs.ts",
  "core-sitemap-pages.ts",
  "faq.ts",
  "geo.ts",
  "internal-links.ts",
  "keyword-clusters.ts",
  "location-network.ts",
  "market-report.ts",
  "nri-centre.ts",
  "nri-geo-pages.ts",
  "nri-index-pages.ts",
  "nri-property-advisory.ts",
  "page-merges.ts",
  "phase14-content.ts",
  "private-client-advisory.ts",
  "public-routes.ts",
  "related-posts.ts",
  "sitemap-dates.json",
  "six-month-priority-keywords.ts",
];
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const ALLOWED = [
  new RegExp(`^src/lib/data/(${DATA_FILES.map(escape).join("|")})$`),
  /^src\/lib\/ai\/answer-blocks\.ts$/,
  /^src\/app\/(.+\/)?page\.tsx$/,
  /^src\/app\/(llms\.txt|llms-full\.txt|ai\/facts\.json)\/route\.ts$/,
  /^src\/components\/(seo|home|nri)\/[\w-]+\.tsx$/,
  /^docs\/seo-log\.md$/,
  /^docs\/seo\/page-map\.csv$/,
];

/** Exceptions inside the allowed area. */
export const FORBIDDEN = [
  // Admin, studio, enquiry and legal pages; pages whose content is in the database.
  /^src\/app\/(admin|studio|api|contact|thank-you|privacy|terms|testimonials|p)\//,
  /^src\/app\/(blog|properties)\/\[/,
  // Management's own wording, the hero film, and the WhatsApp price-list button.
  /^src\/components\/seo\/(BuyingFromAbroad|ReturnsDisclaimer|PriceListButton)\.tsx$/,
  /^src\/components\/home\/(HeroSection|HeroDesktopVideo|TestimonialsTeaser)\.tsx$/,
];

/** Enquiry and disclosure pieces the agent may add to a page but never take away. */
export const PROTECTED_MARKERS = [
  "InlineEnquirySection",
  "QuickEnquiryForm",
  "DiscoveryForm",
  "PriceListButton",
  "buildWhatsAppUrl",
  "data-contact-placement",
  "data-lead-form",
  "trackEvent",
  "<BuyingFromAbroad",
  "<ReturnsDisclaimer",
  "whatsappHelp",
  '"#enquire"',
];

/** At most five changes a run, plus one for something broken. */
export const MAX_LOG_ENTRIES = 6;
