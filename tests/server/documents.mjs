// Made-up documents of the stand-in store.
export const DOCUMENTS = [
  {
    path: "guides/first.md",
    media_type: "text/markdown",
    content: "---\ntitle: A made-up first guide\n---\n\nSee [the second](second.md).\n",
  },
  { path: "guides/second.md", media_type: "text/markdown", content: "Second made-up page.\n" },
  {
    path: "hostile.md",
    media_type: "text/markdown",
    content:
      "Hostile text.\n\n<script>window.planted = 1</script>\n\n<img src=x onerror=planted()>\n\n[click](javascript:planted())\n",
  },
  { path: "page.html", media_type: "text/html", content: "<script>planted()</script>" },
  { path: "drawing.svg", media_type: "image/svg+xml", content: '<svg xmlns="http://www.w3.org/2000/svg" onload="planted()"/>' },
];
