import type { Metadata } from 'next';
import { socialCard } from '../../lib/social-card';
import { SHELVES, ShelfView, SITE } from '@/components/hub-views';
import { getEntries } from '@/lib/mdx';

export const metadata: Metadata = {
  title: SHELVES.docs.title,
  description: SHELVES.docs.lede,
  alternates: { canonical: '/docs' },
  openGraph: { type: 'website', url: `${SITE}/docs`, title: SHELVES.docs.title, description: SHELVES.docs.lede, siteName: 'Knowledge Hub', ...socialCard(SITE).openGraph },
  twitter: { ...socialCard(SITE).twitter, title: SHELVES.docs.title, description: SHELVES.docs.lede },
};

export default function ShelfPage() {
  return <ShelfView shelf="docs" entries={getEntries('docs')} />;
}
