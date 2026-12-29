---
title: "Knowledge Hub — Reader shell"
status: "active"
updated: "2026-12-11"
---

# Knowledge Hub — Reader shell

Since 2026-11-19 the public pages use the shared Reader shell (see `READER.md`): the pieces and the
`--rs-*` tokens in `app/reader-shell.css` (kept byte for byte with the shell), one h1 per page, 44px
targets and a forced-colors fallback. The earlier "archive index" look (Avenir Next, paper and red
filing marks) is retired; its contrast and 10px labels did not meet the floor.

## Identity (2026-12-11): the reading room

**One line:** a library reading room: bottle-green band with a brass rule, serif text, and section headings
as card-catalogue index tabs.

- **Fonts** (`app/fonts.ts`, files in `public/fonts`): Newsreader (text and headings, italic ledes), Noto Serif Thai
  (Thai glyphs fall through to it), IBM Plex Mono (dates, counts, tags, eyebrow, code), the call numbers.
- **Palette** (overrides at the end of `app/globals.css`; light / dark, WCAG ratios on the page colour):
  page `#f2f6f1` / `#0c1d15`, card `#fbfcf9` / `#132a1e`, text `#13241a` / `#ebefe6` (14.9 / 15.0),
  muted `#4a5d50` / `#a9baae` (6.5 / 8.6), links `#1e5a3c` / brass `#d9b45a` (7.4 / 8.8),
  button `#1d4a33` + white (10.1) / `#d1aa52` + `#10211a` (7.6), brass labels `#8a6514` (4.9) / `#d9b45a`,
  control edges `#6f8576` / `#6e8a77` (3.6 / 4.6), focus ring `#8a6514` / `#e6c46a` (4.9 / 10.4).
  Top band `#123626` / `#081610`: links `#e9dfc0` (10.0 / 13.9), brand `#d8b45c` (6.7 / 9.4), ring `#f6c453`.
- **Signature:** index tabs. "Start here", "Shelves" and "Popular tags" are tabs standing on a 3px rule, stepped
  to the right like guide cards in a drawer; each card in the main list ends in a small hole-punch mark.
- Shapes: 3 to 8px corners (no pills), dashed rules between cards, outlined mono tags.

### Round 2 (2026-12-11): the reading-room entrance

The review found Knowledge Hub, Tech Space and Goals alike (dark green band with a gold rule, pale green page, green
search button, the same chips). Knowledge Hub keeps the green page (the other two moved off green); its chrome changed:

- **Page colour, not a band:** the top bar is the page itself under a 6px bottle-green lintel, closed by a brass double
  rule: the name in green (`#1e5a3c`, 7.4 / brass 8.8 dark), the author in small capitals, the shelves in italic. Its
  layout is the shell's: one row that stays stuck whole at the top above 640px, static on phones.
- **Catalogue drawer search:** search, shelf filters and the count sit in a drawer front (card colour, green top
  edge); the label is a brass label holder (`#7a5810` on the page, 6.0 / `#d9b45a` 8.8); Search is a brass cup pull
  (white on `#7a5810` 6.5 / `#10211a` on `#d1aa52` 7.6).
- **Index-tab filters:** the shelf chips are tabs standing on the drawer's 3px rule (10px top corners, no bottom
  edge); the selected tab is filled like the section tabs (14.9 / 8.8).
- **Colophon footer:** links and the note centred under a brass double rule with a diamond, links in italic.
- Fonts unchanged (Newsreader, Noto Serif Thai, IBM Plex Mono); rules, lintel and diamond are decoration
  and are drawn in CanvasText in forced colors.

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
