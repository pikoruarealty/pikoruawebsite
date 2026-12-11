/**
 * buying-from-abroad.ts
 *
 * The "Buying from abroad" block (components/seo/BuyingFromAbroad.tsx).
 * Buyers searching from outside India land on ordinary property, area and
 * guide pages (Search Console, Nov 2026: they search like local buyers and
 * rarely type "NRI"), so the block goes on every public page except the NRI
 * pages, which already cover the same ground in more depth. Since 11 Dec 2026
 * the full block is shown on every one of those pages (no compact version).
 */

/** NRI pages (/nri, /nri/..., /nri-..., and guides with "nri" in the slug) skip the block. */
const NRI_PATH_RE = /(^|[/-])nri($|[/-])/i;

export function showsBuyingFromAbroad(path: string): boolean {
  return !NRI_PATH_RE.test(path);
}

/** Where the "Book a call" button goes on pages with no time-zone form of their own. */
export const ABROAD_CALL_FALLBACK_HREF = "/nri#enquire";

/** Country guides linked from the block. Each must be a page that renders (checked in test-seo-routing). */
export const ABROAD_COUNTRY_LINKS = [
  { href: "/nri/usa", label: "USA" },
  { href: "/nri/uk", label: "UK" },
  { href: "/nri/dubai", label: "UAE" },
  { href: "/nri/canada", label: "Canada" },
  { href: "/nri/australia", label: "Australia" },
  { href: "/nri/singapore", label: "Singapore" },
  { href: "/nri/east-africa", label: "East Africa" },
] as const;

// Copy below supplied by management on 11 Dec 2026, to be used word for word.

export const ABROAD_EYEBROW = "Your trusted real estate partner in Ahmedabad";

export const ABROAD_HEADING = "NRI Property Buying in Ahmedabad, Made Simple.";

export const ABROAD_LEAD =
  "Buying a property in Ahmedabad while living abroad? We're here to make every step easier.";

export const ABROAD_INTRO =
  "Whether you're looking for a luxury home for your family, a property to return to, or a real estate investment in Ahmedabad, PIKORUA brings you local market expertise, carefully shortlisted properties and end-to-end guidance — so you can make informed decisions with confidence, even from thousands of miles away.";

export const ABROAD_PRIMARY_CTA = "Schedule a call in your time zone";
export const ABROAD_SECONDARY_CTA = "Connect with our NRI advisory team";

export const ABROAD_COUNTRY_HEADING = "Your country. Your time zone. Your Ahmedabad property journey.";

export const ABROAD_STEPS = [
  {
    title: "Explore properties from anywhere",
    body:
      "Shortlist and experience properties through personalised live video tours on WhatsApp or Zoom. Explore the home, views, amenities and surroundings with our team. If you have family in Ahmedabad, they can also visit the property while you join virtually.",
  },
  {
    title: "A smooth buying experience, from anywhere",
    body:
      "Living overseas shouldn't make buying property in Ahmedabad difficult. From coordinating property visits and managing paperwork to assisting with the purchase process, our team takes care of the details so you can move forward with confidence, without the need for repeated travel.",
  },
  {
    title: "Transparent documentation & transaction support",
    body:
      "From RERA details and property documents to approvals and payment procedures, we help coordinate the necessary checks and connect you with the right legal professionals. Understand the paperwork, costs and process before making your decision.",
  },
  {
    title: "We work around your time zone",
    body:
      "Whether you're in the USA, UK, UAE, Canada, Australia or Singapore, our team works around your schedule. Book a personalised consultation at a time convenient to you and get dedicated guidance throughout your property-buying journey.",
  },
] as const;
