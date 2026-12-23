import localFont from "next/font/local";

/**
 * Inter and Playfair Display, stored here so a build never depends on Google Fonts
 * (a failed download stopped a deploy on 23 Dec 2026). These are Google's own files,
 * unchanged: variable fonts under the SIL Open Font License (see the OFL files).
 *
 * Each font has two files: "latin", preloaded, and "latin-ext", which the browser
 * fetches only on pages that use its characters (₹, ā). The latin-ext family must come
 * first in the font stack (globals.css), ahead of the latin family's Arial / Times
 * fallback, or ₹ would be drawn in the fallback font.
 */
export const inter = localFont({
  src: "./Inter-latin.woff2",
  variable: "--font-inter",
  display: "swap",
  weight: "300 600",
  adjustFontFallback: "Arial",
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
    },
  ],
});

export const interExt = localFont({
  src: "./Inter-latin-ext.woff2",
  variable: "--font-inter-ext",
  display: "swap",
  weight: "300 600",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF",
    },
  ],
});

export const playfair = localFont({
  src: "./PlayfairDisplay-latin.woff2",
  variable: "--font-playfair",
  display: "swap",
  weight: "400 700",
  adjustFontFallback: "Times New Roman",
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
    },
  ],
});

export const playfairExt = localFont({
  src: "./PlayfairDisplay-latin-ext.woff2",
  variable: "--font-playfair-ext",
  display: "swap",
  weight: "400 700",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF",
    },
  ],
});
