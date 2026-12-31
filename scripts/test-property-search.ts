/**
 * /properties search: how buyers really type, checked against the listing data.
 * Run: npx tsx scripts/test-property-search.ts
 */
import assert from "node:assert/strict";
import { STATIC_PROPERTIES, hideOnRequestPrice } from "../src/lib/data/properties";
import { buildListingTable } from "../src/components/seo/FactTable";
import { bhkCounts, NO_SELECTION, parsePropertySearch, searchHomes } from "../src/lib/property-search";
import type { StaticProperty } from "../src/lib/data/properties";

const ALL = STATIC_PROPERTIES;
let passed = 0;

function ids(list: StaticProperty[]) {
  return list.map((p) => p.id).sort();
}
function find(query: string) {
  return searchHomes(ALL, query);
}
function same(a: string, b: string) {
  assert.deepEqual(ids(find(a).matches), ids(find(b).matches), `"${a}" and "${b}" should find the same homes`);
  passed++;
}
function some(query: string, check: (p: StaticProperty) => boolean, label: string) {
  const { matches } = find(query);
  assert.ok(matches.length > 0, `"${query}" should find at least one home`);
  for (const p of matches) assert.ok(check(p), `"${query}" returned ${p.configuration} (${p.locationLabel}), which is not ${label}`);
  passed++;
}
function none(query: string) {
  const r = find(query);
  assert.equal(r.matches.length, 0, `"${query}" should have no exact match, got ${r.matches.length}`);
  assert.ok(r.closest.length > 0, `"${query}" should still show closest homes`);
  passed++;
}

// Label and area slug: one listing is filed under Thaltej but labelled "Shilaj".
const loc = (p: StaticProperty) => `${p.locationLabel} ${p.location}`.toLowerCase().replace(/[^a-z]/g, "");
const cfg = (p: StaticProperty) => p.configuration.toLowerCase();
const hasBhk = (n: number) => (p: StaticProperty) => new RegExp(`\\b${n}\\b[^|]*bhk|\\b${n}\\s*bhk`).test(cfg(p).replace(/&|,/g, " "));
const isVilla = (p: StaticProperty) => p.category === "villa" || p.category === "bungalow" || /villa|bungalow/.test(cfg(p));

// ── Parsing ──
assert.deepEqual(parsePropertySearch("4bhk").bhk, [4]); passed++;
assert.deepEqual(parsePropertySearch("4 & 5 BHK").bhk, [4, 5]); passed++;
assert.deepEqual(parsePropertySearch("4/5 bhk").bhk, [4, 5]); passed++;
assert.deepEqual(parsePropertySearch("3 to 5 bhk").bhk, [3, 4, 5]); passed++;
assert.deepEqual(parsePropertySearch("four bhk").bhk, [4]); passed++;
assert.deepEqual(parsePropertySearch("4 bedroom flat").bhk, [4]); passed++;
assert.deepEqual(parsePropertySearch("under 5 cr").bhk, [], "a budget is not a BHK"); passed++;
assert.deepEqual(parsePropertySearch("5.5 crore 4 bhk").bhk, [4]); passed++;
assert.deepEqual(parsePropertySearch("Iscon Ambli Road").areas, ["iskon"]); passed++;
assert.deepEqual(parsePropertySearch("thaltaj").areas, ["thaltej"], "typo in area"); passed++;
assert.deepEqual(parsePropertySearch("penthous").types, ["penthouse"], "typo in type"); passed++;
assert.deepEqual(parsePropertySearch("ready to move").statuses, ["ready-to-move"]); passed++;
assert.deepEqual(parsePropertySearch("luxury homes in ahmedabad for sale").words, [], "filler words ignored"); passed++;

// ── Spelling variants find the same homes ──
same("4bhk", "4 BHK");
same("4 bhk", "4-bhk");
same("4BHK", "four bhk");
same("iskcon", "iskon");
same("iscon", "Iskon-Ambli");
same("ISKCON AMBLI ROAD", "iskon ambli");
same("sindhubhavan", "Sindhu Bhavan");
same("sindhu bhawan road", "sindhu bhavan");
same("sbr", "sindhu bhavan");
same("SG Highway", "sg road");
same("vaishnodevi", "vaishno devi");
same("flat", "apartment");
same("flats", "apartments");
same("villa", "bungalow");
same("villas", "Villa");
same("penthouses", "penthouse");
same("luxury 4 bhk flats in ahmedabad", "4 bhk flat");
same("thaltaj", "thaltej");
same("bodakdeo", "bodakdev");
same("Shilaj villa", "villa shilaj");
same("4 BHK Sindhu Bhavan", "sindhu bhavan 4bhk");
same("RTM", "ready to move");

// ── Each kind of search returns only what was asked ──
some("4bhk", hasBhk(4), "4 BHK");
some("5 bhk", hasBhk(5), "5 BHK");
some("6 bhk", hasBhk(6), "6 BHK");
some("3 bhk", hasBhk(3), "3 BHK");
some("4", hasBhk(4), "4 BHK (a lone number)");
some("villa", isVilla, "a villa");
some("bungalow", isVilla, "a villa/bungalow");
some("penthouse", (p) => /penthouse/.test(`${cfg(p)} ${p.sizeRange} ${p.suitableFor ?? ""}`.toLowerCase()), "a penthouse");
some("duplex", (p) => /duplex/.test(`${cfg(p)} ${p.sizeRange} ${p.suitableFor ?? ""}`.toLowerCase()), "a duplex");
some("plot", (p) => p.category === "plot" || /plot/.test(cfg(p)), "a plot");
some("flat", (p) => ["apartment", "penthouse", "duplex"].includes(p.category), "an apartment");
some("thaltej", (p) => loc(p).includes("thaltej"), "in Thaltej");
some("bodakdev", (p) => loc(p).includes("bodakdev"), "in Bodakdev");
some("ambli", (p) => loc(p).includes("ambli"), "on Iskon-Ambli");
some("shilaj", (p) => loc(p).includes("shilaj"), "in Shilaj");
some("vastrapur", (p) => loc(p).includes("vastrapur"), "in Vastrapur");
some("nehru nagar", (p) => loc(p).includes("nehrunagar"), "in Nehru Nagar");
some("ready to move", (p) => p.status === "ready-to-move", "ready to move");
some("under construction", (p) => p.status === "under-construction", "under construction");
some("new launch", (p) => p.status === "pre-launch" || p.status === "newly-launched", "a new launch");
some("near possession", (p) => p.status === "near-possession", "near possession");
some("4 bhk villa shilaj", (p) => isVilla(p) && loc(p).includes("shilaj") && hasBhk(4)(p), "a 4 BHK villa in Shilaj");
some("5 bhk penthouse iskon", (p) => /penthouse/.test(cfg(p)) && loc(p).includes("iskon") && hasBhk(5)(p), "a 5 BHK penthouse on Iskon-Ambli");
some("ready to move 4 bhk bodakdev", (p) => p.status === "ready-to-move" && loc(p).includes("bodakdev") && hasBhk(4)(p), "ready 4 BHK in Bodakdev");
some("thaltej bodakdev", (p) => loc(p).includes("thaltej") || loc(p).includes("bodakdev"), "in Thaltej or Bodakdev");
some("villa or penthouse", (p) => isVilla(p) || /penthouse/.test(cfg(p)), "a villa or penthouse");

// "3 BHK" used to match 14 homes because "3" appeared inside other numbers.
assert.ok(find("3 bhk").matches.length <= 3, `"3 bhk" should only find real 3 BHK homes, got ${find("3 bhk").matches.length}`); passed++;
assert.ok(find("4").matches.length < ALL.length, `"4" alone should not match everything`); passed++;

// ── Nothing matches → closest homes, never an empty page ──
none("shela villa");
none("bopal");
none("7 bhk villa");
none("ikebana"); // project names are not searchable
none("xyzzy");
assert.ok(find("shela villa").closest.every(isVilla), "closest for 'shela villa' should be villas"); passed++;
assert.ok(find("bopal").closest.some((p) => /ambli|shilaj/.test(loc(p))), "closest for Bopal should be Ambli/Shilaj homes"); passed++;
assert.ok(find("sg highway").closest.every((p) => /sindhubhavan|thaltej|bodakdev|sghighway/.test(loc(p))), "closest for SG Highway should be homes just off it"); passed++;
assert.ok(find("7 bhk villa").closest.every(isVilla), "closest for '7 bhk villa' keeps the type"); passed++;

// ── An area without homes: a clear message and only its neighbours (23 Dec 2026) ──
const noBodakdev = ALL.filter((p) => !loc(p).includes("bodakdev"));
const bodakdev = searchHomes(noBodakdev, "bodakdev");
assert.deepEqual(bodakdev.emptyAreas, ["Bodakdev"]); passed++;
assert.equal(bodakdev.closestKind, "nearby"); passed++;
assert.ok(bodakdev.closest.length > 0 && bodakdev.closest.every((p) => /sindhubhavan|thaltej/.test(loc(p))), "Bodakdev offers only Sindhu Bhavan and Thaltej"); passed++;
for (const far of ["gift city penthouse", "maninagar", "gandhinagar 4 bhk"]) {
  const r = find(far);
  assert.equal(r.matches.length + r.closest.length, 0, `"${far}" must not show homes from across the city`);
  assert.equal(r.emptyAreas.length, 1); passed++;
}
assert.deepEqual(find("thaltej").emptyAreas, []); passed++;

// ── "Price on Request": the saved price never reaches a public page ──
assert.deepEqual(ALL.filter((p) => p.priceOnRequest && p.price).map((p) => p.slug), []); passed++;
assert.equal(hideOnRequestPrice({ price: "₹8.00 Cr", priceOnRequest: true }).price, undefined); passed++;
assert.equal(hideOnRequestPrice({ price: "₹8.00 Cr", priceOnRequest: false }).price, "₹8.00 Cr"); passed++;
const table = buildListingTable({ heading: "", intro: "" }, [{ ...ALL[0], status: "ready-to-move", price: "₹8.00 Cr", priceOnRequest: true }]);
assert.equal(table.rows[0].cells.at(-1), "Price on Request"); passed++;

// ── Budget: homes stay; only a visible price outside the budget is left out; hidden prices never leak ──
const priced = (id: string, price: string | undefined, priceOnRequest: boolean) => ({ ...ALL[0], id, price, priceOnRequest });
const homes = [priced("shown-6-9", "₹6.20 Cr – ₹9.50 Cr", false), priced("shown-14", "₹14.50 Cr", false), priced("hidden-8", "₹8.00 Cr", true), priced("none", undefined, false)];
const within = (q: string) => searchHomes(homes, q).matches.map((p) => p.id);
assert.deepEqual(within("under 5 cr"), ["hidden-8", "none"]); passed++;
assert.deepEqual(within("under 7 cr"), ["shown-6-9", "hidden-8", "none"]); passed++;
assert.deepEqual(within("7 crore"), ["shown-6-9", "hidden-8", "none"]); passed++;
assert.deepEqual(within("above 10 cr"), ["shown-14", "hidden-8", "none"]); passed++;
assert.deepEqual(within("10 to 15 cr"), ["shown-14", "hidden-8", "none"]); passed++;
assert.deepEqual(within("10 cr to 15 cr"), ["shown-14", "hidden-8", "none"]); passed++;
assert.deepEqual(within("50 lakh"), ["hidden-8", "none"]); passed++;
assert.equal(within("₹5").length, 4, "an amount without a unit is not a limit"); passed++;
some("4 bhk under 5 cr", hasBhk(4), "4 BHK");

// ── Exact BHK first ──
for (const n of [4, 5]) {
  const extra = find(`${n} bhk`).matches.map((p) => bhkCounts(p).size);
  assert.deepEqual(extra, [...extra].sort((a, b) => a - b), `only-${n} BHK homes come first`); passed++;
}

// ── Unfinished words, for the drop-down list ──
same("4 bhk thal", "4 bhk thaltej");
same("pent", "penthouse");
same("sind", "sindhu bhavan");
assert.deepEqual(parsePropertySearch("sat").areas, ["satellite"]); passed++;

// ── Menus and typed words together ──
const menus = (query: string, sel: Partial<typeof NO_SELECTION>) => searchHomes(ALL, query, { ...NO_SELECTION, ...sel });
assert.deepEqual(ids(menus("", { bhk: 5 }).matches), ids(find("5 bhk").matches)); passed++;
assert.deepEqual(ids(menus("thaltej", { bhk: 4 }).matches), ids(find("4 bhk thaltej").matches)); passed++;
assert.ok(menus("", { category: "penthouse", bhk: 5 }).matches.every((p) => /penthouse/.test(`${cfg(p)} ${p.sizeRange} ${p.suitableFor ?? ""}`.toLowerCase()) && hasBhk(5)(p))); passed++;
assert.ok(menus("", { location: "sg-highway" }).closest.every((p) => /sindhubhavan|thaltej|bodakdev/.test(loc(p)))); passed++;

// ── Robustness: odd input never throws and never returns duplicates ──
const odd = ["", "   ", "!!!", "4 bhk 4 bhk", "BHK", "₹", "4&5", "4 , 5 bhk", "(thaltej)", "thaltej.", "a", "🙂 villa",
  "4bhk5bhk", "sindhu-bhavan", "Iskon–Ambli", "ÀMBLI", "100000000 cr", "rs 5", "₹5 cr", "4 bhk in 5 cr", ".".repeat(500)];
for (const q of odd) {
  const r = find(q);
  assert.equal(new Set(ids(r.matches)).size, r.matches.length, `duplicates for ${JSON.stringify(q)}`);
  assert.ok(r.matches.length > 0 || r.closest.length > 0 || r.emptyAreas.length > 0, `${JSON.stringify(q)} leaves the page empty`);
  passed++;
}
same("", "luxury homes ahmedabad");
assert.equal(find("").matches.length, ALL.length); passed++;

console.log(`property search: ${passed} checks passed`);
