import type { Metadata } from 'next';
import { socialCard } from '../../lib/social-card';
import { SHELVES, ShelfView, SITE } from '@/components/hub-views';
import { getEntries } from '@/lib/mdx';

export const metadata: Metadata = {
  title: SHELVES.diary.title,
  description: SHELVES.diary.lede,
  alternates: { canonical: '/diary' },
  openGraph: { type: 'website', url: `${SITE}/diary`, title: SHELVES.diary.title, description: SHELVES.diary.lede, siteName: 'Knowledge Hub', ...socialCard(SITE).openGraph },
  twitter: { ...socialCard(SITE).twitter, title: SHELVES.diary.title, description: SHELVES.diary.lede },
};

export default function ShelfPage() {
  return <ShelfView shelf="diary" entries={getEntries('diary')} />;
}
