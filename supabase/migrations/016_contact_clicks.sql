-- Taps on the public site's WhatsApp, phone and email links, shown only in
-- /admin → Calls & WhatsApp (src/lib/contact-clicks.ts).
--
-- Deliberately anonymous: no IP address, cookie or visitor id. `country` is the
-- two-letter code Cloudflare adds to each request.

create table if not exists public.contact_clicks (
  id          bigserial primary key,
  created_at  timestamptz not null default now(),
  channel     text not null check (channel in ('whatsapp', 'phone', 'email')),
  page_path   text not null,
  placement   text not null,
  country     text,
  device      text not null check (device in ('phone', 'desktop'))
);

create index if not exists contact_clicks_created_at_idx
  on public.contact_clicks (created_at desc);
