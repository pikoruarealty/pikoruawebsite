import { PAGE_MERGES } from "../src/lib/data/page-merges";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getPublishedBlogPosts, resolvePublicBlogPost, STATIC_BLOG_POSTS } from "@/lib/data/blog";
import { getRenderableGeoPages, getRenderablePublicPaths, getSitemapPropertySlugs } from "@/lib/data/public-routes";
import type { BlogPost } from "@/types/blog";
import { ABROAD_CALL_FALLBACK_HREF, ABROAD_COUNTRY_LINKS, showsBuyingFromAbroad } from "@/lib/data/buying-from-abroad";
import { describeCallTime, windowInIst } from "@/lib/call-time";
import { mentionsReturnFigures } from "@/lib/data/returns-disclaimer";
import { getCountryCallingCode, type CountryCode, type MetadataJson } from "libphonenumber-js/core";
import phoneMetadata from "libphonenumber-js/max/metadata";
import { contactSchema } from "@/lib/validations/lead";
import { resolvePhone } from "@/lib/phone";
import { PHONE_COUNTRIES, phoneCountryForZone } from "@/lib/phone-countries";
import { contactChannelOf } from "@/lib/contact-channel";

function getBaseline404Paths(): string[] {
  return readFileSync("docs/seo/baseline-live-2026-10-29.csv", "utf8")
    .split(/\r?\n/)
    .slice(1)
    .flatMap((line) => {
      const match = line.match(/^"([^\"]+)","(\d{3})"/);
      if (!match || match[2] !== "404") return [];
      return [new URL(match[1]).pathname];
    });
}

// Lead forms: every way people really type a phone number, by the country the form sends.
for (const [typed, country, saved] of [
  ["98250 41376", undefined, "+919825041376"],
  ["09825041376", undefined, "+919825041376"],
  ["91 98250 41376", undefined, "+919825041376"],
  ["0091 9825041376", undefined, "+919825041376"],
  ["+91 (0) 98250 41376", undefined, "+919825041376"],
  ["+9825041376", undefined, "+919825041376"],
  ["૯૮૨૫૦૪૧૩૭૬", undefined, "+919825041376"],
  ["\u202a+91 98250 41376\u202c", undefined, "+919825041376"],
  ["9825041376 / 9898012345", undefined, "+919825041376"],
  ["98888 88888", undefined, "+919888888888"],
  ["079 2685 1234", undefined, "+917926851234"],
  ["(732) 555-0148", "US", "+17325550148"],
  ["416-555-0123", "US", "+14165550123"],
  ["9825041376", "US", "+919825041376"],
  ["07911 123456", "GB", "+447911123456"],
  ["0044 7911 123456", undefined, "+447911123456"],
  ["050 123 4567", "AE", "+971501234567"],
  ["12345", undefined, null],
  ["9999999999", undefined, null],
  ["1234567890", undefined, null],
  ["", undefined, null],
] as const) {
  assert.equal(resolvePhone(typed, country)?.number ?? null, saved, `phone ${typed} (${country ?? "no country"})`);
}
assert.equal(phoneCountryForZone("America/New_York"), "US");
assert.equal(phoneCountryForZone("Asia/Calcutta"), "IN");
assert.equal(phoneCountryForZone("America/Sao_Paulo"), "");
for (const country of PHONE_COUNTRIES) {
  assert.equal(`+${getCountryCallingCode(country.id as CountryCode, phoneMetadata as unknown as MetadataJson)}`, country.code, `calling code of ${country.label}`);
}

// ...and only an enquiry we couldn't answer is refused.
const enquiry = { phone: "9825041376", consent: true };
for (const name of ["KK", "Nana", "Shah, Rakesh", "Mr Shah (HUF)", "Priya & Rakesh Shah", "રાકેશ પટેલ", "D'Souza", "Dr. R. K. Patel", "Ng"]) {
  assert.equal(contactSchema.safeParse({ ...enquiry, name }).success, true, `name ${name} must be accepted`);
}
for (const name of ["", "1", "aaaa", "asdasd", "sdfghjk", "http://spam.example"]) {
  assert.equal(contactSchema.safeParse({ ...enquiry, name }).success, false, `name ${name} must be refused`);
}
const messy = contactSchema.safeParse({
  ...enquiry,
  name: "Jay Shah",
  message: "x".repeat(9000),
  whatsapp: "same",
  category: "castle",
  budgetBand: 7,
  utm: { utm_source: 1 },
  interest: null,
});
assert.equal(messy.success, true, "bad optional fields never block a lead");
for (const [typed, saved] of [[" Jay@Gmail.com ", "jay@gmail.com"], ["", undefined], ["jay@gmail", undefined], ["x@mailinator.com", undefined]] as const) {
  const result = contactSchema.safeParse({ ...enquiry, name: "Jay Shah", email: typed });
  assert.equal(result.success, true, `email "${typed}" must not block a lead`);
  assert.equal(result.data?.email, saved);
}

// The contact tap counter recognises every kind of contact link, and only those.
assert.equal(contactChannelOf("https://wa.me/916354359222?text=Hi"), "whatsapp");
assert.equal(contactChannelOf("tel:+916354359222"), "phone");
assert.equal(contactChannelOf("mailto:info@pikorua.in"), "email");
assert.equal(contactChannelOf("/cdn-cgi/l/email-protection#ab12"), "email");
assert.equal(contactChannelOf("/contact"), null);
assert.equal(contactChannelOf(null), null);

const baseline404Paths = getBaseline404Paths();
assert.equal(baseline404Paths.length, 29, "the saved live baseline should contain all 29 route 404s");

const publicPaths = getRenderablePublicPaths();
for (const path of baseline404Paths) {
  assert.equal(publicPaths.has(path), false, `404 route must stay out of generated links and sitemaps: ${path}`);
}

const renderableGeoPages = getRenderableGeoPages();
assert.equal(
  new Set(renderableGeoPages.map((page) => page.href)).size,
  renderableGeoPages.length,
  "renderable geo pages must have unique sitemap hrefs"
);
assert.ok(publicPaths.has("/locations/rajpath-club"), "a mapped locality page should remain public");

const staticPost = STATIC_BLOG_POSTS[0];
const databasePost: BlogPost = {
  ...staticPost,
  id: "db-copy",
  title: "Database version",
  isActive: true,
  pendingReview: false,
};
const inactivePost: BlogPost = { ...databasePost, isActive: false };
const pendingPost: BlogPost = { ...databasePost, pendingReview: true };

assert.equal(resolvePublicBlogPost(staticPost.slug, null), staticPost, "static-only posts should stay public");
assert.equal(resolvePublicBlogPost(databasePost.slug, databasePost), databasePost, "published database posts should render");
assert.equal(resolvePublicBlogPost(inactivePost.slug, inactivePost), null, "inactive rows must suppress static fallback");
assert.equal(resolvePublicBlogPost(pendingPost.slug, pendingPost), null, "review drafts must not render publicly");

const staticFallbacksWithDatabaseRows = getPublishedBlogPosts([inactivePost]);
assert.equal(
  staticFallbacksWithDatabaseRows.some((post) => post.slug === staticPost.slug),
  false,
  "an inactive database row must suppress its same-slug static sitemap entry"
);

const duplicateDbPost: BlogPost = { ...databasePost, id: "duplicate-db-copy" };
const publishedWithStaticOnly = getPublishedBlogPosts([inactivePost, databasePost, duplicateDbPost]);
assert.equal(
  publishedWithStaticOnly.filter((post) => post.slug === staticPost.slug).length,
  1,
  "a canonical blog slug should appear only once in the public sitemap"
);
assert.ok(
  publishedWithStaticOnly.some((post) => post.slug === STATIC_BLOG_POSTS[1].slug),
  "static-only posts should remain listed when published database posts exist"
);

// Every DB post unpublished: the remaining static posts stay public, but the
// ones a DB row withdrew do not come back (blog index, feed and llms.txt use
// this same list).
const withdrawnOnly = getPublishedBlogPosts([inactivePost, { ...pendingPost, id: "pending", slug: STATIC_BLOG_POSTS[1].slug }]);
assert.deepEqual(
  withdrawnOnly.map((post) => post.slug),
  STATIC_BLOG_POSTS.slice(2).filter((post) => !PAGE_MERGES[`/blog/${post.slug}`]).map((post) => post.slug),
  "with no published DB rows, only static posts without a DB row are public"
);

// A blog post merged into another page (page-merges.ts) redirects there, so
// it must leave the blog index, sitemap and feeds.
assert.ok(
  !getPublishedBlogPosts([]).some((post) => PAGE_MERGES[`/blog/${post.slug}`]),
  "merged blog posts must not be listed"
);

// Property sitemap: the detail route renders a DB row whenever one exists,
// so an inactive row must hide its same-slug static entry as well.
const [staticA, staticB] = ["static-a", "static-b"];
const propertySlugs = getSitemapPropertySlugs(
  [
    { slug: staticA, isActive: false },
    { slug: "db-only-active", isActive: true },
    { slug: "db-only-inactive", isActive: false },
    { slug: "5-bhk-3300-6300-sindhu-bhavan", isActive: true },
  ],
  [staticA, staticB]
);
assert.deepEqual(propertySlugs.sort(), ["db-only-active", staticB].sort(), "property sitemap: active DB + unowned static, no redirects");

// "Buying from abroad" block: on every page except NRI pages; every country
// guide it links to, and the fallback call target, must render.
{
  const renderable = getRenderablePublicPaths();
  for (const { href } of ABROAD_COUNTRY_LINKS) {
    assert.ok(renderable.has(href), `buying-from-abroad country link does not render: ${href}`);
  }
  assert.ok(renderable.has(ABROAD_CALL_FALLBACK_HREF.split("#")[0]), "buying-from-abroad fallback call page must render");
  for (const path of ["/", "/properties", "/luxury-apartments-ahmedabad", "/locations/bodakdev", "/learn/rera-gujarat-guide", "/invest/commonwealth-games-2030-ahmedabad-property", "/blog/sindhu-bhavan-road-luxury-market-guide", "/locations/vaishno-devi-circle"]) {
    assert.ok(showsBuyingFromAbroad(path), `buying-from-abroad should show on ${path}`);
  }
  for (const path of ["/nri", "/nri/usa", "/nri/uk/buy-property-ahmedabad", "/nri-property-from-uk", "/invest/nri-property-investment-guide-ahmedabad", "/blog/nri-guide-asset-curation-gujarat", "/learn/how-to-buy-property-as-nri-ahmedabad"]) {
    assert.ok(!showsBuyingFromAbroad(path), `buying-from-abroad should not show on NRI page ${path}`);
  }
}

// Call-time line: visitor's window plus the India time, within the 100-char limit.
{
  const winter = new Date("2026-01-15T12:00:00Z");
  const summer = new Date("2026-07-15T12:00:00Z");
  assert.equal(windowInIst("Europe/London", "evening", winter), "10:30 PM–2:30 AM IST");
  assert.equal(windowInIst("Europe/London", "evening", summer), "9:30 PM–1:30 AM IST");
  assert.equal(windowInIst("America/New_York", "evening", winter), "3:30 AM–7:30 AM IST");
  assert.equal(windowInIst("Asia/Dubai", "morning", winter), "10:30 AM–1:30 PM IST");
  assert.equal(describeCallTime("Europe/London", "evening", winter), "Evening 5–9 PM, London time (10:30 PM–2:30 AM IST)");
  assert.equal(describeCallTime("Asia/Kolkata", "morning", winter), "Morning 9 AM–12 PM, India time");
  assert.equal(describeCallTime("America/Los_Angeles", "any", winter), "Any time, California time");
  assert.equal(describeCallTime("America/Argentina/Buenos_Aires", "afternoon", winter), "Afternoon 12–5 PM, Buenos Aires time (8:30 PM–1:30 AM IST)");
}

// "Returns are not guaranteed" note: return / price-rise figures yes, tax rates no.
for (const text of [
  "Prices could see a 15–20% rise around the Games.",
  "Gross rental yield is 3.2–4.5% in Thaltej.",
  "Values appreciated 30-50% over five years.",
  "An 18–24% annualised total return.",
  "with projections of 15-20% benefits for landowners in the short term",
]) {
  assert.ok(mentionsReturnFigures(text), `should flag return figure: ${text}`);
}
for (const text of [
  "Long-term capital gains are taxed at 12.5% without indexation.",
  "Stamp duty is 4.9% and registration 1%.",
  "No one can promise a price rise.",
]) {
  assert.ok(!mentionsReturnFigures(text), `should not flag: ${text}`);
}

console.log(`SEO routing checks passed: ${baseline404Paths.length} known 404s excluded; blog publication rules aligned.`);
