import { isSupportedCountry, parsePhoneNumberFromString, type CountryCode, type MetadataJson } from "libphonenumber-js/core";
import maxMetadata from "libphonenumber-js/max/metadata";

// The "max" data checks real number ranges per country, not just the length.
const metadata = maxMetadata as unknown as MetadataJson;

/**
 * Works out the number a visitor means from what they typed, and returns it as
 * +<country><number>. Used on the server only (the metadata is large).
 *
 * Forms must not lose a lead over formatting, so this accepts: missing or
 * doubled country codes, leading 0 or 00, landlines, Gujarati/Hindi/Arabic
 * digits, invisible characters copied from a contacts app, and two numbers in
 * one box (the first usable one wins).
 *
 * `countryHint` is the country picked in the form, or implied by the visitor's
 * time zone. Without it a bare number is read as Indian.
 */
export interface ResolvedPhone {
  number: string;
  /** What was typed held more than one number, so the team should see all of it. */
  hadExtra: boolean;
}

const DIGIT_ZEROS = [0x0660, 0x06f0, 0x0966, 0x0ae6]; // Arabic, Persian, Devanagari, Gujarati

function toAsciiDigits(value: string): string {
  return value.normalize("NFKC").replace(/[^\x00-\x7f]/g, (ch) => {
    const code = ch.codePointAt(0) ?? 0;
    const zero = DIGIT_ZEROS.find((z) => code >= z && code <= z + 9);
    return zero === undefined ? ch : String(code - zero);
  });
}

function valid(value: string, country?: CountryCode): string | null {
  const parsed = country
    ? parsePhoneNumberFromString(value, country, metadata)
    : parsePhoneNumberFromString(value, metadata);
  if (!parsed?.isValid()) return null;
  // Nobody gives a premium-rate line as their own number; this is a number from another country.
  const type = parsed.getType();
  return type === "PREMIUM_RATE" || type === "SHARED_COST" ? null : parsed.number;
}

function resolveOne(typed: string, hint: CountryCode): string | null {
  const digits = typed.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 18) return null;
  // 9999999999 and friends; VIP numbers such as 98888 88888 are real and pass.
  if (/^(\d)\1+$/.test(digits.slice(-10)) || digits.endsWith("1234567890")) return null;

  const international = /^\D*\+/.test(typed) ? digits : /^00[1-9]/.test(digits) ? digits.slice(2) : null;
  if (international) {
    const number = valid(`+${international}`);
    if (number) return number;
  }

  const national = international ?? digits;
  for (const country of new Set<CountryCode>([hint, "IN"])) {
    const number = valid(national, country);
    if (number) return number;
  }
  // New Indian series can be newer than the library's data.
  const indian = national.match(/^(?:91|0)?([6-9]\d{9})$/);
  if (indian) return `+91${indian[1]}`;

  // A country code typed without the +, e.g. 44 7911 123456.
  const withCode = valid(`+${national}`);
  if (withCode) return withCode;

  // Written with a + and a plausible length, but unknown to the library: keep it.
  if (international && parsePhoneNumberFromString(`+${international}`, metadata)?.isPossible()) return `+${international}`;
  return null;
}

export function resolvePhone(typed: unknown, countryHint?: unknown): ResolvedPhone | null {
  if (typeof typed !== "string") return null;
  const hint = typeof countryHint === "string" && isSupportedCountry(countryHint as CountryCode, metadata) ? (countryHint as CountryCode) : "IN";
  const value = toAsciiDigits(typed).trim();

  const whole = resolveOne(value, hint);
  if (whole) return { number: whole, hadExtra: false };

  const parts = value.split(/[/,;|&\n]|\s(?:or|and)\s/i).filter((part) => /\d/.test(part));
  if (parts.length > 1) {
    for (const part of parts) {
      const number = resolveOne(part, hint);
      if (number) return { number, hadExtra: true };
    }
  }
  return null;
}
