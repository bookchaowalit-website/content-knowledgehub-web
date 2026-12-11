import type { Metadata } from 'next';
import { socialCard } from '../../lib/social-card';
import { AboutView, isInternal, SHELVES, SITE } from '@/components/hub-views';
import { getEntries } from '@/lib/mdx';

export const metadata: Metadata = {
  title: SHELVES.docs.title,
  description: SHELVES.docs.lede,
  alternates: { canonical: '/docs' },
  openGraph: { type: 'website', url: `${SITE}/docs`, title: SHELVES.docs.title, description: SHELVES.docs.lede, siteName: 'Knowledge Hub', ...socialCard(SITE).openGraph },
  twitter: { ...socialCard(SITE).twitter, title: SHELVES.docs.title, description: SHELVES.docs.lede },
};

// /docs is the About and source area: the internal pages that are kept off the reading list.
export default function AboutPage() {
  return <AboutView entries={getEntries().filter(isInternal)} />;
}
