import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { hostnameFromHostHeader, hostAllowed, isAllowedNodeModule } from "../src/server/http-policy.js";

describe("HTTP policy", () => {
  it("Given an IPv6 loopback Host header, When parsed, Then the hostname is ::1", () => {
    // Given Host: [::1]:8787
    // When we strip the port
    // Then DNS-rebinding checks still see loopback
    assert.equal(hostnameFromHostHeader("[::1]:8787"), "::1");
  });

  it("Given a spoofed Host header, When checking allowlist, Then the request is refused", () => {
    const allowed = hostAllowed(
      { headers: { host: "evil.example" } },
      { hostname: "landingpage.local" },
    );
    assert.equal(allowed, false);
  });

  it("Given landingpage.localhost, When checking allowlist, Then the request is accepted without a hosts file", () => {
    assert.equal(
      hostAllowed({ headers: { host: "landingpage.localhost:8787" } }, { hostname: "landingpage.local" }),
      true,
    );
  });

  it("Given a custom configured hostname, When it matches the Host header, Then it is accepted", () => {
    assert.equal(
      hostAllowed({ headers: { host: "home.jamey:8787" } }, { hostname: "home.jamey" }),
      true,
    );
  });

  it("Given a Lit package path, When serving node_modules, Then it is allowed", () => {
    assert.equal(isAllowedNodeModule("lit/index.js"), true);
    assert.equal(isAllowedNodeModule("@lit/reactive-element/reactive-element.js"), true);
  });

  it("Given a non-Lit package path, When serving node_modules, Then it is forbidden", () => {
    assert.equal(isAllowedNodeModule("systray2/package.json"), false);
  });
});
