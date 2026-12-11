// Public base URL for uploaded media (served by Nginx from MEDIA_DIR on the VPS).
export const MEDIA_BASE = (process.env.NEXT_PUBLIC_MEDIA_BASE_URL ?? "https://www.pikorua.in/media").replace(/\/$/, "");

export const MEDIA = {
  logo: "/logo.png",
  logoIcon: "/logo-icon.png",
  founder: `${MEDIA_BASE}/images/founder_v2.jpg`,
  videos: {
    hero: `${MEDIA_BASE}/videos/hero.mp4`,
    hero2: `${MEDIA_BASE}/videos/hero2.mp4`,
    bg: `${MEDIA_BASE}/videos/bg.mp4`,
    bg1: `${MEDIA_BASE}/videos/bg_1.mp4`,
    heroPoster: `/images/hero-living.jpg`,
  },
} as const;

/**
 * Default home hero: bg.mp4 with its 0.9 s fade from black cut off (11 Dec 2026),
 * shipped in the app image (public/hero/), and its first frame as the photo
 * shown before the video starts. Re-export both together if the video changes:
 *   ffmpeg -i loop.mp4 -frames:v 1 -q:v 3 hero-first-frame.jpg
 *   ffmpeg -i loop.mp4 -frames:v 1 -vf "crop=810:1080,scale=900:1200" -q:v 3 hero-first-frame-mobile.jpg
 */
export const HERO_LOOP_VIDEO = "/hero/loop-2026-12.mp4";
export const HERO_FIRST_FRAME = "/images/hero-first-frame.jpg";
export const HERO_FIRST_FRAME_MOBILE = "/images/hero-first-frame-mobile.jpg";
