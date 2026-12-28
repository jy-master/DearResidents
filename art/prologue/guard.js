// @ts-check
// 보안요원의 옆얼굴과 모자. 사무실과 방송 장면이 함께 쓴다. 좌표는 귀를 (0, 0)으로 한 단위이고 s 배로 그린다. 오른쪽을 본다.
import { Mask } from './paint.js';

/** @typedef {{ skin: number[], hair: number[], cap: number[], band: number[], gold: number[], lx: number, ly: number, power: number, rim?: number }} Tone */
/** @param {any} g @param {number} ox @param {number} oy @param {number} s @param {Tone} t @param {{ mouth?: number, blink?: boolean }} [o] mouth: 입을 벌린 정도(0~1) */
export const head = (g, ox, oy, s, t, { mouth = 0, blink = false } = {}) => {
  const P = (/** @type {number[]} */ ...v) => v.map((q, i) => (i % 2 ? oy : ox) + q * s), X = (u) => Math.round(ox + u * s), Y = (v) => Math.round(oy + v * s), n = Math.max(1, Math.round(s)), light = { lx: t.lx, ly: t.ly };
  const area = (pts, k = 0) => new Mask().poly(P(...pts), k), m = mouth * 3, edge = (mask) => { if (t.rim) g.rim(mask, -1, -0.25, Math.max(1, Math.round(1.6 * s)), t.rim, 0.75); return mask; };
  // 목
  const neck = area([-15.6, 4, 9, 18, 9, 32, 16, 42, -20, 42, -14.4, 24], 1); g.form(neck, t.skin, { ...light, v: 1.2, w: Math.round(7 * s), up: 1.6 * t.power, down: 0.6, dith: 0.3 }); edge(neck);
  // 얼굴
  const face = area([-8, -18, 15, -18, 16.5, -10, 15.2, -6, 17, -2, 22.4, 5, 21.6, 8, 17.6, 9.2, 19.6, 12.2, 18.6, 14, 18.4 - m * 0.3, 15 + m * 0.4, 19 - m * 0.4, 17 + m, 16.6, 19.5 + m, 17.6, 24 + m, 14, 29 + m, 6, 28 + m * 0.7, -4, 18, -8, 6], s > 0.9 ? 1 : 0);
  g.form(face, t.skin, { ...light, v: 2, w: Math.round(17 * s), up: 3.3 * t.power, down: 0.8, dw: Math.round(8 * s), dith: 0.35 });
  // 뺨과 턱의 그늘, 팔자 주름
  g.each(area([-6, 8, 4, 12, 12, 22 + m, 13, 28 + m, 5, 27 + m, -4, 18], 1), (x, y) => g.px(x, y, t.skin[1], 0.42)); g.line(X(14), Y(8), X(12.6), Y(14), t.skin[2], n, 0.55); g.line(X(10), Y(1.5), X(14), Y(2.4), t.skin[2], n, 0.6);
  // 눈썹, 눈, 콧구멍, 입
  g.fill(area([7.4, -8.6, 15.6, -7.8, 15.4, -5.8, 7, -6.6]), t.hair[1]); g.fill(area([8.4, -4.6, 15, -4.4, 14.6, -3.2, 8.4, -3.4]), t.skin[1], 0.8);
  if (blink) g.line(X(9), Y(-2), X(14), Y(-1.8), t.skin[0], n); else { g.fill(area([9, -3.6, 14.4, -3.6, 14, 0.2, 9.6, 0.2]), t.skin[t.skin.length - 1], 0.85); g.fill(area([11.4, -3.8, 14, -3.8, 13.8, 0.4, 11.4, 0.4]), t.hair[0]); if (s > 0.9) g.rect(X(13), Y(-3), n, n, 0xffffff); g.line(X(8.6), Y(-3.8), X(14.4), Y(-3.8), t.hair[0], n); }
  g.rect(X(17.4), Y(7), Math.max(1, Math.round(2 * s)), n, t.skin[1]);
  if (mouth > 0.1) { g.fill(area([12.6, 13.6, 18.6, 13.6, 18.4 - m * 0.3, 15 + m, 13.4, 14.8 + m]), 0x1c0e12); if (s > 0.9) g.rect(X(15.6), Y(13.8), Math.round(2.6 * s), n, t.skin[t.skin.length - 2], 0.8); } else g.line(X(12.4), Y(14.2), X(18.4), Y(13.8), t.skin[0], n, 0.85);
  // 머리카락과 귀
  const hair = area([-18, -20, 1, -20, 2, -7, -1.4, -5, -2.6, 4, -5, 7, -8.6, 9.6, -15.4, 9, -17.4, 2], s > 0.9 ? 1 : 0); g.form(hair, t.hair, { ...light, v: 1, w: Math.round(5 * s), up: 1.4 * t.power, down: 0.8, fn: (x, y) => ((x + (y >> 1)) % 4 === 0 ? 0.7 : 0) }); edge(hair);
  g.form(new Mask().oval(ox + 0.6 * s, oy + 1.5 * s, 4 * s, 6 * s), t.skin, { ...light, v: 2.4, w: Math.round(3 * s) || 1, up: 1.6 * t.power, down: 1.2 }); if (s > 0.6) { g.line(X(-0.4), Y(-1.4), X(1.4), Y(-1), t.skin[1], n); g.line(X(-0.6), Y(-1), X(0.4), Y(4), t.skin[1], n); }
  // 모자: 앞이 솟은 정모, 검은 띠, 짧은 챙
  const crown = area([-19, -19, -21, -27, -17, -33, -4, -37, 10, -41, 19, -37, 21, -29, 18, -19], s > 0.9 ? 2 : 1); g.form(crown, t.cap, { ...light, ly: -1.2, v: 2.2, w: Math.round(11 * s), up: 2.8 * t.power, down: 1.4, dith: 0.3 }); edge(crown); g.line(X(-18), Y(-28), X(19), Y(-31), t.cap[1], n, 0.6);
  const band = area([-19, -22, 18.5, -23, 18, -15.5, -18, -14.5]); g.form(band, t.band, { ...light, v: 1.4, w: Math.round(7 * s), up: 2.4 * t.power, down: 0.6 }); edge(band); g.line(X(-18), Y(-22.4), X(18), Y(-23), t.band[0], n);
  g.form(area([7, -16.4, 19, -20, 28, -16, 35, -10.6, 34, -7.8, 24, -11.4, 14, -13.6]), t.band, { ...light, ly: -1, v: 1, w: Math.max(2, Math.round(4 * s)), up: 3.2 * t.power, down: 0.6 });
  // 이마에 드리운 챙 그늘
  g.each(area([4, -13.4, 16.2, -13, 16, -9.4, 4, -11]), (x, y) => { if (face.has(x, y)) g.px(x, y, t.skin[1], 0.6); });
  // 별 없는 방패 모양 표장
  g.form(area([11, -35, 18, -36, 18.4, -29, 14.6, -25.6, 11, -28.6]), t.gold, { ...light, v: 1.4, w: Math.max(2, Math.round(3 * s)), up: 2 * t.power, down: 0.8 });
};
