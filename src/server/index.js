#!/usr/bin/env node
import { loadConfig, loopbackOrigin, publicOrigin } from "./store.js";
import { createHttpServer } from "./http.js";
import { startTray } from "./tray.js";
import { openDesktop } from "./desktop.js";

const noTray = process.argv.includes("--no-tray");
const openBrowser = process.argv.includes("--open");

const config = await loadConfig();
const server = createHttpServer();

await new Promise((resolve, reject) => {
  server.listen(config.server.port, config.server.host, resolve);
  server.on("error", reject);
});

const origin = loopbackOrigin(config);
console.log(`Landing Page ${origin}`);
console.log(`Public name ${publicOrigin(config)} (add hosts entry in Settings)`);

let tray = null;
const shutdown = () => {
  tray?.kill?.(false);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1500).unref();
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

if (!noTray) {
  tray = await startTray({ config, onQuit: shutdown });
}

if (openBrowser) {
  await openDesktop({ url: origin });
}
