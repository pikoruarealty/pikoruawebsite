/** Which contact channel a link opens. Shared by the browser tracker and the API. */

export const CONTACT_CHANNELS = ["whatsapp", "phone", "email"] as const;
export type ContactChannel = (typeof CONTACT_CHANNELS)[number];

export function contactChannelOf(href: string | null | undefined): ContactChannel | null {
  if (!href) return null;
  if (/^https?:\/\/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\//i.test(href)) return "whatsapp";
  if (/^tel:/i.test(href)) return "phone";
  // Cloudflare's email protection rewrites mailto: links to this path.
  if (/^mailto:/i.test(href) || href.includes("/cdn-cgi/l/email-protection")) return "email";
  return null;
}
