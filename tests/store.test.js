import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defaultConfig, mergeConfig, saveConfig, loadConfig } from "../src/server/store.js";

describe("config store", () => {
  it("fills missing sections from defaults", () => {
    const merged = mergeConfig({ displayName: "Bob", server: { port: 9000 } });
    assert.equal(merged.displayName, "Bob");
    assert.equal(merged.server.port, 9000);
    assert.equal(merged.server.host, "127.0.0.1");
    assert.ok(merged.links.length > 0);
    assert.equal(merged.layout.length, 3);
  });

  it("round-trips through disk", async () => {
    const dir = await mkdtemp(join(tmpdir(), "landingpage-"));
    const previous = process.env.LANDINGPAGE_HOME;
    process.env.LANDINGPAGE_HOME = dir;
    try {
      const saved = await saveConfig({ ...defaultConfig(), displayName: "Test" });
      assert.equal(saved.displayName, "Test");
      const loaded = await loadConfig();
      assert.equal(loaded.displayName, "Test");
      const raw = await readFile(join(dir, "config.json"), "utf8");
      assert.match(raw, /"displayName": "Test"/);
    } finally {
      if (previous === undefined) delete process.env.LANDINGPAGE_HOME;
      else process.env.LANDINGPAGE_HOME = previous;
    }
  });
});
