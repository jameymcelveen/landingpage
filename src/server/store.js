import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import { dirname, join } from "node:path";
import { homedir } from "node:os";

export const DEFAULT_HOSTNAME = "landingpage.local";
export const DEFAULT_PORT = 8787;

export function configDir() {
  return process.env.LANDINGPAGE_HOME ?? join(homedir(), ".landingpage");
}

export function configPath() {
  return join(configDir(), "config.json");
}

export function defaultConfig() {
  return {
    version: 1,
    displayName: "Jamey",
    server: {
      host: "127.0.0.1",
      port: DEFAULT_PORT,
    },
    hostname: DEFAULT_HOSTNAME,
    weather: {
      latitude: null,
      longitude: null,
      label: "",
    },
    links: [
      {
        id: "github",
        title: "GitHub",
        url: "https://github.com/jameymcelveen",
        icon: "github",
      },
      {
        id: "claude",
        title: "Claude",
        url: "https://claude.ai",
        icon: "spark",
      },
      {
        id: "cursor",
        title: "Cursor",
        app: "Cursor",
        icon: "cursor",
      },
      {
        id: "mail",
        title: "Mail",
        url: "https://mail.google.com",
        icon: "mail",
      },
      {
        id: "site",
        title: "Site",
        url: "https://jameymcelveen.com",
        icon: "globe",
      },
    ],
    layout: [
      { id: "links", type: "links", order: 0 },
      { id: "weather", type: "weather", order: 1 },
      { id: "ai-usage", type: "ai-usage", order: 2 },
    ],
  };
}

export function mergeConfig(partial) {
  const base = defaultConfig();
  if (!partial || typeof partial !== "object") return base;
  return {
    ...base,
    ...partial,
    server: { ...base.server, ...(partial.server ?? {}) },
    weather: { ...base.weather, ...(partial.weather ?? {}) },
    links: Array.isArray(partial.links) ? partial.links : base.links,
    layout: Array.isArray(partial.layout) ? partial.layout : base.layout,
  };
}

export async function loadConfig() {
  try {
    const raw = await readFile(configPath(), "utf8");
    return mergeConfig(JSON.parse(raw));
  } catch (err) {
    if (err && err.code === "ENOENT") return defaultConfig();
    throw err;
  }
}

export async function saveConfig(config) {
  const merged = mergeConfig(config);
  const dir = dirname(configPath());
  await mkdir(dir, { recursive: true });
  const tmp = `${configPath()}.${process.pid}.tmp`;
  await writeFile(tmp, `${JSON.stringify(merged, null, 2)}\n`, {
    encoding: "utf8",
    mode: 0o600,
  });
  await rename(tmp, configPath());
  return merged;
}

export function publicOrigin(config) {
  const port = config.server.port ?? DEFAULT_PORT;
  return `http://${config.hostname ?? DEFAULT_HOSTNAME}:${port}`;
}

export function loopbackOrigin(config) {
  const port = config.server.port ?? DEFAULT_PORT;
  return `http://127.0.0.1:${port}`;
}
