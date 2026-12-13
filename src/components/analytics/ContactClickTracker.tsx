"use client";

import { useEffect } from "react";
import { trackEvent } from "@/lib/analytics";
import { contactChannelOf } from "@/lib/contact-channel";

/** A second tap on the same channel this soon is the same intent, not a new one. */
const REPEAT_MS = 30_000;

/** Where on the page the link sits: its own label, else the part of the page around it. */
function placementOf(link: HTMLAnchorElement): string {
  const labelled = link.closest<HTMLElement>("[data-contact-placement]")?.dataset.contactPlacement;
  if (labelled) return labelled;
  if (link.closest("header")) return "header";
  if (link.closest("footer")) return "footer";
  return "page_content";
}

/**
 * Counts taps on every WhatsApp, phone and email link on the public site with
 * one listener, so new links are covered without extra code. Renders nothing.
 * The counts are read in /admin → Calls & WhatsApp.
 */
export function ContactClickTracker() {
  useEffect(() => {
    const lastAt = new Map<string, number>();

    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      const channel = contactChannelOf(link?.getAttribute("href"));
      if (!link || !channel) return;

      const path = window.location.pathname;
      if (/^\/(admin|studio)(\/|$)/.test(path)) return;

      const now = Date.now();
      if (now - (lastAt.get(channel) ?? -Infinity) < REPEAT_MS) return;
      lastAt.set(channel, now);

      const placement = placementOf(link);
      trackEvent(`${channel}_click`, { placement });
      // sendBeacon survives the page being left for WhatsApp or the dialler.
      navigator.sendBeacon?.(
        "/api/contact-click",
        new Blob([JSON.stringify({ channel, path, placement })], { type: "application/json" })
      );
    };

    // Capture phase: counted even if a component stops the event from bubbling.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
