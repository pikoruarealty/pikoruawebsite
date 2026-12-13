import "server-only";

import { query } from "@/lib/db";
import type { ContactChannel } from "@/lib/contact-channel";

/**
 * Counts taps on the site's WhatsApp, phone and email links (table
 * contact_clicks, migration 016). A tap means the visitor opened WhatsApp or
 * the dialler, not that they sent a message or that the call connected.
 */

export interface ContactClick {
  channel: ContactChannel;
  pagePath: string;
  placement: string;
  country: string | null;
  device: "phone" | "desktop";
}

export async function saveContactClick(c: ContactClick): Promise<void> {
  await query(
    "INSERT INTO contact_clicks (channel, page_path, placement, country, device) VALUES ($1, $2, $3, $4, $5)",
    [c.channel, c.pagePath, c.placement, c.country, c.device]
  );
}

export interface ChannelCounts {
  whatsapp: number;
  phone: number;
  email: number;
}

export interface ContactClickReport {
  days: number;
  /** Oldest saved tap, so the admin can see when counting began. */
  since: string | null;
  totals: ChannelCounts;
  /** Form leads created in the same period, for comparison. */
  formLeads: number;
  /** One row per India-time day with at least one tap, newest first. */
  byDay: ({ day: string } & ChannelCounts)[];
  byPage: ({ page: string } & ChannelCounts)[];
  byPlacement: ({ placement: string } & ChannelCounts)[];
  byCountry: { country: string | null; count: number }[];
  recent: { created_at: string; channel: ContactChannel; page_path: string; placement: string; country: string | null; device: string }[];
}

const COUNTS = `
  count(*) FILTER (WHERE channel = 'whatsapp')::int AS whatsapp,
  count(*) FILTER (WHERE channel = 'phone')::int AS phone,
  count(*) FILTER (WHERE channel = 'email')::int AS email`;

/** The last `days` India-time calendar days, today included. */
const IN_PERIOD = `created_at >= ((date_trunc('day', now() AT TIME ZONE 'Asia/Kolkata') - make_interval(days => $1 - 1)) AT TIME ZONE 'Asia/Kolkata')`;

export async function readContactClickReport(requestedDays: number): Promise<ContactClickReport> {
  const days = Math.min(Math.max(Math.trunc(Number(requestedDays)) || 30, 1), 365);
  const [since, totals, leads, byDay, byPage, byPlacement, byCountry, recent] = await Promise.all([
    query<{ since: string | null }>("SELECT min(created_at) AS since FROM contact_clicks"),
    query<ChannelCounts>(`SELECT ${COUNTS} FROM contact_clicks WHERE ${IN_PERIOD}`, [days]),
    query<{ count: number }>(`SELECT count(*)::int AS count FROM leads WHERE ${IN_PERIOD}`, [days]),
    query<{ day: string } & ChannelCounts>(
      `SELECT to_char(created_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') AS day, ${COUNTS}
       FROM contact_clicks WHERE ${IN_PERIOD} GROUP BY 1 ORDER BY 1 DESC`,
      [days]
    ),
    query<{ page: string } & ChannelCounts>(
      `SELECT page_path AS page, ${COUNTS}
       FROM contact_clicks WHERE ${IN_PERIOD} GROUP BY 1 ORDER BY count(*) DESC, 1 LIMIT 20`,
      [days]
    ),
    query<{ placement: string } & ChannelCounts>(
      `SELECT placement, ${COUNTS}
       FROM contact_clicks WHERE ${IN_PERIOD} GROUP BY 1 ORDER BY count(*) DESC, 1 LIMIT 20`,
      [days]
    ),
    query<{ country: string | null; count: number }>(
      `SELECT country, count(*)::int AS count
       FROM contact_clicks WHERE ${IN_PERIOD} GROUP BY 1 ORDER BY 2 DESC LIMIT 12`,
      [days]
    ),
    query<ContactClickReport["recent"][number]>(
      `SELECT created_at, channel, page_path, placement, country, device
       FROM contact_clicks WHERE ${IN_PERIOD} ORDER BY created_at DESC LIMIT 25`,
      [days]
    ),
  ]);
  return { days, since: since[0]?.since ?? null, totals: totals[0], formLeads: leads[0]?.count ?? 0, byDay, byPage, byPlacement, byCountry, recent };
}
