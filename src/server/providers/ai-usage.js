import { fetchClaudeUsage } from "./claude.js";
import { fetchCursorUsage } from "./cursor.js";

const cache = {
  value: null,
  expiresAt: 0,
};

const TTL_MS = 5 * 60 * 1000;

export async function getAiUsage({ force = false } = {}) {
  const now = Date.now();
  if (!force && cache.value && now < cache.expiresAt) return cache.value;

  const [claude, cursor] = await Promise.allSettled([
    fetchClaudeUsage(),
    fetchCursorUsage(),
  ]);

  const providers = [
    claude.status === "fulfilled"
      ? claude.value
      : {
          provider: "claude",
          label: "Claude",
          available: false,
          reason: "error",
          detail: claude.reason?.message ?? "Claude usage failed",
        },
    cursor.status === "fulfilled"
      ? cursor.value
      : {
          provider: "cursor",
          label: "Cursor",
          available: false,
          reason: "error",
          detail: cursor.reason?.message ?? "Cursor usage failed",
        },
  ];

  const result = { fetchedAt: new Date().toISOString(), providers };
  cache.value = result;
  cache.expiresAt = now + TTL_MS;
  return result;
}
