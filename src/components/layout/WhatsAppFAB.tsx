"use client";

import { useEffect, useState, type CSSProperties, type MouseEvent } from "react";
import { usePathname } from "next/navigation";
import { env } from "@/lib/env";
import { buildWhatsAppUrl, cn } from "@/lib/utils";
import { SITE_NAME } from "@/lib/seo";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";

interface WhatsAppFABProps {
  /** Slide off the bottom of the screen while the visitor scrolls. */
  tucked: boolean;
  /** Changing `glintKey` (above 0) plays the glint once. */
  glintKey: number;
  /** Hidden while the enquiry pop-up is open. */
  visible: boolean;
  /** Sit higher, above the Maya call widget, when that is switched on. */
  lifted?: boolean;
  onTap: () => void;
}

/** Readable name of the current page, taken from its <title>. */
function currentPageName(pathname: string): string {
  if (pathname === "/") return "Home";
  const title = document.title.split(" | ").filter((part) => part.trim() && part.trim() !== SITE_NAME)[0];
  const name = (title ?? pathname).trim();
  return name.length > 100 ? `${name.slice(0, 97).trimEnd()}...` : name;
}

function messageFor(pathname: string): string {
  return `${env.WHATSAPP_DEFAULT_MESSAGE} (Page: ${currentPageName(pathname)})`;
}

/**
 * Floating WhatsApp button, bottom right, on every page. Opens a chat with the
 * business number and a ready-to-send message that names the page the visitor
 * was on.
 */
export function WhatsAppFAB({ tucked, glintKey, visible, lifted = false, onTap }: WhatsAppFABProps) {
  const pathname = usePathname();
  const [href, setHref] = useState(() =>
    buildWhatsAppUrl(env.WHATSAPP_NUMBER, env.WHATSAPP_DEFAULT_MESSAGE)
  );

  // The title updates just after a client-side navigation, so read it a beat later.
  useEffect(() => {
    const t = window.setTimeout(() => setHref(buildWhatsAppUrl(env.WHATSAPP_NUMBER, messageFor(pathname))), 400);
    return () => window.clearTimeout(t);
  }, [pathname]);

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    // Rebuild at click time so the message always names the page on screen.
    e.currentTarget.href = buildWhatsAppUrl(env.WHATSAPP_NUMBER, messageFor(pathname));
    onTap();
  };

  const bottom = lifted
    ? "calc(max(1.5rem, env(safe-area-inset-bottom, 0px)) + 4.5rem)"
    : "max(1.25rem, calc(env(safe-area-inset-bottom, 0px) + 0.75rem))";

  return (
    <div
      className="fixed z-40 right-4 sm:right-6"
      style={{ bottom, marginRight: "env(safe-area-inset-right, 0px)" }}
    >
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with PIKORUA on WhatsApp"
        data-contact-placement="floating_button"
        onClick={handleClick}
        tabIndex={visible ? 0 : -1}
        aria-hidden={!visible || undefined}
        style={{
          transition: `translate 500ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${visible ? 240 : 160}ms ease-out`,
        }}
        className={cn(
          "group relative flex items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-gold",
          tucked && visible && "translate-y-[calc(100%+2.5rem)] focus-visible:translate-y-0",
          !visible && "pointer-events-none opacity-0"
        )}
      >
        {/* Label, desktop hover / keyboard focus only */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-full mr-3 hidden whitespace-nowrap rounded-sm border border-champagne-gold/30 bg-lux-black/90 px-3 py-1.5 font-sans text-[10px] uppercase tracking-[0.2em] text-ivory opacity-0 translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 lg:block"
        >
          Chat on WhatsApp
        </span>
        <span
          key={glintKey}
          data-nudge={glintKey > 0 ? "glint" : undefined}
          style={{ "--dock-ny": "0px" } as CSSProperties}
          className="dock-face flex h-[52px] w-[52px] items-center justify-center rounded-full shadow-[0_10px_30px_rgba(0,0,0,0.45)] group-hover:border-muted-gold lg:h-14 lg:w-14"
        >
          <WhatsAppIcon className="h-6 w-6 text-whatsapp lg:h-[26px] lg:w-[26px]" />
        </span>
      </a>
    </div>
  );
}
