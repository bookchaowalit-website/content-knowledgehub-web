import type { Metadata } from "next";
import { IBM_Plex_Mono, Newsreader, Noto_Serif_Thai } from "next/font/google";
import { SITE } from "@/components/hub-views";
import "./globals.css";
import { socialCard } from "../lib/social-card";

// Reading-room type (see DESIGN.md): Newsreader for text, Noto Serif Thai for Thai glyphs (Newsreader has none, so
// they fall through to it), IBM Plex Mono for dates, counts and labels. globals.css points the --rs-* stacks at these.
const serif = Newsreader({ variable: "--font-serif", subsets: ["latin"], style: ["normal", "italic"], display: "swap" });
const thai = Noto_Serif_Thai({ variable: "--font-thai-serif", subsets: ["thai"], display: "swap" });
const mono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "600"], display: "swap" });

const title = "Knowledge Hub — Chaowalit Greepoke";
const description = "Technical notes, public lab observations, reference docs and unbuilt ideas by Chaowalit Greepoke (Book), kept as plain files and searchable in one place.";

const SOCIAL_CARD = socialCard(SITE);

export const metadata: Metadata = {
  title: { default: title, template: "%s — Knowledge Hub" },
  description,
  authors: [{ name: "Chaowalit Greepoke (Book)", url: "https://bookchaowalit.com" }],
  creator: "Chaowalit Greepoke (Book)",
  metadataBase: new URL(SITE),
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "en_US", url: SITE, siteName: "Knowledge Hub", title, description, ...SOCIAL_CARD.openGraph },
  twitter: { creator: "@bookchaowalit", ...SOCIAL_CARD.twitter },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // The font variables sit on <html>: the Reader shell tokens live on :root and read them from there.
    <html lang="en" className={`${serif.variable} ${thai.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
