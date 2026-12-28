// 프롤로그 그림 네 장을 그려 게임용 시트로 묶는다.
//   node build.mjs <작업 폴더> <중간 그림 폴더> [--reuse]     (자세한 순서는 README.md)
// --reuse 는 이미 그린 중간 그림을 다시 쓴다.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recolor, encodeIndexed } from '../building/indexed.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), repo = path.join(here, '../..'), building = path.join(here, '../building');
const skill = path.resolve(process.env.DR_SKILL ?? path.join(repo, '.claude/skills/pixelcore'));
const [work, cache] = process.argv.slice(2).map((p) => path.resolve(p)), { decodePNG } = await import(pathToFileURL(path.join(skill, 'scripts/lib/png.mjs')).href);
for (const dir of [building, here]) for (const f of fs.readdirSync(dir)) if (f.endsWith('.js')) fs.copyFileSync(path.join(dir, f), path.join(work, f)); // 같은 이름(pieces.js)은 프롤로그 것이 이긴다
const { SCENES } = await import(pathToFileURL(path.join(work, 'pieces.js')).href);
const jobs = Object.entries(SCENES).flatMap(([name, { frames, light }]) => Array.from({ length: frames }, (_, f) => `${name}-${f}:${light}`));
if (!process.argv.includes('--reuse')) { const r = spawnSync(process.execPath, [path.join(building, 'render.mjs'), work, cache, ...jobs], { stdio: 'inherit' }); if (r.status) process.exit(1); }

const COLS = 4, W = 480, H = 270, out = path.join(repo, 'public/assets/images/prologue'); fs.mkdirSync(out, { recursive: true });
for (const [name, { frames, light }] of Object.entries(SCENES)) {
  if (frames % COLS) throw new Error(`${name}: 칸 수는 ${COLS}의 배수여야 빈 칸이 생기지 않는다`);
  const sheet = { w: W * COLS, h: (H * frames) / COLS, d: new Uint8Array(W * H * frames * 4) };
  for (let f = 0; f < frames; f++) { const a = decodePNG(fs.readFileSync(path.join(cache, `${name}-${f}--${light}.png`))), x = (f % COLS) * W, y = Math.floor(f / COLS) * H; if (a.width !== W || a.height !== H) throw new Error(`${name}: 칸 크기가 다르다`); for (let j = 0; j < H; j++) sheet.d.set(a.data.subarray(j * W * 4, (j + 1) * W * 4), ((y + j) * sheet.w + x) * 4); }
  recolor(sheet.d); const png = encodeIndexed(sheet); fs.writeFileSync(path.join(out, `${name}.png`), png);
  console.log(`${name}.png: ${sheet.w}x${sheet.h}, ${frames}칸, ${(png.length / 1024).toFixed(1)} kB`);
}
