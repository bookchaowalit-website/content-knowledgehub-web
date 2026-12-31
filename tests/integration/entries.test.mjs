// The entry files, the MCP route, the pages, the home filters and the sitemap of one running build agree, and the
// owner's private shelf reads from its (stand-in) store.
import assert from "node:assert/strict";
import { test } from "node:test";
import { address, asHtml, entries, listed, page, reading, send, signedIn, tool } from "../server/client.mjs";

const SITE = "https://knowledgehub.bookchaowalit.com";
const sorted = (list) => [...list].sort();
const addresses = (list) => sorted(list.map(address));
const found = (list) => sorted(list.map((entry) => `/${entry.frontmatter.category}/${entry.slug}`));

test("MCP, the shelf pages and the sitemap list exactly the entry files", async () => {
  assert.deepEqual(found(await tool("get_entries")), addresses(entries));
  for (const shelf of ["diary", "knowledge", "ideas", "docs"]) {
    const mine = entries.filter((entry) => entry.shelf === shelf);
    assert.deepEqual(found(await tool("get_entries", { category: shelf })), addresses(mine), shelf);
    // The About page lists the internal pages; the other shelves leave them out.
    const shown = shelf === "docs" ? entries.filter((entry) => entry.internal) : mine.filter((entry) => !entry.internal);
    assert.deepEqual(sorted(listed((await page(`/${shelf}`)).html)), addresses(shown), shelf);
  }
  const sitemap = await (await send("/sitemap.xml")).text();
  for (const entry of entries) assert.ok(sitemap.includes(`<loc>${SITE}${address(entry)}</loc>`), address(entry));
});

test("every entry that MCP returns has a page with its title", async () => {
  for (const entry of entries) {
    const answer = await tool("get_entry_by_slug", { category: entry.shelf, slug: entry.slug });
    assert.equal(answer.frontmatter.title, entry.title);
    const shown = await page(address(entry));
    assert.equal(shown.status, 200, address(entry));
    assert.ok(shown.html.includes(`>${asHtml(entry.title)}</h1>`), `${address(entry)}: the title is the page heading`);
  }
});

test("a word finds the same reading entries over MCP and on the home page", async () => {
  for (const word of ["storage", "timezone", "Proposal", "no-such-word-anywhere"]) {
    const answer = found(await tool("search_entries", { query: word }));
    const expected = answer.filter((path) => reading.map(address).includes(path));
    const shown = await page(`/?${new URLSearchParams({ q: word })}`);
    assert.deepEqual(sorted(listed(shown.html)), expected, word);
    assert.equal(expected.length > 0, word !== "no-such-word-anywhere", word);
  }
});

test("the shelf and tag filters of the home page show the files that carry them", async () => {
  for (const tag of new Set(reading.flatMap((entry) => entry.tags))) {
    const { html } = await page(`/?${new URLSearchParams({ tag })}`);
    assert.deepEqual(sorted(listed(html)), addresses(reading.filter((entry) => entry.tags.includes(tag))), tag);
  }
  for (const shelf of ["diary", "knowledge", "ideas"]) {
    const { html } = await page(`/?shelf=${shelf}`);
    assert.deepEqual(sorted(listed(html)), addresses(reading.filter((entry) => entry.shelf === shelf)), shelf);
  }
});

test("the signed-in owner goes from the private shelf to a folder, a document and its linked document", async () => {
  const home = await page("/private", signedIn());
  assert.equal(home.status, 200);
  assert.match(home.html, /5(?:<!-- -->)? documents/);
  const hits = await page("/private?q=second", signedIn());
  assert.ok(hits.html.includes('href="/private/notes/guides/second.md"'));
  const folder = await page("/private/notes/guides", signedIn());
  assert.ok(folder.html.includes('href="/private/notes/guides/first.md"'));
  const first = await page("/private/notes/guides/first.md", signedIn());
  assert.match(first.html, />A made-up first guide<\/h1>/);
  assert.ok(first.html.includes('href="/private/notes/guides/second.md"'), "the relative link stays in the shelf");
  assert.match((await page("/private/notes/guides/second.md", signedIn())).html, /Second made-up page/);
  const raw = await send("/private/raw/notes/guides/second.md", signedIn());
  assert.equal(await raw.text(), "Second made-up page.\n");
});
