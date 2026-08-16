# Testing

BDD/ATDD discipline, not Cucumber. No new test packages. Scenarios live in
`node:test` with Given/When/Then names and comments. The .NET sibling of this
convention is QikLog: xUnit + Shouldly, and Reqnroll if we ever want `.feature`
files. This repo maps that onto Node's built-in runner.

| Discipline | QikLog | landingpage |
|---|---|---|
| Runner | xUnit | `node:test` |
| Assertions | Shouldly | `node:assert/strict` |
| Smoke / API boundary | `QikLog.Smoke.Tests` | `tests/smoke.test.js` |
| Internals | `*.Tests` | `tests/*.test.js` |
| Command | `dotnet test` | `npm test` |

`npm test` runs the **full** suite, serialized (`--test-concurrency=1`) so
tests that touch `LANDINGPAGE_HOME` cannot race.

## For any non-trivial change

1. **Define the task** in your own words before writing code.
2. **Write Conditions of Satisfaction (COS)** as a numbered list — what
   "done" means, testable and specific.
3. **Write executable scenarios before the fix**, structured as
   Given/When/Then in test names plus a short method comment. Put
   end-to-end / Host-header / API-boundary cases in `tests/smoke.test.js`.
   They should **fail before the fix and pass after**.
4. **Add focused unit tests** under that acceptance layer for the actual
   logic (`tests/hosts.test.js`, `tests/ai-usage.test.js`, …).
5. **Run the full suite**, not just new tests, and report pass/fail counts
   before and after.

Retroactive coverage (this PR's backfill) is the exception: the code already
exists, so new scenarios pass on first run. Still write them as if they were
first. Do not skip COS.

Manual poking is not coverage. If a bug was found by clicking the page, it
gets a scenario.

## What belongs where

**Smoke** (`tests/smoke.test.js`): HTTP as a client would see it. Health,
HTML shell, config GET, Host-header gate, static allow/deny, `POST /api/desktop/open`
validation. Bind `127.0.0.1:0`. Do not call `open`, `osascript`, or `/etc/hosts`.

**Unit**: pure functions. Hosts file text, config merge, usage normalizers,
weather compose, `open` argv. No network, no GUI.

**Live** (opt-in, not CI): Claude/Cursor/Open-Meteo against the developer's
machine. `LANDINGPAGE_LIVE=1 npm test`. These are the analog of "auth is
actually reachable end to end" — they catch "the widget renders but the
provider is dead." They stay skipped by default because vendor endpoints and
local logins are not a CI fixture.

Infra that needs sudo (hosts file, LaunchAgent) stays unit-tested on the
text/plist. A live hosts write is not a smoke test.

## Short example

Task: the desktop API must not be callable via DNS rebinding.

COS:

1. `GET /api/health` with `Host: 127.0.0.1:…` returns 200 `{ ok: true }`.
2. The same path with `Host: evil.example` returns 403.
3. `landingpage.local` and `landingpage.localhost` are accepted.
4. IPv6 loopback Host headers still parse (`[::1]:port` → `::1`).

Scenario (written first):

```js
it("Given a spoofed Host header, When GET /api/health, Then the server returns 403", async () => {
  // Given the server is bound to loopback
  // When a request arrives with Host: evil.example
  // Then the desktop API is not reachable
});
```

That test fails until `hostAllowed` rejects the header; then it passes. Unit
tests under it cover `hostnameFromHostHeader('[::1]:8787')`.

## Report

PR description includes:

- COS list
- Full-suite counts **before** and **after** (`# tests`, `# pass`, `# fail`)
- Which scenarios were red-then-green vs retroactive backfill
