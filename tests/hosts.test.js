import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { applyHostsEntry, hasHostsEntry, removeHostsEntry } from "../src/server/hosts.js";

describe("hosts file helpers", () => {
  it("adds ipv4 and ipv6 lines once", () => {
    const next = applyHostsEntry("127.0.0.1 localhost\n", "landingpage.local");
    assert.equal(hasHostsEntry(next, "landingpage.local"), true);
    const again = applyHostsEntry(next, "landingpage.local");
    assert.equal(again, next);
  });

  it("removes marked landingpage lines", () => {
    const withEntry = applyHostsEntry("127.0.0.1 localhost\n", "landingpage.local");
    const cleaned = removeHostsEntry(withEntry, "landingpage.local");
    assert.equal(hasHostsEntry(cleaned, "landingpage.local"), false);
    assert.match(cleaned, /localhost/);
  });
});
