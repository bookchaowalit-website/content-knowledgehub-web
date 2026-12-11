import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArticleHeader, EmptyState, EntryList, Pager, Prose, Reader, ReaderFoot, ReaderHead, ReaderTop, ResultCount, SearchForm, TagFilter,
  matchesQuery, neighbours, plural, type Entry, type PagerLink,
} from "@/components/reader-shell";

// The Knowledge Hub's pages on the Reader shell. Route files stay thin; these views take plain data,
// so the tests can render them with no entries, a query or a shelf.

export const SITE = "https://knowledgehub.bookchaowalit.com";
const SOURCE = "https://github.com/bookchaowalit-website/content-knowledgehub-web";

export type HubEntry = {
  slug: string;
  content: string;
  frontmatter: {
    title: string;
    description?: string;
    date?: string;
    tags?: string[];
    category?: string;
    /** Start here: at most three entries, newest first. */
    featured?: boolean;
    /** Internal page (publication policy, file paths): kept off the reading list, listed on About and source. */
    internal?: boolean;
  };
};

export const SHELVES = {
  knowledge: { label: "Knowledge", title: "Knowledge", lede: "Technical patterns worth keeping, each with a small worked example." },
  diary: { label: "Diary", title: "Diary", lede: "Public lab notes: one observation each, with a narrow statement of what it shows." },
  docs: { label: "About", title: "About and source", lede: "How this hub is written, reviewed and published, and where each entry comes from." },
  ideas: { label: "Ideas", title: "Ideas", lede: "Proposals that are not built yet, each with its limits written down." },
} as const;
export type Shelf = keyof typeof SHELVES;
export const isShelf = (value: string): value is Shelf => value in SHELVES;

/** Thai entries carry lang="th" so the shell gives them the taller Thai line height. */
export const langOf = (text: string) => (/[฀-๿]/.test(text) ? "th" : undefined);

const shelfOf = (entry: HubEntry): Shelf => {
  const category = entry.frontmatter.category ?? "diary";
  return isShelf(category) ? category : "diary";
};

/** Internal pages (the About shelf, and any entry flagged `internal: true`) are not part of the reading list. */
export const isInternal = (entry: HubEntry) => shelfOf(entry) === "docs" || entry.frontmatter.internal === true;

/** Whole minutes at 220 words a minute, never less than one. Words are whitespace-separated runs. */
export const readingMinutes = (content: string) => Math.max(1, Math.round(content.split(/\s+/).filter(Boolean).length / 220));

export function HubFrame({ current, children }: { current?: Shelf; children: ReactNode }) {
  return (
    <Reader>
      <ReaderTop
        name="Knowledge Hub"
        tagline="Chaowalit Greepoke"
        links={(Object.keys(SHELVES) as Shelf[]).map((shelf) => ({ href: `/${shelf}`, label: SHELVES[shelf].label, current: current === shelf }))}
      />
      <main id="main" className="rs-main">{children}</main>
      <ReaderFoot
        source={SOURCE}
        links={[{ href: "/mcp", label: "MCP API" }]}
        note="Every entry is an MDX file in the public repository, reviewed by the owner before it is published."
      />
    </Reader>
  );
}

type Filters = { shelf?: string; q?: string; tag?: string };

/** The home view's filters as a query string; entry links carry it so Back returns to the same results. */
const queryOf = ({ shelf = "", q = "", tag = "" }: Filters) => {
  const params = new URLSearchParams({ ...(shelf ? { shelf } : {}), ...(q ? { q } : {}), ...(tag ? { tag } : {}) }).toString();
  return params ? `?${params}` : "";
};
const homeHref = (filters: Filters = {}) => `/${queryOf(filters)}`;

export const toEntry = (entry: HubEntry, from = ""): Entry => {
  const shelf = shelfOf(entry);
  return {
    href: `/${shelf}/${entry.slug}${from}`,
    title: entry.frontmatter.title,
    summary: entry.frontmatter.description,
    date: entry.frontmatter.date,
    meta: [SHELVES[shelf].label, plural(readingMinutes(entry.content), "min read", "min read")],
    tags: entry.frontmatter.tags,
  };
};

const fieldsOf = (entry: HubEntry) => [entry.frontmatter.title, entry.frontmatter.description ?? "", entry.content, ...(entry.frontmatter.tags ?? [])];

/** Tags the reader can browse, with how many entries carry each, most used first. */
export function tagCounts(entries: HubEntry[]): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const entry of entries) for (const tag of new Set(entry.frontmatter.tags ?? [])) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** The About and source page: internal pages only, newest first. They are reachable here, not in the reading list. */
export function AboutView({ entries }: { entries: HubEntry[] }) {
  const { title, lede } = SHELVES.docs;
  return (
    <HubFrame current="docs">
      <ReaderHead title={title} lede={lede}>
        <Link className="rs-plain" href="/">Browse the reading list</Link>
      </ReaderHead>
      {entries.length === 0 ? (
        <EmptyState title="Nothing here yet">Pages about how the hub is written and published appear here.</EmptyState>
      ) : (
        <>
          <ResultCount shown={entries.length} total={entries.length} noun="page" plural="pages" />
          <EntryList entries={entries.map((entry) => toEntry(entry))} />
        </>
      )}
    </HubFrame>
  );
}

/** Home: Start here (three featured entries, only when nothing is filtered), then search and filters, the list, and a side column of shelves and tags. */
export function HomeView({ entries, q = "", shelf = "", tag = "" }: { entries: HubEntry[]; q?: string; shelf?: string; tag?: string }) {
  const reader = entries.filter((entry) => !isInternal(entry));
  const query = q.trim();
  const current: Shelf | "" = isShelf(shelf) && shelf !== "docs" ? shelf : "";
  const tags = tagCounts(reader);
  const activeTag = tags.find((item) => item.name === tag.trim())?.name ?? "";
  const matching = reader.filter((entry) => matchesQuery(fieldsOf(entry), query) && (!activeTag || (entry.frontmatter.tags ?? []).includes(activeTag)));
  const shown = current ? matching.filter((entry) => shelfOf(entry) === current) : matching;
  const shelves = (Object.keys(SHELVES) as Shelf[]).filter((s) => s !== "docs" && reader.some((entry) => shelfOf(entry) === s));
  const featured = reader.filter((entry) => entry.frontmatter.featured === true).slice(0, 3);
  const browsing = Boolean(query || current || activeTag);
  const filters = { shelf: current, q: query, tag: activeTag };
  const filterLabel = [current ? SHELVES[current].label : "", activeTag ? `#${activeTag}` : ""].filter(Boolean).join(", ") || undefined;
  return (
    <HubFrame>
      <ReaderHead
        eyebrow="A public reading room"
        title="Things worth finding again."
        lede="Technical notes, lab observations, reference docs and unbuilt ideas, kept as plain files and searchable in one place."
      />
      {reader.length === 0 ? (
        <EmptyState title="Nothing filed yet">New entries appear here once they are reviewed and published.</EmptyState>
      ) : (
        <div className="kh-home">
          <div className="kh-home-main">
            {!browsing && featured.length > 0 ? (
              <section className="kh-start" aria-labelledby="kh-start-title">
                <h2 id="kh-start-title">Start here</h2>
                <EntryList headingLevel={3} entries={featured.map((entry) => toEntry(entry))} />
              </section>
            ) : null}
            <div className="rs-toolbar">
              <SearchForm
                action="/"
                label="Search the hub"
                placeholder="Title, tag or a word in the text"
                defaultValue={query}
                hidden={{ ...(current ? { shelf: current } : {}), ...(activeTag ? { tag: activeTag } : {}) }}
                clearHref={homeHref({ shelf: current, tag: activeTag })}
              />
              <TagFilter
                label="Filter by shelf"
                options={[
                  { label: "All", href: homeHref({ q: query, tag: activeTag }), current: !current, count: matching.length },
                  ...shelves.map((s) => ({
                    label: SHELVES[s].label,
                    href: homeHref({ shelf: s, q: query, tag: activeTag }),
                    current: s === current,
                    count: matching.filter((entry) => shelfOf(entry) === s).length,
                  })),
                ]}
              />
              <ResultCount shown={shown.length} total={reader.length} noun="entry" plural="entries" query={query || undefined} filter={filterLabel} />
            </div>
            {shown.length > 0 ? (
              <EntryList entries={shown.map((entry) => toEntry(entry, queryOf(filters)))} />
            ) : (
              <EmptyState title="No entries match" action={<Link className="rs-plain" href="/">Show every entry</Link>}>
                Try fewer or different words, or another shelf.
              </EmptyState>
            )}
          </div>
          <aside className="kh-side" aria-label="Browse the hub">
            <section>
              <h2>Shelves</h2>
              <ul>
                {shelves.map((s) => (
                  <li key={s}>
                    <a href={`/${s}`}>{SHELVES[s].label}<small>{reader.filter((entry) => shelfOf(entry) === s).length}</small></a>
                  </li>
                ))}
              </ul>
            </section>
            {tags.length > 0 ? (
              <section>
                <h2>Popular tags</h2>
                <ul>
                  {tags.slice(0, 12).map((item) => (
                    <li key={item.name}>
                      <a href={homeHref({ tag: item.name })} aria-current={item.name === activeTag ? "page" : undefined}>
                        {item.name}<small>{item.count}</small>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </aside>
        </div>
      )}
    </HubFrame>
  );
}

/** One shelf's index, newest first. Internal pages are not part of a shelf's list. */
export function ShelfView({ shelf, entries }: { shelf: Shelf; entries: HubEntry[] }) {
  const { title, lede, label } = SHELVES[shelf];
  const shown = entries.filter((entry) => !isInternal(entry));
  return (
    <HubFrame current={shelf}>
      <ReaderHead title={title} lede={lede}>
        <Link className="rs-plain" href={homeHref({ shelf })}>Search this shelf</Link>
      </ReaderHead>
      {shown.length === 0 ? (
        <EmptyState title={`No ${label.toLowerCase()} entries yet`} action={<Link className="rs-plain" href="/">Browse every shelf</Link>}>
          Entries appear here once they are reviewed and published.
        </EmptyState>
      ) : (
        <>
          <ResultCount shown={shown.length} total={shown.length} noun="entry" plural="entries" />
          <EntryList entries={shown.map((entry) => toEntry(entry))} />
        </>
      )}
    </HubFrame>
  );
}

/**
 * One entry: header, the rendered body (HTML from lib/render-entry), then previous / next among entries of the same kind
 * (reader-facing or internal). Opened from home search results (?q= / ?shelf= / ?tag=), Back returns to those results.
 */
export function EntryView({ shelf, entry, html, siblings, q = "", from = "", tag = "" }: { shelf: Shelf; entry: HubEntry; html: string; siblings: HubEntry[]; q?: string; from?: string; tag?: string }) {
  const query = q.trim();
  const fromShelf = isShelf(from) && from !== "docs" ? from : "";
  const back = isInternal(entry)
    ? { href: "/docs", label: SHELVES.docs.title }
    : query || fromShelf || tag ? { href: homeHref({ shelf: fromShelf, q: query, tag }), label: "Search results" } : { href: `/${shelf}`, label: `All ${SHELVES[shelf].label.toLowerCase()}` };
  const { frontmatter } = entry;
  const pool = siblings.filter((sibling) => isInternal(sibling) === isInternal(entry));
  const index = pool.findIndex((sibling) => sibling.slug === entry.slug);
  const { previous, next }: { previous?: HubEntry; next?: HubEntry } = index < 0 ? {} : neighbours(pool, index);
  const link = (e?: HubEntry): PagerLink | undefined => (e ? { href: `/${shelfOf(e)}/${e.slug}`, title: e.frontmatter.title } : undefined);
  const lang = langOf(frontmatter.title + entry.content);
  return (
    <HubFrame current={shelf}>
      <article className="rs-article" lang={lang}>
        <ArticleHeader
          back={back}
          tags={frontmatter.tags}
          title={frontmatter.title}
          lede={frontmatter.description}
          date={frontmatter.date}
          meta={[SHELVES[shelf].label, plural(readingMinutes(entry.content), "min read", "min read")]}
        />
        <Prose><div dangerouslySetInnerHTML={{ __html: html }} /></Prose>
        <Pager previous={link(previous)} next={link(next)} label={`More in ${SHELVES[shelf].label}`} />
      </article>
    </HubFrame>
  );
}
