"use client";

import { useState } from "react";
import { env } from "@/lib/env";
import { buildWhatsAppUrl, cn } from "@/lib/utils";
import { isIndiaZone, useVisitorTimeZone } from "@/lib/call-time";
import { PHONE_COUNTRIES, phoneCountryForZone } from "@/lib/phone-countries";

/**
 * The country code for the phone field. Visitors outside India (and everyone
 * on NRI pages, via `always`) see a small picker set to their own country, so
 * "732 555 0148" typed in New Jersey is never saved as an Indian number.
 */
export function usePhoneCountry(always = false) {
  const zone = useVisitorTimeZone();
  const [chosen, setCountry] = useState<string | null>(null);
  const country = chosen ?? phoneCountryForZone(zone);
  const showPicker = always || (zone !== null && !isIndiaZone(zone));
  return { showPicker, country, setCountry };
}

export function PhoneCountrySelect({
  value,
  onChange,
  className,
}: {
  value: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  const current = PHONE_COUNTRIES.find((c) => c.id === value);
  return (
    <div className="relative w-[5.25rem] shrink-0">
      {/* The closed box shows only the code; the list shows country names. */}
      <span
        aria-hidden="true"
        className={cn("pointer-events-none flex h-full w-full items-center justify-between !pr-2.5", className)}
      >
        {current?.code ?? "Code"}
        <svg className="h-3.5 w-3.5 text-champagne-gold/60" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
        </svg>
      </span>
      <select
        aria-label="Country code"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="peer mobile-friendly-select absolute inset-0 h-full w-full cursor-pointer opacity-0"
      >
        <option value="">Other (type + and code)</option>
        {PHONE_COUNTRIES.map((c) => (
          <option key={c.id} value={c.id}>
            {c.label} ({c.code})
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute inset-0 rounded-sm peer-focus-visible:outline-2 peer-focus-visible:outline-champagne-gold" />
    </div>
  );
}

export interface LeadFormFailure {
  message: string;
  /** Offer to send the same details on WhatsApp. */
  failed: boolean;
}

/** The form's error line. When sending itself failed, adds a WhatsApp link with the details filled in. */
export function LeadFormErrorLine({
  failure,
  details,
  className,
}: {
  failure: LeadFormFailure;
  /** Label and value pairs for the WhatsApp message; empty ones are left out. */
  details: [label: string, value: string | undefined][];
  className?: string;
}) {
  const lines = details.filter(([, value]) => value?.trim()).map(([label, value]) => `${label}: ${value!.trim()}`);
  const href = buildWhatsAppUrl(env.WHATSAPP_NUMBER, ["Hi PIKORUA Realty, I'd like to enquire.", ...lines].join("\n"));
  return (
    <div role="alert" className={cn("font-sans text-red-400", className)}>
      <p>{failure.message}</p>
      {failure.failed && (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          data-contact-placement="form_error"
          className="mt-2 inline-block text-ivory underline underline-offset-4 hover:text-champagne-gold"
        >
          Send my details on WhatsApp
        </a>
      )}
    </div>
  );
}
