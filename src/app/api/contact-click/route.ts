import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkSession } from "@/app/admin/actions";
import { CONTACT_CHANNELS } from "@/lib/contact-channel";
import { saveContactClick } from "@/lib/contact-clicks";
import { contactClickRateLimit, getClientIdentifier } from "@/lib/rate-limit";

const clickSchema = z.object({
  channel: z.enum(CONTACT_CHANNELS),
  // Path only: a query string could carry something personal.
  path: z.string().max(300).regex(/^\/[^?#\s]*$/),
  placement: z.string().regex(/^[a-z_]{1,40}$/),
});

const BOT_RE = /bot|crawl|spider|slurp|headless|lighthouse|preview/i;
const PHONE_RE = /mobi|android|iphone|ipad/i;

/**
 * Counts one tap on a WhatsApp, phone or email link (ContactClickTracker sends
 * it with sendBeacon). Always answers 204: the visitor is already on their way
 * to WhatsApp, so there is nobody to show an error to. No IP is stored.
 */
export async function POST(req: NextRequest) {
  const done = new NextResponse(null, { status: 204 });

  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return done;

  const userAgent = req.headers.get("user-agent") ?? "";
  if (!userAgent || BOT_RE.test(userAgent)) return done;
  if (!contactClickRateLimit(getClientIdentifier(req)).allowed) return done;

  const parsed = clickSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return done;

  try {
    // Don't count our own taps while logged in to /admin.
    if (await checkSession()) return done;
    const country = req.headers.get("cf-ipcountry")?.toUpperCase() ?? "";
    await saveContactClick({
      channel: parsed.data.channel,
      pagePath: parsed.data.path,
      placement: parsed.data.placement,
      country: /^[A-Z]{2}$/.test(country) && country !== "XX" ? country : null,
      device: PHONE_RE.test(userAgent) ? "phone" : "desktop",
    });
  } catch (err) {
    console.error("[contact-click] Failed to save:", err);
  }
  return done;
}
