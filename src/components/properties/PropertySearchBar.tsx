"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, ChevronRight, Search, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { StaticProperty } from "@/lib/data/properties";
import { searchHomes, type PropertySelection } from "@/lib/property-search";
import { cn } from "@/lib/utils";
import { RESIDENTIAL_CATEGORY_LABELS } from "@/types";
import type { ResidentialCategory } from "@/types";

const LIST_SIZE = 5;

export interface PropertySearchState extends PropertySelection {
  query: string;
}

interface Option<T> {
  value: T;
  label: string;
}

interface PropertySearchBarProps {
  properties: StaticProperty[];
  /** What the grid shows now. The bar keeps its own draft until Search is pressed. */
  applied: PropertySearchState;
  areas: string[];
  types: Option<ResidentialCategory>[];
  bhks: number[];
  onSearch: (next: PropertySearchState) => void;
  onClearQuery: () => void;
}

/**
 * One bar: a typing box plus Area, Type and BHK menus. Matching homes drop down
 * while typing; the grid below changes only on Search (user decision, 23 Dec 2026).
 */
export function PropertySearchBar({ properties, applied, areas, types, bhks, onSearch, onClearQuery }: PropertySearchBarProps) {
  const router = useRouter();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(applied);
  const [seen, setSeen] = useState(applied);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  // The Filters panel, a chip or the Back button changed something: take over
  // that part only, so words being typed are not lost.
  if (
    seen.query !== applied.query ||
    seen.category !== applied.category ||
    seen.location !== applied.location ||
    seen.area !== applied.area ||
    seen.bhk !== applied.bhk
  ) {
    setSeen(applied);
    setDraft({ ...applied, query: seen.query === applied.query ? draft.query : applied.query });
  }

  // Words typed before the page's code loaded are in the box but not in state.
  useEffect(() => {
    const typed = inputRef.current?.value ?? "";
    if (typed) setDraft((d) => (d.query ? d : { ...d, query: typed }));
  }, []);

  const hasDraft = Boolean(draft.query.trim() || draft.category || draft.area || draft.bhk);
  const result = useMemo(() => (hasDraft ? searchHomes(properties, draft.query, draft) : null), [properties, draft, hasDraft]);
  const homes = result ? (result.matches.length ? result.matches : result.closest).slice(0, LIST_SIZE) : [];
  const showList = open && result !== null;

  const update = (patch: Partial<PropertySearchState>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setActive(-1);
  };

  const submit = () => {
    setOpen(false);
    setActive(-1);
    inputRef.current?.blur(); // closes the phone keyboard so the homes show
    onSearch({ ...draft, query: draft.query.trim() });
  };

  const clearQuery = () => {
    update({ query: "" });
    if (applied.query) onClearQuery();
    inputRef.current?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && homes.length > 0) {
      event.preventDefault();
      if (!showList) return setOpen(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (i + step + homes.length + 1 + 1) % (homes.length + 1) - 1);
    } else if (event.key === "Enter" && showList && homes[active]) {
      event.preventDefault();
      router.push(`/properties/${homes[active].slug}`);
    } else if (event.key === "Escape" && (showList || draft.query)) {
      event.stopPropagation();
      event.preventDefault();
      if (showList) setOpen(false);
      else clearQuery();
    }
  };

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="pt-4"
    >
      {/* gap-px over a light background draws the dividers. Phones: box and Search on one
          row, menus on the next. PropertiesGrid's sticky offset relies on these heights. */}
      <div className="grid grid-cols-3 gap-px rounded-sm border border-white/[0.1] bg-white/[0.1] transition-colors focus-within:border-champagne-gold/50 lg:grid-cols-[minmax(0,1fr)_11.5rem_10rem_8rem_8.5rem]">
        <div
          className="relative col-span-2 lg:col-span-1"
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
          }}
        >
          <label htmlFor="property-search" className="sr-only">
            Search luxury properties in Ahmedabad
          </label>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ivory/40" />
          {/* 16px text on phones: iOS zooms the page into smaller inputs.
              Native search "x" hidden: we draw our own clear button. */}
          <input
            ref={inputRef}
            id="property-search"
            type="search"
            name="q"
            role="combobox"
            aria-expanded={showList}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
            aria-describedby="property-search-count"
            value={draft.query}
            onChange={(event) => {
              update({ query: event.target.value });
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onClick={() => setOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder="Area, BHK or type"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="search"
            className="h-11 w-full bg-lux-black pl-10 pr-9 font-sans text-base text-ivory placeholder:text-ivory/35 outline-none! sm:text-sm lg:h-[3.25rem] [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none"
          />
          {draft.query && (
            <button
              type="button"
              onClick={clearQuery}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 -translate-y-1/2 p-2 text-ivory/40 transition-colors hover:text-ivory"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}

          <AnimatePresence>
            {showList && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                // Keep the cursor in the box while the list is clicked or scrolled.
                onMouseDown={(event) => event.preventDefault()}
                className="absolute left-0 top-full z-20 mt-2 max-h-[min(28rem,60vh)] w-[calc(150%+1px)] overflow-y-auto overscroll-contain rounded-sm border border-white/[0.12] bg-soft-black shadow-2xl lg:w-full"
              >
                <SearchListHeading result={result} homes={homes} />
                <div id={listId} role="listbox" aria-label="Matching homes">
                  {homes.map((home, index) => (
                    <Link
                      key={home.id}
                      id={`${listId}-${index}`}
                      role="option"
                      aria-selected={index === active}
                      tabIndex={-1}
                      href={`/properties/${home.slug}`}
                      onMouseEnter={() => setActive(index)}
                      className={cn(
                        "flex items-center gap-3.5 px-3.5 py-2.5 transition-colors duration-150",
                        index === active && "bg-white/[0.05]"
                      )}
                    >
                      <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-sm bg-lux-black">
                        {home.coverImage && (
                          <Image src={home.coverImage} alt="" fill quality={60} sizes="64px" className="object-cover" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-sans text-sm text-ivory">{home.configuration}</span>
                        <span className="mt-0.5 block truncate font-sans text-xs text-ivory/50">
                          {home.locationLabel} · {RESIDENTIAL_CATEGORY_LABELS[home.category]}
                        </span>
                      </span>
                      <ChevronRight
                        className={cn("h-4 w-4 shrink-0 transition-colors", index === active ? "text-champagne-gold" : "text-ivory/25")}
                      />
                    </Link>
                  ))}
                </div>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={submit}
                  className="block w-full border-t border-white/[0.08] px-3.5 py-3 text-left font-sans text-xs text-champagne-gold transition-colors hover:bg-white/[0.04]"
                >
                  {result.matches.length > 0
                    ? `See ${result.matches.length === 1 ? "this home" : `all ${result.matches.length} homes`}`
                    : "See options"}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <button
          type="submit"
          className="h-11 bg-lux-black font-sans text-[11px] uppercase tracking-[0.18em] text-champagne-gold transition-colors hover:bg-champagne-gold hover:text-lux-black lg:order-last lg:h-[3.25rem]"
        >
          Search
        </button>

        <SearchMenu
          label="Area"
          anyLabel="All areas"
          value={draft.area}
          options={areas.map((area) => ({ value: area, label: area }))}
          onChange={(area) => update({ area: area ?? "", location: "" })}
        />
        <SearchMenu
          label="Type"
          anyLabel="All types"
          value={draft.category}
          options={types}
          onChange={(category) => update({ category: category ?? "" })}
        />
        <SearchMenu
          label="BHK"
          anyLabel="Any BHK"
          value={draft.bhk}
          options={bhks.map((n) => ({ value: n, label: `${n} BHK` }))}
          onChange={(bhk) => update({ bhk })}
        />
      </div>
    </form>
  );
}

function SearchListHeading({ result, homes }: { result: ReturnType<typeof searchHomes>; homes: StaticProperty[] }) {
  if (result.matches.length > 0) {
    if (result.parsed.budget.length === 0) return null;
    return <p className="border-b border-white/[0.08] px-3.5 py-2.5 font-sans text-xs text-ivory/55">Prices are shared on request.</p>;
  }
  return (
    <div className="border-b border-white/[0.08] px-3.5 py-2.5 font-sans text-xs">
      <p className="text-ivory/80">
        {result.emptyAreas.length > 0 ? `No homes listed in ${result.emptyAreas.join(" or ")} right now.` : "No exact match."}
      </p>
      {homes.length > 0 && <p className="mt-0.5 text-ivory/50">{closestHeading(result)}</p>}
    </div>
  );
}

/** "Nearby areas: Sindhu Bhavan Road, Thaltej" and its variants. */
export function closestHeading(result: Pick<ReturnType<typeof searchHomes>, "closest" | "closestKind">): string {
  const areas = [...new Set(result.closest.map((home) => home.locationLabel))].join(", ");
  if (result.closestKind === "nearby") return `Nearby areas: ${areas}`;
  if (result.closestKind === "same-area") return `Other homes in ${areas}`;
  return "Closest homes we have";
}

function SearchMenu<T extends string | number>({
  label,
  anyLabel,
  value,
  options,
  onChange,
}: {
  label: string;
  anyLabel: string;
  value: T | "" | null;
  options: Option<T>[];
  onChange: (value: T | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const chosen = options.find((option) => option.value === value);

  const moveFocus = (event: React.KeyboardEvent) => {
    const items = [...(listRef.current?.querySelectorAll<HTMLElement>("[role=option]") ?? [])];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    items[(to + items.length) % items.length]?.focus();
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-haspopup="listbox"
          aria-label={`${label}: ${chosen?.label ?? anyLabel}`}
          className="group flex h-11 min-w-0 items-center justify-between gap-2 bg-lux-black px-3 text-left font-sans text-sm transition-colors hover:bg-soft-black focus-visible:relative focus-visible:z-10 lg:h-[3.25rem] lg:px-4"
        >
          <span className={cn("truncate", chosen ? "text-ivory" : "text-ivory/50")}>{chosen?.label ?? label}</span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-champagne-gold/70 transition-transform duration-200 group-data-[state=open]:rotate-180" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={8}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          listRef.current?.querySelector<HTMLElement>("[aria-selected=true]")?.focus();
        }}
        className="w-[max(var(--radix-popover-trigger-width),12rem)] rounded-sm border-white/[0.12] bg-soft-black p-1 shadow-2xl"
      >
        <div
          ref={listRef}
          role="listbox"
          aria-label={label}
          onKeyDown={moveFocus}
          className="max-h-[min(20rem,var(--radix-popover-content-available-height))] overflow-y-auto"
        >
          {[{ value: null, label: anyLabel }, ...options].map((option) => {
            const selected = option.value === (chosen?.value ?? null);
            return (
              <button
                key={option.label}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-3 rounded-sm px-3 py-2.5 text-left font-sans text-sm transition-colors hover:bg-white/[0.06] focus-visible:bg-white/[0.06] focus-visible:outline-none",
                  selected ? "text-champagne-gold" : "text-ivory/75"
                )}
              >
                {option.label}
                {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
