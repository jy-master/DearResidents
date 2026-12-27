// @ts-check
// 인물 28x58(어른 키 54). 발끝이 맨 아래에 온다. 숨 쉬는 두 동작과 고개(몸)를 돌린 동작, 모두 세 장.
import { shapeRect, shapePoly, formBevel, formRidged, formFlat, WHITE, METAL, BLACK, CLOTH, RED, BLUE, GREEN, YELLOW, PINK, PURPLE, RUBBER, RUST, WOOD, BLOOD, rampFrom } from './kit.js';
export const PERSON_W = 28, PERSON_H = 58;
const r8 = (/** @type {number[]} */ ...c) => rampFrom(c, 8);
export const SKIN = r8(0x5a3428, 0xa06a4e, 0xd2a07a, 0xf0c8a0), PALE = r8(0x5c4038, 0xa87c64, 0xdcb090, 0xf6dcbc), DEAD = r8(0x262e28, 0x52604e, 0x84906e, 0xb0b890);
export const HAIR = r8(0x100e10, 0x221c1c, 0x3c302c, 0x5e4c42);
export const GREY = r8(0x3c3c40, 0x6e6e70, 0xa0a09c, 0xd0cec4), DENIM = r8(0x141c2c, 0x2a3a54, 0x4a607c, 0x7c90a0), KHAKI = r8(0x3a3024, 0x6a5a40, 0x988660, 0xc0b088), NAVY = r8(0x0e1626, 0x1e3050, 0x34507a, 0x6484a4);

/** @typedef {{ skin?: any, hair?: any, top: any, topBody?: number, legs: any, style?: string, h?: number, skirt?: boolean, dead?: boolean, extra?: string, shoe?: any, build?: number }} Who */
/** @type {Record<string, Who>} */
export const PEOPLE = {
  guard: { top: BLUE, topBody: 4, legs: NAVY, extra: 'guard', shoe: BLACK },
  'resident-1': { top: PURPLE, legs: DENIM, extra: 'cardigan', style: 'short' }, // 아저씨: 조끼
  'resident-2': { skin: PALE, top: RED, legs: DENIM, style: 'long', extra: 'hood' }, // 젊은 여성: 후드
  'resident-3': { hair: GREY, top: PINK, topBody: 3, legs: PURPLE, style: 'perm', h: 48, extra: 'granny' }, // 할머니
  'resident-4': { top: GREEN, topBody: 3, legs: KHAKI, style: 'short', extra: 'pack' }, // 청년: 배낭
  'resident-5': { skin: PALE, top: YELLOW, legs: DENIM, style: 'bob', h: 38, extra: 'kid' }, // 아이
  'resident-6': { hair: GREY, top: CLOTH, topBody: 4, legs: KHAKI, style: 'bald', h: 51, extra: 'cardigan' }, // 할아버지
  'zombie-1': { skin: DEAD, top: WHITE, topBody: 4, legs: DENIM, style: 'short', dead: true, extra: 'tie' }, // 회사원
  'zombie-2': { skin: DEAD, top: PINK, topBody: 3, legs: KHAKI, style: 'long', dead: true },
  'zombie-3': { skin: DEAD, hair: GREY, top: RUST, topBody: 4, legs: BLACK, style: 'bald', dead: true, build: 1 },
  'zombie-4': { skin: DEAD, top: YELLOW, topBody: 3, legs: DENIM, style: 'bob', dead: true, extra: 'apron' },
};
export const FRAMES = 3;

/** @param {import('./kit.js').Pen} p @param {string} name @param {number} f */
export const person = (p, name, f, ox = 0) => {
  const who = PEOPLE[name], { dead = false, style = 'short', legs, top, topBody = 4 } = who, skin = who.skin ?? SKIN, hair = who.hair ?? HAIR, shoe = who.shoe ?? RUBBER;
  const H = who.h ?? 54, k = H / 54, base = PERSON_H, Y = (/** @type {number} */ v) => Math.round(base - v * k), z = 0.5; // v: 발바닥부터의 높이(54 기준)
  const breath = f === 1 ? 1 : 0, sway = dead ? [0, -1, 1][f] : 0, turn = !dead && f === 2 ? 1 : 0, wide = who.build ?? 0;
  const cx = ox + 14, lean = dead ? 2 : 0, S = (/** @type {number} */ v) => cx + Math.round((sway + lean) * Math.max(0, (v - 24) / 26)); // 위로 갈수록 기운다
  const seg = (pts, ramp, body, o = {}) => { const s = shapePoly(pts); p.shape(s, ramp, body, { z, form: o.fold ? formRidged(formFlat(), { along: 'v', period: 4 }) : formBevel(s, { width: o.w ?? 2 }), ...o.x }); };
  const dy = breath;
  // 다리와 신발
  const hip = Y(27), foot = base - 2, spread = dead ? 2 : 1;
  if (who.extra !== 'granny') {
    seg([cx - 5 - wide, hip, cx, hip, cx - 1, foot, cx - 5 - spread, foot], legs, 4); seg([cx, hip, cx + 5 + wide, hip, cx + 4 + spread, foot, cx + 1, foot], legs, 3); p.px(cx - 1, hip + 4, 1, foot - hip - 6, legs[1], { z });
    p.px(cx - 4, Y(13), 3, 1, legs[2], { z }); p.px(cx + 2, Y(12), 3, 1, legs[1], { z });
  } else { seg([cx - 6, hip - 1, cx + 6, hip - 1, cx + 5, foot, cx - 5, foot], legs, 4, { fold: true }); for (let i = 0; i < 7; i++) p.px(cx - 4 + ((i * 5) % 9), Y(24 - i * 3), 1, 1, PINK[6], { z }); }
  p.box(cx - 7 - (spread - 1), base - 3, 6, 3, shoe, 3, { z }); p.box(cx + 1, base - 3, 6 + (spread - 1), 3, shoe, 3, { z }); p.px(cx - 7, base - 1, 6, 1, dead ? shoe[1] : shoe[4], { z }); p.px(cx + 1, base - 1, 6, 1, dead ? shoe[1] : shoe[4], { z });
  // 몸통
  const sh = Y(44) + dy, waist = Y(25), sx = S(44), drop = dead ? 2 : 0;
  const torso = [sx - 6 - wide, sh + 1, sx - 3, sh - 1, sx + 3, sh - 1, sx + 6 + wide, sh + 1 + drop, cx + 6 + wide, waist, cx - 6 - wide, waist];
  const arm = (side) => { // 팔: 산 사람은 옆에, 좀비는 앞으로 늘어뜨린다
    const a = sx + side * (6 + wide), ay = sh + 1 + (side > 0 ? drop : 0), ey = Y(34) + dy, hy = dead ? Y(side > 0 ? 19 : 25) + (f === (side > 0 ? 1 : 2) ? 1 : 0) : Y(25) + dy, ex = a + side * 2, hx = dead ? cx + side * 7 + (side > 0 ? 1 : 2) : a + side * 1;
    seg([a - 2, ay, a + 2, ay, ex + 1.5, ey, hx + 1.5, hy, hx - 1.5, hy, ex - 1.8, ey], top, side > 0 ? topBody - 1 : topBody, { w: 1 }); p.box(hx - 1, hy - 1, 3, 4, skin, side > 0 ? 4 : 5, { z }); if (dead) { p.px(hx - 1, hy + 3, 1, 1, skin[3], { z }); p.px(hx + 1, hy + 3, 1, 2, skin[3], { z }); }
  };
  arm(1); seg(torso, top, topBody); arm(-1);
  p.px(cx - 6 - wide, waist - 1, 12 + wide * 2, 1, top[topBody - 2], { z }); p.px(sx - 2, sh + 8, 1, 7, top[topBody - 1], { z }); p.px(sx + 3, sh + 6, 1, 8, top[topBody - 1], { z });
  // 목과 머리
  const hx = S(50) + turn + (dead ? 1 : 0), ht = Y(54) + dy + (dead ? 2 : 0), hh = Math.round(who.extra === 'kid' ? 10 : 10 * Math.max(k, 0.94)); p.px(sx - 1, sh - 3, 4, 3, skin[3], { z }); p.px(sx - 2, sh - 1, 5, 1, skin[4], { z });
  const head = shapePoly([hx - 3, ht, hx + 3, ht, hx + 4.4, ht + 3, hx + 4, ht + hh - 3, hx + 2, ht + hh, hx - 2, ht + hh, hx - 4, ht + hh - 3, hx - 4.4, ht + 3]); p.shape(head, skin, 5, { z, form: formBevel(head, { width: 1 }) });
  const eye = ht + 5; if (dead) { p.px(hx - 3, eye, 2, 1, BLACK[1], { z }); p.px(hx + 1, eye, 2, 1, BLACK[1], { z }); p.px(hx - 2, eye, 1, 1, 0xdcd8a0, { z }); p.px(hx + 2, eye, 1, 1, 0xdcd8a0, { z }); p.px(hx - 1, eye + 3, 3, 1, BLOOD[0], { z }); p.px(hx, eye + 4, 2, 1, BLOOD[2], { z }); p.px(hx - 3, eye + 2, 1, 2, skin[2], { z }); }
  else { p.px(hx - 2, eye, 1, 1, BLACK[1], { z }); p.px(hx + 2, eye, 1, 1, BLACK[1], { z }); p.px(hx, eye + 1, 1, 1, skin[4], { z }); p.px(hx - 1, eye + 3, 2, 1, skin[2], { z }); if (hair === GREY) { p.px(hx - 3, eye + 2, 1, 1, skin[3], { z }); p.px(hx + 3, eye + 2, 1, 1, skin[3], { z }); } }
  if (style === 'bald') { p.px(hx - 4, ht + 2, 1, 4, hair[4], { z }); p.px(hx + 4, ht + 2, 1, 4, hair[3], { z }); }
  else { p.box(hx - 4, ht - 1, 9, 3, hair, 3, { z, bevel: 1 }); p.px(hx - 3, ht - 2, 7, 1, hair[4], { z }); p.px(hx - 5, ht, 1, 4, hair[3], { z }); p.px(hx + 5, ht, 1, 4, hair[2], { z }); p.px(hx - 3, ht + 2, 3, 1, hair[3], { z }); p.px(hx - 2, ht - 1, 3, 1, hair[6], { z });
    if (style === 'long') { p.box(hx - 6, ht + 1, 2, 13, hair, 3, { z, bevel: 0 }); p.box(hx + 5, ht + 1, 2, 12, hair, 2, { z, bevel: 0 }); p.px(hx - 5, ht + 2, 1, 7, hair[5], { z }); } if (style === 'bob') { p.box(hx - 6, ht + 1, 2, 8, hair, 3, { z, bevel: 0 }); p.box(hx + 5, ht + 1, 2, 8, hair, 2, { z, bevel: 0 }); }
    if (style === 'perm') for (let i = 0; i < 12; i++) { const a = -0.3 - i * 0.24; p.px(Math.round(hx + Math.cos(a) * 5.4) - 1, Math.round(ht + 3 + Math.sin(a) * 4.6) - 1, 2, 2, hair[3 + (i % 3)], { z }); } }
  // 차림새
  const e = who.extra;
  if (e === 'guard') {
    p.box(hx - 5, ht - 3, 11, 4, NAVY, 3, { z, bevel: 1 }); p.px(hx - 5, ht + 1, 12, 1, BLACK[1], { z }); p.px(hx - 5, ht + 2, 11, 1, skin[3], { z }); p.px(hx, ht - 2, 2, 2, YELLOW[6], { z }); // 모자
    p.px(sx, sh - 1, 1, 10, NAVY[1], { z }); p.px(sx - 1, sh + 1, 3, 1, NAVY[2], { z }); p.px(sx - 5, sh + 4, 3, 2, YELLOW[6], { z }); p.px(sx + 3, sh + 4, 3, 1, WHITE[6], { z }); // 넥타이, 배지, 이름표
    p.px(sx - 7, sh + 1, 3, 1, NAVY[2], { z }); p.px(sx + 5, sh + 1, 3, 1, NAVY[2], { z }); p.px(sx - 9, sh + 6, 3, 3, YELLOW[5], { z }); // 견장, 완장
    p.box(cx - 6, waist - 1, 12, 3, BLACK, 3, { z, bevel: 0 }); p.px(cx - 1, waist - 1, 3, 3, YELLOW[5], { z }); p.box(cx + 4, waist, 3, 6, BLACK, 4, { z }); p.px(cx + 6, waist - 4, 1, 4, BLACK[4], { z }); // 허리띠, 무전기
    p.box(sx - 9, Y(25) + dy + 1, 3, 8, BLACK, 4, { z }); p.px(sx - 9, Y(25) + dy + 8, 3, 1, 0xf6e8a8, { z }); // 손전등
  }
  if (e === 'cardigan') { p.px(sx - 1, sh, 3, waist - sh - 1, CLOTH[6], { z }); p.px(sx, sh + 3, 1, waist - sh - 5, CLOTH[4], { z }); }
  if (e === 'hood') { p.box(sx - 5, sh - 2, 11, 3, top, topBody - 1, { z }); p.px(sx - 1, sh + 1, 1, 5, WHITE[6], { z }); p.px(sx + 2, sh + 1, 1, 4, WHITE[6], { z }); p.px(cx - 4, waist - 6, 8, 1, top[topBody - 2], { z }); }
  if (e === 'granny') { p.box(sx - 5, sh, 11, waist - sh - 1, GREEN, 3, { z, form: formRidged(formFlat(), { along: 'v', period: 4 }) }); p.px(sx, sh, 1, waist - sh, GREEN[5], { z }); }
  if (e === 'pack') { p.px(sx - 4, sh, 2, 11, WOOD[2], { z }); p.px(sx + 4, sh, 2, 11, WOOD[2], { z }); p.box(sx - 10, sh + 1, 3, 12, WOOD, 3, { z }); }
  if (e === 'kid') { p.px(sx - 3, sh + 4, 7, 2, WHITE[6], { z }); p.px(sx - 3, sh + 8, 7, 1, RED[4], { z }); }
  if (e === 'tie') { p.px(sx + 1, sh, 1, 3, RED[3], { z }); p.px(sx + 2, sh + 3, 1, 5, RED[3], { z }); }
  if (e === 'apron') { p.box(cx - 5, Y(37), 10, Math.round(17 * k), CLOTH, 4, { z }); p.px(cx - 4, Y(27), 8, 1, CLOTH[2], { z }); }
  if (dead) { // 마른 핏자국과 해진 옷
    for (let i = 0; i < 16; i++) { const x = Math.round(sx - 4 + p.rnd(i, 60) * 8), y = Math.round(sh + 2 + p.rnd(i, 61) * 11); p.px(x, y, p.rnd(i, 62) > 0.5 ? 2 : 1, p.rnd(i, 63) > 0.6 ? 3 : 1, BLOOD[1 + (i % 3)], { z }); }
    p.px(cx - 5, Y(15), 3, 3, skin[4], { z }); p.px(cx - 4, Y(12), 1, 2, BLOOD[2], { z }); p.px(sx - 8, Y(37), 2, 2, skin[4], { z }); p.px(cx + 3, waist - 2, 2, 2, legs[2], { z });
  }
};

/** 좀비가 있던 자리의 흔적: 벽에 튄 자국과 바닥에 끌린 자국, 흩어진 물건 */
export const TRACE_W = 110, TRACE_H = 84;
export const trace = (p, n) => {
  const z = 0.5, dot = (x, y, w, h, t) => p.px(Math.round(x), Math.round(y), w, h, BLOOD[t], { z });
  const cx = n === 1 ? 74 : 34; for (let k = 0; k < 60; k++) { const a = p.rnd(k, 1) * 6.283, d = p.rnd(k, 2) ** 1.7 * 19, big = d < 7; dot(cx + Math.cos(a) * d, 20 + Math.sin(a) * d * 0.8, big ? 3 : 1 + (k % 2), big ? 3 : 1, big ? 2 : 1 + (k % 2)); }
  for (const [d, l] of [[-6, 16], [-1, 26], [4, 12], [8, 20]]) for (let j = 0; j < l; j++) dot(cx + d, 22 + j, j < l * 0.5 ? 2 : 1, 1, j > l - 3 ? 3 : 2);
  for (let i = 0; i < 78; i++) for (const o of [0, 1, 3, 4, 6]) if (p.rnd(i >> 2, o + 9) > 0.3) dot(16 + i, 64 + o + i * (n === 1 ? 0.12 : -0.08), 1, 1, 1 + ((o + (i >> 3)) % 3));
  for (let k = 0; k < 40; k++) { const a = p.rnd(k, 5) * 6.283, d = Math.sqrt(p.rnd(k, 6)); dot((n === 1 ? 92 : 18) + Math.cos(a) * d * 13, 71 + Math.sin(a) * d * 4, 3, 1, 1 + (k % 3)); }
  for (let k = 0; k < 7; k++) { const x = 8 + p.rnd(k, 7) * 90, y = 60 + p.rnd(k, 8) * 18; p.px(Math.round(x), Math.round(y), 4 + (k % 3), 2, [CLOTH[6], CLOTH[4], WHITE[5]][k % 3], { z }); }
};
