"use client";

import { useState, useEffect, useMemo, useRef } from "react";

import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { buildWhatsAppUrl, cn, renderListGuard } from "@/lib/utils";
import { env } from "@/lib/env";
import type { StaticProperty } from "@/lib/data/properties";
import { LOCATION_LABELS, LOCATION_SLUGS, RESIDENTIAL_CATEGORY_LABELS } from "@/types";
import type { LocationSlug, ResidentialCategory } from "@/types";
import { propertyMatchesCategoryIntent } from "@/lib/propertyFilters";
import { bhkCounts, searchHomes } from "@/lib/property-search";
import { closestHeading, PropertySearchBar, type PropertySearchState } from "./PropertySearchBar";
import { ExpandedDetailPanel } from "@/components/home/FeaturedResidencesGrid";
import { useCardSlideshow } from "@/hooks/useCardSlideshow";
import { ChevronLeft, ChevronRight, SlidersHorizontal, ChevronDown, X } from "lucide-react";

const FILTERS: { label: string; value: "" | ResidentialCategory }[] = [
  { label: "All", value: "" },
  { label: "Apartments", value: "apartment" },
  { label: "Penthouses", value: "penthouse" },
  { label: "Duplexes", value: "duplex" },
  { label: "Villas", value: "villa" },
  { label: "Bungalows", value: "bungalow" },
  { label: "Plots", value: "plot" },
  { label: "Investment", value: "investment" },
];

const FILTER_VALUES = new Set<ResidentialCategory>(
  FILTERS.map((filter) => filter.value).filter((value): value is ResidentialCategory => Boolean(value))
);
const LOCATION_VALUES = new Set<LocationSlug>(LOCATION_SLUGS);

function getFilterFromUrl(): "" | ResidentialCategory {
  if (typeof window === "undefined") return "";
  const category = new URLSearchParams(window.location.search).get("category");
  return category && FILTER_VALUES.has(category as ResidentialCategory) ? (category as ResidentialCategory) : "";
}

function getAreaFromUrl(): string {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get("area") ?? "";
}

function getSearchFromUrl(): string {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get("q") ?? "";
}

function getLocationFromUrl(): "" | LocationSlug {
  if (typeof window === "undefined") return "";
  const location = new URLSearchParams(window.location.search).get("location");
  return location && LOCATION_VALUES.has(location as LocationSlug) ? (location as LocationSlug) : "";
}

function getBhkFromUrl(): number | null {
  if (typeof window === "undefined") return null;
  const bhk = Number(new URLSearchParams(window.location.search).get("bhk"));
  return Number.isInteger(bhk) && bhk >= 1 && bhk <= 9 ? bhk : null;
}

function getCollectionUrl(
  filter: "" | ResidentialCategory,
  location: "" | LocationSlug,
  area: string,
  search: string,
  bhk: number | null
): string {
  const params = new URLSearchParams();
  if (filter) params.set("category", filter);
  if (location) params.set("location", location);
  if (area) params.set("area", area);
  if (bhk) params.set("bhk", String(bhk));
  if (search.trim()) params.set("q", search.trim());
  const query = params.toString();
  return query ? `/properties?${query}` : "/properties";
}

interface PropertiesGridProps {
  properties: StaticProperty[];
}

export function PropertiesGrid({ properties: currentProperties }: PropertiesGridProps) {
  const [activeFilter, setActiveFilter] = useState<"" | ResidentialCategory>("");
  const [activeLocation, setActiveLocation] = useState<"" | LocationSlug>("");
  const [activeArea, setActiveArea] = useState<string>("");
  const [activeSearch, setActiveSearch] = useState<string>("");
  const [activeBhk, setActiveBhk] = useState<number | null>(null);
  // Counts searches, so each one glides to the homes even if nothing else changed.
  const [searchCount, setSearchCount] = useState(0);
  const [expandedSlug, setExpandedSlug] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const stripRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const areaOptions = Array.from(new Set(currentProperties.map((p) => p.locationLabel))).sort();

  // Sync expanded property from URL path or query on load & listen to popstate
  useEffect(() => {
    const handleUrlSync = () => {
      setActiveFilter(getFilterFromUrl());
      setActiveLocation(getLocationFromUrl());
      setActiveArea(getAreaFromUrl());
      setActiveBhk(getBhkFromUrl());
      setActiveSearch(getSearchFromUrl());

      const pathParts = window.location.pathname.split("/").filter(Boolean);
      // Path format: /properties/[slug]
      if (pathParts[0] === "properties" && pathParts[1]) {
        const found = currentProperties.find((p) => p.slug === pathParts[1]);
        if (found) {
          setExpandedSlug(found.slug);
          return;
        }
      }

      // Query parameter fallback (?property=slug)
      const params = new URLSearchParams(window.location.search);
      const propSlug = params.get("property");
      if (propSlug) {
        const found = currentProperties.find((p) => p.slug === propSlug);
        if (found) {
          setExpandedSlug(found.slug);
          return;
        }
      }

      setExpandedSlug(null);
    };

    handleUrlSync();

    window.addEventListener("popstate", handleUrlSync);
    return () => window.removeEventListener("popstate", handleUrlSync);
  }, [currentProperties]);

  // After a search, glide down so the first row of homes sits right under the sticky bar.
  useEffect(() => {
    const strip = stripRef.current;
    const results = resultsRef.current;
    if (searchCount === 0 || !strip || !results) return;
    const stuckBottom = parseFloat(getComputedStyle(strip).top) + strip.offsetHeight;
    window.scrollTo({
      top: results.getBoundingClientRect().top + window.scrollY - stuckBottom - 32,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }, [searchCount]);

  // Prevent scroll on body when modal is open
  useEffect(() => {
    if (expandedSlug) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [expandedSlug]);

  // Handle ESC key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && expandedSlug) {
        setExpandedSlug(null);
        window.history.pushState(null, "", getCollectionUrl(activeFilter, activeLocation, activeArea, activeSearch, activeBhk));
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [expandedSlug, activeFilter, activeLocation, activeArea, activeSearch, activeBhk]);

  const handleToggleExpand = (slug: string) => {
    if (expandedSlug === slug) {
      setExpandedSlug(null);
      window.history.pushState(null, "", getCollectionUrl(activeFilter, activeLocation, activeArea, activeSearch, activeBhk));
    } else {
      setExpandedSlug(slug);
      window.history.pushState(null, "", `/properties/${slug}`);
    }
  };

  const handleCloseProperty = () => {
    setExpandedSlug(null);
    window.history.pushState(null, "", getCollectionUrl(activeFilter, activeLocation, activeArea, activeSearch, activeBhk));
  };

  const handleFilterChange = (filter: "" | ResidentialCategory) => {
    setActiveFilter(filter);
    setExpandedSlug(null);
    window.history.pushState(null, "", getCollectionUrl(filter, activeLocation, activeArea, activeSearch, activeBhk));
  };

  const handleLocationClear = () => {
    setActiveLocation("");
    setExpandedSlug(null);
    window.history.pushState(null, "", getCollectionUrl(activeFilter, "", activeArea, activeSearch, activeBhk));
  };

  const handleAreaChange = (area: string) => {
    setActiveArea(area);
    setExpandedSlug(null);
    window.history.pushState(null, "", getCollectionUrl(activeFilter, activeLocation, area, activeSearch, activeBhk));
  };

  const handleSearch = (next: PropertySearchState) => {
    setActiveFilter(next.category);
    setActiveLocation(next.location);
    setActiveArea(next.area);
    setActiveBhk(next.bhk);
    setActiveSearch(next.query);
    setExpandedSlug(null);
    window.history.pushState(null, "", getCollectionUrl(next.category, next.location, next.area, next.query, next.bhk));
    setSearchCount((count) => count + 1);
  };

  const handleSearchClear = () => {
    setActiveSearch("");
    setExpandedSlug(null);
    window.history.pushState(null, "", getCollectionUrl(activeFilter, activeLocation, activeArea, "", activeBhk));
  };

  const handleBhkClear = () => {
    setActiveBhk(null);
    setExpandedSlug(null);
    window.history.pushState(null, "", getCollectionUrl(activeFilter, activeLocation, activeArea, activeSearch, null));
  };

  const applied = useMemo<PropertySearchState>(
    () => ({ query: activeSearch, category: activeFilter, location: activeLocation, area: activeArea, bhk: activeBhk }),
    [activeSearch, activeFilter, activeLocation, activeArea, activeBhk]
  );
  const search = useMemo(() => searchHomes(currentProperties, applied.query, applied), [currentProperties, applied]);
  const filtered = search.matches;
  const budget = search.parsed.budget.join(" ");

  // The menus offer only choices that lead to at least one home.
  const typeOptions = FILTERS.filter(
    (f): f is { label: string; value: ResidentialCategory } =>
      f.value !== "" && currentProperties.some((p) => propertyMatchesCategoryIntent(p, f.value as ResidentialCategory))
  );
  const bhkOptions = [...new Set(currentProperties.flatMap((p) => [...bhkCounts(p)]))].sort((a, b) => a - b);

  const filterLabel = [
    activeBhk ? `${activeBhk} BHK` : "",
    activeFilter ? FILTERS.find((f) => f.value === activeFilter)?.label : "",
    activeArea || (activeLocation ? LOCATION_LABELS[activeLocation] : ""),
  ]
    .filter(Boolean)
    .join(", ");
  const noMatchLabel = [activeSearch ? `\u201c${activeSearch}\u201d` : "", filterLabel].filter(Boolean).join(" with ");
  const noMatchWhatsAppUrl = buildWhatsAppUrl(
    env.WHATSAPP_NUMBER,
    `Hi, I searched for ${noMatchLabel || "a home"} on pikorua.in and didn't find an exact match. Do you have something like this?`
  );
  const budgetWhatsAppUrl = buildWhatsAppUrl(
    env.WHATSAPP_NUMBER,
    `Hi, I searched for ${noMatchLabel} on pikorua.in. Which of these homes fit my budget?`
  );

  const activeProperty = currentProperties.find((p) => p.slug === expandedSlug);

  const activeChips: { key: string; label: string; onClear: () => void }[] = [
    ...(activeSearch ? [{ key: "search", label: `"${activeSearch}"`, onClear: handleSearchClear }] : []),
    ...(activeFilter ? [{ key: "category", label: FILTERS.find((f) => f.value === activeFilter)!.label, onClear: () => handleFilterChange("") }] : []),
    ...(activeArea ? [{ key: "area", label: activeArea, onClear: () => handleAreaChange("") }] : []),
    ...(activeLocation ? [{ key: "location", label: LOCATION_LABELS[activeLocation], onClear: handleLocationClear }] : []),
    ...(activeBhk ? [{ key: "bhk", label: `${activeBhk} BHK`, onClear: handleBhkClear }] : []),
  ];

  const handleClearAll = () => {
    setActiveFilter("");
    setActiveLocation("");
    setActiveArea("");
    setActiveSearch("");
    setActiveBhk(null);
    setExpandedSlug(null);
    window.history.pushState(null, "", "/properties");
  };

  return (
    <>
      {/* Filter strip */}
      {/* On phones and tablets the bar (107px high) scrolls away and only the Filters row
          stays under the header (56px, then 64px); on desktop everything stays. */}
      <div
        ref={stripRef}
        className="bg-lux-black border-b border-white/[0.06] sticky top-[-51px] sm:top-[-43px] lg:top-20 z-30"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

          {/* Powers /properties?q= and the Sitelinks Searchbox */}
          <PropertySearchBar
            properties={currentProperties}
            applied={applied}
            areas={areaOptions}
            types={typeOptions}
            bhks={bhkOptions}
            onSearch={handleSearch}
            onClearQuery={handleSearchClear}
          />

          {/* Toggle row: Filters button · result count · clear all */}
          <div className="flex items-center justify-between gap-4 py-4">
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              className={cn(
                "inline-flex items-center gap-2 px-4 py-2 text-[11px] font-sans uppercase tracking-[0.15em] border rounded-sm transition-all duration-150",
                filtersOpen
                  ? "border-champagne-gold/60 text-ivory bg-champagne-gold/10"
                  : "border-white/[0.1] text-ivory/60 hover:border-white/25 hover:text-ivory"
              )}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Filters
              {activeChips.length > 0 && (
                <span className="flex items-center justify-center w-4 h-4 rounded-full bg-champagne-gold text-lux-black text-[9px] font-medium">
                  {activeChips.length}
                </span>
              )}
              <ChevronDown className={cn("w-3.5 h-3.5 transition-transform duration-200", filtersOpen && "rotate-180")} />
            </button>

            <div className="flex items-center gap-4">
              <span
                id="property-search-count"
                aria-live="polite"
                className="text-[10px] font-sans uppercase tracking-[0.15em] text-ivory/35 whitespace-nowrap"
              >
                {filtered.length} {filtered.length === 1 ? "Residence" : "Residences"}
              </span>
              {activeChips.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="text-[10px] font-sans uppercase tracking-[0.15em] text-ivory/40 hover:text-champagne-gold transition-colors whitespace-nowrap"
                >
                  Clear All
                </button>
              )}
            </div>
          </div>

          {/* Active filter chips — visible even when the panel is collapsed */}
          {activeChips.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-4 scrollbar-none">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onClear}
                  className="flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-sans uppercase tracking-[0.12em] text-champagne-gold bg-champagne-gold/10 border border-champagne-gold/30 rounded-sm hover:border-champagne-gold/60 transition-colors duration-150"
                >
                  {chip.label}
                  <X className="w-3 h-3" />
                </button>
              ))}
            </div>
          )}

          {/* Expandable filter panel */}
          <AnimatePresence initial={false}>
            {filtersOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: "easeInOut" }}
                className="overflow-hidden"
              >
                <div className="pb-5 space-y-4">
                  {/* Type */}
                  <div>
                    <p className="text-[9px] font-sans uppercase tracking-[0.2em] text-ivory/30 mb-2">Type</p>
                    <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
                      {FILTERS.map((f) => (
                        <button
                          key={f.value}
                          onClick={() => handleFilterChange(f.value)}
                          className={cn(
                            "flex-shrink-0 px-5 py-2 text-[11px] font-sans uppercase tracking-[0.15em] border transition-all duration-150 rounded-sm",
                            activeFilter === f.value
                              ? "border-champagne-gold/60 text-ivory bg-champagne-gold/10"
                              : "border-white/[0.08] text-ivory/50 hover:border-white/20 hover:text-ivory"
                          )}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Area */}
                  <div>
                    <p className="text-[9px] font-sans uppercase tracking-[0.2em] text-ivory/30 mb-2">Area</p>
                    <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
                      <button
                        onClick={() => handleAreaChange("")}
                        className={cn(
                          "flex-shrink-0 px-4 py-1.5 text-[10px] font-sans uppercase tracking-[0.14em] border transition-all duration-150 rounded-sm",
                          activeArea === ""
                            ? "border-champagne-gold/60 text-ivory bg-champagne-gold/10"
                            : "border-white/[0.07] text-ivory/40 hover:border-white/20 hover:text-ivory"
                        )}
                      >
                        All Areas
                      </button>
                      {areaOptions.map((area) => (
                        <button
                          key={area}
                          onClick={() => handleAreaChange(area)}
                          className={cn(
                            "flex-shrink-0 px-4 py-1.5 text-[10px] font-sans uppercase tracking-[0.14em] border transition-all duration-150 rounded-sm",
                            activeArea === area
                              ? "border-champagne-gold/60 text-ivory bg-champagne-gold/10"
                              : "border-white/[0.07] text-ivory/40 hover:border-white/20 hover:text-ivory"
                          )}
                        >
                          {area}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Grid */}
      <section className="bg-lux-black py-16 lg:py-20">
        <div ref={resultsRef} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {budget && filtered.length > 0 && (
            <div
              data-contact-placement="search_budget"
              className="mb-8 flex flex-col gap-4 border border-white/[0.07] bg-soft-black/40 rounded-sm p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <p className="font-sans text-sm leading-relaxed text-ivory/60">
                <span className="text-ivory/85">Prices are shared on request.</span> Tell us your budget ({budget}) and
                we&rsquo;ll say which of these homes fit.
              </p>
              <a
                href={budgetWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center justify-center px-6 py-3 text-xs font-sans uppercase tracking-[0.18em] text-champagne-gold border border-champagne-gold/50 hover:border-champagne-gold hover:bg-champagne-gold/10 transition-colors rounded-sm"
              >
                Ask on WhatsApp
              </a>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filtered.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                isExpanded={expandedSlug === property.slug}
                onToggle={() => handleToggleExpand(property.slug)}
              />
            ))}
          </div>
          {filtered.length === 0 && (
            <div>
              <div
                data-contact-placement="search_no_results"
                className="mb-10 flex flex-col gap-5 border border-white/[0.07] bg-soft-black/40 rounded-sm p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8"
              >
                <div>
                  <p className="font-sans text-sm text-ivory/80">
                    {search.emptyAreas.length > 0 ? (
                      <>No homes listed in <span className="text-ivory">{search.emptyAreas.join(" or ")}</span> right now.</>
                    ) : (
                      <>No exact match{noMatchLabel ? <> for <span className="text-ivory">{noMatchLabel}</span></> : null} in our public listings.</>
                    )}
                  </p>
                  <p className="mt-1.5 font-sans text-sm text-ivory/50">
                    We may have private options. Tell us what you need and we&rsquo;ll check off-market homes.
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
                  <a
                    href={noMatchWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center px-6 py-3 text-xs font-sans uppercase tracking-[0.18em] text-champagne-gold border border-champagne-gold/50 hover:border-champagne-gold hover:bg-champagne-gold/10 transition-colors rounded-sm"
                  >
                    Ask on WhatsApp
                  </a>
                  <Link
                    href="/contact"
                    className="inline-flex items-center justify-center px-6 py-3 text-xs font-sans uppercase tracking-[0.18em] text-ivory/60 border border-white/[0.12] hover:border-white/30 hover:text-ivory transition-colors rounded-sm"
                  >
                    Start Private Search
                  </Link>
                </div>
              </div>
              {search.closest.length > 0 && (
                <>
                  <h2 className="mb-6 text-[10px] font-sans uppercase tracking-[0.2em] text-ivory/45">
                    {closestHeading(search)}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                    {renderListGuard(
                      search.closest,
                      (property) => (
                        <PropertyCard
                          key={property.id}
                          property={property}
                          isExpanded={expandedSlug === property.slug}
                          onToggle={() => handleToggleExpand(property.slug)}
                        />
                      ),
                      null
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Centered Popup Modal */}
      <AnimatePresence>
        {activeProperty && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-8">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              onClick={handleCloseProperty}
              className="absolute inset-0 bg-black/90 backdrop-blur-sm cursor-pointer"
            />

            {/* Modal */}
            <motion.div
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 16, opacity: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-full max-w-[1160px] h-[90vh] sm:h-[85vh] md:h-[80vh] max-h-[90vh] bg-lux-black border border-white/[0.08] rounded-2xl overflow-hidden flex flex-col md:flex-row z-10 focus:outline-none"
              role="dialog"
              aria-modal="true"
              tabIndex={-1}
            >
              <ExpandedDetailPanel property={activeProperty} onClose={handleCloseProperty} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

interface PropertyCardProps {
  property: StaticProperty;
  isExpanded: boolean;
  onToggle: () => void;
}

function PropertyCard({ property, isExpanded, onToggle }: PropertyCardProps) {
  const images = property.images && property.images.length > 0 ? property.images : [property.coverImage];
  const {
    attach: slideAttach,
    index: slideIndex,
    direction: slideDirection,
    goTo: slideGoTo,
    next: slideNext,
    prev: slidePrev,
    setPaused: slideSetPaused,
  } = useCardSlideshow<HTMLDivElement>(images.length);
  const currentImgIdx = slideIndex;
  const direction = slideDirection;

  const handlePrevImg = (e: React.MouseEvent) => {
    e.stopPropagation();
    slidePrev();
  };

  const handleNextImg = (e: React.MouseEvent) => {
    e.stopPropagation();
    slideNext();
  };

  const cardImgVariants = {
    enter: (dir: number) => ({
      x: dir > 0 ? 30 : -30,
      opacity: 0,
      scale: 1.01,
    }),
    center: {
      x: 0,
      opacity: 1,
      scale: 1,
      transition: {
        x: { type: "spring" as const, stiffness: 220, damping: 26 },
        opacity: { duration: 0.5 },
        scale: { duration: 0.7, ease: "easeOut" as const },
      },
    },
    exit: (dir: number) => ({
      x: dir > 0 ? -30 : 30,
      opacity: 0,
      scale: 0.99,
      transition: {
        x: { type: "spring" as const, stiffness: 220, damping: 26 },
        opacity: { duration: 0.5 },
        scale: { duration: 0.7, ease: "easeIn" as const },
      },
    }),
  };

  return (
    <motion.div
      ref={slideAttach}
      onClick={onToggle}
      onMouseEnter={() => slideSetPaused(true)}
      onMouseLeave={() => slideSetPaused(false)}
      whileHover={{ scale: 1.025 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className={cn(
        "group flex h-full flex-col bg-soft-black border focus-visible:outline-2 focus-visible:outline-champagne-gold text-left cursor-pointer rounded-sm overflow-hidden",
        isExpanded 
          ? "border-white/[0.15] shadow-[0_0_30px_rgba(0,0,0,0.15)]" 
          : "border-white/[0.06] hover:border-white/[0.14]"
      )}
    >
      {/* Image */}
      <div className="relative aspect-[4/3] overflow-hidden bg-soft-black border-b border-white/[0.02]">
        <AnimatePresence initial={false} custom={direction}>
          <motion.div
            key={currentImgIdx}
            custom={direction}
            variants={cardImgVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="absolute inset-0 w-full h-full"
          >
            {images[currentImgIdx] ? (
              <Image
                src={images[currentImgIdx]}
                alt={RESIDENTIAL_CATEGORY_LABELS[property.category]}
                fill
                quality={75}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
                className="object-cover object-center transition-transform duration-[1200ms] ease-out group-hover:scale-105"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-soft-black via-lux-black to-soft-black flex items-center justify-center">
                <span className="text-[9px] uppercase tracking-[0.2em] text-champagne-gold/40 font-sans text-center px-4">
                  Preview on<br />Request
                </span>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Carousel Indicators (Dots) */}
        {images.length > 1 && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex gap-2 items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            {images.map((_, idx) => (
              <div
                key={idx}
                className="relative w-3 h-1.5 flex items-center justify-center cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  if (idx === currentImgIdx) return;
                  slideGoTo(idx, idx > currentImgIdx ? 1 : -1);
                }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-white/30 transition-colors duration-300" />
                {idx === currentImgIdx && (
                  <motion.span
                    layoutId={`activeDot-grid-${property.id}`}
                    className="absolute w-3 h-1.5 rounded-full bg-champagne-gold"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
              </div>
            ))}
          </div>
        )}

        {/* Navigation Arrows */}
        {images.length > 1 && (
          <>
            <button
              onClick={handlePrevImg}
              className="absolute left-2 top-1/2 -translate-y-1/2 z-25 p-1 rounded-full bg-lux-black/75 border border-white/10 text-ivory opacity-0 group-hover:opacity-100 hover:bg-champagne-gold hover:text-lux-black hover:scale-105 transition-all duration-300"
              aria-label="Previous image"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleNextImg}
              className="absolute right-2 top-1/2 -translate-y-1/2 z-25 p-1 rounded-full bg-lux-black/75 border border-white/10 text-ivory opacity-0 group-hover:opacity-100 hover:bg-champagne-gold hover:text-lux-black hover:scale-105 transition-all duration-300"
              aria-label="Next image"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-6">
          <h2 className="font-display text-[14px] lg:text-[15px] font-normal text-ivory leading-tight group-hover:text-champagne-gold transition-colors duration-200 uppercase tracking-wider">
            <span className="block">{property.configuration}</span>
            {property.floor &&
              !property.configuration
                .toLocaleLowerCase("en-IN")
                .includes(property.floor.toLocaleLowerCase("en-IN")) && (
              <span className="block text-xs font-sans text-champagne-gold/90 mt-1.5 normal-case tracking-normal">{property.floor}</span>
            )}
          </h2>
          <p className="text-xs font-sans text-ivory/40 uppercase tracking-[0.12em] mt-1.5">
            {property.locationLabel}
          </p>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-white/[0.04] pt-3">
          <span className="text-xs font-sans text-ivory/50">
            {RESIDENTIAL_CATEGORY_LABELS[property.category]}
          </span>
          <Link
            href={`/properties/${property.slug}`}
            onClick={(event) => event.stopPropagation()}
            className="text-xs font-sans uppercase tracking-[0.12em] text-ivory/40 group-hover:text-champagne-gold/80 flex items-center gap-1 transition-all duration-300"
          >
            Details
            <span className="transform group-hover:translate-x-1 transition-transform duration-300">→</span>
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
