import { spawn } from "node:child_process";
import { resolve } from "node:path";

const apiHealthUrl = "http://127.0.0.1:8787/api/health";
const startupTimeoutMs = 12000;
const nodeBin = process.execPath;
const viteCli = resolve("node_modules", "vite", "bin", "vite.js");
let isShuttingDown = false;
let api = null;
let frontend = null;

function startProcess(label, command, args) {
  const child = spawn(command, args, {
    stdio: "pipe",
    shell: false,
    env: process.env,
  });

  child.stdout.on("data", (chunk) => {
    process.stdout.write(`[${label}] ${chunk}`);
  });

  child.stderr.on("data", (chunk) => {
    process.stderr.write(`[${label}] ${chunk}`);
  });

  child.on("error", (error) => {
    if (isShuttingDown) return;

    console.error(`[${label}] failed to start: ${error.message}. Stopping dev server.`);
    shutdown(1);
  });

  child.on("exit", (code) => {
    if (isShuttingDown) return;

    if (code !== 0 && code !== null) {
      console.error(`[${label}] exited with code ${code}. Stopping dev server.`);
      shutdown(code);
    }
  });

  return child;
}

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function waitForApi(child) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < startupTimeoutMs) {
    if (child.exitCode !== null) {
      throw new Error("API process exited before it became ready.");
    }

    try {
      const response = await fetch(apiHealthUrl);

      if (response.ok) {
        return;
      }
    } catch {
      // The API may need another moment to bind the port.
    }

    await sleep(300);
  }

  throw new Error(`API did not become ready at ${apiHealthUrl} within ${startupTimeoutMs / 1000}s.`);
}

api = startProcess("api", nodeBin, ["server/index.mjs"]);

try {
  await waitForApi(api);
  process.stdout.write("[dev] API is ready. Starting Vite...\n");
  frontend = startProcess("vite", nodeBin, [viteCli, "--host", "127.0.0.1", "--port", "5173"]);
} catch (error) {
  console.error(`[dev] ${error instanceof Error ? error.message : String(error)}`);
  api.kill();
  process.exit(1);
}

function shutdown(exitCode = 0) {
  isShuttingDown = true;

  if (api && !api.killed) {
    api.kill();
  }

  if (frontend && !frontend.killed) {
    frontend.kill();
  }

  if (typeof exitCode === "number") {
    setTimeout(() => process.exit(exitCode), 50);
  }
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
