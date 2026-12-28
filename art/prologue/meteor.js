// @ts-check
// 뉴스 영상 1: 밤 도시 위로 떨어지는 파편들. 16장, 2초에 한 바퀴.
import { hash2 } from './kit.js';
import { Plate, Mask, noise, poly, clamp, lerp, dither, W, H } from './paint.js';

export const METEOR_FRAMES = 16;
const FIRE = [0xfffbe6, 0xffe9a0, 0xffc254, 0xf98c2c, 0xd4551e, 0x96341e, 0x5c2624, 0x3a2430];
/** 파편: 처음 보이는 때(0~1), 하늘을 지나는 동안의 길이, 시작점, 떨어지는 자리, 머리 크기, 꼬리 길이, 앞뒤 순서 */
const FALLS = [
  { t: 0.0, len: 0.56, from: [452, -30], to: [196, 176], r: 5.2, tail: 150, near: 1 },
  { t: 0.34, len: 0.5, from: [300, -30], to: [92, 168], r: 3.1, tail: 100, near: 0 },
  { t: 0.62, len: 0.44, from: [520, 24], to: [352, 164], r: 3.4, tail: 96, near: 0 },
  { t: 0.16, len: 0.4, from: [410, 8], to: [286, 160], r: 1.7, tail: 60, near: 0 },
  { t: 0.78, len: 0.42, from: [240, 0], to: [134, 164], r: 1.6, tail: 56, near: 0 },
  { t: 0.5, len: 0.36, from: [500, 60], to: [420, 160], r: 1.5, tail: 48, near: 0 },
];
const ease = (u) => u ** 1.12;

const fragment = (g, a, u, f) => {
  const [x0, y0] = a.from, [x1, y1] = a.to, l = Math.hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / l, dy = (y1 - y0) / l, hx = lerp(x0, x1, ease(u)), hy = lerp(y0, y1, ease(u));
  g.glow(hx, hy, a.r * 13, a.r * 12, 0xff8a3a, 0.42, { steps: 8, pow: 2 });
  for (let s = a.tail; s > 0; s -= 0.5) { // 꼬리: 멀수록 넓게 흐트러진 연기, 가까울수록 불
    const k = s / a.tail, n = noise(s * 0.09 + f * 1.7, a.r * 9, 31) - 0.5, wide = a.r * (0.85 * (1 - k) ** 0.6 + (k > 0.3 ? k * 0.5 : 0)), off = n * a.r * 2.2 * k, cx = hx - dx * s - dy * off, cy = hy - dy * s + dx * off;
    for (let q = -Math.ceil(wide); q <= wide; q++) { const e = Math.abs(q) / (wide + 0.3), X = Math.round(cx - dy * q), Y = Math.round(cy + dx * q), heat = k * 6.2 + e * 2.2 + (dither(X, Y) - 0.5) * 1.1, fade = clamp((1 - k) * 2.1); if (heat > 6.6) { if (dither(X, Y) < fade * 0.55) g.px(X, Y, 0x4a3a48, 0.42); } else if (fade > dither(X + 1, Y) * 0.6) g.px(X, Y, FIRE[clamp(Math.floor(heat), 0, 7)], heat > 4 ? 0.7 : 1); }
  }
  for (let q = 0; q < a.r * 4; q++) { const s = hash2(q, f, 41) * a.tail * 0.8, o = (hash2(q, f, 42) - 0.5) * a.r * 5 * (0.4 + s / a.tail); g.px(Math.round(hx - dx * s - dy * o), Math.round(hy - dy * s + dx * o), FIRE[2 + (q % 3)]); }
  g.fill(new Mask().oval(hx, hy, a.r, a.r * 0.92), 0xffe9a0); g.fill(new Mask().oval(hx + dx * a.r * 0.3, hy + dy * a.r * 0.3, a.r * 0.62, a.r * 0.58), 0xfffbe6);
  if (a.r > 3) { const m = poly([hx - a.r * 0.9, hy - a.r * 0.1, hx - a.r * 0.1, hy - a.r * 0.8, hx + a.r * 0.5, hy - a.r * 0.1, hx, hy + a.r * 0.7]); g.each(m, (x, y) => { if (dither(x, y) > 0.45) g.px(x, y, 0xd8702c, 0.65); }); } // 타는 돌의 거친 면
};

/** 한 겹의 건물. 지붕 모양과 창은 자리마다 정해진 난수로 만든다 */
const city = (g, o) => {
  for (let x = o.x0 ?? -6, i = 0; x < (o.x1 ?? W); i++) {
    const w = Math.round(lerp(o.w[0], o.w[1], hash2(i, 1, o.seed))), h = Math.round(lerp(o.h[0], o.h[1], hash2(i, 2, o.seed) ** 1.5)), y = o.base - h, side = Math.round(w * 0.28);
    g.rect(x, y, w, H - y, o.body); g.rect(x, y, side, H - y, o.shade); g.rect(x, y, w, 1, o.edge); g.rect(x + w - 1, y, 1, Math.min(H - y, h + 30), o.edge);
    const k = hash2(i, 3, o.seed); if (k > 0.45) { g.rect(x + 4, y - 4, Math.round(w * 0.35), 4, o.shade); g.rect(x + 4, y - 4, Math.round(w * 0.35), 1, o.edge); } if (k > 0.72) { g.rect(x + (w >> 1), y - 14, 1, 14, o.shade); g.rect(x + (w >> 1) - 1, y - 11, 3, 1, o.shade); } if (k < 0.2) { g.rect(x + w - 10, y - 6, 6, 5, o.shade); g.rect(x + w - 11, y - 7, 8, 1, o.edge); }
    const [ww, wh, px, py] = o.win; for (let Y = y + 4; Y < o.base + 60; Y += py) for (let X = x + 3, c = 0; X < x + w - ww - 1; X += px, c++) { const r = hash2(X, Y, o.seed + 9), lit = r > o.lit; g.rect(X, Y, ww, wh, lit ? [0xe8b45c, 0xf4d48c, 0xa8c4c8][Math.floor(r * 997) % 3] : o.pane, lit ? o.dim ?? 1 : 1); if (lit && wh > 2) g.rect(X, Y + wh - 1, ww, 1, 0x9c6430, 0.6); }
    x += w + (hash2(i, 4, o.seed) > 0.6 ? 3 : 0);
  }
};

export const meteor = (p, f) => {
  const g = new Plate(), T = f / METEOR_FRAMES, wrap = (v) => ((v % 1) + 1) % 1;
  g.gradient(0, 0, W, 178, [0x050814, 0x080d1d, 0x0c1328, 0x111a34, 0x192240, 0x262a4a, 0x3a3150, 0x573a4e, 0x7c4a46, 0xa4603c]);
  for (let k = 0; k < 130; k++) { const x = Math.floor(hash2(k, 1, 5) * W), y = Math.floor(hash2(k, 2, 5) ** 1.4 * 120), b = hash2(k, 3, 5), tw = (k % 5 === 0 && (f + k) % 8 < 3) ? 0.35 : 1; g.px(x, y, b > 0.85 ? 0xdfe8f4 : 0x8c9cc0, (b > 0.85 ? 0.95 : 0.5) * tw * (1 - y / 170)); }
  // 떨어진 자리의 불빛. 부딪힌 직후 잠깐 밝다
  const flash = FALLS.map((a) => { const d = wrap(T - a.t - a.len); return Math.max(0, 1 - d / 0.3) ** 1.5; }), pulse = 0.5 + 0.5 * Math.sin(T * Math.PI * 4);
  FALLS.forEach((a, i) => g.glow(a.to[0], 170, 60 + a.r * 24, 34 + a.r * 13, 0xff7a34, 0.2 + flash[i] * 0.55, { pow: 1.7, steps: 8 }));
  // 구름: 아래쪽이 불빛을 받는다
  const puff = (x, y) => noise(x / 66 + 3, y / 15, 77) - 0.5 + 0.1 - Math.abs(y - 92) / 420;
  for (let y = 0; y < 160; y++) for (let x = 0; x < W; x++) {
    const n = puff(x, y); if (n < 0.1 + (dither(x, y) - 0.5) * 0.04) continue;
    const rim = clamp(1 - (puff(x, y + 4) - 0.06) * 9), low = clamp((y - 30) / 110), hot = FALLS.reduce((s, a, i) => s + flash[i] * Math.max(0, 1 - Math.abs(x - a.to[0]) / 130), 0);
    const warm = rim * (0.12 + low * 0.62) + low * 0.24 + hot * 0.25 * low - clamp((n - 0.14) * 1.6) * 0.3, i = clamp(Math.floor(warm * 6 + dither(x, y) * 0.8), 0, 6); g.px(x, y, [0x0e1428, 0x171c34, 0x26243e, 0x432e46, 0x6a3e46, 0x945442, 0xbe7646][i], 0.88);
  }
  // 앞서 떨어진 파편들이 남긴 옅은 연기 줄
  for (const [x0, y0, x1, y1, w] of [[352, 30, 238, 168, 3], [170, 44, 58, 166, 2.4], [470, 70, 398, 168, 2]]) for (let s = 0; s < 1; s += 0.003) { const o = (noise(s * 9, x0, 12) - 0.5) * 12 * (1 - s), r = w * (1.5 - s * 0.7); for (let q = -r; q <= r; q++) { const X = Math.round(lerp(x0, x1, s) + o + q), Y = Math.round(lerp(y0, y1, s) + q * 0.3); if (noise(X / 9, Y / 9, 14) + s * 0.25 > 0.45 + Math.abs(q) / r * 0.2) g.px(X, Y, s > 0.75 ? 0x8a5248 : s > 0.4 ? 0x4c3c54 : 0x2a2c44, 0.6); } }
  // 산줄기
  for (let x = 0; x < W; x++) { const y = Math.round(160 - noise(x / 60, 4, 8) * 34); g.rect(x, y, 1, H - y, 0x2a2238); if (dither(x, y) > 0.4) g.px(x, y, 0x6c4048); }
  const falls = (near) => FALLS.forEach((a) => { if (a.near !== near) return; const u = wrap(T - a.t) / a.len; if (u < 1) fragment(g, a, u, f); });
  falls(0);
  city(g, { seed: 21, base: 178, w: [12, 26], h: [10, 40], body: 0x282338, shade: 0x201d30, edge: 0x69434a, pane: 0x30293e, win: [1, 1, 3, 3], lit: 0.86, dim: 0.75 });
  // 불타는 자리에서 오르는 연기
  FALLS.forEach((a, i) => { if (a.r < 2) return; const X = a.to[0] + 4; for (let y = 0; y < 74; y++) { const w = 3 + y * 0.24 * (a.r / 4), sway = Math.sin(y / 11 - T * Math.PI * 2 + i) * y * 0.06 + y * 0.22; for (let q = -w; q <= w; q++) { const x = Math.round(X + sway + q), Y = 170 - y, d = noise(x / 7, Y / 8, 60 + i); if (d * (1 - (q / w) ** 2) * (1 - y / 74) > 0.1 + dither(x, Y) * 0.12) g.px(x, Y, y < 14 ? 0x8c4a38 : y < 28 ? 0x523446 : 0x32293f, 0.7); } } });
  falls(1);
  city(g, { seed: 34, base: 200, w: [20, 40], h: [20, 58], body: 0x1a1a2c, shade: 0x131424, edge: 0x4c3444, pane: 0x222338, win: [2, 2, 4, 4], lit: 0.8, dim: 0.9 });
  FALLS.forEach((a, i) => { if (a.r > 2) g.glow(a.to[0], 178, 40 + a.r * 14, 22 + a.r * 8, 0xffa04a, 0.16 + flash[i] * 0.8 + pulse * 0.05, { pow: 1.5, steps: 7, mul: 0.35 }); });
  // 부딪힌 순간 튀는 불티
  FALLS.forEach((a, i) => { const d = wrap(T - a.t - a.len); if (d > 0.26 || a.r < 2) return; for (let q = 0; q < a.r * 6; q++) { const an = -Math.PI * hash2(q, i, 3), v = (30 + hash2(q, i, 4) * 60) * (a.r / 4), x = a.to[0] + Math.cos(an) * v * d * 2, y = 170 + Math.sin(an) * v * d * 3 + d * d * 420; g.px(Math.round(x), Math.round(y), FIRE[clamp(1 + Math.floor(d * 16), 0, 5)]); } });
  city(g, { seed: 58, base: 236, w: [34, 62], h: [22, 64], body: 0x10111f, shade: 0x0b0c18, edge: 0x35293a, pane: 0x181a2c, win: [3, 3, 7, 7], lit: 0.83 });
  // 화면 양옆을 잡아 주는 가까운 아파트
  for (const [x, w, y, s] of [[-10, 62, 74, 1], [436, 60, 92, 0]]) { g.rect(x, y, w, H - y, 0x0c0d1a); g.rect(s ? x + w - 9 : x, y, 9, H - y, 0x15131f); g.rect(x, y, w, 2, 0x2e2636); g.rect(s ? x + w - 1 : x, y, 1, H - y, 0x7c4a40); g.rect(x + 16, y - 11, 22, 11, 0x0c0d1a); g.rect(x + 16, y - 11, 22, 1, 0x3c2c38); for (let j = 0; j < 13; j++) { const Y = y + 9 + j * 14; g.rect(x, Y + 10, w, 1, 0x171624); for (let i = 0; i < 4; i++) { const X = x + 5 + i * 13 + (s ? 0 : 8), r = hash2(i, j, 90 + x), lit = r > 0.74; g.rect(X, Y, 9, 7, lit ? 0xd89c50 : 0x191b2c); if (lit) { g.rect(X, Y, 9, 2, 0xf0c47c); g.rect(X + 1 + (i % 3) * 2, Y + 3, 2, 4, 0x4c3024); } g.rect(X + 4, Y, 1, 7, 0x0c0d1a); } } }
  g.screen(); g.blit(p);
};
