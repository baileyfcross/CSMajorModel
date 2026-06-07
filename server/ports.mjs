import { execFile } from "node:child_process";
import { platform } from "node:os";
import { promisify } from "node:util";
import { config } from "./config.mjs";

const execFileAsync = promisify(execFile);
const defaultPorts = [config.port, 5173, 5174, 5175];
const args = process.argv.slice(2);
const shouldStop = args.includes("--stop") || args.includes("--kill");
const customPortsArg = args.find((arg) => arg.startsWith("--ports="));
const ports = [
  ...new Set(
    (customPortsArg ? customPortsArg.replace("--ports=", "").split(",").map(Number) : defaultPorts).filter((port) =>
      Number.isInteger(port),
    ),
  ),
];

async function getWindowsListeners() {
  const { stdout } = await execFileAsync("netstat", ["-ano", "-p", "tcp"], { windowsHide: true });
  const rows = [];

  for (const line of stdout.split(/\r?\n/)) {
    const columns = line.trim().split(/\s+/);
    if (columns.length < 5 || columns[0] !== "TCP") continue;

    const localAddress = columns[1];
    const state = columns[3];
    const pid = Number(columns[4]);
    const port = Number(localAddress.slice(localAddress.lastIndexOf(":") + 1));

    if (state === "LISTENING" && ports.includes(port) && Number.isInteger(pid)) {
      rows.push({ port, pid, state });
    }
  }

  return rows;
}

async function getUnixListeners() {
  const rows = [];

  for (const port of ports) {
    try {
      const { stdout } = await execFileAsync("lsof", ["-ti", `tcp:${port}`]);
      for (const pidText of stdout.split(/\r?\n/).filter(Boolean)) {
        const pid = Number(pidText.trim());

        if (Number.isInteger(pid)) {
          rows.push({ port, pid, state: "LISTENING" });
        }
      }
    } catch {
      // lsof exits non-zero when nothing is listening on a port.
    }
  }

  return rows;
}

async function getListeners() {
  return platform() === "win32" ? getWindowsListeners() : getUnixListeners();
}

function printListeners(listeners) {
  console.log(`Checked ports: ${ports.join(", ")}`);

  if (listeners.length === 0) {
    console.log("No project dev ports are currently in use.");
    return;
  }

  console.table(
    listeners.map((listener) => ({
      port: listener.port,
      pid: listener.pid,
      state: listener.state,
    })),
  );
}

function stopListeners(listeners) {
  const uniquePids = [...new Set(listeners.map((listener) => listener.pid))];

  for (const pid of uniquePids) {
    try {
      process.kill(pid);
      console.log(`Stopped process ${pid}.`);
    } catch (error) {
      console.error(`Could not stop process ${pid}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}

const listeners = await getListeners();
printListeners(listeners);

if (shouldStop && listeners.length > 0) {
  stopListeners(listeners);
}
