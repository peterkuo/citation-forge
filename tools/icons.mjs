// Original minimalist citation-quote/bookmark icon for Citation Forge.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function insideRoundRect(u, v, x0, y0, x1, y1, r) {
  const cx = Math.max(x0 + r, Math.min(x1 - r, u));
  const cy = Math.max(y0 + r, Math.min(y1 - r, v));
  return (u - cx) * (u - cx) + (v - cy) * (v - cy) <= r * r;
}

function isGlyph(u, v) {
  // Paper card outline (warm ivory) with crisp double quote mark inside.
  const card = insideRoundRect(u, v, 0.21, 0.14, 0.79, 0.86, 0.08);
  const inner = insideRoundRect(u, v, 0.265, 0.195, 0.735, 0.805, 0.045);
  if (card && !inner) return 1;

  // Stylized double-quote marks (two clean geometric blocks with curved tails)
  const q1Head = (u - 0.425) ** 2 + (v - 0.41) ** 2 <= 0.062 ** 2;
  const q1Tail = u >= 0.405 && u <= 0.487 && v >= 0.41 && v <= 0.505 && (u - 0.365) ** 2 + (v - 0.415) ** 2 <= 0.123 ** 2;
  const q2Head = (u - 0.585) ** 2 + (v - 0.41) ** 2 <= 0.062 ** 2;
  const q2Tail = u >= 0.565 && u <= 0.647 && v >= 0.41 && v <= 0.505 && (u - 0.525) ** 2 + (v - 0.415) ** 2 <= 0.123 ** 2;
  if (q1Head || q1Tail || q2Head || q2Tail) return 2;

  // Two clean citation rule lines at the bottom of the card
  const line1 = u >= 0.34 && u <= 0.66 && v >= 0.60 && v <= 0.645;
  const line2 = u >= 0.34 && u <= 0.57 && v >= 0.69 && v <= 0.735;
  if (line1 || line2) return 1;
  return 0;
}

mkdirSync('icons', { recursive: true });
const bg = [0x26, 0x46, 0x53];
const ivory = [0xf6, 0xf4, 0xee];
const accent = [0xe9, 0xc4, 0x6a];

for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const samples = 2;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let r = 0, g = 0, b = 0;
      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const u = (x + (sx + 0.5) / samples) / n;
          const v = (y + (sy + 0.5) / samples) / n;
          const hit = isGlyph(u, v);
          const col = hit === 2 ? accent : hit === 1 ? ivory : bg;
          r += col[0]; g += col[1]; b += col[2];
        }
      }
      const div = samples * samples;
      const idx = y * (n * 3 + 1) + 1 + x * 3;
      data[idx] = Math.round(r / div);
      data[idx + 1] = Math.round(g / div);
      data[idx + 2] = Math.round(b / div);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
