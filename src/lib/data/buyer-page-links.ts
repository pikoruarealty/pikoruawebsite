/**
 * buyer-page-links.ts
 *
 * Links from area pages and guides to the three main buyer pages (villas,
 * apartments, penthouses). In the 16 Dec 2026 crawl none of the 31 area pages
 * linked to them, although area pages get most of the site's Google impressions.
 *
 * Each page lists only the home types its own text covers, with wording that
 * suits it: Shilaj leads with villas, Prahlad Nagar shows apartments. Pages
 * about offices, plots only (Dholera) or a landmark without homes (the airport)
 * have no entry. Keep this file free of other data imports: ContentHubTemplate
 * is a client component. scripts/test-seo-routing.ts checks every entry.
 */

export interface BuyerPageLink {
  href: string;
  label: string;
}

export const BUYER_LINKS_HEADING = "Homes for sale in Ahmedabad";

const villas = (label: string): BuyerPageLink => ({ href: "/luxury-villas-ahmedabad", label });
const apartments = (label: string): BuyerPageLink => ({ href: "/luxury-apartments-ahmedabad", label });
const penthouses = (label: string): BuyerPageLink => ({ href: "/penthouses-ahmedabad", label });

export const BUYER_PAGE_LINKS: Record<string, BuyerPageLink[]> = {
  // Areas with villas, apartments and penthouses
  "/locations/sindhu-bhavan": [apartments("Luxury apartments in Ahmedabad"), penthouses("Penthouses in Ahmedabad"), villas("Luxury bungalows in Ahmedabad")],
  "/locations/iskon-ambli": [penthouses("Penthouses for sale in Ahmedabad"), apartments("Luxury flats in Ahmedabad"), villas("Villas in Ahmedabad")],
  "/locations/thaltej": [villas("Villas and bungalows in Ahmedabad"), apartments("Luxury apartments in Ahmedabad"), penthouses("Penthouses in Ahmedabad")],
  "/locations/vaishno-devi": [villas("Villas for sale in Ahmedabad"), penthouses("Penthouses and duplexes in Ahmedabad"), apartments("Apartments in Ahmedabad")],
  "/locations/shela": [villas("Villas in Ahmedabad"), apartments("Luxury flats in Ahmedabad"), penthouses("Penthouses in Ahmedabad")],
  "/locations/science-city": [apartments("Luxury apartments in Ahmedabad"), penthouses("Penthouses for sale in Ahmedabad"), villas("Luxury villas in Ahmedabad")],
  "/locations/rajpath-rangoli-road": [villas("Bungalows in Ahmedabad"), apartments("Luxury flats in Ahmedabad"), penthouses("Penthouses in Ahmedabad")],
  "/locations/rajpath-club": [villas("Bungalows for sale in Ahmedabad"), apartments("Luxury apartments in Ahmedabad"), penthouses("Penthouses in Ahmedabad")],

  // Villa and bungalow areas that also have apartments
  "/locations/shilaj": [villas("Luxury villas in Ahmedabad"), apartments("Luxury apartments in Ahmedabad")],
  "/locations/rancharda": [villas("Villas in Ahmedabad"), apartments("Apartments in Ahmedabad")],
  "/locations/bhadaj": [villas("Villas for sale in Ahmedabad"), apartments("Luxury flats in Ahmedabad")],
  "/locations/sanand": [villas("Villas in Ahmedabad"), apartments("Apartments in Ahmedabad")],
  "/locations/sp-ring-road": [villas("Luxury villas in Ahmedabad"), apartments("Luxury apartments in Ahmedabad")],
  "/locations/nandoli": [villas("Villas for sale in Ahmedabad")],
  "/locations/nalsarovar-belt": [villas("Villas in Ahmedabad")],

  // Established areas: apartments, with bungalows on some streets
  "/locations/bodakdev": [apartments("Luxury flats in Ahmedabad"), villas("Bungalows in Ahmedabad")],
  "/locations/satellite": [apartments("Luxury apartments in Ahmedabad"), villas("Bungalows for sale in Ahmedabad")],
  "/locations/vastrapur": [apartments("Luxury flats in Ahmedabad"), villas("Bungalows in Ahmedabad")],
  "/locations/navrangpura": [apartments("Luxury apartments in Ahmedabad"), villas("Bungalows in Ahmedabad")],
  "/locations/ambawadi": [apartments("Apartments in Ahmedabad"), villas("Villas and bungalows in Ahmedabad")],

  // Apartment areas
  "/locations/sg-highway": [apartments("Luxury flats in Ahmedabad"), penthouses("Penthouses in Ahmedabad")],
  "/locations/science-park": [apartments("Luxury apartments in Ahmedabad"), penthouses("Penthouses in Ahmedabad")],
  "/locations/karnavati-club": [apartments("Luxury apartments in Ahmedabad"), penthouses("Penthouses for sale in Ahmedabad")],
  "/locations/palladium-mall": [apartments("Luxury flats in Ahmedabad"), penthouses("Penthouses in Ahmedabad")],
  "/locations/prahlad-nagar": [apartments("Luxury flats in Ahmedabad")],
  "/locations/nehru-nagar": [apartments("Luxury apartments in Ahmedabad")],
  "/locations/cg-road": [apartments("Apartments in Ahmedabad")],
  "/locations/hebatpur": [apartments("Luxury flats in Ahmedabad")],
  "/locations/zydus-hospital": [apartments("Luxury apartments in Ahmedabad")],

  // All areas
  "/locations": [apartments("Luxury apartments in Ahmedabad"), villas("Villas and bungalows in Ahmedabad"), penthouses("Penthouses in Ahmedabad")],

  // Buyer and consultant pages
  "/luxury-villas-ahmedabad": [apartments("Luxury apartments in Ahmedabad"), penthouses("Penthouses in Ahmedabad")],
  "/luxury-apartments-ahmedabad": [villas("Villas and bungalows in Ahmedabad")],
  "/penthouses-ahmedabad": [villas("Luxury villas in Ahmedabad")],
  "/real-estate-consultant-ahmedabad": [apartments("Luxury flats in Ahmedabad"), villas("Villas for sale in Ahmedabad"), penthouses("Penthouses in Ahmedabad")],
  "/luxury-property-consultant-ahmedabad": [apartments("Luxury apartments in Ahmedabad"), penthouses("Penthouses for sale in Ahmedabad"), villas("Luxury villas in Ahmedabad")],

  // Comparison guides
  "/compare/luxury-flats-vs-villas-ahmedabad": [apartments("Luxury flats in Ahmedabad"), villas("Villas in Ahmedabad")],
  "/compare/new-launch-vs-resale-ahmedabad": [apartments("Luxury apartments in Ahmedabad"), villas("Villas and bungalows in Ahmedabad")],
  "/compare/under-construction-vs-ready-to-move": [apartments("Luxury flats in Ahmedabad"), penthouses("Penthouses in Ahmedabad")],
  "/compare/thaltej-vs-bodakdev-investment": [apartments("Luxury apartments in Ahmedabad"), villas("Bungalows in Ahmedabad")],
  "/compare/sg-highway-vs-iscon-ambli-road": [apartments("Luxury flats in Ahmedabad"), penthouses("Penthouses for sale in Ahmedabad")],
  "/compare/thaltej-vs-shilaj": [villas("Villas in Ahmedabad"), apartments("Luxury apartments in Ahmedabad")],
  "/compare/bodakdev-vs-vastrapur": [apartments("Luxury flats in Ahmedabad"), villas("Bungalows in Ahmedabad")],
  "/compare/nehrunagar-vs-western-ahmedabad": [apartments("Luxury apartments in Ahmedabad")],
  "/compare/penthouse-vs-duplex-ahmedabad": [apartments("Luxury apartments in Ahmedabad")],

  // Investment guides
  "/invest/high-roi-luxury-property-ahmedabad": [apartments("Luxury flats in Ahmedabad"), villas("Villas in Ahmedabad"), penthouses("Penthouses in Ahmedabad")],
  "/invest/nri-property-investment-guide-ahmedabad": [apartments("Luxury apartments in Ahmedabad"), villas("Villas for sale in Ahmedabad")],
  "/invest/thaltej-investment-guide": [apartments("Luxury apartments in Ahmedabad"), villas("Villas and bungalows in Ahmedabad"), penthouses("Penthouses in Ahmedabad")],
  "/invest/sg-highway-luxury-investment-guide": [apartments("Luxury flats in Ahmedabad"), penthouses("Penthouses in Ahmedabad")],
  "/invest/commonwealth-games-2030-ahmedabad-property": [villas("Villas in Ahmedabad"), apartments("Luxury apartments in Ahmedabad")],
  "/invest/ahmedabad-olympics-2036-property": [villas("Luxury villas in Ahmedabad"), apartments("Luxury flats in Ahmedabad")],

  // Buyer education
  "/learn/jantri-rates-ahmedabad": [villas("Villas and bungalows for sale in Ahmedabad"), apartments("Luxury apartments in Ahmedabad")],
  "/learn/rera-gujarat-guide": [apartments("Luxury flats in Ahmedabad"), villas("Villas in Ahmedabad")],
  "/learn/carpet-area-vs-built-up-area": [apartments("Luxury apartments in Ahmedabad"), penthouses("Penthouses in Ahmedabad")],
  "/learn/how-to-buy-property-as-nri-ahmedabad": [apartments("Luxury flats in Ahmedabad"), villas("Villas and bungalows in Ahmedabad"), penthouses("Penthouses in Ahmedabad")],
  "/learn/luxury-homes-business-families-ahmedabad": [villas("Luxury villas in Ahmedabad"), penthouses("Penthouses in Ahmedabad")],
  "/learn/multigenerational-luxury-residences-ahmedabad": [apartments("Luxury apartments in Ahmedabad"), penthouses("Penthouses and duplexes in Ahmedabad")],
  "/learn/luxury-homes-near-corporate-offices-ahmedabad": [apartments("Luxury apartments in Ahmedabad"), penthouses("Penthouses in Ahmedabad")],
  "/learn/luxury-properties-near-schools-ahmedabad": [apartments("Luxury flats in Ahmedabad"), villas("Villas in Ahmedabad")],
  "/learn/evaluate-luxury-property-developer-ahmedabad": [apartments("Luxury apartments in Ahmedabad"), villas("Villas in Ahmedabad")],
  "/learn/inspect-luxury-sample-apartment": [penthouses("Penthouses in Ahmedabad")],
  "/learn/compare-two-luxury-projects-ahmedabad": [apartments("Luxury flats in Ahmedabad"), penthouses("Penthouses in Ahmedabad")],
};

export function getBuyerPageLinks(href: string): BuyerPageLink[] {
  return BUYER_PAGE_LINKS[href] ?? [];
}
