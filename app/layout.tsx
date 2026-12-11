import type { Metadata } from "next";
import { Geist, Geist_Mono, Noto_Sans_Thai } from "next/font/google";
import { SITE } from "@/components/hub-views";
import "./globals.css";
import { socialCard } from "../lib/social-card";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
// Thai face for the shell: the font stacks put --font-thai first, so Thai glyphs never fall back to a system font.
const thai = Noto_Sans_Thai({ variable: "--font-thai", subsets: ["thai", "latin"], display: "swap" });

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
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${thai.variable}`}>
      <body>{children}</body>
    </html>
  );
}
