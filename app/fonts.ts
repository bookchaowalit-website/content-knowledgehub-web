import { preload } from "react-dom";
import "./fonts.css";

// The font files are in public/fonts, their CSS in fonts.css. The classes set the --font-* variables.
// Reading-room type (see DESIGN.md): Newsreader for text, Noto Serif Thai for Thai glyphs (Newsreader has none, so
// they fall through to it), IBM Plex Mono for dates, counts and labels. globals.css points the --rs-* stacks at these.
export const serif = {
  variable: "ff-serif",
  preload: [
    "/fonts/newsreader-latin.2a69ec1c.woff2",
    "/fonts/newsreader-italic-latin.19a83cc7.woff2",
  ],
};

export const thai = {
  variable: "ff-thai-serif",
  preload: ["/fonts/noto-serif-thai-thai.a6e0d661.woff2"],
};

export const mono = {
  variable: "ff-plex-mono",
  preload: [
    "/fonts/ibm-plex-mono-400-latin.52de7009.woff2",
    "/fonts/ibm-plex-mono-600-latin.5b771639.woff2",
  ],
};

/** Asks for the main files before the CSS is read. Call it in the layout with the fonts the page uses. */
export function preloadFonts(...fonts: { readonly preload: readonly string[] }[]) {
  for (const href of fonts.flatMap((font) => font.preload)) {
    preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }
}
