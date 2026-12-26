import { deflateSync } from 'node:zlib';
const T = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'ascii'); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
export function png(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1); }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
// a sprite's planes lit as at noon: the sky's and the ground's ambient by how far the surface faces up, the sun on what faces it, what glows added
const SUN = [-0.42, -0.3, 0.86], SUNC = [1.3, 1.25, 1.12], SKY = [0.46, 0.53, 0.68], GND = [0.44, 0.42, 0.38];
export function lit(g) {
  const o = new Uint8ClampedArray(g.w * g.h * 4);
  for (let i = 0; i < g.w * g.h; i++) {
    const a = g.col[i * 4 + 3]; if (!a) continue;
    let nx = g.nrm[i * 4] / 127.5 - 1, ny = g.nrm[i * 4 + 1] / 127.5 - 1, nz = g.nrm[i * 4 + 2] / 127.5 - 1; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const d = Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]) * 0.62, up = nz * 0.5 + 0.5;
    for (let c = 0; c < 3; c++) o[i * 4 + c] = g.col[i * 4 + c] * ((GND[c] + (SKY[c] - GND[c]) * up) * 0.95 + SUNC[c] * d) + (g.emi ? g.emi[i * 4 + c] * 0.6 : 0);
    o[i * 4 + 3] = a;
  }
  return o;
}
// a picture made s times bigger, pixel for pixel (the art is pixel art: no smoothing)
export function scale(rgba, w, h, s) {
  const o = new Uint8ClampedArray(w * s * h * s * 4);
  for (let y = 0; y < h * s; y++) for (let x = 0; x < w * s; x++) { const a = (((y / s) | 0) * w + ((x / s) | 0)) * 4, b = (y * w * s + x) * 4; o[b] = rgba[a]; o[b + 1] = rgba[a + 1]; o[b + 2] = rgba[a + 2]; o[b + 3] = rgba[a + 3]; }
  return o;
}
