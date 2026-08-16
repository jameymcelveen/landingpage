const MARKER = "# landingpage";

export function hostsLines(hostname, ipv4 = "127.0.0.1", ipv6 = "::1") {
  return [
    `${ipv4} ${hostname} ${MARKER}`,
    `${ipv6} ${hostname} ${MARKER}`,
  ];
}

export function hasHostsEntry(content, hostname) {
  const needle = hostname.toLowerCase();
  return content.split(/\r?\n/).some((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return false;
    const parts = trimmed.split(/\s+/);
    return parts.slice(1).some((part) => part.toLowerCase() === needle);
  });
}

export function applyHostsEntry(content, hostname) {
  if (hasHostsEntry(content, hostname)) return content;
  const body = content.endsWith("\n") || content.length === 0 ? content : `${content}\n`;
  return `${body}${hostsLines(hostname).join("\n")}\n`;
}

export function removeHostsEntry(content, hostname) {
  const needle = hostname.toLowerCase();
  const lines = content.split(/\r?\n/);
  const kept = lines.filter((line) => {
    const trimmed = line.trim();
    if (trimmed.includes(MARKER)) return false;
    if (!trimmed || trimmed.startsWith("#")) return true;
    const parts = trimmed.split(/\s+/);
    return !parts.slice(1).some((part) => part.toLowerCase() === needle);
  });
  while (kept.length && kept[kept.length - 1] === "") kept.pop();
  return kept.length ? `${kept.join("\n")}\n` : "";
}
