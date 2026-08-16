import { readFile } from "node:fs/promises";
import { platform } from "node:os";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { loopbackOrigin } from "./store.js";
import { openDesktop } from "./desktop.js";

const require = createRequire(import.meta.url);

export async function startTray({ config, onQuit }) {
  if (platform() === "linux" && !process.env.DISPLAY && !process.env.WAYLAND_DISPLAY) {
    console.warn("No display; skipping tray.");
    return null;
  }

  let SysTray;
  try {
    SysTray = require("systray2");
  } catch (err) {
    console.warn("systray2 not available:", err.message);
    return null;
  }

  const iconPath = fileURLToPath(new URL("../../assets/tray.png", import.meta.url));
  const icon = await readFile(iconPath);
  const origin = loopbackOrigin(config);

  const systray = new SysTray({
    menu: {
      icon: icon.toString("base64"),
      isTemplateIcon: platform() === "darwin",
      title: "",
      tooltip: "Landing Page",
      items: [
        { title: "Open Landing Page", tooltip: origin, enabled: true },
        { title: "Settings", tooltip: "Open settings", enabled: true },
        SysTray.separator,
        { title: "Quit", tooltip: "Stop the server", enabled: true },
      ],
    },
    debug: false,
    copyDir: false,
  });

  systray.onClick((action) => {
    const seq = action?.seq_id;
    if (seq === 0) {
      openDesktop({ url: origin }).catch((err) => console.error(err.message));
    } else if (seq === 1) {
      openDesktop({ url: `${origin}/#settings` }).catch((err) => console.error(err.message));
    } else if (seq === 3) {
      systray.kill(false);
      onQuit();
    }
  });

  try {
    await systray.ready();
  } catch (err) {
    console.warn("Tray failed to start:", err.message);
    return null;
  }
  return systray;
}
