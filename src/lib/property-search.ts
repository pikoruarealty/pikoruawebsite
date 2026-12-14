/**
 * Free-text search for /properties ("luxury broker" style: no dropdown, the
 * grid filters as the visitor types).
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
 * Budgets ("under 5 cr", "50 lakh") are deliberately not read as a price
 * filter (user decision, 14 Dec 2026: keep budget search as it was). They
 * still must not be mistaken for BHK, so they count as an unmet part of the
 * query and the page shows the closest homes instead.
 *
 * Project names are not searchable (no project names in public search).
 */

import type { StaticProperty } from "@/lib/data/properties";
import { propertyMatchesCategoryIntent } from "@/lib/propertyFilters";
import { LOCATION_LABELS, PROPERTY_STATUS_LABELS, RESIDENTIAL_CATEGORY_LABELS } from "@/types";
import type { PropertyStatus } from "@/types";

type TypeKey = "apartment" | "villa" | "penthouse" | "duplex" | "simplex" | "plot" | "office" | "showroom" | "investment";

export interface ParsedPropertySearch {
  /** Compact area keys, e.g. "iskon", "sindhubhavan". */
  areas: string[];
  bhk: number[];
  types: TypeKey[];
  statuses: PropertyStatus[];
  /** Words that are none of the above; each must appear on the card. */
  words: string[];
  /** Budget phrases found ("under 5 cr"); never matched, see header. */
  budget: string[];
}

export interface PropertySearchResult {
  parsed: ParsedPropertySearch;
  matches: StaticProperty[];
  /** Only when nothing matches: the nearest homes we do have. */
  closest: StaticProperty[];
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
};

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
 * Areas we don't list homes in → the nearest areas we usually do, used only
 * for "closest homes" when a search finds nothing.
 */
const NEARBY_AREAS: Record<string, string[]> = {
  sghighway: ["sindhubhavan", "thaltej", "bodakdev"],
  bopal: ["ambli", "shilaj"],
  shela: ["ambli", "shilaj"],
  satellite: ["vastrapur", "bodakdev"],
  prahladnagar: ["sghighway", "vastrapur"],
  sciencecity: ["thaltej", "shilaj"],
  driveinroad: ["thaltej", "vastrapur"],
  navrangpura: ["nehrunagar", "vastrapur"],
  cgroad: ["nehrunagar", "vastrapur"],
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

function bhkCounts(property: StaticProperty): Set<number> {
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
      const area = fuzzyAlias(word, AREA_ALIASES);
      const type = area ? undefined : fuzzyAlias(word, TYPE_ALIASES);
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

// ─── Match ──────────────────────────────────────────────────────────────────

interface Criteria {
  areas: string[];
  bhk: number[];
  types: TypeKey[];
  statuses: PropertyStatus[];
  words: string[];
  budget: string[];
}

function matchesCriteria(property: StaticProperty, c: Criteria): boolean {
  if (c.budget.length > 0) return false;
  if (c.areas.length && !c.areas.some((a) => matchesArea(property, a))) return false;
  if (c.types.length && !c.types.some((t) => matchesType(property, t))) return false;
  if (c.statuses.length && !c.statuses.some((s) => matchesStatus(property, s))) return false;
  if (c.bhk.length) {
    const counts = bhkCounts(property);
    if (!c.bhk.some((n) => counts.has(n))) return false;
  }
  return c.words.every((w) => matchesWord(property, w));
}

export function isEmptySearch(parsed: ParsedPropertySearch): boolean {
  return (
    !parsed.areas.length &&
    !parsed.bhk.length &&
    !parsed.types.length &&
    !parsed.statuses.length &&
    !parsed.words.length &&
    !parsed.budget.length
  );
}

/**
 * Nearest homes when nothing matches: drop the least important parts of the
 * query one at a time (unknown words and budget, then status, then BHK, then
 * swap the area for nearby ones, then area, then type) and return the first
 * non-empty set; if the query had nothing usable, the first homes listed.
 */
export function closestProperties(
  properties: StaticProperty[],
  parsed: ParsedPropertySearch,
  limit = 8
): StaticProperty[] {
  const base: Criteria = { ...parsed, words: [], budget: [] };
  const nearby = [...new Set(parsed.areas.flatMap((a) => NEARBY_AREAS[a] ?? []))];
  const steps: Criteria[] = [
    base,
    { ...base, statuses: [] },
    { ...base, statuses: [], bhk: [] },
    ...(nearby.length
      ? [
          { ...base, statuses: [], areas: nearby },
          { ...base, statuses: [], bhk: [], areas: nearby },
        ]
      : []),
    { ...base, statuses: [], areas: [] },
    { ...base, statuses: [], areas: [], bhk: [] },
    { ...base, statuses: [], types: [] },
    { ...base, statuses: [], types: [], bhk: [] },
    ...(nearby.length ? [{ ...base, statuses: [], types: [], bhk: [], areas: nearby }] : []),
    { ...base, statuses: [], areas: [], types: [] },
  ];
  for (const step of steps) {
    const isEverything =
      !step.areas.length && !step.bhk.length && !step.types.length && !step.statuses.length;
    if (isEverything) continue;
    const found = properties.filter((p) => matchesCriteria(p, step));
    if (found.length) return found.slice(0, limit);
  }
  return properties.slice(0, limit);
}

export function searchProperties(properties: StaticProperty[], query: string): PropertySearchResult {
  const parsed = parsePropertySearch(query);
  if (isEmptySearch(parsed)) {
    // Only filler words ("luxury homes ahmedabad"): show everything.
    return { parsed, matches: properties, closest: [] };
  }
  const matches = properties.filter((p) => matchesCriteria(p, parsed));
  return {
    parsed,
    matches,
    closest: matches.length ? [] : closestProperties(properties, parsed),
  };
}
