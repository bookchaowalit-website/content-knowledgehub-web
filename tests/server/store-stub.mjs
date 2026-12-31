// Loaded into the server under test only: answers for the two outside hosts of the private shelf (the sign-in
// service's public keys and the document store) with made-up data. Every other request is left alone.
import { createPublicKey, createVerify } from "node:crypto";
import { DOCUMENTS } from "./documents.mjs";

const real = globalThis.fetch;
const TEAM = process.env.KNOWLEDGE_HUB_ACCESS_TEAM;
const API = process.env.EMPIRE_KNOWLEDGE_API;

/** True when the app asked with its own key for a short read-only token, as it must. */
function allowed(authorization = "") {
  const [head, claims, signature] = authorization.replace(/^Bearer /, "").split(".");
  if (!signature) return false;
  const signed = createVerify("RSA-SHA256").update(`${head}.${claims}`);
  if (!signed.verify(process.env.TEST_SERVICE_PUBLIC_KEY, Buffer.from(signature, "base64url"))) return false;
  const { scope, exp, iat } = JSON.parse(Buffer.from(claims, "base64url").toString());
  return scope === "knowledge:read" && exp - iat <= 60;
}

const meta = (document) => ({
  path: document.path,
  sha256: "0".repeat(64),
  size: Buffer.byteLength(document.content),
  media_type: document.media_type,
  visibility: "private",
  version: 1,
  updated_at: "2026-01-01T00:00:00Z",
});

globalThis.fetch = async (input, init) => {
  const url = new URL(typeof input === "string" || input instanceof URL ? input : input.url);
  if (url.host === TEAM && url.pathname === "/cdn-cgi/access/certs") {
    const key = createPublicKey(process.env.TEST_ACCESS_PUBLIC_KEY).export({ format: "jwk" });
    return Response.json({ keys: [{ ...key, kid: "test" }] });
  }
  if (url.origin !== API) return real(input, init);
  if (!allowed(init?.headers?.Authorization)) return new Response("no", { status: 401 });
  if (url.pathname === "/api/v1/store/documents") {
    const documents = DOCUMENTS.map(meta);
    return Response.json({ documents, total: documents.length });
  }
  const found = DOCUMENTS.find((document) => document.path === url.searchParams.get("path"));
  if (url.pathname !== "/api/v1/store/document" || !found) return new Response("not found", { status: 404 });
  return Response.json({ document: { ...meta(found), encoding: "utf-8", content: found.content } });
};
