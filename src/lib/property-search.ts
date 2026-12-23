/**
 * Search for /properties: the typing box together with the Area, Type and BHK
 * menus. One function, `searchHomes()`, feeds both the drop-down list of homes
 * and the grid, so they can never disagree.
 *
 * The query is read the way buyers actually type:
 *   areas      "iskcon", "Iscon Ambli", "sindhubhavan", "SG Road", "vaishnodevi"
 *   BHK        "4bhk", "4 BHK", "4/5 bhk", "4 & 5 BHK", "four bhk", "4 bedroom", a lone "4"
 *   home type  "flat(s)", "apartment", "villa", "bungalow", "penthouse", "duplex", "plot"
 *   status     "ready to move", "RTM", "under construction", "new launch", "near possession"
 * plus small typos ("thaltaj", "penthous", "vila"). Numbers only match whole
 * BHK counts, so "3 BHK" no longer matches every "13" or "1,300 sq.ft.".
 *
 * Several areas or types widen the search ("thaltej bodakdev" = either);
 * different kinds narrow it ("4 BHK villa Shilaj" = all three).
 *
 * Order: homes that are only the asked BHK come before mixed "4 & 5 BHK" ones.
 *
 * Budgets ("under 5 cr", "50 lakh"; user decision, 23 Dec 2026): the homes stay,
 * the page says prices are shared on request, and only homes whose VISIBLE price
 * is outside the budget are left out. A price saved on a "Price on Request" home
 * is never used: leaving that home out would give its price away.
 *
 * An area without homes (user decision, 23 Dec 2026): only homes from areas next
 * to it are offered, labelled as nearby; if there are none, just the message.
 *
 * Project names are not searchable (no project names in public search).
 */

import type { StaticProperty } from "@/lib/data/properties";
import { propertyMatchesCategoryIntent } from "@/lib/propertyFilters";
import { LOCATION_LABELS, PROPERTY_STATUS_LABELS, RESIDENTIAL_CATEGORY_LABELS } from "@/types";
import type { LocationSlug, PropertyStatus, ResidentialCategory } from "@/types";

type TypeKey = "apartment" | "villa" | "penthouse" | "duplex" | "simplex" | "plot" | "office" | "showroom" | "investment";

export interface ParsedPropertySearch {
  /** Compact area keys, e.g. "iskon", "sindhubhavan". */
  areas: string[];
  bhk: number[];
  types: TypeKey[];
  statuses: PropertyStatus[];
  /** Words that are none of the above; each must appear on the card. */
  words: string[];
  /** Budget phrases found ("under 5 cr"); see header. */
  budget: string[];
}

/** What is chosen in the menus and filters, next to the typed words. */
export interface PropertySelection {
  category: "" | ResidentialCategory;
  location: "" | LocationSlug;
  /** A listing's own area label, e.g. "Sindhu Bhavan Road". */
  area: string;
  bhk: number | null;
}

export const NO_SELECTION: PropertySelection = { category: "", location: "", area: "", bhk: null };

export interface PropertySearchResult {
  parsed: ParsedPropertySearch;
  matches: StaticProperty[];
  /** Only when nothing matches: the nearest homes we do have (may be empty for an area far from our homes). */
  closest: StaticProperty[];
  /** How `closest` relates to the search, for its heading. */
  closestKind: "nearby" | "same-area" | "closest";
  /** Names of the searched areas, when we list no home in any of them. */
  emptyAreas: string[];
}

// ─── Vocabulary ─────────────────────────────────────────────────────────────

/** Phrases (normalised, space separated) → compact area key. */
const AREA_ALIASES: Record<string, string> = {
  "iskon ambli": "iskon",
  "iskcon ambli": "iskon",
  "iscon ambli": "iskon",
  "iskon ambli road": "iskon",
  "iskcon ambli road": "iskon",
  "iscon ambli road": "iskon",
  iskon: "iskon",
  iskcon: "iskon",
  iscon: "iskon",
  ambli: "ambli",
  "ambli road": "ambli",
  "ambli bopal road": "ambli",
  "sindhu bhavan": "sindhubhavan",
  "sindhu bhawan": "sindhubhavan",
  "sindhu bhavan road": "sindhubhavan",
  "sindhu bhawan road": "sindhubhavan",
  sindhubhavan: "sindhubhavan",
  sindhubhawan: "sindhubhavan",
  sbr: "sindhubhavan",
  "sg highway": "sghighway",
  "s g highway": "sghighway",
  "sg road": "sghighway",
  "s g road": "sghighway",
  sghighway: "sghighway",
  "sarkhej gandhinagar highway": "sghighway",
  thaltej: "thaltej",
  bodakdev: "bodakdev",
  shilaj: "shilaj",
  vastrapur: "vastrapur",
  "vaishno devi": "vaishnodevi",
  "vaishno devi circle": "vaishnodevi",
  vaishnodevi: "vaishnodevi",
  "nehru nagar": "nehrunagar",
  nehrunagar: "nehrunagar",
  nandoli: "nandoli",
  "prahlad nagar": "prahladnagar",
  prahladnagar: "prahladnagar",
  satellite: "satellite",
  "science city": "sciencecity",
  shela: "shela",
  bopal: "bopal",
  "south bopal": "bopal",
  "gift city": "giftcity",
  sanand: "sanand",
  navrangpura: "navrangpura",
  "cg road": "cgroad",
  "drive in road": "driveinroad",
  "drive in": "driveinroad",
  sola: "sola",
  gurukul: "gurukul",
  memnagar: "memnagar",
  hebatpur: "hebatpur",
  ambawadi: "ambawadi",
  paldi: "paldi",
  naranpura: "naranpura",
  gota: "gota",
  jagatpur: "jagatpur",
  chharodi: "chharodi",
  ghuma: "ghuma",
  makarba: "makarba",
  vejalpur: "vejalpur",
  jodhpur: "jodhpur",
  maninagar: "maninagar",
  chandkheda: "chandkheda",
  motera: "motera",
  gandhinagar: "gandhinagar",
};

/** Area key → name to show ("No homes listed in Bodakdev right now"). */
const AREA_NAMES: Record<string, string> = {
  iskon: "Iskon-Ambli Road",
  ambli: "Ambli",
  sindhubhavan: "Sindhu Bhavan Road",
  sghighway: "SG Highway",
  vaishnodevi: "Vaishno Devi",
  nehrunagar: "Nehru Nagar",
  prahladnagar: "Prahlad Nagar",
  sciencecity: "Science City",
  giftcity: "GIFT City",
  cgroad: "CG Road",
  driveinroad: "Drive-In Road",
};

function areaName(key: string): string {
  return AREA_NAMES[key] ?? key.charAt(0).toUpperCase() + key.slice(1);
}

const TYPE_ALIASES: Record<string, TypeKey> = {
  flat: "apartment",
  flats: "apartment",
  apartment: "apartment",
  apartments: "apartment",
  apt: "apartment",
  apts: "apartment",
  condo: "apartment",
  villa: "villa",
  villas: "villa",
  bungalow: "villa",
  bungalows: "villa",
  bunglow: "villa",
  bunglows: "villa",
  house: "villa",
  houses: "villa",
  "independent house": "villa",
  "row house": "villa",
  kothi: "villa",
  penthouse: "penthouse",
  penthouses: "penthouse",
  "pent house": "penthouse",
  duplex: "duplex",
  duplexes: "duplex",
  simplex: "simplex",
  plot: "plot",
  plots: "plot",
  land: "plot",
  "villa plot": "plot",
  "villa plots": "plot",
  office: "office",
  offices: "office",
  showroom: "showroom",
  showrooms: "showroom",
  investment: "investment",
};

const STATUS_ALIASES: Record<string, PropertyStatus> = {
  "ready to move": "ready-to-move",
  "ready to move in": "ready-to-move",
  "ready possession": "ready-to-move",
  ready: "ready-to-move",
  rtm: "ready-to-move",
  "move in": "ready-to-move",
  "under construction": "under-construction",
  uc: "under-construction",
  ongoing: "under-construction",
  "near possession": "near-possession",
  "nearing possession": "near-possession",
  "possession soon": "near-possession",
  "new launch": "pre-launch",
  "newly launched": "newly-launched",
  "pre launch": "pre-launch",
  prelaunch: "pre-launch",
  upcoming: "pre-launch",
  launch: "pre-launch",
  "sample ready": "sample-ready",
  "sample flat": "sample-ready",
};

/**
 * Areas right next to each other, used only when a search finds nothing. An
 * area missing here has no neighbour we list homes in: the visitor gets the
 * "no homes there" message alone, never homes from across the city.
 */
const NEARBY_AREAS: Record<string, string[]> = {
  bodakdev: ["sindhubhavan", "thaltej"],
  sindhubhavan: ["thaltej", "bodakdev", "iskon"],
  iskon: ["sindhubhavan", "bodakdev"],
  ambli: ["iskon", "sindhubhavan"],
  thaltej: ["sindhubhavan", "bodakdev", "shilaj"],
  shilaj: ["thaltej"],
  vastrapur: ["bodakdev"],
  nehrunagar: ["vastrapur"],
  sghighway: ["sindhubhavan", "thaltej", "bodakdev"],
  bopal: ["ambli", "shilaj"],
  ghuma: ["ambli", "shilaj"],
  shela: ["ambli", "shilaj"],
  satellite: ["vastrapur", "bodakdev"],
  prahladnagar: ["sghighway", "vastrapur"],
  sciencecity: ["thaltej", "shilaj"],
  sola: ["thaltej"],
  hebatpur: ["thaltej", "shilaj"],
  gurukul: ["thaltej", "bodakdev"],
  memnagar: ["bodakdev", "vastrapur"],
  driveinroad: ["thaltej", "vastrapur"],
  navrangpura: ["nehrunagar", "vastrapur"],
  cgroad: ["nehrunagar", "vastrapur"],
  ambawadi: ["nehrunagar", "vastrapur"],
  paldi: ["nehrunagar"],
  gota: ["vaishnodevi"],
  jagatpur: ["vaishnodevi"],
  chharodi: ["vaishnodevi"],
};

/** Where a ?location= link points, as an area key. */
const LOCATION_AREAS: Partial<Record<LocationSlug, string>> = {
  "iskon-ambli": "iskon",
  "sindhu-bhavan": "sindhubhavan",
  thaltej: "thaltej",
  shilaj: "shilaj",
  "vaishno-devi": "vaishnodevi",
  "sg-highway": "sghighway",
};

/** New / pre-launch stock is listed under either status. */
const STATUS_GROUPS: Partial<Record<PropertyStatus, PropertyStatus[]>> = {
  "pre-launch": ["pre-launch", "newly-launched"],
  "newly-launched": ["newly-launched", "pre-launch"],
};

/** Words that say nothing about which home ("luxury flats in Ahmedabad for sale"). */
const STOPWORDS = new Set([
  "a", "an", "the", "in", "at", "near", "nearby", "around", "for", "of", "on", "to", "with", "and", "or", "by",
  "sale", "buy", "buying", "purchase", "luxury", "luxurious", "premium", "high", "end", "highend", "ultra",
  "ahmedabad", "amdavad", "ahmadabad", "gujarat", "india", "property", "properties", "home", "homes",
  "residence", "residences", "residential", "project", "projects", "new", "best", "top", "available",
  "options", "option", "price", "prices", "list", "bhk", "bhks", "bedroom", "bedrooms", "bed", "beds",
  "nri", "nris", "me", "show", "find", "want", "looking", "need", "road", "area", "areas", "locality", "side",
]);

const NUMBER_WORDS: Record<string, string> = {
  one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8",
};

const BUDGET_PATTERN =
  /(?:(?:under|below|upto|up to|within|above|over|around|about|less than|more than|max|min|budget)\s*)?(?:rs\.?|inr|₹)?\s*\d+(?:\.\d+)?\s*(?:-|to)?\s*(?:\d+(?:\.\d+)?\s*)?(?:cr|crs|crore|crores|cror|lakh|lakhs|lac|lacs|l)\b|(?:rs\.?|inr|₹)\s*\d+(?:\.\d+)?/g;

// ─── Helpers ────────────────────────────────────────────────────────────────

function compact(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Lowercase, spell out "4bhk" as "4 bhk", "&" and "/" as spaces, drop punctuation. */
function normalise(query: string): string {
  let q = query.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");
  q = q.replace(/(\d)\s*(bhk|bed|bedroom|bedrooms|br)\b/g, "$1 bhk");
  q = q.replace(/\bbhk\s*(\d)\b/g, "$1 bhk");
  q = q.replace(/[^a-z0-9₹.\s]/g, " ").replace(/(?<!\d)\.|\.(?!\d)/g, " ");
  return q.replace(/\s+/g, " ").trim();
}

/** Damerau-Levenshtein distance, stopping early past `max`. */
function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const rows = a.length + 1;
  const cols = b.length + 1;
  const d: number[][] = Array.from({ length: rows }, (_, i) => {
    const row = new Array<number>(cols).fill(0);
    row[0] = i;
    return row;
  });
  for (let j = 0; j < cols; j++) d[0][j] = j;
  for (let i = 1; i < rows; i++) {
    let rowMin = Infinity;
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
      rowMin = Math.min(rowMin, d[i][j]);
    }
    if (rowMin > max) return max + 1;
  }
  return d[a.length][b.length];
}

function typoAllowance(word: string): number {
  if (word.length >= 8) return 2;
  if (word.length >= 4) return 1;
  return 0;
}

/** Closest single-word alias within the typo allowance (e.g. "thaltaj" → "thaltej"). */
function fuzzyAlias<T>(word: string, aliases: Record<string, T>): T | undefined {
  const max = typoAllowance(word);
  if (max === 0 || /\d/.test(word)) return undefined;
  let best: { value: T; distance: number } | undefined;
  for (const [alias, value] of Object.entries(aliases)) {
    if (alias.includes(" ") || alias.length < 4) continue;
    const distance = editDistance(word, alias, max);
    if (distance <= max && (!best || distance < best.distance)) best = { value, distance };
  }
  return best?.value;
}

/**
 * An unfinished word that can only mean one thing ("thal" → Thaltej), so the
 * drop-down list is right before the word is finished.
 */
function prefixAlias<T>(word: string, aliases: Record<string, T>): T | undefined {
  if (word.length < 3) return undefined;
  const values = new Set(Object.keys(aliases).filter((alias) => alias.startsWith(word)).map((alias) => aliases[alias]));
  return values.size === 1 ? [...values][0] : undefined;
}

export function bhkCounts(property: StaticProperty): Set<number> {
  const counts = new Set<number>();
  const text = property.configuration.toLowerCase();
  // "4, 5, 6 & 7 BHK", "4 & 5 BHK", "4/5 BHK", "4 BHK"
  for (const match of text.matchAll(/((?:\d\s*(?:,|&|\/|and|or|-)\s*)*\d)\s*bhk/g)) {
    for (const n of match[1].match(/\d/g) ?? []) counts.add(Number(n));
  }
  return counts;
}

function propertyText(property: StaticProperty): string {
  return [
    property.configuration,
    property.locationLabel,
    LOCATION_LABELS[property.location],
    RESIDENTIAL_CATEGORY_LABELS[property.category],
    PROPERTY_STATUS_LABELS[property.status],
    property.floor,
    property.sizeRange,
    property.suitableFor,
    property.amenitiesSummary,
    ...(property.highlights ?? []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function matchesType(property: StaticProperty, type: TypeKey): boolean {
  const text = `${property.configuration} ${property.sizeRange}`.toLowerCase();
  switch (type) {
    case "apartment":
      return ["apartment", "penthouse", "duplex"].includes(property.category);
    case "villa":
      return (
        propertyMatchesCategoryIntent(property, "villa") ||
        propertyMatchesCategoryIntent(property, "bungalow")
      );
    case "penthouse":
      return propertyMatchesCategoryIntent(property, "penthouse");
    case "duplex":
      return propertyMatchesCategoryIntent(property, "duplex");
    case "simplex":
      return text.includes("simplex");
    case "plot":
      return property.category === "plot" || /\bplots?\b/.test(text);
    case "office":
    case "showroom":
      return property.category === type;
    case "investment":
      return propertyMatchesCategoryIntent(property, "investment");
  }
}

function matchesStatus(property: StaticProperty, status: PropertyStatus): boolean {
  return (STATUS_GROUPS[status] ?? [status]).includes(property.status);
}

function matchesArea(property: StaticProperty, area: string): boolean {
  return compact(`${property.locationLabel} ${LOCATION_LABELS[property.location]}`).includes(area);
}

function matchesWord(property: StaticProperty, word: string): boolean {
  const text = propertyText(property);
  const words = text.split(/[^a-z0-9]+/).filter(Boolean);
  if (words.some((w) => w.startsWith(word))) return true;
  if (/^\d+$/.test(word)) return false;
  const max = typoAllowance(word);
  return max > 0 && words.some((w) => editDistance(word, w, max) <= max);
}

// ─── Parse ──────────────────────────────────────────────────────────────────

export function parsePropertySearch(query: string): ParsedPropertySearch {
  const parsed: ParsedPropertySearch = { areas: [], bhk: [], types: [], statuses: [], words: [], budget: [] };
  let q = normalise(query);
  if (!q) return parsed;

  // 1. Budgets first, so "5 cr" is never read as 5 BHK.
  q = q.replace(BUDGET_PATTERN, (phrase) => {
    parsed.budget.push(phrase.trim());
    return " ";
  });

  // 2. BHK lists: "4 5 bhk" (from "4/5", "4 & 5"), "4 or 5 bhk", "four bhk".
  q = q.replace(/\b(one|two|three|four|five|six|seven|eight)\b/g, (w) => NUMBER_WORDS[w]);
  q = q.replace(/((?:\b\d\b\s*(?:,|and|or|to|-)?\s*)+)bhk\b/g, (_, list: string) => {
    const numbers = list.match(/\d/g) ?? [];
    const toRange = /\bto\b|-/.test(list) && numbers.length === 2;
    if (toRange) {
      for (let n = Number(numbers[0]); n <= Number(numbers[1]); n++) parsed.bhk.push(n);
    } else {
      for (const n of numbers) parsed.bhk.push(Number(n));
    }
    return " ";
  });

  // 3. Multi-word phrases, longest first.
  const phraseTables: [Record<string, unknown>, (value: never) => void][] = [
    [AREA_ALIASES, (v: string) => parsed.areas.push(v)],
    [TYPE_ALIASES, (v: TypeKey) => parsed.types.push(v)],
    [STATUS_ALIASES, (v: PropertyStatus) => parsed.statuses.push(v)],
  ];
  const phrases = phraseTables
    .flatMap(([table, add]) => Object.keys(table).filter((k) => k.includes(" ")).map((k) => ({ k, table, add })))
    .sort((a, b) => b.k.length - a.k.length);
  for (const { k, table, add } of phrases) {
    const re = new RegExp(`\\b${k}\\b`, "g");
    if (re.test(q)) {
      (add as (value: unknown) => void)(table[k]);
      q = q.replace(re, " ");
    }
  }

  // 4. Single words.
  for (const word of q.split(" ").filter(Boolean)) {
    if (/^\d$/.test(word)) {
      parsed.bhk.push(Number(word)); // a lone "4" means 4 BHK
    } else if (AREA_ALIASES[word]) {
      parsed.areas.push(AREA_ALIASES[word]);
    } else if (TYPE_ALIASES[word]) {
      parsed.types.push(TYPE_ALIASES[word]);
    } else if (STATUS_ALIASES[word]) {
      parsed.statuses.push(STATUS_ALIASES[word]);
    } else if (STOPWORDS.has(word)) {
      continue;
    } else {
      const startOfArea = prefixAlias(word, AREA_ALIASES);
      const startOfType = prefixAlias(word, TYPE_ALIASES);
      const isStart = Boolean(startOfArea) !== Boolean(startOfType);
      const area = isStart ? startOfArea : fuzzyAlias(word, AREA_ALIASES);
      const type = area ? undefined : isStart ? startOfType : fuzzyAlias(word, TYPE_ALIASES);
      if (area) parsed.areas.push(area);
      else if (type) parsed.types.push(type);
      else if (word.length > 1) parsed.words.push(word);
    }
  }

  parsed.areas = [...new Set(parsed.areas)];
  parsed.bhk = [...new Set(parsed.bhk)].filter((n) => n >= 1 && n <= 9);
  parsed.types = [...new Set(parsed.types)];
  parsed.statuses = [...new Set(parsed.statuses)];
  parsed.words = [...new Set(parsed.words)];
  return parsed;
}

// ─── Budget ─────────────────────────────────────────────────────────────────

/** Budget phrases → crore limits: "under 5 cr", "5 to 8 cr", "above 80 lakh", "₹6 crore". */
function budgetLimits(phrases: string[]): { min: number; max: number } {
  let min = 0;
  let max = Infinity;
  const plain: number[] = [];
  for (const phrase of phrases) {
    const unit = phrase.match(/\d\s*(cr|l)/)?.[1];
    if (!unit) continue; // "₹5": five what? Not a limit.
    const amounts = (phrase.match(/\d+(?:\.\d+)?/g) ?? []).map((n) => Number(n) / (unit === "l" ? 100 : 1));
    if (amounts.length > 1) {
      min = Math.max(min, Math.min(...amounts));
      max = Math.min(max, Math.max(...amounts));
    } else if (/above|over|more than|min/.test(phrase)) {
      min = Math.max(min, amounts[0]);
    } else if (/under|below|up ?to|within|less than|max/.test(phrase)) {
      max = Math.min(max, amounts[0]);
    } else {
      plain.push(amounts[0]);
    }
  }
  // "5 cr to 8 cr" arrives as two amounts; a single plain amount is the most they want to spend.
  if (plain.length) max = Math.min(max, Math.max(...plain));
  if (plain.length > 1) min = Math.max(min, Math.min(...plain));
  return { min, max };
}

/** False only when the price shown on the page is outside the budget. */
function fitsBudget(property: StaticProperty, limits: { min: number; max: number }): boolean {
  if (property.priceOnRequest || !property.price || !/cr/i.test(property.price)) return true;
  const shown = (property.price.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
  if (!shown.length) return true;
  return Math.min(...shown) <= limits.max && Math.max(...shown) >= limits.min;
}

// ─── Match ──────────────────────────────────────────────────────────────────

export function isEmptySearch(parsed: ParsedPropertySearch): boolean {
  return Object.values(parsed).every((part) => part.length === 0);
}

function hasBhk(property: StaticProperty, wanted: number[]): boolean {
  const counts = bhkCounts(property);
  return wanted.some((n) => counts.has(n));
}

/** Homes that are only the asked BHK first, then those with the fewest other sizes. */
function sortByBhk(homes: StaticProperty[], wanted: number[]): StaticProperty[] {
  if (!wanted.length) return homes;
  const others = (p: StaticProperty) => [...bhkCounts(p)].filter((n) => !wanted.includes(n)).length;
  return [...homes].sort((a, b) => others(a) - others(b)); // stable: ties keep our own order
}

export function searchHomes(
  properties: StaticProperty[],
  query: string,
  selection: PropertySelection = NO_SELECTION,
  limit = 8
): PropertySearchResult {
  const parsed = parsePropertySearch(query);
  const limits = budgetLimits(parsed.budget);
  const wantedBhk = selection.bhk ? [selection.bhk] : parsed.bhk;

  const typeOk = (p: StaticProperty) =>
    (!selection.category || propertyMatchesCategoryIntent(p, selection.category)) &&
    (!parsed.types.length || parsed.types.some((t) => matchesType(p, t)));
  const bhkOk = (p: StaticProperty) =>
    (!selection.bhk || hasBhk(p, [selection.bhk])) && (!parsed.bhk.length || hasBhk(p, parsed.bhk));
  const statusOk = (p: StaticProperty) => !parsed.statuses.length || parsed.statuses.some((s) => matchesStatus(p, s));
  const areaOk = (p: StaticProperty) =>
    (!selection.area || p.locationLabel === selection.area) &&
    (!selection.location || p.location === selection.location) &&
    (!parsed.areas.length || parsed.areas.some((a) => matchesArea(p, a)));
  const budgetOk = (p: StaticProperty) => fitsBudget(p, limits);

  const matches = sortByBhk(
    properties.filter(
      (p) => areaOk(p) && typeOk(p) && bhkOk(p) && statusOk(p) && budgetOk(p) && parsed.words.every((w) => matchesWord(p, w))
    ),
    wantedBhk
  );
  const result: PropertySearchResult = { parsed, matches, closest: [], closestKind: "closest", emptyAreas: [] };
  if (matches.length) return result;

  // Nothing matches: loosen the search one part at a time and take the first homes found.
  const areaKeys = [
    ...new Set([
      ...parsed.areas,
      ...(selection.area ? (parsePropertySearch(selection.area).areas.length ? parsePropertySearch(selection.area).areas : [compact(selection.area)]) : []),
      ...(selection.location && LOCATION_AREAS[selection.location] ? [LOCATION_AREAS[selection.location]!] : []),
    ]),
  ];
  const affordable = properties.filter(budgetOk);
  const firstOf = (steps: [PropertySearchResult["closestKind"], (p: StaticProperty) => boolean][]) => {
    for (const [closestKind, ok] of steps) {
      const found = sortByBhk(affordable.filter(ok), wantedBhk);
      if (found.length) return { ...result, closest: found.slice(0, limit), closestKind };
    }
    return result;
  };

  if (areaKeys.length) {
    const inArea = (p: StaticProperty) => areaKeys.some((a) => matchesArea(p, a));
    const nearbyKeys = areaKeys.flatMap((a) => NEARBY_AREAS[a] ?? []);
    const nearby = (p: StaticProperty) => !inArea(p) && nearbyKeys.some((a) => matchesArea(p, a));
    if (!properties.some(inArea)) result.emptyAreas = areaKeys.map(areaName);
    return firstOf([
      ["same-area", (p) => inArea(p) && typeOk(p) && bhkOk(p)],
      ["same-area", (p) => inArea(p) && typeOk(p)],
      ["nearby", (p) => nearby(p) && typeOk(p) && bhkOk(p)],
      ["nearby", (p) => nearby(p) && typeOk(p)],
      ["same-area", inArea],
      ["nearby", nearby],
    ]);
  }

  const askedForType = Boolean(selection.category) || parsed.types.length > 0;
  return firstOf([
    ["closest", (p) => typeOk(p) && bhkOk(p) && (askedForType || wantedBhk.length > 0)],
    ["closest", (p) => typeOk(p) && askedForType],
    ["closest", (p) => bhkOk(p) && wantedBhk.length > 0],
    ["closest", () => true],
  ]);
}
