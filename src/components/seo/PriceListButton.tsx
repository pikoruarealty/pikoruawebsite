import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import type { GeoLandingPage } from "@/lib/data/geo";
import { env } from "@/lib/env";
import { buildWhatsAppUrl, cn } from "@/lib/utils";

interface PriceListButtonProps {
  page: Pick<GeoLandingPage, "kind" | "label">;
  /** Without listings on the page there is no list to promise, so it asks for prices instead. */
  hasListings: boolean;
  /** Names the button in /admin → Calls & WhatsApp. */
  placement: "price_list_top" | "price_list_listings";
  className?: string;
}

/**
 * "Get the price list on WhatsApp": opens a chat with a ready-to-send request
 * that names the area (13 Dec 2026; the team answers within a few hours).
 * Never put a project name in the message or the label: management keeps those
 * private on the website.
 */
export function PriceListButton({ page, hasListings, placement, className }: PriceListButtonProps) {
  const near = page.label.match(/^Near (.+)$/);
  const homes = hasListings ? " for homes" : ""; // pages without listings include plot-only areas
  const area = page.kind !== "location" ? "" : `${homes} ${near ? `near ${near[1]}` : `in ${page.label}`}`;
  const message = `Hi PIKORUA Realty, please send me the current ${hasListings ? "price list" : "options and prices"}${area}. (Page: ${page.label})`;

  return (
    <a
      href={buildWhatsAppUrl(env.WHATSAPP_NUMBER, message)}
      target="_blank"
      rel="noopener noreferrer"
      data-contact-placement={placement}
      className={cn(
        "inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-sm border border-champagne-gold/40 bg-lux-black/50 px-6 py-3 font-sans text-[11px] uppercase tracking-[0.13em] text-ivory backdrop-blur-sm transition-colors duration-200 hover:border-champagne-gold hover:bg-champagne-gold/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-gold min-[560px]:w-auto",
        className
      )}
    >
      <WhatsAppIcon className="h-[18px] w-[18px] shrink-0 text-whatsapp" />
      {hasListings ? "Get the price list on WhatsApp" : "Ask for prices on WhatsApp"}
    </a>
  );
}
