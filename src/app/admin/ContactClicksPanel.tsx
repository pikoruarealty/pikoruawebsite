"use client";

import { useEffect, useState } from "react";
import { Loader2, Mail, MessageCircle, Phone } from "lucide-react";
import { getContactClickReport } from "./actions";

type Report = Awaited<ReturnType<typeof getContactClickReport>>;

const PERIODS = [
  { days: 1, label: "Today" },
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
];

const CHANNEL_LABEL = { whatsapp: "WhatsApp", phone: "Call", email: "Email" } as const;

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

function countryName(code: string | null): string {
  if (!code) return "Unknown";
  try {
    return regionNames.of(code) ?? code;
  } catch {
    return code;
  }
}

/** `data-contact-placement` values in plain words; new ones fall back to their own name. */
const PLACEMENT_LABEL: Record<string, string> = {
  price_list_top: "Price list button, top of page",
  price_list_listings: "Price list button, under the listings",
  jantri_help: "Jantri help button",
  search_no_results: "Properties search, no exact match",
  search_budget: "Properties search with a budget",
  floating_button: "Floating WhatsApp button",
  form_error: "WhatsApp link after a form failed",
  header: "Header",
  footer: "Footer",
  page_content: "Other links in the page",
};

function placementName(placement: string): string {
  return PLACEMENT_LABEL[placement] ?? placement.replace(/_/g, " ");
}

function dayLabel(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

function timeLabel(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
}

/** Calls & WhatsApp tab: how often visitors tap the site's contact links. Admin only. */
export function ContactClicksPanel() {
  const [days, setDays] = useState(30);
  const [refreshKey, setRefreshKey] = useState(0);
  // `key` marks which request a result belongs to, so an old period never shows under a new one.
  const [loaded, setLoaded] = useState<{ key: string; report: Report } | null>(null);
  const key = `${days}:${refreshKey}`;

  useEffect(() => {
    let cancelled = false;
    getContactClickReport(days)
      .catch((): Report => ({ available: false }))
      .then((report) => !cancelled && setLoaded({ key, report }));
    return () => {
      cancelled = true;
    };
  }, [days, key]);

  const report = loaded?.key === key ? loaded.report : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
        <p className="text-xs text-ivory/40 max-w-2xl leading-relaxed">
          Taps on the website&apos;s WhatsApp, phone and email links. A tap means the visitor opened WhatsApp or the
          dialler, not that a message or call followed. Your own taps aren&apos;t counted while you are logged in here.
        </p>
        <div className="flex gap-2 shrink-0">
          {PERIODS.map((p) => (
            <button
              key={p.days}
              onClick={() => setDays(p.days)}
              aria-pressed={days === p.days}
              className={`px-3 py-1.5 border text-[10px] tracking-wider uppercase rounded-sm transition-all cursor-pointer ${
                days === p.days
                  ? "border-champagne-gold/50 text-champagne-gold bg-champagne-gold/10"
                  : "border-white/10 hover:border-white/20 bg-soft-black text-ivory/60 hover:text-white"
              }`}
            >
              {p.label}
            </button>
          ))}
          <button
            onClick={() => setRefreshKey((n) => n + 1)}
            className="px-3 py-1.5 border border-white/10 hover:border-white/20 text-[10px] tracking-wider uppercase rounded-sm bg-soft-black text-ivory/60 hover:text-white transition-all cursor-pointer"
          >
            Refresh
          </button>
        </div>
      </div>

      {!report ? (
        <div className="py-20 flex flex-col items-center gap-3 text-ivory/40">
          <Loader2 className="w-8 h-8 animate-spin text-champagne-gold" />
          <span className="text-xs tracking-wider uppercase">Counting taps...</span>
        </div>
      ) : !report.available ? (
        <div className="py-16 border border-dashed border-white/[0.08] rounded-sm text-center text-xs text-ivory/40">
          The counts couldn&apos;t be loaded. If this is a new setup, apply database migration 016 first.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Stat icon={<MessageCircle className="w-4 h-4" />} label="WhatsApp taps" value={report.totals.whatsapp} />
            <Stat icon={<Phone className="w-4 h-4" />} label="Call taps" value={report.totals.phone} />
            <Stat icon={<Mail className="w-4 h-4" />} label="Email taps" value={report.totals.email} />
            <Stat label="Form leads, same period" value={report.formLeads} />
          </div>
          <p className="text-[11px] text-ivory/35">
            {report.since ? `Counting since ${timeLabel(report.since)} (India time).` : "No taps counted yet."}
          </p>

          {report.byDay.length > 0 && (
            <>
              <div className="grid lg:grid-cols-2 gap-6 items-start">
                <CountTable title="By day" rows={report.byDay.map((r) => ({ ...r, name: dayLabel(r.day) }))} />
                <CountTable title="Top pages" rows={report.byPage.map((r) => ({ ...r, name: r.page }))} />
              </div>

              <CountTable title="By button" rows={report.byPlacement.map((r) => ({ ...r, name: placementName(r.placement) }))} />

              <section className="space-y-3">
                <h2 className="text-[10px] uppercase tracking-[0.15em] text-ivory/50">By country</h2>
                <ul className="flex flex-wrap gap-2">
                  {report.byCountry.map((c) => (
                    <li key={c.country ?? "unknown"} className="px-3 py-1.5 border border-white/[0.08] bg-soft-black rounded-sm text-xs text-ivory/70">
                      {countryName(c.country)} <span className="ml-1 text-white tabular-nums">{c.count}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="space-y-3">
                <h2 className="text-[10px] uppercase tracking-[0.15em] text-ivory/50">Latest 25 taps</h2>
                <div className="bg-soft-black border border-white/[0.06] rounded-sm overflow-x-auto">
                  <table className="w-full text-left text-xs text-ivory/75">
                    <thead>
                      <tr className="border-b border-white/[0.06] text-ivory/45 uppercase tracking-[0.12em] text-[10px]">
                        <th className="p-3">When (India time)</th>
                        <th className="p-3">Tapped</th>
                        <th className="p-3">Page</th>
                        <th className="p-3">Where on the page</th>
                        <th className="p-3">From</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.04]">
                      {report.recent.map((r, i) => (
                        <tr key={`${r.created_at}-${i}`}>
                          <td className="p-3 whitespace-nowrap text-ivory/50">{timeLabel(r.created_at)}</td>
                          <td className="p-3">{CHANNEL_LABEL[r.channel]}</td>
                          <td className="p-3 break-all">{r.page_path}</td>
                          <td className="p-3">{placementName(r.placement)}</td>
                          <td className="p-3 whitespace-nowrap">
                            {countryName(r.country)}, {r.device}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}

function Stat({ icon, label, value }: { icon?: React.ReactNode; label: string; value: number }) {
  return (
    <div className="bg-soft-black border border-white/[0.06] rounded-sm p-5">
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-ivory/50">
        {icon && <span className="text-champagne-gold/80">{icon}</span>}
        {label}
      </div>
      <div className="mt-2 font-display text-3xl text-white tabular-nums">{value}</div>
    </div>
  );
}

function CountTable({ title, rows }: { title: string; rows: { name: string; whatsapp: number; phone: number; email: number }[] }) {
  return (
    <section className="space-y-3">
      <h2 className="text-[10px] uppercase tracking-[0.15em] text-ivory/50">{title}</h2>
      <div className="bg-soft-black border border-white/[0.06] rounded-sm overflow-x-auto max-h-96 overflow-y-auto">
        <table className="w-full text-left text-xs text-ivory/75">
          <thead>
            <tr className="border-b border-white/[0.06] text-ivory/45 uppercase tracking-[0.12em] text-[10px]">
              <th className="p-3"><span className="sr-only">Name</span></th>
              <th className="p-3 text-right">WhatsApp</th>
              <th className="p-3 text-right">Call</th>
              <th className="p-3 text-right">Email</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04] tabular-nums">
            {rows.map((r) => (
              <tr key={r.name}>
                <td className="p-3 break-all">{r.name}</td>
                <td className="p-3 text-right">{r.whatsapp}</td>
                <td className="p-3 text-right">{r.phone}</td>
                <td className="p-3 text-right">{r.email}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
