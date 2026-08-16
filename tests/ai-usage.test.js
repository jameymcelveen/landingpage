import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { normalizeClaudeUsage } from "../src/server/providers/claude.js";
import { normalizeCursorUsage } from "../src/server/providers/cursor.js";

describe("AI usage normalizers", () => {
  it("Given Claude OAuth buckets, When normalizing, Then null model windows are dropped and remaining percent is 100 minus used", () => {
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

  it("Given Claude buckets with no utilization, When normalizing, Then available is false rather than fake zeros", () => {
    const usage = normalizeClaudeUsage({}, { subscriptionType: "max" });
    assert.equal(usage.available, false);
    assert.deepEqual(usage.windows, []);
  });

  it("Given Cursor dashboard spend and a misleading totalPercentUsed, When normalizing, Then the bar uses included spend over limit", () => {
    // Given planUsage.totalPercentUsed is a different metric (seen as ~3% while $12/$20 used)
    // When the widget computes usedPercent
    // Then it matches includedSpend/limit, not the vendor's extra percent field
    const usage = normalizeCursorUsage({
      dashboard: {
        planUsage: { includedSpend: 1200, limit: 2000, totalPercentUsed: 3.48 },
        billingCycleStart: "1785793063000",
        billingCycleEnd: "1788471463000",
      },
      authUsage: { "gpt-4": { numRequests: 10, maxRequestUsage: 500 } },
    });
    assert.equal(usage.available, true);
    assert.equal(usage.unit, "usd");
    assert.equal(usage.used, 12);
    assert.equal(usage.limit, 20);
    assert.equal(usage.remaining, 8);
    assert.equal(usage.usedPercent, 60);
    assert.equal(usage.periodStart, "2026-08-03T21:37:43.000Z");
    assert.equal(usage.periodEnd, "2026-09-03T21:37:43.000Z");
  });

  it("Given only Cursor request buckets, When dashboard spend is missing, Then remaining requests are limit minus used", () => {
    const usage = normalizeCursorUsage({
      authUsage: {
        "gpt-4": { numRequests: 150, maxRequestUsage: 500 },
        startOfMonth: "2026-08-01T00:00:00.000Z",
      },
    });
    assert.equal(usage.unit, "requests");
    assert.equal(usage.remaining, 350);
  });

  it("Given empty Cursor payloads, When normalizing, Then available is false", () => {
    const usage = normalizeCursorUsage({});
    assert.equal(usage.available, false);
    assert.equal(usage.reason, "empty");
  });
});
