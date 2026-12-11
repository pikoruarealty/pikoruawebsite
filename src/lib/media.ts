// Public base URL for uploaded media (served by Nginx from MEDIA_DIR on the VPS).
export const MEDIA_BASE = (process.env.NEXT_PUBLIC_MEDIA_BASE_URL ?? "https://www.pikorua.in/media").replace(/\/$/, "");

export const MEDIA = {
  logo: "/logo.png",
  logoIcon: "/logo-icon-512.png",
  founder: `${MEDIA_BASE}/images/founder_v2.jpg`,
  videos: {
    hero: `${MEDIA_BASE}/videos/hero.mp4`,
    hero2: `${MEDIA_BASE}/videos/hero2.mp4`,
    bg: `${MEDIA_BASE}/videos/bg.mp4`,
    bg1: `${MEDIA_BASE}/videos/bg_1.mp4`,
    heroPoster: `/images/hero-living.jpg`,
  },
} as const;

export interface HeroVideoSource {
  src: string;
  /** MIME type with codecs, so the browser skips files it cannot play. */
  type?: string;
  /** Media query for this file (in addition to prefers-reduced-motion). */
  media?: string;
}

/**
 * Default home hero: bg.mp4 with its 0.9 s fade from black cut off, shipped in
 * the app image (public/hero/), with its first frame as the photo shown before
 * the video starts. Every file is under ~0.8 Mbit/s so it streams at once even
 * on a slow route (11 Dec 2026: Cloudflare served India via Paris at ~1 Mbit/s).
 * The browser plays the first source that matches:
 *   - phones (<768 px): 600x800 centre crop, H.264 (the same crop as the phone poster)
 *   - HEVC 1080p for Safari, iPhone and Chrome/Edge with HEVC support
 *   - H.264 720p for everything else
 * Re-encode all three and re-export both posters if the video changes, e.g.
 *   ffmpeg -ss 0.9667 -i bg.mp4 -an -c:v libx265 -b:v 750k -tag:v hvc1 -movflags +faststart out-hevc.mp4
 *   ffmpeg -i out.mp4 -frames:v 1 -q:v 3 hero-first-frame.jpg
 *   ffmpeg -i out.mp4 -frames:v 1 -vf "crop=810:1080,scale=900:1200" -q:v 3 hero-first-frame-mobile.jpg
 * File names carry a version: they are cached for a year, so a new video needs a new name.
 */
export const HERO_LOOP_SOURCES: HeroVideoSource[] = [
  { src: "/hero/loop-2026-12b-mobile.mp4", type: 'video/mp4; codecs="avc1.64001F"', media: "(max-width: 767px)" },
  { src: "/hero/loop-2026-12b-1080-hevc.mp4", type: 'video/mp4; codecs="hvc1.1.6.L120.90"' },
  { src: "/hero/loop-2026-12b-720.mp4", type: 'video/mp4; codecs="avc1.64001F"' },
];
export const HERO_FIRST_FRAME = "/images/hero-first-frame.jpg";
export const HERO_FIRST_FRAME_MOBILE = "/images/hero-first-frame-mobile.jpg";
