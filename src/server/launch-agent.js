import { writeFile, readFile, chmod, unlink } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const LABEL = "us.mcelveen.landingpage";

export function plistPath() {
  return join(homedir(), "Library", "LaunchAgents", `${LABEL}.plist`);
}

export function plistContents({ nodePath, scriptPath, workingDirectory, home }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${LABEL}</string>
  <key>ProgramArguments</key>
  <array>
    <string>${nodePath}</string>
    <string>${scriptPath}</string>
  </array>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <true/>
  <key>WorkingDirectory</key>
  <string>${workingDirectory}</string>
  <key>StandardOutPath</key>
  <string>${join(home, ".landingpage", "launchd.out.log")}</string>
  <key>StandardErrorPath</key>
  <string>${join(home, ".landingpage", "launchd.err.log")}</string>
</dict>
</plist>
`;
}

function launchctl(args) {
  return new Promise((resolve) => {
    const child = spawn("launchctl", args, { stdio: ["ignore", "pipe", "pipe"] });
    child.on("close", () => resolve());
    child.on("error", () => resolve());
  });
}

export async function isLaunchAtLoginEnabled() {
  try {
    await readFile(plistPath(), "utf8");
    return true;
  } catch {
    return false;
  }
}

export async function setLaunchAtLogin(enabled) {
  const scriptPath = fileURLToPath(new URL("./index.js", import.meta.url));
  const workingDirectory = fileURLToPath(new URL("../..", import.meta.url));
  if (!enabled) {
    await launchctl(["unload", plistPath()]);
    try {
      await unlink(plistPath());
    } catch {
      // already gone
    }
    return { enabled: false };
  }
  const xml = plistContents({
    nodePath: process.execPath,
    scriptPath,
    workingDirectory,
    home: homedir(),
  });
  await writeFile(plistPath(), xml, "utf8");
  await chmod(plistPath(), 0o644);
  await launchctl(["unload", plistPath()]);
  await launchctl(["load", plistPath()]);
  return { enabled: true };
}
