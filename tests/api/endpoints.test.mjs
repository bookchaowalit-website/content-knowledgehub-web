// The site's own endpoints: /api/mcp, /api/health and /sitemap.xml.
import assert from "node:assert/strict";
import { test } from "node:test";
import { entries, post, rpc, send, tool } from "../server/client.mjs";

test("health: 200 JSON that is never cached, and only GET", async () => {
  const response = await send("/api/health");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /^application\/json/);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal((await response.json()).status, "ok");
  assert.equal((await send("/api/health", { method: "POST" })).status, 405);
});

test("sitemap: 200 XML", async () => {
  const sitemap = await send("/sitemap.xml");
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.headers.get("content-type"), /xml/);
});

test("MCP: initialize answers with the caller's id, tools/list names the tools and what each requires", async () => {
  const answer = await rpc("initialize", {}, "call-7");
  assert.equal(answer.id, "call-7");
  assert.equal(answer.result.protocolVersion, "2024-11-05");
  const { result } = await rpc("tools/list");
  assert.deepEqual(result.tools.map((item) => [item.name, item.inputSchema.required ?? []]), [
    ["get_entries", []],
    ["get_entry_by_slug", ["category", "slug"]],
    ["search_entries", ["query"]],
    ["get_categories", []],
  ]);
});

test("MCP: a limit cuts the list, and a limit that is no positive number does not", async () => {
  const size = async (limit) => (await tool("get_entries", { limit })).length;
  assert.equal(await size(1), 1);
  assert.equal(await size(100000), entries.length);
  for (const limit of [0, -3, "2", null]) assert.equal(await size(limit), entries.length, String(limit));
});

test("MCP: null arguments are the same as none", async () => {
  const answer = await rpc("tools/call", { name: "get_entries", arguments: null });
  assert.equal(answer.result?.length, entries.length, JSON.stringify(answer.error));
});

test("MCP: wrong or missing arguments are 400 with a code, never a server error", async () => {
  for (const [name, args] of [
    ["get_entries", { category: "private" }],
    ["get_entry_by_slug", { category: "docs" }],
    ["get_entry_by_slug", { category: "docs", slug: 7 }],
    ["get_entry_by_slug", { category: "secret", slug: "about" }],
    ["search_entries", {}],
    ["search_entries", { query: "   " }],
  ]) {
    const response = await post(JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name, arguments: args } }));
    assert.equal(response.status, 400, `${name} ${JSON.stringify(args)}`);
    assert.equal((await response.json()).error.code, -32602);
  }
});

test("MCP: unknown methods, tools and entries", async () => {
  assert.equal((await rpc("resources/list")).error.code, -32601);
  assert.equal((await rpc("tools/call", { name: "delete_entry" })).error.code, -32601);
  assert.equal((await tool("get_entry_by_slug", { category: "docs", slug: "no-such-entry" })), null);
});

test("MCP: a body that is not a JSON object is refused with 400", async () => {
  for (const [body, code] of [["", -32700], ["{not json", -32700], ["null", -32600], ['"tools/list"', -32600], ["7", -32600]]) {
    const response = await post(body);
    assert.equal(response.status, 400, body);
    assert.equal((await response.json()).error.code, code, body);
  }
});

test("MCP: only POST (and the browser's preflight)", async () => {
  for (const method of ["GET", "PUT", "DELETE"]) assert.equal((await send("/api/mcp", { method })).status, 405, method);
  const preflight = await send("/api/mcp", { method: "OPTIONS" });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), "*");
  assert.equal(preflight.headers.get("access-control-allow-methods"), "GET, POST, OPTIONS");
});
