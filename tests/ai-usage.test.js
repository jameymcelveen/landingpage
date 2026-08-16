import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { normalizeClaudeUsage } from "../src/server/providers/claude.js";
import { normalizeCursorUsage } from "../src/server/providers/cursor.js";

describe("AI usage normalizers", () => {
  it("maps Claude OAuth buckets", () => {
    const usage = normalizeClaudeUsage(
      {
        five_hour: { utilization: 12.5, resets_at: "2026-08-16T18:00:00Z" },
        seven_day: { utilization: 40, resets_at: "2026-08-20T18:00:00Z" },
        seven_day_opus: null,
      },
      { subscriptionType: "max" },
    );
    assert.equal(usage.available, true);
    assert.equal(usage.plan, "max");
    assert.equal(usage.windows.length, 2);
    assert.equal(usage.windows[0].remainingPercent, 87.5);
  });

  it("prefers Cursor dashboard spend over request counts", () => {
    const usage = normalizeCursorUsage({
      dashboard: {
        planUsage: { includedSpend: 1234, limit: 2000, totalPercentUsed: 61.7 },
        billingCycleEnd: "2026-09-01T00:00:00Z",
      },
      authUsage: { "gpt-4": { numRequests: 10, maxRequestUsage: 500 } },
    });
    assert.equal(usage.available, true);
    assert.equal(usage.unit, "usd");
    assert.equal(usage.used, 12.34);
    assert.equal(usage.limit, 20);
  });

  it("falls back to Cursor request buckets", () => {
    const usage = normalizeCursorUsage({
      authUsage: {
        "gpt-4": { numRequests: 150, maxRequestUsage: 500 },
        startOfMonth: "2026-08-01T00:00:00.000Z",
      },
    });
    assert.equal(usage.unit, "requests");
    assert.equal(usage.remaining, 350);
  });
});
