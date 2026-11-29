import type { Metadata } from 'next';
import { socialCard } from '../../lib/social-card';
import { SHELVES, ShelfView, SITE } from '@/components/hub-views';
import { getEntries } from '@/lib/mdx';

export const metadata: Metadata = {
  title: SHELVES.knowledge.title,
  description: SHELVES.knowledge.lede,
  alternates: { canonical: '/knowledge' },
  openGraph: { type: 'website', url: `${SITE}/knowledge`, title: SHELVES.knowledge.title, description: SHELVES.knowledge.lede, siteName: 'Knowledge Hub', ...socialCard(SITE).openGraph },
  twitter: { ...socialCard(SITE).twitter, title: SHELVES.knowledge.title, description: SHELVES.knowledge.lede },
};

export default function ShelfPage() {
  return <ShelfView shelf="knowledge" entries={getEntries('knowledge')} />;
}
