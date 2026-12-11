"use client";

import React, { useState, useRef, useEffect } from "react";
import { useMarqueeSpeed } from "@/hooks/useMarqueeSpeed";
import { STATIC_TOURS } from "@/lib/data/tours";

interface VirtualToursProps {
  tours?: { id: string; title: string; subtitle: string; thumbnail?: string }[];
}

/** Thin gold play mark (icon strokes are an allowed use of gold). */
function PlayMark() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 flex-shrink-0" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="7.25" stroke="currentColor" strokeWidth="1" />
      <path d="M6.6 5.4v5.2L10.8 8 6.6 5.4Z" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" />
    </svg>
  );
}

export function VirtualTours({ tours }: VirtualToursProps = {}) {
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [lastClosedId, setLastClosedId] = useState<string | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { ref: marqueeRef, durationSeconds } = useMarqueeSpeed<HTMLDivElement>();
  const validTours = (tours || []).filter(t => t && t.id && t.id.trim() !== "");
  const displayedTours = validTours.length > 0 ? validTours : STATIC_TOURS;

  const handleMouseEnter = (id: string) => {
    setIsHovered(true);
    // Do not trigger modal if modal is already open or this card was just closed
    if (activeVideoId || id === lastClosedId) return;
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    hoverTimeoutRef.current = setTimeout(() => {
      setActiveVideoId(id);
    }, 5000); // 5 seconds delay
  };

  const handleMouseLeave = (id: string) => {
    setIsHovered(false);
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    if (id === lastClosedId) {
      setLastClosedId(null); // Reset lastClosedId once cursor leaves the card
    }
  };

  const handleClose = () => {
    setLastClosedId(activeVideoId);
    setActiveVideoId(null);
  };

  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    };
  }, []);

  return (
    <section className="bg-lux-black pt-12 pb-6 lg:pt-16 lg:pb-8 border-t border-white/[0.06]" aria-labelledby="virtual-tours-heading">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mb-6 text-center">
        <p className="text-[10px] uppercase tracking-[0.25em] text-champagne-gold font-sans mb-3">
          Virtual Walkthroughs
        </p>
        <h2
          id="virtual-tours-heading"
          className="font-display text-[clamp(1.5rem,3vw,2.25rem)] font-normal text-ivory leading-tight uppercase tracking-wider mb-3"
        >
          Explore Our Properties
        </h2>
        <p className="text-ivory/50 font-sans text-xs leading-relaxed max-w-md mx-auto">
          Take a virtual tour of our exclusive luxury properties.
        </p>
        <div className="w-12 h-px bg-champagne-gold/30 mx-auto mt-4" aria-hidden="true" />
      </div>

      {/* Horizontal Continuous Marquee Slider */}
      <div className="marquee-container w-full overflow-hidden relative py-4 bg-soft-black/20">
        {/* Vignette Gradients */}
        <div className="absolute top-0 bottom-0 left-0 w-12 sm:w-32 bg-gradient-to-r from-lux-black to-transparent z-10 pointer-events-none" />
        <div className="absolute top-0 bottom-0 right-0 w-12 sm:w-32 bg-gradient-to-l from-lux-black to-transparent z-10 pointer-events-none" />

        <div
          ref={marqueeRef}
          className="flex gap-6 w-max animate-marquee"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          style={{
            animationPlayState: (activeVideoId || isHovered) ? "paused" : "running",
            ...(durationSeconds ? { animationDuration: `${durationSeconds}s` } : {}),
          }}
        >
          {[...displayedTours, ...displayedTours].map((tour, idx) => (
            <div
              key={`${tour.id}-${idx}`}
              onMouseEnter={() => handleMouseEnter(tour.id)}
              onMouseLeave={() => handleMouseLeave(tour.id)}
              onClick={() => setActiveVideoId(tour.id)}
              className="group relative flex flex-col justify-end w-[290px] h-[190px] sm:w-[380px] sm:h-[240px] rounded-xl overflow-hidden bg-soft-black border border-white/[0.06] hover:shadow-[0_8px_32px_rgba(0,0,0,0.4)] hover:-translate-y-1 transition-all duration-300 flex-shrink-0 cursor-pointer"
            >
              {/* One clean photo of the home (set per tour in /admin); YouTube cover until then.
                  The same soft grade on every card keeps the row calm. */}
              <img
                src={tour.thumbnail?.trim() || `https://img.youtube.com/vi/${tour.id}/maxresdefault.jpg`}
                alt={`${tour.title}${tour.subtitle ? `, ${tour.subtitle}` : ""}: video walkthrough`}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover saturate-[0.85] brightness-[0.85] transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                onError={(e) => {
                  const img = e.target as HTMLImageElement;
                  const fallback = `https://img.youtube.com/vi/${tour.id}/hqdefault.jpg`;
                  if (img.src !== fallback) img.src = fallback;
                }}
              />

              <div className="absolute inset-0 bg-gradient-to-t from-lux-black/90 via-lux-black/30 to-transparent" aria-hidden="true" />

              <div className="relative p-5 sm:p-6">
                <p className="mb-2 flex items-center gap-2 font-sans text-[9px] uppercase tracking-[0.25em] text-ivory/60">
                  <span className="text-champagne-gold/80"><PlayMark /></span>
                  Walkthrough
                </p>
                <p className="font-display text-lg sm:text-xl font-normal leading-snug tracking-wide text-ivory">
                  {tour.title}
                </p>
                {tour.subtitle && (
                  <p className="mt-1 font-sans text-[10px] uppercase tracking-[0.15em] text-ivory/55 transition-colors duration-300 group-hover:text-champagne-gold">
                    {tour.subtitle}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lightbox / Video Popup Modal */}
      {activeVideoId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md animate-in fade-in duration-300"
          onClick={handleClose}
        >
          <div
            className="relative w-[90%] max-w-[800px] aspect-video bg-soft-black border border-champagne-gold/30 rounded-xl overflow-hidden shadow-[0_0_50px_rgba(200,164,93,0.3)]"
            onClick={(e) => e.stopPropagation()}
          >
            <iframe
              src={`https://www.youtube.com/embed/${activeVideoId}?autoplay=1&mute=1&controls=1&rel=0&modestbranding=1`}
              title="Property Walkthrough Video"
              className="w-full h-full border-none"
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
            
            {/* Close Button */}
            <button
              onClick={handleClose}
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/60 hover:bg-black/90 hover:text-champagne-gold text-white flex items-center justify-center transition-all duration-200 border border-white/10 hover:border-champagne-gold/40 text-lg shadow-lg font-sans"
              aria-label="Close video player"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
