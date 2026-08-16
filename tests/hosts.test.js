import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { applyHostsEntry, hasHostsEntry, removeHostsEntry } from "../src/server/hosts.js";

describe("hosts file helpers", () => {
  it("Given a hosts file without landingpage.local, When applying the entry, Then ipv4 and ipv6 lines are added once", () => {
    const next = applyHostsEntry("127.0.0.1 localhost\n", "landingpage.local");
    assert.equal(hasHostsEntry(next, "landingpage.local"), true);
    const again = applyHostsEntry(next, "landingpage.local");
    assert.equal(again, next);
  });

  it("Given marked landingpage lines, When removing the entry, Then localhost is left intact", () => {
    const withEntry = applyHostsEntry("127.0.0.1 localhost\n", "landingpage.local");
    const cleaned = removeHostsEntry(withEntry, "landingpage.local");
    assert.equal(hasHostsEntry(cleaned, "landingpage.local"), false);
    assert.match(cleaned, /localhost/);
  });

  it("Given a commented hostname, When checking for an entry, Then it does not count as present", () => {
    const content = "# 127.0.0.1 landingpage.local\n127.0.0.1 localhost\n";
    assert.equal(hasHostsEntry(content, "landingpage.local"), false);
  });
});
