// @ts-check
// 프롤로그 그림의 붓. 색을 실수로 쌓아 두는 판(Plate)에 그린 뒤 픽셀코어의 면에 제 색 그대로 옮긴다.
// 번지는 빛과 면의 명암은 모두 몇 단계로 끊고 경계만 4x4 무늬로 섞어, 확대해도 도트가 또렷하다.
import { hash2 } from './kit.js';

export const W = 480, H = 270;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const dither = (/** @type {number} */ x, /** @type {number} */ y) => BAYER[(y & 3) * 4 + (x & 3)];
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
/** 값 하나를 n 단계로 끊는다 */
const band = (v, n, x, y) => Math.floor(clamp(v) * n + dither(x, y)) / n;

/** 매끈한 덩어리 무늬(구름, 연기). 값은 0~1 */
export const noise = (x, y, seed = 1) => {
  const at = (X, Y) => { const i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return lerp(lerp(hash2(i, j, seed), hash2(i + 1, j, seed), s), lerp(hash2(i, j + 1, seed), hash2(i + 1, j + 1, seed), s), t); };
  return at(x, y) * 0.55 + at(x * 2.1 + 7, y * 2.1 + 3) * 0.29 + at(x * 4.3 + 1, y * 4.3 + 9) * 0.16;
};

/** 꼭짓점을 둥글려 자연스러운 외곽선으로 바꾼다. pts: [x, y, x, y, …] */
export const curve = (pts, times = 2) => {
  let q = pts; for (let r = 0; r < times; r++) { const o = []; for (let i = 0; i < q.length; i += 2) { const a = q[i], b = q[i + 1], c = q[(i + 2) % q.length], d = q[(i + 3) % q.length]; o.push(a * 0.75 + c * 0.25, b * 0.75 + d * 0.25, a * 0.25 + c * 0.75, b * 0.25 + d * 0.75); } q = o; } return q;
};
/** 도형 하나가 차지하는 자리 */
export class Mask {
  constructor() { this.d = new Uint8Array(W * H); this.b = [W, H, 0, 0]; }
  has(x, y) { return x >= 0 && y >= 0 && x < W && y < H && this.d[y * W + x] === 1; }
  add(x, y) { if (x < 0 || y < 0 || x >= W || y >= H) return; this.d[y * W + x] = 1; const b = this.b; if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x >= b[2]) b[2] = x + 1; if (y >= b[3]) b[3] = y + 1; }
  poly(pts, smooth = 0) {
    const q = smooth ? curve(pts, smooth) : pts, n = q.length / 2; let y0 = H, y1 = 0; for (let i = 0; i < n; i++) { y0 = Math.min(y0, q[i * 2 + 1]); y1 = Math.max(y1, q[i * 2 + 1]); }
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H, Math.ceil(y1)); y++) { const c = y + 0.5, xs = []; for (let i = 0; i < n; i++) { const a = q[i * 2], b = q[i * 2 + 1], j = (i + 1) % n, e = q[j * 2], d = q[j * 2 + 1]; if (b <= c !== d <= c) xs.push(a + ((c - b) / (d - b)) * (e - a)); } xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.ceil(xs[i] - 0.5); x < xs[i + 1] - 0.5; x++) this.add(x, y); }
    return this;
  }
  oval(cx, cy, rx, ry) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) this.add(x, y); return this; }
  rect(x, y, w, h) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.add(i, j); return this; }
  /** 두 점을 잇는 팔다리. 굵기는 ra 에서 rb 로 변한다 */
  limb(ax, ay, bx, by, ra, rb = ra) { const m = Math.max(ra, rb) + 1, l = (bx - ax) ** 2 + (by - ay) ** 2 || 1; for (let y = Math.floor(Math.min(ay, by) - m); y <= Math.max(ay, by) + m; y++) for (let x = Math.floor(Math.min(ax, bx) - m); x <= Math.max(ax, bx) + m; x++) { const t = clamp(((x + 0.5 - ax) * (bx - ax) + (y + 0.5 - ay) * (by - ay)) / l), d = Math.hypot(x + 0.5 - lerp(ax, bx, t), y + 0.5 - lerp(ay, by, t)); if (d <= lerp(ra, rb, t)) this.add(x, y); } return this; }
}
export const poly = (/** @type {number[]} */ pts, smooth = 0) => new Mask().poly(pts, smooth);

export class Plate {
  constructor() { this.c = new Float32Array(W * H * 3); this.on = new Uint8Array(W * H); }
  px(x, y, color, a = 1) { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 3, c = this.c; if (!this.on[y * W + x]) { this.on[y * W + x] = 1; a = 1; } c[i] = lerp(c[i], color >> 16, a); c[i + 1] = lerp(c[i + 1], (color >> 8) & 255, a); c[i + 2] = lerp(c[i + 2], color & 255, a); }
  rect(x, y, w, h, color, a = 1) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(Math.round(x) + i, Math.round(y) + j, color, a); }
  line(x0, y0, x1, y1, color, t = 1, a = 1) { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)); for (let i = 0; i <= n; i++) this.rect(lerp(x0, x1, i / n), lerp(y0, y1, i / n), Math.abs(x1 - x0) < Math.abs(y1 - y0) ? t : 1, Math.abs(x1 - x0) < Math.abs(y1 - y0) ? 1 : t, color, a); }
  each(m, fn) { const [x0, y0, x1, y1] = m.b; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (m.d[y * W + x]) fn(x, y); }
  fill(m, color, a = 1) { this.each(m, (x, y) => this.px(x, y, color, a)); }
  /** 두께가 있는 면. 빛(lx, ly)을 보는 가장자리는 up 만큼 밝고 반대쪽은 down 만큼 어둡다. w: 밝은 띠의 폭 */
  form(m, ramp, { v = 3, lx = 1, ly = -0.3, w = 6, up = 2, down = 1, dw = w, dith = 0.5, fn = null } = {}) {
    const reach = (x, y, dx, dy, n) => { for (let i = 1; i <= n; i++) if (!m.has(Math.round(x + dx * i), Math.round(y + dy * i))) return (i - 1) / n; return 1; }, l = Math.hypot(lx, ly), dx = lx / l, dy = ly / l;
    this.each(m, (x, y) => { const k = v + up * (1 - reach(x, y, dx, dy, w)) - down * (1 - reach(x, y, -dx, -dy, dw)) + (fn ? fn(x, y) : 0); this.px(x, y, ramp[clamp(Math.floor(k + 0.5 + (dither(x, y) - 0.5) * dith), 0, ramp.length - 1)]); });
  }
  /** 뒤에서 드는 빛이 만드는 가는 테두리 */
  rim(m, lx, ly, w, color, a = 0.7) { this.each(m, (x, y) => { for (let i = 1; i <= w; i++) if (!m.has(Math.round(x + lx * i), Math.round(y + ly * i))) { this.px(x, y, color, a * (1 - (i - 1) / w)); return; } }); }
  /** 번지는 빛(더하기). mul 만큼은 원래 색에 비례해 밝아져 재질이 살아 있다 */
  glow(cx, cy, rx, ry, color, k, { steps = 7, pow = 1.6, mul = 0.5, clip = null } = {}) {
    const col = [color >> 16, (color >> 8) & 255, color & 255];
    for (let y = Math.max(0, Math.floor(cy - ry)); y < Math.min(H, cy + ry); y++) for (let x = Math.max(0, Math.floor(cx - rx)); x < Math.min(W, cx + rx); x++) {
      if (clip && !clip(x, y)) continue; const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry); if (d >= 1) continue; const f = band((1 - d) ** pow, steps, x, y) * k; if (f <= 0) continue;
      const i = (y * W + x) * 3; for (let n = 0; n < 3; n++) this.c[i + n] += col[n] * f * (1 - mul) + this.c[i + n] * (col[n] / 255) * f * mul * 4;
    }
  }
  /** 위아래로 옅어지는 안개 */
  fog(x0, y0, w, h, color, a0, a1, steps = 6) { for (let y = Math.max(0, y0); y < Math.min(H, y0 + h); y++) for (let x = Math.max(0, x0); x < Math.min(W, x0 + w); x++) { const a = band(lerp(a0, a1, (y - y0) / h), steps * 2, x, y); if (a > 0) this.px(x, y, color, a); } }
  /** 세로로 변하는 색띠. stops: [자리(0~1), 색] */
  gradient(x0, y0, w, h, ramp) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) this.px(x, y, ramp[Math.min(ramp.length - 1, Math.floor(((y - y0) / h) * (ramp.length - 1) + dither(x, y)))]); }
  /** 뉴스 화면: 한 줄 걸러 아주 조금 어둡게, 가장자리는 가라앉게 */
  screen(k = 0.93) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const e = Math.max(Math.abs(x - W / 2) / (W / 2), Math.abs(y - H / 2) / (H / 2)), s = (y & 1 ? k : 1) * (1 - band((e - 0.72) * 1.4, 5, x, y) * 0.55); for (let n = 0; n < 3; n++) this.c[(y * W + x) * 3 + n] *= s; } }
  /** 픽셀코어의 면에 옮긴다. 조명을 받지 않는 색이다 */
  blit(/** @type {any} */ p) { const L = p.L; L.brush({ z: 0.48, occ: 0, emis: 0, nx: 0, ny: 0, mat: { unlit: true } }); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (this.on[y * W + x]) { const i = (y * W + x) * 3, q = (n) => Math.round(clamp(this.c[i + n], 0, 255)); L.rect(x, y, 1, 1, (q(0) << 16) | (q(1) << 8) | q(2)); } L.brush({ mat: null }); }
}
