// @ts-check
// 호실 내부: 공간(베란다, 거실, 주방과 현관, 화장실, 방)과 가구, 그리고 인테리어 여섯 벌.
// 크기는 1m = 31px. 사람 54, 문 64, 싱크대 27, 식탁 23, 침대 길이 60px.
import { outlook, BACK, FRONT, ROW, MID, WALK, FORE, LINTEL, CELL_W, CELL_H, SLAB, SIDE, PART, CONC, PLASTER, WHITE, WOOD, DARKWOOD, PINE, METAL, BLACK, CLOTH, RED, BLUE, GREEN, YELLOW, PINK, PURPLE, RUBBER, TERRA, RUST, GLASS,
  patternOf, formPlane, formRidged, formFlat, formRound, formBevel, shapePoly, rampFrom, hash2, mix } from './kit.js';

/** 평면: 왼쪽부터 놓이는 공간 [종류, 안쪽 폭, 앞 공간과 트임]. 게임의 src/data/unit-designs.ts 와 같다 */
export const PLANS = {
  a: [['veranda', 22], ['living', 108], ['kitchen', 98, true], ['bathroom', 42], ['room', 70]],
  b: [['room', 86], ['living', 114], ['kitchen', 100, true], ['bathroom', 48]],
};
const r8 = (/** @type {number[]} */ ...c) => rampFrom(c, 8);
export const PAPER = {
  cream: r8(0x5a4a38, 0x9c8462, 0xceb88c, 0xf0e0ba), sage: r8(0x36423a, 0x66765e, 0x9aa888, 0xced4b4), slate: r8(0x262e38, 0x4c5864, 0x7a8890, 0xb0bcbc),
  white: r8(0x5c5a58, 0x98948c, 0xcac6ba, 0xf2eee0), peach: r8(0x68463a, 0xac7c60, 0xdaae86, 0xf6d6b2), mustard: r8(0x4e4024, 0x866e3e, 0xb69a5e, 0xdac68e),
  sky: r8(0x344856, 0x607e8c, 0x94b0b6, 0xcadcd4), rose: r8(0x523438, 0x885e60, 0xb8908a, 0xdcbeb0), navy: r8(0x1a2234, 0x343f58, 0x59667e, 0x8c98a8),
};
export const FLOORS = { yellow: r8(0x422c14, 0x7e5a2c, 0xb2884a, 0xdcb87a), oak: r8(0x35221a, 0x6c4830, 0x9e724a, 0xceA676), ash: r8(0x423a32, 0x7c705e, 0xae9e84, 0xd8caac), dark: r8(0x1a100e, 0x3e281e, 0x644432, 0x92694c) };
const TILE = { teal: r8(0x24393e, 0x4a6c70, 0x82a29f, 0xc0d4cc), white: r8(0x4c5857, 0x869492, 0xbcc6c0, 0xeaeee2), pink: r8(0x523c42, 0x8c6c70, 0xbe9a98, 0xe6ccc2), blue: r8(0x243450, 0x4a6684, 0x82a0b6, 0xc4d6da) };

/** 공간마다의 자리(칸 안 좌표) */
export const spacesOf = (/** @type {'a' | 'b'} */ plan) => { let x = SIDE; return PLANS[plan].map(([kind, w, open], i) => { if (i && !open) x += PART; const at = { kind, x, w, open }; x += w; return at; }); };

// ---- 껍데기
export const wall = (p, x, w, ramp, body, kind) => {
  p.box(x, 0, w, BACK, ramp, body, { bevel: 0, z: 0.62, pattern: kind === 'stripe' ? null : patternOf('streaks', { cell: [16, 3], amount: 0.08 }) });
  if (kind === 'floral') for (let j = 0; j < 9; j++) for (let i = 0; i <= w / 11; i++) { const X = x + i * 11 + (j % 2) * 5 + 1, Y = 7 + j * 9; if (X + 5 <= x + w) { const a = mix(ramp[body], ramp[body - 1], 0.55), b = mix(ramp[body], ramp[body + 1], 0.6); p.px(X + 1, Y, 1, 3, b); p.px(X, Y + 1, 3, 1, b); p.px(X + 1, Y + 1, 1, 1, a); p.px(X + 2, Y + 3, 1, 1, a); p.px(X + 3, Y + 4, 1, 1, a); p.px(X + 1, Y + 4, 1, 1, a); } }
  if (kind === 'stripe') for (let i = 2; i < w; i += 8) { p.px(x + i, 3, 3, BACK - 3, mix(ramp[body], ramp[body + 1], 0.5)); p.px(x + i + 5, 3, 1, BACK - 3, mix(ramp[body], ramp[body - 1], 0.35)); }
  if (kind === 'panel') { p.box(x, BACK - 30, w, 30, WHITE, 4, { bevel: 0 }); p.px(x, BACK - 31, w, 1, WHITE[6]); for (let i = 7; i < w; i += 9) p.px(x + i, BACK - 29, 1, 27, WHITE[2]); }
  if (kind !== 'floral' && kind !== 'stripe') for (let k = 0; k < 3; k++) { const X = x + Math.floor(p.rnd(k, x) * (w - 12)), Y = 14 + Math.floor(p.rnd(k, x + 1) * 40); for (let j = 0; j < 5; j++) p.shade(X + j, Y + j * 2, 9 - j, 3, 0.95); }
};
/** 모서리 그늘: 천장 밑, 양쪽 벽 가까이, 바닥에 닿는 곳 */
const corners = (p, x, w) => { for (let i = 0; i < 9; i++) { const k = 0.7 + i * 0.033; p.shade(x + i, 3, 1, FRONT - 3, k); p.shade(x + w - 1 - i, 3, 1, FRONT - 3, k); } for (let j = 0; j < 5; j++) p.shade(x, 3 + j, w, 1, 0.78 + j * 0.045); };
export const trim = (p, x, w, ramp, body) => {
  p.px(x, 0, w, 2, WHITE[4], { ny: 0.5 }); p.px(x, 2, w, 1, ramp[2]);
  p.px(x, BACK - 5, w, 1, ramp[Math.min(7, body + 2)], { ny: -0.6 }); p.px(x, BACK - 4, w, 4, ramp[body]); p.px(x, BACK - 1, w, 1, ramp[body - 2]);
};
export const floor = (p, x, w, ramp, body, kind = 'plank') => {
  const h = FRONT - BACK; p.box(x, BACK, w, h, ramp, body, { z: 0.57, form: formPlane({ pitch: 52, origin: [x, BACK] }), pattern: kind === 'plank' ? null : kind === 'tile' ? null : patternOf('streaks', { cell: [22, 2], amount: 0.12 }) });
  const rows = [0, 3, 7, 12, 19, h]; // 앞으로 올수록 넓어지는 줄눈
  if (kind === 'plank') for (let r = 0; r < 5; r++) { const y0 = BACK + rows[r], y1 = BACK + rows[r + 1], len = 24 + r * 7; for (let i = -1; i <= w / len; i++) { const X = x + Math.round(i * len + p.rnd(r, x) * len), t = p.rnd(i + 5, r + x), c = body + (t > 0.72 ? 1 : t < 0.26 ? -1 : 0); for (let xx = Math.max(x, X); xx < Math.min(x + w, X + len); xx++) p.px(xx, y0, 1, y1 - y0, ramp[c + (hash2(xx >> 2, y0, 3) > 0.9 ? -1 : 0)], { ny: -0.72 }); if (X > x && X < x + w) p.px(X, y0, 1, y1 - y0, ramp[body - 2], { ny: -0.72 }); } p.px(x, y0, w, 1, ramp[body - 2], { ny: -0.6 }); }
  if (kind === 'tile') { for (const r of rows) p.px(x, BACK + r, w, 1, ramp[body - 1], { ny: -0.7 }); for (let i = -4; i < w / 11 + 4; i++) p.line(x + i * 11, BACK, x + i * 11 + Math.round((i * 11 - w / 2) * 0.34), FRONT - 1, ramp[body - 1], { ny: -0.7, box: [x, x + w] }); }
  if (kind === 'sheet') for (let i = -2; i < w / 26 + 2; i++) p.line(x + i * 26, BACK, x + i * 26 + Math.round((i * 26 - w / 2) * 0.34), FRONT - 1, ramp[body - 1], { ny: -0.7, box: [x, x + w] });
  p.shade(x, BACK, w, 1, 0.5); p.shade(x, BACK + 1, w, 1, 0.7); p.shade(x, BACK + 2, w, 2, 0.86);
};
/** 칸막이벽: 위는 잘린 벽, 아래는 사람이 지나가는 문 자리(뒤쪽에 문틀이 보인다) */
const partition = (p, x, kind) => {
  const ramp = kind === 'glass' ? METAL : WOOD;
  p.box(x, LINTEL, PART, BACK - LINTEL, PLASTER, 3, { bevel: 0, z: 0.6 }); p.box(x + 1, LINTEL, PART - 2, BACK - LINTEL + 2, ramp, 2, { z: 0.59 }); p.px(x + 1, LINTEL, 1, BACK - LINTEL + 2, ramp[5]); p.px(x + PART - 2, LINTEL, 1, BACK - LINTEL + 2, ramp[4]); p.shade(x, LINTEL, PART, 9, 0.6);
  p.box(x, BACK + 1, PART, FRONT - BACK - 1, kind === 'glass' ? METAL : DARKWOOD, 4, { z: 0.56, form: formPlane({ pitch: 52 }) }); p.px(x, BACK + 1, 1, FRONT - BACK - 1, ramp[1]); p.px(x + PART - 1, BACK + 1, 1, FRONT - BACK - 1, ramp[1]); p.shade(x, BACK + 1, PART, 6, 0.7);
  p.box(x, 0, PART, LINTEL, CONC, 4, { bevel: 0, z: 0.4, pattern: patternOf('grain', { cell: 3 }) }); p.px(x, 0, 1, LINTEL, PLASTER[5], { z: 0.39 }); p.px(x + PART - 1, 0, 1, LINTEL, PLASTER[3], { z: 0.39 }); p.box(x - 1, LINTEL - 2, PART + 2, 3, ramp, 5, { z: 0.38 }); for (const j of [6, 17]) p.px(x + 3, j, 2, 2, RUST[3], { z: 0.39 });
};
/** 천장등 */
export const ceiling = (p, cx, w = 26, tone = 0xffd096, k = 0.72, rad = 130) => {
  p.box(cx - (w >> 1) - 1, 2, w + 2, 3, WHITE, 4, { z: 0.5 }); p.px(cx - (w >> 1), 5, w, 2, p.on ? 0xfff4d0 : GLASS[3], { z: 0.5, emis: p.on ? 210 : 0 }); if (p.on) p.px(cx - (w >> 1) + 1, 7, w - 2, 1, 0xffd890, { emis: 110 });
  p.lamp(cx, 20, tone, k, rad);
};
/** 알루미늄 샷시 창. 밖은 시간대에 맞는 하늘과 앞 동의 실루엣 */
export const pane = (p, x, y, w, h, o = {}) => {
  const day = p.light === 'unlit', m = x + (w >> 1);
  p.box(x - 3, y - 3, w + 6, h + 6, o.frame ?? WHITE, 3, { z: 0.6 }); p.px(x - 1, y - 1, w + 2, h + 2, METAL[2]);
  const { glare } = outlook(p, x, y, w, h, [[0.02, 0.44, 0.24], [0.4, 0.56, 0.2], [0.72, 0.38, 0.2], [0.18, 0.66, 0.2, true], [0.56, 0.6, 0.24, true], [0.9, 0.7, 0.1, true]]);
  p.px(m - 1, y, 3, h, WHITE[4]); p.px(m + 1, y, 1, h, WHITE[1]); if (o.tall) p.px(x, y + Math.round(h * 0.3), w, 1, WHITE[3]);
  for (const s of [x + 3, m + 4]) for (let j = 1; j < Math.min(h - 1, 11); j++) if (s + 11 - j < x + w - 1) p.view(s + 11 - j, y + j, j % 4 === 0 ? 2 : 1, 1, glare);
  if (o.bars) for (let i = x + 2; i < x + w; i += 5) p.px(i, y, 1, h, METAL[2]);
  p.box(x - 4, y + h + 3, w + 8, 3, WHITE, 4, { z: 0.59 }); p.shade(x - 4, y + h + 6, w + 8, 2, 0.75);
  if (p.on) p.lamp(m, y + (h >> 1), 0x6c90d8, 0.16, 44); else p.lamp(m, y + (h >> 1) + 6, day ? 0xf0d8bc : 0x6e98dc, day ? 0.5 : 0.36, day ? 110 : 88, { always: true });
  if (!p.on && o.beam !== false) { // 바닥까지 길게 떨어진 창빛
    const tone = day ? 0xd8c4a4 : 0x6484b4, half = (w >> 1) - 3; for (let j = 0; j < 17; j++) for (const s of [0, half + 5]) { const X = x + s + 6 + Math.round(j * 0.9); for (let i = 0; i < half; i++) if ((i + j) % 9 && p.L.has(X + i, BACK + 7 + j)) { const c = p.L.colorAt(X + i, BACK + 7 + j), mix = (/** @type {number} */ n) => Math.round(((c >> n) & 255) * 0.55 + ((tone >> n) & 255) * 0.45); p.px(X + i, BACK + 7 + j, 1, 1, (mix(16) << 16) | (mix(8) << 8) | mix(0), { emis: day ? 46 : 26, ny: -0.7 }); } } }
};
const cloth = (p, x, y, w, h, ramp, body, per = 5, z = 0.55) => p.box(x, y, w, h, ramp, body, { z, form: formRidged(formFlat(), { along: 'v', period: per }) });
const drapes = (p, x, y, w, h, ramp, body, k = 13) => { p.px(x - 9, y - 6, w + 18, 2, DARKWOOD[4]); for (const X of [x - 7, x + w + 7 - k]) { cloth(p, X, y - 4, k, h, ramp, body); p.px(X, y - 5 + Math.round(h * 0.62), k, 2, ramp[Math.max(0, body - 2)]); p.px(X, y - 5 + h, k, 1, ramp[body - 2]); } };
export const contact = (p, x, w, f = ROW) => { p.shade(x + 1, f - 1, w - 2, 1, 0.5); p.shade(x, f, w + 2, 2, 0.6); p.shade(x + 3, f + 2, w + 2, 1, 0.78); p.shade(x + 6, f + 3, w - 4, 1, 0.88); };
/** 열린 현관문: 복도로 밀려 나간 문짝과 그 너머의 복도 벽. 경첩은 왼쪽, 잠금장치는 오른쪽 */
const opened = (p, x, y, ramp, body) => {
  const w = 26, h = 59, far = y + 6, foot = BACK - 7, e = { lit: 70, unlit: 0, dark: 0 }[p.light] ?? 0, HALL = [mix(CONC[1], GREEN[2], 0.4), mix(CONC[3], GREEN[4], 0.4), mix(CONC[5], PLASTER[5], 0.5), PLASTER[6]];
  p.px(x, y, w, h, HALL[0], { emis: e * 0.3 }); p.px(x, far - 3, w, 24, HALL[2], { emis: e }); p.px(x, far + 21, w, foot - far - 21, HALL[1], { emis: e }); p.px(x, far + 21, w, 1, HALL[3], { emis: e }); p.px(x, far + 22, w, 1, HALL[0]); p.px(x, y, w, 3, BLACK[2]); p.px(x + 12, y + 1, 10, 1, p.on ? 0xf4f8e8 : GLASS[2], { emis: p.on ? 210 : 0 }); // 복도 천장등
  p.px(x, foot, w, BACK - foot, CONC[4], { emis: e * 0.6, ny: -0.6 }); p.px(x, foot, w, 1, CONC[1]); for (let i = 0; i < 4; i++) p.line(x + 4 + i * 7, foot + 1, x + 1 + i * 8, BACK - 1, CONC[2], { ny: -0.6, box: [x, x + w] }); // 복도 바닥
  if (p.ajar === 2) { p.box(x + 15, far + 9, 7, 9, METAL, 4, { z: 0.59 }); p.px(x + 16, far + 11, 5, 1, METAL[2]); p.px(x + 16, far + 14, 5, 1, METAL[2]); } // 복도의 계량기함
  p.shade(x, y, w, 2, 0.6); p.shade(x + w - 2, y, 2, h, 0.7);
  const d = p.ajar === 1 ? 16 : 7, top = p.ajar === 1 ? 4 : 6, low = p.ajar === 1 ? 4 : 7, at = (i) => [y + Math.round((top * i) / d), BACK - Math.round((low * i) / d)]; // 문짝: 멀어지는 쪽이 짧다
  for (let i = 0; i < d; i++) { const [a, b] = at(i); p.px(x + i, a, 1, b - a, ramp[body - (i < 2 ? 0 : 1)], { z: 0.59 }); p.px(x + i, a, 1, 1, ramp[body + 1], { z: 0.59 }); }
  if (p.ajar === 1) { for (const [u, v] of [[0.08, 0.42], [0.5, 0.92]]) for (let i = 3; i < 12; i++) { const [a, b] = at(i), t = Math.round(a + (b - a) * u), q = Math.round(a + (b - a) * v); p.px(x + i, t, 1, 1, ramp[body - 3], { z: 0.59 }); p.px(x + i, q, 1, 1, ramp[body], { z: 0.59 }); if (i === 3 || i === 11) p.px(x + i, t, 1, q - t, ramp[i === 3 ? body - 3 : body], { z: 0.59 }); } p.box(x + 12, y + 27, 3, 12, BLACK, 3, { z: 0.57 }); p.px(x + 12, y + 29, 2, 2, 0x58c8a8, { emis: p.light === 'unlit' ? 0 : 130 }); } else { p.px(x + 4, y + 27, 2, 11, BLACK[3]); p.px(x + 4, y + 29, 1, 2, 0x58c8a8, { emis: p.light === 'unlit' ? 0 : 130 }); }
  const [a, b] = at(d - 1); p.px(x + d - 1, a, 1, b - a, METAL[5]); p.px(x + d, a + 1, 1, b - a - 1, BLACK[1]); for (const j of [8, 46]) p.px(x, y + j, 2, 4, METAL[6]); // 문 모서리와 경첩
  p.px(x, BACK - 1, w, 1, METAL[5]); p.box(x + 5, y - 11, 9, 6, WHITE, 4, { z: 0.59 }); p.px(x + 7, y - 9, 2, 1, 0xf0b050, { emis: p.on ? 150 : 0 }); // 문턱과 센서등
  p.box(x - 3, BACK + 1, w + 6, 9, CONC, 3, { z: 0.56, form: formPlane({ pitch: 52 }), pattern: patternOf('panels', { cell: [6, 6], relief: 1 }) }); p.px(x - 3, BACK + 10, w + 6, 1, WOOD[5]); [[1, RED], [6, BLACK], [14, BLUE], [19, WHITE]].forEach(([q, c], i) => { p.px(x + q, BACK + 4 + (i % 2) * 2, 4, 2, c[4]); p.px(x + q, BACK + 4 + (i % 2) * 2, 1, 1, c[6]); });
  if (p.on) for (let j = 0; j < 9; j++) for (let i = 2; i < w - 2; i++) if ((i + j) % 2 && p.L.has(x + i, BACK + 1 + j)) p.px(x + i, BACK + 1 + j, 1, 1, mix(p.L.colorAt(x + i, BACK + 1 + j), 0xe8ecd0, 0.25), { ny: -0.7, emis: 20 }); // 현관 바닥에 든 복도 빛
};
/** 문. steel 은 현관문 */
export const door = (p, x, ramp, body, steel = false) => {
  const y = BACK - 59, w = 26, h = 59; p.box(x - 3, y - 3, w + 6, h + 3, steel ? METAL : ramp, steel ? 3 : body - 1, { z: 0.6 }); p.box(x, y, w, h, ramp, body, { z: 0.59 });
  if (steel && p.ajar) opened(p, x, y, ramp, body); else if (steel) { for (const [j, q] of [[4, 21], [29, 26]]) { p.px(x + 3, y + j, w - 6, 1, ramp[body - 2]); p.px(x + 3, y + j, 1, q, ramp[body - 2]); p.px(x + 3, y + j + q, w - 6, 1, ramp[body + 1]); p.px(x + w - 4, y + j, 1, q, ramp[body + 1]); } p.px(x + 12, y + 14, 2, 2, BLACK[1]); p.box(x + 20, y + 25, 5, 13, BLACK, 3, { z: 0.57 }); p.px(x + 21, y + 27, 3, 2, 0x58c8a8, { emis: p.light === 'unlit' ? 0 : 130 }); p.px(x + 21, y + 34, 3, 1, METAL[6]); p.px(x + 8, y + 42, 10, 5, ramp[body - 1]); p.px(x + 8, y + 42, 10, 1, ramp[body - 3]);
    p.box(x + 5, y - 11, 9, 6, WHITE, 4, { z: 0.59 }); p.px(x + 7, y - 9, 2, 1, 0xf0b050, { emis: p.on ? 150 : 0 }); // 센서등
    p.box(x - 3, BACK + 1, w + 6, 9, CONC, 3, { z: 0.56, form: formPlane({ pitch: 52 }), pattern: patternOf('panels', { cell: [6, 6], relief: 1 }) }); p.px(x - 3, BACK + 10, w + 6, 1, WOOD[5]); [[1, RED], [6, BLACK], [14, BLUE], [19, WHITE]].forEach(([d, c], i) => { p.px(x + d, BACK + 4 + (i % 2) * 2, 4, 2, c[4]); p.px(x + d, BACK + 4 + (i % 2) * 2, 1, 1, c[6]); }); } // 현관 바닥과 신발
  else { for (const [j, q] of [[4, 21], [29, 26]]) { p.box(x + 4, y + j, w - 8, q, ramp, body - 1, { z: 0.59 }); p.px(x + 5, y + j + 1, w - 10, 1, ramp[body - 2]); p.px(x + 5, y + j + q - 1, w - 10, 1, ramp[body + 1]); } p.px(x + 21, y + 32, 3, 2, METAL[6]); }
};
/** 벽 스위치와 콘센트 */
const plates = (p, x) => { p.px(x, 50, 4, 5, WHITE[6]); p.px(x + 1, 51, 2, 2, WHITE[3]); p.px(x + 7, BACK - 11, 4, 4, WHITE[6]); p.px(x + 8, BACK - 9, 1, 1, BLACK[2]); p.px(x + 10, BACK - 9, 1, 1, BLACK[2]); };

// ---- 가구. x 는 왼쪽, f 는 발이 닿는 줄
const legs = (p, x, w, h, ramp, body, f) => { contact(p, x, w, f); for (const X of [x + 1, x + w - 4]) { p.box(X, f - h, 3, h, ramp, body); p.px(X, f - h, 1, h, ramp[body + 1]); } };
const sofa = (p, x, w, ramp, body, cushion, f = MID) => {
  contact(p, x, w, f); p.box(x + 3, f - 27, w - 6, 18, ramp, body - 1, { bevel: 2 }); p.px(x + 5, f - 27, w - 10, 1, ramp[body + 1]);
  const n = w > 52 ? 3 : 2, cw = Math.floor((w - 14) / n); for (let i = 0; i < n; i++) { const X = x + 7 + i * cw; p.box(X, f - 25, cw, 14, ramp, body, { bevel: 2, z: 0.48 }); p.px(X + 3, f - 20, cw - 7, 1, ramp[body - 1]); p.px(X + 4, f - 15, 4, 1, ramp[body - 1]); p.box(X, f - 13, cw, 7, ramp, body + 1, { bevel: 2, z: 0.46 }); p.px(X + 2, f - 8, cw - 4, 1, ramp[body - 1]); }
  p.box(x + 6, f - 6, w - 12, 4, ramp, body - 2, { z: 0.47 });
  for (const X of [x, x + w - 8]) { p.box(X, f - 19, 8, 17, ramp, body, { bevel: 2, z: 0.45 }); p.px(X + 2, f - 18, 4, 1, ramp[body + 2]); p.px(X + 1, f - 5, 6, 1, ramp[body - 2]); } for (const X of [x + 2, x + w - 5]) p.px(X, f - 2, 3, 3, DARKWOOD[1]);
  if (cushion) { p.poly([x + 9, f - 23, x + 20, f - 25, x + 22, f - 14, x + 11, f - 11], cushion, 4, { z: 0.44, form: formBevel(shapePoly([x + 9, f - 23, x + 20, f - 25, x + 22, f - 14, x + 11, f - 11]), { width: 2 }) }); p.px(x + 13, f - 21, 5, 1, cushion[6]); p.px(x + 13, f - 17, 6, 1, cushion[6]); }
};
const throwOver = (p, x, f, ramp, body) => { cloth(p, x, f - 28, 12, 21, ramp, body, 4, 0.44); for (let i = 0; i < 12; i += 2) p.px(x + i, f - 7, 1, 2, ramp[body + 1]); p.px(x, f - 21, 12, 1, ramp[body + 2]); p.px(x, f - 14, 12, 1, ramp[body - 2]); };
const cabinet = (p, x, w, h, ramp, body, f, n = 3) => { contact(p, x, w, f); p.box(x, f - h, w, h - 2, ramp, body); p.box(x - 1, f - h - 1, w + 2, 3, ramp, body + 1, { z: 0.48 }); for (let i = 0; i < n; i++) { const X = x + 2 + Math.round((i * (w - 4)) / n), W = Math.round((w - 4) / n) - 1; p.px(X, f - h + 4, W, 1, ramp[body - 2]); p.px(X, f - h + 4, 1, h - 9, ramp[body - 2]); p.px(X + W - 1, f - h + 5, 1, h - 10, ramp[body + 1]); p.px(X + (W >> 1) - 1, f - h + 6, 3, 1, METAL[6]); } p.px(x + 2, f - 2, 3, 2, ramp[1]); p.px(x + w - 5, f - 2, 3, 2, ramp[1]); };
const tv = (p, x, w, stand, f = ROW, show = false) => {
  cabinet(p, x, w, 15, stand, 4, f); const tw = w - 6, th = Math.round(tw * 0.56), y = f - 19 - th; p.px(x + (w >> 1) - 5, f - 18, 10, 2, BLACK[3]); p.box(x + 3, y, tw, th + 1, BLACK, 2, { z: 0.49 });
  if (show && p.on) { const c = [0x243c5c, 0x3c6c8c, 0x88b8bc, 0xe8d8a8]; for (let j = 0; j < th - 3; j++) p.px(x + 5, y + 2 + j, tw - 4, 1, c[j < th * 0.35 ? 1 : j < th * 0.6 ? 2 : 0], { emis: 130 }); p.px(x + 9, y + 6, 6, 5, c[3], { emis: 150 }); p.poly([x + 16, y + th - 2, x + 24, y + 7, x + 33, y + th - 2], BLUE, 2, { emis: 90 }); p.px(x + 6, y + th - 5, tw - 14, 2, 0xd85840, { emis: 130 }); p.lamp(x + (w >> 1), y + 14, 0x74b0e8, 0.28, 52); }
  else { for (let i = 0; i < 12; i++) p.px(x + tw - 14 - i, y + 2 + i, 7, 1, BLACK[3]); p.px(x + tw - 1, y + th - 1, 1, 1, 0xe04030, { emis: p.light === 'unlit' ? 0 : 160 }); }
};
const crt = (p, x, f = ROW) => { cabinet(p, x, 40, 17, WOOD, 3, f, 2); p.box(x + 5, f - 44, 31, 26, BLACK, 4, { bevel: 2 }); p.box(x + 7, f - 42, 21, 20, GLASS, 1, { bevel: 2, z: 0.48 }); if (p.on) { for (let j = 0; j < 16; j += 2) p.px(x + 9, f - 40 + j, 17, 1, 0x6c98a0, { emis: 110 }); p.px(x + 13, f - 37, 7, 9, 0xb4ccbc, { emis: 130 }); p.lamp(x + 17, f - 32, 0x8cc8d8, 0.24, 46); } p.px(x + 10, f - 40, 5, 2, GLASS[6]); for (const y of [40, 34]) p.box(x + 31, f - y, 3, 3, METAL, 5, { z: 0.47 }); for (let i = 0; i < 4; i++) p.px(x + 30, f - 28 + i * 2, 4, 1, BLACK[2]); p.line(x + 19, f - 45, x + 9, f - 59, METAL[5]); p.line(x + 21, f - 45, x + 32, f - 58, METAL[5]); p.px(x + 7, f - 45, 27, 1, CLOTH[6]); for (let i = 0; i < 9; i++) p.px(x + 8 + i * 3, f - 44, 1, 2, CLOTH[6]); };
const lowTable = (p, x, w, ramp, stuff, f = FORE) => p.fore(() => {
  contact(p, x, w, f); p.box(x, f - 14, w, 4, ramp, 5, { z: 0.36, form: formPlane({ pitch: 50 }) }); p.px(x, f - 11, w, 2, ramp[3]); p.px(x, f - 14, w, 1, ramp[7]); for (const X of [x + 2, x + w - 5]) p.box(X, f - 9, 3, 9, ramp, 3, { z: 0.36 });
  if (stuff === 'tea') { p.box(x + 6, f - 18, 5, 5, WHITE, 6); p.px(x + 11, f - 17, 1, 2, WHITE[4]); p.px(x + 15, f - 13, 11, 1, RED[4]); p.px(x + 16, f - 14, 11, 1, CLOTH[6]); p.px(x + w - 9, f - 15, 6, 2, BLACK[3]); }
  if (stuff === 'meal') { p.tube(x + 4, f - 19, 9, 6, METAL, 5, { up: true }); p.px(x + 3, f - 17, 1, 1, METAL[3]); for (const [d, c] of [[16, WHITE], [22, RED], [28, GREEN]]) { p.px(x + d, f - 15, 5, 2, WHITE[6]); p.px(x + d + 1, f - 16, 3, 1, c[5]); } p.box(x + 34, f - 22, 3, 9, GREEN, 4); p.px(x + 34, f - 24, 2, 2, GREEN[5]); }
});
const fridge = (p, x, ramp = WHITE, body = 5, f = ROW) => { const w = 23, h = 56; contact(p, x, w, f); p.box(x, f - h, w, h - 2, ramp, body); p.px(x + 1, f - h + 1, 1, h - 4, ramp[Math.min(7, body + 1)]); p.px(x + w - 2, f - h + 1, 1, h - 4, ramp[body - 2]); p.px(x + 1, f - h + 18, w - 2, 1, ramp[body - 4]); p.px(x + 1, f - h + 19, w - 2, 1, ramp[Math.min(7, body + 1)]); p.box(x + w - 6, f - h + 8, 2, 8, METAL, 5, { z: 0.48 }); p.box(x + w - 6, f - h + 22, 2, 13, METAL, 5, { z: 0.48 }); p.px(x + 2, f - 2, 3, 2, BLACK[2]); p.px(x + w - 5, f - 2, 3, 2, BLACK[2]);
  p.px(x + 4, f - h + 5, 4, 4, YELLOW[5]); p.px(x + 4, f - h + 5, 4, 1, YELLOW[3]); p.px(x + 10, f - h + 7, 3, 5, PINK[5]); p.px(x + 4, f - h + 23, 8, 9, WHITE[7]); for (let j = 0; j < 3; j++) p.px(x + 5, f - h + 25 + j * 2, 6 - j, 1, BLUE[3]); p.px(x + 7, f - h + 22, 2, 2, RED[5]); p.px(x + 5, f - h + 36, 3, 2, GREEN[5]); };
/** 싱크대: 상부장, 타일, 개수대, 가스레인지와 후드 */
const sink = (p, x, w, ramp, body, tile, o = {}) => {
  const f = ROW, top = f - 28, half = Math.round(w * 0.54); p.box(x, 30, w, top - 30, tile, 5, { bevel: 0, z: 0.6 }); for (let j = 30; j < top; j += 6) p.px(x, j, w, 1, mix(tile[4], tile[3], 0.5)); for (let i = 5; i < w; i += 6) p.px(x + i, 30, 1, top - 30, mix(tile[4], tile[3], 0.5));
  p.box(x, 9, half, 20, ramp, body, { z: 0.52 }); for (let i = 0; i < 2; i++) { const X = x + 1 + i * (half >> 1); p.px(X + 1, 11, (half >> 1) - 4, 1, ramp[Math.min(7, body + 1)]); p.px(X + (half >> 1) - 2, 10, 1, 18, ramp[body - 3]); p.px(X + (i ? 2 : (half >> 1) - 6), 25, 3, 1, METAL[6]); }
  p.box(x + half, 9, w - half, 12, ramp, body, { z: 0.52 }); p.poly([x + half + 4, 21, x + w - 2, 21, x + w, 29, x + half, 29], METAL, 5, { z: 0.5 }); p.px(x + half, 29, w - half, 2, METAL[3]); p.px(x + half + 6, 30, 5, 1, p.on ? 0xffe8b0 : GLASS[3], { emis: p.on ? 190 : 0 });
  p.shade(x, 29, half, 3, 0.55); if (p.on) p.px(x + 3, 29, half - 6, 1, 0xfff0c0, { emis: 190 }); p.lamp(x + 12, 36, 0xffd698, 0.3, 40); p.lamp(x + half + 9, 37, 0xffd698, 0.22, 32);
  contact(p, x, w, f); p.box(x, top + 3, w, 23, ramp, body, { z: 0.5 }); p.box(x - 1, top, w + 2, 3, METAL, 6, { z: 0.47 }); p.px(x - 1, top + 3, w + 2, 1, ramp[body - 3]); const n = Math.round(w / 12); for (let i = 0; i < n; i++) { const X = x + Math.round((i * w) / n), W = Math.round(w / n); p.px(X, top + 5, 1, 18, ramp[body - 3]); p.px(X + 2, top + 5, W - 4, 1, ramp[Math.min(7, body + 1)]); p.px(X + (W >> 1) - 1, top + 7, 4, 1, METAL[6]); } p.px(x, f - 4, w, 3, ramp[1]);
  p.px(x + 7, top - 9, 1, 9, METAL[6]); p.px(x + 7, top - 10, 7, 1, METAL[7]); p.px(x + 13, top - 9, 1, 2, METAL[5]); p.px(x + 5, top, 14, 1, METAL[3]); // 수도꼭지와 개수대
  p.box(x + half + 1, top - 2, w - half - 3, 3, BLACK, 3, { z: 0.46 }); p.px(x + half + 4, top - 3, 5, 1, BLACK[5]); p.px(x + half + 12, top - 3, 5, 1, BLACK[5]);
  if (o.pot !== false) { p.tube(x + half + 2, top - 11, 11, 8, o.pot ?? METAL, 4, { up: true }); p.px(x + half + 3, top - 12, 9, 1, (o.pot ?? METAL)[6]); p.px(x + half + 6, top - 14, 3, 2, BLACK[3]); p.px(x + half, top - 9, 2, 1, BLACK[3]); p.px(x + half + 13, top - 9, 2, 1, BLACK[3]); }
  p.px(x + 21, 34, 1, 4, METAL[5]); for (let i = 0; i < 3; i++) { p.px(x + 2 + i * 6, 38, 1, 5 + i, METAL[6]); p.px(x + 1 + i * 6, 42 + i, 3, 3, [METAL, BLACK, WOOD][i][5]); } p.px(x, 37, 20, 1, METAL[6]); // 걸린 조리 도구
  if (o.dishes) { for (let j = 0; j < 5; j++) p.px(x + 16 - (j % 2), top - 2 - j, 8, 1, j % 2 ? WHITE[4] : WHITE[7]); p.box(x + 17, top - 11, 5, 5, BLUE, 5); } else { p.box(x + 17, top - 8, 3, 8, GREEN, 4); p.px(x + 18, top - 10, 1, 2, GREEN[6]); p.box(x + 21, top - 6, 3, 6, YELLOW, 4); }
};
const chairSide = (p, x, ramp, f, flip = false) => { const X = (d, n) => (flip ? x + 14 - d - n : x + d); p.px(X(0, 3), f - 33, 3, 33, ramp[4]); p.px(X(0, 1), f - 33, 1, 33, ramp[6]); p.box(X(0, 14), f - 16, 14, 3, ramp, 5, { z: 0.35 }); p.px(X(11, 2), f - 13, 2, 13, ramp[3]); p.px(X(0, 3), f - 28, 3, 1, ramp[2]); };
const diner = (p, x, ramp, body, f = FORE) => p.fore(() => { chairSide(p, x, ramp, f - 1); chairSide(p, x + 42, ramp, f - 1, true); legs(p, x + 9, 38, 20, ramp, body - 1, f); p.box(x + 6, f - 24, 44, 4, ramp, body + 1, { z: 0.35, form: formPlane({ pitch: 50 }) }); p.px(x + 6, f - 24, 44, 1, ramp[7]); p.px(x + 6, f - 21, 44, 2, ramp[body - 1]); p.box(x + 25, f - 32, 6, 8, GLASS, 5); for (const [d, y, c] of [[24, 36, RED], [28, 38, YELLOW], [31, 35, PINK]]) { p.px(x + d, f - y, 3, 3, c[5]); p.px(x + d + 1, f - y + 3, 1, 3, GREEN[4]); } p.px(x + 12, f - 25, 7, 1, WHITE[7]); p.px(x + 14, f - 27, 4, 2, WHITE[5]); p.box(x + 38, f - 29, 4, 5, WHITE, 6); });
const bed = (p, x, w, wood, quilt, body, o = {}) => {
  const f = o.f ?? MID, X = (/** @type {number} */ d, /** @type {number} */ n) => (o.flip ? x + w - d - n : x + d); contact(p, x, w, f);
  p.box(X(0, 4), f - 32, 4, 31, wood, 4, { z: 0.46 }); p.px(X(0, 4), f - 32, 4, 1, wood[7]); p.box(X(4, w - 7), f - 11, w - 7, 8, wood, 3); p.px(X(4, w - 7), f - 11, w - 7, 1, wood[6]); p.box(X(w - 4, 4), f - 18, 4, 17, wood, 4, { z: 0.42 });
  p.box(X(4, w - 8), f - 17, w - 8, 7, WHITE, 5, { bevel: 2, z: 0.47 }); p.box(X(6, 15), f - 23, 15, 7, WHITE, 6, { bevel: 2, z: 0.45 }); p.px(X(9, 8), f - 20, 8, 1, WHITE[4]);
  const q = w - 25; p.box(X(20, q + 1), f - 21, q + 1, 15, quilt, body, { bevel: 2, z: 0.44 }); p.box(X(20, 6), f - 21, 6, 13, quilt, body + 2, { bevel: 1, z: 0.43 }); for (let i = 0; i < q - 10; i += 7) p.line(X(29 + i, 1), f - 19, X(29 + i, 1) + (o.flip ? 3 : -3), f - 8, quilt[body - 1]); if (o.dots) for (let i = 0; i < 12; i++) p.px(X(28 + ((i * 7) % (q - 9)), 2), f - 18 + (i % 3) * 4, 2, 2, quilt[Math.min(7, body + 2)]);
};
const futon = (p, x, w, quilt, body, f = MID + 3) => { contact(p, x, w, f); p.box(x, f - 6, w, 7, CLOTH, 5, { bevel: 2, z: 0.44 }); p.box(x + 2, f - 12, 14, 7, WHITE, 6, { bevel: 2, z: 0.43 }); const s = shapePoly([x + 18, f - 12, x + 28, f - 15, x + w - 12, f - 12, x + w + 2, f - 5, x + w + 1, f + 1, x + 16, f + 1]); p.shape(s, quilt, body, { z: 0.42, form: formBevel(s, { width: 2 }) }); p.line(x + 18, f - 10, x + 28, f - 13, quilt[7]); for (let i = 0; i < w - 32; i += 8) p.line(x + 28 + i, f - 11, x + 24 + i, f - 2, quilt[body - 1]); for (let i = 0; i < 8; i++) p.px(x + 24 + ((i * 11) % (w - 28)), f - 9 + (i % 3) * 3, 2, 1, quilt[Math.min(7, body + 2)]); };
const wardrobe = (p, x, w, ramp, body, pearl = false, f = ROW) => { const h = 66; contact(p, x, w, f); p.box(x, f - h, w, h - 1, ramp, body); p.box(x - 1, f - h - 2, w + 2, 4, ramp, body + 1, { z: 0.48 }); p.px(x - 1, f - h - 2, w + 2, 1, ramp[Math.min(7, body + 3)]); const n = Math.max(2, Math.round(w / 14));
  for (let i = 0; i < n; i++) { const X = x + Math.round((w * i) / n), W = Math.round(w / n); if (i) p.px(X, f - h + 3, 1, h - 9, ramp[0]); p.px(X + 2, f - h + 5, W - 4, 1, ramp[body - 1]); p.px(X + 2, f - h + 5, 1, h - 15, ramp[body - 1]); p.px(X + W - 2, f - h + 6, 1, h - 16, ramp[body + 1]); p.px(X + 2, f - 10, W - 4, 1, ramp[body + 1]); p.px(X + (i % 2 ? 2 : W - 3), f - 36, 1, 6, YELLOW[5]);
    if (pearl) { for (let k = 0; k < 26; k++) { const a = p.rnd(k, X); p.px(X + 3 + Math.floor(a * (W - 6)), f - h + 8 + ((k * 13) % (h - 21)), k % 4 ? 1 : 2, 1, [0xb8dcd0, 0xe4d8e0, 0xc8d8a8, 0xf0e8cc][k % 4], { emis: p.light === 'dark' ? 10 : 30 }); } p.line(X + 3, f - 14, X + W - 4, f - 30, 0x98b8a8); p.line(X + 4, f - 40, X + W - 4, f - 52, 0xa8c4b0); p.oval(X + (W >> 1), f - 45, 2.5, 2.5, PINK, 6); p.oval(X + (W >> 1) + 1, f - 24, 2, 2, YELLOW, 6); } }
  p.box(x, f - 6, w, 5, ramp, Math.max(1, body - 1)); };
const FILL = [RED, BLUE, GREEN, YELLOW, CLOTH, PURPLE, TERRA];
const shelf = (p, x, w, h, ramp, body, fill = 'books', f = ROW) => { contact(p, x, w, f); p.box(x, f - h, w, h - 1, ramp, body); for (let y = f - h + 2, n = 0; y < f - 12; y += 15, n++) { p.px(x + 2, y, w - 4, 13, ramp[Math.max(0, body - 4)]); p.shade(x + 2, y, w - 4, 2, 0.6); p.px(x + 2, y + 13, w - 4, 1, ramp[Math.min(7, body + 1)]);
  if (fill === 'cans') { for (let i = 0; i < Math.floor((w - 5) / 5); i++) for (let j = 0; j < 2 - ((i + n) % 3 === 2 ? 1 : 0); j++) { const c = [RED, YELLOW, GREEN, BLUE][(i + n * 2 + j) % 4]; p.px(x + 3 + i * 5, y + 8 - j * 5, 4, 5, c[4]); p.px(x + 3 + i * 5, y + 8 - j * 5, 4, 1, METAL[6]); p.px(x + 4 + i * 5, y + 10 - j * 5, 2, 1, CLOTH[6]); } continue; }
  for (let i = 0; i < w - 7; ) { const a = p.rnd(i + n * 31, x), bw = fill === 'toys' ? 4 : 2 + Math.floor(a * 2.4), bh = fill === 'toys' ? 4 + Math.floor(a * 5) : 8 + Math.floor(p.rnd(i, n + x) * 4), c = FILL[Math.floor(p.rnd(i, n * 7 + x) * 7)]; if (a > 0.1 && i + bw <= w - 5) { p.px(x + 3 + i, y + 13 - bh, bw, bh, c[4]); p.px(x + 3 + i, y + 13 - bh, 1, bh, c[5]); if (bh > 8) p.px(x + 3 + i, y + 15 - bh, bw, 1, c[6]); } i += bw + (a > 0.85 ? 2 : 0); } } };
const desk = (p, x, w, ramp = PINE, f = ROW) => { legs(p, x, w, 21, ramp, 4, f); p.box(x, f - 24, w, 3, ramp, 5, { z: 0.46 }); p.px(x, f - 24, w, 1, ramp[7]); p.box(x + w - 14, f - 21, 13, 19, ramp, 4, { z: 0.48 }); for (const j of [19, 13, 7]) { p.px(x + w - 13, f - j, 11, 1, ramp[2]); p.px(x + w - 9, f - j + 2, 4, 1, METAL[5]); }
  p.box(x + 6, f - 46, 27, 18, BLACK, 2, { z: 0.45 }); p.px(x + 18, f - 28, 4, 4, BLACK[3]); if (p.on) { p.px(x + 7, f - 45, 25, 16, 0x2c4c74, { emis: 120 }); p.px(x + 7, f - 45, 25, 2, 0x88b0c8, { emis: 130 }); for (let i = 0; i < 5; i++) p.px(x + 10, f - 41 + i * 2, 8 + ((i * 5) % 9), 1, i % 2 ? 0x78c0a8 : 0xc8e0e4, { emis: 150 }); p.px(x + 25, f - 40, 5, 8, 0xd88858, { emis: 120 }); p.lamp(x + 20, f - 37, 0x78b0f0, 0.34, 46); }
  p.px(x + 8, f - 25, 20, 1, BLACK[5]); p.px(x + 31, f - 25, 3, 1, BLACK[4]); p.box(x + w - 9, f - 29, 4, 5, WHITE, 6, { z: 0.44 }); p.box(x + w - 15, f - 28, 4, 4, YELLOW, 4, { z: 0.44 }); };
export const chair = (p, x, ramp, body, f = MID + 2) => { contact(p, x, 18, f); p.box(x + 2, f - 43, 14, 23, ramp, body, { bevel: 2, z: 0.4 }); p.px(x + 5, f - 40, 2, 17, ramp[body + 2]); p.px(x + 11, f - 40, 1, 17, ramp[body - 1]); p.px(x, f - 27, 2, 8, BLACK[3]); p.px(x + 16, f - 27, 2, 8, BLACK[3]); p.box(x + 1, f - 19, 16, 5, ramp, body - 1, { z: 0.4, bevel: 2 }); p.px(x + 8, f - 14, 2, 9, METAL[4]); p.px(x + 2, f - 5, 14, 2, METAL[3]); for (const i of [1, 8, 15]) p.px(x + i, f - 3, 2, 3, RUBBER[2]); };
export const plant = (p, x, h, pot = TERRA, f = ROW) => { contact(p, x, 12, f); p.poly([x, f - 12, x + 12, f - 12, x + 10, f - 1, x + 2, f - 1], pot, 4, { form: formRound({ of: 'cylinder', box: [x, f - 12, 12, 11] }) }); p.px(x - 1, f - 13, 14, 2, pot[6]); p.px(x + 1, f - 14, 10, 1, WOOD[1]); for (let i = 0; i < 17; i++) { const a = -2.75 + i * 0.145, L = (h - 14) * (0.62 + 0.38 * p.rnd(i, x)), X = x + 5 + (i % 3), Y = f - 14, bx = X + Math.cos(a) * L * 0.52, by = Y + Math.sin(a) * L; p.line(X, Y, bx, by, GREEN[2 + (i % 3)], { nx: Math.cos(a) * 0.5, ny: -0.4 }); for (let k = 0.45; k <= 1; k += 0.27) { const lx = Math.round(X + (bx - X) * k), ly = Math.round(Y + (by - Y) * k), c = GREEN[3 + ((i + Math.round(k * 7)) % 4)]; p.px(lx - 2, ly, 4, 1, c, { nx: Math.cos(a) * 0.6, ny: -0.5 }); p.px(lx - 1, ly - 1, 3, 1, GREEN[5], { ny: -0.7 }); p.px(lx - 1, ly + 1, 2, 1, GREEN[2]); } } };
const picture = (p, x, y, w, h, kind, ramp = DARKWOOD) => { p.shade(x + 1, y + 2, w + 1, h, 0.75); p.box(x, y, w, h, ramp, 4, { z: 0.59 }); p.px(x + 2, y + 2, w - 4, h - 4, CLOTH[6]);
  if (kind === 'family') { p.px(x + 2, y + 2, w - 4, h - 4, BLUE[2]); for (let i = 0; i < 4; i++) { const X = x + 4 + i * 5, Y = y + h - 10 + (i > 1 ? 2 : 0) - (i % 2); p.px(X, Y, 3, 4, 0xc89878); p.px(X, Y - 1, 3, 1, BLACK[2]); p.px(X - 1, Y + 4, 5, y + h - 6 - Y, [CLOTH, RED, YELLOW, GREEN][i][4]); } }
  if (kind === 'land') { p.px(x + 2, y + 2, w - 4, (h >> 1) - 1, BLUE[6]); p.poly([x + 2, y + h - 2, x + 2, y + h - 7, x + (w >> 1), y + 4, x + w - 2, y + h - 6, x + w - 2, y + h - 2], GREEN, 4, { z: 0.58 }); p.px(x + 2, y + h - 4, w - 4, 2, YELLOW[5]); }
  if (kind === 'art') { p.oval(x + (w >> 1), y + (h >> 1) - 1, 5, 5, RED, 5, { z: 0.58 }); p.px(x + 4, y + h - 7, w - 9, 2, BLUE[3]); p.px(x + 6, y + h - 4, w - 12, 1, BLACK[4]); }
  if (kind === 'ink') { p.line(x + 4, y + 4, x + 8, y + h - 5, BLACK[2]); p.line(x + 7, y + 9, x + 16, y + 6, BLACK[3]); p.line(x + 12, y + 7, x + 19, y + 11, BLACK[4]); p.px(x + 18, y + 9, 2, 2, RED[5]); p.px(x + w - 6, y + h - 7, 3, 4, RED[4]); } };
export const clock = (p, x, y) => { p.shade(x + 1, y + 2, 14, 14, 0.8); p.oval(x + 7, y + 7, 7, 7, DARKWOOD, 4, { z: 0.59 }); p.oval(x + 7, y + 7, 5.5, 5.5, WHITE, 6, { z: 0.585 }); for (const [i, j] of [[7, 2], [7, 11], [2, 7], [11, 7]]) p.px(x + i, y + j, 1, 1, BLACK[3]); p.px(x + 7, y + 3, 1, 5, BLACK[2]); p.px(x + 7, y + 7, 4, 1, BLACK[2]); };
export const calendar = (p, x, y) => { p.shade(x + 1, y + 1, 15, 21, 0.8); p.px(x, y, 15, 20, CLOTH[6]); p.px(x, y, 15, 7, [RED, BLUE, GREEN][x % 3][4]); p.px(x + 2, y + 2, 6, 2, CLOTH[7]); for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) p.px(x + 2 + i * 2, y + 9 + j * 2, 1, 1, i ? BLACK[5] : RED[4]); for (let i = 0; i < 3; i++) p.line(x + 3 + i * 2, y + 9, x + 4 + i * 2, y + 10, RED[3]); };
const aircon = (p, x) => { p.shade(x + 1, 26, 36, 3, 0.75); p.box(x, 14, 36, 12, WHITE, 5, { z: 0.55, bevel: 2 }); p.px(x + 3, 22, 30, 2, WHITE[2]); p.px(x + 3, 21, 30, 1, WHITE[7]); p.px(x + 31, 17, 1, 1, 0x60e0a0, { emis: p.on ? 160 : 0 }); p.px(x + 35, 26, 2, 0, 0); };
export const fan = (p, x, f = ROW) => { contact(p, x, 18, f); p.box(x + 2, f - 4, 15, 4, BLUE, 4); p.px(x + 8, f - 25, 2, 21, WHITE[4]); p.oval(x + 9, f - 32, 10, 10, METAL, 4, { z: 0.44 }); p.oval(x + 9, f - 32, 9, 9, BLUE, 2, { z: 0.43 }); for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.4; p.oval(x + 9 + Math.cos(a) * 4, f - 32 + Math.sin(a) * 4, 3.5, 3.5, BLUE, 5, { z: 0.42 }); } for (let i = 0; i < 12; i++) { const a = i * 0.524; p.line(x + 9, f - 32, Math.round(x + 9 + Math.cos(a) * 8), Math.round(f - 32 + Math.sin(a) * 8), METAL[i % 2 ? 3 : 5]); } p.box(x + 7, f - 34, 4, 4, WHITE, 6, { z: 0.41 }); };
export const carton = (p, x, y, w, h, mark = 0) => { p.box(x, y, w, h, PINE, 3 + (x % 2), { z: 0.45, pattern: patternOf('streaks', { cell: [12, 2], amount: 0.1 }) }); p.px(x + 1, y + 1, w - 2, 1, PINE[6]); p.px(x + (w >> 1) - 2, y, 4, h, PINE[5]); p.px(x + (w >> 1) - 2, y, 1, h, PINE[3]); if (mark) { p.px(x + 2, y + h - 7, 7, 5, [RED, BLUE, GREEN][mark - 1][4]); p.px(x + 3, y + h - 5, 5, 1, CLOTH[7]); } p.px(x + w - 6, y + 4, 4, 3, CLOTH[6]); };
export const water = (p, x, y) => { p.box(x, y, 20, 17, BLUE, 4, { z: 0.44 }); for (let i = 0; i < 4; i++) { const X = x + 1 + i * 5; p.box(X, y + 2, 4, 14, BLUE, 5, { z: 0.43 }); p.px(X + 1, y + 3, 1, 12, BLUE[7]); p.px(X + 1, y - 1, 2, 3, BLUE[3]); p.px(X, y + 7, 4, 4, WHITE[6]); p.px(X, y + 8, 4, 1, RED[4]); } };
const stand = (p, x, f = ROW) => { contact(p, x + 1, 11, f); p.px(x + 2, f - 2, 10, 2, METAL[3]); p.px(x + 6, f - 52, 2, 50, METAL[4]); p.poly([x + 2, f - 64, x + 12, f - 64, x + 15, f - 51, x - 1, f - 51], CLOTH, p.on ? 6 : 3, { emis: p.on ? 150 : 0 }); p.lamp(x + 7, f - 54, 0xffb45c, 0.55, 74); };
const hanger = (p, x, w, tones, f = ROW) => { contact(p, x, w, f); p.box(x, f - 58, 2, 57, METAL, 5); p.box(x + w - 2, f - 58, 2, 57, METAL, 4); p.px(x, f - 58, w, 2, METAL[6]); p.px(x, f - 12, w, 1, METAL[4]); p.px(x - 2, f - 2, 6, 2, METAL[3]); p.px(x + w - 4, f - 2, 6, 2, METAL[3]); tones.forEach(([c, b, L], i) => { const X = x + 4 + i * 8; const s = shapePoly([X + 2, f - 55, X + 5, f - 55, X + 10, f - 50, X + 9, f - 55 + L, X - 1, f - 55 + L, X - 2, f - 50]); p.shape(s, c, b, { form: formRidged(formFlat(), { along: 'v', period: 5 }), z: 0.47 - i * 0.005 }); p.px(X + 3, f - 57, 1, 2, METAL[6]); p.px(X + 3, f - 52, 1, L - 5, c[b - 2]); }); p.box(x + 3, f - 10, 11, 9, BLACK, 4); p.box(x + 16, f - 8, 11, 7, RED, 3); };
const rug = (p, x, w, ramp, body, y = BACK + 10, h = 15, weave = true) => { const s = shapePoly([x + 5, y, x + w - 5, y, x + w, y + h, x, y + h]); p.shape(s, ramp, body, { z: 0.56, form: formPlane({ pitch: 52 }), pattern: weave ? patternOf('weave', { cell: 4 }) : null }); p.line(x + 6, y + 2, x + w - 7, y + 2, ramp[body + 2], { ny: -0.7 }); p.line(x + 3, y + h - 3, x + w - 4, y + h - 3, ramp[body + 2], { ny: -0.7 }); };
const airer = (p, x, w, st, f = FORE) => { p.px(x, 13, w, 1, METAL[6]); p.px(x, 17, w, 1, METAL[5]); p.px(x + 3, 3, 1, 14, METAL[4]); p.px(x + w - 4, 3, 1, 14, METAL[4]); [[0, WHITE, 22], [6, st.accent, 16], [12, BLUE, 26]].forEach(([d, c, L]) => { cloth(p, x + 1 + d, 14, 8, L, c, 5, 4, 0.5); p.px(x + 3 + d, 12, 1, 3, YELLOW[5]); p.px(x + 1 + d, 13 + L, 8, 1, c[3]); }); };

// ---- 공간
const bathroom = (p, x, w, ramp, o = {}) => {
  const tile = ramp === TILE.white ? ramp.map((c) => mix(c, 0x4c6470, 0.42)) : ramp; // 흰 타일은 눌러서 변기와 세면대가 떠 보이게 한다
  p.box(x, 0, w, BACK, tile, 4, { bevel: 0, z: 0.62 }); for (let j = 4; j < BACK; j += 8) p.px(x, j, w, 1, tile[2]); for (let i = 4; i < w; i += 8) p.px(x + i, 2, 1, BACK - 2, tile[2]); for (let k = 0; k < 9; k++) { const i = Math.floor(p.rnd(k, 5) * (w / 8 - 1)), j = Math.floor(p.rnd(k, 6) * 9); p.px(x + 5 + i * 8, 5 + j * 8, 7, 7, k % 2 ? mix(tile[4], tile[5], 0.7) : mix(tile[4], tile[3], 0.6)); } p.px(x, 44, w, 4, tile[1]); for (let i = 1; i < w; i += 5) p.px(x + i, 45, 3, 2, tile[5]);
  p.px(x, 0, w, 2, WHITE[4]); floor(p, x, w, tile, 3, 'tile'); corners(p, x, w);
  const sx = x + w - 19; // 거울장, 세면대
  p.box(sx, 21, 17, 22, WHITE, 4, { z: 0.58 }); p.px(sx + 1, 22, 15, 20, GLASS[p.on ? 5 : 3]); for (let j = 0; j < 9; j++) { p.px(sx + 11 - j, 25 + j, 3, 1, GLASS[p.on ? 7 : 5]); } p.px(sx + 1, 22, 15, 1, GLASS[7]); p.px(sx + 1, 45, 15, 1, GLASS[6]); p.box(sx + 2, 40, 3, 5, [BLUE, PINK, GREEN][o.k ?? 0], 5); p.px(sx + 3, 37, 1, 4, RED[5]); p.px(sx + 11, 41, 3, 4, YELLOW[5]);
  p.px(sx + 8, 52, 1, 5, METAL[7]); p.px(sx + 5, 51, 5, 1, METAL[7]); p.poly([sx + 4, 64, sx + 13, 64, sx + 11, ROW - 1, sx + 6, ROW - 1], WHITE, 3, { form: formRound({ of: 'cylinder', box: [sx + 4, 64, 9, 24] }) }); p.px(sx + 4, 64, 9, 2, WHITE[0]); p.box(sx - 1, 57, 18, 7, WHITE, 4, { bevel: 2 }); p.px(sx + 1, 58, 14, 1, WHITE[1]); p.px(sx, 63, 16, 1, WHITE[1]); contact(p, sx + 4, 9);
  const f = ROW + 2; contact(p, x + 3, 17, f); // 변기: 물통, 뚜껑, 시트, 몸통
  p.poly([x + 3, f - 14, x + 21, f - 14, x + 19, f - 8, x + 14, f - 5, x + 15, f, x + 4, f], WHITE, 3, { z: 0.47 }); p.px(x + 4, f - 1, 11, 1, WHITE[0]); p.line(x + 14, f - 5, x + 19, f - 8, WHITE[0]);
  p.box(x + 1, f - 32, 8, 18, WHITE, 3, { z: 0.47 }); p.px(x + 1, f - 15, 8, 1, WHITE[0]); p.box(x, f - 34, 10, 3, WHITE, 4, { z: 0.46 }); p.px(x + 1, f - 31, 8, 1, WHITE[0]); p.px(x + 4, f - 35, 3, 1, METAL[6]);
  if (o.lid) { p.box(x + 9, f - 30, 3, 14, WHITE, 4, { z: 0.46 }); p.px(x + 11, f - 29, 1, 13, WHITE[1]); } p.box(x + 9, f - 17, 13, 3, WHITE, 4, { z: 0.46 }); p.px(x + 9, f - 14, 12, 1, WHITE[0]);
  p.px(x + 3, 25, 14, 1, METAL[6]); cloth(p, x + 4, 26, 11, 17, o.towel ?? PINK, 5, 4, 0.57); p.px(x + 4, 38, 11, 2, (o.towel ?? PINK)[3]);
  p.oval(x + (w >> 1), BACK + 17, 4, 2, METAL, 3, { z: 0.55 }); for (let i = -2; i < 3; i += 2) p.px(x + (w >> 1) + i, BACK + 16, 1, 2, BLACK[1]); p.px(x + (w >> 1) - 5, 8, 11, 7, WHITE[4]); for (let j = 0; j < 3; j++) p.px(x + (w >> 1) - 4, 9 + j * 2, 9, 1, WHITE[1]); // 배수구, 환풍기
  if (w > 45) { p.px(x + 22, 48, 1, 26, METAL[6]); p.px(x + 22, 20, 1, 28, METAL[6]); p.box(x + 19, 18, 7, 3, METAL, 6); } // 샤워기
  ceiling(p, x + (w >> 1) - 1, 10, 0xe8f0e4, 0.16, 26); for (const X of [x - 14, x + w + 14]) p.lamp(X, 60, 0xf0ece0, 0.12, 100); // 등 둘레의 번짐은 좁게, 방 전체는 고르게
};
const veranda = (p, x, w, st, k) => {
  p.box(x, 0, w, BACK, PLASTER, 4, { bevel: 0, z: 0.62, pattern: patternOf('grain', { cell: 4 }), wear: 0.25 }); p.px(x, 0, w, 2, CONC[5]); floor(p, x, w, CONC, 4, 'tile'); corners(p, x, w);
  pane(p, x + 4, 22, w - 8, 34, { bars: true, beam: false }); p.tube(x + w - 3, 0, 3, BACK + 2, WHITE, 4, { up: true, z: 0.55 });
  if (st.veranda === 'laundry') { const f = ROW + 1; airer(p, x, w, st); contact(p, x, 21, f); p.box(x, f - 28, 21, 27, WHITE, 5); p.px(x + 1, f - 26, 19, 4, WHITE[3]); p.px(x + 2, f - 25, 5, 2, WHITE[6]); p.px(x + 14, f - 25, 2, 2, METAL[6]); p.px(x + 18, f - 25, 1, 1, 0x70e0a0, { emis: p.on ? 150 : 0 }); p.oval(x + 10.5, f - 12, 8, 8, METAL, 5, { z: 0.47 }); p.oval(x + 10.5, f - 12, 6, 6, GLASS, 2, { z: 0.46 }); p.px(x + 7, f - 16, 3, 2, GLASS[6]); p.px(x + 8, f - 9, 7, 2, st.accent[4]); p.box(x + 2, f - 36, 7, 8, [BLUE, PINK][k % 2], 5); p.px(x + 4, f - 38, 3, 2, WHITE[6]); }
  else if (st.veranda === 'garden') { plant(p, x - 1, 40); plant(p, x + 10, 56, BLUE, ROW + 3); p.box(x + 1, 58, 14, 2, WOOD, 5, { z: 0.5 }); for (let i = 0; i < 3; i++) { p.box(x + 2 + i * 5, 54, 4, 4, [TERRA, WHITE, BLUE][i], 4); p.px(x + 2 + i * 5, 51, 4, 3, GREEN[4 + (i % 2)]); } }
  else if (st.veranda === 'jars') { p.px(x, 14, w, 1, METAL[5]); for (let i = 0; i < 4; i++) { p.box(x + 1 + i * 5, 15, 4, 13 + (i % 2) * 5, [GREEN, TERRA][i % 2], 3, { form: formRidged(formFlat(), { along: 'v', period: 3 }) }); } for (const [d, r, h, f] of [[0, 7, 28, ROW], [9, 7, 23, ROW + 5]]) { contact(p, x + d, r * 2, f); const s = shapePoly([x + d + 3, f - h, x + d + r * 2 - 3, f - h, x + d + r * 2, f - h * 0.6, x + d + r * 2 - 3, f, x + d + 3, f, x + d, f - h * 0.6]); p.shape(s, RUST, 3, { form: formRound({ of: 'cylinder', box: [x + d, f - h, r * 2, h] }), z: 0.48 }); p.box(x + d + 1, f - h - 3, r * 2 - 2, 4, RUST, 4, { z: 0.47 }); p.px(x + d + 5, f - h - 5, 4, 2, RUST[3]); p.px(x + d + 3, f - h + 6, 1, 8, RUST[6]); } }
  else { contact(p, x, 21, ROW); carton(p, x, ROW - 19, 21, 18, 1); carton(p, x + 1, ROW - 34, 18, 15, 2); water(p, x + 1, ROW - 52); p.px(x + 19, ROW - 58, 2, 40, WOOD[5]); }
};

/** 주방 왼쪽의 현관문까지 포함한 폭 98: 현관 32, 냉장고 23, 싱크대 43. swap 이면 싱크대가 현관 쪽에 온다 */
const kitchen = (p, x, o) => { door(p, x + 5, o.door ?? GREEN, 3, true); fridge(p, x + (o.swap ? 75 : 33), o.fridge ?? WHITE, o.fridgeBody ?? 5); sink(p, x + (o.swap ? 34 : 57), 40, o.ramp, o.body, o.tile, o); };
const STYLES = {
  1: { // 평범한 가족: 꽃무늬 벽지, 노란 장판, 가죽 소파
    paper: PAPER.cream, body: 4, kind: 'floral', roomPaper: PAPER.sage, roomKind: 'plain', floor: FLOORS.yellow, floorKind: 'sheet', tile: TILE.teal, towel: YELLOW, accent: RED, veranda: 'laundry',
    living(p, x) { pane(p, x + 33, 19, 40, 31); drapes(p, x + 33, 19, 40, 60, TERRA, 4); picture(p, x + 3, 22, 24, 17, 'family'); clock(p, x + 87, 17); plates(p, x + 92); plant(p, x + 88, 46, WHITE); rug(p, x + 8, 76, RED, 3); sofa(p, x + 9, 64, RUST, 4, YELLOW); throwOver(p, x + 47, MID, CLOTH, 4); lowTable(p, x + 26, 38, DARKWOOD, 'tea'); },
    kitchen(p, x) { kitchen(p, x, { ramp: PINE, body: 4, tile: TILE.white }); },
    room(p, x, w) { pane(p, x + 24, 19, 24, 23); calendar(p, x + 4, 22); wardrobe(p, x + w - 17, 17, WOOD, 4); bed(p, x, 57, WOOD, RED, 4, { dots: true }); if (w > 75) stand(p, x + w - 32); } },
  2: { // 어르신: 자개장, 좌식 밥상, 브라운관 TV
    paper: PAPER.sage, body: 4, kind: 'floral', roomPaper: PAPER.rose, roomKind: 'floral', floor: FLOORS.dark, floorKind: 'plank', tile: TILE.pink, towel: GREEN, accent: PURPLE, veranda: 'jars',
    living(p, x) { pane(p, x + 56, 20, 34, 27); picture(p, x + 6, 11, 28, 18, 'ink'); calendar(p, x + 92, 24); plates(p, x + 94); crt(p, x + 4); p.box(x + 58, ROW - 13, 15, 12, WOOD, 4); p.px(x + 60, ROW - 9, 11, 1, WOOD[2]); p.box(x + 60, ROW - 24, 11, 11, RED, 3, { bevel: 2 }); p.px(x + 62, ROW - 21, 5, 5, CLOTH[6]); fan(p, x + 80); for (const [d, c] of [[30, RED], [80, BLUE]]) { contact(p, x + d, 17, WALK + 1); p.box(x + d, WALK - 4, 17, 6, c, 4, { bevel: 2 }); p.px(x + d + 5, WALK - 3, 7, 1, c[6]); p.px(x + d + 8, WALK - 2, 1, 1, YELLOW[6]); } lowTable(p, x + 44, 42, WOOD, 'meal'); },
    kitchen(p, x) { kitchen(p, x, { ramp: DARKWOOD, body: 5, tile: TILE.pink, pot: YELLOW, fridge: GREEN, fridgeBody: 4, door: RUST, swap: true }); },
    room(p, x, w) { wardrobe(p, x + w - 42, 41, BLACK, 2, true); picture(p, x + 5, 20, 18, 14, 'land'); for (const [y, c, q] of [[13, PURPLE, 21], [21, PINK, 20], [28, BLUE, 18]]) p.box(x + 2, ROW - y, q, 8, c, 4, { bevel: 2 }); p.box(x + 2, ROW - 5, 22, 4, WOOD, 3); futon(p, x + 6, 48, RED, 4); } },
  3: { // 자취생: 짙은 회청색 벽, 책상과 모니터, 배달 상자
    paper: PAPER.slate, body: 4, kind: 'plain', roomPaper: PAPER.navy, roomKind: 'plain', floor: FLOORS.ash, floorKind: 'plank', tile: TILE.blue, towel: BLUE, accent: GREEN, veranda: 'boxes',
    living(p, x) { pane(p, x + 60, 19, 34, 28); for (let i = 0; i < 9; i++) { p.px(x + 60, 19 + i * 2, 34, 1, CLOTH[5]); } p.px(x + 60, 37, 34, 2, CLOTH[6]); p.px(x + 91, 38, 1, 14, CLOTH[5]); p.box(x + 4, 14, 17, 23, RED, 3, { z: 0.6 }); p.px(x + 7, 18, 11, 7, YELLOW[5]); p.poly([x + 6, 34, x + 12, 25, x + 19, 34], BLACK, 3); p.box(x + 25, 17, 15, 20, BLUE, 3, { z: 0.6 }); p.oval(x + 32, 25, 5, 5, PINK, 5, { z: 0.59 }); p.px(x + 28, 33, 9, 1, CLOTH[6]); desk(p, x + 2, 52, PINE); shelf(p, x + 58, 17, 32, METAL, 4); rug(p, x + 6, 58, PURPLE, 3); chair(p, x + 17, RED, 3); const f = MID + 5; contact(p, x + 78, 27, f); p.oval(x + 91, f - 9, 14, 10, GREEN, 3, { z: 0.44 }); p.oval(x + 90, f - 15, 9, 7, GREEN, 4, { z: 0.43 }); p.fore(() => { contact(p, x + 62, 15, FORE); p.box(x + 62, FORE - 4, 15, 4, PINE, 5, { z: 0.36 }); p.px(x + 64, FORE - 6, 9, 2, YELLOW[4]); p.px(x + 65, FORE - 6, 2, 1, RED[4]); p.px(x + 69, FORE - 6, 2, 1, RED[4]); p.box(x + 80, FORE - 9, 4, 9, RED, 4); p.box(x + 86, FORE - 9, 4, 9, METAL, 5); }); },
    kitchen(p, x) { kitchen(p, x, { ramp: WHITE, body: 4, tile: TILE.blue, dishes: true, pot: YELLOW, fridge: METAL, fridgeBody: 4, door: BLUE }); carton(p, x + 35, ROW - 69, 18, 13, 1); },
    room(p, x, w) { pane(p, x + 40, 19, 22, 22); hanger(p, x + 2, 36, [[BLUE, 3, 28], [CLOTH, 5, 24], [BLACK, 3, 36], [RED, 4, 25]]); futon(p, x + 8, 54, GREEN, 3); for (const [d, c] of [[0, BLUE], [9, CLOTH]]) p.oval(x + w - 12 + d * 0.5, WALK + 2 - d * 0.2, 6, 2, c, 4); } },
  4: { // 신혼: 흰 벽, 회색 소파, 스탠드와 그림
    paper: PAPER.white, body: 4, kind: 'panel', roomPaper: PAPER.sky, roomKind: 'panel', floor: FLOORS.oak, floorKind: 'plank', tile: TILE.white, towel: BLUE, accent: PINK, veranda: 'garden',
    living(p, x) { picture(p, x + 8, 15, 19, 24, 'art', PINE); picture(p, x + 31, 21, 15, 15, 'land', PINE); aircon(p, x + 63); plates(p, x + 100); rug(p, x + 4, 84, BLUE, 4); sofa(p, x + 1, 52, METAL, 4, YELLOW); stand(p, x + 53); tv(p, x + 64, 44, PINE, ROW, true); lowTable(p, x + 16, 30, PINE, 'tea'); },
    kitchen(p, x) { kitchen(p, x, { ramp: WHITE, body: 5, tile: TILE.white, pot: RED, fridge: PINK, fridgeBody: 5, door: METAL }); diner(p, x + 24, PINE, 4); },
    room(p, x, w) { pane(p, x + 18, 18, 32, 27); drapes(p, x + 18, 18, 32, 58, CLOTH, 4, 11); bed(p, x + 1, 58, PINE, BLUE, 4); const X = x + w - 12; if (w > 75) { cabinet(p, X - 6, 17, 20, PINE, 4, ROW, 1); p.box(X, ROW - 27, 5, 6, WHITE, 5); p.poly([X - 1, ROW - 35, X + 6, ROW - 35, X + 8, ROW - 27, X - 3, ROW - 27], YELLOW, 5, { emis: p.on ? 120 : 0 }); p.lamp(X + 2, ROW - 30, 0xffa850, 0.42, 52); } else { p.box(x + 56, 34, 9, 6, YELLOW, 5, { emis: p.on ? 120 : 0 }); p.lamp(x + 60, 40, 0xffa850, 0.36, 46); } } },
  5: { // 아이 있는 집: 복숭앗빛 벽, 놀이 매트, 장난감, 그림
    paper: PAPER.peach, body: 4, kind: 'stripe', roomPaper: PAPER.sky, roomKind: 'stripe', floor: FLOORS.ash, floorKind: 'plank', tile: TILE.teal, towel: PINK, accent: YELLOW, veranda: 'laundry',
    living(p, x) { pane(p, x + 38, 18, 36, 29); [[5, 14, YELLOW], [19, 20, GREEN], [6, 32, BLUE], [82, 16, RED], [83, 34, GREEN], [96, 24, BLUE]].forEach(([d, y, c], i) => { p.px(x + d, y, 11, 13, WHITE[7]); p.oval(x + d + 5, y + 5, 3, 3, c, 5, { z: 0.59 }); p.line(x + d + 2, y + 10, x + d + 8, y + 10 - (i % 2), c[3]); p.px(x + d + 4, y, 2, 1, RED[4]); }); shelf(p, x + 2, 30, 34, WHITE, 5, 'toys'); plates(p, x + 96); rug(p, x + 32, 74, YELLOW, 4, BACK + 7, 19, false); for (let i = 0; i < 7; i++) p.line(x + 40 + i * 10, BACK + 7, x + 37 + i * 11, BACK + 25, YELLOW[3], { ny: -0.7 }); p.px(x + 35, BACK + 15, 69, 1, YELLOW[3], { ny: -0.7 });
      const f = MID + 1; contact(p, x + 38, 40, f); p.poly([x + 40, f - 31, x + 47, f - 31, x + 74, f - 4, x + 79, f - 3, x + 79, f, x + 70, f], RED, 5, { z: 0.45 }); p.line(x + 47, f - 32, x + 76, f - 5, RED[7]); p.box(x + 38, f - 38, 3, 38, BLUE, 5, { z: 0.44 }); p.box(x + 47, f - 30, 3, 30, BLUE, 4, { z: 0.44 }); for (let i = 0; i < 5; i++) p.px(x + 40, f - 26 + i * 6, 8, 2, YELLOW[6]); // 미끄럼틀
      p.fore(() => { contact(p, x + 82, 10, FORE - 1); p.oval(x + 87, FORE - 6, 6, 6, RED, 5, { z: 0.36 }); p.px(x + 82, FORE - 7, 10, 2, YELLOW[6]); for (const [d, j, c] of [[52, 6, BLUE], [59, 6, YELLOW], [55, 12, GREEN]]) p.box(x + d, FORE - j, 6, 6, c, 5, { z: 0.36 }); }); },
    kitchen(p, x) { kitchen(p, x, { ramp: YELLOW, body: 4, tile: TILE.white, dishes: true, fridge: BLUE, fridgeBody: 5, door: TERRA, swap: true }); },
    room(p, x, w) { pane(p, x + 48, 19, w > 75 ? 22 : 15, 22); const f = MID; contact(p, x + 1, 47, f); for (const X of [x + 1, x + 45]) p.box(X, f - 66, 4, 65, PINE, 5, { z: 0.46 }); for (const [y, q] of [[f - 42, BLUE], [f - 12, PINK]]) { p.box(x + 4, y, 42, 6, PINE, 4, { z: 0.47 }); p.px(x + 4, y, 42, 1, PINE[7]); p.box(x + 5, y - 7, 40, 7, WHITE, 5, { z: 0.48, bevel: 2 }); p.box(x + 18, y - 10, 27, 10, q, 4, { z: 0.47, bevel: 2 }); p.box(x + 18, y - 10, 5, 9, q, 6, { z: 0.46 }); p.box(x + 6, y - 11, 11, 6, WHITE, 6, { z: 0.46, bevel: 2 }); } p.px(x + 4, f - 54, 42, 2, PINE[6]); for (const X of [x + 33, x + 42]) p.box(X, f - 60, 2, 59, PINE, 6, { z: 0.42 }); for (let y = f - 52; y < f - 4; y += 8) p.px(x + 34, y, 9, 2, PINE[6]);
      const b = x + w - 11; contact(p, b - 7, 16, f + 2); p.oval(b, f - 5, 8, 8, WOOD, 5, { z: 0.44 }); p.oval(b, f - 17, 7, 6, WOOD, 5, { z: 0.43 }); p.oval(b - 6, f - 23, 2.5, 2.5, WOOD, 4); p.oval(b + 5, f - 23, 2.5, 2.5, WOOD, 4); p.px(b - 3, f - 18, 1, 2, BLACK[1]); p.px(b + 2, f - 18, 1, 2, BLACK[1]); p.px(b - 1, f - 15, 2, 1, BLACK[1]); p.px(b - 4, f - 11, 8, 2, RED[5]); } }, // 곰 인형
  6: { // 비상 물자를 쌓은 집: 겨자색 벽, 막은 창, 상자와 생수
    paper: PAPER.mustard, body: 4, kind: 'stripe', roomPaper: PAPER.cream, roomKind: 'plain', floor: FLOORS.dark, floorKind: 'plank', tile: TILE.white, towel: CLOTH, accent: BLUE, veranda: 'boxes',
    living(p, x) { pane(p, x + 38, 18, 38, 30); [[17, 2], [27, -2], [39, 1]].forEach(([y, d], i) => { const s = shapePoly([x + 31 + i, y + 2, x + 84 - i, y + 2 + d * 2, x + 84 - i, y + 9 + d * 2, x + 31 + i, y + 9]); p.shade(x + 33, y + 9, 50, 3, 0.7); p.shape(s, WOOD, 4 + (i % 2), { z: 0.5, pattern: patternOf('streaks', { cell: [14, 2] }) }); p.px(x + 34 + i, y + 5, 1, 1, METAL[6]); p.px(x + 80 - i, y + 5 + d * 2, 1, 1, METAL[6]); });
      picture(p, x + 5, 20, 22, 16, 'family'); plates(p, x + 94); contact(p, x + 2, 52); carton(p, x + 2, ROW - 21, 27, 20, 1); carton(p, x + 30, ROW - 18, 23, 17, 3); carton(p, x + 6, ROW - 39, 22, 18, 2); water(p, x + 32, ROW - 35); shelf(p, x + 80, 26, 50, METAL, 4, 'cans'); contact(p, x + 58, 14); p.box(x + 58, ROW - 16, 14, 15, RED, 4, { z: 0.44 }); p.px(x + 60, ROW - 19, 8, 3, BLACK[3]); p.px(x + 61, ROW - 11, 8, 5, YELLOW[5]);
      p.fore(() => { contact(p, x + 8, 22, FORE); p.box(x + 8, FORE - 12, 22, 12, GREEN, 3, { bevel: 2, z: 0.36 }); p.px(x + 10, FORE - 8, 18, 1, GREEN[5]); p.px(x + 17, FORE - 14, 5, 2, BLACK[3]); p.box(x + 34, FORE - 10, 5, 10, YELLOW, 4, { z: 0.36 }); p.px(x + 34, FORE - 11, 5, 2, METAL[5]); }); },
    kitchen(p, x) { kitchen(p, x, { ramp: GREEN, body: 4, tile: TILE.white, dishes: true, pot: false, fridge: METAL, fridgeBody: 3, door: WOOD }); for (const [y, d] of [[40, 2], [58, -1]]) p.poly([x + 2, y, x + 34, y + d, x + 34, y + 6 + d, x + 2, y + 6], WOOD, 5, { z: 0.5 }); water(p, x + 34, ROW - 74); },
    room(p, x, w) { pane(p, x + 32, 19, 26, 24); for (let j = 0; j < 24; j++) { p.px(x + 32 + j, 19 + j, 3, 1, YELLOW[5]); p.px(x + 55 - j, 19 + j, 3, 1, YELLOW[5]); } wardrobe(p, x + 1, 27, WOOD, 3); futon(p, x + 14, 50, BLUE, 3); const X = x + w - 17; contact(p, X, 15, ROW); p.box(X, ROW - 25, 15, 24, GREEN, 3, { bevel: 2, z: 0.46 }); p.box(X + 2, ROW - 14, 11, 9, GREEN, 4, { z: 0.45 }); p.px(X + 3, ROW - 21, 9, 1, GREEN[6]); p.px(X + 6, ROW - 11, 3, 2, YELLOW[5]); p.tube(X, ROW - 30, 15, 6, BLUE, 4, { z: 0.44 }); } }, // 배낭
};
export const STYLE_IDS = Object.keys(STYLES);

/** 칸의 바깥 틀: 아래 바닥 슬래브와 좌우 벽 */
export const shell = (p, w = CELL_W) => {
  p.box(0, FRONT, w, SLAB, CONC, 4, { bevel: 0, z: 0.38, pattern: patternOf('grain', { cell: 3 }) }); p.px(0, FRONT, w, 1, CONC[7]); p.px(0, FRONT + 1, w, 1, CONC[5]); p.px(0, CELL_H - 2, w, 1, CONC[3]); p.px(0, CELL_H - 1, w, 1, CONC[1]);
  for (let i = 0; i < w; i += 4) { const a = p.rnd(i, 77); if (a > 0.6) p.px(i, FRONT + 3 + (Math.floor(a * 99) % 5), a > 0.9 ? 3 : 2, 1, CONC[a > 0.8 ? 2 : 6]); if (i % 12 === 0) p.px(i, FRONT + 6, 7, 1, RUST[3]); } // 골재와 철근
  for (const x of [0, w - SIDE]) { p.box(x, 0, SIDE, FRONT, CONC, 4, { bevel: 0, z: 0.38, pattern: patternOf('grain', { cell: 3 }) }); }
  p.px(SIDE - 1, 0, 1, FRONT, PLASTER[5]); p.px(w - SIDE, 0, 1, FRONT, PLASTER[3]);
};

/** @param {import('./kit.js').Pen} p @param {'a' | 'b'} plan @param {string} id */
export const paintUnit = (p, plan, id) => {
  const st = STYLES[id], spaces = spacesOf(plan), n = Number(id);
  for (const { kind, x, w } of spaces) {
    if (kind === 'living') { const W = w + spaces.find((s) => s.kind === 'kitchen').w; wall(p, x, W, st.paper, st.body, st.kind); trim(p, x, W, WOOD, 4); floor(p, x, W, st.floor, 4, st.floorKind); corners(p, x, W); }
    if (kind === 'room') { wall(p, x, w, st.roomPaper, 4, st.roomKind); trim(p, x, w, WOOD, 4); floor(p, x, w, st.floor, 4, st.floorKind); corners(p, x, w); }
    if (kind === 'bathroom') bathroom(p, x, w, st.tile, { k: n % 3, lid: n % 2, towel: st.towel });
    if (kind === 'veranda') veranda(p, x, w, st, n);
  }
  for (const { kind, x, w } of spaces) {
    if (kind === 'kitchen') { st.kitchen(p, x + (w - 98)); ceiling(p, x + 46, 18, 0xffd8a4, 0.4, 92); }
    if (kind === 'living') { st.living(p, x + ((w - 108) >> 1)); ceiling(p, x + 54, 32, 0xffcc8c, 0.74, 140); }
    if (kind === 'room') { st.room(p, x, w); ceiling(p, x + (w >> 1), 22, 0xffc888, 0.6, 104); }
  }
  spaces.forEach(({ x, open }, i) => { if (i && !open) partition(p, x - PART, [spaces[i - 1].kind, spaces[i].kind].includes('veranda') ? 'glass' : 'wood'); });
  shell(p);
};
