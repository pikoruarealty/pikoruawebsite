import { isIndiaZone } from "@/lib/call-time";

/** Country codes offered next to the phone field to visitors outside India. Browser-safe (no phone library). */
export interface PhoneCountry {
  /** ISO code sent to the server as `phoneCountry`. US also covers Canada (both +1). */
  id: string;
  label: string;
  code: string;
}

export const PHONE_COUNTRIES: PhoneCountry[] = [
  { id: "US", label: "USA / Canada", code: "+1" },
  { id: "GB", label: "UK", code: "+44" },
  { id: "AE", label: "UAE", code: "+971" },
  { id: "AU", label: "Australia", code: "+61" },
  { id: "BH", label: "Bahrain", code: "+973" },
  { id: "DE", label: "Germany", code: "+49" },
  { id: "HK", label: "Hong Kong", code: "+852" },
  { id: "IN", label: "India", code: "+91" },
  { id: "IE", label: "Ireland", code: "+353" },
  { id: "KE", label: "Kenya", code: "+254" },
  { id: "KW", label: "Kuwait", code: "+965" },
  { id: "NL", label: "Netherlands", code: "+31" },
  { id: "NZ", label: "New Zealand", code: "+64" },
  { id: "OM", label: "Oman", code: "+968" },
  { id: "QA", label: "Qatar", code: "+974" },
  { id: "SA", label: "Saudi Arabia", code: "+966" },
  { id: "SG", label: "Singapore", code: "+65" },
  { id: "ZA", label: "South Africa", code: "+27" },
  { id: "TZ", label: "Tanzania", code: "+255" },
  { id: "UG", label: "Uganda", code: "+256" },
];

const ZONE_COUNTRY: Record<string, string> = {
  "Europe/London": "GB",
  "Asia/Dubai": "AE",
  "Asia/Bahrain": "BH",
  "Europe/Berlin": "DE",
  "Asia/Hong_Kong": "HK",
  "Europe/Dublin": "IE",
  "Africa/Nairobi": "KE",
  "Asia/Kuwait": "KW",
  "Europe/Amsterdam": "NL",
  "Pacific/Auckland": "NZ",
  "Asia/Muscat": "OM",
  "Asia/Qatar": "QA",
  "Asia/Riyadh": "SA",
  "Asia/Singapore": "SG",
  "Africa/Johannesburg": "ZA",
  "Africa/Dar_es_Salaam": "TZ",
  "Africa/Kampala": "UG",
};

/** +1 zones. Mexico, Brazil and other American zones are left out on purpose. */
const NORTH_AMERICA_RE =
  /^(US\/|Canada\/|America\/(New_York|Detroit|Chicago|Denver|Phoenix|Los_Angeles|Anchorage|Boise|Menominee|Indiana\/|Indianapolis|Kentucky\/|Louisville|North_Dakota\/|Toronto|Montreal|Vancouver|Edmonton|Winnipeg|Halifax|Moncton|St_Johns|Regina)|Pacific\/Honolulu)/;

/** Default phone country for a browser time zone; "" when we don't offer it (the visitor picks or types +). */
export function phoneCountryForZone(zone: string | null): string {
  if (!zone || isIndiaZone(zone)) return "IN";
  if (NORTH_AMERICA_RE.test(zone)) return "US";
  if (zone.startsWith("Australia/")) return "AU";
  return ZONE_COUNTRY[zone] ?? "";
}
