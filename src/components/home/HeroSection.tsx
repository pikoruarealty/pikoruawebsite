import { cn } from "@/lib/utils";
import { HERO_FIRST_FRAME, HERO_FIRST_FRAME_MOBILE, HERO_LOOP_SOURCES, MEDIA } from "@/lib/media";
import { HeroDesktopVideo } from "./HeroDesktopVideo";

interface HeroSectionProps {
  headlineLines?: string[];
  /**
   * A video set in /admin. Leave empty for the default hero, whose photo is the
   * video's own first frame so the video seems to play from the first moment.
   */
  customVideoUrl?: string;
}

export function HeroSection({
  headlineLines = ["Private luxury", "residences,", "quietly curated."],
  customVideoUrl,
}: HeroSectionProps) {
  // Default: trimmed loop + its exact first frame (desktop, and a centre crop for phones).
  // Custom /admin video: the old interior photo shows until the video covers it.
  const videoSources = customVideoUrl ? [{ src: customVideoUrl, type: "video/mp4" }] : HERO_LOOP_SOURCES;
  const desktopSrc = customVideoUrl ? MEDIA.videos.heroPoster : HERO_FIRST_FRAME;
  const mobileSrc = customVideoUrl ? "/images/hero-mobile.jpg" : HERO_FIRST_FRAME_MOBILE;
  // The photo and the video must look identical where one hands over to the other.
  const tone = customVideoUrl ? "brightness-75" : "brightness-125";

  return (
    <section
      className="relative flex h-screen min-h-[640px] max-h-[1000px] flex-col justify-end overflow-hidden bg-lux-black"
      aria-label="Hero"
    >
      {/* Responsive preloads hoisted automatically to document head */}
      <link rel="preload" as="image" href={mobileSrc} media="(max-width: 767px)" />
      <link rel="preload" as="image" href={desktopSrc} media="(min-width: 768px)" />

      <div
        className="absolute inset-0 bg-gradient-to-br from-soft-black via-lux-black to-lux-black"
        aria-hidden="true"
      />

      {/* Responsive hero image using native picture element to prevent dual download */}
      <picture className="absolute inset-0 block h-full w-full">
        <source media="(max-width: 767px)" srcSet={mobileSrc} />
        <source media="(min-width: 768px)" srcSet={desktopSrc} />
        <img
          src={desktopSrc}
          alt="Luxury residential property in Ahmedabad"
          fetchPriority="high"
          decoding="async"
          className={cn("h-full w-full object-cover object-center", tone)}
          aria-hidden="true"
        />
      </picture>

      <HeroDesktopVideo sources={videoSources} className="brightness-125" />

      <div
        className="absolute inset-0 bg-gradient-to-r from-lux-black/70 via-lux-black/35 to-transparent"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-lux-black/65 via-lux-black/10 to-transparent"
        aria-hidden="true"
      />

      <div
        className="absolute left-0 top-1/4 hidden h-1/2 w-px bg-gradient-to-b from-transparent via-champagne-gold/40 to-transparent lg:block"
        aria-hidden="true"
      />

      <div className="relative w-full px-6 pb-32 sm:pb-36 sm:px-8 md:pb-20 lg:px-12 lg:pb-24">
        {/* The heading names the service and city; the slogan below it is the visual headline. */}
        <h1 className="mb-4 font-sans text-[10px] font-medium uppercase tracking-[0.12em] text-champagne-gold sm:text-[11px] sm:tracking-[0.25em]">
          Ahmedabad&rsquo;s Leading Luxury Real Estate Advisory
        </h1>
        <p className="mb-5 max-w-3xl font-display text-[clamp(1.75rem,3.8vw,3.25rem)] font-normal leading-[1.15] tracking-wide text-ivory">
          {headlineLines.map((line, i) => {
            const lowerLine = line.toLowerCase();
            const isGold = lowerLine.includes("most luxury buyers") || lowerLine.includes("hnis and nris");

            return (
              <span
                key={i}
                className={cn("block min-h-[1.15em]", isGold ? "text-champagne-gold" : "text-ivory")}
              >
                {/* The trailing space keeps the words apart for search engines and screen readers. */}
                <span className="inline">{line} </span>
              </span>
            );
          })}
        </p>
      </div>

    </section>
  );
}
