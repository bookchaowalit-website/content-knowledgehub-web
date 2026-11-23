import { remark } from 'remark';
import html from 'remark-html';
import gfm from 'remark-gfm';

/** Convert the public Markdown entry body to sanitized HTML for reading routes. */
export async function renderEntry(content: string): Promise<string> {
  return (await remark().use(gfm).use(html).process(content)).toString();
}

/** Same markup as the shell's TableScroll: a wide table scrolls inside a labelled, focusable region. */
export function wrapTables(html: string): string {
  return html
    .replace(/<table>/g, '<div class="rs-table" role="region" aria-label="Table" tabindex="0"><table>')
    .replace(/<\/table>/g, '</table></div>');
}

const textOf = (node: object): string =>
  ('value' in node && typeof node.value === 'string' ? node.value : '') +
  ('children' in node && Array.isArray(node.children) ? node.children.map(textOf).join('') : '');

const sameText = (a: string, b: string) => a.replace(/\s+/g, ' ').trim().toLowerCase() === b.replace(/\s+/g, ' ').trim().toLowerCase();

/**
 * The body for a public reading page. The page h1 already shows `title`, so a leading `# Heading` line is dropped
 * only when it repeats that title; a different first heading stays (as an h2, like any later h1, so the page keeps
 * one h1). Code blocks scroll sideways, so they take focus for keyboard scrolling.
 */
export async function renderArticle(content: string, title: string): Promise<string> {
  // Ask the Markdown parser what the first block is, so an indented code line or a "#tag" line is never taken for it.
  const first = remark().use(gfm).parse(content).children[0];
  const repeatsTitle = first?.type === 'heading' && first.depth === 1 && sameText(textOf(first), title);
  const body = repeatsTitle && first.position ? content.slice(first.position.end.offset) : content;
  return wrapTables((await renderEntry(body))
    .replace(/<h1>/g, '<h2>').replace(/<\/h1>/g, '</h2>')
    .replace(/<pre>/g, '<pre tabindex="0">'));
}
