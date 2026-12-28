// @ts-check
// 뉴스 영상 2: 안개 낀 밤거리, 가로등 아래 번진 검은 액체와 비틀거리는 감염자들. 12장.
import { hash2 } from './kit.js';
import { Plate, Mask, noise, poly, clamp, lerp, dither, W, H } from './paint.js';

export const INFECTION_FRAMES = 12;
const LAMP = [262, 47], POOL = [236, 178];
/** 가로등 빛이 닿는 정도(0~1): 바닥의 둥근 빛 */
const floorLight = (x, y) => clamp(1 - Math.hypot((x - 256) / 196, (y - 172) / 58));
/** 서 있는 감염자: 발 자리, 키, 걸음 위상, 보는 쪽(1 오른쪽), 몸이 굽은 정도, 머리 기울기, 빛을 받는 쪽 */
const DEAD = [
  { x: 346, y: 142, h: 50, ph: 0.2, to: -1, bend: 0.5, tilt: 0.7 },
  { x: 176, y: 146, h: 52, ph: 0.6, to: 1, bend: 0.25, tilt: -0.5 },
  { x: 398, y: 158, h: 68, ph: 0.45, to: -1, bend: 0.75, tilt: 0.3 },
  { x: 312, y: 164, h: 78, ph: 0.0, to: -1, bend: 0.4, tilt: 0.95 },
  { x: 122, y: 178, h: 92, ph: 0.75, to: 1, bend: 0.62, tilt: 0.55 },
];
const SHADOW = [0x07090f, 0x0a0d14, 0x0f141c, 0x1a2329, 0x34433f, 0x68735c, 0xa89f70, 0xe0cf94];

const infected = (g, o, T) => {
  const s = o.h / 100, a = (T + o.ph) * Math.PI * 2, step = Math.sin(a), sway = Math.sin(a - 0.6) * 2.6, jerk = Math.sin(a * 3) > 0.86 ? 1.6 : 0, X = (u, v) => o.x + o.to * u * s, Y = (v) => o.y - v * s;
  const lx = LAMP[0] - o.x > 0 ? 1 : -1, hipU = sway * 0.4, shU = o.bend * 17 + sway, shV = 80 - o.bend * 7, headU = shU + 5 + o.bend * 6, headV = shV + 11 - o.bend * 4, lim = (m, u0, v0, u1, v1, r0, r1) => m.limb(X(u0), Y(v0), X(u1), Y(v1), r0 * s, r1 * s);
  const lit = { lx, ly: -0.9, w: Math.max(2, Math.round(6 * s)), v: 1, up: 4.6, down: 0.8, dith: 0.9 }, far = { ...lit, up: 2.6, v: 0.8 };
  // 뒤쪽 팔과 다리
  const back = new Mask(); lim(back, hipU - 2, 47, -7 - step * 5, 24, 6, 4.4); lim(back, -7 - step * 5, 24, -11 - step * 6, 2, 4.4, 3.2); lim(back, -11 - step * 6, 2, -4 - step * 6, 1, 3, 2.4);
  lim(back, shU - 3, shV - 3, shU + 7, shV - 21, 4.6, 3.6); lim(back, shU + 7, shV - 21, shU + 17 + sway * 1.4, shV - 34, 3.4, 2.3); g.form(back, SHADOW, far);
  const leg = new Mask(); lim(leg, hipU + 2, 47, 7 + step * 4, 25, 6.8, 5); lim(leg, 7 + step * 4, 25, 4 + step * 7, 2, 4.8, 3.6); lim(leg, 4 + step * 7, 2, 12 + step * 7, 1, 3.2, 2.4); g.form(leg, SHADOW, far);
  // 몸통: 어깨가 앞으로 쏠린 옷자락
  const body = new Mask(); lim(body, hipU, 47, shU - 1, shV - 5, 8.6, 9.6); lim(body, shU - 5, shV - 3, shU + 5, shV - 4, 6, 5.4); body.poly([X(hipU - 9), Y(52), X(hipU + 9), Y(52), X(hipU + 10), Y(38), X(hipU + 4), Y(41), X(hipU - 1), Y(36), X(hipU - 9), Y(40)]); lim(body, shU + 1, shV - 1, headU - 1, headV - 5, 4, 3.4); g.form(body, SHADOW, lit);
  const head = new Mask(); const t = o.tilt * 0.5; head.oval(X(headU + jerk), Y(headV), 6.6 * s, 7.8 * s); lim(head, headU + jerk + 1, headV - 3, headU + jerk + 4 + t * 2, headV - 7 - t * 2, 4.6, 3); g.form(head, SHADOW, { ...lit, up: 5 });
  // 헝클어진 머리칼
  for (let k = 0; k < 7; k++) { const u = headU + jerk - 6 + k * 1.7; g.line(X(u), Y(headV + 7), X(u - 2 - hash2(k, o.h) * 2), Y(headV + 7.6 + hash2(k, o.h, 2) * 1.8 - Math.abs(k - 3) * 0.6), SHADOW[1]); }
  // 앞쪽 팔: 축 늘어져 흔들린다
  const reach = o.bend > 0.55 ? 1 : 0.25, arm = new Mask(), eu = shU + 3 + reach * 9, ev = shV - 20 + reach * 3, hu = eu + 4 + reach * 9 - sway * 1.6, hv = ev - 21 + reach * 12; lim(arm, shU, shV - 3, eu, ev, 5, 3.8); lim(arm, eu, ev, hu, hv, 3.6, 2.4); for (const q of [-1.8, 0.4, 2.6]) lim(arm, hu, hv, hu + q + 1.5, hv - 6, 1.2, 0.8); g.form(arm, SHADOW, lit);
  // 눈: 가로등을 되받는 아주 작은 빛
  if (s > 0.6) g.px(Math.round(X(headU + jerk + 4)), Math.round(Y(headV)), 0xe8e4b8, 0.9);
  // 손끝과 턱에서 떨어지는 검은 액체
  for (const [u, v, q] of [[hu + 2, hv - 6, 0], [headU + 5, headV - 8, 0.5]]) { const k = (T * 2 + o.ph + q) % 1, y0 = Y(v), len = Math.round(3 + 5 * s); g.rect(Math.round(X(u)), Math.round(y0), 1, len, 0x05060a); g.px(Math.round(X(u)), Math.round(y0 + len * 0.4), 0x8c9680, 0.8); const dy = y0 + len + k * k * (o.y - y0 - len); g.rect(Math.round(X(u)), Math.round(dy), 1, 2, 0x05060a); }
};
/** 발밑에서 빛의 반대쪽으로 늘어지는 그림자 */
const castShadow = (g, o) => { const dx = (o.x - LAMP[0]) / 90, m = new Mask(), l = o.h * 0.34; m.limb(o.x - o.h * 0.08, o.y, o.x + dx * l, o.y + l * 0.62, o.h * 0.07, o.h * 0.1); m.limb(o.x + o.h * 0.07, o.y, o.x + dx * l, o.y + l * 0.62, o.h * 0.06, o.h * 0.1); g.each(m, (x, y) => { if (y >= o.y - 1) g.px(x, y, 0x0a0d14, 0.72); }); };

export const infection = (p, f) => {
  const g = new Plate(), T = f / INFECTION_FRAMES, flick = f === 5 ? 0.62 : f === 6 ? 0.9 : f === 8 ? 0.8 : 1, blink = f % 6 < 3;
  g.gradient(0, 0, W, 134, [0x05080e, 0x070c14, 0x0b121b, 0x111b24, 0x1a272d, 0x263634, 0x35443b]);
  // 뒤 건물 두 겹
  for (let x = -4, i = 0; x < W; i++) { const w = 26 + Math.floor(hash2(i, 1, 7) * 26), y = 40 + Math.floor(hash2(i, 2, 7) * 44), h = 134 - y; g.rect(x, y, w, h, 0x15202a); g.rect(x, y, w, 1, 0x24333a); for (let Y = y + 5; Y < 104; Y += 7) for (let X = x + 4; X < x + w - 4; X += 6) { const r = hash2(X, Y, 8); g.rect(X, Y, 3, 4, r > 0.93 ? 0x9c8850 : 0x1c2932); } x += w + 2; }
  g.fog(0, 50, W, 88, 0x4e6054, 0, 0.72);
  // 양옆 상가: 내려온 셔터, 차양, 꺼진 간판(글자 없음)
  for (const [x, w, y] of [[-6, 92, 34], [86, 58, 58], [330, 62, 56], [392, 94, 30]]) {
    g.rect(x, y, w, 146 - y, 0x121a21); g.rect(x, y, w, 2, 0x26343a); g.rect(x < 200 ? x + w - 2 : x, y, 2, 146 - y, 0x2c3a3c); for (let Y = y + 9; Y < 92; Y += 17) for (let X = x + 8; X < x + w - 12; X += 17) { const r = hash2(X, Y, 3); g.rect(X, Y, 11, 11, 0x0b1117); g.rect(X, Y, 11, 1, 0x25323a); g.rect(X + 5, Y, 1, 11, 0x1b262d); g.rect(X, Y + 11, 11, 1, 0x222e35); if (r > 0.8) { g.rect(X + 1, Y + 1, 9, 10, 0x6e6238); g.rect(X + 1, Y + 1, 9, 3, 0xa89250); g.rect(X + 5, Y + 1, 1, 10, 0x2c2a20); } if (r < 0.2) { g.rect(X, Y + 7, 11, 4, 0x1e2a30); g.rect(X + 2, Y + 8, 6, 2, 0x0d1318); } }
    const Y = 104; g.rect(x + 3, Y - 10, w - 6, 9, 0x1c262c); g.rect(x + 3, Y - 10, w - 6, 1, 0x36464a); g.rect(x + 7, Y - 7, Math.round(w * 0.4), 3, 0x26323a); g.rect(x + 5, Y + 1, w - 10, 41, 0x1a2329); for (let q = 0; q < 41; q += 3) g.rect(x + 5, Y + 1 + q, w - 10, 1, 0x101820); for (let q = 0; q < w; q++) if (q % 8 < 4) g.rect(x + q, Y - 1, 1, 6, 0x2a3034); else g.rect(x + q, Y - 1, 1, 5, 0x1c2227);
  }
  g.fog(0, 84, W, 60, 0x4e5e50, 0.0, 0.58);
  // 전깃줄과 전봇대
  g.rect(66, 30, 4, 116, 0x090d12); g.rect(69, 30, 1, 116, 0x2e3a38); g.rect(56, 40, 24, 2, 0x090d12); g.rect(58, 52, 20, 2, 0x090d12); for (const [a, b, c] of [[41, 60, 16], [53, 74, 18], [46, 38, 12]]) for (let x = 68; x < W; x++) { const u = (x - 68) / (W - 68); g.px(x, Math.round(lerp(a, b, u) + Math.sin(u * Math.PI) * c), 0x080c11, 0.9); }
  // 길과 인도: 젖은 아스팔트가 빛을 되받는다
  const ROAD = [0x0d1318, 0x141c21, 0x1d272a, 0x293433, 0x3a443a, 0x525842, 0x6e6e4a, 0x918856, 0xb8a766];
  for (let y = 134; y < H; y++) for (let x = 0; x < W; x++) { const k = (y - 134) / 136, l = floorLight(x, y) ** 1.15 * flick, grain = noise(x / (5 + k * 12), y / (1.6 + k * 4), 19) - 0.5, wet = noise(x / 46, y / 7, 23) > 0.6 ? 0.5 : 0; g.px(x, y, ROAD[clamp(Math.floor(1.1 + l * 6.6 + grain * (1.6 + l * 2) + wet * (0.4 + l) + (dither(x, y) - 0.5) * 0.8), 0, 8)]); }
  g.rect(0, 141, W, 2, 0x2a342f); g.rect(0, 143, W, 2, 0x0d1317); for (let x = 0; x < W; x++) { const l = floorLight(x, 146) * flick; if (l > dither(x, 141)) g.rect(x, 141, 1, 2, 0x6e6c4a); }
  // 차선: 원근에 맞춰 넓어진다
  for (let i = -3; i < 5; i++) { const x = 240 + i * 118, m = poly([x - 26, 214, x + 30, 214, x + 34, 219, x - 28, 219]); g.each(m, (X, Y) => { if (noise(X / 5, Y / 2, 40) > 0.34) g.px(X, Y, 0x6a6a56, 0.3 + floorLight(X, Y) * 0.4); }); }
  // 멈춰 선 차: 비상등이 깜빡인다
  if (blink) { g.glow(402, 162, 46, 34, 0xff9a30, 0.4, { steps: 6, mul: 0.3 }); g.glow(396, 182, 54, 11, 0xff9a30, 0.42, { steps: 6, mul: 0.6 }); }
  const car = poly([402, 170, 404, 152, 418, 149, 430, 133, 474, 131, 486, 146, 490, 176, 404, 176], 1); g.form(car, [0x080b10, 0x0d1218, 0x141c22, 0x222d32, 0x3a4744, 0x6c705a], { v: 1.4, lx: -1, ly: -1, w: 4, up: 3.4, down: 1 }); g.fill(poly([424, 148, 433, 137, 450, 136, 450, 148]), 0x24343a); g.fill(poly([454, 148, 454, 136, 473, 135, 482, 147]), 0x1a272d); g.line(426, 146, 433, 138, 0x7c8a78); g.rect(405, 158, 14, 1, 0x3a4644); for (const x of [420, 468]) { g.fill(new Mask().oval(x, 176, 8.5, 8), 0x07090d); g.fill(new Mask().oval(x, 176, 4, 3.8), 0x2a3336); } g.rect(403, 160, 5, 4, blink ? 0xffb040 : 0x5c3a1c);
  // 가로등
  for (const o of DEAD) castShadow(g, o);
  g.rect(294, 62, 4, 92, 0x0c1115); g.rect(294, 62, 1, 92, 0x5e624a); g.rect(292, 144, 8, 10, 0x0c1115); g.rect(292, 144, 1, 10, 0x6e6e50); g.rect(291, 154, 10, 2, 0x151b1e); for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 0.5; g.rect(Math.round(270 + Math.cos(a) * 25), Math.round(62 - Math.sin(a) * 18), 3, 2, 0x0c1115); } g.fill(poly([250, 45, 273, 42, 275, 46, 251, 49]), 0x10161a); g.line(251, 44, 273, 41, 0x3c4840); g.rect(253, 48, 18, 2, flick > 0.7 ? 0xfff6cc : 0xb09a5c);
  // 빛기둥: 안개에 몇 단계로 번진다
  for (let y = 49; y < 178; y++) { const u = (y - 49) / 129, half = 9 + u * 104; for (let x = Math.floor(262 - half); x <= 262 + half; x++) { const e = Math.abs(x - 262) / half, k = (1 - e ** 1.6) * (0.4 - u * 0.24) * flick * (0.76 + noise(x / 30 - T * 0, y / 12, 51) * 0.5); const q = Math.floor(clamp(k * 2.4) * 7 + dither(x, y)) / 7; if (q > 0 && x >= 0 && x < W) g.px(x, y, 0xc8ba7a, q * 0.36); } }
  g.glow(262, 49, 74, 44, 0xf4e0a0, 0.62 * flick, { steps: 8, pow: 2, mul: 0.2 });
  for (const o of DEAD.slice(0, 3)) infected(g, o, T);
  g.fog(0, 128, W, 30, 0x56604c, 0.0, 0.16, 5);
  // 검은 웅덩이: 가장자리가 꿈틀거리고 표면은 매끈하게 빛난다
  const edge = (an) => 1 + (noise(Math.cos(an) * 1.7 + 5, Math.sin(an) * 1.7 + 5, 66) - 0.5) * 0.85 + Math.sin(an * 5 + T * Math.PI * 2) * 0.035, pool = (x, y, grow = 0) => { const dx = (x - POOL[0]) / (84 + grow), dy = (y - POOL[1]) / (19 + grow * 0.5); return Math.hypot(dx, dy) / edge(Math.atan2(dy, dx)); };
  const ink = new Mask(); for (let y = 148; y < 214; y++) for (let x = 120; x < 372; x++) if (pool(x, y) < 1) ink.add(x, y);
  // 사방으로 뻗은 가지
  for (const [a, l, w] of [[0.25, 62, 3.4], [2.75, 70, 3.8], [3.5, 40, 2.4], [0.8, 34, 3], [5.6, 44, 2.6], [2.2, 30, 2.8]]) { let x = POOL[0] + Math.cos(a) * 66, y = POOL[1] + Math.sin(a) * 14, d = a; for (let s = 0; s < l; s++) { d += (noise(s * 0.14, a * 9, 71) - 0.5) * 0.42; x += Math.cos(d); y += Math.sin(d) * 0.4; const r = w * (1 - s / l) + 0.7 + (s > l - 5 ? 1.2 : 0) + Math.sin(s * 0.3 - T * Math.PI * 2) * 0.35; ink.oval(x, y, r * 1.5, r * 0.7); } }
  for (let k = 0; k < 26; k++) { const a = hash2(k, 1, 73) * 6.28, d = 1.1 + hash2(k, 2, 73) * 0.7; ink.oval(POOL[0] + Math.cos(a) * 84 * d, POOL[1] + Math.sin(a) * 19 * d, 1 + hash2(k, 3, 73) * 3, 0.8 + hash2(k, 3, 73) * 0.9); }
  g.each(ink, (x, y) => { if (!ink.has(x, y + 1) || !ink.has(x, y + 2)) g.px(x, y + 1, 0x0a0d10, 0.7); });
  const INK = [0x030407, 0x05070c, 0x080c13, 0x0e151d, 0x1c2a31, 0x43534e, 0x958f62, 0xe8d898];
  g.each(ink, (x, y) => {
    const top = !ink.has(x, y - 1), rip = Math.sin(pool(x, y) * 20 - T * Math.PI * 2 + noise(x / 22, y / 6, 9) * 5), refl = clamp(1 - Math.abs(x - 258 + rip * 3) / (6 + Math.abs(y - 176) * 0.5)) * clamp(1 - Math.abs(y - 176) / 17); // 가로등이 비친 세로 줄기
    let v = 1 + rip * 0.8 + refl * 6 * flick + (floorLight(x, y) - 0.5) * 1.2; if (top) v = 5.4 * flick; else if (!ink.has(x, y - 2)) v = Math.max(v, 3.4); if (!ink.has(x, y + 1)) v = Math.max(v, 3); g.px(x, y, INK[clamp(Math.floor(v + dither(x, y) * 0.8), 0, 7)]);
  });
  // 웅덩이에서 올라오는 기포
  for (const [x, y, q] of [[206, 182, 0], [282, 174, 0.35], [238, 189, 0.7], [186, 173, 0.5]]) { const k = (T + q) % 1; if (k < 0.55) { const r = 1 + k * 5; g.form(new Mask().oval(x, y - r * 0.5, r * 1.2, r), INK, { v: 1.4, lx: 0.4, ly: -1, w: 2, up: 3.2, down: 0 }); } else if (k < 0.75) for (const d of [-4, 0, 4]) g.px(x + d, y - 3 - Math.abs(d ? 0 : 2), 0x95905f); }
  for (const o of DEAD.slice(3)) infected(g, o, T);
  // 앞쪽에 옅게 흐르는 안개
  for (let y = 150; y < H; y++) for (let x = 0; x < W; x++) { const a = Math.PI * 2 * T, n = noise(x / 80 + Math.cos(a) * 0.14, y / 16 + Math.sin(a) * 0.1, 91), q = Math.floor(clamp((n - 0.5) * 2.4) * 5 + dither(x, y)) / 5; if (q > 0) g.px(x, y, 0x66705a, q * 0.15); }
  // 대사 상자가 놓이는 아래쪽은 가라앉힌다
  g.fog(0, 214, W, 56, 0x05070b, 0.1, 0.8);
  g.screen(); g.blit(p);
};
