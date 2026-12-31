import Link from "next/link";
import type { FactTableData } from "@/lib/data/geo";
import type { StaticProperty } from "@/lib/data/properties";
import { PROPERTY_STATUS_LABELS } from "@/types";

/**
 * Fills a page's `listingTable` straight from /admin: never a project name.
 * Pre-launch homes are left out; they have no prices and may not be registered
 * yet. Plots have no building stage, so that column is dropped for them.
 */
export function buildListingTable(
  text: { heading: string; intro: string },
  properties: StaticProperty[]
): FactTableData {
  const shown = properties
    .filter((p) => p.status !== "pre-launch")
    .sort((a, b) => a.locationLabel.localeCompare(b.locationLabel));
  const plotsOnly = shown.length > 0 && shown.every((p) => p.category === "plot");
  return {
    ...text,
    columns: plotsOnly ? ["Plot", "Size", "Price"] : ["Home", "Size", "Status", "Price"],
    rows: shown.map((p) => {
      const price = (!p.priceOnRequest && p.price) || "Price on Request";
      const name = `${p.configuration}, ${p.locationLabel}`;
      return {
        href: `/properties/${p.slug}`,
        cells: plotsOnly ? [name, p.sizeRange, price] : [name, p.sizeRange, PROPERTY_STATUS_LABELS[p.status], price],
      };
    }),
  };
}

/** A plain facts table for landing pages. On phones each row stacks, so nothing scrolls sideways. */
export function FactTable({ id, table }: { id: string; table: FactTableData }) {
  if (table.rows.length === 0) return null;
  return (
    <section className="border-b border-white/[0.06] py-14 lg:py-20" aria-labelledby={id}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 id={id} className="font-display text-[clamp(1.4rem,2.6vw,2.2rem)] font-light uppercase tracking-wider">
          {table.heading}
        </h2>
        <p className="mt-4 max-w-3xl font-sans text-sm leading-relaxed text-ivory/65">{table.intro}</p>
        <table className="mt-8 block w-full border-t border-white/[0.08] font-sans text-sm sm:table sm:border-collapse">
          <thead className="hidden sm:table-header-group">
            <tr className="sm:border-b sm:border-white/[0.08]">
              {table.columns.map((column) => (
                <th key={column} scope="col" className="py-3 pr-6 text-left text-[11px] font-medium uppercase tracking-[0.12em] text-ivory/50">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="block sm:table-row-group">
            {table.rows.map((row) => (
              <tr key={row.cells.join("|")} className="block border-b border-white/[0.06] py-4 sm:table-row sm:py-0">
                {row.cells.map((cell, i) =>
                  i === 0 ? (
                    <th key={i} scope="row" className="block pb-1.5 text-left font-normal text-ivory sm:table-cell sm:py-4 sm:pr-6">
                      {row.href ? (
                        <Link href={row.href} className="underline decoration-white/25 underline-offset-4 hover:text-champagne-gold">
                          {cell}
                        </Link>
                      ) : (
                        cell
                      )}
                    </th>
                  ) : (
                    <td key={i} className="flex justify-between gap-4 py-0.5 text-right text-ivory/75 sm:table-cell sm:py-4 sm:pr-6 sm:text-left">
                      <span className="text-left text-ivory/45 sm:hidden">
                        {table.columns[i]}
                      </span>
                      {cell}
                    </td>
                  )
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
