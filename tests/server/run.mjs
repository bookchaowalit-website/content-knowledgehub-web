// Server tests: builds the site (not with --built), starts it on a free port of this machine and runs
// tests/integration, tests/api and tests/security against it over real HTTP. The private shelf is switched on
// for this run only, with made-up settings and keys made here (tests/server/owner.mjs).
import { spawn, spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ownerEnv } from "./owner.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1" };
const run = (command, args, extra = {}) => spawnSync(command, args, { cwd: root, stdio: "inherit", env: { ...env, ...extra } }).status ?? 1;

if (!process.argv.includes("--built") && run("npm", ["run", "build"]) !== 0) process.exit(1);

const port = await new Promise((resolve) => {
  const probe = createServer().listen(0, "127.0.0.1", () => {
    const { port: free } = probe.address();
    probe.close(() => resolve(free));
  });
});
const owner = ownerEnv();
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const server = spawn(process.execPath, [next, "start", "-p", String(port), "-H", "127.0.0.1"], { cwd: root, stdio: "inherit", env: { ...env, ...owner } });
process.on("exit", () => server.kill());

const base = `http://127.0.0.1:${port}`;
for (let attempt = 0; ; attempt++) {
  if (server.exitCode !== null || attempt > 300) {
    console.error("The built site did not start.");
    process.exit(1);
  }
  if (await fetch(base).then((response) => response.ok, () => false)) break;
  await new Promise((resolve) => setTimeout(resolve, 200));
}

const files = ["integration", "api", "security"].flatMap((folder) =>
  readdirSync(join(root, "tests", folder)).filter((file) => file.endsWith(".test.mjs")).map((file) => join("tests", folder, file)),
);
process.exit(run(process.execPath, ["--test", ...files], { ...owner, BASE_URL: base }));
