import { spawn } from "node:child_process";
import { platform } from "node:os";

function run(command, args, { timeoutMs = 15_000 } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error(`${command} timed out`));
    }, timeoutMs);
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve({ stdout, stderr });
      else reject(new Error(stderr.trim() || `${command} exited ${code}`));
    });
  });
}

export function darwinOpenArgs({ url, app, path }) {
  if (!url && !app && !path) {
    throw new Error("Provide url, app, or path");
  }
  const args = [];
  if (app) args.push("-a", app);
  const target = url ?? path;
  if (target) args.push(target);
  if (args.length === 0) throw new Error("Provide url, app, or path");
  return args;
}

export async function openDesktop({ url, app, path }) {
  const os = platform();
  if (os === "darwin") {
    await run("open", darwinOpenArgs({ url, app, path }));
    return { ok: true };
  }
  if (os === "win32") {
    const target = url ?? path;
    if (app) await run("cmd", ["/c", "start", "", app, target].filter(Boolean));
    else await run("cmd", ["/c", "start", "", target]);
    return { ok: true };
  }
  await run("xdg-open", [url ?? path]);
  return { ok: true };
}

export async function runAdminShell(shellCommand) {
  if (platform() !== "darwin") {
    throw new Error("Admin hosts edits are implemented for macOS first");
  }
  const script = `do shell script ${JSON.stringify(shellCommand)} with administrator privileges`;
  await run("osascript", ["-e", script], { timeoutMs: 120_000 });
}
