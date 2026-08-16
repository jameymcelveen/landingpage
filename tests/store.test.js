import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  defaultConfig,
  mergeConfig,
  saveConfig,
  loadConfig,
  publicOrigin,
} from "../src/server/store.js";

describe("config store", () => {
  it("Given a partial config, When merging, Then missing sections come from defaults", () => {
    const merged = mergeConfig({ displayName: "Bob", server: { port: 9000 } });
    assert.equal(merged.displayName, "Bob");
    assert.equal(merged.server.port, 9000);
    assert.equal(merged.server.host, "127.0.0.1");
    assert.ok(merged.links.length > 0);
    assert.equal(merged.layout.length, 3);
  });

  it("Given a non-array links field, When merging, Then default links are kept", () => {
    const merged = mergeConfig({ links: "nope" });
    assert.equal(merged.links[0].id, "github");
  });

  it("Given a hostname and port, When building the public origin, Then it is http://hostname:port", () => {
    assert.equal(
      publicOrigin({ server: { port: 8787 }, hostname: "landingpage.local" }),
      "http://landingpage.local:8787",
    );
  });

  it("Given LANDINGPAGE_HOME, When saving and loading, Then displayName round-trips", async () => {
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
