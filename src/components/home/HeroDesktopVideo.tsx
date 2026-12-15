"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import type { HeroVideoSource } from "@/lib/media";

interface HeroDesktopVideoProps {
  /** Tried in order; the browser plays the first whose type and media match. */
  sources: HeroVideoSource[];
  /** Tailwind classes for the video (brightness must match the photo under it). */
  className?: string;
}

/** How long a playable video may sit paused before we start it ourselves. */
const AUTOPLAY_GRACE_MS = 2500;

/**
 * Hero background video. The <video> is in the server HTML, so the browser
 * starts downloading it with the page instead of after JavaScript loads, and
 * it is visible from the start: until its first frame is decoded it is
 * transparent and the photo underneath shows. When that photo is the video's
 * own first frame (the default hero), the switch is invisible.
 *
 * A source with `full` is only the opening shots. It loops while the complete
 * video downloads (after the page has loaded, so it never delays the page), and
 * the complete one takes over at the end of a loop, from the same moment. It is
 * played from memory, so a slow connection can no longer freeze it midway; if
 * the download fails, the opening shots simply keep looping.
 *
 * Visitors who ask for reduced motion get no source at all (media query on
 * <source>); on Save-Data or 2G connections the download is stopped once
 * JavaScript runs.
 */
export function HeroDesktopVideo({ sources, className }: HeroDesktopVideoProps) {
  const introRef = useRef<HTMLVideoElement>(null);
  const fullRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const intro = introRef.current;
    if (!intro) return;

    const conn = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    const slow = conn?.saveData || conn?.effectiveType === "slow-2g" || conn?.effectiveType === "2g";
    // Older browsers ignore `media` on <source>, so check reduced motion here too.
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (slow || reduced) {
      intro.pause();
      intro.removeAttribute("src");
      intro.querySelectorAll("source").forEach((s) => s.remove());
      intro.load();
      intro.style.display = "none";
      return;
    }

    const stop = new AbortController();
    const { signal } = stop;
    let active = intro;
    let graceTimer: ReturnType<typeof setTimeout> | undefined;
    let fullUrl: string | undefined;

    // Safari holds autoplay back until it trusts the connection, and browsers
    // can leave a video paused after a tab switch or Back. Start it ourselves.
    const resume = () => {
      if (active.paused && !active.ended && !document.hidden) active.play().catch(() => {});
    };
    const resumeSoon = () => {
      clearTimeout(graceTimer);
      graceTimer = setTimeout(resume, AUTOPLAY_GRACE_MS);
    };
    intro.addEventListener("canplaythrough", resume, { signal });
    intro.addEventListener("canplay", resumeSoon, { signal });
    document.addEventListener("visibilitychange", resume, { signal });
    window.addEventListener("pageshow", resume, { signal });
    // iPhones in Low Power Mode allow video only after a touch.
    document.addEventListener("touchend", resume, { signal, passive: true });
    document.addEventListener("click", resume, { signal });
    if (intro.readyState >= HTMLMediaElement.HAVE_ENOUGH_DATA) resume();
    else if (intro.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) resumeSoon();

    const loadFull = async () => {
      const full = fullRef.current;
      // The browser already chose the intro it can play; take that one's full version.
      const source = sources.find((s) => intro.currentSrc.endsWith(s.src));
      if (!full || !source?.full) return;
      try {
        const res = await fetch(source.full, { signal, priority: "low" });
        if (!res.ok) return;
        const blob = await res.blob();
        if (signal.aborted) return;
        fullUrl = URL.createObjectURL(blob);
      } catch {
        return;
      }

      const takeOver = () => {
        full
          .play()
          .then(() => {
            if (signal.aborted) return;
            active = full;
            full.style.opacity = "1";
            intro.style.display = "none";
            resume();
          })
          .catch(() => {
            // Not allowed to play: go back to looping the opening shots.
            intro.loop = true;
            intro.play().catch(() => {});
          });
      };
      full.addEventListener(
        "loadedmetadata",
        () => {
          full.addEventListener(
            "seeked",
            () => {
              intro.addEventListener("ended", takeOver, { signal, once: true });
              intro.loop = false;
            },
            { signal, once: true },
          );
          // Continue from the frame after the opening shots.
          full.currentTime = intro.duration + 0.01;
        },
        { signal, once: true },
      );
      full.src = fullUrl;
    };

    // Only once the opening shots move and the page itself has loaded.
    let started = false;
    const maybeLoadFull = () => {
      if (started || document.readyState !== "complete" || intro.currentTime === 0) return;
      started = true;
      void loadFull();
    };
    intro.addEventListener("timeupdate", maybeLoadFull, { signal });

    return () => {
      stop.abort();
      clearTimeout(graceTimer);
      if (fullUrl) URL.revokeObjectURL(fullUrl);
    };
  }, [sources]);

  if (sources.length === 0) return null;

  const videoClass = cn("absolute inset-0 h-full w-full object-cover object-center", className);

  return (
    <>
      <video
        ref={introRef}
        autoPlay
        muted
        loop
        preload="auto"
        playsInline
        disablePictureInPicture
        aria-hidden="true"
        className={videoClass}
      >
        {sources.map((source) => (
          <source
            key={source.src}
            src={source.src}
            type={source.type ?? "video/mp4"}
            media={source.media ? `${source.media} and (prefers-reduced-motion: no-preference)` : "(prefers-reduced-motion: no-preference)"}
          />
        ))}
      </video>
      {sources.some((s) => s.full) && (
        <video
          ref={fullRef}
          muted
          loop
          preload="auto"
          playsInline
          disablePictureInPicture
          aria-hidden="true"
          className={videoClass}
          style={{ opacity: 0 }}
        />
      )}
    </>
  );
}
