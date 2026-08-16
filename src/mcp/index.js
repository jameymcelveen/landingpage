#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { loadConfig, saveConfig, publicOrigin, loopbackOrigin } from "../server/store.js";
import { openDesktop } from "../server/desktop.js";
import { getWeather } from "../server/providers/weather.js";
import { getAiUsage } from "../server/providers/ai-usage.js";

function text(payload) {
  return {
    content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
  };
}

const server = new McpServer({
  name: "landingpage",
  version: "0.1.0",
});

server.registerTool(
  "get_config",
  {
    description: "Read the landing page config (links, layout, weather location). Never returns secrets.",
    inputSchema: z.object({}),
  },
  async () => {
    const config = await loadConfig();
    return text({
      config,
      origin: publicOrigin(config),
      loopback: loopbackOrigin(config),
    });
  },
);

server.registerTool(
  "get_weather",
  {
    description: "Current weather for the configured landing-page location.",
    inputSchema: z.object({}),
  },
  async () => text(await getWeather(await loadConfig())),
);

server.registerTool(
  "get_ai_usage",
  {
    description: "Current Claude and Cursor usage from local desktop logins.",
    inputSchema: {
      refresh: z.boolean().optional().describe("Bypass the 5-minute cache"),
    },
  },
  async ({ refresh }) => text(await getAiUsage({ force: Boolean(refresh) })),
);

server.registerTool(
  "list_links",
  {
    description: "List the Links widget entries (url and/or app name).",
    inputSchema: z.object({}),
  },
  async () => {
    const config = await loadConfig();
    return text(config.links);
  },
);

server.registerTool(
  "open_desktop",
  {
    description: "Open a URL, macOS application, or filesystem path via the desktop.",
    inputSchema: {
      url: z.string().optional(),
      app: z.string().optional(),
      path: z.string().optional(),
    },
  },
  async ({ url, app, path }) => text(await openDesktop({ url, app, path })),
);

server.registerTool(
  "set_layout",
  {
    description: "Replace the widget layout order on the landing page.",
    inputSchema: {
      layout: z
        .array(
          z.object({
            id: z.string(),
            type: z.string(),
            order: z.number(),
          }),
        )
        .describe("Full layout array"),
    },
  },
  async ({ layout }) => {
    const config = await loadConfig();
    const saved = await saveConfig({ ...config, layout });
    return text(saved.layout);
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
