#!/usr/bin/env node
import { deflateSync } from "node:zlib";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

function crc32(buf) {
  let c = ~0;
  for (const b of buf) {
    c ^= b;
    for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const t = Buffer.from(type);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, crc]);
}

function rgbaPng(width, height, paint) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const row = y * (width * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = paint(x, y);
      const o = row + 1 + x * 4;
      raw[o] = r;
      raw[o + 1] = g;
      raw[o + 2] = b;
      raw[o + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function inRoundRect(x, y, left, top, size, radius) {
  const rx = Math.max(left, Math.min(x, left + size));
  const ry = Math.max(top, Math.min(y, top + size));
  const dx = Math.abs(x - rx);
  const dy = Math.abs(y - ry);
  if (x >= left + radius && x <= left + size - radius && y >= top && y <= top + size) return true;
  if (y >= top + radius && y <= top + size - radius && x >= left && x <= left + size) return true;
  const cx = x < left + radius ? left + radius : left + size - radius;
  const cy = y < top + radius ? top + radius : top + size - radius;
  return (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2 && dx <= radius && dy <= radius;
}

const size = 32;
const png = rgbaPng(size, size, (x, y) => {
  const cells = [
    [4, 4],
    [18, 4],
    [4, 18],
    [18, 18],
  ];
  const hit = cells.some(([cx, cy]) => inRoundRect(x, y, cx, cy, 10, 2.5));
  return hit ? [255, 255, 255, 230] : [0, 0, 0, 0];
});

const out = fileURLToPath(new URL("./tray.png", import.meta.url));
await writeFile(out, png);
console.log(out);
