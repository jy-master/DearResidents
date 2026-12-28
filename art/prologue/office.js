// @ts-check
// 관리실의 밤: 보안요원이 책상에 앉아 작은 TV를 본다. 방은 픽셀코어의 조명으로, 사람과 TV는 TV 빛을 받은 색으로 직접 그린다. 12장.
import { hash2, mix, WHITE, WOOD, METAL, BLACK, CLOTH, RED, BLUE, GREEN, YELLOW, PLASTER, CONC, PINE, formPlane } from './kit.js';
import { Plate, Mask, noise, poly, clamp, lerp, dither, W, H } from './paint.js';
import { head } from './guard.js';

export const OFFICE_FRAMES = 12;
/** TV 밝기와 화면 색(0 푸른 밤 화면, 1 따뜻한 화면). 장면이 바뀌는 순간에 흔들리되, 눈이 불편하지 않게 방 전체가 번쩍이지는 않는다 */
const TV = [[1, 0], [0.95, 0], [1, 0], [0.82, 0], [0.92, 1], [0.88, 1], [0.94, 1], [0.8, 0], [1.05, 0], [0.98, 0], [0.88, 0], [0.96, 0]];
const SKIN = [0x17131f, 0x2c2230, 0x4e3a44, 0x7c6264, 0xa89694, 0xc6cccc, 0xdceaec], HAIR = [0x0a0a10, 0x15151d, 0x272933, 0x4a5462], NAVY = [0x0a0e1a, 0x101728, 0x1a263e, 0x2b3f60, 0x4a688a, 0x86a9c0, 0xc4e0ea], SHIRT = [0x0d1524, 0x152238, 0x213453, 0x345075, 0x5479a0, 0x8db4cc, 0xcdeaf2], DARK = [0x07080d, 0x0e1018, 0x181c26, 0x2a313e, 0x4e5c6c, 0x92a8b4], GOLD = [0x4a3418, 0x8a6428, 0xd0a448, 0xf8e4a0];

/** 방과 물건 */
const room = (p, f, k) => {
  p.box(0, 0, W, 190, PLASTER, 3, { bevel: 0, z: 0.5 }); for (let y = 11; y < 128; y++) for (let x = 0; x < W; x++) { const n = noise(x / 38, y / 26, 15), q = noise(x / 9, y / 5, 16); if (n > 0.6 + (dither(x, y) - 0.5) * 0.04) p.px(x, y, 1, 1, mix(PLASTER[3], PLASTER[2], 0.55)); if (q > 0.76) p.px(x, y, 1, 1, PLASTER[2]); } p.box(0, 128, W, 62, GREEN, 3, { bevel: 0, z: 0.5 }); p.px(0, 126, W, 3, WOOD[4]); p.px(0, 129, W, 1, WOOD[1]); p.px(0, 0, W, 9, CONC[3]); p.px(0, 9, W, 2, PLASTER[1]); for (const x of [132, 366]) p.px(x, 11, 1, 115, PLASTER[2]);
  for (let i = 0; i < 90; i++) p.px(Math.floor(p.rnd(i, 1) * W), 14 + Math.floor(p.rnd(i, 2) * 108), 1 + (i % 3), 1, PLASTER[2 + (i % 2) * 2]);
  // 바닥
  p.box(0, 190, W, 80, CONC, 3, { z: 0.5, form: formPlane({ pitch: 52 }) });
  // 창: 앞 동의 밤 풍경과 반쯤 내린 블라인드
  p.box(14, 30, 108, 90, WHITE, 3, { z: 0.5 }); p.px(18, 34, 100, 82, METAL[1]);
  const SKY = [0x070b18, 0x0a1020, 0x0e162a, 0x141e36, 0x1c2844, 0x2a3450]; for (let y = 0; y < 78; y++) for (let x = 0; x < 96; x++) p.view(20 + x, 36 + y, 1, 1, SKY[Math.min(5, Math.floor((y / 78) * 5 + dither(x, y)))]);
  for (const [x, y, w, b, s] of [[20, 74, 30, 0x18213a, 1], [96, 66, 20, 0x18213a, 2], [44, 54, 58, 0x0c1222, 3]]) { p.view(x, y, w, 114 - y, b); p.view(x, y, w, 1, 0x2e3a58); for (let Y = y + 4; Y < 112; Y += 8) for (let X = x + 4; X < x + w - 5; X += 9) { const r = hash2(X, Y, s); p.view(X, Y, 6, 4, r > 0.84 ? 0xc08c46 : 0x1a2440); if (r > 0.84) p.view(X, Y, 6, 1, 0xe8bc70); p.view(X + 3, Y, 1, 4, b); } }
  p.px(66, 34, 4, 82, WHITE[4]); p.px(70, 34, 1, 82, WHITE[1]); p.px(18, 76, 100, 3, WHITE[4]); p.px(18, 79, 100, 1, WHITE[1]);
  for (let i = 0; i < 9; i++) { p.box(16, 33 + i * 4, 104, 3, CLOTH, 4, { bevel: 0, z: 0.5 }); p.px(16, 33 + i * 4, 104, 1, CLOTH[6]); p.px(16, 36 + i * 4, 104, 1, BLACK[1]); } p.box(16, 69, 104, 3, CLOTH, 5, { z: 0.5 }); p.px(112, 72, 1, 22, CLOTH[5]); p.box(111, 93, 3, 5, WHITE, 4); for (const x of [34, 100]) p.px(x, 33, 1, 37, CLOTH[2]);
  p.box(10, 118, 116, 5, WHITE, 4, { z: 0.5 }); p.shade(10, 123, 116, 3, 0.6);
  // 창턱의 화분
  p.poly([26, 107, 42, 107, 39, 118, 29, 118], RED, 3); p.px(25, 105, 18, 3, RED[5]); for (const [a, b, c] of [[24, 92, 4], [44, 90, 5], [34, 84, 3], [29, 98, 5], [40, 98, 3], [20, 100, 4]]) { p.line(34, 105, a, b, GREEN[c]); p.oval(a, b, 5, 3, GREEN, c); }
  // 열쇠함: 층마다 걸린 열쇠
  p.box(146, 42, 72, 60, METAL, 3, { z: 0.5 }); p.px(149, 45, 66, 54, BLACK[2]); p.shade(146, 102, 72, 3, 0.6); for (let j = 0; j < 4; j++) { p.px(150, 47 + j * 13, 64, 1, METAL[4]); for (let i = 0; i < 9; i++) if (hash2(i, j, 6) > 0.16) { const X = 152 + i * 7, Y = 48 + j * 13; p.px(X, Y, 1, 3, METAL[6]); p.px(X - 1, Y + 3, 3, 3, YELLOW[4 + (i % 2)]); p.px(X, Y + 6, 1, 3, YELLOW[3]); p.px(X - 1, Y + 1, 3, 1, [RED, BLUE, WHITE][(i + j) % 3][5]); } }
  // 시계
  p.oval(246, 48, 14, 14, BLACK, 4, { z: 0.5 }); p.oval(246, 48, 12, 12, WHITE, 5, { z: 0.5 }); for (let i = 0; i < 12; i++) p.px(Math.round(245.5 + Math.cos(i * 0.5236) * 10), Math.round(47.5 + Math.sin(i * 0.5236) * 10), i % 3 ? 1 : 2, i % 3 ? 1 : 2, BLACK[2]); p.line(246, 48, 243, 40, BLACK[1], { t: 1 }); p.line(246, 48, 253, 43, BLACK[1]); const sec = (Math.floor(f / 4) / 60) * 6.283 + 2; p.line(246, 48, 246 + Math.cos(sec) * 9, 48 + Math.sin(sec) * 9, RED[4]);
  // 근무표와 메모
  p.box(236, 72, 48, 34, WOOD, 4, { z: 0.5 }); p.px(239, 75, 42, 28, PINE[4]); for (const [x, y, w, h, c] of [[241, 77, 17, 22, CLOTH[6]], [261, 77, 17, 12, YELLOW[6]], [262, 91, 14, 10, CLOTH[5]]]) { p.px(x + 1, y + 1, w, h, PINE[1]); p.px(x, y, w, h, c); for (let j = 3; j < h - 1; j += 3) p.px(x + 2, y + j, w - 4 - ((j * 3) % 5), 1, METAL[3]); p.px(x + (w >> 1), y, 2, 2, RED[4]); }
  // CCTV 화면 여섯 대
  p.shade(352, 32, 120, 72, 0.55); p.box(350, 27, 122, 72, BLACK, 2, { z: 0.5 }); const C = [0x0c1c20, 0x16343a, 0x2c5a58, 0x64a090];
  for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) {
    const X = 353 + i * 39, Y = 30 + j * 34, n = j * 3 + i; p.box(X, Y, 38, 32, BLACK, 3, { z: 0.5 }); const s = (x, y, w, h, c) => { for (let q = Math.max(2, y); q < Math.min(28, y + h); q++) p.view(X + Math.max(2, x), Y + q, Math.min(36, x + w) - Math.max(2, x), 1, q % 3 === 2 ? mix(C[c], 0, 0.3) : C[c]); };
    s(2, 2, 34, 26, 1); if (n === 4) { for (let q = 0; q < 210; q++) s(2 + Math.floor(hash2(q, f, 3) * 33), 2 + Math.floor(hash2(q, f, 4) * 26), 2, 1, q % 4); }
    else if (n % 3 === 0) { for (let q = 0; q < 26; q++) s(17 - q * 0.6 | 0, 2 + q, Math.round(4 + q * 1.2), 1, q < 7 ? 0 : 2); for (const [a, b, h] of [[4, 4, 22], [30, 4, 22], [10, 6, 14], [25, 6, 14]]) s(a, b, 4, h, 0); s(15, 4, 8, 1, 3); }
    else if (n % 3 === 1) { s(2, 2, 34, 11, 0); s(2, 13, 34, 15, 2); for (let q = 0; q < 5; q++) s(4 + q * 7, 15, 1, 11, 3); s(6, 11, 12, 6, 0); s(8, 9, 8, 3, 0); }
    else { s(8, 5, 22, 23, 0); s(10, 7, 8, 20, 2); s(20, 7, 8, 20, 2); s(2, 2, 34, 2, 3); if (n === 5 && f > 5) { s(13, 12, 4, 4, 0); s(12, 16, 6, 11, 0); } } // 현관 유리문 앞에 어느새 선 그림자
    p.view(X + 4, Y + 4, 6, 1, C[3]); p.view(X + 33, Y + 29, 2, 1, n === 4 ? 0xe05040 : 0x60c878);
  }
  p.lamp(410, 70, 0x5cc0b0, 0.2, 90, { always: true });
  // 책장 겸 서류함
  p.box(438, 106, 42, 50, METAL, 3, { z: 0.5 }); for (let j = 0; j < 2; j++) { p.box(441, 109 + j * 23, 39, 21, METAL, 4, { z: 0.5 }); p.px(455, 116 + j * 23, 12, 2, METAL[1]); p.px(456, 111 + j * 23, 10, 3, CLOTH[6]); }
  p.lamp(66, 84, 0x6c8cd0, 0.2, 100, { always: true }); p.lamp(300, 130, k[1] ? 0xb4c0dc : 0x8cc0ff, 0.62 * k[0], 190, { always: true }); p.lamp(424, 136, 0xffa858, 0.8, 100, { always: true });
};

/** 책상과 위의 물건. 사람 앞에 온다 */
const desk = (p) => {
  p.box(204, 154, 276, 9, WOOD, 4, { z: 0.4, form: formPlane({ pitch: 40 }) }); p.px(204, 154, 276, 1, WOOD[6]); p.px(204, 162, 276, 1, WOOD[1]); p.box(204, 163, 276, 5, WOOD, 3, { z: 0.39 }); p.box(212, 168, 268, 102, WOOD, 2, { z: 0.38, bevel: 0 }); for (const x of [214, 300, 386]) { p.box(x, 172, 82, 26, WOOD, 3, { z: 0.37 }); p.px(x + 34, 184, 14, 2, METAL[6]); p.box(x, 201, 82, 40, WOOD, 3, { z: 0.37 }); p.px(x + 34, 214, 14, 2, METAL[6]); }
  for (let i = 0; i < 60; i++) p.px(206 + Math.floor(p.rnd(i, 8) * 268), 156 + Math.floor(p.rnd(i, 9) * 5), 5 + (i % 9), 1, WOOD[3 + (i % 3)]);
  // 전화기
  p.shade(362, 156, 36, 3, 0.6); p.poly([364, 157, 367, 146, 391, 146, 396, 157], RED, 3); p.box(361, 141, 34, 6, RED, 4, { bevel: 2 }); p.box(361, 143, 8, 6, RED, 4); p.box(388, 143, 8, 6, RED, 4); for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) p.px(373 + i * 4, 149 + j * 3, 2, 2, CLOTH[6]);
  // 책상 등
  p.box(414, 151, 18, 4, BLACK, 4); p.line(422, 151, 432, 130, METAL[5], { t: 1 }); p.line(423, 151, 433, 130, METAL[3]); p.line(432, 130, 424, 118, METAL[5]); p.poly([412, 124, 420, 113, 430, 117, 428, 126], GREEN, 4); p.view(413, 125, 14, 2, 0xffecb4);
  // 일지와 펜
  p.poly([330, 155, 360, 155, 356, 160, 322, 160], CLOTH, 6); p.line(343, 155, 339, 160, CLOTH[3]); for (const y of [156, 158]) { p.px(332 - (y - 156), y, 9, 1, METAL[4]); p.px(345 - (y - 156), y, 9, 1, METAL[4]); }
};

const sitter = (g, f, k) => {
  const s = 0.72, power = clamp(k[0], 0.55, 1.05), breath = f % 12 > 5 ? 1 : 0, lit = { lx: 1, ly: -0.35 }, X = 170, Y = 97 + breath;
  // 의자 등받이
  g.form(poly([122, 118, 130, 113, 140, 118, 146, 170, 142, 204, 128, 204, 123, 168], 1), DARK, { lx: -0.6, ly: -1, v: 1.2, w: 3, up: 2, down: 0.8 }); g.line(128, 122, 127, 166, DARK[3], 1, 0.6); g.rect(132, 200, 5, 40, DARK[2]); g.rect(132, 200, 1, 40, DARK[3]);
  // 다리와 허리(책상 뒤로 들어간다)
  g.form(poly([140, 188, 190, 180, 244, 186, 246, 210, 150, 214], 1), NAVY, { ...lit, ly: -1, v: 1.2, w: 9, up: 2 * power, down: 1 });
  // 먼 쪽 팔: 머그잔을 들었다
  g.form(new Mask().limb(184, 134 + breath, 206, 153, 6.4, 5.8).limb(206, 153, 215, 139 + breath, 5.4, 4.4), SHIRT, { ...lit, ly: -0.5, v: 1.2, w: 5, up: 2.6 * power, down: 0.6 }); g.form(poly([210, 136 + breath, 219, 138 + breath, 218, 142 + breath, 209, 140 + breath]), SHIRT, { ...lit, v: 3, w: 3, up: 2 * power });
  g.form(new Mask().oval(214, 132 + breath, 4.6, 5), SKIN, { ...lit, v: 2.2, w: 5, up: 2.6 * power, down: 0.8 });
  // 몸통: 살짝 굽은 등
  const torso = poly([148, 122 + breath, 160, 116 + breath, 180, 116 + breath, 192, 124 + breath, 195, 142, 190, 164, 189, 200, 146, 202, 142, 176, 140, 146], 2);
  g.form(torso, SHIRT, { ...lit, v: 1.5, w: 26, up: 3.2 * power, down: 1, dw: 9, dith: 0.3 });
  for (const [x0, y0, x1, y1, c] of [[150, 170, 160, 186, 1], [151, 169, 161, 185, 4], [180, 172, 187, 186, 2], [186, 166, 190, 176, 2], [146, 152, 152, 166, 1]]) g.line(x0, y0, x1, y1, SHIRT[c], 1, 0.6);
  head(g, X, Y, s, { skin: SKIN, hair: HAIR, cap: NAVY, band: DARK, gold: GOLD, lx: 1, ly: -0.2, power }, { blink: f === 8 });
  // 옷깃, 넥타이, 견장, 주머니, 가슴 표장
  g.form(poly([156, 121 + breath, 166, 116 + breath, 184, 119 + breath, 190, 126 + breath, 180, 128 + breath, 168, 123 + breath, 158, 127 + breath]), SHIRT, { ...lit, v: 2.6, w: 6, up: 2.6 * power, down: 0.4 }); g.form(poly([184, 122 + breath, 189, 124 + breath, 194, 143, 190, 160, 186, 152, 185, 135]), DARK, { ...lit, v: 1.6, w: 4, up: 2 * power });
  g.form(poly([149, 122 + breath, 164, 118 + breath, 165, 122 + breath, 150, 126 + breath]), NAVY, { ...lit, ly: -1, v: 1.4, w: 2, up: 2 * power, down: 0 }); g.rect(162, 119 + breath, 2, 2, GOLD[2]);
  g.line(176, 140 + breath, 188, 142 + breath, SHIRT[1], 1, 0.8); g.line(176, 141 + breath, 177, 154 + breath, SHIRT[1], 1, 0.6); g.form(poly([178, 130 + breath, 184, 131 + breath, 183, 137 + breath, 180, 139 + breath, 177, 136 + breath]), GOLD, { ...lit, v: 1.5, w: 2, up: 1.5 * power });
  // 가까운 팔: 책상에 얹었다
  const arm = new Mask().limb(158, 131 + breath, 170, 164, 10, 8.6).limb(170, 164, 206, 153, 7.6, 5.4); g.form(arm, SHIRT, { ...lit, ly: -0.9, v: 1.9, w: 9, up: 2.8 * power, down: 1.4, dith: 0.3 }); g.line(160, 154, 168, 157, SHIRT[1], 1, 0.7); g.line(172, 168, 180, 158, SHIRT[1], 1, 0.6); g.form(poly([202, 147, 208, 147, 210, 158, 204, 159]), SHIRT, { ...lit, v: 3, w: 3, up: 2 * power }); // 소매
  g.rect(151, 139 + breath, 9, 8, NAVY[2]); g.rect(152, 140 + breath, 7, 6, GOLD[1]); g.rect(154, 141 + breath, 3, 3, GOLD[3], 0.8);
  g.form(new Mask().oval(213, 153, 6, 4.6).limb(215, 151, 223, 153, 2.6, 1.9).limb(215, 155, 221, 156, 2, 1.6), SKIN, { ...lit, ly: -0.8, v: 2, w: 5, up: 2.6 * power, down: 0.8 });
};

/** TV 상자. 화면은 왼쪽의 사람을 비스듬히 본다 */
const tv = (g, f, k) => {
  g.each(poly([286, 156, 356, 156, 362, 160, 280, 160]), (x, y) => g.px(x, y, 0x0a0a10));
  g.form(poly([312, 99, 344, 104, 352, 112, 352, 150, 344, 156, 312, 157], 0), DARK, { lx: 0.8, ly: -1, v: 1.6, w: 4, up: 1.4, down: 0.8 }); for (let i = 0; i < 6; i++) g.line(330, 116 + i * 5, 346, 118 + i * 5, DARK[0]);
  g.form(poly([284, 96, 316, 98, 316, 158, 284, 154]), DARK, { lx: -1, ly: -1, v: 2, w: 2, up: 1.6, down: 0.6 });
  const [l, warm] = k, screen = poly([288, 101, 311, 103, 311, 146, 288, 143], 0), C = warm ? [0x3c2a24, 0x90583c, 0xe0a468, 0xfff0d0] : [0x142c4c, 0x2c6090, 0x7cc0e4, 0xeafaff];
  g.each(screen, (x, y) => { const u = (x - 288) / 23, v = (y - 102) / 42, n = noise(u * 4 + (f > 7 ? 9 : 0), v * 5, warm ? 5 : 6); let c = warm ? (Math.hypot((u - 0.5) * 1.2, v - 0.42) < 0.24 ? 3 : v > 0.68 && Math.abs(u - 0.5) < 0.4 ? 1 : 2) : (v > 0.7 ? 0 : n > 0.62 ? 3 : n > 0.44 ? 2 : 1); if (v > 0.84) c = 3; const q = clamp(0.62 + 0.42 * l), t = C[c]; g.px(x, y, mix(0, t, y % 2 ? q : q * 0.9)); });
  g.line(288, 101, 311, 103, 0xd8f4ff, 1, 0.5); for (let i = 0; i < 4; i++) g.rect(292 + i * 4, 149 + (i >> 1), 2, 2, DARK[4]); g.rect(309, 151, 2, 2, 0x70e080); g.line(326, 100, 300, 64, 0x4c5866); g.line(330, 101, 348, 70, 0x4c5866); g.rect(299, 63, 2, 2, 0x92a8b4); g.rect(347, 69, 2, 2, 0x92a8b4); g.form(new Mask().oval(328, 102, 6, 3), DARK, { lx: 0, ly: -1, v: 2, w: 2 });
};

export const office = (p, f) => {
  const k = TV[f]; room(p, f, k);
  const g = new Plate(); sitter(g, f, k); g.blit(p); desk(p);
  const t = new Plate(); tv(t, f, k);
  // 책상에 얹은 손은 책상 위에 다시 온다
  const h = new Plate(); sitter(h, f, k); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (h.on[y * W + x] && (x < 204 || y > 159 || (y < 154))) h.on[y * W + x] = 0; h.blit(p);
  // 김이 오르는 머그잔과 그것을 감싼 손가락
  const B = f % 12 > 5 ? 1 : 0; t.form(poly([215, 123 + B, 227, 124 + B, 226, 138 + B, 215, 137 + B]), [0x20303c, 0x3a5468, 0x6c90a4, 0xb8dce8, 0xf4ffff], { lx: 1, ly: -0.2, v: 1.4, w: 7, up: 2.4 * k[0], down: 0.8 }); t.rect(216, 123 + B, 10, 1, 0x1a1410); for (const y of [127, 130, 133]) { t.rect(212, y + B, 6, 2, SKIN[4]); t.rect(216, y + B, 2, 1, SKIN[5]); t.rect(212, y + 1 + B, 6, 1, SKIN[2]); }
  t.blit(p);
  const L = p.L, tintAdd = (x, y, c, a) => { if (x < 0 || y < 0 || x >= W || y >= H || !L.has(x, y)) return; const o = L.colorAt(x, y), q = (n) => Math.min(255, Math.round(((o >> n) & 255) + ((c >> n) & 255) * a)); L.tint(x, y, (q(16) << 16) | (q(8) << 8) | q(0)); };
  for (let s = 0; s < 34; s++) { const T = (f / OFFICE_FRAMES) * Math.PI * 2, x = 221 + Math.sin(s / 5 - T) * (1 + s * 0.09) + Math.sin(s / 9 + 1) * 2; for (let q = 0; q < 3; q++) if (dither(Math.round(x) + q, s) < 0.75 - s / 46) tintAdd(Math.round(x) + q, 121 - s, 0x9cc0d8, 0.34); }
  // 화면에서 번지는 빛
  const c = k[1] ? 0xe0b898 : 0x78b8f0; for (let y = 60; y < 190; y++) for (let x = 190; x < 312; x++) { const d = Math.hypot((x - 296) / 100, (y - 122) / 62); if (d < 1) { const v = Math.floor((1 - d) ** 2 * 6 + dither(x, y)) / 6; if (v > 0) tintAdd(x, y, c, v * 0.3 * k[0]); } }
};
