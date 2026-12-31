// What the running site must refuse: anyone but the signed-in owner on the private shelf, script from the address
// bar or a stored document, files outside a shelf, framing by other sites and a redirect a caller can steer.
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { test } from "node:test";
import { asHtml, page, rpc, send, signedIn } from "../server/client.mjs";

const PRIVATE = ["/private", "/private/notes", "/private/notes/guides/first.md", "/private/raw/notes/guides/first.md"];

/** A token like the owner's, signed with a key that the sign-in service does not publish. */
function forged() {
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048, privateKeyEncoding: { type: "pkcs8", format: "pem" } });
  const real = process.env.TEST_ACCESS_PRIVATE_KEY;
  process.env.TEST_ACCESS_PRIVATE_KEY = privateKey;
  try {
    return signedIn();
  } finally {
    process.env.TEST_ACCESS_PRIVATE_KEY = real;
  }
}

test("the private shelf is a plain 404 for everyone but the owner", async () => {
  const callers = {
    "no header": {},
    "not a token": { headers: { "cf-access-jwt-assertion": "not.a.token" } },
    "another person": signedIn({ email: "someone-else@example.test" }),
    "another application": signedIn({ aud: ["another-audience"] }),
    "another team": signedIn({ iss: "https://another.cloudflareaccess.com" }),
    expired: signedIn({ exp: Math.floor(Date.now() / 1000) - 5 }),
    "another key": forged(),
  };
  for (const [who, init] of Object.entries(callers)) {
    for (const path of PRIVATE) {
      const answer = await page(path, init);
      assert.equal(answer.status, 404, `${who} ${path}`);
      assert.match(answer.headers.get("cache-control"), /no-store/, path);
      assert.ok(!answer.html.includes("made-up first guide") && !answer.html.includes("second.md"), `${who} ${path}`);
    }
  }
});

test("the owner's answers are never cached or indexed", async () => {
  for (const path of PRIVATE) {
    const response = await send(path, signedIn());
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get("cache-control"), /no-store/, path);
    assert.match(response.headers.get("x-robots-tag"), /noindex/, path);
  }
});

test("a stored document cannot run script in the owner's browser", async () => {
  const shown = await page("/private/notes/hostile.md", signedIn());
  assert.equal(shown.status, 200);
  assert.match(shown.html, /Hostile text/);
  assert.ok(!/<script>window\.planted|<img[^>]+onerror|href="javascript:/i.test(shown.html));
  for (const path of ["page.html", "drawing.svg"]) {
    const raw = await send(`/private/raw/notes/${path}`, signedIn());
    assert.equal(raw.status, 200, path);
    assert.equal(raw.headers.get("content-type"), "application/octet-stream", path);
    assert.match(raw.headers.get("content-disposition"), /^attachment;/, path);
    assert.match(raw.headers.get("content-security-policy"), /^sandbox;/, path);
    assert.equal(raw.headers.get("x-content-type-options"), "nosniff", path);
  }
});

test("the owner reaches only the configured spaces and paths inside them", async () => {
  for (const path of [
    "/private/diary",
    "/private/raw/diary/guides/first.md",
    "/private/notes/..%2Fdiary",
    "/private/raw/notes/..%2Fpage.html",
    "/private/raw/notes/guides%5C..%5Cpage.html",
    "/private/raw/notes/no-such-file.md",
  ]) {
    assert.equal((await send(path, signedIn())).status, 404, path);
  }
});

test("a slug cannot reach another shelf or a file outside the entries", async () => {
  for (const slug of ["../diary/welcome", "../../README", "..\\diary\\welcome", ""]) {
    const answer = await rpc("tools/call", { name: "get_entry_by_slug", arguments: { category: "knowledge", slug } });
    assert.equal(answer.error?.code, -32602, slug);
  }
  for (const path of ["/knowledge/..%2Fdiary%2Fwelcome", "/diary/..%2Fdocs%2Fabout", "/ideas/%2e%2e%2f%2e%2e%2fREADME"]) {
    const { status } = await send(path);
    assert.ok([400, 404].includes(status), `${path}: ${status}`);
  }
});

test("script in the search words or the tag is shown as text, never as markup", async () => {
  for (const attack of ['"><img src=x onerror=alert(1)>', "</script><script>alert(2)</script>"]) {
    for (const path of [`/?q=`, `/?tag=`, `/?shelf=`, `/knowledge/nextjs?q=`]) {
      const shown = await page(path + encodeURIComponent(attack));
      assert.equal(shown.status, 200, path);
      assert.ok(!shown.html.includes("<img src=x"), `${path} ${attack}`);
      assert.ok(!shown.html.includes("<script>alert(2)"), `${path} ${attack}`);
      if (path === "/?q=") assert.ok(shown.html.includes(asHtml(attack)), "the words are still shown, escaped");
    }
  }
});

test("every public answer carries the promised headers, and only /api/mcp is readable from another site", async () => {
  for (const path of ["/", "/knowledge", "/knowledge/nextjs", "/mcp", "/api/health", "/no-such-page"]) {
    const { headers } = await send(path, { headers: { origin: "https://evil.example" } });
    assert.equal(headers.get("x-content-type-options"), "nosniff", path);
    assert.equal(headers.get("referrer-policy"), "strict-origin-when-cross-origin", path);
    assert.equal(headers.get("content-security-policy"), "frame-ancestors 'self' https://bookchaowalit.com https://*.bookchaowalit.com", path);
    assert.equal(headers.get("access-control-allow-origin"), null, path);
  }
});

test("redirects never leave our own sites", async () => {
  for (const path of ["/more-projects?url=https://evil.example", "//evil.example/", "/knowledge//evil.example/"]) {
    let at = path;
    for (let hop = 0; hop < 4; hop++) {
      const location = (await send(at)).headers.get("location");
      if (!location) break;
      at = location;
      if (!location.startsWith("/") || location.startsWith("//")) break;
    }
    const origin = new URL(at, "https://knowledgehub.bookchaowalit.com").origin;
    assert.ok(["https://bookchaowalit.com", "https://knowledgehub.bookchaowalit.com"].includes(origin), `${path} → ${at}`);
  }
});
