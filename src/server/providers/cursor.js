import { homedir, platform } from "node:os";
import { join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

function stateDbPath() {
  if (platform() === "darwin") {
    return join(
      homedir(),
      "Library",
      "Application Support",
      "Cursor",
      "User",
      "globalStorage",
      "state.vscdb",
    );
  }
  if (platform() === "win32") {
    return join(process.env.APPDATA ?? "", "Cursor", "User", "globalStorage", "state.vscdb");
  }
  return join(homedir(), ".config", "Cursor", "User", "globalStorage", "state.vscdb");
}

export async function readCursorAccessToken() {
  const db = stateDbPath();
  const sql = "SELECT value FROM ItemTable WHERE key = 'cursorAuth/accessToken' LIMIT 1;";
  const { stdout } = await execFileAsync("sqlite3", ["-readonly", db, sql], {
    timeout: 8_000,
    maxBuffer: 1024 * 1024,
  });
  const token = stdout.trim();
  return token || null;
}

function centsToUsd(cents) {
  if (typeof cents !== "number" || Number.isNaN(cents)) return null;
  return Math.round(cents) / 100;
}

function toIso(value) {
  if (value == null || value === "") return null;
  if (typeof value === "number" || /^\d+$/.test(String(value))) {
    const n = Number(value);
    const ms = n < 1e12 ? n * 1000 : n;
    const date = new Date(ms);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function normalizeCursorUsage({ dashboard, authUsage, membership } = {}) {
  const plan = dashboard?.planUsage ?? dashboard?.plan_usage ?? null;
  if (plan && (plan.limit != null || plan.includedSpend != null || plan.totalSpend != null)) {
    const limit = centsToUsd(plan.limit);
    const used = centsToUsd(plan.includedSpend ?? plan.totalSpend);
    const remaining = limit != null && used != null ? Math.round(Math.max(0, limit - used) * 100) / 100 : null;
    const usedPercent =
      limit && used != null ? Math.round((used / limit) * 1000) / 10 : (plan.totalPercentUsed ?? null);
    return {
      provider: "cursor",
      label: "Cursor",
      available: true,
      plan: membership ?? dashboard?.planName ?? "pro",
      unit: "usd",
      used,
      limit,
      remaining,
      usedPercent,
      periodStart: toIso(dashboard?.billingCycleStart),
      periodEnd: toIso(dashboard?.billingCycleEnd),
    };
  }

  const gpt4 = authUsage?.["gpt-4"] ?? authUsage?.gpt4 ?? null;
  if (gpt4 && (gpt4.numRequests != null || gpt4.maxRequestUsage != null)) {
    const used = gpt4.numRequests ?? 0;
    const limit = gpt4.maxRequestUsage ?? null;
    const remaining = limit != null ? Math.max(0, limit - used) : null;
    return {
      provider: "cursor",
      label: "Cursor",
      available: true,
      plan: membership ?? "cursor",
      unit: "requests",
      used,
      limit,
      remaining,
      usedPercent: limit ? Math.min(100, (used / limit) * 100) : null,
      periodStart: toIso(authUsage.startOfMonth),
      periodEnd: null,
    };
  }

  return {
    provider: "cursor",
    label: "Cursor",
    available: false,
    reason: "empty",
    detail: "Cursor usage API returned no quota fields.",
  };
}

async function cursorFetch(path, token, { method = "GET", body } = {}) {
  const res = await fetch(`https://api2.cursor.sh${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "Connect-Protocol-Version": "1",
      "User-Agent": "Cursor/landingpage",
    },
    body,
  });
  if (!res.ok) {
    const err = new Error(`Cursor ${path} failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  const text = await res.text();
  if (!text) return {};
  return JSON.parse(text);
}

export async function fetchCursorUsage() {
  let token;
  try {
    token = await readCursorAccessToken();
  } catch {
    token = null;
  }
  if (!token) {
    return {
      provider: "cursor",
      label: "Cursor",
      available: false,
      reason: "not-signed-in",
      detail: "No Cursor access token in the local app database.",
    };
  }

  let dashboard = null;
  let authUsage = null;
  try {
    dashboard = await cursorFetch("/aiserver.v1.DashboardService/GetCurrentPeriodUsage", token, {
      method: "POST",
      body: "{}",
    });
  } catch {
    dashboard = null;
  }
  try {
    authUsage = await cursorFetch("/auth/usage", token);
  } catch {
    authUsage = null;
  }

  if (!dashboard && !authUsage) {
    return {
      provider: "cursor",
      label: "Cursor",
      available: false,
      reason: "unreachable",
      detail: "Cursor usage endpoints did not respond.",
    };
  }

  return normalizeCursorUsage({ dashboard, authUsage, membership: "pro" });
}
