// Calls the built site that tests/server/run.mjs started.
import { createSign } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { AUD, OWNER, TEAM } from "./owner.mjs";

export const BASE = process.env.BASE_URL;
if (!BASE) throw new Error("Run these tests with `npm run test:server`.");

// The path is appended as written, so that "//host" stays a path of this server.
export const send = (path, init) => fetch(new Request(BASE + path, { redirect: "manual", ...init }));
export const page = async (path, init) => {
  const response = await send(path, init);
  return { status: response.status, headers: response.headers, html: await response.text() };
};
export const post = (body) => send("/api/mcp", { method: "POST", headers: { "content-type": "application/json" }, body });
export const rpc = async (method, params, id = 1) => (await post(JSON.stringify({ jsonrpc: "2.0", id, method, params }))).json();
export const tool = async (name, args) => {
  const answer = await rpc("tools/call", { name, arguments: args });
  if (answer.error) throw new Error(`${name} failed: ${JSON.stringify(answer.error)}`);
  return answer.result;
};

/** A signed sign-in header. `claims` changes what the token says; the default is the owner, for one minute. */
export function signedIn(claims = {}) {
  const part = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + 60;
  const body = `${part({ alg: "RS256", kid: "test" })}.${part({ iss: `https://${TEAM}`, aud: [AUD], email: OWNER, exp, ...claims })}`;
  const signature = createSign("RSA-SHA256").update(body).sign(process.env.TEST_ACCESS_PRIVATE_KEY).toString("base64url");
  return { headers: { "cf-access-jwt-assertion": `${body}.${signature}` } };
}

/** The entry files themselves, so that expectations do not come from the app's own reader. */
const content = fileURLToPath(new URL("../../content", import.meta.url));
export const SHELVES = ["diary", "knowledge", "docs", "ideas"];
export const entries = SHELVES.flatMap((shelf) =>
  readdirSync(join(content, shelf))
    .filter((file) => file.endsWith(".mdx"))
    .map((file) => {
      const [, head] = readFileSync(join(content, shelf, file), "utf8").split(/^---$/m);
      const field = (name) => {
        const line = head.split("\n").find((text) => text.startsWith(`${name}: `));
        return line === undefined ? undefined : JSON.parse(line.slice(name.length + 2));
      };
      const internal = shelf === "docs" || field("internal") === true;
      return { shelf, slug: file.replace(/\.mdx$/, ""), title: field("title"), tags: field("tags") ?? [], internal };
    }),
);
export const reading = entries.filter((entry) => !entry.internal);
export const address = (entry) => `/${entry.shelf}/${entry.slug}`;

/** The entries that a list page links to, without the Start here block. */
export const listed = (html) => [
  ...new Set([...html.matchAll(/class="rs-entry-link" href="(\/(?:diary|knowledge|docs|ideas)\/[a-z0-9-]+)/g)].map((match) => match[1])),
];
/** Text as React writes it into HTML. */
export const asHtml = (text) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
