// @ts-check
// 인물의 동작. 뼈대(엉덩이, 무릎, 발목, 어깨, 팔꿈치, 손)를 자세로 정하고 people.js 의 옷차림을 입힌다.
// 옆모습은 오른쪽을 보는 한 벌만 그린다. 좌표 (x, v)는 칸 맨 아래 가운데가 원점, v 는 위쪽이 +, 어른 키 54 기준이다.
import { shapePoly, formBevel, formFlat, formRidged, WHITE, METAL, BLACK, CLOTH, RED, BLUE, GREEN, YELLOW, PINK, RUBBER, WOOD, PINE, OOZE, mix } from './kit.js';
import { PEOPLE, person, PERSON_W, SKIN, HAIR, GREY, NAVY } from './people.js';

const LIVING = Object.keys(PEOPLE).filter((n) => !PEOPLE[n].dead), DEAD_ONES = Object.keys(PEOPLE).filter((n) => PEOPLE[n].dead);
const rad = (/** @type {number} */ d) => (d * Math.PI) / 180;

/** 한 프레임에 나아가는 거리(px). 게임이 이만큼 옮기면 딛은 발이 미끄러지지 않는다 */
export const PACE = { guard: 5, 'resident-1': 5, 'resident-2': 5, 'resident-3': 3, 'resident-4': 5, 'resident-5': 4, 'resident-6': 4, 'zombie-1': 4, 'zombie-2': 4, 'zombie-3': 3, 'zombie-4': 4 };

// ---- 뼈대
/** 두 마디 관절: a 에서 t 까지, bend 가 +면 진행 방향의 왼쪽으로 꺾인다 */
const joint = (a, t, l1, l2, bend) => { const dx = t[0] - a[0], dy = t[1] - a[1], d = Math.min(Math.hypot(dx, dy), (l1 + l2) * 0.999), base = Math.atan2(dy, dx), k = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d || 1)))); return [a[0] + Math.cos(base + bend * k) * l1, a[1] + Math.sin(base + bend * k) * l1]; };
/** 신발: 앞꿈치나 뒤꿈치를 축으로 기울인다. pitch 가 +면 앞코가 들린다 */
const SOLE = [[-2.7, 0], [5.3, 0], [5.5, 1.5], [2, 3.4], [-2.6, 3.6]], ANKLE = [-0.3, 3.3];
const footAt = ({ x, v = 0, pitch = 0 }) => { const a = rad(pitch), pivot = pitch >= 0 ? [-2.7, 0] : [3.6, 0], turn = ([px, py]) => { const dx = px - pivot[0], dy = py - pivot[1]; return [x + pivot[0] + dx * Math.cos(a) - dy * Math.sin(a), v + pivot[1] + dx * Math.sin(a) + dy * Math.cos(a)]; }; const pts = SOLE.map(turn), low = Math.min(...pts.map((q) => q[1])) - v; return { pts: pts.map(([px, py]) => [px, py - low]), ankle: turn(ANKLE).map((c, i) => c - (i ? low : 0)) }; };

/** 칸 하나에 그리는 도구: 좌표 변환과 팔다리 */
const stage = (p, name, ox, W, H) => {
  const who = PEOPLE[name], k = (who.h ?? 54) / 54, wk = (1 + k) / 2, cx = ox + W / 2, z = 0.5;
  const at = ([x, v]) => [cx + x * k, H - v * k], X = (/** @type {number} */ x) => Math.round(cx + x * k), Y = (/** @type {number} */ v) => Math.round(H - v * k);
  const poly = (pts, ramp, body, w = 1.5, form = null) => { const s = shapePoly(pts.flatMap(at)); p.shape(s, ramp, body, { z, form: form ?? formBevel(s, { width: w }) }); return s; };
  const inCell = (x) => x >= ox && x < ox + W;
  const px = (x, y, w, h, c) => { for (let i = 0; i < w; i++) if (inCell(x + i)) p.px(x + i, y, 1, h, c, { z }); };
  /** 이미 그린 몸 위에서만 가장자리를 눌러 팔다리를 떼어 보이게 한다 */
  const edge = (pts, ws, tone = 0.62) => { const q = pts.map(at); const xs = q.map((c) => c[0]), ys = q.map((c) => c[1]); for (let y = Math.floor(Math.min(...ys) - 5); y <= Math.max(...ys) + 5; y++) for (let x = Math.floor(Math.min(...xs) - 5); x <= Math.max(...xs) + 5; x++) { let best = 9; for (let i = 0; i + 1 < q.length; i++) { const [ax, ay] = q[i], [bx, by] = q[i + 1], l = (bx - ax) ** 2 + (by - ay) ** 2 || 1, t = Math.max(0, Math.min(1, ((x + 0.5 - ax) * (bx - ax) + (y + 0.5 - ay) * (by - ay)) / l)); best = Math.min(best, Math.hypot(x + 0.5 - ax - t * (bx - ax), y + 0.5 - ay - t * (by - ay)) - ((ws[i] + (ws[i + 1] - ws[i]) * t) * wk) / 2); } if (best <= 1.15 && inCell(x) && p.L.has(x, y)) p.shade(x, y, 1, 1, tone); } };
  const limb = (pts, ws, ramp, body, w = 1.5) => { const left = [], right = []; pts.forEach((c, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = (ws[i] * wk) / k / 2; left.push([c[0] - (dy / l) * h, c[1] + (dx / l) * h]); right.unshift([c[0] + (dy / l) * h, c[1] - (dx / l) * h]); }); poly([...left, ...right], ramp, body, w); };
  return { p, who, k, wk, cx, z, H, at, X, Y, poly, px, edge, limb, skin: who.skin ?? SKIN, hair: who.hair ?? HAIR, shoe: who.shoe ?? RUBBER, extra: who.extra, wide: who.build ?? 0 };
};

// ---- 옆모습
const leg = (c, hip, foot, near) => {
  const { who, limb, edge, poly, extra } = c, f = footAt(foot), body = near ? 4 : 2, r = who.legs, baggy = extra === 'granny' ? 1.4 : 0, knee = joint(hip, f.ankle, 12.2, 12.2, 1), pts = [hip, knee, f.ankle], ws = [7.2 + baggy + c.wide, 5.6 + baggy, 4.2 + baggy * 0.4];
  poly(f.pts, c.shoe, near ? 4 : 2, 1); const s = f.pts; c.p.line(...pair(c, s[0]), ...pair(c, s[1]), c.shoe[near ? 1 : 0], { z: c.z });
  if (near) edge(pts, ws, 0.7); limb(pts, ws, r, body, 2);
  const kx = c.X(knee[0]), ky = c.Y(knee[1]); if (near) { c.px(kx - 2, ky + 1, 3, 1, r[2]); c.px(kx + 1, ky - 1, 1, 2, r[Math.min(7, body + 1)]); } // 무릎 주름
  if (who.dead && near) { c.px(kx, ky, 2, 2, c.skin[4]); c.px(kx, ky + 2, 1, 2, OOZE[2]); }
};
const pair = (c, q) => { const [x, y] = c.at(q); return [Math.round(x), Math.round(y) - 1]; };
/** 팔. s: 어깨 각도(아래가 0, 앞이 +), e: 팔꿈치 굽힘. 또는 hand: 손이 닿을 자리 */
const arm = (c, shoulder, a, near, hold) => {
  const { who, limb, edge, extra } = c, U = 8.8, F = 8.2, dir = (d) => [Math.sin(rad(d)), -Math.cos(rad(d))]; let elbow, hand;
  if (a.hand) { hand = a.hand; elbow = joint(shoulder, hand, U, F, a.bend ?? -1); } else { const u = dir(a.s), f = dir(a.s + a.e); elbow = [shoulder[0] + u[0] * U, shoulder[1] + u[1] * U]; hand = [elbow[0] + f[0] * F, elbow[1] + f[1] * F]; }
  const body = (who.topBody ?? 4) - (near ? 0 : 2), pts = [shoulder, elbow, hand], ws = [5 + c.wide * 0.6, 4.4, 3.4]; if (near) edge(pts, ws, 0.6);
  const l = Math.hypot(hand[0] - elbow[0], hand[1] - elbow[1]) || 1, tip = [hand[0] + ((hand[0] - elbow[0]) / l) * 2.2, hand[1] + ((hand[1] - elbow[1]) / l) * 2.2];
  hold?.(tip, hand, elbow); limb([hand, tip], [3.2, 3], c.skin, near ? 5 : 3, 1); limb(pts, ws, who.top, Math.max(1, body), 1.5);
  if (near) { const [ex, ey] = [c.X(elbow[0]), c.Y(elbow[1])]; c.px(ex - 1, ey, 2, 1, who.top[Math.max(0, body - 2)]); }
  if (extra === 'guard' && near) { const m = [shoulder[0] + (elbow[0] - shoulder[0]) * 0.55, shoulder[1] + (elbow[1] - shoulder[1]) * 0.55]; c.px(c.X(m[0]) - 1, c.Y(m[1]) - 1, 3, 3, YELLOW[5]); c.px(c.X(m[0]), c.Y(m[1]), 1, 1, NAVY[2]); } // 완장
  return { elbow, hand, tip };
};
/** 얼굴 옆모습. (hx, ht)는 머리 가운데와 정수리, 화면 px */
const headSide = (c, hx, ht, { down = 0, blink = false, swing = 0 } = {}) => {
  const { p, who, z, skin, hair, px } = c, style = who.style ?? 'short', dead = who.dead, big = Math.max(c.k, 0.94), hh = Math.round(10 * big), s = shapePoly([hx - 3, ht, hx + 2, ht, hx + 4, ht + 2, hx + 4.2, ht + 6, hx + 3.4, ht + hh - 1, hx + 1.5, ht + hh, hx - 1.5, ht + hh, hx - 4, ht + hh - 4, hx - 4.4, ht + 3]);
  p.shape(s, skin, 5, { z, form: formBevel(s, { width: 1 }) }); const e = ht + 4 + down;
  px(hx + 4, e + 1, 1, 2, skin[5]); px(hx + 3, e + 3, 1, 1, skin[4]); // 코
  if (dead) { px(hx + 1, e, 2, 1, BLACK[1]); px(hx + 2, e, 1, 1, 0xdcd8a0); px(hx + 1, e + 4, 3, 1, OOZE[0]); px(hx + 2, e + 5, 2, 1, OOZE[2]); px(hx - 1, e + 2, 1, 2, skin[2]); }
  else { px(hx + 2, e, blink ? 2 : 1, 1, blink ? skin[2] : BLACK[1]); if (!blink) px(hx + 3, e, 1, 1, WHITE[5]); px(hx + 1, e - 1, 3, 1, mix(hair[2], skin[3], 0.35)); px(hx + 2, e + 4, 2, 1, skin[2]); if (hair === GREY) px(hx + 1, e + 3, 1, 2, skin[3]); }
  if (style !== 'long' && style !== 'bob') { px(hx - 1, e, 2, 3, skin[4]); px(hx - 1, e + 1, 1, 1, skin[2]); } // 귀
  if (style === 'bald') { px(hx - 4, ht + 3, 3, 4, hair[4]); px(hx - 4, ht + 6, 2, 2, hair[3]); px(hx - 2, ht, 4, 1, skin[7]); }
  else {
    const cap = shapePoly([hx - 4, ht - 1, hx + 2, ht - 2, hx + 5, ht + 1, hx + 4, ht + 3, hx + 0, ht + 3, hx - 1, ht + 5, hx - 2, ht + hh - 3, hx - 5, ht + hh - 4, hx - 5.6, ht + 2]); p.shape(cap, hair, 3, { z, form: formBevel(cap, { width: 1 }) }); px(hx - 2, ht - 1, 4, 1, hair[6]); px(hx - 4, ht + 2, 1, 3, hair[5]);
    if (style === 'long') { p.poly([hx - 5.5, ht + 2, hx - 0.5, ht + 2, hx - 1, ht + 9, hx - 3 - swing, ht + 16, hx - 7 - swing, ht + 15, hx - 6, ht + 8], hair, 3, { z }); px(hx - 4, ht + 4, 1, 7, hair[5]); }
    if (style === 'bob') { p.poly([hx - 5.5, ht + 1, hx, ht + 2, hx, ht + 8, hx - 2, ht + 10, hx - 6, ht + 9], hair, 3, { z }); px(hx - 4, ht + 3, 1, 5, hair[5]); }
    if (style === 'perm') for (let i = 0; i < 16; i++) { const a = -0.2 - i * 0.24; px(Math.round(hx - 0.6 + Math.cos(a) * 5.2) - 1, Math.round(ht + 3 + Math.sin(a) * 4.8) - 1, 2, 2, hair[3 + (i % 3)]); }
  }
  if (c.extra === 'guard') { const crown = shapePoly([hx - 6, ht - 1, hx - 4, ht - 3, hx + 3, ht - 3, hx + 5, ht - 1, hx + 5, ht + 1, hx - 5.5, ht + 1]); p.shape(crown, NAVY, 3, { z, form: formBevel(crown, { width: 1 }) }); px(hx - 5, ht + 1, 10, 1, BLACK[1]); px(hx + 4, ht + 2, 5, 1, BLACK[2]); px(hx + 4, ht + 1, 4, 1, BLACK[4]); px(hx + 3, ht - 2, 2, 2, YELLOW[6]); px(hx, ht + 3, 4, 1, skin[3]); } // 모자
};

/** 옆모습 한 장. pose: hip [x, v], lean 도, near/far 다리와 팔, head { x, v, down }, back/front 덧그리기 */
const side = (c, pose) => {
  const { who, p, px, X, Y, k, extra, wide } = c, [hx, hv] = pose.hip, th = rad(pose.lean ?? 0), T = (x, u) => [hx + x * Math.cos(th) + u * Math.sin(th), hv - x * Math.sin(th) + u * Math.cos(th)], lift = pose.breath ?? 0, tw = pose.twist ?? 0;
  const top = who.top, tb = who.topBody ?? 4, sN = T(-0.3 - tw, 15.6 + lift), sF = T(0.6 + tw, 15.4 + lift);
  pose.behind?.(c, T); arm(c, sF, pose.farArm, false, pose.farHold);
  leg(c, [hx + 0.5 + tw * 0.4, hv], pose.far, false); leg(c, [hx - 0.3 - tw * 0.4, hv], pose.near, true);
  if (extra === 'pack') { const b = [T(-4, 16), T(-8.5, 15), T(-9.5, 5), T(-4, 4)]; c.poly(b, WOOD, 3, 2); const q = T(-9, 9); px(X(q[0]), Y(q[1]), 4, 1, WOOD[1]); px(X(q[0]) + 1, Y(q[1]) - 5, 3, 1, WOOD[5]); }
  // 목, 몸통
  const n = T(0.6, 18.5 + lift), W = wide; c.limb([T(0, 15 + lift), n], [4.6, 4], c.skin, 3, 1);
  const shape = [T(-3.2, 18 + lift), T(1.8, 18 + lift), T(4.2 + W, 15 + lift), T(5 + W + lift * 0.3, 10.5 + lift * 0.5), T(4.4 + W, 4), T(4.6 + W, -2), T(-4.6 - W, -2), T(-4.4 - W, 4), T(-5.2 - W, 11), T(-4.8 - W, 15.5 + lift)], ramp = extra === 'granny' ? GREEN : top, body = extra === 'granny' ? 3 : tb; c.poly(shape, ramp, body, 2, extra === 'granny' ? formRidged(formFlat(), { along: 'v', period: 4 }) : null);
  const mark = (x, u, w, h, col) => { const q = T(x, u); px(X(q[0]), Y(q[1]), w, h, col); }; mark(-4, -1, 8, 1, ramp[Math.max(0, body - 2)]); mark(1.5, 7, 1, 4, ramp[Math.max(0, body - 1)]); mark(-2.5, 4, 3, 1, ramp[Math.max(0, body - 1)]);
  const row = (x, u0, u1, w, col) => { for (let u = u1; u >= u0; u -= 1 / k) { const q = T(x, u); px(X(q[0]), Y(q[1]), w, 1, col); } };
  if (extra === 'guard') { row(3.2, 8, 16.5, 1, NAVY[1]); mark(1, 13.5, 2, 2, YELLOW[6]); mark(-3.4, 17.6, 4, 1, NAVY[2]); for (let x = -5; x <= 4; x++) mark(x, 1.6, 1, 2, x === 4 ? YELLOW[5] : BLACK[3]); mark(-3.5, 1.2, 3, 6, BLACK[3]); mark(-3.5, 1.2, 1, 6, BLACK[5]); mark(-3, 4.5, 1, 4, BLACK[4]); }
  if (extra === 'cardigan') { row(3, 0, 16, 2, CLOTH[6]); row(2.4, 0, 14, 1, top[tb - 2]); }
  if (extra === 'hood') { c.poly([T(-5.6, 14), T(-2, 13.6), T(0, 18.6), T(-4.6, 19)], top, tb - 1, 1); mark(3.4, 15, 1, 5, WHITE[6]); mark(0, 3.5, 4, 1, top[tb - 2]); }
  if (extra === 'pack') { row(1.6, 7, 17, 1, WOOD[2]); mark(-3, 7, 5, 1, WOOD[2]); }
  if (extra === 'granny') row(4, 0, 15, 1, GREEN[5]);
  if (extra === 'kid') { row(-1, 11, 12, 5, WHITE[6]); row(-2, 8, 8.5, 6, RED[4]); }
  if (extra === 'tie') { row(3.6, 8, 15, 1, BLUE[3]); row(2.8, 14, 16, 2, WHITE[6]); }
  if (extra === 'apron') c.poly([T(1.4, 13), T(5.2, 12.5), T(5.4, -7), T(1, -7)], CLOTH, 4, 1);
  if (who.dead) for (let i = 0; i < 13; i++) { const q = T(-1 + p.rnd(i, 60) * 5, 4 + p.rnd(i, 61) * 11); px(X(q[0]), Y(q[1]), p.rnd(i, 62) > 0.5 ? 2 : 1, p.rnd(i, 63) > 0.6 ? 2 : 1, OOZE[1 + (i % 3)]); }
  // 머리: 도트가 흔들리지 않게 정수 자리에 세운 채로 옮긴다
  const h = pose.head ?? {}, hp = T(1 + (h.x ?? 0), 26.9 + lift + (h.v ?? 0)); headSide(c, X(hp[0]), Y(hp[1]), h);
  pose.mid?.(c, T); const hand = arm(c, sN, pose.nearArm, true, pose.nearHold); pose.over?.(c, hand, T);
};

// ---- 뒷모습(뒤적이기, 요리). 팔은 몸 너머에 있어 먼저 그린다
const back = (c, { arms, sway = 0, head = 0, dip = 0, lift = [0, 0], front }) => {
  const { who, p, px, X, Y, extra, wide, z, k } = c, top = who.top, tb = who.topBody ?? 4, L = who.legs, hv = 26 - dip, S = (v) => (sway * (v - 20)) / 24, sh = 43.5 - dip;
  front?.(c);
  for (const sgn of [-1, 1]) { const a = arms[sgn < 0 ? 0 : 1], s = [sgn * (5.2 + wide) + S(42), sh - 1.6], elbow = a.elbow ? [a.elbow[0] + S(36), a.elbow[1] - dip] : joint(s, a.hand, 8.8, 8.2, sgn); c.limb([elbow, a.hand], [4, 3.2], top, tb - 1, 1); c.limb([a.hand, [a.hand[0] + (a.out ?? 0), a.hand[1] + (a.hand[1] >= elbow[1] ? 2.4 : -2.4)]], [3.2, 3], c.skin, 5, 1); c.limb([s, elbow], [5 + wide * 0.6, 4.4], top, sgn < 0 ? tb : tb - 1, 1.5); }
  for (const sgn of [-1, 1]) { const f = sgn * 4, r = lift[sgn < 0 ? 0 : 1]; c.poly([[f - 2.8, r], [f + 2.8, r], [f + 2.4, r + 3.6], [f - 2.4, r + 3.6]], c.shoe, 3, 1); px(X(f - 2.6), c.H - 1 - Math.round(r * k), Math.round(5 * k), 1, c.shoe[1]); if (r > 1) px(X(f - 2.4), c.H - 2 - Math.round(r * k), Math.round(4 * k), 2, c.shoe[2]); // 뒤로 들린 발바닥
    c.limb([[sgn * 2.7 + S(26), hv], [sgn * 3.2 + S(13), 13.5 - dip * 0.5], [sgn * 3.6, 3 + r]], [6 + wide, 5.4, 4.8 + (extra === 'granny' ? 1 : 0)], L, sgn < 0 ? 4 : 3, 2); px(X(sgn * 3.2) - 1, Y(13.6 - dip * 0.5), 3, 1, L[2]); }
  c.limb([[S(44), sh - 1], [S(47), sh + 3]], [5, 4.6], c.skin, 3, 1);
  const w = wide, ramp = extra === 'granny' ? GREEN : top, body = extra === 'granny' ? 3 : tb; c.poly([[-3 + S(45), sh + 1.4], [3 + S(45), sh + 1.4], [6.4 + w + S(43), sh - 1], [6 + w + S(34), 33 - dip], [6 + w + S(25), 24.4 - dip], [-6 - w + S(25), 24.4 - dip], [-6 - w + S(34), 33 - dip], [-6.4 - w + S(43), sh - 1]], ramp, body, 2);
  const at = (x, v) => [X(x + S(v)), Y(v - dip)], m = (x, v, W, H, col) => { const [a, b] = at(x, v); px(a, b, W, H, col); }; m(0, 40, 1, Math.round(12 * k), ramp[body - 1]); m(-5.5, 25.4, Math.round(11 * k), 1, ramp[Math.max(0, body - 2)]); m(-4, 36, 3, 1, ramp[body - 1]); m(2, 34, 3, 1, ramp[body - 1]);
  if (extra === 'guard') { for (let x = -6; x < 6; x++) m(x, 27, 1, 2, BLACK[3]); m(3.6, 27, 3, 6, BLACK[4]); m(5, 31, 1, 4, BLACK[4]); m(-6, 44, 3, 1, NAVY[2]); m(4, 44, 3, 1, NAVY[2]); m(-3, 42, 6, 1, NAVY[3]); }
  if (extra === 'pack') { const b = [[-5, 43], [5, 43], [5.6, 29], [-5.6, 29]].map(([x, v]) => [x + S(v), v - dip]); c.poly(b, WOOD, 3, 2); m(-4, 36, 8, 1, WOOD[1]); m(-3, 34, 6, 4, WOOD[4]); m(-1, 45, 3, 2, WOOD[2]); }
  if (extra === 'hood') { c.poly([[-4.6, 45.4], [4.6, 45.4], [3.4, 38.6], [-3.4, 38.6]].map(([x, v]) => [x + S(v), v - dip]), top, tb - 1, 1.5); }
  if (extra === 'kid') { for (let x = -5; x < 5; x++) m(x, 38, 1, 2, WHITE[6]); }
  // 뒤통수
  const hx = X(S(50)) + head, ht = Y(54 - dip), hair = c.hair, style = who.style ?? 'short', hh = Math.round(10 * Math.max(k, 0.94)), s = shapePoly([hx - 3, ht, hx + 3, ht, hx + 4.4, ht + 3, hx + 4, ht + hh - 3, hx + 2, ht + hh, hx - 2, ht + hh, hx - 4, ht + hh - 3, hx - 4.4, ht + 3]); p.shape(s, c.skin, 4, { z, form: formBevel(s, { width: 1 }) }); px(hx - 5, ht + 5, 1, 2, c.skin[4]); px(hx + 5, ht + 5, 1, 2, c.skin[3]);
  if (style === 'bald') { px(hx - 4, ht + 4, 9, 4, hair[4]); px(hx - 3, ht + 8, 7, 1, hair[3]); px(hx - 2, ht + 1, 3, 1, c.skin[7]); }
  else { const drop = style === 'long' ? 16 : style === 'bob' ? 10 : style === 'perm' ? 5 : 7, u = shapePoly([hx - 3, ht - 2, hx + 3, ht - 2, hx + 5, ht + 1, hx + 5, ht + drop - 2, hx + 3, ht + drop, hx - 3, ht + drop, hx - 5, ht + drop - 2, hx - 5, ht + 1]); p.shape(u, hair, 3, { z, form: formBevel(u, { width: 2 }) }); px(hx - 2, ht - 1, 3, 1, hair[6]); for (const d of [-3, 0, 3]) px(hx + d, ht + 2, 1, drop - 4, hair[d ? 2 : 4]); if (style === 'perm') for (let i = 0; i < 34; i++) { const a = i * 2.4, q = Math.sqrt(i / 34); px(Math.round(hx + Math.cos(a) * q * 5.4) - 1, Math.round(ht + 2.6 + Math.sin(a) * q * 5) - 1, 2, 2, hair[3 + (i % 3)]); } }
  if (extra === 'guard') { const crown = shapePoly([hx - 4, ht - 4, hx + 4, ht - 4, hx + 6, ht - 1, hx + 5, ht + 2, hx - 5, ht + 2, hx - 6, ht - 1]); p.shape(crown, NAVY, 3, { z, form: formBevel(crown, { width: 1 }) }); px(hx - 5, ht + 1, 11, 1, BLACK[1]); }
};

// ---- 자세
/** 걷기에서 한쪽 발. q 0 뒤꿈치 딛기, 1~3 몸이 지나감, 4 앞꿈치 밀기, 5~7 앞으로 옮기기 */
const stride = (q, d) => [{ x: 2 * d, pitch: 20 }, { x: d }, { x: 0 }, { x: -d }, { x: -2 * d, pitch: -30 }, { x: -1.7 * d, v: 2.6, pitch: -48 }, { x: -0.1 * d, v: 2.4, pitch: -16 }, { x: 1.5 * d, v: 1.6, pitch: 12 }][q % 8];
const swing = (f, n = 8) => Math.cos((f / n) * Math.PI * 2);
const walkPose = (c, name, f) => { const d = PACE[name] / c.k, old = c.hair === GREY, a = (old ? 16 : 25) * swing(f), hang = 3; return { hip: [0, [25.6, 25.2, 26.4, 26.8][f % 4]], lean: old ? 9 : 3, twist: swing(f) * 0.9, near: stride(f, d), far: stride(f + 4, d), nearArm: { s: hang - a, e: 16 - a * 0.45 }, farArm: { s: hang + a, e: 16 + a * 0.45 }, head: { x: old ? 1 : 0, swing: [0, 1, 1, 0][f % 4] } }; };
const upFoot = (q) => [{ x: 3.1, v: 6 }, { x: 1.55, v: 4.5 }, { x: 0, v: 3 }, { x: -1.55, v: 1.5 }, { x: -3.1, v: 0, pitch: -24 }, { x: -3.6, v: 4, pitch: -34 }, { x: -0.8, v: 8.6, pitch: -10 }, { x: 2.6, v: 9, pitch: 6 }][q % 8];
const downFoot = (q) => [{ x: 3.1, v: 0, pitch: -14 }, { x: 1.55, v: 1.5 }, { x: 0, v: 3 }, { x: -1.55, v: 4.5 }, { x: -3.1, v: 6, pitch: -26 }, { x: -2.6, v: 8.6, pitch: -22 }, { x: 0.8, v: 7, pitch: -8 }, { x: 3.2, v: 2.8, pitch: -14 }][q % 8];
const scaled = (c, ft) => ({ ...ft, x: ft.x / c.k, v: (ft.v ?? 0) / c.k });
const standLegs = { near: { x: -2.2 }, far: { x: 1.8 } };
const relax = (d = 0) => ({ nearArm: { s: -3 + d, e: 12 }, farArm: { s: 5 + d, e: 12 } });

const box = (c, x, v, w, h) => { const X = c.X(x), Y = c.Y(v), W = Math.round(w * c.wk), H = Math.round(h * c.wk); c.p.box(X, Y - H, W, H, PINE, 4, { z: c.z }); c.px(X + (W >> 1) - 1, Y - H, 2, H, PINE[6]); c.px(X, Y - H, W, 1, PINE[7]); c.px(X + 2, Y - 4, 3, 2, BLUE[4]); c.px(X, Y - 1, W, 1, PINE[2]); };
const stick = (c, a, b, ramp, w = 2) => { const [x0, y0] = c.at(a), [x1, y1] = c.at(b), n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)); for (let i = 0; i <= n; i++) { const x = Math.round(x0 + ((x1 - x0) * i) / n), y = Math.round(y0 + ((y1 - y0) * i) / n); c.px(x, y, 1, 1, ramp[5]); if (w > 1) c.px(x + (Math.abs(y1 - y0) > Math.abs(x1 - x0) ? 1 : 0), y + (Math.abs(y1 - y0) > Math.abs(x1 - x0) ? 0 : 1), 1, 1, ramp[3]); } };

/** 비틀거리는 걸음(여섯 장): 네 장은 바닥에 붙어 있고 두 장에 끌어온다 */
const drag = (q, d, lame) => [{ x: 1.5 * d, pitch: lame ? 0 : 8 }, { x: 0.5 * d }, { x: -0.5 * d }, { x: -1.5 * d, pitch: -18 }, { x: -0.7 * d, v: lame ? 0.3 : 2, pitch: lame ? -30 : -24 }, { x: 0.8 * d, v: lame ? 0.3 : 1.6, pitch: lame ? -22 : 0 }][q % 6];
/** 누운 사람: 머리가 왼쪽, 얼굴은 위. 이불을 가슴까지 덮는다 */
const lying = (c, f) => {
  const { p, who, px, X, Y, k, z, skin, hair, extra } = c, tb = who.topBody ?? 4, style = who.style ?? 'short', hx = X(-21), hy = Y(7.4), up = f / k;
  if (style === 'long') p.poly([hx - 5, hy + 1, hx + 2, hy + 1, hx + 6, hy + 5, hx - 1, c.H, hx - 6, c.H - 1], hair, 3, { z });
  c.limb([[-17.5, 5], [-13, 5]], [4.4, 5], skin, 4, 1);
  const s = shapePoly([hx - 4, hy - 3, hx + 3, hy - 4, hx + 5, hy - 1, hx + 5, hy + 4, hx + 1, hy + 5, hx - 4, hy + 4]); p.shape(s, skin, 5, { z, form: formBevel(s, { width: 1 }) }); px(hx + 1, hy - 5, 2, 1, skin[6]); px(hx - 1, hy - 3, 1, 2, skin[2]); px(hx + 3, hy - 3, 1, 1, skin[2]); px(hx, hy + 1, 2, 2, skin[3]);
  if (style === 'bald') px(hx - 4, hy + 2, 5, 2, hair[4]); else { const u = shapePoly([hx - 3, hy - 5, hx - 1, hy - 4, hx - 1, hy, hx + 1, hy + 2, hx + 1, hy + 5, hx - 4, hy + 5, hx - 6, hy + 2, hx - 5.5, hy - 3]); p.shape(u, hair, 3, { z, form: formBevel(u, { width: 1 }) }); px(hx - 4, hy - 2, 1, 3, hair[5]); if (style === 'perm') for (let i = 0; i < 9; i++) px(hx - 6 + ((i * 3) % 6), hy - 4 + i, 2, 2, hair[3 + (i % 3)]); }
  c.poly([[-15.5, 1], [-15.5, 8.6], [-12, 10.6 + up], [-4, 11 + up], [3, 9.5], [3, 1]], extra === 'granny' ? GREEN : who.top, extra === 'granny' ? 3 : tb, 2);
  const cover = [[-5, 0], [-5.4, 9], [-4, 12 + up], [2, 12.2 + up * 0.5], [10, 9.8], [18, 9.2], [23, 8.6], [25.5, 11], [28, 10], [28.6, 0]]; c.poly(cover, BLUE, 3, 2);
  for (const [x, v, w] of [[2, 8, 6], [9, 5, 8], [16, 6.6, 5], [19, 3, 6], [0, 4, 5]]) px(X(x), Y(v), Math.round(w * k), 1, BLUE[1]); for (const [x, v, w] of [[4, 9.4, 5], [12, 7.4, 5], [20, 5, 4]]) px(X(x), Y(v), Math.round(w * k), 1, BLUE[4]);
  c.limb([[-4.6, 1], [-4.8, 9], [-3, 11.4 + up]], [2.6, 2.6, 2.4], CLOTH, 5, 1);
  c.limb([[-13, 7.6 + up], [-8, 7 + up], [-3, 10.8 + up]], [4.4, 4, 3.2], who.top, tb + 1, 1.5); c.limb([[-3, 10.8 + up], [0, 11.8 + up]], [3, 2.6], skin, 5, 1);
};
const bowl = (c, tip) => { const x = c.X(tip[0]), y = c.Y(tip[1]); c.px(x - 2, y - 3, 8, 1, WHITE[7]); c.px(x - 2, y - 2, 8, 1, WHITE[5]); c.px(x - 1, y - 1, 6, 1, WHITE[4]); c.px(x, y, 4, 1, WHITE[2]); c.px(x - 1, y - 4, 6, 1, YELLOW[4]); };
const puff = (c, list) => { for (const [x, v, w, t] of list) c.px(c.X(x), c.Y(v), w, 1, METAL[t]); };

/** @typedef {{ size: [number, number], frames: number, fps: number, draw: (c: any, f: number, name: string) => void }} Motion */
/** @type {Record<string, Motion>} */
export const MOTIONS = {
  walk: { size: [40, 58], frames: 8, fps: 10, draw: (c, f, name) => side(c, walkPose(c, name, f)) },
  stand: { size: [40, 58], frames: 4, fps: 3, draw: (c, f) => side(c, { hip: [0, 27], lean: c.hair === GREY ? 8 : 1, breath: [0, 0.5, 1, 0.5][f] / c.k, ...standLegs, ...relax([0, 0.5, 1.5, 0.5][f]), head: { blink: f === 3 && c.k !== 1 } }) },
  up: { size: [40, 64], frames: 8, fps: 8, draw: (c, f) => { const a = 17 * swing(f); side(c, { hip: [0.6, 26.9 + [0, 0.5, 1.1, 0.7][f % 4] + (1 - c.k) * 6], lean: 9, twist: swing(f) * 0.6, near: scaled(c, upFoot(f)), far: scaled(c, upFoot(f + 4)), nearArm: { s: 4 - a, e: 34 - a * 0.5 }, farArm: { s: 6 + a, e: 36 + a * 0.5 }, head: { x: 0.5 } }); } },
  down: { size: [40, 64], frames: 8, fps: 8, draw: (c, f) => { const a = 15 * swing(f); side(c, { hip: [-0.6, 26.4 + [-0.4, -0.5, 0.6, 0.9][f % 4] + (1 - c.k) * 6], lean: 1, twist: swing(f) * 0.6, near: scaled(c, downFoot(f)), far: scaled(c, downFoot(f + 4)), nearArm: { s: 2 - a, e: 24 - a * 0.4 }, farArm: { s: 4 + a, e: 26 + a * 0.4 }, head: { down: 1, x: 0.8 } }); } },
  // 뒷모습: 서랍이나 수납장을 뒤진다
  rummage: { size: [40, 58], frames: 6, fps: 6, draw: (c, f) => { const L = [[-10.4, 34, -5, 30], [-11, 35.4, -4, 33], [-11.4, 37.4, -12.6, 31], [-10.6, 36, -6, 33], [-10, 34.6, -5, 32], [-9.8, 34, -4, 31]], R = L.map((_, i) => L[(i + 3) % 6]); const h = L[f], g = R[f]; back(c, { dip: [3, 4, 5, 3, 4, 5][f], sway: [-0.6, -1.4, -2, 0.6, 1.4, 2][f], head: [0, -1, -1, 0, 1, 1][f], arms: [{ elbow: [h[0], h[1]], hand: [h[2], h[3]] }, { elbow: [-g[0], g[1]], hand: [-g[2], g[3]] }] }); } },
  // 엘리베이터 타기: 뒷모습으로 안쪽으로 걸어 들어간다
  board: { size: [40, 64], frames: 6, fps: 8, draw: (c, f) => { const s = [1, 0.5, -0.5, -1, -0.5, 0.5][f]; back(c, { dip: [0.8, 0, 0.3, 0.8, 0, 0.3][f], sway: s * 0.8, lift: [[0, 0, 0, 1.6, 4.2, 2][f], [1.6, 4.2, 2, 0, 0, 0][f]], arms: [{ elbow: [-9, 35 + s * 0.8], hand: [-8.4, 27.6 + s * 2] }, { elbow: [9, 35 - s * 0.8], hand: [8.4, 27.6 - s * 2] }] }); } },
  // 엘리베이터 내리기: 앞모습으로 걸어 나온다
  alight: { size: [40, 64], frames: 6, fps: 8, draw: (c, f, name) => person(c.p, name, 0, c.cx - PERSON_W / 2, { base: c.H, lift: [[0, 0, 0, 1, 3, 1][f], [1, 3, 1, 0, 0, 0][f]], swing: [1, 2, 1, -1, -2, -1][f], bob: [0, 1, 0, 0, 1, 0][f] }) },
  // 뒷모습: 왼손으로 냄비를 잡고 오른손으로 젓는다
  cook: { size: [40, 58], frames: 6, fps: 6, draw: (c, f) => { const a = (f / 6) * Math.PI * 2, sx = 9.6 + Math.cos(a) * 1.3, sv = 34.4 + Math.sin(a) * 0.8; back(c, { sway: Math.cos(a) * 0.7, head: f === 4 ? 0 : 1, arms: [{ elbow: [-10.4, 34.6], hand: [-6, 30.6] }, { elbow: [11.4 + Math.cos(a) * 0.8, 37 + Math.sin(a) * 0.5], hand: [sx, sv], out: 0.4 }], front: () => { const x = c.X(4.6), y = c.Y(31); puff(c, [[10 + (f % 3), 38 + f * 1.5, 2, 5], [13 - (f % 2), 41 + ((f * 1.5 + 4) % 9), 2, 4], [11, 37 + ((f * 1.5 + 6) % 9), 1, 6]]); stick(c, [sx + 1, sv + 1], [9 - Math.cos(a), 30], WOOD, 1); c.px(x, y, 10, 5, METAL[3]); c.px(x, y, 10, 1, METAL[6]); c.px(x + 1, y + 1, 1, 4, METAL[5]); c.px(x + 8, y + 1, 2, 4, METAL[2]); c.px(x + 10, y + 1, 2, 1, BLACK[4]); } }); } },
  // 못질: 들어 올리고, 내려치고, 튕긴다
  work: { size: [48, 62], frames: 6, fps: 8, draw: (c, f) => { const s = [84, 98, 102, 84, 62, 74][f], e = [56, 74, 80, 26, 8, 26][f]; side(c, { hip: [-3, 26.2 - (f === 4 ? 0.6 : 0)], lean: [3, 0, -1, 6, 9, 6][f], twist: [0, -0.6, -0.8, 0.4, 0.8, 0.3][f], near: { x: -7 }, far: { x: 3 }, nearArm: { s, e }, farArm: { hand: [9.5, 33.5] }, head: { x: 0.5 }, over: (_, h) => { const dx = h.tip[0] - h.elbow[0], dy = h.tip[1] - h.elbow[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, up = [-uy, ux], end = [h.tip[0] + up[0] * 6 + ux, h.tip[1] + up[1] * 6 + uy]; stick(c, [h.tip[0] - up[0] * 2, h.tip[1] - up[1] * 2], end, WOOD, 2); c.limb([[end[0] - ux * 2.4, end[1] - uy * 2.4], [end[0] + ux * 2.8, end[1] + uy * 2.8]], [3.4, 3.4], METAL, 5, 1); c.px(c.X(h.tip[0]) - 1, c.Y(h.tip[1]) - 1, 2, 3, c.skin[5]); } }); } },
  // 앉아서 먹기. 앉는 면은 바닥에서 12px 위
  sit: { size: [40, 48], frames: 4, fps: 4, draw: (c, f) => side(c, { hip: [-6, 15.4], lean: [7, 5, 4, 5][f], near: { x: 4.2 }, far: { x: 6.8 }, farArm: { hand: [5.4, 22.2] }, nearArm: { hand: [[6.6, 24.4], [6.4, 28], [3.6, 32.6], [5.8, 27]][f] }, head: { down: f === 0 ? 1 : 0, blink: f === 3 }, mid: () => bowl(c, [6.6, 22]), nearHold: (tip) => stick(c, tip, [tip[0] + (f === 2 ? 1.4 : 2), tip[1] + (f === 0 ? -1 : 2.4)], METAL, 1) }) },
  lie: { size: [64, 28], frames: 2, fps: 1, draw: lying },
  carry: { size: [44, 58], frames: 8, fps: 10, draw: (c, f, name) => { const w = walkPose(c, name, f), b = [0, -0.6, 0.4, 0.8][f % 4]; side(c, { ...w, lean: -3, twist: 0, hip: [-1.5, w.hip[1] - 0.4], near: { ...w.near }, nearArm: { hand: [8.6, 29.6 + b] }, farArm: { hand: [11.4, 29.6 + b] }, mid: () => box(c, 4.6, 28.4 + b, 13, 11) }); } },
  // 대걸레질: 밀었다 당긴다
  clean: { size: [48, 58], frames: 6, fps: 6, draw: (c, f) => { const t = -Math.cos((f / 6) * Math.PI * 2), end = [13.5 + t * 4.5, 1.6], topp = [1.6 + t * 1.8, 42]; const on = (u) => [topp[0] + (end[0] - topp[0]) * u, topp[1] + (end[1] - topp[1]) * u]; side(c, { hip: [-4.5 + t * 0.9, 25.6 - Math.abs(t) * 0.3], lean: 11 + t * 4, near: { x: -9, pitch: t > 0.4 ? -12 : 0 }, far: { x: 0.5 }, farArm: { hand: on(0.42) }, nearArm: { hand: on(0.14) }, head: { down: 1 }, mid: () => { stick(c, topp, end, WOOD, 2); const x = c.X(end[0]), y = c.H; c.px(x - 3, y - 3, 7, 1, METAL[3]); c.px(x - 4, y - 2, 9, 2, CLOTH[5]); for (let i = 0; i < 4; i++) c.px(x - 4 + i * 2 + (t > 0 ? 0 : 1), y - 2, 1, 2, CLOTH[3]); c.px(x + (t > 0 ? -6 : 5), y - 1, 2, 1, CLOTH[4]); } }); } },
  // 물뿌리개로 화분에 물 주기
  water: { size: [48, 58], frames: 6, fps: 6, draw: (c, f) => { const t = [0, 0.6, 1, 1, 1, 0.5][f], v = 30 + t * 2; side(c, { hip: [-4, 26.4], lean: 6 + t * 3, near: { x: -6.5 }, far: { x: 0 }, farArm: { s: 8, e: 14 }, nearArm: { hand: [7, v] }, head: { down: 1 }, mid: () => { const h = [8.2, v - 1], q = (x, y) => { const a = rad(-26 * t); return [h[0] + x * Math.cos(a) - y * Math.sin(a), h[1] + x * Math.sin(a) + y * Math.cos(a)]; }; stick(c, q(3, -5), q(10, 0.5), GREEN, 2); c.poly([q(-3.6, -1.6), q(3.6, -1.6), q(4, -8.4), q(-4, -8.4)], GREEN, 4, 1); stick(c, q(-3, -1), q(0, 0.6), GREEN, 1); stick(c, q(0, 0.6), q(3, -1), GREEN, 1); const n = q(11, 0.6); if (t === 1) for (let i = 0; i < 7; i++) { const u = ((i * 3 + (f - 2) * 5) % 21) + 1; if (n[1] - u > 14) c.px(c.X(n[0] + (i % 3) * 0.9), c.Y(n[1] - u), 1, 2, BLUE[6]); } } }); } },
};
/** @type {Record<string, Motion>} */
export const DEAD_MOTIONS = {
  walk: { size: [44, 58], frames: 6, fps: 6, draw: (c, f, name) => { const d = PACE[name] / c.k, t = f / 6, w = Math.sin(t * Math.PI * 2); side(c, { hip: [-1, [24.6, 24.2, 25, 24.4, 25.4, 25.4][f]], lean: 13 + w * 3, twist: Math.cos(t * Math.PI * 2) * 0.8, near: drag(f, d, false), far: drag(f + 3, d, true), nearArm: { s: 26 + w * 6, e: 18 }, farArm: { s: 52 - w * 7, e: 14 }, head: { x: 1.6 + (f > 2 ? 0.8 : 0), v: -1.4, down: 1, swing: f % 2 } }); } },
  stand: { size: [44, 58], frames: 4, fps: 2, draw: (c, f) => { const t = [0, 1, 0, -1][f]; side(c, { hip: [-1 + t * 0.4, 25.6], lean: 9 + t * 2.4, near: { x: -4 }, far: { x: 2.6 }, nearArm: { s: 14 + t * 3, e: 8 }, farArm: { s: 24 - t * 3, e: 14 }, head: { x: 1.8, v: -1.6 - (t < 0 ? 0 : t * 0.4), down: 1 } }); } },
};
export const motionOf = (/** @type {string} */ name, /** @type {string} */ kind) => (PEOPLE[name].dead ? DEAD_MOTIONS : MOTIONS)[kind];
/** 만들 [인물, 동작] 목록 */
export const MOTION_LIST = [...LIVING.flatMap((n) => Object.keys(MOTIONS).map((k) => [n, k])), ...DEAD_ONES.flatMap((n) => Object.keys(DEAD_MOTIONS).map((k) => [n, k]))];

/** 동작 한 벌을 가로로 늘어놓아 그린다 */
export const motion = (p, name, kind) => { const m = motionOf(name, kind); for (let f = 0; f < m.frames; f++) m.draw(stage(p, name, f * m.size[0], ...m.size), f, name); };
