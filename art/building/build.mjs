// 건물 화면의 모든 조각을 그리고, 층을 나누고, 색 수를 줄여 게임용 시트로 묶는다.
//   node build.mjs <작업 폴더> <중간 그림 폴더> [--reuse | --missing]     (자세한 순서는 README.md)
// --reuse 는 이미 그린 중간 그림을 다시 쓴다. 시트만 다시 묶을 때 쓴다. --missing 은 없는 것만 그린다.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { LIN, enc, recolor, encodeIndexed } from './indexed.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), repo = path.join(here, '../..');
const skill = path.resolve(process.env.DR_SKILL ?? path.join(repo, '.claude/skills/pixelcore'));
const [work, cache] = process.argv.slice(2).map((p) => path.resolve(p));
const { decodePNG, encodePNG } = await import(pathToFileURL(path.join(skill, 'scripts/lib/png.mjs')).href);
const load = (/** @type {string} */ f) => import(pathToFileURL(path.join(work, f)).href);
for (const f of fs.readdirSync(here)) if (f.endsWith('.js')) fs.copyFileSync(path.join(here, f), path.join(work, f));
const { OUTSIDE_W, EDGE, SCENE_W, WORLD_H, GROUND_H, BUILDING_W, AIR } = await load('building.js');
const { PEOPLE, FRAMES, PERSON_W, PERSON_H } = await load('people.js'), { MOTION_LIST, motionOf, MOTIONS, DEAD_MOTIONS, PACE } = await load('motion.js'), { STYLE_IDS, PLANS } = await load('rooms.js');

const UNITS = Object.keys(PLANS).flatMap((plan) => STYLE_IDS.map((id) => `unit-${plan}-${id}`));
const PUBLIC = ['office', 'entrance'], CORE = ['stairs', 'stairs-ground', 'elevator'];
const LIGHTS = ['lit', 'unlit', 'dark'], PHASES = ['morning', 'night', 'blackout'], WALLS = [0, 1, 2, 3].map((n) => `wall-${n}`), FIGURES = [...Object.keys(PEOPLE).map((n) => `people-${n}`), 'trace-1', 'trace-2'];
const layered = (/** @type {string} */ light) => (light === 'dark' ? UNITS : [...UNITS, ...PUBLIC]);
/** 창이 있어 창밖이 시간대에 따라 달라지는 조각과 빛 상태. 호실의 unlit 은 아침에만 쓴다(밤에는 dark) */
const WINDOWED = [...['lit', 'dark'].flatMap((l) => UNITS.map((n) => [n, l])), ...['lit', 'unlit'].flatMap((l) => [...PUBLIC, 'stairs', 'stairs-ground'].map((n) => [n, l]))];
/** 정전된 밤에 쓰는 창: 호실은 dark, 공용부는 unlit */
const DIMMED = WINDOWED.filter(([n, l]) => l === (UNITS.includes(n) ? 'dark' : 'unlit'));
/** 엘리베이터 문 열림 네 장과, 현관문이 반쯤·활짝 열린 호실 */
const LIFTS = [0, 1, 2, 3].map((n) => `elevator-open-${n}`), INKS = ['trace-black-1', 'trace-black-2'], DOORS = LIGHTS.flatMap((l) => UNITS.flatMap((n) => [1, 2].map((d) => [n, l, d])));
const jobs = [
  ...PHASES.flatMap((p) => [`backdrop:${p}`, `ground:${p}`, `roof:${p}`, ...WALLS.map((w) => `${w}:${p}`)]),
  ...LIGHTS.flatMap((l) => layered(l).flatMap((n) => [`${n}:${l}`, `${n}:${l}:back`])), ...['lit', 'unlit'].flatMap((l) => CORE.map((n) => `${n}:${l}`)), ...FIGURES.map((n) => `${n}:lit`),
  ...MOTION_LIST.map(([n, k]) => `motion-${n}-${k}:lit`), ...WINDOWED.map(([n, l]) => `${n}:${l}${CORE.includes(n) ? '' : ':back'}:night`), ...DIMMED.map(([n, l]) => `${n}:${l}${CORE.includes(n) ? '' : ':back'}:blackout`),
  ...LIFTS.flatMap((n) => [`${n}:lit`, `${n}:lit:back`]), ...INKS.map((n) => `${n}:lit`), ...DOORS.map(([n, l, d]) => `${n}:${l}:back:door${d}`),
];
if (!process.argv.includes('--reuse')) { const r = spawnSync(process.execPath, [path.join(here, 'render.mjs'), work, cache, ...jobs.filter((j) => !process.argv.includes('--missing') || !fs.existsSync(path.join(cache, `${j.replaceAll(':', '--')}.albedo.png`)))], { stdio: 'inherit' }); if (r.status) process.exit(1); }

/** @typedef {{ w: number, h: number, d: Uint8Array }} Img RGBA */
/** @returns {Img} */
const read = (/** @type {string} */ name) => { const i = decodePNG(fs.readFileSync(path.join(cache, `${name}.png`))); return { w: i.width, h: i.height, d: Uint8Array.from(i.data) }; };
/** 재질 그림에서 바탕(보라)인 자리를 투명하게 */
const keyed = (name) => { const a = read(name), k = read(`${name}.albedo`); for (let i = 0; i < a.d.length; i += 4) if (k.d[i] === 255 && k.d[i + 1] === 0 && k.d[i + 2] === 255) a.d.fill(0, i, i + 4); return a; };
/** 앞줄 가구만: 재질이 달라진 자리 */
const front = (name) => { const a = read(name), k = read(`${name}.albedo`), b = read(`${name}--back.albedo`); for (let i = 0; i < a.d.length; i += 4) if (k.d[i] === b.d[i] && k.d[i + 1] === b.d[i + 1] && k.d[i + 2] === b.d[i + 2]) a.d.fill(0, i, i + 4); return a; };
const crop = (a, x, y, w, h) => { const d = new Uint8Array(w * h * 4); for (let j = 0; j < h; j++) d.set(a.d.subarray(((y + j) * a.w + x) * 4, ((y + j) * a.w + x + w) * 4), j * w * 4); return { w, h, d }; };
const over = (a, b, x, y) => { for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { const s = (j * b.w + i) * 4; if (b.d[s + 3]) a.d.set(b.d.subarray(s, s + 4), ((y + j) * a.w + x + i) * 4); } return a; };

// ---- 시트마다 들어가는 그림
/** @type {Record<string, Record<string, Img>>} */ const sheets = {};
for (const l of LIGHTS) {
  sheets[l] = {};
  for (const n of layered(l)) { sheets[l][`${n}-${l}`] = read(`${n}--${l}--back`); sheets[l][`${n}-front-${l}`] = front(`${n}--${l}`); }
  if (l !== 'dark') for (const n of CORE) sheets[l][`${n}-${l}`] = read(`${n}--${l}`);
}
for (const p of PHASES) {
  sheets[p] = Object.fromEntries(WALLS.map((w) => [`${w}-${p}`, keyed(`${w}--${p}`)]));
  const roof = keyed(`roof--${p}`); sheets[p][`roof-${p}`] = crop(roof, EDGE - OUTSIDE_W, 0, BUILDING_W + OUTSIDE_W * 2, roof.h);
  const sky = { w: SCENE_W, h: WORLD_H, d: new Uint8Array(SCENE_W * WORLD_H * 4) }; over(sky, read(`backdrop--${p}`), 0, 0); over(sky, keyed(`ground--${p}`), 0, WORLD_H - GROUND_H - AIR);
  for (const s of [0, 1]) sheets[`backdrop-${p}-${s}`] = { [`backdrop-${p}-${s}`]: crop(sky, (s * SCENE_W) / 2, 0, SCENE_W / 2, WORLD_H) };
}
/** 밤 창(과 아래의 열린 문): 아침의 닫힌 칸 그림과 달라지는 자리만. 축소한 뒤에 비교해야 창틀 언저리까지 맞는다 @type {Map<Img, Img>} */
const morningOf = new Map(); sheets.windows = {};
for (const [phase, list] of [['night', WINDOWED], ['blackout', DIMMED]]) for (const [n, l] of list) { const back = CORE.includes(n) ? '' : '--back', a = read(`${n}--${l}${back}--${phase}`); sheets.windows[`${n}-${phase}-${l}`] = a; morningOf.set(a, read(`${n}--${l}${back}`)); }
sheets.people = {};
for (const n of FIGURES) { const a = keyed(`${n}--lit`); if (n.startsWith('trace')) sheets.people[n] = a; else for (let f = 0; f < FRAMES; f++) sheets.people[`${n.replace('people-', '')}-${f}`] = crop(a, f * PERSON_W, 0, PERSON_W, PERSON_H); }

/** 동작: 인물-동작-번호. 발(또는 몸)의 기준점은 언제나 칸 맨 아래 가운데. 옷 색이 255색 안에서 뭉개지지 않게 몇 사람씩 나눈다 */
const crowd = (/** @type {string} */ n, /** @type {string} */ k) => (['board', 'alight'].includes(k) ? `motion-lift-${/^(guard|resident-[1-3])/.test(n) ? 1 : 2}` : /^zombie/.test(n) ? 'motion-zombies' : /^resident-[1-3]/.test(n) ? 'motion-residents-1' : /^resident/.test(n) ? 'motion-residents-2' : 'motion-guard');
for (const [n, k] of MOTION_LIST) { const sheet = (sheets[crowd(n, k)] ??= {}); const a = keyed(`motion-${n}-${k}--lit`), { size: [w, h], frames } = motionOf(n, k); for (let f = 0; f < frames; f++) sheet[`${n}-${k}-${f}`] = crop(a, f * w, 0, w, h); }

/** 엘리베이터: open 은 문짝까지 든 칸 전체, door 는 안에 선 사람을 가리는 문짝만. 검은 액체 자국은 trace 와 크기와 기준점이 같다 */
sheets.lifts = Object.fromEntries([...LIFTS.map((n) => [n, read(`${n}--lit`)]), ...LIFTS.map((n) => [n.replace('open', 'door'), front(`${n}--lit`)])]);
sheets.traces = Object.fromEntries(INKS.map((n) => [n, keyed(`${n}--lit`)]));
/** 현관문 열림: 닫힌 칸 그림과 달라지는 자리만. 칸과 같은 자리에 얹는다 */
sheets.doors = {};
for (const [n, l, d] of DOORS) { const a = read(`${n}--${l}--back--door${d}`); sheets.doors[`${n}-door-${d - 1}-${l}`] = a; morningOf.set(a, read(`${n}--${l}--back`)); }

// ---- 축소: 빛의 양으로 평균 내고, 작은 그림은 윤곽을 조금 되살린다
const shrink = (a, k, sharp, centered = false) => {
  if (k === 1) return { ...a, d: a.d.slice() };
  if (a.w % k || a.h % k) { // 발끝(아래)을 맞춘다. 사람은 가운데도 맞추고, 가운데가 도트 사이에 오도록 너비를 짝수로 한다
    const unit = centered && a.w % k ? k * 2 : k, W = Math.ceil(a.w / unit) * unit, H = Math.ceil(a.h / k) * k; a = over({ w: W, h: H, d: new Uint8Array(W * H * 4) }, a, centered ? (W - a.w) >> 1 : 0, H - a.h);
  }
  const w = a.w / k, h = a.h / k, f = new Float64Array(w * h * 3), on = new Uint8Array(w * h), d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let n = 0; const s = [0, 0, 0]; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { const at = ((y * k + j) * a.w + x * k + i) * 4; if (a.d[at + 3]) { n++; for (let c = 0; c < 3; c++) s[c] += LIN[a.d[at + c]]; } } if (n >= (k * k) / 2) { on[y * w + x] = 1; for (let c = 0; c < 3; c++) f[(y * w + x) * 3 + c] = s[c] / n; } }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * w + x; if (!on[o]) continue; for (let c = 0; c < 3; c++) { let m = 0, n = 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + i, Y = y + j, q = Y * w + X; if (X >= 0 && Y >= 0 && X < w && Y < h && on[q]) { m += f[q * 3 + c]; n++; } } d[o * 4 + c] = enc(f[o * 3 + c] + (n ? (f[o * 3 + c] - m / n) * sharp : 0)); } d[o * 4 + 3] = 255; }
  return { w, h, d };
};
const changed = (a, b) => { for (let i = 0; i < a.d.length; i += 4) if (a.d[i] === b.d[i] && a.d[i + 1] === b.d[i + 1] && a.d[i + 2] === b.d[i + 2]) a.d.fill(0, i, i + 4); };
const trim = (a) => { let [x0, y0, x1, y1] = [a.w, a.h, -1, -1]; for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) if (a.d[(y * a.w + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return x1 < 0 ? { ...crop(a, 0, 0, 1, 1), x: 0, y: 0 } : { ...crop(a, x0, y0, x1 - x0 + 1, y1 - y0 + 1), x: x0, y: y0 }; };

// ---- 배율마다 시트를 묶는다
const MAX = 2048, out = path.join(repo, 'public/assets/images/building'); fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(out)) if (/-x\d\.png$/.test(f)) fs.rmSync(path.join(out, f)); // 이 스크립트가 만든 파일만 지운다
const manifest = []; let total = 0;
for (const [k, sharp] of [[1, 0], [2, 0.25], [3, 0.35]]) for (const [name, images] of Object.entries(sheets)) {
  const items = Object.entries(images).map(([key, a]) => { const s = shrink(a, k, sharp, name.startsWith('motion') || (name === 'people' && !key.startsWith('trace'))), m = morningOf.get(a); if (m) changed(s, shrink(m, k, sharp)); return { key, full: [s.w, s.h], ...trim(s) }; }).sort((a, b) => b.h - a.h || b.w - a.w || (a.key < b.key ? -1 : 1));
  /** @type {{ y: number, h: number, x: number }[]} */ const rows = []; let H = 0; const width = Math.min(MAX, Math.max(...items.map((i) => i.w), Math.ceil(Math.sqrt(items.reduce((s, i) => s + i.w * i.h, 0)) * 1.25)));
  const at = items.map((i) => { let r = rows.find((q) => q.h >= i.h && q.x + i.w <= width); if (!r) { r = { y: H, h: i.h, x: 0 }; rows.push(r); H += i.h; } const p = [r.x, r.y]; r.x += i.w; return p; });
  if (H > MAX) throw new Error(`${name}: 시트가 너무 높다 (${H})`);
  const sheet = { w: Math.max(...rows.map((r) => r.x)), h: H, d: new Uint8Array(0) }; sheet.d = new Uint8Array(sheet.w * H * 4); items.forEach((i, n) => over(sheet, i, at[n][0], at[n][1]));
  recolor(sheet.d);
  const png = encodeIndexed(sheet), back = decodePNG(png).data; for (let i = 0; i < sheet.d.length; i++) if (back[i] !== sheet.d[i]) throw new Error(`${name}: 저장한 PNG가 원본과 다르다`);
  const file = `${name}-x${k}.png`; fs.writeFileSync(path.join(out, file), png); total += png.length;
  // 그림 하나: [시트 x, y, 너비, 높이, 원래 칸에서의 x, y, 원래 너비, 높이]
  manifest.push({ file, scale: k, frames: Object.fromEntries(items.map((i, n) => [i.key, [...at[n], i.w, i.h, i.x, i.y, ...i.full]]).sort(([a], [b]) => (a < b ? -1 : 1))) });
  console.log(`${file}: ${sheet.w}x${sheet.h}, ${items.length}장, ${(png.length / 1024).toFixed(1)} kB`);
}
/** 동작마다의 장 수, 초당 장 수, 칸 크기. pace 는 걷는 사람이 한 장에 나아가는 거리(1배 px) */
const facts = (/** @type {any} */ list) => Object.fromEntries(Object.entries(list).map(([k, { size, frames, fps }]) => [k, { frames, fps, size }]));
const motions = JSON.stringify({ person: facts(MOTIONS), zombie: facts(DEAD_MOTIONS), pace: PACE });
const json = `{\n  "motions": ${motions},\n  "sheets": [\n${manifest.map((m) => `    { "file": "${m.file}", "scale": ${m.scale}, "frames": {\n${Object.entries(m.frames).map(([n, f]) => `      "${n}": [${f.join(', ')}]`).join(',\n')}\n    } }`).join(',\n')}\n  ]\n}\n`;
fs.writeFileSync(path.join(repo, 'src/data/building-art.json'), json);
console.log(`합계 ${(total / 1024).toFixed(1)} kB`);
