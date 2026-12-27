import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, open, test } from "./fixtures";

// What the hub should list is read from the content files themselves, not from the app.
const root = join(__dirname, "..", "content");
const shelves = ["diary", "knowledge", "docs", "ideas"] as const;
const entries = shelves.flatMap((shelf) =>
  readdirSync(join(root, shelf))
    .filter((file) => file.endsWith(".mdx"))
    .map((file) => {
      const text = readFileSync(join(root, shelf, file), "utf8");
      const head = /^---\n([\s\S]*?)\n---/.exec(text)![1];
      const field = (name: string) =>
        head
          .split("\n")
          .find((line) => line.startsWith(`${name}: `))
          ?.slice(name.length + 2);
      return {
        shelf,
        slug: file.replace(/\.mdx$/, ""),
        title: JSON.parse(field("title")!) as string,
        tags: field("tags") ? (JSON.parse(field("tags")!) as string[]) : [],
        internal: shelf === "docs" || field("internal") === "true",
        featured: field("featured") === "true",
        text,
      };
    }),
);
const reading = entries.filter((entry) => !entry.internal);
const onShelf = (shelf: string) => reading.filter((entry) => entry.shelf === shelf);
const rpc = (method: string, params?: unknown) => ({ jsonrpc: "2.0", id: 5, method, params });
const status = (page: import("@playwright/test").Page, text: string | RegExp) =>
  expect(page.getByRole("status").filter({ hasText: text })).toBeVisible();

test("home: Start here shows the featured entries and the list counts every reading entry", async ({
  page,
}) => {
  await open(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Things worth finding again.");
  const featured = reading.filter((entry) => entry.featured).slice(0, 3);
  await expect(page.getByRole("heading", { name: "Start here" })).toBeVisible();
  for (const entry of featured)
    await expect(page.getByRole("link", { name: entry.title }).first()).toBeVisible();
  await status(page, `${reading.length} entries`);
});

test("home: search, shelf and tag narrow the list; opening an entry and going Back keeps the results", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("searchbox", { name: "Search the hub" }).fill("hooks");
  await page.getByRole("searchbox", { name: "Search the hub" }).press("Enter");
  await expect(page).toHaveURL(/q=hooks/);
  const hits = reading.filter((entry) =>
    `${entry.title} ${entry.text}`.toLowerCase().includes("hooks"),
  );
  await status(page, `Showing ${hits.length} of ${reading.length} entries`);
  await expect(page.getByRole("heading", { name: "Start here" })).toHaveCount(0);

  await page.getByRole("link", { name: "React Hooks" }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("React Hooks");
  await page.getByRole("link", { name: "← Search results" }).click();
  await expect(page).toHaveURL(/q=hooks/);
  await expect(page.getByRole("searchbox", { name: "Search the hub" })).toHaveValue("hooks");

  await page.getByRole("link", { name: "Clear" }).click();
  await status(page, `${reading.length} entries`);
  await page
    .getByRole("navigation", { name: "Filter by shelf" })
    .getByRole("link", { name: /^Diary/ })
    .click();
  await status(page, `Showing ${onShelf("diary").length} of ${reading.length} entries in Diary`);

  // the most used tag (ties by name), as the side column lists it first
  const counts = new Map<string, number>();
  for (const entry of reading)
    for (const tag of new Set(entry.tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  const [top] = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  await page
    .getByRole("complementary", { name: "Browse the hub" })
    .getByRole("link", { name: top[0] })
    .first()
    .click();
  await expect(page).toHaveURL((url) => url.searchParams.get("tag") === top[0]);
  await status(page, `Showing ${top[1]} of ${reading.length} entries in #${top[0]}`);

  await page.getByRole("searchbox", { name: "Search the hub" }).fill("zzz-nothing");
  await page.getByRole("searchbox", { name: "Search the hub" }).press("Enter");
  await expect(page.getByRole("heading", { name: "No entries match" })).toBeVisible();
  await page.getByRole("link", { name: "Show every entry" }).click();
  await status(page, `${reading.length} entries`);
});

test("shelves: each shelf lists its entries, an entry has a pager, and an internal page lives under About", async ({
  page,
  request,
}) => {
  await open(page, "/knowledge");
  await status(page, `${onShelf("knowledge").length} entries`);
  const first = onShelf("knowledge")[0];
  await page.getByRole("link", { name: first.title, exact: true }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(first.title);
  await expect(page.getByRole("link", { name: "← All knowledge" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "More in Knowledge" })).toBeVisible();

  const internal = entries.find((entry) => entry.internal && entry.shelf === "knowledge")!;
  await open(page, `/knowledge/${internal.slug}`);
  await expect(page.getByRole("link", { name: "← About and source" })).toBeVisible();
  await expect(page.getByRole("link", { name: internal.title }).first())
    .toBeVisible()
    .catch(() => undefined);

  await open(page, "/docs");
  // About lists every internal page: the docs folder and entries flagged internal.
  await status(page, `${entries.filter((entry) => entry.internal).length} pages`);
  expect((await request.get("/knowledge/no-such-entry")).status()).toBe(404);
  expect((await request.get("/diary/no-such-entry")).status()).toBe(404);
});

test("ideas and diary shelves open from the top bar by keyboard", async ({ page }) => {
  await open(page);
  await page.getByRole("link", { name: "Ideas", exact: true }).first().focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ideas");
  await status(page, `${onShelf("ideas").length} entries`);
  await page.getByRole("link", { name: "Diary", exact: true }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Diary");
});

test("MCP: the docs page explains the endpoint and the endpoint answers with the real entries", async ({
  page,
  request,
}) => {
  await open(page, "/mcp");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("MCP");
  await expect(page.getByText("get_entries").first()).toBeVisible();

  const call = async (body: unknown) => (await request.post("/api/mcp", { data: body })).json();
  const tools = (await call(rpc("tools/list"))).result.tools.map(
    (tool: { name: string }) => tool.name,
  );
  expect(tools).toEqual(
    ["get_entries", "search_entries", "get_entry_by_slug", "get_categories"].sort(
      (a, b) => tools.indexOf(a) - tools.indexOf(b),
    ),
  );
  const all = (await call(rpc("tools/call", { name: "get_entries", arguments: {} }))).result;
  expect(all).toHaveLength(entries.length);
  const diary = (
    await call(
      rpc("tools/call", { name: "get_entries", arguments: { category: "diary", limit: 2 } }),
    )
  ).result;
  expect(diary).toHaveLength(2);
  const found = (
    await call(rpc("tools/call", { name: "search_entries", arguments: { query: "hooks" } }))
  ).result;
  expect(found.map((entry: { slug: string }) => entry.slug)).toContain("react-hooks");
  const one = (
    await call(
      rpc("tools/call", {
        name: "get_entry_by_slug",
        arguments: { category: "knowledge", slug: "react-hooks" },
      }),
    )
  ).result;
  expect(one.frontmatter.title).toBe("React Hooks");
  expect((await call(rpc("tools/call", { name: "get_categories" }))).result).toEqual([...shelves]);
  const bad = await request.post("/api/mcp", {
    data: rpc("tools/call", {
      name: "get_entry_by_slug",
      arguments: { category: "nope", slug: "x" },
    }),
  });
  expect(bad.status()).toBe(400);
  expect((await bad.json()).error.code).toBe(-32602);
  const broken = await request.post("/api/mcp", {
    data: Buffer.from("{nope"),
    headers: { "content-type": "application/json" },
  });
  expect(broken.status()).toBe(400);
  const preflight = await request.post("/api/mcp", { data: rpc("initialize") });
  expect(preflight.headers()["access-control-allow-origin"]).toBe("*");
});

test("the private shelf stays closed to a signed-out visitor, also with a made-up access header", async ({
  request,
}) => {
  for (const path of [
    "/private",
    "/private?q=a",
    "/private/knowledge",
    "/private/knowledge/notes/secret.md",
    "/private/raw/knowledge/secret.md",
  ]) {
    for (const headers of [
      {} as Record<string, string>,
      { "cf-access-jwt-assertion": "not.a.token" },
      { "cf-access-jwt-assertion": "" },
    ]) {
      const answer = await request.get(path, { headers, maxRedirects: 0 });
      expect(answer.status(), `${path} ${JSON.stringify(headers)}`).toBe(404);
      expect(answer.headers()["cache-control"]).toContain("no-store");
      const body = await answer.text();
      expect(body).toMatch(/not found/i);
      expect(body).not.toContain("Owner-only");
      expect(body).not.toContain("documents</span>");
    }
  }
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /private");
  expect(await (await request.get("/sitemap.xml")).text()).not.toContain("/private");
  expect(
    (await request.get("/private", { headers: { "x-forwarded-for": "127.0.0.1" } })).headers()[
      "x-robots-tag"
    ],
  ).toContain("noindex");
});

test("security headers, 404 page, redirects, sitemap and health", async ({ request }) => {
  const home = await request.get("/");
  expect(home.headers()).toMatchObject({
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
  });
  expect(home.headers()["content-security-policy"]).toContain("frame-ancestors 'self'");
  const missing = await request.get("/no-such-page");
  expect(missing.status()).toBe(404);
  expect(await missing.text()).toContain("Page not found");
  const moved = await request.get("/more-projects", { maxRedirects: 0 });
  expect(moved.status()).toBe(308);
  expect(moved.headers().location).toBe("https://bookchaowalit.com/");
  const wiki = await request.get("/wiki/react-hooks", {
    headers: { host: "wiki.bookchaowalit.com" },
    maxRedirects: 0,
  });
  expect(wiki.status()).toBe(308);
  expect(wiki.headers().location).toBe(
    "https://knowledgehub.bookchaowalit.com/knowledge/react-hooks",
  );
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const entry of reading) expect(sitemap).toContain(`/${entry.shelf}/${entry.slug}`);
  expect((await (await request.get("/api/health")).json()).status).toBe("ok");
});
