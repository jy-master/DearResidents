// @ts-check
// DearResidents 메인 메뉴 배경: 한밤의 아파트 단지와 빌라 골목, 쇠창살을 두른 담장과 마른 핏자국, 안내 방송 스피커가 달린 전봇대.
// 픽셀코어 장면 소스. 빛은 그리지 않고 엔진이 계산한다. 재생성 방법은 같은 폴더의 README.md 참고.
import { createApp, setFrame, setStyle, withUrlEnv, mergeEnv, bakeScene, layerStack, registerPalette, hexToLinear, rampFrom,
  keyLight, skyGradient, starField, shapeRect, shapePoly, formFlat, formPlane, formRound, formBevel, formRidged, patternOf, paintSurface,
  makeStyle, hash2, Z, OCC_CAST } from './engine/pixelcore.js';
import { Plate } from './engine/pixelcore.js';
import { paintLobes } from './engine/lobes.js';
import { mottled } from './engine/lobes/mottled.js';
import { PALETTE } from './palette.js';

const T = 16; // 반복 길이(초)
const W = 480, H = 270, SEED = 1031;
setFrame(W, H); setStyle({ seed: SEED });

// ---- 재질 색 (빛을 받지 않은 중간 톤, 어두움 → 밝음)
const SKY = rampFrom([0x0a0c14, 0x0e121b, 0x141a24, 0x20262e, 0x463a3a, 0x6e4c42], 11);
const CONC = rampFrom([0x2a2e38, 0x5b606a, 0x8e9092, 0xc4c0b4], 8);
const PAINT = rampFrom([0x2c3a3c, 0x55706c, 0x8aa095, 0xc2cbb4], 8);
const BRICK = rampFrom([0x29202a, 0x583c40, 0x84594f, 0xb48c70], 8);
const ROAD = rampFrom([0x20232c, 0x3f434c, 0x676a6e, 0x94928c], 8);
const WOOD = rampFrom([0x2a1f1c, 0x65483a, 0x9a7450, 0xcaa878], 8);
const METAL = rampFrom([0x23282f, 0x5a6670, 0x98a2a4, 0xdcdccc], 8);
const LINE = rampFrom([0x46443c, 0x68604a, 0x8a7c5a], 6);
const RUBBER = rampFrom([0x14151b, 0x2b2d35, 0x4a4c54], 6);
const BLUE = rampFrom([0x16283a, 0x2c5570, 0x5a8c9c, 0xa8c4c0], 8);
const GREEN = rampFrom([0x16302a, 0x2e5c4a, 0x5c8c6c], 6);
const GLASS = rampFrom([0x0e121b, 0x1a212d, 0x2c3845, 0x4a5a64], 6);
const WARM = rampFrom([0x6a3c1c, 0xb8762c, 0xf2c14e, 0xffe6a0], 6);
const CLOTH = rampFrom([0x3c4450, 0x788088, 0xb0b2ac, 0xe0dccc], 7);
const RUST = rampFrom([0x18191e, 0x33343a, 0x57524f, 0x7e736a], 8);
const BLOOD = [0x170a0c, 0x270b0e, 0x391013, 0x4a1616]; // 마른 피
const FARB = 0x161b22, MIDB = 0x343d46;

const stack = layerStack({ planes: 2, near: 0, sky: true, haze: { color: 0x20272f, from: 0.38, to: 0.5 } });
const LAMP_COL = hexToLinear(0xffc684), ROOM = hexToLinear(0xffc060);
const ENV = withUrlEnv(stack.apply(mergeEnv({
  palette: PALETTE.length ? PALETTE : null,
  ambient: { near: [0.085, 0.105, 0.15], far: [0.15, 0.18, 0.235] },
  sun: { color: hexToLinear(0xb4cbe0), intensity: 0.33 },
  bloom: { halo: 0, radius: 6 }, lights: { dither: 0.02, breath: 0 }, litClamp: 0.72, loop: T,
  gi: { emissiveGain: 0 }, // 창과 표시등의 빛은 addLight 로만 준다: 그림자가 지나가도 화면 전체의 빛이 흔들리지 않는다
}, keyLight({ azimuth: 128, elevation: 38 }))));

// ---- 시간표(16초 반복). 모든 움직임은 0.1초 단위로 멈춰 선다
const HOLD = 0.1;
const held = (/** @type {number} */ t) => (Math.floor((((t % T) + T) % T) / HOLD + 1e-4) * HOLD);
const on = (/** @type {number} */ t, /** @type {number} */ a, /** @type {number} */ b) => t >= a - 1e-6 && t < b - 1e-6;
/** 방송 표시등: 두 번 깜박인 뒤 켜져 있다가 꺼진다 */
const ledOn = (/** @type {number} */ t) => on(t, 3, 3.2) || on(t, 3.5, 3.7) || on(t, 4, 8.6);
/** 불빛의 주춤 [시작, 끝, 밝기]. 간격은 일부러 고르지 않고, 1초에 두 번을 넘기지 않는다 */
const LAMP_DIPS = [[1.7, 1.8, 0.7], [2.2, 2.5, 0.3], [7.4, 7.5, 0.5], [11.1, 11.2, 0.5], [11.6, 12, 0.12], [12, 12.2, 0.7], [14.7, 14.8, 0.7]];
const ROOM_DIPS = [[5.3, 5.4, 0.5], [9.6, 9.9, 0.2], [10.4, 10.5, 0.5]];
const levelOf = (/** @type {number[][]} */ dips, /** @type {number} */ t) => dips.find(([a, z]) => on(t, a, z))?.[2] ?? 1;
/** 방송에 답하는 창: 중경 동(棟)의 창 [x, y, 켜짐, 꺼짐] */
const ANSWER = [[114, 173, 4.4, 12.8], [378, 185, 5, 9.2], [102, 145, 5.7, 14.2], [102, 187, 7, 11]];

/** 걷는 길 [시각, x]의 표에서 지금 자리(정수 px). 표 밖이면 null */
const walk = (/** @type {number[][]} */ keys, /** @type {number} */ t) => {
  for (let i = 1; i < keys.length; i++) { const [a, x] = keys[i - 1], [z, y] = keys[i]; if (on(t, a, z)) return Math.round(x + ((y - x) * (t - a)) / (z - a)); }
  return null;
};
/** 빌라 창 안: 왼쪽에서 비척비척 들어와 서 있다가 오른쪽으로 사라지고, 한참 뒤 빠르게 되돌아 지나간다 */
const VILLA_WALK = [[0.6, -9], [3.2, 3], [6.4, 3], [6.7, 5], [7.6, 5], [9.4, 24]];
const VILLA_BACK = [[13, 24], [14.3, -9]];
/** 먼 창을 가로지르는 그림자, 먼 지붕 위를 서성이는 그림자 */
const FAR_WALK = [[8, -5], [9.2, 2], [10.6, 2], [11.6, 10]];
const ROOF_WALK = [[2.6, 219], [5.2, 230], [9, 230], [10.2, 233], [13.4, 233], [15.6, 219]];
/** 바람: 0..1. 고르지 않은 돌풍 세 번이 겹친다 */
const GUSTS = [[2.4, 2.2, 0.75], [8.2, 3, 1], [13.2, 1.8, 0.6]];
const windAt = (/** @type {number} */ t) => 0.25 + GUSTS.reduce((sum, [at, half, k]) => { const d = Math.min(Math.abs(t - at), T - Math.abs(t - at)) / half; return sum + (d < 1 ? k * 0.75 * (1 + Math.cos(Math.PI * d)) / 2 : 0); }, 0);

// ---- 그리기 도우미
/** @param {any} L */
const slab = (L, x, y, w, h, ramp, body, o = {}) => {
  const s = shapeRect(x, y, w, h);
  paintSurface(L, s, o.form ?? formBevel(s, { width: o.bevel ?? 1 }), { ramp, body, pattern: o.pattern ?? null, wear: o.wear ?? 0, occ: o.occ ?? 0, seed: SEED + x, emis: o.emis ?? 0 }, { z: o.z ?? 0.5 });
};
/** @param {any} L */
const flat = (L, x, y, w, h, c, z, emis = 0) => { L.brush({ z, occ: 0, emis, nx: 0, ny: 0 }); L.rect(x, y, w, h, c); };

const DIGIT = { 1: ['.#.', '##.', '.#.', '.#.', '###'], 0: ['###', '#.#', '#.#', '#.#', '###'], 3: ['###', '..#', '.##', '..#', '###'] };
/** 건물 옆벽의 동 번호 */
const number = (/** @type {any} */ L, text, x, y, k, c, z) => [...text].forEach((d, i) => DIGIT[d].forEach((row, r) =>
  [...row].forEach((q, n) => { if (q === '#') flat(L, x + (i * 4 + n) * k, y + r * k, k, k, c, z); })));

/** 사람인지 아닌지 모를 그림자: 고개가 기울고 어깨가 굽었다. 두 걸음을 번갈아 쓴다 */
const WHO = [['...###..', '..#####.', '..#####.', '..#####.', '...###..', '..###...', '.######.', '########', '########', '########', '#######.', '#######.', '.######.', '.######.'],
  ['..###...', '.#####..', '.#####..', '.#####..', '..###...', '..###...', '.######.', '########', '########', '########', '########', '.######.', '.######.', '.######.']];
const TINY = [['.##.', '.##.', '###.', '####', '.##.', '.##.', '.##.', '#..#'], ['.##.', '.##.', '.###', '####', '.##.', '.##.', '.##.', '.##.']];
/** 창 하나. kind: dark | lit | tape(유리에 X 테이프) | board(널빤지로 막음) */
const windowAt = (/** @type {any} */ L, x, y, w, h, kind, z) => {
  const lit = kind.includes('lit');
  flat(L, x - 1, y - 1, w + 2, h + 2, METAL[1], z);
  for (let j = 0; j < h; j++) flat(L, x, y + j, w, 1, lit ? WARM[j < 3 ? 2 : 3] : GLASS[j < h * 0.35 ? 1 : 2], z, lit ? 84 : 0);
  if (!lit) for (let j = 1; j < h - 1; j++) flat(L, x + 2 + ((h - j) >> 1), y + j, 2, 1, GLASS[3], z);
  flat(L, x + (w >> 1) - 1, y, 2, h, METAL[2], z);
  if (kind.includes('tape')) for (let j = 0; j < h; j++) { const u = Math.round((j / (h - 1)) * (w - 2)), c = lit ? WOOD[4] : CLOTH[3]; flat(L, x + u, y + j, 2, 1, c, z); flat(L, x + w - 2 - u, y + j, 2, 1, c, z); }
  if (kind.includes('board')) [[1, 0], [6, 1], [11, -1]].forEach(([dy, d], i) => { if (y + dy + 4 <= y + h + 2) slab(L, x - 3 + i, y + dy, w + 6 - i + d, 4, WOOD, 3 + (i & 1), { z: z - 0.006 }); });
  slab(L, x - 2, y + h + 1, w + 4, 2, CONC, 5, { z: z - 0.004 });
};

const ROOF_SHADE = 0x0c1016;
const MIDR = [0x2a333d, 0x37424c, 0x46525c, 0x56636a, 0x68757a].map((c) => stack.tone('bg1', c));
/** 이미 칠한 면을 마른 피로 물들인다. 깊이와 질감(줄눈)은 남는다. @param {any} L */
const stain = (L, x, y, tone) => { if (L.has(x, y)) { const c = L.colorAt(x, y), dark = ((c >> 16) + ((c >> 8) & 255) + (c & 255)) / 3 < 72; L.tint(x, y, BLOOD[Math.max(0, tone - (dark ? 1 : 0))]); } };
/** 튄 자국: 가장자리가 울퉁불퉁한 얼룩과 큰 방울 몇 개. flat 은 바닥처럼 눌린 비율 */
const splat = (L, cx, cy, rad, seed, squash = 1) => {
  for (let j = -rad - 2; j <= rad + 2; j++) for (let i = -rad - 2; i <= rad + 2; i++) {
    const a = Math.floor((Math.atan2(j, i) / Math.PI + 1) * 6), d = Math.hypot(i, j / squash), edge = rad * (0.6 + 0.55 * hash2(a, seed, 3));
    if (d < edge) stain(L, cx + i, cy + j, d < edge * 0.55 ? 3 : 2);
  }
  for (let k = 0; k < 5; k++) { const a = hash2(k, seed, 5) * 6.28, d = rad * (1.4 + hash2(k, seed, 6)), x = Math.round(cx + Math.cos(a) * d), y = Math.round(cy + Math.sin(a) * d * squash); for (const [i, j] of [[0, 0], [1, 0], [0, 1]]) if (j === 0 || k % 2) stain(L, x + i, y + j, 2); }
};
/** 벽을 타고 흘러 마른 줄기 [x, 시작 y, 길이] */
const drips = (L, rows) => { for (const [x, y, n] of rows) for (let j = 0; j < n; j++) { stain(L, x, y + j, j > n - 3 ? 3 : 2); if (j < n * 0.5) stain(L, x + 1, y + j, 2); } };
/** 끌린 자국: 점들을 잇는 끊긴 줄 여러 가닥 */
const drag = (L, pts, strands, seed) => {
  for (let n = 1; n < pts.length; n++) { const [ax, ay] = pts[n - 1], [bx, by] = pts[n], len = Math.abs(bx - ax);
    for (let i = 0; i <= len; i++) { const u = i / len, x = Math.round(ax + (bx - ax) * u), y = Math.round(ay + (by - ay) * u);
      for (const o of strands) if (hash2(x >> 2, o + seed, 9) > 0.24) { stain(L, x, y + o, 2); if (hash2(x >> 3, o, seed) > 0.5) stain(L, x, y + o + 1, 1); } } }
};

/** 담장 위에 급히 세운 쇠창살: 길이와 기울기가 제각각이고, 가로대 두 줄과 덧댄 철판이 있다 @param {any} L */
const bars = (L, x0, x1, top, base, z, seed) => {
  for (let x = x0 + 2, n = 0; x < x1 - 2; x += 6, n++) {
    const h = hash2(n, seed, 1); if (h < 0.07) continue; // 빠진 창살
    const y0 = top + Math.round(hash2(n, seed, 2) * 6), lean = h > 0.82 ? 3 : h > 0.68 ? -2 : 0;
    for (let y = y0; y < base; y++) { const xx = x + Math.round((lean * (base - y)) / (base - y0));
      L.brush({ z, occ: 0, emis: 0, nx: -0.5, ny: 0 }); L.put(xx, y, RUST[5 + (hash2(xx, y >> 2, 5) > 0.7 ? 1 : 0)]);
      if (y > y0 + 2) { L.brush({ nx: 0.5 }); L.put(xx + 1, y, RUST[3]); } } // 끝은 뾰족하다
  }
  L.brush({ nx: 0, ny: 0 });
  for (const [dy, t] of [[9, 4], [20, 3]]) for (let x = x0; x < x1; x++) { const y = top + dy + Math.round((x - x0) / 46 + hash2(x >> 5, seed, dy)); flat(L, x, y, 1, 1, RUST[t + 2], z - 0.004); flat(L, x, y + 1, 1, 1, RUST[t - 2], z - 0.004); }
};

/** 먼 동: 창 격자가 있는 판상형 아파트 @param {any} L */
const block = (L, x, y, w, base, tone, gridTone, z, cell, seed) => {
  L.brush({ z, occ: 0, emis: 0, nx: 0, ny: 0 });
  L.rect(x, y, w, base - y, tone);
  L.rect(x + Math.round(w * 0.3), y - 5, 9, 5, tone); L.rect(x + Math.round(w * 0.3) + 2, y - 8, 1, 3, tone); // 옥탑
  for (let j = y + 5; j < base - 3; j += cell[1]) for (let i = x + 4; i + cell[0] - 3 < x + w - 2; i += cell[0])
    if (hash2(i, j, seed) > 0.12) L.rect(i, j, cell[0] - 3, cell[1] - 4, gridTone);
};

const STAGES = [
  { name: 'sky', paint({ layers: L }) {
    L.sky.brush({ mat: { unlit: true } });
    skyGradient(L.sky, 0, 0, W, 236, SKY, { seam: 4, warp: 6, curve: 1.5, seed: SEED, glow: { x: 250, y: 232, r: 200, ry: 80, steps: 2.5 } });
    skyGradient(L.sky, 0, 164, W, 72, [SKY[7], SKY[7]], { seed: SEED + 2 }); // 먼 지붕선 뒤의 밝은 띠
    const P = new Plate(W, H);
    paintLobes(P, { laid: mottled({ cover: 0.42, cell: [130, 15] }), box: [0, 92, W, 74], colors: [4, 3, 2, 1], sun: [1, 0.8], seed: SEED + 5 });
    P.flush(L.sky, [SKY[2], SKY[3], SKY[4], SKY[5]]);
    starField(L.sky, 0, 0, W, 110, [SKY[4], SKY[6], CLOTH[5]], { density: 5, seed: SEED, mask: (x, y) => !(x > 96 && x < 384 && y > 30 && y < 95) });
  } },
  { name: 'far', paint({ layers: L }) {
    const c = stack.tone('bg2', FARB), c2 = stack.tone('bg2', 0x2f3944), g = stack.tone('bg2', 0x10151d);
    // 틈 없이 붙은 동들: 지붕선은 계단처럼 한 번 올랐다 내려오고, 몸통은 담장 뒤까지 이어진다
    for (const [x, y, w, tone] of [[146, 189, 28, c2], [174, 182, 30, c], [204, 175, 34, c2], [238, 180, 24, c], [262, 187, 30, c2], [292, 179, 38, c]]) block(L.bg2, x, y, w, 240, tone, tone === c ? c2 : g, 0.9, [7, 8], x);
  } },
  { name: 'mid', paint({ layers: L }) {
    const c = stack.tone('bg1', MIDB), g = stack.tone('bg1', 0x1c2430), e = stack.tone('bg1', 0x525e66);
    block(L.bg1, 86, 126, 66, 240, c, g, 0.7, [12, 14], 5); block(L.bg1, 326, 138, 80, 240, c, g, 0.7, [12, 14], 6);
    // 옆면은 달 쪽(왼쪽)으로 꺾여 밝고, 앞면에는 층마다 난간 띠가 있다
    for (const [x, y, w, d] of [[86, 126, 66, 0], [326, 138, 80, 13]]) {
      for (let j = y + 14; j < 232; j += 14) flat(L.bg1, x + d, j, w - d, 1, e, 0.695);
      if (d) paintSurface(L.bg1, shapeRect(x, y, d, 100), formPlane({ yaw: 48 }), { ramp: MIDR, body: 3, occ: 0 }, { z: 0.69 });
      else paintSurface(L.bg1, shapeRect(x + w - 14, y, 14, 112), formPlane({ yaw: -55 }), { ramp: MIDR, body: 1, occ: 0 }, { z: 0.69 });
      paintSurface(L.bg1, shapeRect(x, y - 1, w, 2), formPlane({ pitch: 60 }), { ramp: MIDR, body: 3, occ: 0 }, { z: 0.688 });
    }
  } },
  { name: 'ground', paint({ layers: L }) {
    const S = L.surface, r = shapeRect(0, 230, W, 40);
    paintSurface(S, r, formPlane({ pitch: 50 }), { ramp: ROAD, body: 3, pattern: patternOf('marks', { amount: 0.12 }), wear: 0.2, occ: 0, seed: SEED }, { z: 0.56 });
    slab(S, 0, 233, W, 4, CONC, 4, { z: 0.55, pattern: patternOf('boards', { cell: [22, 4] }) }); flat(S, 0, 237, W, 1, ROAD[1], 0.549); // 경계석
    for (const [x, w] of [[0, 74], [82, 96], [190, 58], [256, 118], [380, 100]]) paintSurface(S, shapeRect(x, 246, w, 2), formPlane({ pitch: 50 }), { ramp: LINE, body: 3, wear: 0.7, occ: 0, seed: x + 1 }, { z: 0.55 }); // 낡은 노란 선
    for (const [x, y, w] of [[60, 257, 30], [150, 262, 44], [296, 254, 22], [404, 260, 36]]) { let v = y; for (let i = 0; i < w; i += 3) { v += hash2(i, y, 3) > 0.66 ? 1 : hash2(i, y, 4) > 0.75 ? -1 : 0; flat(S, x + i, v, 3, 1, ROAD[1], 0.55); } } // 갈라진 금
    paintSurface(S, shapeRect(224, 256, 24, 6), formPlane({ pitch: 50 }), { ramp: METAL, body: 2, pattern: patternOf('panels', { cell: [4, 3] }), occ: 0 }, { z: 0.55 }); // 배수구
  } },
  { name: 'wall', paint({ layers: L }) { // 단지 담장, 가운데 출입구는 막혀 있다
    const S = L.surface;
    for (const [x, w] of [[92, 104], [270, 130]]) {
      slab(S, x, 210, w, 23, CONC, 3, { z: 0.545, pattern: patternOf('courses', { cell: [14, 7] }), wear: 0.25 });
      slab(S, x - 1, 207, w + 2, 3, CONC, 5, { z: 0.54 });
    }
    bars(S, 92, 190, 180, 208, 0.538, 11); bars(S, 278, 401, 180, 208, 0.538, 12);
    // 덧댄 것들: 골함석, 널빤지, 철망 조각
    slab(S, 118, 189, 27, 17, METAL, 2, { z: 0.53, form: formRidged(formFlat(), { along: 'u', period: 4 }), wear: 0.5 });
    slab(S, 294, 193, 24, 13, RUST, 4, { z: 0.53, form: formRidged(formFlat(), { along: 'u', period: 4 }), wear: 0.4 });
    for (const [a, b, x, w] of [[196, 191, 156, 32], [190, 197, 368, 30]]) paintSurface(S, shapePoly([x, a, x + w, b, x + w, b + 4, x, a + 4]), formFlat(), { ramp: WOOD, body: 3, wear: 0.3, occ: 0 }, { z: 0.528 });
    for (const x of [190, 268]) { slab(S, x, 200, 9, 33, CONC, 4, { z: 0.53, occ: OCC_CAST, wear: 0.2 }); slab(S, x - 1, 197, 11, 3, CONC, 6, { z: 0.525 }); }
  } },
  { name: 'apartment', paint({ layers: L }) {
    const S = L.surface;
    slab(S, 0, 0, 48, 232, PAINT, 3, { z: 0.52, pattern: patternOf('streaks', { cell: [26, 3], along: 'v', amount: 0.25 }) });
    slab(S, 48, 0, 43, 232, PAINT, 4, { z: 0.52, form: formPlane({ yaw: -34 }), pattern: patternOf('streaks', { cell: [40, 4], along: 'v', amount: 0.2 }), wear: 0.15 });
    flat(S, 48, 0, 1, 232, PAINT[2], 0.515); flat(S, 90, 0, 1, 232, PAINT[2], 0.515);
    flat(S, 52, 0, 35, 3, GREEN[3], 0.515); flat(S, 49, 206, 42, 26, PAINT[2], 0.518);
    for (let y = 53; y < 206; y += 28) { flat(S, 49, y, 41, 1, PAINT[3], 0.516); flat(S, 49, y + 1, 41, 1, PAINT[5], 0.516); } // 층 이음매
    slab(S, 88, 0, 3, 230, METAL, 4, { z: 0.505, form: formRound({ of: "cylinder", box: [88, 0, 3, 230] }) }); for (let y = 40; y < 230; y += 38) flat(S, 87, y, 5, 2, METAL[2], 0.5); // 배관
    for (const [x0, y0, n] of [[58, 100, 26], [70, 158, 34]]) { let v = x0; for (let j = 0; j < n; j++) { v += hash2(j, x0, 7) > 0.7 ? 1 : hash2(j, x0, 8) > 0.72 ? -1 : 0; flat(S, v, y0 + j, 1, 1, PAINT[1], 0.514); if (j === 12) for (let i = 1; i < 7; i++) flat(S, v + i, y0 + j + (i >> 1), 1, 1, PAINT[1], 0.514); } } // 벽 금
    number(S, '103', 53, 16, 3, CLOTH[4], 0.512);
    const kinds = ['dark', 'dark', 'tape', 'dark', 'board', 'dark', 'dark', 'tape', 'lit', 'dark', 'dark', 'board', 'dark', 'dark', 'board', 'board', 'board', 'board'];
    for (let f = 0; f < 8; f++) {
      const y = 6 + f * 28;
      slab(S, 0, y + 19, 48, 3, CONC, 5, { z: 0.51 });
      for (let c = 0; c < 2; c++) windowAt(S, 3 + c * 23, y, 18, 14, kinds[f * 2 + c], 0.515);
    }
  } },
  { name: 'villa', paint({ layers: L }) {
    const S = L.surface, z = 0.52;
    slab(S, 402, 96, 78, 137, BRICK, 3, { z, pattern: patternOf('courses', { cell: [8, 4] }), wear: 0.2, occ: 0 });
    slab(S, 398, 90, 82, 6, CONC, 5, { z: 0.505, occ: OCC_CAST }); flat(S, 402, 89, 78, 1, GREEN[4], 0.504);
    for (const y of [128, 162, 196]) slab(S, 401, y, 79, 3, CONC, 4, { z: 0.512 });
    // 옥상: 물탱크, 빨래 기둥
    slab(S, 450, 62, 22, 25, BLUE, 4, { z: 0.5, form: formRound({ of: 'cylinder', box: [450, 62, 22, 25] }) }); slab(S, 448, 60, 26, 3, BLUE, 5, { z: 0.495 });
    for (const y of [70, 78]) flat(S, 450, y, 22, 1, BLUE[2], 0.494);
    for (const x of [452, 469]) slab(S, x, 86, 2, 4, METAL, 3, { z: 0.5 });
    for (const x of [402, 442]) slab(S, x, 58, 2, 32, METAL, 4, { z: 0.5 }); flat(S, 402, 59, 42, 1, METAL[5], 0.499);
    const k = [['dark', 'board'], ['lit', 'tape'], ['board', 'dark'], ['board', 'board']];
    k.forEach((row, f) => row.forEach((kind, c) => windowAt(S, 409 + c * 35, 103 + f * 34, 24, 17, kind, 0.514)));
    slab(S, 380, 217, 18, 14, METAL, 5, { z: 0.5, occ: OCC_CAST }); for (let j = -4; j <= 4; j++) { const k = Math.round(Math.sqrt(20 - j * j)); flat(S, 387 - k, 224 + j, 2 * k + 1, 1, j % 2 ? METAL[1] : METAL[3], 0.495); } // 실외기
    slab(S, 436, 98, 3, 134, METAL, 3, { z: 0.505, form: formRound({ of: 'cylinder', box: [436, 98, 3, 134] }) }); // 홈통
  } },
  { name: 'barricade', paint({ layers: L }) {
    const S = L.surface;
    bars(S, 199, 268, 186, 234, 0.5, 13);
    for (let i = 0; i < 7; i++) slab(S, 200 + i * 5, 208 + (i % 3), 4, 30 - (i % 3), WOOD, 3 + (i % 2), { z: 0.47, occ: OCC_CAST });
    slab(S, 198, 213, 37, 4, WOOD, 5, { z: 0.462 }); slab(S, 198, 227, 37, 4, WOOD, 4, { z: 0.462 });
    slab(S, 238, 211, 15, 28, BLUE, 3, { z: 0.46, occ: OCC_CAST, form: formRound({ of: 'cylinder', box: [238, 211, 15, 28] }), wear: 0.3 });
    for (const y of [211, 220, 229]) flat(S, 238, y, 15, 1, BLUE[5], 0.455);
    for (let i = 0; i < 4; i++) { const y = 219 + i * 5; slab(S, 255 + (i % 2), y, 17, 5, RUBBER, 3, { z: 0.45, occ: OCC_CAST, form: formRound({ of: 'cylinderX', box: [255, y, 17, 5] }) }); flat(S, 260 + (i % 2), y + 2, 7, 1, RUBBER[4], 0.445); }
    S.brush({ z: 0.44, occ: 0, emis: 0 }); // 가로지른 각목
    paintSurface(S, shapePoly([194, 222, 276, 207, 277, 211, 195, 226]), formFlat(), { ramp: WOOD, body: 3, pattern: patternOf('streaks', { cell: [12, 2] }), occ: 0 }, { z: 0.44 });
  } },
  { name: 'blood', paint({ layers: L }) {
    const S = L.surface;
    splat(S, 176, 216, 5, 21); drips(S, [[173, 218, 9], [177, 219, 12], [180, 217, 6]]); // 출입구 왼쪽 담장
    splat(S, 306, 217, 5, 24); drips(S, [[303, 219, 7], [307, 220, 11]]); for (let i = 0; i < 4; i++) drag(S, [[311, 213 + i * 2], [326 - i * 2, 216 + i * 2]], [0], 30 + i); // 손으로 쓸고 간 자국
    drag(S, [[250, 241], [276, 246], [306, 254], [352, 260]], [-2, 0, 3, 5], 7); splat(S, 354, 261, 9, 33, 0.4); // 출입구로 끌린 자국
    splat(S, 212, 221, 4, 41); // 널빤지
    drips(S, [[31, 162, 14], [35, 162, 8], [38, 162, 19]]); // 막힌 창 아래
    splat(S, 440, 214, 4, 52); drips(S, [[441, 216, 11], [444, 215, 6]]); // 빌라 벽
  } },
  { name: 'pole', paint({ layers: L }) {
    const S = L.surface, z = 0.42;
    slab(S, 358, 92, 6, 146, CONC, 4, { z, form: formRound({ of: 'cylinder', box: [358, 92, 6, 146] }), occ: 0 });
    slab(S, 346, 98, 30, 3, METAL, 3, { z: 0.415 });
    horn(S, 356, 114, -1, 26, 13); horn(S, 367, 111, 1, 19, 9);
    slab(S, 354, 150, 14, 17, METAL, 4, { z: 0.41 }); flat(S, 356, 158, 10, 1, METAL[2], 0.405); flat(S, 356, 161, 10, 1, METAL[2], 0.405); // 방송 장치함
    slab(S, 334, 176, 25, 2, METAL, 4, { z: 0.415 }); slab(S, 326, 175, 14, 4, METAL, 5, { z: 0.41 }); // 가로등 팔
    for (const [y0, y1, sag] of [[103, 104, 12]]) for (let x = 366; x < 402; x++) { const u = (x - 366) / 36; flat(S, x, Math.round(y0 + (y1 - y0) * u + sag * 4 * u * (1 - u)), 1, 1, RUBBER[2], 0.43); }
    for (const [y0, y1, sag] of [[168, 178, 11], [172, 186, 9]]) for (let x = 91; x < 358; x++) { const u = (358 - x) / 267; flat(S, x, Math.round(y0 + (y1 - y0) * u + sag * 4 * u * (1 - u) * 0.6), 1, 1, RUBBER[2], 0.43); }
  } },
];


/** 확성기: 목(드라이버) → 나팔 → 입구 @param {any} S */
function horn(S, x, y, dir, len, r) {
  const X = (/** @type {number} */ d) => x + dir * d;
  slab(S, dir > 0 ? x - 1 : x - 6, y - 3, 7, 7, METAL, 3, { z: 0.405 });
  for (let d = 5; d <= len; d++) { // 벌어지는 나팔: 세로 줄마다 위는 하늘을, 아래는 땅을 본다
    const u = (d - 5) / (len - 5), k = Math.round(2 + (r - 2) * u ** 1.7);
    for (let j = -k; j <= k; j++) { const n = j / (k + 0.5); S.brush({ z: 0.4, occ: 0, emis: 0, nx: dir * -0.35, ny: n * 0.85 }); S.put(X(d), y + j, METAL[n < -0.5 ? 5 : 4]); }
  }
  for (let j = -r; j <= r; j++) { const k = Math.round(3.5 * Math.sqrt(1 - (j / (r + 0.5)) ** 2)); // 입구
    S.brush({ z: 0.395, occ: 0, emis: 0, nx: 0, ny: 0 });
    for (let i = -k; i <= k; i++) S.put(X(len) + i, y + j, Math.abs(j) >= r - 1 || Math.abs(i) === k ? METAL[6] : RUBBER[1]); }
  S.brush({ nx: 0, ny: 0 });
}

const S_LAUNDRY = makeStyle({ z: 0.49, occ: 0, emis: 0, emisGI: 0, outline: null, shade: 'flat' });
/** 빨래 [줄에 걸린 x, 너비, 길이, 색, 위상] */
const LAUNDRY = [[404, 13, 23, CLOTH, 0], [419, 10, 17, rampFrom([0x4a2c34, 0x8c5450, 0xb88470], 7), 0.35], [431, 9, 21, rampFrom([0x2c3440, 0x4c5c6c, 0x8494a0], 7), 0.7]];
/** 바람에 날리는 천: 아래로 갈수록 크게 밀리고, 물결이 위에서 아래로 내려간다. 바람이 세면 자락이 들린다 */
const drawCloth = (/** @type {any} */ b, [x, w, h, ramp, phase], /** @type {number} */ t) => {
  const g = windAt(t), turn = (t / T) * 14 + phase; // 한 반복에 14번 물결친다
  const hem = Array.from({ length: w }, (_, i) => h - Math.round(g * 5 * (i / w)) + Math.round(Math.sin((turn - i / 9) * Math.PI * 2) * (0.4 + g)));
  for (let j = 0; j < h + 2; j++) { // 한 줄은 통째로 밀리므로 천에 구멍이 나지 않는다
    const v = j / h, wave = (turn - v * 0.9) * Math.PI * 2, dx = Math.round(g * 12 * v ** 1.4 + Math.sin(wave) * v * (0.8 + 1.8 * g));
    for (let i = 0; i < w; i++) {
      const fold = Math.cos(wave + i * 0.45) * (0.5 + g);
      if (j < hem[i]) b.rect(x + i + dx, 60 + j, 1, 1, ramp[j < 1 ? 5 : fold > 0.55 ? 5 : fold < -0.55 ? 3 : 4]);
    }
  }
};
/** 그림자를 창(또는 지붕) 상자 안에만 그린다. skip: 창살이 가리는 열 */
const shadow = (/** @type {any} */ b, /** @type {string[]} */ rows, x, y, [x0, y0, x1, y1], color, skip = [-1, -1]) => rows.forEach((row, j) => [...row].forEach((q, i) => {
  const X = x + i, Y = y + j; if (q === '#' && X >= x0 && X < x1 && Y >= y0 && Y < y1 && (X < skip[0] || X > skip[1])) b.rect(X, Y, 1, 1, color); }));

/** @param {any} app */
const scene = (app) => {
  const lamp = { x: 333, y: 183, color: LAMP_COL, intensity: 0.7, radius: 116, kind: 'point' };
  const room = { x: 421, y: 146, color: ROOM, intensity: 0.4, radius: 42, kind: 'point', soft: true };
  const room2 = { x: 12, y: 125, color: ROOM, intensity: 0.3, radius: 34, kind: 'point', soft: true };
  const led = { x: 361, y: 154, color: hexToLinear(0xff5040), intensity: 0.4, radius: 20, kind: 'point', soft: true, gi: 0 };
  return {
    camera: { x: 0, y: 0 },
    enter() {
      const baked = bakeScene({ seed: SEED, view: [W, H], size: [W, H], layers: stack.layers, stages: STAGES });
      app.renderer.setEnvironment(ENV);
      app.setLayers(baked);
    },
    time() {},
    /** @param {any} r */
    render(r) {
      const t = held(r.time), b = r.batch, lv = levelOf(LAMP_DIPS, t), rl = levelOf(ROOM_DIPS, t), stepAt = Math.floor(t / 0.4 + 1e-4) % 2;
      r.addLight({ ...lamp, intensity: lamp.intensity * lv }); r.addLight(room); r.addLight({ ...room2, intensity: room2.intensity * rl });
      b.style({ z: 0.4, occ: 0, emis: Math.round(125 * lv), emisGI: 120 }).rect(328, 179, 10, 2, lv < 0.4 ? WARM[2] : WARM[5]);
      b.style({ z: 0.4, occ: 0, emis: ledOn(t) ? 120 : 0, emisGI: 0 }).rect(360, 153, 2, 2, ledOn(t) ? 0xff5a48 : BRICK[1]);
      if (ledOn(t)) r.addLight(led);
      if (rl < 1) { b.style({ z: 0.51, occ: 0, emis: Math.round(84 * rl), emisGI: 84 }); for (const [x, w] of [[3, 8], [13, 8]]) b.rect(x, 118, w, 14, rl < 0.4 ? WARM[1] : WARM[2]); }
      for (const [x, y, a, z] of ANSWER) if (on(t, a, z)) b.style({ z: 0.68, occ: 0, emis: 60, emisGI: 0 }).rect(x, y, 9, 10, WARM[2]);
      const vx = walk(VILLA_WALK, t) ?? walk(VILLA_BACK, t);
      if (vx !== null) { b.style({ z: 0.51, occ: 0, emis: 0, emisGI: 84 }); shadow(b, WHO[stepAt], 409 + vx, 140 + stepAt, [409, 137, 433, 154], WOOD[0], [420, 421]); }
      const fx = walk(FAR_WALK, t);
      if (fx !== null) { b.style({ z: 0.67, occ: 0, emis: 0, emisGI: 0 }); shadow(b, TINY[stepAt], 102 + fx, 147, [102, 145, 111, 155], GLASS[0]); }
      const rx = walk(ROOF_WALK, t); // 옥탑(x 214~222) 뒤에서 나왔다가 되돌아간다
      if (rx !== null) { b.style({ z: 0.89, occ: 0, emis: 0, emisGI: 0 }); shadow(b, TINY[stepAt], rx, 167, [223, 160, 240, 175], ROOF_SHADE); }
      b.style(S_LAUNDRY); for (const row of LAUNDRY) drawCloth(b, row, t);
    },
    inspect: () => ({ loop: T }),
    boxes: () => [{ name: 'speaker', x: 328, y: 92, w: 62, h: 76, hero: true }],
  };
};
const app = await createApp({ canvas: /** @type {HTMLCanvasElement} */ (document.getElementById('view')), width: W, height: H, seed: SEED,
  rendererOptions: { depth: stack.depth }, scenes: { main: scene }, initial: 'main' });
app.start();
