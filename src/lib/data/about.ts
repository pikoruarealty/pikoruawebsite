// Fallback About page content, used when the Supabase "pages" singleton
// (id: "about", managed via /admin) has no content yet. Shared between
// the About page and the homepage founder teaser so the copy has one
// source of truth.

/** The name shown everywhere on the site (management, 11 Dec 2026). */
export const FOUNDER_NAME = "Jitendra Pareek";
/** Full legal name: only in structured data, as alternateName, so search engines tie the two together. */
export const FOUNDER_FULL_NAME = "Jitendra KallashChandra Pareek";

/** The founder's own words, quoted on the home page (supplied by management, 11 Dec 2026). "\n" starts a new line (asked for 13 Dec 2026). */
export const FOUNDER_HOME_QUOTE =
  "My ambition has always been to build a real estate brand that stands for something bigger than business.\nA brand respected for its knowledge, trusted for its integrity and remembered for always doing what is right for its customers. That is the legacy I want PIKORUA to create.";

export const DEFAULT_HERO_TITLE = "About PIKORUA";

export const DEFAULT_FOUNDER_STORY: string[] = [
  "At PIKORUA Realty, we do not just deal in luxury real estate — we define it. Founded by Jitendra, a name built on trust, ethics, and expertise, we are among Ahmedabad’s most respected luxury real estate consultancies, known for creating meaningful relationships and delivering long-term value through every interaction. Our name, PIKORUA, is inspired by the Māori symbol of infinity, representing endless trust, lasting relationships, and a continuous journey of growth.",
  "Known in the market for his honest guidance, refined taste, and impeccable discretion, Jitendra has built a reputation where every client feels understood, valued, and represented with integrity.",
  "With deep experience in prime areas like Sindhu Bhavan Road and Iskon-Ambli, Jitendra and his team advise business leaders, public figures, NRIs and discerning families seeking homes that reflect their lifestyle and aspirations. At PIKORUA Realty, luxury isn't just where you live — it's how you feel when you arrive home.",
];
