// 게임용 시트에서 동작을 꺼내 눈으로 확인할 프레임 모음(PNG)과 GIF 를 만든다. ffmpeg 가 있어야 한다.
//   node preview-motion.mjs <출력 폴더>
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), out = path.resolve(process.argv[2]);
const { decodePNG, encodePNG } = await import(pathToFileURL(path.join(process.env.DR_SKILL ?? path.join(repo, '.claude/skills/pixelcore'), 'scripts/lib/png.mjs')).href);
const art = JSON.parse(fs.readFileSync(path.join(repo, 'src/data/building-art.json'), 'utf8')), images = new Map(), where = new Map();
for (const s of art.sheets) if (s.scale === 1) for (const [n, f] of Object.entries(s.frames)) where.set(n, [s.file, f]);
const canvas = (w, h, c = [0, 0, 0]) => { const d = new Uint8Array(w * h * 4); for (let i = 0; i < d.length; i += 4) d.set([...c, 255], i); return { w, h, d }; };
/** 그림 하나를 (x, y)에. 왼쪽 위 기준이고 flip 이면 좌우로 뒤집는다 */
const put = (to, name, x, y, flip = false) => { const [file, [sx, sy, w, h, ox, oy, fw]] = where.get(name); if (!images.has(file)) images.set(file, decodePNG(fs.readFileSync(path.join(repo, 'public/assets/images/building', file)))); const im = images.get(file); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const s = ((sy + j) * im.width + sx + i) * 4, X = Math.round(x) + (flip ? fw - 1 - ox - i : ox + i), Y = Math.round(y) + oy + j; if (im.data[s + 3] && X >= 0 && Y >= 0 && X < to.w && Y < to.h) to.d.set(im.data.subarray(s, s + 3), (Y * to.w + X) * 4); } };
/** 발(칸 맨 아래 가운데)이 (x, y)에 오게 */
const stand = (to, name, x, y, flip) => { const [, f] = where.get(name); put(to, name, x - f[6] / 2, y - f[7], flip); };
const zoom = (a, k) => { const b = canvas(a.w * k, a.h * k); for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const s = (Math.floor(y / k) * a.w + Math.floor(x / k)) * 4; b.d.set(a.d.subarray(s, s + 4), (y * b.w + x) * 4); } return b; };
const png = (file, a) => fs.writeFileSync(path.join(out, file), encodePNG({ width: a.w, height: a.h, data: a.d }));
const gif = (file, frames, fps, k) => new Promise((done, fail) => { const { w, h } = frames[0], p = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-r', `${fps}`, '-i', '-', '-vf', `scale=iw*${k}:-1:flags=neighbor,split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=none`, path.join(out, file)], { stdio: ['pipe', 'inherit', 'inherit'] }); p.on('close', (c) => (c ? fail(new Error(file)) : done())); p.stdin.end(Buffer.concat(frames.map((f) => Buffer.from(f.d)))); });

fs.mkdirSync(out, { recursive: true }); const FLOOR = [58, 62, 74], jobs = [], people = Object.keys(art.motions.pace);
const sets = (/** @type {string} */ who) => (who.startsWith('zombie') ? art.motions.zombie : art.motions.person);
// 인물마다 모든 동작의 프레임 모음, 동작마다 모든 인물의 GIF
for (const who of people) { const list = Object.entries(sets(who)), H = list.reduce((s, [, m]) => s + m.size[1] + 4, 4), a = canvas(8 * 48, H, FLOOR); let y = 4; for (const [k, m] of list) { for (let f = 0; f < m.frames; f++) put(a, `${who}-${k}-${f}`, f * m.size[0], y); y += m.size[1] + 4; } png(`sheet-${who}.png`, zoom(a, 3)); }
for (const kind of ['person', 'zombie']) { const who = people.filter((n) => n.startsWith('zombie') === (kind === 'zombie')); for (const [k, m] of Object.entries(art.motions[kind])) jobs.push(() => gif(`${kind}-${k}.gif`, Array.from({ length: m.frames }, (_, f) => { const a = canvas(who.length * (m.size[0] + 4), m.size[1] + 6, FLOOR); who.forEach((n, i) => put(a, `${n}-${k}-${f}`, i * (m.size[0] + 4) + 2, 4)); return a; }), m.fps, 4)); }
// 실제 방 안에서. 한 장에 pace 만큼 나아가면 딛은 발이 바닥에 붙어 있어야 한다
const room = (n, light = 'lit') => ({ back: `${n}-${light}`, front: `${n}-front-${light}` });
const inRoom = (r, draw) => { const a = canvas(372, 120); put(a, r.back, 0, 0); draw(a); put(a, r.front, 0, 0); return a; };
const across = (who, r, flip = false) => { const d = art.motions.pace[who], n = Math.floor(330 / d), c = sets(who).walk.frames; return Array.from({ length: n }, (_, i) => inRoom(r, (a) => stand(a, `${who}-walk-${i % c}`, flip ? 350 - i * d : 20 + i * d, 102, flip))); };
jobs.push(() => gif('room-walk-guard.gif', across('guard', room('unit-a-1')), 10, 3), () => gif('room-walk-resident-3.gif', across('resident-3', room('unit-b-3'), true), 10, 3), () => gif('room-walk-zombie-1.gif', across('zombie-1', room('unit-a-4', 'unlit')), 6, 3));
// 계단: 앞 계단참을 오르고 뒤 계단으로 이어 오른 뒤 다시 내려온다. 몸은 한 장에 가로 1.55, 세로 1.5 씩 움직인다
const stairs = [0, 1].flatMap((down) => Array.from({ length: 36 }, (_, i) => { const a = canvas(120, 240); put(a, 'stairs-lit', 0, 0); put(a, 'stairs-lit', 0, 120); const t = down ? 35 - i : i; stand(a, `guard-${down ? 'down' : 'up'}-${i % 8}`, 40 + t * 1.55, 120 + 104 - t * 1.5, Boolean(down)); return a; }));
jobs.push(() => gif('room-stairs-guard.gif', stairs, 8, 3));
// 생활: 요리는 싱크대 앞, 먹기는 소파, 잠은 침대, 뒤지기는 옷장 앞
const life = Array.from({ length: 24 }, (_, i) => inRoom(room('unit-a-1'), (a) => { const f = (k, slow = 1) => Math.floor(i / slow) % art.motions.person[k].frames; stand(a, `resident-3-sit-${f('sit', 2)}`, 88, 96); stand(a, `resident-1-cook-${f('cook')}`, 214, 92); stand(a, `resident-5-lie-${f('lie', 6)}`, 326, 86); stand(a, `resident-4-rummage-${f('rummage')}`, 356, 93); stand(a, `resident-6-water-${f('water')}`, 112, 102); }));
jobs.push(() => gif('room-life.gif', life, 6, 3));
// 엘리베이터: 문이 열리고, 타고, 문짝이 사람을 가리며 닫힌다. 이어서 내린다. 칸의 (22, 102)에서 (22, 84)까지 한 장에 2px
const lift = (gate, person) => { const a = canvas(48, 120); put(a, gate < 0 ? 'elevator-lit' : `elevator-open-${gate}`, 0, 0); if (person) stand(a, person[0], 22, person[1]); if (gate >= 0 && person && person[1] < 86) put(a, `elevator-door-${gate}`, 0, 0); return a; };
const ride = (/** @type {string} */ who) => [...[-1, -1, 0, 1, 2, 3].map((g) => lift(g, [`${who}-board-1`, 102])), ...Array.from({ length: 9 }, (_, i) => lift(3, [`${who}-board-${(i + 1) % 6}`, 100 - i * 2])), ...[3, 2, 1, 0].map((g) => lift(g, [`${who}-0`, 84])), ...[-1, -1, -1, -1].map((g) => lift(g)), ...[0, 1, 2, 3].map((g) => lift(g, [`${who}-0`, 84])), ...Array.from({ length: 9 }, (_, i) => lift(3, [`${who}-alight-${i % 6}`, 86 + i * 2])), ...[3, 2, 1, 0, -1, -1].map((g) => lift(g, [`${who}-0`, 102]))];
const rides = ['guard', 'resident-1', 'resident-3', 'resident-5'].map(ride);
jobs.push(() => gif('room-lift.gif', rides[0].map((_, i) => { const a = canvas(48 * rides.length, 120); rides.forEach((r, n) => { for (let y = 0; y < 120; y++) a.d.set(r[i].d.subarray(y * 192, (y + 1) * 192), (y * a.w + n * 48) * 4); }); return a; }), 8, 5));
// 현관문: 반쯤, 활짝 열리고 들어온 뒤 닫힌다. 검은 액체 자국은 앞 그림보다 뒤, 사람보다 아래
const visit = (n, l, ink) => Array.from({ length: 26 }, (_, i) => { const r = room(n, l), a = canvas(372, 120), gate = i < 3 || i > 20 ? -1 : i === 3 || i === 20 ? 0 : 1; put(a, r.back, 0, 0); if (gate >= 0) put(a, `${n}-door-${gate}-${l}`, 0, 0); put(a, ink[0], ink[1], 24); if (i > 6) { const y = Math.min(102, 82 + (i - 7) * 2); stand(a, i > 17 ? 'guard-0' : `guard-alight-${i % 6}`, n.startsWith('unit-a') ? 160 : 232, y); } put(a, r.front, 0, 0); return a; });
jobs.push(() => gif('room-door-dark.gif', visit('unit-a-3', 'dark', ['trace-black-1', 30]), 8, 3), () => gif('room-door-lit.gif', visit('unit-b-1', 'lit', ['trace-black-2', 100]), 8, 3));
await Promise.all(jobs.map((j) => j()));
console.log(`${out}: ${fs.readdirSync(out).length}개`);
