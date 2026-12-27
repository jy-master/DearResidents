// 건물 화면의 모든 조각을 그리고, 층을 나누고, 색 수를 줄여 게임용 시트로 묶는다.
//   node build.mjs <작업 폴더> <중간 그림 폴더> [--reuse | --missing]     (자세한 순서는 README.md)
// --reuse 는 이미 그린 중간 그림을 다시 쓴다. 시트만 다시 묶을 때 쓴다. --missing 은 없는 것만 그린다.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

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
const jobs = [
  ...PHASES.flatMap((p) => [`backdrop:${p}`, `ground:${p}`, `roof:${p}`, ...WALLS.map((w) => `${w}:${p}`)]),
  ...LIGHTS.flatMap((l) => layered(l).flatMap((n) => [`${n}:${l}`, `${n}:${l}:back`])), ...['lit', 'unlit'].flatMap((l) => CORE.map((n) => `${n}:${l}`)), ...FIGURES.map((n) => `${n}:lit`),
  ...MOTION_LIST.map(([n, k]) => `motion-${n}-${k}:lit`), ...WINDOWED.map(([n, l]) => `${n}:${l}${CORE.includes(n) ? '' : ':back'}:night`), ...DIMMED.map(([n, l]) => `${n}:${l}${CORE.includes(n) ? '' : ':back'}:blackout`),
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
/** 밤 창: 아침 그림과 달라지는 자리만. 축소한 뒤에 비교해야 창틀 언저리까지 맞는다 @type {Map<Img, Img>} */
const morningOf = new Map(); sheets.windows = {};
for (const [phase, list] of [['night', WINDOWED], ['blackout', DIMMED]]) for (const [n, l] of list) { const back = CORE.includes(n) ? '' : '--back', a = read(`${n}--${l}${back}--${phase}`); sheets.windows[`${n}-${phase}-${l}`] = a; morningOf.set(a, read(`${n}--${l}${back}`)); }
sheets.people = {};
for (const n of FIGURES) { const a = keyed(`${n}--lit`); if (n.startsWith('trace')) sheets.people[n] = a; else for (let f = 0; f < FRAMES; f++) sheets.people[`${n.replace('people-', '')}-${f}`] = crop(a, f * PERSON_W, 0, PERSON_W, PERSON_H); }

/** 동작: 인물-동작-번호. 발(또는 몸)의 기준점은 언제나 칸 맨 아래 가운데. 옷 색이 255색 안에서 뭉개지지 않게 몇 사람씩 나눈다 */
const crowd = (/** @type {string} */ n) => (/^zombie/.test(n) ? 'motion-zombies' : /^resident-[1-3]/.test(n) ? 'motion-residents-1' : /^resident/.test(n) ? 'motion-residents-2' : 'motion-guard');
for (const [n, k] of MOTION_LIST) { const sheet = (sheets[crowd(n)] ??= {}); const a = keyed(`motion-${n}-${k}--lit`), { size: [w, h], frames } = motionOf(n, k); for (let f = 0; f < frames; f++) sheet[`${n}-${k}-${f}`] = crop(a, f * w, 0, w, h); }

// ---- 축소: 빛의 양으로 평균 내고, 작은 그림은 윤곽을 조금 되살린다
const LIN = Float64Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const enc = (/** @type {number} */ v) => { const c = Math.min(1, Math.max(0, v)); return Math.round((c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055) * 255); };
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

/** 색을 255개 이하로: OKLab 에서 k-평균. 무작위가 없어 언제나 같은 결과가 나온다 */
const quantize = (/** @type {Uint8Array} */ d) => {
  const count = new Map(); for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { const c = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; count.set(c, (count.get(c) ?? 0) + 1); }
  const lab = (c) => { const r = LIN[c >> 16], g = LIN[(c >> 8) & 255], b = LIN[c & 255], l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0514 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b); return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]; };
  const colors = [...count.keys()].sort((a, b) => a - b); if (colors.length <= 255) return new Map(colors.map((c) => [c, c]));
  // 비슷한 색은 먼저 묶어 센다
  const bins = new Map(); for (const c of colors) { const p = lab(c), key = p.map((v, i) => Math.round(v * [90, 130, 130][i])).join(), n = Math.sqrt(count.get(c)), b = bins.get(key) ?? { s: [0, 0, 0], n: 0 }; p.forEach((v, i) => { b.s[i] += v * n; }); b.n += n; bins.set(key, b); }
  const pts = [...bins.values()].map((b) => ({ p: b.s.map((v) => v / b.n), n: b.n })), dist = (a, b) => (a[0] - b[0]) ** 2 + 1.6 * (a[1] - b[1]) ** 2 + 1.6 * (a[2] - b[2]) ** 2;
  let boxes = [pts]; while (boxes.length < 255) { let best = -1, bs = 0, ax = 0; boxes.forEach((q, i) => { if (q.length < 2) return; for (let a = 0; a < 3; a++) { let n = 0, m = 0, v = 0; for (const t of q) { n += t.n; m += t.p[a] * t.n; } m /= n; for (const t of q) v += (t.p[a] - m) ** 2 * t.n; if (v > bs) { bs = v; best = i; ax = a; } } }); if (best < 0) break; const q = boxes[best]; let n = 0, m = 0; for (const t of q) { n += t.n; m += t.p[ax] * t.n; } m /= n; boxes.splice(best, 1, q.filter((t) => t.p[ax] <= m), q.filter((t) => t.p[ax] > m)); }
  let cs = boxes.filter((q) => q.length).map((q) => { const s = [0, 0, 0]; let n = 0; for (const t of q) { n += t.n; t.p.forEach((v, i) => { s[i] += v * t.n; }); } return s.map((v) => v / n); });
  const near = (p) => { let b = 0, bd = Infinity; for (let i = 0; i < cs.length; i++) { const v = dist(p, cs[i]); if (v < bd) { bd = v; b = i; } } return b; };
  for (let r = 0; r < 8; r++) { const s = cs.map(() => [0, 0, 0, 0]); for (const t of pts) { const q = s[near(t.p)]; t.p.forEach((v, i) => { q[i] += v * t.n; }); q[3] += t.n; } cs = cs.map((c, i) => (s[i][3] ? s[i].slice(0, 3).map((v) => v / s[i][3]) : c)); }
  const rgb = cs.map(([L, A, B]) => { const l = (L + 0.3963 * A + 0.2158 * B) ** 3, m = (L - 0.1056 * A - 0.0639 * B) ** 3, s = (L - 0.0895 * A - 1.2915 * B) ** 3; return (enc(4.0767 * l - 3.3077 * m + 0.231 * s) << 16) | (enc(-1.2684 * l + 2.6098 * m - 0.3413 * s) << 8) | enc(-0.0042 * l - 0.7034 * m + 1.7076 * s); });
  return new Map(colors.map((c) => [c, rgb[near(lab(c))]]));
};
const encodeIndexed = ({ w, h, d }) => {
  const index = new Map([[-1, 0]]), rows = Buffer.alloc((w + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, c = d[i + 3] ? (d[i] << 16) | (d[i + 1] << 8) | d[i + 2] : -1; if (!index.has(c)) { if (index.size === 256) throw new Error('색이 너무 많다'); index.set(c, index.size); } rows[y * (w + 1) + 1 + x] = index.get(c); }
  const chunk = (type, body) => { const out = Buffer.alloc(body.length + 12); out.writeUInt32BE(body.length, 0); out.write(type, 4, 'latin1'); body.copy(out, 8); out.writeUInt32BE(zlib.crc32(out.subarray(4, body.length + 8)), body.length + 8); return out; };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 3, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', Buffer.from([...index.keys()].flatMap((c) => (c < 0 ? [0, 0, 0] : [c >> 16, (c >> 8) & 255, c & 255])))), chunk('tRNS', Buffer.from([0])), chunk('IDAT', zlib.deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
};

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
  const map = quantize(sheet.d); for (let i = 0; i < sheet.d.length; i += 4) if (sheet.d[i + 3]) { const c = map.get((sheet.d[i] << 16) | (sheet.d[i + 1] << 8) | sheet.d[i + 2]); sheet.d[i] = c >> 16; sheet.d[i + 1] = (c >> 8) & 255; sheet.d[i + 2] = c & 255; }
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
