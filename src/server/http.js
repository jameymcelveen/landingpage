import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { loadConfig, saveConfig, publicOrigin, loopbackOrigin } from "./store.js";
import { openDesktop } from "./desktop.js";
import { hostsStatus, setHostsEntry } from "./hosts-file.js";
import { getWeather } from "./providers/weather.js";
import { getAiUsage } from "./providers/ai-usage.js";
import { isLaunchAtLoginEnabled, setLaunchAtLogin } from "./launch-agent.js";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const CLIENT = join(ROOT, "src", "client");
const NODE_MODULES = join(ROOT, "node_modules");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".map": "application/json; charset=utf-8",
  ".woff2": "font/woff2",
};

const ALLOWED_HOSTS = new Set([
  "127.0.0.1",
  "localhost",
  "[::1]",
  "::1",
  "landingpage.local",
  "landingpage.localhost",
]);

const ALLOWED_NM_PREFIXES = ["lit", "lit-html", "lit-element", "@lit/"];

function json(res, status, body) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(body));
}

function hostnameFromHostHeader(raw) {
  if (!raw) return "";
  if (raw.startsWith("[")) {
    const end = raw.indexOf("]");
    return end > 0 ? raw.slice(1, end).toLowerCase() : "";
  }
  return raw.split(":")[0].toLowerCase();
}

function hostAllowed(req, config) {
  const hostname = hostnameFromHostHeader(req.headers.host ?? "");
  if (!hostname) return false;
  if (ALLOWED_HOSTS.has(hostname)) return true;
  if (hostname === (config.hostname ?? "").toLowerCase()) return true;
  return false;
}

function isAllowedNodeModule(rel) {
  const posix = rel.split(sep).join("/");
  return ALLOWED_NM_PREFIXES.some(
    (prefix) => posix === prefix || posix.startsWith(`${prefix}/`) || posix.startsWith(prefix),
  );
}

async function serveFile(res, abs, fallbackType) {
  const data = await readFile(abs);
  const type = MIME[extname(abs)] ?? fallbackType ?? "application/octet-stream";
  res.writeHead(200, { "Content-Type": type });
  res.end(data);
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (chunks.length === 0) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

async function handleApi(req, res, url, config) {
  const path = url.pathname;

  if (path === "/api/health" && req.method === "GET") {
    return json(res, 200, { ok: true });
  }

  if (path === "/api/config" && req.method === "GET") {
    return json(res, 200, {
      config,
      origin: publicOrigin(config),
      loopback: loopbackOrigin(config),
    });
  }

  if (path === "/api/config" && req.method === "PUT") {
    const body = await readJson(req);
    const saved = await saveConfig({ ...config, ...body });
    return json(res, 200, { config: saved });
  }

  if (path === "/api/weather" && req.method === "GET") {
    const weather = await getWeather(config);
    return json(res, 200, weather);
  }

  if (path === "/api/ai-usage" && req.method === "GET") {
    const force = url.searchParams.get("refresh") === "1";
    const usage = await getAiUsage({ force });
    return json(res, 200, usage);
  }

  if (path === "/api/desktop/open" && req.method === "POST") {
    const body = await readJson(req);
    const result = await openDesktop(body);
    return json(res, 200, result);
  }

  if (path === "/api/hosts" && req.method === "GET") {
    const status = await hostsStatus(config.hostname);
    return json(res, 200, status);
  }

  if (path === "/api/hosts" && req.method === "PUT") {
    const body = await readJson(req);
    const status = await setHostsEntry(config.hostname, Boolean(body.enabled));
    return json(res, 200, status);
  }

  if (path === "/api/launch-at-login" && req.method === "GET") {
    return json(res, 200, { enabled: await isLaunchAtLoginEnabled() });
  }

  if (path === "/api/launch-at-login" && req.method === "PUT") {
    const body = await readJson(req);
    const status = await setLaunchAtLogin(Boolean(body.enabled));
    return json(res, 200, status);
  }

  json(res, 404, { error: "Not found" });
}

export function createHttpServer() {
  return createServer(async (req, res) => {
    let config;
    try {
      config = await loadConfig();
    } catch (err) {
      return json(res, 500, { error: err.message });
    }

    if (!hostAllowed(req, config)) {
      return json(res, 403, { error: "Refusing non-loopback Host header" });
    }

    const url = new URL(req.url ?? "/", `http://${req.headers.host}`);

    try {
      if (url.pathname.startsWith("/api/")) {
        await handleApi(req, res, url, config);
        return;
      }

      if (url.pathname.startsWith("/node_modules/")) {
        const rel = url.pathname.slice("/node_modules/".length);
        const abs = normalize(join(NODE_MODULES, rel));
        const relSafe = relative(NODE_MODULES, abs);
        if (relSafe.startsWith("..") || relSafe.startsWith(sep) || !isAllowedNodeModule(relSafe)) {
          json(res, 403, { error: "Forbidden" });
          return;
        }
        await serveFile(res, abs);
        return;
      }

      const rel = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
      const abs = normalize(join(CLIENT, rel));
      const relSafe = relative(CLIENT, abs);
      if (relSafe.startsWith("..") || relSafe.startsWith(sep)) {
        json(res, 403, { error: "Forbidden" });
        return;
      }
      await serveFile(res, abs);
    } catch (err) {
      if (err && err.code === "ENOENT") {
        json(res, 404, { error: "Not found" });
        return;
      }
      console.error(err);
      if (!res.headersSent) json(res, 500, { error: err.message ?? "Server error" });
    }
  });
}
