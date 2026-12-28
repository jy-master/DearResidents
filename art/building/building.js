// @ts-check
// 건물 구조: 계단실, 엘리베이터, 관리실, 출입구, 옥상, 외벽, 하늘과 마당.
import { outlook, BACK, FRONT, ROW, MID, WALK, FORE, CELL_W, CELL_H, SLAB, SIDE, CONC, PLASTER, WHITE, WOOD, DARKWOOD, PINE, METAL, BLACK, CLOTH, RED, BLUE, GREEN, YELLOW, PINK, RUBBER, TERRA, RUST, GLASS, OOZE,
  patternOf, formPlane, formRidged, formFlat, formRound, shapePoly, rampFrom, hash2, mix } from './kit.js';
import { shell, floor, ceiling, pane, door, contact, carton, water, plant, chair, calendar, clock, fan } from './rooms.js';

export const STAIRS_W = 120, LIFT_W = 48, WALL_W = 18, OUTSIDE_W = 30, ROOF_H = 114, WORLD_W = 2088, WORLD_H = 1620, GROUND_H = 132, BUILDING_W = CELL_W * 4 + STAIRS_W + LIFT_W + WALL_W * 2, EDGE = (WORLD_W - BUILDING_W) / 2;
/** 넓은 창의 전체 보기에서 월드 양옆으로 더 보이는 하늘과 마당 */
export const SIDE_W = 492, SCENE_W = WORLD_W + SIDE_W * 2;
const r8 = (/** @type {number[]} */ ...c) => rampFrom(c, 8);
const DADO = r8(0x1c3234, 0x3c6060, 0x6a908a, 0xa8c8b6), IVORY = r8(0x4a4438, 0x867e6a, 0xbcb298, 0xe8dec2), WATERPROOF = r8(0x14302a, 0x2c6050, 0x4e8c70, 0x8cbc98), ASPHALT = r8(0x121418, 0x282b31, 0x464a50, 0x74767a), TERRAZZO = r8(0x33322e, 0x67645a, 0x99958a, 0xccc8b8), LEAF = r8(0x101a18, 0x22382c, 0x46603e, 0x84965a);

/** 갈라진 금: 아래로 헤매며 내려간다 */
const crack = (p, x, y, n, c) => { let v = x; for (let j = 0; j < n; j++) { v += p.rnd(j, x) > 0.68 ? 1 : p.rnd(j, x + 9) > 0.72 ? -1 : 0; p.px(v, y + j, 1, 1, c); if (j % 9 === 5) for (let i = 1; i < 5; i++) p.px(v + (x % 2 ? i : -i), y + j + (i >> 1), 1, 1, c); } };
/** 물이 흘러내린 얼룩 */
const streak = (p, x, y, w, n, k = 0.84) => { for (let i = 0; i < w; i++) p.shade(x + i, y, 1, Math.round(n * (0.35 + 0.65 * p.rnd(i, x + y))), k); };
/** 벗겨진 페인트 */
const peel = (p, x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const d = Math.hypot((i / w - 0.5) * 2, (j / h - 0.5) * 2) + (hash2((x + i) >> 1, (y + j) >> 1, 4) - 0.5) * 0.7; if (d < 0.75) p.px(x + i, y + j, 1, 1, d > 0.6 ? mix(c, 0xffffff, 0.25) : c); } };
/** 공용부 벽: 위는 상아색, 아래는 옥색 페인트 */
const common = (p, x, w, h = BACK, line = 40) => {
  p.box(x, 0, w, line, IVORY, 4, { bevel: 0, z: 0.62, pattern: patternOf('streaks', { cell: [18, 3], amount: 0.1 }) }); p.box(x, line, w, h - line, DADO, 4, { bevel: 0, z: 0.62, pattern: patternOf('streaks', { cell: [18, 3], amount: 0.12 }) });
  p.px(x, line, w, 1, DADO[6]); p.px(x, line + 1, w, 1, DADO[2]);
};
const corner = (p, x, w, h = FRONT) => { for (let i = 0; i < 9; i++) { const k = 0.7 + i * 0.033; p.shade(x + i, 0, 1, h, k); p.shade(x + w - 1 - i, 0, 1, h, k); } };
const TUBE = 0xe8f4e0; // 형광등

export const stairs = (p, ground) => {
  const W = STAIRS_W; common(p, 0, W, CELL_H, 34);
  peel(p, 52, 44, 12, 7, DADO[3]); peel(p, 92, 80, 15, 9, DADO[3]); streak(p, 78, 0, 12, 34); streak(p, 40, 36, 9, 46, 0.9); crack(p, 70, 62, 30, DADO[2]);
  pane(p, 88, 8, 20, 21, { bars: true, beam: false });
  door(p, 8, METAL, 3); p.px(12, 24, 18, 24, METAL[3]); p.box(14, 26, 14, 15, GLASS, 2); p.px(17, 28, 1, 9, GLASS[5]); p.px(28, 52, 4, 2, METAL[7]); p.px(12, 60, 18, 14, METAL[3]); p.px(12, 74, 18, 1, METAL[5]); // 층마다 복도로 나가는 방화문
  corner(p, 0, W, CELL_H);
  // 오르는 두 줄: 앞줄은 왼쪽 층 바닥에서 오른쪽 참으로, 뒷줄은 참에서 위층으로
  const L = 36, R = 98, mid = 50, N = 10, tread = (R - L) / N, rise = (FRONT - mid) / N;
  const flight = (y0, dir, ramp, body, z, off) => {
    for (let i = 0; i < N; i++) {
      const xa = Math.round(dir > 0 ? L + i * tread : R - (i + 1) * tread), xb = Math.round(dir > 0 ? L + (i + 1) * tread : R - i * tread), t = xb - xa, y = Math.round(y0 - (i + 1) * rise) + off;
      p.box(xa, y, t, Math.round(rise) + 9, ramp, body, { bevel: 0, z, pattern: patternOf('grain', { cell: 3 }) }); p.px(xa, y, t, 1, ramp[Math.min(7, body + 3)], { ny: -0.8 }); p.px(xa, y + 1, t, 1, ramp[body + 1]); p.px(dir > 0 ? xa : xb - 1, y + 2, 1, Math.round(rise), ramp[body - 2]); p.px(xa, y + 1, 1, 1, YELLOW[4]); p.px(xa + 2, y + 1, 1, 1, YELLOW[4]); p.px(xa + 4, y + 1, 1, 1, YELLOW[4]);
      p.px(xa, y + Math.round(rise) + 8, t, 1, ramp[Math.max(0, body - 3)]);
    }
    const rail = dir > 0 ? 5 : 3; for (let i = 0; i <= R - L; i++) { const x = dir > 0 ? L + i : R - i, y = Math.round(y0 - (i / tread) * rise) + off - 24; if (i % 6 === 3) { p.px(x, y + 3, 1, 21, METAL[rail]); } p.px(x, y, 1, 3, WOOD[rail], { ny: -0.5 }); p.px(x, y, 1, 1, WOOD[rail + 2]); p.px(x, y + 14, 1, 1, METAL[rail - 1]); }
  };
  for (const off of [CELL_H, 0]) { flight(mid, -1, CONC, 3, 0.55, off); if (off) continue;
    p.box(R, mid, W - R, 9, CONC, 4, { bevel: 0, z: 0.5, pattern: patternOf('grain', { cell: 3 }) }); p.px(R, mid, W - R, 1, CONC[7]); p.px(R, mid + 8, W - R, 1, CONC[1]); p.shade(R - 6, mid + 9, W - R + 6, 5, 0.6); }
  p.px(R + 16, mid - 24, 1, 24, METAL[4]); p.px(R, mid - 24, 18, 3, WOOD[4]); p.px(R, mid - 24, 18, 1, WOOD[6]);
  for (let i = 0; i < R - L; i++) { const y = Math.round(FRONT - (i / tread) * rise) + 10; for (let j = 0; j < 12; j++) p.shade(L + i, y + j, 1, 1, 0.55 + j * 0.037); } // 앞줄 계단 밑 그늘
  flight(FRONT, 1, CONC, 5, 0.46, 0);
  const slab = (x, w) => { p.box(x, BACK + 2, w, FRONT - BACK - 2, TERRAZZO, 4, { z: 0.55, form: formPlane({ pitch: 52 }), pattern: patternOf('marks', { amount: 0.2 }) }); p.shade(x, BACK + 2, w, 3, 0.65); p.box(x, FRONT, w, SLAB, CONC, 4, { bevel: 0, z: 0.42, pattern: patternOf('grain', { cell: 3 }) }); p.px(x, FRONT, w, 1, CONC[7]); p.px(x, CELL_H - 1, w, 1, CONC[1]); };
  if (ground) { p.box(L, FRONT, W - L, SLAB, CONC, 4, { bevel: 0, z: 0.42, pattern: patternOf('grain', { cell: 3 }) }); p.px(L, FRONT, W - L, 1, CONC[7]); p.px(L, CELL_H - 1, W - L, 1, CONC[1]); carton(p, 86, FRONT - 21, 22, 20, 1); p.box(74, FRONT - 13, 11, 12, BLUE, 3); p.px(73, FRONT - 14, 13, 2, BLUE[5]); } // 1층: 계단 밑 창고
  slab(0, L);
  // 비상구 표시등
  const e = p.light === 'unlit' ? 0 : 130; p.box(12, 9, 19, 8, GREEN, 3, { z: 0.55, emis: e * 0.5 }); p.px(14, 11, 2, 2, WHITE[7], { emis: e }); p.px(13, 13, 4, 2, WHITE[7], { emis: e }); p.px(19, 12, 9, 1, WHITE[7], { emis: e }); p.px(19, 14, 6, 1, WHITE[7], { emis: e }); p.lamp(21, 16, 0x50e098, p.light === 'dark' ? 0.24 : 0.16, 36, { always: p.light !== 'unlit' });
  p.box(44, 1, 26, 3, WHITE, 4, { z: 0.44 }); p.px(45, 4, 24, 2, p.on ? 0xf4fae8 : GLASS[3], { emis: p.on ? 200 : 0 }); p.lamp(57, 18, TUBE, 0.5, 96); p.lamp(84, 96, TUBE, 0.12, 60);
  for (const x of [0, W - SIDE]) p.box(x, 0, SIDE, CELL_H, CONC, 4, { bevel: 0, z: 0.38, pattern: patternOf('grain', { cell: 3 }) }); p.px(SIDE - 1, 0, 1, CELL_H, PLASTER[5]); p.px(W - SIDE, 0, 1, CELL_H, PLASTER[3]);
};

/** 문이 옆으로 밀려난 거리(px). 열림 네 장. 닫을 때는 거꾸로 쓴다 */
export const LIFT_GAPS = [3, 6, 9, 11];
/** 승강기 안: 스테인리스 벽, 손잡이, 거울, 천장등. 문짝은 사람 앞에 오는 층(p.fore)이다 */
const cabin = (p, y, gap) => {
  p.px(10, y, 24, BACK - y, METAL[2]); for (const [x, d] of [[10, 1], [31, -1]]) for (let i = 0; i < 3; i++) p.px(d > 0 ? x + i : x + 2 - i, y + 2 + i, 1, BACK - y - 3 - i * 2, METAL[3 + i], { nx: d * 0.5 }); // 옆벽
  p.box(13, y + 4, 18, 52, METAL, 4, { bevel: 0, pattern: patternOf('streaks', { cell: [22, 2], along: 'v', amount: 0.2 }) }); p.px(13, y + 4, 18, 1, METAL[2]); p.px(21, y + 5, 1, 51, METAL[3]); p.px(22, y + 5, 1, 51, METAL[5]);
  p.box(15, y + 9, 14, 21, GLASS, 3, { bevel: 0 }); p.px(15, y + 9, 14, 1, METAL[7]); p.px(15, y + 30, 14, 1, METAL[2]); for (let i = 0; i < 9; i++) p.px(26 - i, y + 11 + i * 2, 2, 2, GLASS[5]); // 거울
  p.px(13, y + 38, 18, 2, METAL[7]); p.px(13, y + 40, 18, 1, METAL[2]); for (const x of [15, 28]) p.px(x, y + 39, 1, 3, METAL[3]); // 손잡이
  p.box(31, y + 26, 2, 12, BLACK, 3, { bevel: 0 }); for (let i = 0; i < 4; i++) p.px(31, y + 27 + i * 3, 1, 1, i === 1 ? 0xf0a040 : METAL[6], { emis: i === 1 ? 190 : 0 }); // 단추판
  for (let j = 0; j < 6; j++) p.px(13 - Math.ceil(j / 2), y + 56 + j, 18 + Math.ceil(j / 2) * 2, 1, j ? CONC[3 + (j >> 1)] : CONC[1], { ny: -0.7 }); // 바닥
  p.px(12, y + 1, 20, 2, 0xf4f8e8, { emis: 220 }); p.px(11, y + 3, 22, 1, METAL[6], { emis: 90 }); p.lamp(22, y + 12, 0xf4ecdc, 0.26, 34);
  p.fore(() => { for (const s of [0, 1]) { const w = 12 - gap, x = s ? 34 - w : 10; p.box(x, y, w, BACK - y, METAL, 5, { bevel: 0, z: 0.4, pattern: patternOf('streaks', { cell: [22, 2], along: 'v', amount: 0.25 }) }); if (w > 4) p.px(s ? x + w - 3 : x + 2, y + 1, 1, BACK - y - 2, METAL[7]); p.px(s ? x : x + w - 1, y, 1, BACK - y, METAL[7]); if (w > 2) p.px(s ? x + 1 : x + w - 2, y, 1, BACK - y, BLACK[2]); p.px(x, BACK - 14, w, 1, METAL[3]); p.shade(x, y, w, 3, 0.55);
    if (s && gap < 9) p.px(25 + gap, 33, Math.min(8, 34 - 25 - gap), 12, CLOTH[6]); } }); // 안내문은 오른쪽 문짝과 함께 밀려난다
};
export const elevator = (p, open = -1) => {
  const W = LIFT_W, y = 20, x0 = SIDE, w = W - SIDE * 2; common(p, x0, w); floor(p, x0, w, TERRAZZO, 4, 'tile'); streak(p, 34, 2, 9, 30); corner(p, x0, w);
  p.box(7, y - 4, 30, BACK - y + 4, METAL, 2, { z: 0.6 }); p.px(7, y - 4, 30, 1, METAL[5]);
  if (open >= 0) cabin(p, y, LIFT_GAPS[open]); else { for (const x of [10, 22]) { p.box(x, y, 12, BACK - y, METAL, 5, { z: 0.58, pattern: patternOf('streaks', { cell: [22, 2], along: 'v', amount: 0.25 }) }); p.px(x + 2, y + 1, 1, BACK - y - 2, METAL[7]); p.px(x + 9, y + 1, 1, BACK - y - 2, METAL[4]); }
  p.px(21, y, 2, BACK - y, BLACK[1]); p.shade(10, y, 24, 3, 0.55); p.px(10, BACK - 14, 24, 1, METAL[3]);
  for (let i = 0; i < 9; i++) p.line(12 + ((i * 7) % 19), 52 + ((i * 5) % 22), 15 + ((i * 7) % 19), 50 + ((i * 5) % 22), METAL[3]); } // 긁힌 자국
  p.box(12, 7, 20, 9, BLACK, 2, { z: 0.57 }); p.px(12, 7, 20, 1, METAL[5]); // 층 표시기. 숫자는 게임이 얹는다
  p.box(39, 46, 4, 11, METAL, 6, { z: 0.57 }); p.px(40, 48, 2, 2, 0xf0a040, { emis: p.on ? 190 : 0 }); p.px(40, 53, 2, 2, METAL[2]);
  if (open < 0) { p.px(25, 33, 8, 12, CLOTH[6]); p.px(26, 35, 6, 1, RED[4]); for (let i = 0; i < 3; i++) p.px(26, 38 + i * 2, 5 - (i % 2), 1, CLOTH[2]); p.px(28, 33, 2, 1, YELLOW[5]); } // 안내문
  p.px(9, BACK + 1, 26, 2, METAL[3]); p.px(9, BACK + 1, 26, 1, BLACK[2]); ceiling(p, 22, 16, TUBE, 0.42, 84); shell(p, W);
};

/** 관리실: CCTV 벽, 안내 방송 장비, 열쇠함, 간이침대. 주인공이 지내는 곳 */
export const office = (p) => {
  const x = SIDE, w = CELL_W - SIDE * 2, f = ROW, live = p.light !== 'unlit'; common(p, x, w); p.px(x, 0, w, 2, WHITE[4]); floor(p, x, w, TERRAZZO, 4, 'tile'); streak(p, 158, 2, 12, 40); crack(p, 326, 4, 38, IVORY[2]); corner(p, x, w);
  // CCTV 화면 여덟 대
  p.shade(13, 12, 116, 46, 0.6); p.box(11, 9, 116, 46, BLACK, 2, { z: 0.57 });
  const c = live ? [0x142c30, 0x2c5454, 0x54867c, 0xa4d4bc] : [0x101418, 0x161c20, 0x1c2428, 0x242c30], e = live ? 105 : 0;
  for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) {
    const X = 13 + i * 28, Y = 11 + j * 22, k = j * 4 + i; p.box(X, Y, 27, 20, BLACK, 4, { z: 0.56 }); p.px(X + 1, Y + 1, 25, 17, c[1], { emis: e }); p.px(X + 23, Y + 18, 1, 1, 0x70e080, { emis: live ? 160 : 0 });
    if (k === 6) { for (let q = 0; q < 170; q++) p.px(X + 1 + Math.floor(p.rnd(q, 3) * 25), Y + 1 + Math.floor(p.rnd(q, 4) * 17), 2, 1, c[q % 4], { emis: e }); continue; } // 신호 없는 화면
    if (k % 3 === 0) { for (let r = 0; r < 17; r++) { const s = Math.round(4 + r * 0.55); p.px(X + 13 - s, Y + 1 + r, s * 2, 1, r < 6 ? c[0] : c[2], { emis: e }); } for (const [a, b, h] of [[3, 3, 14], [21, 3, 14], [7, 4, 9], [17, 4, 9]]) p.px(X + a, Y + b, 3, h, c[0], { emis: e }); p.px(X + 11, Y + 2, 5, 1, c[3], { emis: e }); } // 복도
    else if (k % 3 === 1) { p.px(X + 1, Y + 1, 25, 7, c[0], { emis: e }); p.px(X + 1, Y + 8, 25, 10, c[2], { emis: e }); for (let q = 0; q < 4; q++) p.line(X + 3 + q * 6, Y + 17, X + 6 + q * 5, Y + 9, c[3], { emis: e }); p.box(X + 5, Y + 6, 8, 4, BLACK, 3, { emis: e * 0.6 }); if (k === 4) { p.px(X + 17, Y + 5, 3, 3, c[0], { emis: e }); p.px(X + 16, Y + 8, 4, 7, c[0], { emis: e }); p.px(X + 20, Y + 8, 2, 1, c[0], { emis: e }); } } // 주차장과 누군가
    else { p.px(X + 6, Y + 3, 15, 15, c[0], { emis: e }); p.px(X + 8, Y + 4, 5, 14, c[2], { emis: e }); p.px(X + 14, Y + 4, 5, 14, c[2], { emis: e }); p.px(X + 1, Y + 1, 25, 2, c[3], { emis: e * 0.8 }); } // 현관
    p.px(X + 2, Y + 2, 4, 1, c[3], { emis: e }); p.px(X + 2, Y + 16, 7, 1, c[3], { emis: e }); for (let r = 2; r < 18; r += 3) p.px(X + 1, Y + r, 25, 1, mix(c[1], 0, 0.35), { emis: e * 0.7 });
  }
  if (live) { p.lamp(40, 44, 0x70d8c0, p.on ? 0.3 : 0.42, 66, { always: true }); p.lamp(98, 44, 0x70d8c0, p.on ? 0.3 : 0.42, 66, { always: true }); }
  // 책상, 방송 마이크와 앰프, 전화기, 일지
  contact(p, 11, 122, f + 2); p.box(12, f - 22, 30, 23, WOOD, 3); for (const y of [20, 13, 6]) { p.px(13, f - y, 28, 1, WOOD[1]); p.px(24, f - y + 3, 6, 1, METAL[6]); } p.box(126, f - 22, 5, 23, WOOD, 3); p.px(42, f - 19, 84, 2, WOOD[1]); p.box(10, f - 26, 124, 4, WOOD, 5, { z: 0.46 }); p.px(10, f - 26, 124, 1, WOOD[7]);
  p.box(14, f - 40, 32, 14, METAL, 3, { z: 0.45 }); p.px(15, f - 39, 30, 1, METAL[5]); for (let i = 0; i < 6; i++) p.oval(18 + i * 4, f - 35, 1.5, 1.5, BLACK, 4); for (let i = 0; i < 6; i++) p.px(17 + i * 2, f - 30, 1, 2, i < 4 ? 0x70e080 : 0xf06040, { emis: live ? 190 : 0 }); p.px(32, f - 32, 12, 5, BLACK[1]); p.px(33, f - 30, 7, 1, 0xf0a040, { emis: live ? 170 : 0 }); // 방송 앰프
  p.box(52, f - 28, 12, 3, BLACK, 4, { z: 0.44 }); p.line(58, f - 29, 61, f - 40, METAL[6]); p.oval(63, f - 42, 3.5, 3, BLACK, 5, { z: 0.43 }); p.px(54, f - 28, 2, 1, 0xf05040, { emis: live ? 200 : 0 }); // 마이크
  p.poly([76, f - 27, 92, f - 27, 95, f - 25, 73, f - 25], CLOTH, 6, { z: 0.44 }); p.px(77, f - 27, 6, 1, BLUE[4]); p.px(85, f - 28, 5, 1, YELLOW[5]); p.box(100, f - 32, 14, 7, RED, 3, { z: 0.45 }); p.box(98, f - 34, 18, 4, RED, 4, { z: 0.44 }); for (let i = 0; i < 3; i++) p.px(104 + i * 2, f - 29, 1, 1, CLOTH[6]); p.box(120, f - 32, 6, 7, WHITE, 6, { z: 0.44 }); p.px(126, f - 30, 2, 3, WHITE[4]);
  p.line(68, f - 26, 68, f - 44, METAL[4]); p.line(68, f - 44, 76, f - 47, METAL[5]); p.poly([74, f - 50, 81, f - 47, 79, f - 42, 73, f - 45], GREEN, 4); if (p.on) p.px(75, f - 43, 4, 1, 0xfff0c0, { emis: 210 }); p.lamp(80, f - 36, 0xffc070, 0.36, 44); // 책상 등
  chair(p, 60, BLUE, 3);
  // 접수창구, 열쇠함, 근무표와 시계
  p.box(140, 14, 40, 36, WHITE, 3, { z: 0.6 }); outlook(p, 143, 17, 34, 25, [[0, 0.5, 0.3], [0.62, 0.4, 0.3], [0.3, 0.66, 0.34, true]]); for (let i = 0; i < 6; i++) p.px(143, 17 + i * 2, 34, 1, CLOTH[4]); p.px(176, 29, 1, 9, CLOTH[4]); p.px(159, 17, 2, 25, WHITE[4]); p.box(138, 44, 44, 4, WOOD, 5, { z: 0.57 }); p.px(149, 40, 9, 3, CLOTH[6]); p.box(166, 38, 5, 6, METAL, 5);
  p.shade(190, 16, 36, 34, 0.7); p.box(188, 13, 36, 34, METAL, 3, { z: 0.58 }); p.px(190, 15, 32, 30, WOOD[2]); for (let j = 0; j < 4; j++) { p.px(190, 16 + j * 7, 32, 1, WOOD[4]); for (let i = 0; i < 8; i++) { const a = p.rnd(i + 3, j + 11); if (a < 0.12) continue; const X = 191 + i * 4; p.px(X, 17 + j * 7, 2, 2, YELLOW[6]); p.px(X, 19 + j * 7, 1, 3, METAL[a > 0.5 ? 7 : 5]); if (a > 0.7) p.px(X + 1, 20 + j * 7, 1, 2, [RED, BLUE, GREEN][i % 3][5]); } } p.box(224, 14, 4, 32, METAL, 4, { z: 0.57 }); // 열쇠함 30칸
  calendar(p, 234, 14); clock(p, 254, 11); p.shade(253, 32, 30, 20, 0.75); p.box(251, 30, 30, 20, WHITE, 5, { z: 0.59 }); for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) p.px(253 + i * 5, 33 + j * 3, 4, 1, (i * 3 + j) % 5 ? mix(BLUE[4], WHITE[5], 0.3) : RED[4]);
  // 캐비닛, 접이 선반의 전기 포트, 난로
  contact(p, 142, 36, f); p.box(142, f - 36, 36, 35, METAL, 3); for (const X of [144, 161]) { p.box(X, f - 33, 15, 30, METAL, 4, { z: 0.49 }); for (let i = 0; i < 4; i++) if (i < 3) p.px(X + 3, f - 30 + i * 2, 9, 1, METAL[2]); p.box(X + 11, f - 19, 2, 5, METAL, 6); p.px(X + 3, f - 22, 6, 3, CLOTH[6]); } streak(p, 144, f - 8, 24, 5, 0.75); p.box(148, f - 45, 12, 9, PINE, 4, { z: 0.47 }); p.oval(169, f - 40, 5, 4, YELLOW, 5, { z: 0.47 }); p.px(163, f - 37, 13, 1, YELLOW[3]);
  contact(p, 186, 40, f); p.box(186, f - 26, 40, 3, PINE, 4, { z: 0.47 }); p.box(188, f - 23, 36, 21, PINE, 3); p.px(206, f - 22, 1, 19, PINE[1]); p.px(202, f - 14, 2, 3, METAL[6]); p.px(209, f - 14, 2, 3, METAL[6]); p.box(190, f - 37, 10, 11, METAL, 6, { z: 0.45 }); p.px(191, f - 39, 8, 2, BLACK[3]); p.px(200, f - 35, 2, 6, BLACK[3]); for (const [d, c2] of [[205, RED], [210, YELLOW], [215, RED]]) { p.box(d, f - 32, 5, 6, c2, 5); p.px(d, f - 32, 5, 1, WHITE[6]); } p.px(221, f - 30, 3, 4, WHITE[6]); // 컵라면
  contact(p, 236, 22, f + 1); p.box(236, f - 26, 22, 25, METAL, 3); p.box(238, f - 23, 18, 15, BLACK, 2, { z: 0.49 }); for (let j = 0; j < 5; j++) p.px(239, f - 21 + j * 3, 16, 1, p.on ? 0xff7838 : METAL[3], { emis: p.on ? 190 : 0 }); p.lamp(247, f - 15, 0xff7030, 0.4, 46); p.px(240, f - 5, 3, 2, METAL[6]); p.box(242, f - 37, 10, 9, METAL, 5, { z: 0.45 }); p.px(251, f - 35, 3, 1, METAL[6]); p.px(243, f - 39, 8, 1, BLACK[3]); // 난로와 주전자
  // 걸린 제복과 모자, 우산
  p.px(292, 16, 44, 2, WOOD[4]); const u = shapePoly([298, 19, 311, 19, 317, 25, 314, 52, 296, 52, 292, 25]); p.shade(294, 24, 25, 30, 0.75); p.shape(u, BLUE, 3, { z: 0.57, form: formRidged(formFlat(), { along: 'v', period: 5 }) }); p.px(304, 20, 1, 30, BLUE[1]); p.px(299, 28, 4, 2, YELLOW[6]); p.px(308, 28, 4, 1, WHITE[6]); for (let i = 0; i < 3; i++) p.px(305, 30 + i * 6, 1, 1, YELLOW[5]); p.box(322, 18, 12, 6, BLUE, 2, { z: 0.57 }); p.px(320, 24, 16, 2, BLACK[2]); p.px(327, 20, 2, 2, YELLOW[6]);
  // 간이침대
  const g = MID; contact(p, 290, 74, g); for (const X of [290, 359]) { p.box(X, g - 30 + (X > 300 ? 10 : 0), 3, 29 - (X > 300 ? 10 : 0), METAL, 5, { z: 0.47 }); } p.box(290, g - 30, 14, 3, METAL, 5, { z: 0.47 }); p.box(293, g - 13, 67, 4, METAL, 3); p.box(294, g - 20, 65, 8, GREEN, 3, { bevel: 2, z: 0.47 }); p.box(295, g - 26, 17, 7, WHITE, 5, { bevel: 2, z: 0.46 }); const q = shapePoly([316, g - 23, 334, g - 25, 360, g - 21, 361, g - 8, 316, g - 11]); p.shape(q, RUST, 5, { z: 0.45, pattern: patternOf('streaks', { cell: [9, 2], amount: 0.2 }) }); p.line(317, g - 22, 334, g - 24, RUST[7]); for (let i = 0; i < 5; i++) p.line(322 + i * 8, g - 22, 320 + i * 8, g - 12, RUST[3]); p.px(316, g - 17, 45, 1, RED[4]); for (const X of [312, 340]) p.px(X, g - 9, 2, 8, METAL[3]);
  p.box(268, f - 22, 14, 21, PINE, 4); p.px(270, f - 12, 10, 1, PINE[2]); p.px(273, f - 17, 4, 1, METAL[6]); p.box(271, f - 31, 8, 9, BLACK, 4, { z: 0.45 }); p.line(278, f - 32, 282, f - 44, METAL[6]); p.px(272, f - 29, 4, 3, METAL[4]); p.px(277, f - 24, 1, 1, 0xf05040, { emis: live ? 190 : 0 }); // 라디오
  p.fore(() => { contact(p, 214, 26, FORE); carton(p, 214, FORE - 16, 24, 16, 2); contact(p, 246, 14, FORE); p.box(246, FORE - 13, 12, 13, RED, 4, { z: 0.36 }); p.px(248, FORE - 16, 8, 2, BLACK[3]); p.px(248, FORE - 9, 8, 4, YELLOW[5]); });
  ceiling(p, 92, 34, TUBE, 0.36, 110); ceiling(p, 206, 34, TUBE, 0.5, 124); ceiling(p, 322, 28, 0xffd8a0, 0.42, 100); shell(p);
};

/** 출입구와 로비: 우편함, 유리문, 게시판, 막다 만 바리케이드 */
export const entrance = (p) => {
  const x = SIDE, w = CELL_W - SIDE * 2, f = ROW; common(p, x, w); p.px(x, 0, w, 2, WHITE[4]); floor(p, x, w, TERRAZZO, 5, 'tile'); streak(p, 104, 2, 12, 44); streak(p, 262, 2, 10, 34); crack(p, 116, 6, 46, IVORY[2]); corner(p, x, w);
  // 우편함 30칸
  p.shade(15, 17, 84, 52, 0.7); p.box(12, 14, 84, 52, METAL, 3, { z: 0.58 }); for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { const X = 14 + i * 13 + (i > 2 ? 2 : 0), Y = 16 + j * 10, a = p.rnd(i, j + 40); p.box(X, Y, 12, 9, METAL, 5, { z: 0.57 }); p.px(X + 2, Y + 2, 8, 2, BLACK[1]); p.px(X + 2, Y + 6, 3, 1, YELLOW[5]); p.px(X + 9, Y + 5, 2, 2, METAL[3]); if (a > 0.5) { p.px(X + 3, Y + (a > 0.75 ? 0 : 1), 6, 3, [CLOTH[7], YELLOW[6], CLOTH[6], RED[5]][Math.floor(a * 40) % 4]); p.px(X + 3, Y + (a > 0.75 ? 2 : 3), 6, 1, CLOTH[3]); } }
  contact(p, 14, 48, f); carton(p, 14, f - 20, 26, 19, 2); carton(p, 41, f - 14, 20, 13, 1); for (let k = 0; k < 9; k++) { const X = 66 + Math.floor(p.rnd(k, 3) * 50), Y = BACK + 4 + Math.floor(p.rnd(k, 4) * 20); p.px(X, Y, 6, 2, CLOTH[5 + (k % 3)], { ny: -0.7 }); p.px(X + 1, Y, 3, 1, CLOTH[3], { ny: -0.7 }); }
  // 유리 현관문: 바깥 마당이 비친다
  const day = p.light === 'unlit', X0 = 130, X1 = 246;
  p.box(X0 - 5, 9, X1 - X0 + 10, BACK - 8, METAL, 4, { z: 0.6 }); p.px(X0, 12, X1 - X0, 7, BLACK[2]);
  const { glare } = outlook(p, X0, 21, X1 - X0, 48, [[0, 0.34, 0.16], [0.3, 0.44, 0.14], [0.52, 0.28, 0.12], [0.8, 0.4, 0.14], [0.1, 0.56, 0.18, true], [0.4, 0.62, 0.16, true], [0.64, 0.5, 0.18, true], [0.9, 0.6, 0.1, true]]);
  const lot = p.morning ? ASPHALT[5] : ASPHALT[2], car = p.morning ? [BLACK[4], GLASS[4], RED[4]] : [BLACK[2], GLASS[1], RED[2]]; p.view(X0, 69, X1 - X0, 12, lot); p.view(150, 60, 30, 9, car[0]); p.view(155, 55, 18, 6, car[1]); p.view(151, 63, 2, 2, car[2]); // 바깥에 선 차
  for (const X of [128, 156, 185, 217, 245]) { const k = X === 185 ? 6 : 4; p.box(X, 19, k, BACK - 18, METAL, 5, { z: 0.57 }); p.px(X, 19, 1, BACK - 18, METAL[7]); } p.box(X0, 74, X1 - X0, 7, METAL, 4, { z: 0.57 }); for (const X of [178, 194]) { p.box(X, 42, 3, 20, METAL, 6, { z: 0.55 }); p.px(X, 42, 1, 20, WHITE[7]); }
  for (const X of [134, 162, 193, 223]) for (let j = 0; j < 17; j++) p.view(X + 15 - j, 24 + j, j % 5 ? 2 : 3, 1, glare);
  p.box(160, 36, 17, 21, CLOTH, 6, { z: 0.56 }); p.px(162, 39, 13, 2, RED[4]); for (let j = 0; j < 5; j++) p.px(162, 43 + j * 2, 12 - ((j * 3) % 5), 1, CLOTH[2]); p.px(159, 35, 4, 2, YELLOW[6]); p.px(174, 35, 4, 2, YELLOW[6]); // 출입 통제 안내문
  for (const [xa, ya, xb, yb] of [[186, 34, 246, 47], [186, 50, 246, 33]]) for (let i = 0; i <= xb - xa; i++) { const y = Math.round(ya + ((yb - ya) * i) / (xb - xa)); p.px(xa + i, y, 1, 4, (i >> 2) % 2 ? BLACK[2] : YELLOW[5]); } // 통제 테이프
  const g = p.light === 'unlit' ? 0 : 140; p.box(174, 2, 28, 10, GREEN, 3, { z: 0.55, emis: g * 0.5 }); p.px(177, 4, 2, 2, WHITE[7], { emis: g }); p.px(176, 6, 5, 2, WHITE[7], { emis: g }); p.px(177, 8, 1, 2, WHITE[7], { emis: g }); p.px(180, 8, 1, 2, WHITE[7], { emis: g }); p.px(185, 5, 13, 1, WHITE[7], { emis: g }); p.px(185, 8, 9, 1, WHITE[7], { emis: g });
  if (day) p.lamp(188, 58, 0xf0d8bc, 0.5, 130, { always: true }); else p.lamp(188, 56, 0x6c94dc, p.on ? 0.24 : 0.4, 110, { always: true });
  p.shape(shapePoly([140, BACK + 5, 236, BACK + 5, 242, BACK + 17, 134, BACK + 17]), RUBBER, 4, { z: 0.55, form: formPlane({ pitch: 52 }), pattern: patternOf('panels', { cell: [6, 6], relief: 1 }) }); // 발판
  p.box(253, 44, 10, 20, METAL, 4, { z: 0.57 }); p.px(255, 46, 6, 5, 0x3c7088, { emis: p.light === 'unlit' ? 0 : 120 }); for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) p.px(255 + i * 2, 54 + j * 2, 1, 1, METAL[7]); // 공동현관 인터폰
  // 게시판
  p.shade(277, 16, 82, 42, 0.7); p.box(274, 13, 84, 42, WOOD, 3, { z: 0.58 }); p.px(277, 16, 78, 36, GREEN[2]); [[280, 18, 17, 22, CLOTH[6]], [300, 17, 14, 14, YELLOW[6]], [317, 18, 13, 20, CLOTH[7]], [300, 34, 15, 16, CLOTH[6]], [333, 17, 10, 14, 0xe0a898], [319, 41, 20, 9, CLOTH[5]], [346, 18, 8, 11, CLOTH[6]], [343, 34, 11, 15, YELLOW[7]]].forEach(([a, b, c, d, k], n) => { p.shade(a + 1, b + 1, c, d, 0.7); p.px(a, b, c, d, k); p.px(a + 2, b + 3, c - 4, 2, n % 2 ? RED[4] : BLACK[4]); for (let j = 7; j < d - 1; j += 2) p.px(a + 2, b + j, c - 4 - ((j + n) % 4), 1, CLOTH[2]); p.px(a + (c >> 1), b, 2, 2, [RED, BLUE][n % 2][5]); });
  // 긴 의자, 소화기, 화분
  contact(p, 278, 56, f + 1); p.box(278, f - 15, 56, 4, WOOD, 5, { z: 0.46 }); p.px(278, f - 15, 56, 1, WOOD[7]); for (const X of [282, 326]) p.box(X, f - 11, 3, 12, METAL, 3); water(p, 284, f - 32); p.box(308, f - 25, 16, 10, BLUE, 3, { bevel: 2, z: 0.45 }); p.px(312, f - 28, 8, 3, BLUE[2]);
  contact(p, 253, 9, f); p.box(253, f - 24, 9, 23, RED, 4, { z: 0.47, form: formRound({ of: 'cylinder', box: [253, f - 24, 9, 23] }) }); p.px(255, f - 28, 5, 4, BLACK[2]); p.px(254, f - 16, 7, 6, WHITE[6]); p.line(260, f - 27, 264, f - 14, BLACK[2]); plant(p, 344, 44, BLUE); plant(p, 104, 50, TERRA);
  p.fore(() => { contact(p, 206, 56, FORE); for (const [a, b, h, s] of [[206, FORE - 12, 12, 34], [212, FORE - 23, 11, 30]]) { p.box(a, b, s, h, WOOD, 4, { z: 0.36 }); for (let i = 5; i < s; i += 7) p.px(a + i, b, 1, h, WOOD[1]); p.px(a, b, s, 1, WOOD[6]); } const s = shapePoly([238, FORE - 1, 262, FORE - 30, 266, FORE - 28, 243, FORE]); p.shape(s, METAL, 4, { z: 0.35 }); p.line(239, FORE - 2, 262, FORE - 29, METAL[7]); p.line(247, FORE, 258, FORE - 22, METAL[3]); }); // 팔레트와 접이 의자
  ceiling(p, 56, 32, TUBE, 0.5, 120); ceiling(p, 312, 32, TUBE, 0.5, 120); p.lamp(188, 24, TUBE, 0.2, 90); shell(p);
};

/** 바깥벽 한 층: 잘린 벽 단면(안쪽)과 그 바깥에 붙은 것들. 왼쪽 벽 기준으로 그린다 */
export const facade = (p, kind) => {
  const x = OUTSIDE_W; p.box(x, 0, WALL_W, CELL_H, CONC, 4, { bevel: 0, z: 0.42, pattern: patternOf('grain', { cell: 4 }) });
  p.box(x, 0, 4, CELL_H, PLASTER, 5, { bevel: 0, z: 0.41, wear: 0.4 }); p.px(x + 4, 0, 1, CELL_H, CONC[1]); p.px(x + 5, 0, 1, CELL_H, CONC[5]); for (const X of [x + 9, x + 14]) for (let j = 1; j < CELL_H; j++) if (j % 14 < 12) p.px(X, j, 1, 1, RUST[j % 5 ? 3 : 5]); for (let k = 0; k < 20; k++) p.px(x + 6 + Math.floor(p.rnd(k, 1) * 11), Math.floor(p.rnd(k, 2) * CELL_H), 2, 1, CONC[k % 2 ? 6 : 2]);
  p.box(x - 2, FRONT, WALL_W + 2, SLAB, CONC, 5, { bevel: 0, z: 0.4, pattern: patternOf('grain', { cell: 3 }) }); p.px(x - 2, FRONT, WALL_W + 2, 1, CONC[7]); p.px(x - 2, CELL_H - 1, WALL_W + 2, 1, CONC[1]); streak(p, x, 0, 4, 40, 0.7);
  p.tube(x - 5, 0, 4, CELL_H, kind % 2 ? WHITE : METAL, 4, { up: true, z: 0.4 }); for (const j of [16, 74]) p.box(x - 6, j, 7, 3, METAL, 3, { z: 0.39 }); // 홈통
  if (kind === 1 || kind === 3) { const y = 40; p.box(1, y + 26, 25, 2, METAL, 2); p.line(4, y + 28, 24, y + 42, METAL[3]); p.box(1, y, 24, 26, WHITE, 4, { z: 0.38 }); p.px(2, y + 1, 22, 1, WHITE[6]); p.oval(11, y + 13, 9.5, 10, METAL, 1, { z: 0.37 }); for (let j = -8; j <= 8; j += 3) { const k = Math.round(Math.sqrt(90 - j * j)); p.px(11 - k, y + 13 + j, k * 2, 1, METAL[5]); } p.oval(11, y + 13, 2.5, 2.5, METAL, 5, { z: 0.36 }); p.px(21, y + 4, 3, 18, WHITE[3]); streak(p, 4, y + 18, 16, 9, 0.7); p.line(22, y, 26, y - 16, WHITE[5]); p.line(23, y, 27, y - 16, WHITE[4]); } // 실외기
  if (kind === 2) { const s = shapePoly([5, 30, 10, 27, 22, 42, 18, 47]); p.shape(s, METAL, 5, { z: 0.38 }); p.line(6, 30, 18, 46, METAL[7]); p.line(13, 37, 4, 43, METAL[6]); p.px(2, 42, 3, 3, METAL[3]); p.line(20, 44, 27, 52, METAL[3]); p.line(20, 45, 27, 53, METAL[2]); } // 접시 안테나
  if (kind === 0) { p.px(4, 66, 26, 1, METAL[5]); p.px(4, 86, 26, 2, METAL[4]); for (let i = 5; i < 26; i += 4) p.px(i, 67, 1, 19, METAL[4]); for (const [d, c] of [[7, TERRA], [17, WHITE]]) { p.box(d, 79, 8, 7, c, 4, { z: 0.39 }); for (let i = 0; i < 6; i++) p.px(d + i + 1, 73 - (i * 5) % 7 + 3, 2, 6, LEAF[4 + (i % 3)]); } } // 화분 난간
};

/** 옥상 */
export const roof = (p) => {
  const H = ROOF_H, W = WORLD_W, x0 = EDGE, w = BUILDING_W, c = x0 + WALL_W + CELL_W * 2, deck = H - SLAB, K = (n) => x0 + n;
  // 옥탑: 계단실과 승강기 기계실
  p.box(c - 14, 16, 196, deck - 16, CONC, 5, { bevel: 0, z: 0.6, pattern: patternOf('grain', { cell: 6 }) }); p.box(c - 20, 9, 208, 9, CONC, 6, { z: 0.58 }); p.px(c - 20, 9, 208, 1, CONC[7]); p.shade(c - 14, 18, 196, 4, 0.55); for (const X of [10, 84, 122, 160]) streak(p, c + X, 18, 14, 50); crack(p, c + 118, 20, 44, CONC[2]); peel(p, c + 60, 60, 22, 16, CONC[3]);
  p.box(c + 14, 38, 32, deck - 38, METAL, 3, { z: 0.57 }); p.box(c + 17, 41, 26, deck - 41, GREEN, 3, { z: 0.56 }); p.px(c + 38, 68, 2, 6, METAL[6]); p.box(c + 21, 46, 18, 14, GLASS, 2); p.box(c + 12, 26, 36, 4, CONC, 6, { z: 0.55 }); if (p.light === 'blackout') p.px(c + 27, 30, 7, 3, METAL[4]); else { p.px(c + 27, 30, 7, 3, 0xffdc9c, { emis: 200 }); p.lamp(c + 30, 42, 0xffb868, 0.6, 74, { always: true }); }
  p.box(c + 104, 34, 56, 30, METAL, 2, { z: 0.57 }); for (let j = 0; j < 9; j++) p.box(c + 106, 36 + j * 3, 52, 2, METAL, 5, { z: 0.56 }); streak(p, c + 110, 64, 36, 30);
  p.px(c + 66, 12, 1, deck - 12, METAL[5]); p.px(c + 76, 12, 1, deck - 12, METAL[4]); for (let j = 16; j < deck; j += 6) p.px(c + 66, j, 11, 1, METAL[5]);
  // 노란 물탱크 두 기
  for (const [d, tw, top] of [[214, 148, 26], [1262, 120, 38]]) { const X = K(d); for (let i = 0; i < tw; i += 20) p.box(X + 5 + i, deck - 17, 6, 17, CONC, 4, { z: 0.57 }); p.box(X, deck - 20, tw, 4, METAL, 3, { z: 0.56 }); p.box(X, top, tw, deck - 20 - top, YELLOW, 4, { z: 0.55, pattern: patternOf('panels', { cell: [16, 16], relief: 2 }), wear: 0.15 }); p.px(X, top, tw, 1, YELLOW[7], { ny: -0.8 }); p.box(X + 16, top - 6, 20, 6, YELLOW, 5, { z: 0.54 }); for (const q of [26, 60, 88, 130]) if (q < tw - 10) { streak(p, X + q, top + 2, 10, 36, 0.8); streak(p, X + q + 2, top + 30, 5, 20, 0.8); } p.line(X + tw, top + 9, X + tw + 14, top + 9, BLUE[4]); p.line(X + tw, top + 10, X + tw + 14, top + 10, BLUE[3]); p.px(X + tw + 13, top + 9, 3, deck - top - 9, BLUE[4]); for (let j = top; j < deck - 17; j += 5) p.px(X + tw - 13, j, 9, 1, METAL[6]); p.px(X + tw - 14, top - 6, 1, deck - top - 10, METAL[6]); p.px(X + tw - 4, top - 6, 1, deck - top - 10, METAL[4]); p.shade(X, deck - 24, tw, 4, 0.7); }
  // 환풍기, 안테나, 빨랫줄, 텃밭, 접시 안테나
  for (const d of [110, 440, 1010, 1150, 1470]) { const X = K(d); p.tube(X, 62, 13, deck - 62, METAL, 4, { up: true, z: 0.56 }); p.oval(X + 6.5, 54, 12, 11, METAL, 5, { z: 0.55 }); for (let i = -10; i < 12; i += 4) p.line(X + 6 + i * 0.7, 45, X + 6 + i, 60, METAL[2]); }
  for (const [d, h] of [[58, 76], [690, 88], [1570, 80]]) { const X = K(d); p.px(X, deck - h, 1, h, METAL[5]); p.px(X + 1, deck - h, 1, h, METAL[3]); for (const [q, l] of [[3, 24], [9, 18], [16, 28], [22, 11]]) { p.px(X - (l >> 1), deck - h + q, l, 1, METAL[5]); for (let i = -(l >> 1); i < l >> 1; i += 4) p.px(X + i, deck - h + q - 1, 1, 3, METAL[5]); } p.line(X, deck - h + 30, X + 20, deck - 1, METAL[3]); p.line(X, deck - h + 30, X - 18, deck - 1, METAL[3]); }
  for (const d of [500, 596]) p.box(K(d), 40, 3, deck - 40, METAL, 4); p.line(K(501), 43, K(548), 46, CLOTH[5]); p.line(K(548), 46, K(597), 43, CLOTH[5]); [[510, 22, CLOTH, 38], [535, 15, BLUE, 26], [554, 24, RED, 34], [581, 11, CLOTH, 20]].forEach(([d, cw, r, l]) => { p.box(K(d), 46, cw, l, r, 5, { z: 0.49, form: formRidged(formFlat(), { along: 'v', period: 5 }) }); p.px(K(d) + 2, 43, 1, 4, YELLOW[6]); p.px(K(d) + cw - 3, 43, 1, 4, YELLOW[6]); });
  for (const d of [1054, 1082, 1110, 1410, 1436]) { p.box(K(d), deck - 28, 22, 11, TERRA, 3, { z: 0.54 }); for (let i = 0; i < 20; i++) p.px(K(d) + Math.floor(p.rnd(i, d) * 20), deck - 42 + Math.floor(p.rnd(i, d + 1) * 10), 3, 2 + (i % 5), LEAF[4 + (i % 4)]); }
  const s = shapePoly([K(1512), 52, K(1532), 42, K(1542), 68, K(1522), 78]); p.shape(s, METAL, 6, { z: 0.55 }); p.line(K(1527), 60, K(1512), 62, METAL[3]); p.box(K(1528), 74, 4, 30, METAL, 3);
  // 난간벽과 초록 방수 바닥
  p.box(x0, deck - 19, w, 19, PLASTER, 4, { bevel: 0, z: 0.45, pattern: patternOf('streaks', { cell: [24, 4], amount: 0.15 }) }); p.box(x0 - 4, deck - 23, w + 8, 5, CONC, 6, { z: 0.44 }); p.px(x0 - 4, deck - 23, w + 8, 1, CONC[7]); p.px(x0, deck - 18, w, 1, CONC[1]); for (let i = 0; i < w; i += 17) { const a = p.rnd(i, 5); if (a > 0.4) streak(p, x0 + i, deck - 17, 5 + Math.floor(a * 9), 17, 0.78); } for (const d of [190, 760, 860, 1160, 1500]) crack(p, K(d), deck - 17, 16, CONC[1]); for (const d of [300, 940, 1380]) peel(p, K(d), deck - 15, 24, 11, CONC[3]);
  p.box(x0 - 2, deck, w + 4, SLAB, CONC, 4, { bevel: 0, z: 0.42, pattern: patternOf('grain', { cell: 3 }) }); p.px(x0 - 2, deck, w + 4, 3, WATERPROOF[4], { ny: -0.5 }); p.px(x0 - 2, deck, w + 4, 1, WATERPROOF[6]); p.px(x0 - 2, deck + 3, w + 4, 1, WATERPROOF[2]); p.px(x0 - 2, H - 1, w + 4, 1, CONC[1]);
  // 난간 철책
  for (const [a, b] of [[4, 206], [380, 432], [620, 740], [970, 1250], [1400, w - 6]]) { p.px(K(a), deck - 37, b - a, 1, METAL[6]); p.px(K(a), deck - 30, b - a, 1, METAL[4]); for (let i = a; i < b; i += 14) p.px(K(i), deck - 37, 2, 14, METAL[4]); }
};

/** 하늘과 먼 단지의 색. sky 는 위에서 지평선까지, tone 과 glow 는 뒤에서 앞으로 다섯 겹의 동과 불 켜진 창 */
const FAR = {
  morning: { sky: [0x3e5a78, 0x5c7e92, 0x8ea4a4, 0xd0c09a, 0xeeb070, 0xdc8870, 0xa87888], cloud: [0x6c7c94, 0x857f98, 0xb08c98, 0xf0b890], tone: [0xa88890, 0x8c7c8c, 0x68708a, 0x48566e, 0x2c3a50], glow: [0xe8b088, 0xf0b878, 0xf4b868, 0xf8b860, 0xf8b050], mist: 0xd8a490, pale: [0xffffff, 0.1], rim: 0.35, stars: 0 },
  night: { sky: [0x0a1020, 0x101a30, 0x1a2844, 0x2c3858, 0x4a4664, 0x6a4c60, 0x5a4058], cloud: [0x18233a, 0x232c46, 0x343650, 0x5c4a60], tone: [0x3a3850, 0x2a2e46, 0x1e263c, 0x151c2e, 0x0d1320], glow: [0x8c6a5c, 0xb08050, 0xd89848, 0xf0a848, 0xf8b050], mist: 0x4a4460, pale: [0x8090b0, 0.07], rim: 0.12, stars: 200 },
  // 도시의 불이 모두 꺼져 노을빛 지평선이 사라지고 별과 달빛만 남는다
  blackout: { sky: [0x060a16, 0x0a1122, 0x101a2e, 0x18253c, 0x22324a, 0x2a3c54, 0x24344a], cloud: [0x0e1728, 0x152036, 0x1f2d44, 0x344860], tone: [0x26344a, 0x1c283c, 0x141e30, 0x0e1624, 0x090e18], glow: [0x5c7490, 0x546c88, 0x4c6480, 0x445c78, 0x3c5470], mist: 0x263850, pale: [0x7088a8, 0.07], rim: 0.3, stars: 420 },
};
/** 하늘과 먼 단지: 겹겹의 실루엣과 옅어지는 공기. 아침은 동틀 무렵, 밤은 해가 진 뒤. x 는 월드 좌표라 양옆은 -SIDE_W 부터 W + SIDE_W 까지다 */
export const backdrop = (p, phase) => {
  const W = WORLD_W, H = WORLD_H, G = H - GROUND_H, far = 700, S = SIDE_W, C = FAR[phase], px = (x, y, w, h, c) => p.px(x + S, y, w, h, c);
  const sky = rampFrom(C.sky, 40);
  for (let y = 0; y < G; y++) { const u = Math.min(0.999, y / far) * 39, i = Math.floor(u), d = u - i; for (let x = 0; x < SCENE_W; x++) p.L.put(x, y, sky[i + (d > 0.75 || (d > 0.45 && ((x >> 1) + (y >> 1)) % 2 === 0) ? 1 : 0)]); }
  // 별과 달. 구름과 동이 앞을 가린다
  const star = (k, x, span) => { const b = p.rnd(k, 7); px(x + Math.floor(p.rnd(k, 8) * span), Math.floor(p.rnd(k, 9) ** 1.6 * 620), b > 0.94 ? 2 : 1, 1, b > 0.7 ? 0xc8d0d8 : 0x6c7c98); }, stars = () => { for (let k = 0; k < C.stars; k++) star(k, 0, W); for (let k = 0; k < C.stars / 2; k++) star(k + 900, k % 2 ? -S : W, S); };
  if (phase === 'blackout') { stars(); const mx = 1690, my = 150; for (let j = -17; j <= 17; j++) for (let i = -17; i <= 17; i++) { const d = Math.hypot(i, j), dark = Math.hypot(i + 9, j - 5) < 15.5; if (d < 17 && !dark) px(mx + i, my + j, 1, 1, d > 15.6 ? 0x98a8b8 : hash2(i >> 2, j >> 2, 3) > 0.72 ? 0xb4c0c8 : 0xdce4e4); } }
  // 구름: 아랫면이 빛을 받은 가로 띠
  const cloud = (k, x, span) => { const cx = x + p.rnd(k, 1) * span, cy = 20 + p.rnd(k, 2) * 500, L = 90 + p.rnd(k, 3) * 260, T = 5 + Math.floor(p.rnd(k, 4) * 13); for (let j = 0; j < T; j++) { const v = j / T, half = L * 0.5 * Math.sin(Math.PI * (0.18 + 0.74 * v)) * (0.8 + 0.2 * hash2(j >> 1, k, 6)), off = (hash2(j >> 1, k, 7) - 0.5) * L * 0.28; for (let q = 0; q < 3; q++) { const seg = half * (0.34 + 0.3 * hash2(q, k, 8)), at = cx + off + (q - 1) * half * 0.66; px(Math.round((at - seg) / 2) * 2, Math.round(cy + j), Math.round(seg) * 2, 1, C.cloud[v > 0.82 ? 3 : v > 0.55 ? 2 : v > 0.25 ? 1 : 0]); } } };
  for (let k = 0; k < 40; k++) cloud(k, 0, W); for (let k = 0; k < 20; k++) cloud(k + 100, k % 2 ? -S : W, S);
  if (phase === 'night') stars();
  // 뒤에서 앞으로 다섯 겹의 동. 가운데(k >= 0)를 왼쪽 끝부터 채우고, 그 왼쪽(k < 0)은 거꾸로 이어 간다
  for (let n = 0; n < 5; n++) {
    const tone = C.tone[n], glow = C.glow[n], base = 372 + n * 165, cell = [[7, 9], [9, 11], [12, 14], [16, 19], [22, 26]][n], dim = mix(tone, C.pale[0], C.pale[1]), deep = mix(tone, 0x000010, 0.22);
    const size = (k) => Math.round((60 + p.rnd(k, n + 20) * 110) * (0.8 + n * 0.3)), gap = (k) => Math.floor(p.rnd(k, n + 40) * (n < 3 ? 16 : 70));
    const block = (k, x) => {
      const w = size(k), y = base + Math.floor(p.rnd(k, n + 30) * 190) - (p.rnd(k, n + 60) > 0.7 ? 110 : 0);
      px(x, y, w, G - y, tone); px(x + w - Math.round(w * 0.2), y, Math.round(w * 0.2), G - y, deep); px(x + Math.round(w * 0.24), y - 8 - n * 2, Math.round(w * 0.22), 8 + n * 2, tone); px(x + Math.round(w * 0.3), y - 26 - n * 5, 1 + (n > 2 ? 1 : 0), 20 + n * 5, tone); px(x, y, w, 1 + (n >> 1), mix(tone, glow, C.rim)); if (p.rnd(k, n + 70) > 0.6) px(x + Math.round(w * 0.6), y - 12 - n * 2, 14 + n * 4, 12 + n * 2, tone);
      for (let j = y + cell[1]; j < G - 6; j += cell[1]) for (let i = x + 5 + n; i + cell[0] - 3 < x + w * 0.8; i += cell[0]) { const a = hash2(i, j, 3 + n), ww = cell[0] - 3 - (n >> 1), hh = Math.round(cell[1] * 0.42), lit = phase !== 'blackout' && a > (n < 2 ? 0.975 : 0.966); px(i, j, ww, hh, lit ? glow : a > 0.2 ? (n % 2 ? deep : dim) : tone); if (n > 2) { px(i + (ww >> 1), j, 1, hh, tone); if (lit) px(i, j + hh, ww, 1, mix(glow, tone, 0.55)); } }
    };
    const start = -60 - n * 37; for (let k = 0, x = start; x < W + S; k++) { block(k, x); x += size(k) + gap(k); }
    for (let k = 500, x = start; x > -S; k++) { x -= size(k) + gap(k); block(k, x); }
    // 겹 사이의 옅은 안개
    for (let y = G - 420 + n * 50; y < G; y++) { const d = (y - (G - 420 + n * 50)) / (380 - n * 50); if (n < 4) for (let x = 0; x < SCENE_W; x++) if (hash2((x - S) >> 2, y >> 1, n) < d * 0.5) p.L.put(x, y, mix(p.L.colorAt(x, y), C.mist, 0.16)); }
  }
};
/** 마당: 배경 앞에서 빛을 받는 땅과 건물 양옆의 것들. 위쪽 여백(AIR)은 나무와 가로등이 솟는 자리 */
export const AIR = 330;
export const ground = (p, phase) => {
  const morning = phase === 'morning', night = phase === 'night', S = SIDE_W, W = SCENE_W, R = S + WORLD_W, y0 = AIR, H = AIR + GROUND_H, Lx = S + EDGE - OUTSIDE_W, Rx = R - EDGE + OUTSIDE_W; // S, R: 월드의 왼쪽과 오른쪽 끝
  // 건물 양옆: 뒤쪽 담장과 나무, 가로등
  for (const [a, b] of [[0, Lx + 40], [Rx - 40, W]]) { p.box(a, y0 - 46, b - a, 50, CONC, 3, { bevel: 0, z: 0.57, pattern: patternOf('courses', { cell: [22, 11] }), wear: 0.2 }); p.box(a, y0 - 50, b - a, 5, CONC, 5, { z: 0.56 }); for (let i = a + 6; i < b; i += 8) { const lean = Math.round((p.rnd(i, 4) - 0.5) * 3); p.line(i, y0 - 50, i + lean, y0 - 70 + Math.floor(p.rnd(i, 3) * 7), RUST[4]); p.line(i + 1, y0 - 50, i + 1 + lean, y0 - 68 + Math.floor(p.rnd(i, 3) * 7), RUST[2]); } p.px(a, y0 - 62, b - a, 1, RUST[5]); streak(p, a + 30, y0 - 44, 24, 34, 0.75); }
  const tree = (x, base, h, seed) => { const go = (px, py, ang, len, t) => { if (len < 5) return; const nx = px + Math.cos(ang) * len, ny = py + Math.sin(ang) * len, s = Math.max(1, Math.round(t)); for (let i = 0; i <= len; i++) { const X = Math.round(px + ((nx - px) * i) / len), Y = Math.round(py + ((ny - py) * i) / len); p.px(X, Y, s, 1, DARKWOOD[3], { nx: -0.4 }); if (s > 2) p.px(X + s - 1, Y, 1, 1, DARKWOOD[1]); if (s > 3) p.px(X, Y, 1, 1, DARKWOOD[5]); } const n = t > 2 ? 3 : 2; for (let k = 0; k < n; k++) go(nx, ny, ang + (k - (n - 1) / 2) * (0.62 + 0.3 * hash2(k, Math.round(nx), seed)) + (hash2(Math.round(ny), k, seed) - 0.5) * 0.4, len * (0.62 + 0.16 * hash2(k, Math.round(ny), seed + 1)), t * 0.62); }; go(x, base, -1.55, h * 0.3, 8); };
  tree(S + 54, y0 + 16, 240, 5); tree(R - 122, y0 + 14, 280, 9); tree(S - 268, y0 + 14, 290, 3); tree(R + 250, y0 + 16, 250, 12); tree(R + 440, y0 + 12, 300, 6);
  // 보도와 차도
  p.box(0, y0, W, 40, CONC, 4, { z: 0.57, form: formPlane({ pitch: 46 }), pattern: patternOf('panels', { cell: [20, 13], relief: 1 }), wear: 0.2 }); p.box(0, y0 + 40, W, 7, CONC, 6, { z: 0.55, pattern: patternOf('boards', { cell: [44, 7] }) }); p.px(0, y0 + 47, W, 2, ASPHALT[1]);
  p.box(0, y0 + 49, W, H - y0 - 49, ASPHALT, 4, { z: 0.57, form: formPlane({ pitch: 46 }), pattern: patternOf('grain', { cell: 5 }), wear: 0.08 });
  p.shade(Lx, y0, Rx - Lx, 3, 0.42); p.shade(Lx - 6, y0 + 3, Rx - Lx + 12, 4, 0.62); p.shade(Lx - 10, y0 + 7, Rx - Lx + 20, 4, 0.8);
  for (let x = S + 24 - 112 * 5; x < W; x += 112) { p.poly([x, y0 + 62, x + 5, y0 + 62, x - 16, H, x - 22, H], CLOTH, 4, { z: 0.56, wear: 0.6 }); } p.px(0, y0 + 60, W, 3, CLOTH[3]); for (let i = 0; i < W; i += 9) if (p.rnd(i, 2) > 0.55) p.px(i, y0 + 60, 6, 3, ASPHALT[4]);
  for (const [x, n] of [[S + 230, 110], [S + 760, 80], [S + 1190, 140], [S + 1820, 90], [120, 90], [R + 130, 120]]) { let v = y0 + 84; for (let i = 0; i < n; i++) { v += p.rnd(i, x) > 0.7 ? 1 : p.rnd(i, x + 1) > 0.7 ? -1 : 0; p.px(x + i, v, 1, 2, ASPHALT[1]); } }
  p.oval(S + 620, y0 + 88, 22, 7, METAL, 1, { z: 0.55 }); p.oval(S + 620, y0 + 88, 18, 5.5, METAL, 3, { z: 0.54 }); for (let i = -12; i < 14; i += 5) p.px(S + 620 + i, y0 + 86, 2, 4, METAL[1]); p.box(S + 1480, y0 + 70, 40, 9, METAL, 2, { z: 0.55 }); for (let i = 0; i < 9; i++) p.px(S + 1482 + i * 4, y0 + 72, 2, 5, BLACK[0]);
  // 물웅덩이: 하늘빛이 비친다
  const wet = { morning: [0x788898, 0xb49c94], night: [0x24304c, 0x3c3e5c], blackout: [0x1a273c, 0x2c3f58] }[phase]; for (const [x, r] of [[S + 110, 52], [S + 900, 40], [S + 1950, 60], [150, 44], [R + 330, 56]]) for (let j = -6; j <= 6; j++) { const k = Math.round(r * Math.sqrt(1 - (j / 6.5) ** 2) * (0.85 + 0.2 * hash2(j, x, 2))); p.px(x - k, y0 + 102 + j, k * 2, 1, wet[j > 1 ? 1 : 0], { emis: morning ? 12 : 24 }); if (j === -2) p.px(x - (k >> 1), y0 + 102 + j, k, 1, mix(wet[1], 0xffffff, 0.2), { emis: 14 }); }
  // 화단(가운데 현관 앞은 비운다)
  for (const [a, b] of [[S + 210, S + 560], [S + 600, S + 850], [S + 1530, S + 1880]]) { p.box(a, y0 + 14, b - a, 13, TERRA, 3, { z: 0.5, pattern: patternOf('courses', { cell: [12, 5] }) }); p.px(a, y0 + 12, b - a, 2, CONC[6]); for (let k = 0; k < (b - a) * 1.6; k++) { const x = a + Math.floor(p.rnd(k, a) * (b - a - 6)), u = p.rnd(k, a + 1), top = 9 + 7 * Math.sin((x - a) / 9 + a) + 5 * Math.sin((x - a) / 23); const y = y0 + 12 - Math.floor(u * (11 + top * 0.5)); p.px(x, y, 4, 2, LEAF[Math.min(7, 2 + Math.floor(u * 4) + (k % 2))], { ny: -0.6 * u }); if (u > 0.8 && k % 13 === 0) p.px(x, y, 2, 2, [RED, YELLOW, CLOTH, PINK][k % 4][5]); } }
  // 라바콘, 쓰레기봉투, 자전거, 볼라드
  for (const x of [S + 1160, S + 1408, 86]) { p.shade(x + 6, y0 + 66, 16, 3, 0.55); p.box(x - 9, y0 + 64, 20, 4, RED, 3, { z: 0.47 }); p.poly([x - 1, y0 + 41, x + 3, y0 + 41, x + 8, y0 + 64, x - 6, y0 + 64], RED, 5, { z: 0.46 }); p.px(x - 3, y0 + 48, 8, 4, WHITE[6]); p.px(x - 5, y0 + 56, 12, 4, WHITE[6]); }
  for (const [x, r, c] of [[S + 872, 13, WHITE], [S + 892, 10, BLACK], [S + 910, 12, BLUE], [S + 884, 9, BLACK], [R + 168, 12, BLACK], [R + 188, 10, WHITE]]) { p.shade(x - r, y0 + 34, r * 2 + 7, 4, 0.5); p.oval(x, y0 + 26, r, r - 1, c, 3, { z: 0.47 }); p.line(x - r * 0.4, y0 + 20, x - r * 0.1, y0 + 30, c[5]); p.line(x + 2, y0 + 19, x + 5, y0 + 31, c[1]); p.px(x - 2, y0 + 26 - r - 3, 4, 5, c[5]); }
  for (const x of [S + 1216, S + 1290, S + 1370]) { p.tube(x, y0 + 12, 7, 24, METAL, 4, { up: true, z: 0.46 }); p.px(x, y0 + 17, 7, 3, YELLOW[5]); p.shade(x + 7, y0 + 34, 8, 2, 0.6); }
  for (const x of [S + 1010, S + 1042]) for (let a = 0; a < 60; a++) { const t = (a / 60) * 6.283; p.px(Math.round(x + Math.cos(t) * 13), Math.round(y0 + 74 + Math.sin(t) * 7), 2, 1, RUBBER[5]); if (a % 6 === 0) p.line(x, y0 + 74, x + Math.cos(t) * 12, y0 + 74 + Math.sin(t) * 6, METAL[3]); } p.line(S + 1010, y0 + 74, S + 1024, y0 + 63, BLUE[5], { t: 2 }); p.line(S + 1024, y0 + 63, S + 1042, y0 + 74, BLUE[5], { t: 2 }); p.line(S + 1010, y0 + 74, S + 1030, y0 + 76, BLUE[4], { t: 2 }); p.line(S + 1036, y0 + 58, S + 1042, y0 + 74, METAL[6]); p.px(S + 1019, y0 + 60, 9, 3, BLACK[3]);
  // 건물 옆에 선 차
  const car = (x, y, ramp) => { p.shade(x - 4, y - 3, 146, 9, 0.4); p.shape(shapePoly([x, y - 22, x + 5, y - 28, x + 30, y - 30, x + 48, y - 46, x + 96, y - 46, x + 114, y - 30, x + 134, y - 27, x + 138, y - 20, x + 138, y - 8, x, y - 8]), ramp, 4, { z: 0.44, form: formRound({ of: 'cylinderX', box: [x, y - 48, 138, 52] }) }); p.poly([x + 35, y - 30, x + 50, y - 43, x + 70, y - 43, x + 70, y - 30], GLASS, 2, { z: 0.43 }); p.poly([x + 74, y - 30, x + 74, y - 43, x + 94, y - 43, x + 108, y - 30], GLASS, 2, { z: 0.43 }); p.line(x + 44, y - 33, x + 54, y - 42, GLASS[6]); p.line(x + 80, y - 33, x + 88, y - 42, GLASS[5]); p.px(x + 2, y - 26, 134, 1, ramp[6]); p.px(x + 72, y - 29, 1, 19, ramp[1]); p.px(x + 60, y - 24, 6, 2, METAL[6]); p.px(x + 100, y - 24, 6, 2, METAL[6]); p.box(x - 2, y - 13, 143, 5, BLACK, 3, { z: 0.43 }); p.px(x, y - 23, 5, 5, YELLOW[6]); p.px(x + 134, y - 23, 4, 5, RED[5]); for (const w of [x + 28, x + 110]) { p.oval(w, y - 8, 12, 11, RUBBER, 3, { z: 0.42 }); p.oval(w, y - 8, 6.5, 6, METAL, 5, { z: 0.41 }); p.oval(w, y - 8, 2, 2, METAL, 2, { z: 0.4 }); } streak(p, x + 80, y - 26, 20, 14, 0.8); };
  car(S + 20, y0 + 70, METAL); car(R - 170, y0 + 74, RED); car(S - 420, y0 + 72, BLUE); car(R + 60, y0 + 70, CLOTH); car(R + 300, y0 + 74, BLACK);
  // 재활용 수거함
  for (const [i, c] of [GREEN, BLUE, YELLOW].entries()) { const x = S - 210 + i * 36; p.shade(x - 2, y0 + 24, 42, 5, 0.5); p.box(x, y0 - 14, 32, 40, c, 3, { bevel: 2, z: 0.46 }); p.box(x - 1, y0 - 18, 34, 6, c, 4, { z: 0.45 }); p.px(x + 8, y0 - 6, 16, 5, BLACK[1]); p.px(x + 9, y0 + 6, 14, 8, c[6]); streak(p, x + 4, y0 + 2, 20, 20, 0.75); }
  // 가로등
  const lampAt = (x, dir) => { p.tube(x, y0 - 190, 6, 218, METAL, 3, { up: true, z: 0.42 }); p.box(x - 3, y0 + 14, 12, 14, METAL, 3, { z: 0.41 }); p.box(dir > 0 ? x : x - 40, y0 - 193, 46, 4, METAL, 4, { z: 0.41 }); const hx = dir > 0 ? x + 28 : x - 44; p.box(hx, y0 - 194, 24, 6, METAL, 5, { z: 0.4 }); p.px(hx + 2, y0 - 188, 20, 3, night ? 0xffe0a0 : morning ? CLOTH[6] : METAL[4], { emis: night ? 230 : morning ? 40 : 0 }); p.lamp(hx + 12, y0 - 176, 0xffc070, 0.8, 200, { always: night }); p.lamp(hx + 12, y0 + 8, 0xffc070, 0.34, 130, { always: night }); };
  lampAt(S + 150, -1); lampAt(R - 176, 1); lampAt(40, 1); lampAt(W - 60, -1);
  for (let i = 0; i < 170; i++) for (const o of [0, 2, 3, 6, 7]) if (hash2(i >> 3, o, 9) > 0.35) { const X = S + 1290 + i, Y = Math.round(y0 + 52 + i * 0.2) + o; if (p.L.has(X, Y)) p.L.tint(X, Y, OOZE[1 + (o % 2)]); } // 끌린 검은 액체 자국
  for (let k = 0; k < 88; k++) p.px(Math.floor(p.rnd(k, 50) * W), y0 + 52 + Math.floor(p.rnd(k, 51) * 76), 6, 2, CLOTH[4 + (k % 3)], { ny: -0.6 });
  for (const x of [S + 1150, S + 1290, S + 1420]) p.lamp(x, y0 + 14, 0xffd8a0, 0.36, 120, { always: night });
};
