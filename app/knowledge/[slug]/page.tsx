import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { EntryView, SITE } from '@/components/hub-views';
import { getEntries, getEntryBySlug } from '@/lib/mdx';
import { renderArticle } from '@/lib/render-entry';
import { socialCard } from '../../../lib/social-card';

type Search = { q?: string | string[]; shelf?: string | string[]; tag?: string | string[] };
type Props = { params: Promise<{ slug: string }>; searchParams?: Promise<Search> };
const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value) ?? '';

export function generateStaticParams() {
  return getEntries('knowledge').map((entry) => ({ slug: entry.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const entry = getEntryBySlug('knowledge', (await params).slug);
  if (!entry) return {};
  const { title, description } = entry.frontmatter;
  // Each entry shares as itself (layout.tsx sets the home page's Open Graph data).
  return {
    title,
    description,
    alternates: { canonical: `/knowledge/${entry.slug}` },
    openGraph: { type: 'article', url: `${SITE}/knowledge/${entry.slug}`, title, description, siteName: 'Knowledge Hub', ...socialCard(SITE).openGraph },
    twitter: { ...socialCard(SITE).twitter, title, description },
  };
}

export default async function EntryPage({ params, searchParams }: Props) {
  const entry = getEntryBySlug('knowledge', (await params).slug);
  const search = (await searchParams) ?? {};
  if (!entry) notFound();
  return <EntryView shelf="knowledge" entry={entry} html={await renderArticle(entry.content, entry.frontmatter.title)} siblings={getEntries('knowledge')} q={first(search.q).slice(0, 200)} from={first(search.shelf)} tag={first(search.tag).slice(0, 200)} />;
}
