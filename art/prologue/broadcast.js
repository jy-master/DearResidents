// @ts-check
// 안내 방송: 방송 장비 앞에서 마이크에 대고 말하는 보안요원의 옆모습. 12장.
// 모자, 얼굴, 마이크는 모두 y 100~195 에 둔다. 위쪽은 제목 띠, 아래쪽은 대사 상자가 덮는다.
import { hash2, mix } from './kit.js';
import { Plate, Mask, noise, poly, clamp, dither, W, H } from './paint.js';
import { head } from './guard.js';

export const BROADCAST_FRAMES = 12;
/** 입을 벌린 정도. 소리 크기 계기판과 불빛도 이 값을 따라간다 */
const VOICE = [0.1, 0.7, 1, 0.5, 0.9, 0.2, 0, 0.6, 0.95, 0.4, 0.75, 0];
const SKIN = [0x1c1218, 0x3a2226, 0x64403a, 0x966a54, 0xc49672, 0xe6c096, 0xfbe4bc], HAIR = [0x0a090d, 0x17151b, 0x2a272d, 0x4e4844], NAVY = [0x090c16, 0x101626, 0x1a2338, 0x2a3852, 0x465670, 0x7e8890, 0xc4bca4], SHIRT = [0x0c121e, 0x142034, 0x1f3150, 0x304b70, 0x4f6f90, 0x8c9ea4, 0xd6cdb0], DARK = [0x07070b, 0x0e0f15, 0x191b23, 0x2d3038, 0x54565a, 0x98948a, 0xe0d8c0], GOLD = [0x4a3014, 0x946424, 0xdca648, 0xfcecb0], METAL = [0x14161c, 0x22262e, 0x363c46, 0x545c66, 0x828a90, 0xc0c2ba];

const rack = (g, f, v) => {
  const X = 306, F = 480 - X; g.rect(X, 0, F, H, 0x0c0e13); g.rect(X, 0, 5, H, METAL[2]); g.rect(X, 0, 1, H, METAL[4]); g.rect(X + 5, 0, 2, H, 0x05060a); for (let y = 8; y < H; y += 12) g.rect(X + 2, y, 2, 3, 0x05060a);
  const unit = (y, h) => { g.rect(X + 7, y, F - 7, h, METAL[1]); g.rect(X + 7, y, F - 7, 1, METAL[4]); g.rect(X + 7, y + 1, F - 7, 1, METAL[2]); g.rect(X + 7, y + h - 2, F - 7, 2, 0x08090d); for (const yy of [y + 5, y + h - 8]) { g.rect(X + 10, yy, 4, 4, METAL[3]); g.rect(X + 11, yy + 1, 2, 1, METAL[0]); g.rect(X + 10, yy, 4, 1, METAL[4]); } for (let x = X + 7; x < W; x++) for (let q = y + 2; q < y + h - 2; q++) if (hash2(x >> 2, q, 4) > 0.86) g.px(x, q, METAL[2], 0.4); };
  // 앰프: 바늘 계기판 둘
  unit(28, 58); for (const [x, lag] of [[326, 0], [400, 0.16]]) { g.rect(x, 36, 66, 40, 0x07080c); g.rect(x + 2, 38, 62, 36, 0xd09c4c); g.rect(x + 2, 38, 62, 9, 0xe4bc70); g.rect(x + 2, 66, 62, 8, 0x9c642c); for (let i = 0; i <= 14; i++) { const a = Math.PI * (1.2 + i * 0.0428), r = 30; g.line(x + 33 + Math.cos(a) * r, 78 + Math.sin(a) * r, x + 33 + Math.cos(a) * (r + (i % 2 ? 2 : 4)), 78 + Math.sin(a) * (r + (i % 2 ? 2 : 4)), i > 10 ? 0xb42c1c : 0x4a2c18); } const a = Math.PI * (1.22 + clamp(v - lag) * 0.5); g.line(x + 33, 74, x + 33 + Math.cos(a) * 32, 78 + Math.sin(a) * 32, 0x2a140c); g.rect(x + 27, 70, 12, 4, 0x1c1210); for (let i = 0; i < 12; i++) g.px(x + 50 + i, 40 + i, 0xfff0c0, 0.6); }
  // 음량 막대: 말소리를 따라 오르내린다
  unit(88, 34); for (let i = 0; i < 16; i++) { const top = Math.round(clamp(v * (0.45 + hash2(i, f, 8) * 0.75)) * 7); for (let q = 0; q < 7; q++) { const on = q < top, c = q > 5 ? 0xf05438 : q > 3 ? 0xf4b444 : 0x74dc80; g.rect(326 + i * 6, 114 - q * 3, 4, 2, on ? c : mix(c, 0x101418, 0.84)); } } for (let i = 0; i < 3; i++) { const cx = 432 + i * 17; g.form(new Mask().oval(cx, 105, 7, 7), METAL, { v: 1.8, lx: -0.6, ly: -1, w: 5, up: 2.4, down: 1.2 }); const a = -2.2 + i * 0.7; g.line(cx, 105, cx + Math.cos(a) * 5, 105 + Math.sin(a) * 5, 0xf0e4c4); }
  // 집마다의 방송 스위치: 여섯 층에 다섯 집, 서른 개가 모두 켜졌다
  unit(124, 64); for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { const x = 328 + i * 16, y = 131 + j * 11; g.rect(x, y, 12, 8, 0x08090d); g.rect(x + 1, y + 1, 10, 6, 0xc88c3c); g.rect(x + 1, y + 1, 10, 2, 0xffdc8c); g.rect(x + 1, y + 6, 10, 1, 0x7c4c20); if ((i * 7 + j * 3 + f) % 12 === 0) g.rect(x + 1, y + 1, 10, 5, 0xfff2c4); }
  g.rect(430, 132, 44, 48, 0x07080c); for (let y = 134; y < 178; y += 3) for (let x = 432 + (y % 2); x < 472; x += 3) g.rect(x, y, 2, 2, METAL[2]); g.rect(430, 132, 44, 1, METAL[3]);
  unit(190, 80); for (let i = 0; i < 6; i++) g.form(new Mask().oval(338 + i * 22, 208, 7, 7), METAL, { v: 1.8, lx: -0.6, ly: -1, w: 5, up: 2.2, down: 1.2 });
};

const microphone = (g, on) => {
  g.form(poly([256, 206, 300, 206, 306, 226, 250, 226], 0), DARK, { lx: 0.6, ly: -1, v: 1.8, w: 5, up: 2.4, down: 0.6 }); g.rect(264, 211, 8, 4, on ? 0xff5a40 : 0x6c2a22); g.rect(264, 211, 8, 1, on ? 0xffc0a0 : 0x8c4030);
  // 목: 굽은 관
  let px = 274, py = 212; for (let i = 1; i <= 40; i++) { const u = i / 40, x = 274 + Math.sin(u * 2.6) * 13 - u * 26, y = 212 - Math.sin(u * 1.62) * 50; g.line(px, py, x, y, DARK[3], 3); g.line(px + 2, py, x + 2, y, DARK[5], 1); if (i % 2) g.rect(Math.round(x), Math.round(y), 3, 1, DARK[1]); px = x; py = y; }
  const tip = new Mask().limb(px + 3, py, px - 9, py + 1, 6, 7.2); g.form(tip, DARK, { lx: 0.7, ly: -1, v: 1.7, w: 7, up: 3, down: 1, dith: 0.2 }); g.each(tip, (x, y) => { if ((x + y) % 3 === 0 && (x - y + 300) % 3 === 0) g.px(x, y, DARK[0], 0.75); }); g.rim(tip, -1, 0, 2, 0x7ca0b8, 0.5); g.form(new Mask().limb(px + 7, py - 5, px + 7, py + 6, 1.6), METAL, { v: 3, lx: 0.4, ly: -1, w: 3, up: 2 }); g.rect(Math.round(px) + 6, Math.round(py) - 2, 3, 3, on ? 0xff5a40 : 0x7a3024);
};

export const broadcast = (p, f) => {
  const g = new Plate(), v = VOICE[f], T = f / BROADCAST_FRAMES, breath = Math.sin(T * Math.PI * 2) > 0.3 ? 1 : 0, on = true;
  // 뒷벽과 초점이 나간 창, CCTV
  g.gradient(0, 0, 306, H, [0x0d1219, 0x111820, 0x141d25, 0x131b20, 0x0f151a, 0x0c1014]); for (let y = 0; y < H; y++) for (let x = 0; x < 306; x++) if (noise(x / 34, y / 24, 5) > 0.62) g.px(x, y, 0x0c1118, 0.5);
  g.rect(0, 150, 306, 3, 0x2a221e); g.rect(0, 153, 306, 117, 0x101c18); g.rect(0, 153, 306, 2, 0x080c0c);
  g.rect(6, 38, 104, 92, 0x07090e); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const X = 10 + i * 49, Y = 42 + j * 43, k = j * 2 + i; for (let y = 0; y < 38; y++) for (let x = 0; x < 45; x++) { const n = k === 1 ? hash2(x >> 1, y * 20 + f, 9) * 0.9 : noise(x / 11 + k * 5, y / 9, 11) * 0.7 + (Math.abs(x - 22) < 6 + y * 0.35 ? 0.28 : 0); g.px(X + x, Y + y, [0x0e2226, 0x1a3c40, 0x2c5e5e, 0x4c8c84, 0x8cc8b8][clamp(Math.floor(n * 4.6 - (y % 3 === 0 ? 0.5 : 0)), 0, 4)]); } g.rect(X + 2, Y + 2, 8, 1, 0x8cc8b8); }
  g.glow(58, 84, 130, 110, 0x4ca8a0, 0.42, { steps: 8, mul: 0.4 });
  // 벽에 걸린 손전등과 열쇠
  g.rect(240, 46, 40, 2, 0x3a2c22); for (let i = 0; i < 4; i++) { const x = 246 + i * 9; g.rect(x, 48, 1, 5, 0x5c5a50); g.rect(x - 1, 53, 3, 4, 0x947434); g.rect(x, 57, 1, 6 + (i % 2) * 2, 0x947434); }
  rack(g, f, v);
  g.glow(360, 58, 210, 150, 0xffa44c, 0.3 + v * 0.05, { steps: 9, mul: 0.35, pow: 1.4 }); g.glow(376, 158, 190, 110, 0xffa040, 0.3, { steps: 8, mul: 0.35, clip: (x) => x < 306 });
  // 방송 중임을 알리는 붉은 등
  g.rect(462, 10, 14, 12, 0x14080a); g.form(new Mask().oval(469, 16, 5.5, 5), [0x5c1614, 0xa82c22, 0xf0583c, 0xffb894], { v: 1.6, lx: -0.5, ly: -1, w: 5, up: 1.8 });
  // 몸: 어깨와 가슴. 아래 좌표는 귀가 (172, 121)일 때의 것이고 at 이 줄여서 (186, 146)으로 옮긴다. 모자 꼭대기가 방송 문구 띠(y 98) 아래에 온다
  const K = 0.75, X = (/** @type {number} */ x) => 186 + (x - 172) * K, Y = (/** @type {number} */ y) => (y >= 270 ? 290 : 146 + (y - 121) * K), at = (/** @type {number[]} */ ...v) => v.map((q, i) => (i % 2 ? Y(q) : X(q)));
  const lit = { lx: 1, ly: -0.25 }, B = breath, torso = poly(at(98, 270, 100, 214, 112, 190 + B, 146, 176 + B, 172, 170 + B, 206, 180 + B, 226, 198 + B, 238, 226, 242, 270), 2);
  g.form(torso, SHIRT, { ...lit, v: 1.4, w: 26, up: 2.7, down: 0.8, dw: 11, dith: 0.3 }); for (const [x0, y0, x1, y1, c] of [[118, 208, 134, 226, 0], [120, 207, 137, 226, 3], [142, 214, 150, 246, 0], [144, 214, 152, 246, 3], [220, 206, 212, 222, 0], [222, 207, 214, 224, 5], [228, 222, 218, 238, 0]]) g.line(X(x0), Y(y0 + B), X(x1), Y(y1 + B), SHIRT[c], 1, 0.7); g.line(X(160), Y(222 + B), X(184), Y(224 + B), SHIRT[0]); g.line(X(160), Y(223 + B), X(184), Y(225 + B), SHIRT[3], 1, 0.7); g.rim(torso, -1, -0.5, 3, 0x5fa49c, 0.6);
  head(g, 186, 146 + (v > 0.8 ? 1 : 0), 1.125, { skin: SKIN, hair: HAIR, cap: NAVY, band: DARK, gold: GOLD, lx: 1, ly: 0.1, power: 0.94 + v * 0.06, rim: 0x6cb4ac }, { mouth: v, blink: f === 6 });
  // 옷깃, 넥타이, 견장, 가슴 표장
  const collar = poly(at(140, 178 + B, 154, 168 + B, 178, 184 + B, 196, 176 + B, 214, 188 + B, 204, 204 + B, 190, 194 + B, 172, 206 + B, 150, 192 + B)); g.form(collar, SHIRT, { ...lit, v: 2, w: 12, up: 2.6, down: 0.5, dith: 0.3 }); g.line(X(150), Y(193 + B), X(172), Y(207 + B), SHIRT[0]); g.line(X(173), Y(207 + B), X(190), Y(195 + B), SHIRT[0]);
  g.form(poly(at(186, 192 + B, 198, 192 + B, 202, 204 + B, 212, 270, 190, 270, 190, 206 + B)), DARK, { ...lit, v: 1.4, w: 8, up: 2.2, down: 0.4 }); g.line(X(188), Y(205 + B), X(202), Y(204 + B), DARK[0]);
  g.form(poly(at(106, 194 + B, 138, 180 + B, 142, 187 + B, 108, 203 + B)), NAVY, { lx: 0, ly: -1, v: 1.6, w: 3, up: 2.2, down: 0.4 }); g.rect(X(133), Y(184 + B), 3, 4, GOLD[2]); g.rect(X(133), Y(184 + B), 3, 1, GOLD[3]);
  microphone(g, on);
  // 마이크 받침의 단추를 누르는 손
  const arm = new Mask().limb(206, 262, 246, 226, 20, 12); g.form(arm, SHIRT, { ...lit, ly: -1, v: 1.6, w: 12, up: 2.6, down: 1, dith: 0.3 }); const hand = new Mask().limb(246, 222, 256, 214, 9, 7.5).limb(256, 210, 268, 209, 3.4, 2.8).limb(255, 215, 266, 217, 3.2, 2.6); g.form(hand, SKIN, { ...lit, ly: -0.8, v: 2.2, w: 8, up: 2.8, down: 1, dith: 0.3 });
  g.glow(268, 212, 40, 26, 0xff4a30, 0.3, { steps: 5, mul: 0.4 }); g.glow(469, 16, 46, 34, 0xff4a30, 0.34 + v * 0.1, { steps: 6, mul: 0.3 });
  for (let i = 0; i < 26; i++) { const x = 216 + hash2(i, 1, 6) * 88, y = 70 + ((hash2(i, 2, 6) + T * (i % 2 ? 1 : -1) * 0 + Math.sin(T * 6.283 + i) * 0.01) % 1) * 120; g.px(Math.round(x), Math.round(y), 0xffc880, 0.35); }
  g.fog(0, 200, W, 70, 0x07080c, 0, 0.6); g.blit(p);
};
