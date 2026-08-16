import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { request } from "node:http";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHttpServer } from "../src/server/http.js";

function httpCall(port, { method = "GET", path, host, body } = {}) {
  return new Promise((resolve, reject) => {
    const payload = body == null ? null : JSON.stringify(body);
    const headers = { host: host ?? `127.0.0.1:${port}` };
    if (payload) {
      headers["Content-Type"] = "application/json";
      headers["Content-Length"] = Buffer.byteLength(payload);
    }
    const req = request(
      { hostname: "127.0.0.1", port, method, path, headers },
      (res) => {
        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          let json = null;
          try {
            json = JSON.parse(text);
          } catch {
            json = null;
          }
          resolve({ status: res.statusCode, text, json });
        });
      },
    );
    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });
}

describe("smoke: home screen API boundary", () => {
  let server;
  let port;
  let previousHome;

  before(async () => {
    previousHome = process.env.LANDINGPAGE_HOME;
    process.env.LANDINGPAGE_HOME = await mkdtemp(join(tmpdir(), "landingpage-smoke-"));
    server = createHttpServer();
    port = await new Promise((resolve, reject) => {
      server.listen(0, "127.0.0.1", () => resolve(server.address().port));
      server.on("error", reject);
    });
  });

  after(async () => {
    await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
    if (previousHome === undefined) delete process.env.LANDINGPAGE_HOME;
    else process.env.LANDINGPAGE_HOME = previousHome;
  });

  it("Given the server is up, When GET /api/health, Then it reports ok", async () => {
    // Given a fresh landingpage process
    // When the home screen probes liveness
    // Then the API is actually reachable (not a silent bind failure)
    const res = await httpCall(port, { path: "/api/health" });
    assert.equal(res.status, 200);
    assert.equal(res.json.ok, true);
  });

  it("Given the server is up, When GET /, Then the Lit shell is served", async () => {
    const res = await httpCall(port, { path: "/" });
    assert.equal(res.status, 200);
    assert.match(res.text, /<landing-app>/);
    assert.match(res.text, /importmap/);
  });

  it("Given the server is up, When GET /api/config, Then default widgets are present", async () => {
    const res = await httpCall(port, { path: "/api/config" });
    assert.equal(res.status, 200);
    const types = res.json.config.layout.map((item) => item.type);
    assert.deepEqual(types, ["links", "weather", "ai-usage"]);
  });

  it("Given a spoofed Host header, When GET /api/health, Then the server returns 403", async () => {
    // Given the desktop API is loopback-only
    // When a request arrives with Host: evil.example
    // Then it cannot open apps or read usage
    const res = await httpCall(port, { path: "/api/health", host: "evil.example" });
    assert.equal(res.status, 403);
    assert.match(res.json.error, /Host header/);
  });

  it("Given landingpage.local, When GET /api/health, Then the request is accepted", async () => {
    const res = await httpCall(port, { path: "/api/health", host: `landingpage.local:${port}` });
    assert.equal(res.status, 200);
  });

  it("Given a Lit module, When GET /node_modules/lit/index.js, Then it is served", async () => {
    const res = await httpCall(port, { path: "/node_modules/lit/index.js" });
    assert.equal(res.status, 200);
  });

  it("Given a non-Lit package, When GET /node_modules/systray2/package.json, Then it is forbidden", async () => {
    const res = await httpCall(port, { path: "/node_modules/systray2/package.json" });
    assert.equal(res.status, 403);
  });

  it("Given a path traversal, When GET /node_modules/../package.json, Then the repo package.json is not served", async () => {
    const res = await httpCall(port, { path: "/node_modules/../package.json" });
    assert.notEqual(res.status, 200);
    assert.doesNotMatch(res.text, /"name": "landingpage"/);
  });

  it("Given an empty Links launch, When POST /api/desktop/open, Then the API returns 400", async () => {
    // Given a malformed tile
    // When the widget posts {}
    // Then we do not 500, and we do not call `open`
    const res = await httpCall(port, { method: "POST", path: "/api/desktop/open", body: {} });
    assert.equal(res.status, 400);
    assert.match(res.json.error, /url, app, or path/);
  });

  it(
    "Given local Claude and Cursor logins, When GET /api/ai-usage, Then both providers return structured usage or a reason",
    { skip: process.env.LANDINGPAGE_LIVE !== "1" },
    async () => {
      const res = await httpCall(port, { path: "/api/ai-usage" });
      assert.equal(res.status, 200);
      const ids = res.json.providers.map((p) => p.provider);
      assert.deepEqual(ids, ["claude", "cursor"]);
      for (const provider of res.json.providers) {
        assert.equal(typeof provider.available, "boolean");
        if (!provider.available) assert.ok(provider.reason);
      }
    },
  );
});
