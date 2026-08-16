import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { darwinOpenArgs } from "../src/server/desktop.js";

describe("desktop open argv", () => {
  it("Given only an app name, When building macOS open args, Then undefined is not passed as a path", () => {
    // Given a Links tile that launches Cursor
    // When we build `open` argv
    // Then it is `open -a Cursor` with no stray undefined
    assert.deepEqual(darwinOpenArgs({ app: "Cursor" }), ["-a", "Cursor"]);
  });

  it("Given a URL, When building macOS open args, Then open receives the URL", () => {
    assert.deepEqual(darwinOpenArgs({ url: "https://github.com/jameymcelveen" }), [
      "https://github.com/jameymcelveen",
    ]);
  });

  it("Given an app and a URL, When building macOS open args, Then both are passed", () => {
    assert.deepEqual(darwinOpenArgs({ app: "Safari", url: "https://claude.ai" }), [
      "-a",
      "Safari",
      "https://claude.ai",
    ]);
  });

  it("Given no url app or path, When building macOS open args, Then it throws", () => {
    assert.throws(() => darwinOpenArgs({}), /Provide url, app, or path/);
  });
});
