// The private shelf's settings for a test run: made-up team, owner and store, with keys made now and never saved.
import { generateKeyPairSync } from "node:crypto";

export const TEAM = "made-up-team.cloudflareaccess.com";
export const AUD = "made-up-audience";
export const OWNER = "owner@example.test";
export const SPACE = "notes";
export const API = "https://store.example.test";

const pair = () =>
  generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });

/** Environment for the server under test and for the tests. tests/server/store-stub.mjs answers for the two hosts. */
export function ownerEnv() {
  const access = pair();
  const service = pair();
  return {
    KNOWLEDGE_HUB_ACCESS_TEAM: TEAM,
    KNOWLEDGE_HUB_ACCESS_AUD: AUD,
    KNOWLEDGE_HUB_OWNER_EMAILS: OWNER,
    KNOWLEDGE_HUB_PRIVATE_SPACES: SPACE,
    EMPIRE_KNOWLEDGE_API: API,
    KNOWLEDGE_HUB_TOKEN_ISSUER: "https://issuer.example.test",
    KNOWLEDGE_HUB_OWNER_SUBJECT: "made-up-subject",
    KNOWLEDGE_HUB_SERVICE_KEY: service.privateKey,
    TEST_ACCESS_PRIVATE_KEY: access.privateKey,
    TEST_ACCESS_PUBLIC_KEY: access.publicKey,
    TEST_SERVICE_PUBLIC_KEY: service.publicKey,
    NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ""} --import=${new URL("./store-stub.mjs", import.meta.url).href}`.trim(),
  };
}
