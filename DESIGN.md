---
title: "Knowledge Hub — Reader shell"
status: "active"
updated: "2026-12-11"
---

# Knowledge Hub — Reader shell

Since 2026-11-19 the public pages use the shared Reader shell (see `READER.md`): Geist via `next/font`,
the `--rs-*` tokens in `app/reader-shell.css` (light and dark, WCAG 2.2 AA), one h1 per page, 44px
targets and a forced-colors fallback. The earlier "archive index" look (Avenir Next, paper and red
filing marks) is retired; its contrast and 10px labels did not meet the floor.

## Pages

- `/` — a Start here block (up to three `featured` entries, excerpt and reading time, hidden while filtering), then search
  (GET `?q=`), shelf chips (`?shelf=`) and tag filtering (`?tag=`), the newest reader-facing entries first, with a result count
  and two empty states (nothing yet / nothing matches). A side column lists the shelves and popular tags with counts; it sits beside
  the list from 1024px and below it on narrower screens. Internal entries are not in the list.
- `/knowledge`, `/diary`, `/ideas` — one shelf each, linked from the top bar
  (`aria-current="page"` on the current one).
- `/docs` — About and source: the internal pages (publication policy, content format, file paths), linked as About from the top bar.
- `/<shelf>/<slug>` — article header, the Markdown body in `Prose` (the repeated `# Title` line is
  dropped so the page keeps one h1), previous / next on the same shelf. Thai entries carry `lang="th"`.
- `/private/...` — owner-only shelf (SPEC-002), unchanged and kept out of robots and the sitemap.

Views live in `components/hub-views.tsx` and take plain data; `tests/pages.test.tsx` renders them.
