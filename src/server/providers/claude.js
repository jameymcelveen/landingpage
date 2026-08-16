import { homedir, platform } from "node:os";
import { join } from "node:path";
import { readFile } from "node:fs/promises";
import { spawn } from "node:child_process";

const USAGE_URL = "https://api.anthropic.com/api/oauth/usage";
const KEYCHAIN_SERVICE = "Claude Code-credentials";

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve(stdout);
      else reject(new Error(stderr.trim() || `${command} exited ${code}`));
    });
  });
}

export function normalizeClaudeUsage(raw, meta = {}) {
  const bucket = (key, title) => {
    const value = raw?.[key];
    if (!value || typeof value.utilization !== "number") return null;
    return {
      id: key,
      title,
      usedPercent: value.utilization,
      remainingPercent: Math.max(0, 100 - value.utilization),
      resetsAt: value.resets_at ?? null,
    };
  };

  const windows = [
    bucket("five_hour", "5-hour window"),
    bucket("seven_day", "Weekly"),
    bucket("seven_day_opus", "Weekly Opus"),
    bucket("seven_day_sonnet", "Weekly Sonnet"),
  ].filter(Boolean);

  const extra = raw?.extra_usage;
  return {
    provider: "claude",
    label: "Claude",
    plan: meta.subscriptionType ?? null,
    available: windows.length > 0,
    windows,
    extra: extra
      ? {
          enabled: Boolean(extra.is_enabled),
          used: extra.used_credits ?? null,
          limit: extra.monthly_limit ?? null,
          usedPercent: extra.utilization ?? null,
        }
      : null,
  };
}

async function readCredentialsFile() {
  const path = join(homedir(), ".claude", ".credentials.json");
  const raw = await readFile(path, "utf8");
  return JSON.parse(raw);
}

async function readKeychainCredentials() {
  if (platform() !== "darwin") return null;
  const stdout = await run("security", ["find-generic-password", "-s", KEYCHAIN_SERVICE, "-w"]);
  return JSON.parse(stdout);
}

export async function loadClaudeOauth() {
  let parsed;
  try {
    parsed = await readKeychainCredentials();
  } catch {
    parsed = null;
  }
  if (!parsed) {
    try {
      parsed = await readCredentialsFile();
    } catch {
      parsed = null;
    }
  }
  const oauth = parsed?.claudeAiOauth;
  if (!oauth?.accessToken) return null;
  return {
    accessToken: oauth.accessToken,
    subscriptionType: oauth.subscriptionType ?? null,
    expiresAt: oauth.expiresAt ?? null,
  };
}

export async function fetchClaudeUsage() {
  const oauth = await loadClaudeOauth();
  if (!oauth) {
    return {
      provider: "claude",
      label: "Claude",
      available: false,
      reason: "not-signed-in",
      detail: "No Claude Code login found. Run `claude /login`.",
      windows: [],
    };
  }

  const res = await fetch(USAGE_URL, {
    headers: {
      Authorization: `Bearer ${oauth.accessToken}`,
      "anthropic-beta": "oauth-2025-04-20",
      "User-Agent": "claude-code/landingpage",
      Accept: "application/json",
    },
  });

  if (res.status === 401 || res.status === 403) {
    return {
      provider: "claude",
      label: "Claude",
      available: false,
      reason: "expired",
      detail: "Claude login expired. Run `claude /login`.",
      windows: [],
    };
  }
  if (!res.ok) {
    throw new Error(`Claude usage failed (${res.status})`);
  }
  const raw = await res.json();
  return normalizeClaudeUsage(raw, { subscriptionType: oauth.subscriptionType });
}
