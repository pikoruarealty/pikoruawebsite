import { z } from "zod";
import { resolvePhone } from "@/lib/phone";

// ─── Shared field primitives ───────────────────────────────────────────────

// Any real number, however it is typed. Returned as +<country><number>; a bare
// number is read as Indian. /api/leads resolves the visitor's country first.
const phoneSchema = z
  .string()
  .max(200)
  .transform((value, ctx) => {
    const phone = resolvePhone(value);
    if (phone) return phone.number;
    ctx.addIssue({
      code: "custom",
      message: value.trim()
        ? "Please check this number. If it isn't Indian, start with the country code (e.g. +1, +44, +971)"
        : "Please enter your phone number",
    });
    return z.NEVER;
  });

// Optional, so an unreadable WhatsApp number never blocks a lead (/api/leads
// keeps what was typed in the message).
const optionalPhoneSchema = z
  .unknown()
  .transform((value) => resolvePhone(value)?.number)
  .optional();

/** Optional free text: cut to `max`, never a reason to refuse a lead. */
const softText = (max: number) =>
  z
    .unknown()
    .transform((value) => (typeof value === "string" ? value.trim().slice(0, max) : undefined))
    .optional();

// Domains of known disposable/temporary email providers: never saved as the lead's email.
const DISPOSABLE_EMAIL_DOMAINS = new Set([
  "mailinator.com",
  "tempmail.com",
  "temp-mail.org",
  "guerrillamail.com",
  "10minutemail.com",
  "yopmail.com",
  "throwawaymail.com",
  "trashmail.com",
  "fakeinbox.com",
  "getnada.com",
  "dispostable.com",
  "sharklasers.com",
  "mailnesia.com",
  "maildrop.cc",
  "mintemail.com",
]);

const emailFormat = z.email().max(254);

/** The email in saved form, or undefined if it is empty, mistyped or disposable. */
export function usableEmail(typed: unknown): string | undefined {
  if (typeof typed !== "string") return undefined;
  const email = typed.trim().toLowerCase();
  if (!emailFormat.safeParse(email).success) return undefined;
  return DISPOSABLE_EMAIL_DOMAINS.has(email.split("@")[1]) ? undefined : email;
}

// Optional in every form since 13 Dec 2026: a phone number is enough to call
// back. /api/leads keeps a mistyped address in the message.
const emailSchema = z.unknown().transform(usableEmail).optional();

const LETTER_RE = new RegExp("\\p{L}", "gu");

// Catches keyboard mashing ("aaaa", "asdasd", "hahaha") but not real names made
// of one doubled syllable (Nana, Lulu, Jojo).
function isKeyboardMash(value: string): boolean {
  const compact = value.replace(/[\s.'’-]/g, "").toLowerCase();
  if (/^(.)\1{3,}$/u.test(compact)) return true;
  if (/^(.{2})\1{2,}$/u.test(compact)) return true;
  if (/^(.{3,})\1+$/u.test(compact)) return true;
  return /^[a-z]{6,}$/.test(compact) && !/[aeiouy]/.test(compact);
}

// People write "Shah, Rakesh", "Mr Shah (HUF)", "Priya & Rakesh" and "KK".
// Only a name with no letters, a link, or obvious mashing is refused.
const nameSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/\s+/g, " ").slice(0, 100))
  .pipe(
    z
      .string()
      .refine((v) => (v.match(LETTER_RE)?.length ?? 0) >= 2, "Please enter your name")
      .refine((v) => !/https?:|www\.|[<>@]/i.test(v), "Please enter only your name here")
      .refine((v) => !isKeyboardMash(v), "Please enter a valid name")
  );

// Zod v4: errorMap removed — use message directly
const consentSchema = z.literal(true, {
  message: "Please consent to be contacted",
});

const honeypotSchema = z.string().max(0, "Bot detected").optional();

// Zod v4: z.record() requires both key and value types
const utmSchema = z.record(z.string(), z.string()).optional().catch(undefined);

// ─── A. Guided Discovery (6-step) ─────────────────────────────────────────

export const discoverySchema = z.object({
  honeypot: honeypotSchema,
  category: z.enum([
    "apartment",
    "penthouse",
    "villa",
    "bungalow",
    "plot",
    "residential-investment",
    "office",
    "showroom",
  ]),
  locations: z
    .array(
      z.enum([
        "iskon-ambli",
        "sindhu-bhavan",
        "thaltej",
        "shilaj",
        "vaishno-devi",
        "sg-highway",
        "other",
      ])
    )
    .min(1, "Please select at least one location"),
  budgetBand: z.enum(["1-2cr", "3-4cr", "5-7cr", "8-10cr", "10cr-plus"]),
  purpose: z.enum([
    "self-use",
    "investment",
    "nri-purchase",
    "selling",
    "exploring",
  ]),
  timeline: z.enum([
    "immediately",
    "1-3months",
    "3-6months",
    "exploring",
  ]),
  name: nameSchema,
  phone: phoneSchema,
  whatsapp: optionalPhoneSchema,
  email: emailSchema,
  preferredCallbackTime: softText(100),
  // Not a field on the form: holds notes /api/leads adds, e.g. an unreadable WhatsApp number.
  message: softText(1000),
  consent: consentSchema,
  utm: utmSchema,
});

export type DiscoveryInput = z.infer<typeof discoverySchema>;

// ─── B. Property Enquiry ──────────────────────────────────────────────────

export const propertyEnquirySchema = z.object({
  honeypot: honeypotSchema,
  name: nameSchema,
  phone: phoneSchema,
  whatsapp: optionalPhoneSchema,
  email: emailSchema,
  propertyRef: z.unknown().transform((v) => (typeof v === "string" ? v.trim().slice(0, 200) : "")),
  message: softText(1000),
  preferredCallbackTime: softText(100),
  consent: consentSchema,
  utm: utmSchema,
});

export type PropertyEnquiryInput = z.infer<typeof propertyEnquirySchema>;

// ─── C. Callback Request ──────────────────────────────────────────────────

export const callbackSchema = z.object({
  honeypot: honeypotSchema,
  name: nameSchema,
  phone: phoneSchema,
  preferredCallbackTime: z
    .string()
    .min(1, "Please select a preferred time")
    .max(100),
  consent: consentSchema,
  utm: utmSchema,
});

export type CallbackInput = z.infer<typeof callbackSchema>;

// ─── D. Private Consultation Booking ──────────────────────────────────────

export const consultationSchema = z.object({
  honeypot: honeypotSchema,
  name: nameSchema,
  phone: phoneSchema,
  email: emailSchema,
  preferredDate: softText(50),
  preferredTimeSlot: softText(50),
  purpose: z.enum(["buy", "sell", "invest", "nri", "explore"]).optional(),
  notes: softText(1000),
  consent: consentSchema,
  utm: utmSchema,
});

export type ConsultationInput = z.infer<typeof consultationSchema>;

// ─── E. Contact / Qualified Enquiry ───────────────────────────────────────

export const contactSchema = z.object({
  honeypot: honeypotSchema,
  name: nameSchema,
  phone: phoneSchema,
  whatsapp: optionalPhoneSchema,
  email: emailSchema,
  interest: softText(200),
  message: softText(1000),
  preferredCallbackTime: softText(100),
  consent: consentSchema,
  utm: utmSchema,
  category: z
    .enum([
      "apartment",
      "penthouse",
      "villa",
      "bungalow",
      "plot",
      "residential-investment",
      "office",
      "showroom",
    ])
    .optional()
    .catch(undefined),
  budgetBand: z
    .enum(["1-2cr", "3-4cr", "5-7cr", "8-10cr", "10cr-plus"])
    .optional()
    .catch(undefined),
});

export type ContactInput = z.infer<typeof contactSchema>;
