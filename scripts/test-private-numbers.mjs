// Tests scripts/check-private-numbers.mjs with made-up figures. None are real.
//   node scripts/test-private-numbers.mjs
import { isPrivate, largeFigures, quotesFigure } from "./check-private-numbers.mjs";

const MUST_BLOCK = [
  "The villas page got 987 clicks",
  "Clicks rose from 11 to 22",
  "CTR: 9.9%",
  "| /page | impressions | 98,765 |",
  "1,234 organic impressions last month",
  "a 77% increase in clicks",
  "Average position 9.9 for this search",
  "ranks at 14 for penthouse searches",
  "99 enquiries came from phones",
  "Enquiries: 42",
  "twelve clicks from the UK",
  "clicks almost doubled",
  "we halved our enquiries",
  "about 60% of visitors use a phone",
  "ChatGPT sent 88 visits",
  "88 WhatsApp taps",
  "sessions were around 5,500",
];
const MUST_PASS = [
  "4 BHK enquiries need a clearer next step",
  "Shown often but rarely clicked, just off page one",
  "Penthouses from 3,200 to 15,500 sq.ft., ₹5.5 Cr to ₹15 Cr",
  "- **Check on:** 2027-01-28",
  "- **Baseline:** 2026-11-23 to 2026-12-20 in Search Console",
  "Clicks compared with the previous 28 days",
  "Added 5 FAQs and 2 tables for NRI visitors",
  "CTR rewrites for 3 pages",
  "Leads to the enquiry form on /luxury-4bhk-ahmedabad",
  "Homes near SG Highway, 8 km from the airport",
  "The Commonwealth Games in 2030 and enquiries about them",
];
// Normal website wording, checked with the lighter rule used for page content.
const SITE_MUST_PASS = [
  "PIKORUA has facilitated 80+ NRI transactions from 12 countries",
  "1500+ Happy Clients",
  "Plan 2 site visits before you decide",
  "Position the living room to face north; 3 options are common",
  "The road leads 5 km west to Shilaj",
  "Rental yields of 2-3% are common for users of managed apartments",
];
const SITE_MUST_BLOCK = ["// winner: 987 clicks / 12,345 impressions", "This guide had 4,321 impressions", "average position 9.9"];

const failures = [];
const expect = (ok, label) => ok || failures.push(label);
MUST_BLOCK.forEach((line) => expect(isPrivate(line), `should block: ${line}`));
MUST_PASS.forEach((line) => expect(!isPrivate(line), `should pass: ${line}`));
SITE_MUST_PASS.forEach((line) => expect(!isPrivate(line, false), `page content should pass: ${line}`));
SITE_MUST_BLOCK.forEach((line) => expect(isPrivate(line, false), `page content should be blocked: ${line}`));

const figures = largeFigures({ pages: [{ page: "/x", impressions: 98765, clicks: 12 }] });
expect(quotesFigure("We saw 98,765 of them", figures), "exact figure from the data, with a comma");
expect(quotesFigure("We saw 98765 of them", figures), "exact figure from the data");
expect(!quotesFigure("A plot of 98,765 sq.ft.", figures), "a property size that happens to match");

if (failures.length) {
  console.error(`[test-private-numbers] FAIL\n  ${failures.join("\n  ")}`);
  process.exit(1);
}
console.log(`[test-private-numbers] PASS: ${MUST_BLOCK.length + MUST_PASS.length + SITE_MUST_PASS.length + SITE_MUST_BLOCK.length + 3} cases`);
