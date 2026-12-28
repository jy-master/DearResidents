// @ts-check
// 건물 조각이 함께 쓰는 재질 색, 빛 상태, 그리기 도우미. 색은 빛을 받기 전의 재질 색이고 빛은 엔진이 계산한다.
import { rampFrom, shapeRect, shapePoly, shapeEllipse, formFlat, formPlane, formRound, formBevel, formRidged, patternOf, paintSurface, hexToLinear, hash2 } from './engine/pixelcore.js';

export { shapeRect, shapePoly, shapeEllipse, formFlat, formPlane, formRound, formBevel, formRidged, patternOf, paintSurface, hash2, hexToLinear, rampFrom };

/** 배치 수치. 게임의 src/ui/building/layout.ts 와 같아야 한다(build.mjs 가 만든 크기를 게임 테스트가 검사한다). */
export const CELL_W = 372, CELL_H = 120, SLAB = 10, SIDE = 4, PART = 8;
/** 방 안의 세로 기준선(칸 위쪽에서 px). 뒷벽 아래끝 / 벽에 붙은 가구 / 소파·침대 / 사람 발 / 앞줄 가구 / 바닥 앞끝 */
export const BACK = 82, ROW = 88, MID = 93, WALK = 101, FORE = 108, FRONT = CELL_H - SLAB;
/** 문 위쪽 끝: 칸막이벽은 여기까지 내려오고 그 아래는 지나다니는 문 자리다 */
export const LINTEL = 30;

const r8 = (/** @type {number[]} */ ...c) => rampFrom(c, 8);
export const CONC = r8(0x25272c, 0x54565a, 0x8a8984, 0xc6c1b2);
export const PLASTER = r8(0x4a4844, 0x85817a, 0xb9b4a8, 0xe6e0d0);
export const WHITE = r8(0x5c6064, 0x9a9e9e, 0xd0d0c8, 0xf6f2e6);
export const WOOD = r8(0x2a1a14, 0x5e3c28, 0x92643f, 0xcc9c68);
export const DARKWOOD = r8(0x1a100e, 0x3a221a, 0x603a28, 0x8e5e3e);
export const PINE = r8(0x5a4028, 0x9c7448, 0xcca672, 0xecd2a4);
export const METAL = r8(0x1e2228, 0x565e66, 0x969ea0, 0xdedfd6);
export const BLACK = r8(0x0a0b0e, 0x1c1f24, 0x363a40, 0x6a6e72);
export const CLOTH = r8(0x54524e, 0x98948a, 0xc8c4b6, 0xf2ecda);
export const RED = r8(0x3c1214, 0x7c2a26, 0xb44a3a, 0xe08c68);
export const BLUE = r8(0x121e34, 0x2c4a70, 0x54809e, 0xa0c0c8);
export const GREEN = r8(0x142018, 0x2e4c30, 0x5a7e4a, 0x9cb478);
export const YELLOW = r8(0x5a3a10, 0xa87422, 0xdcac40, 0xf8e08c);
export const PINK = r8(0x5a2c38, 0xa05c68, 0xd49494, 0xf4ccc0);
export const PURPLE = r8(0x241c34, 0x4a3e62, 0x786a90, 0xb4a6bc);
export const RUBBER = r8(0x101114, 0x25272b, 0x404246, 0x66686a);
export const TERRA = r8(0x3a1c14, 0x7c4028, 0xb06844, 0xdc9c70);
export const RUST = r8(0x1c1412, 0x4a2c20, 0x7c4c30, 0xa87a50);
export const GLASS = r8(0x141d2a, 0x2c3e50, 0x587080, 0xa2b8bc);
/** 감염을 일으키는 검은 액체. 끝 색은 젖은 윤기 */
export const OOZE = [0x06080c, 0x0c1117, 0x182129, 0x3a4c54];

/** 두 색을 섞는다: 무늬의 대비를 한 단계보다 약하게 줄 때 쓴다 */
export const mix = (/** @type {number} */ a, /** @type {number} */ b, k = 0.5) => [16, 8, 0].reduce((v, n) => v | (Math.round(((a >> n) & 255) * (1 - k) + ((b >> n) & 255) * k) << n), 0);

/** 그림판 하나: 층과 난수 씨, 지금 빛 상태, 등(燈) 목록 */
export class Pen {
  /** phase: 창밖이 아침(morning), 밤(night), 정전된 밤(blackout) 중 무엇인지. 실내의 빛은 시간대와 상관없이 같아 창 자리만 달라진다. @param {any} L @param {string} light lit | unlit | dark @param {number} seed */
  constructor(L, light, seed) { this.L = L; this.light = light; this.phase = 'morning'; this.seed = seed; /** @type {any[]} */ this.lamps = []; this.backOnly = false; this.ajar = 0; L.brush({ ztest: false }); }  // 깊이와 상관없이 나중에 칠한 것이 위에 온다
  /** ajar: 현관문이 열린 정도. 0 닫힘, 1 반쯤, 2 활짝 */
  get morning() { return this.phase === 'morning'; }
  get on() { return this.light === 'lit'; }
  /** 사람 앞에 오는 앞줄 가구. 뒤만 그리는 렌더에서는 빼고, build.mjs 가 두 렌더의 차이로 앞 층을 떼어 낸다 */
  fore(/** @type {() => void} */ draw) { if (!this.backOnly) draw(); }

  /** 면 하나: 모서리가 살짝 꺾인 판 */
  box(x, y, w, h, ramp, body, o = {}) { const s = shapeRect(x, y, w, h); this.shape(s, ramp, body, { form: o.form ?? (o.bevel === 0 ? formFlat() : formBevel(s, { width: o.bevel ?? 1 })), ...o }); }
  shape(s, ramp, body, o = {}) { paintSurface(this.L, s, o.form ?? formFlat(), { ramp, body, pattern: o.pattern ?? null, wear: o.wear ?? 0, occ: 0, seed: this.seed + s.x * 7 + s.y, emis: o.emis ?? 0 }, { z: o.z ?? 0.5 }); }
  poly(pts, ramp, body, o = {}) { this.shape(shapePoly(pts), ramp, body, o); }
  oval(cx, cy, rx, ry, ramp, body, o = {}) { this.shape(shapeEllipse(cx, cy, rx, ry), ramp, body, { form: formRound({ of: 'sphere', box: [cx - rx, cy - ry, rx * 2, ry * 2] }), ...o }); }
  tube(x, y, w, h, ramp, body, o = {}) { this.shape(shapeRect(x, y, w, h), ramp, body, { form: formRound({ of: w > h && !o.up ? 'cylinderX' : 'cylinder', box: [x, y, w, h] }), ...o }); }
  /** 납작한 색 한 조각 */
  px(x, y, w, h, c, o = {}) { if (w <= 0 || h <= 0) return; this.L.brush({ z: o.z ?? 0.48, occ: 0, emis: o.emis ?? 0, nx: o.nx ?? 0, ny: o.ny ?? 0 }); this.L.rect(x, y, w, h, c); this.L.brush({ nx: 0, ny: 0, emis: 0 }); }
  /** 창밖 풍경처럼 실내 조명을 받지 않고 제 색 그대로 보이는 조각 */
  view(x, y, w, h, c) { if (w <= 0 || h <= 0) return; this.L.brush({ z: 0.48, occ: 0, emis: 0, nx: 0, ny: 0, mat: { unlit: true } }); this.L.rect(x, y, w, h, c); this.L.brush({ mat: null }); }
  line(x0, y0, x1, y1, c, o = {}) { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)); for (let i = 0; i <= n; i++) { const x = Math.round(x0 + ((x1 - x0) * i) / n); if (!o.box || (x >= o.box[0] && x < o.box[1])) this.px(x, Math.round(y0 + ((y1 - y0) * i) / n), 1, o.t ?? 1, c, o); } }
  /** 이미 칠한 자리를 한 단계 눌러 닿은 그늘을 만든다 */
  shade(x, y, w, h, k = 0.72) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (this.L.has(i, j)) { const c = this.L.colorAt(i, j); this.L.tint(i, j, (Math.round((c >> 16) * k) << 16) | (Math.round(((c >> 8) & 255) * k) << 8) | Math.round((c & 255) * k)); } }
  rnd(a, b = 0) { return hash2(a, b, this.seed); }
  /** 등 하나를 켠다(lit 일 때만). always 면 언제나 */
  lamp(x, y, color, intensity, radius, { always = false, ...o } = {}) { if (this.on || always) this.lamps.push({ x, y, color: hexToLinear(color), intensity, radius, kind: 'point', soft: true, ...o }); }
}

/** 빛 상태마다의 바탕빛. 창으로 드는 빛은 조각이 lamp 로 따로 준다 */
export const AMBIENT = {
  lit: { near: [0.2, 0.185, 0.2], sun: 0.16, sunColor: 0xffd9a8 },
  unlit: { near: [0.15, 0.175, 0.225], sun: 0.14, sunColor: 0xb8ccdc },
  dark: { near: [0.062, 0.08, 0.124], sun: 0.1, sunColor: 0x8caad0 },
};

/** 창밖 풍경. 색은 바깥 배경(building.js 의 backdrop)과 같은 계열이라 시간대가 바뀌면 함께 바뀐다 */
export const OUTLOOK = {
  morning: { sky: [0x6d8c9c, 0x93a8a4, 0xd0c09a, 0xeeb478], far: 0xb08e90, near: 0x7a7888, pane: 0x92909c, lamp: 0xf4c078, lit: 0.95, glare: 0xdcd8c0 },
  night: { sky: [0x101a30, 0x18253f, 0x283452, 0x433f60], far: 0x2c2e48, near: 0x151c2e, pane: 0x222b44, lamp: 0xd89848, lit: 0.84, glare: 0x3a4a6c },
  blackout: { sky: [0x0c1424, 0x131e34, 0x1c2a42, 0x283850], far: 0x1c2638, near: 0x0e1522, pane: 0x182234, lamp: 0, lit: 2, glare: 0x2c3c58 },
};
/** x~x+w, y~y+h 유리 너머의 하늘과 두 겹의 동. roofs: [왼쪽(비율), 지붕 높이(비율), 너비(비율), 가까운 동인지] */
export const outlook = (p, x, y, w, h, roofs) => {
  const o = OUTLOOK[p.phase];
  for (let j = 0; j < h; j++) { const u = (j / h) * 3.999, i = Math.floor(u); for (let q = 0; q < w; q++) p.view(x + q, y + j, 1, 1, o.sky[Math.min(3, i + (u - i > 0.7 && (q + j) % 2 ? 1 : 0))]); }
  if (!p.morning) for (let k = 0; k < (w * h) / (p.phase === 'blackout' ? 110 : 220); k++) p.view(x + Math.floor(hash2(k, x, 21) * w), y + Math.floor(hash2(k, y, 22) * h * 0.4), 1, 1, 0x8c98b0);
  for (const [u, v, k, close] of roofs) {
    const X = x + Math.round(w * u), Y = y + Math.round(h * v), W = Math.min(Math.round(w * k), x + w - X), body = close ? o.near : o.far; p.view(X, Y, W, y + h - Y, body);
    for (let j = Y + 2; j < y + h - 1; j += 4) for (let i = X + 1; i < X + W - 1; i += 3) p.view(i, j, 2, 2, hash2(i, j, 5) > o.lit ? o.lamp : close ? o.pane : mix(o.far, o.near, 0.3));
  }
  return o;
};
