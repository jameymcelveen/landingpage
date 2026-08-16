import { sep } from "node:path";

export const ALLOWED_HOSTS = new Set([
  "127.0.0.1",
  "localhost",
  "[::1]",
  "::1",
  "landingpage.local",
  "landingpage.localhost",
]);

export const ALLOWED_NM_PREFIXES = ["lit", "lit-html", "lit-element", "@lit/"];

export function hostnameFromHostHeader(raw) {
  if (!raw) return "";
  if (raw.startsWith("[")) {
    const end = raw.indexOf("]");
    return end > 0 ? raw.slice(1, end).toLowerCase() : "";
  }
  return raw.split(":")[0].toLowerCase();
}

export function hostAllowed(req, config) {
  const hostname = hostnameFromHostHeader(req.headers.host ?? "");
  if (!hostname) return false;
  if (ALLOWED_HOSTS.has(hostname)) return true;
  if (hostname === (config.hostname ?? "").toLowerCase()) return true;
  return false;
}

export function isAllowedNodeModule(rel) {
  const posix = rel.split(sep).join("/");
  return ALLOWED_NM_PREFIXES.some(
    (prefix) => posix === prefix || posix.startsWith(`${prefix}/`) || posix.startsWith(prefix),
  );
}
