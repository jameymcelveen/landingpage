import { readFile, writeFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runAdminShell } from "./desktop.js";
import {
  applyHostsEntry,
  hasHostsEntry,
  removeHostsEntry,
} from "./hosts.js";

const HOSTS_PATH = "/etc/hosts";

export async function readHostsFile() {
  return readFile(HOSTS_PATH, "utf8");
}

export async function hostsStatus(hostname) {
  const content = await readHostsFile();
  return { hostname, present: hasHostsEntry(content, hostname) };
}

export async function setHostsEntry(hostname, enabled) {
  const current = await readHostsFile();
  const next = enabled
    ? applyHostsEntry(current, hostname)
    : removeHostsEntry(current, hostname);
  if (next === current) {
    return { hostname, present: enabled, changed: false };
  }
  const tmp = join(tmpdir(), `landingpage-hosts-${process.pid}`);
  await mkdir(tmpdir(), { recursive: true });
  await writeFile(tmp, next, "utf8");
  const quotedTmp = JSON.stringify(tmp);
  await runAdminShell(`/bin/cp ${quotedTmp} ${HOSTS_PATH} && /bin/chmod 644 ${HOSTS_PATH}`);
  return { hostname, present: enabled, changed: true };
}
