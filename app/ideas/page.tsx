import type { Metadata } from 'next';
import { socialCard } from '../../lib/social-card';
import { SHELVES, ShelfView, SITE } from '@/components/hub-views';
import { getEntries } from '@/lib/mdx';

export const metadata: Metadata = {
  title: SHELVES.ideas.title,
  description: SHELVES.ideas.lede,
  alternates: { canonical: '/ideas' },
  openGraph: { type: 'website', url: `${SITE}/ideas`, title: SHELVES.ideas.title, description: SHELVES.ideas.lede, siteName: 'Knowledge Hub', ...socialCard(SITE).openGraph },
  twitter: { ...socialCard(SITE).twitter, title: SHELVES.ideas.title, description: SHELVES.ideas.lede },
};

export default function ShelfPage() {
  return <ShelfView shelf="ideas" entries={getEntries('ideas')} />;
}
