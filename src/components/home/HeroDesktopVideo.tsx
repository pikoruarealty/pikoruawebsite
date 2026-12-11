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

/**
 * Hero background video. The <video> is in the server HTML, so the browser
 * starts downloading it with the page instead of after JavaScript loads, and
 * it is visible from the start: until its first frame is decoded it is
 * transparent and the photo underneath shows. When that photo is the video's
 * own first frame (the default hero), the switch is invisible.
 *
 * Visitors who ask for reduced motion get no source at all (media query on
 * <source>); on Save-Data or 2G connections the download is stopped once
 * JavaScript runs.
 */
export function HeroDesktopVideo({ sources, className }: HeroDesktopVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const conn = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    const slow = conn?.saveData || conn?.effectiveType === "slow-2g" || conn?.effectiveType === "2g";
    // Older browsers ignore `media` on <source>, so check reduced motion here too.
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (slow || reduced) {
      video.pause();
      video.removeAttribute("src");
      video.querySelectorAll("source").forEach((s) => s.remove());
      video.load();
      video.style.display = "none";
    }
  }, []);

  if (sources.length === 0) return null;

  return (
    <video
      ref={videoRef}
      autoPlay
      muted
      loop
      preload="auto"
      playsInline
      disablePictureInPicture
      aria-hidden="true"
      className={cn("absolute inset-0 h-full w-full object-cover object-center", className)}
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
  );
}
