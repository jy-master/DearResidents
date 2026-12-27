// 조각들을 PNG로 그린다(브라우저 없이 픽셀코어의 CPU 렌더러 사용). 조각마다 프로세스 하나, 동시에 최대 6개.
//   node render.mjs <작업 폴더> <출력 폴더> <이름:상태[:back][:night]> ...
// 이름--상태.png 는 빛을 받은 그림, 이름--상태.albedo.png 는 빛 없는 재질 색(무엇이 그려졌는지 가려낼 때 쓴다)
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const self = fileURLToPath(import.meta.url), [work, out, ...jobs] = process.argv.slice(2);
/** 실내 빛의 밝기를 계단으로 끊는다. 부드럽게 번지는 빛이 확대했을 때 흐릿해 보이지 않게 한다 */
const STEP = 0.24; // 한 단계 = 2^0.24배(약 18%)
const stepLight = (/** @type {Uint8Array} */ lit, /** @type {Uint8Array} */ flat) => {
  const lin = Float64Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2), lum = (/** @type {Uint8Array} */ d, /** @type {number} */ i) => 0.2126 * lin[d[i]] + 0.7152 * lin[d[i + 1]] + 0.0722 * lin[d[i + 2]];
  for (let i = 0; i < lit.length; i += 4) {
    const a = lum(flat, i), b = lum(lit, i); if (a < 1e-4 || b < 1e-4) continue;
    const level = Math.log2(b / a), k = 2 ** (Math.round(level / STEP) * STEP - level);
    for (let c = 0; c < 3; c++) lit[i + c] = Math.min(255, Math.round(255 * (lin[lit[i + c]] * k) ** (1 / 2.2)));
  }
};
if (process.env.DR_PIECE) {
  const [name, light, ...flags] = process.env.DR_PIECE.split(':'), skill = process.env.DR_SKILL;
  const load = (/** @type {string} */ f) => import(pathToFileURL(path.join(skill, 'scripts', f)).href);
  const { drawPage } = await load('preview.mjs'), { encodePNG } = await load('lib/png.mjs');
  const page = await drawPage(path.join(work, 'main.js'), { params: `piece=${name}&light=${light}${flags.map((f) => `&${f}=1`).join('')}`, timeout: 240, full: true });
  await page.frame({ t: 0 });
  const file = path.join(out, process.env.DR_PIECE.replaceAll(':', '--'));
  const final = page.view('final'), albedo = page.view('albedo');
  if (['lit', 'unlit', 'dark'].includes(light) && !/^(people|motion|trace)/.test(name)) stepLight(final.data, albedo.data);
  fs.writeFileSync(`${file}.png`, encodePNG(final));
  fs.writeFileSync(`${file}.albedo.png`, encodePNG(albedo));
  await page.stop();
  process.exit(0);
}
const skill = path.resolve(process.env.DR_SKILL ?? path.join(path.dirname(self), '../../.claude/skills/pixelcore'));
fs.mkdirSync(out, { recursive: true });
let failed = 0;
const run = async (/** @type {string} */ job) => {
  const child = spawn(process.execPath, [self, path.resolve(work), path.resolve(out)], { env: { ...process.env, DR_PIECE: job, DR_SKILL: skill }, stdio: ['ignore', 'ignore', 'pipe'] });
  let err = ''; child.stderr.on('data', (d) => { err += d; });
  const [code, signal] = await new Promise((r) => child.on('close', (...a) => r(a)));
  return code === 0 ? null : `${signal ?? code}\n${err.slice(0, 1500)}`;
};
const next = async () => {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const error = (await run(job)) && (await run(job)); // 도중에 끊긴 프로세스는 한 번 더 돌린다
    if (error) { failed++; console.error(`${job} 실패: ${error}`); }
  }
};
await Promise.all(Array.from({ length: 6 }, next));
if (failed) process.exit(1);
