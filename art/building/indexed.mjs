// 색을 255개 이하로 줄이고 색표가 있는 PNG로 저장한다. 건물과 프롤로그의 build.mjs 가 함께 쓴다.
import zlib from 'node:zlib';

export const LIN = Float64Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
export const enc = (/** @type {number} */ v) => { const c = Math.min(1, Math.max(0, v)); return Math.round((c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055) * 255); };
/** 색을 255개 이하로: OKLab 에서 k-평균. 무작위가 없어 언제나 같은 결과가 나온다 */
export const quantize = (/** @type {Uint8Array} */ d) => {
  const count = new Map(); for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { const c = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; count.set(c, (count.get(c) ?? 0) + 1); }
  const lab = (c) => { const r = LIN[c >> 16], g = LIN[(c >> 8) & 255], b = LIN[c & 255], l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0514 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b); return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]; };
  const colors = [...count.keys()].sort((a, b) => a - b); if (colors.length <= 255) return new Map(colors.map((c) => [c, c]));
  // 비슷한 색은 먼저 묶어 센다
  const bins = new Map(); for (const c of colors) { const p = lab(c), key = p.map((v, i) => Math.round(v * [90, 130, 130][i])).join(), n = Math.sqrt(count.get(c)), b = bins.get(key) ?? { s: [0, 0, 0], n: 0 }; p.forEach((v, i) => { b.s[i] += v * n; }); b.n += n; bins.set(key, b); }
  const pts = [...bins.values()].map((b) => ({ p: b.s.map((v) => v / b.n), n: b.n })), dist = (a, b) => (a[0] - b[0]) ** 2 + 1.6 * (a[1] - b[1]) ** 2 + 1.6 * (a[2] - b[2]) ** 2;
  let boxes = [pts]; while (boxes.length < 255) { let best = -1, bs = 0, ax = 0; boxes.forEach((q, i) => { if (q.length < 2) return; for (let a = 0; a < 3; a++) { let n = 0, m = 0, v = 0; for (const t of q) { n += t.n; m += t.p[a] * t.n; } m /= n; for (const t of q) v += (t.p[a] - m) ** 2 * t.n; if (v > bs) { bs = v; best = i; ax = a; } } }); if (best < 0) break; const q = boxes[best]; let n = 0, m = 0; for (const t of q) { n += t.n; m += t.p[ax] * t.n; } m /= n; boxes.splice(best, 1, q.filter((t) => t.p[ax] <= m), q.filter((t) => t.p[ax] > m)); }
  let cs = boxes.filter((q) => q.length).map((q) => { const s = [0, 0, 0]; let n = 0; for (const t of q) { n += t.n; t.p.forEach((v, i) => { s[i] += v * t.n; }); } return s.map((v) => v / n); });
  const near = (p) => { let b = 0, bd = Infinity; for (let i = 0; i < cs.length; i++) { const v = dist(p, cs[i]); if (v < bd) { bd = v; b = i; } } return b; };
  for (let r = 0; r < 8; r++) { const s = cs.map(() => [0, 0, 0, 0]); for (const t of pts) { const q = s[near(t.p)]; t.p.forEach((v, i) => { q[i] += v * t.n; }); q[3] += t.n; } cs = cs.map((c, i) => (s[i][3] ? s[i].slice(0, 3).map((v) => v / s[i][3]) : c)); }
  const rgb = cs.map(([L, A, B]) => { const l = (L + 0.3963 * A + 0.2158 * B) ** 3, m = (L - 0.1056 * A - 0.0639 * B) ** 3, s = (L - 0.0895 * A - 1.2915 * B) ** 3; return (enc(4.0767 * l - 3.3077 * m + 0.231 * s) << 16) | (enc(-1.2684 * l + 2.6098 * m - 0.3413 * s) << 8) | enc(-0.0042 * l - 0.7034 * m + 1.7076 * s); });
  return new Map(colors.map((c) => [c, rgb[near(lab(c))]]));
};
export const encodeIndexed = ({ w, h, d }) => {
  const index = new Map([[-1, 0]]), rows = Buffer.alloc((w + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, c = d[i + 3] ? (d[i] << 16) | (d[i + 1] << 8) | d[i + 2] : -1; if (!index.has(c)) { if (index.size === 256) throw new Error('색이 너무 많다'); index.set(c, index.size); } rows[y * (w + 1) + 1 + x] = index.get(c); }
  const chunk = (type, body) => { const out = Buffer.alloc(body.length + 12); out.writeUInt32BE(body.length, 0); out.write(type, 4, 'latin1'); body.copy(out, 8); out.writeUInt32BE(zlib.crc32(out.subarray(4, body.length + 8)), body.length + 8); return out; };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 3, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', Buffer.from([...index.keys()].flatMap((c) => (c < 0 ? [0, 0, 0] : [c >> 16, (c >> 8) & 255, c & 255])))), chunk('tRNS', Buffer.from([0])), chunk('IDAT', zlib.deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
};

/** 그림의 색을 quantize 가 고른 색으로 바꾼다 */
export const recolor = (/** @type {Uint8Array} */ d) => { const map = quantize(d); for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { const c = map.get((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]); d[i] = c >> 16; d[i + 1] = (c >> 8) & 255; d[i + 2] = c & 255; } };
