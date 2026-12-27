// 메뉴 그림(480x270)보다 넓거나 높은 창에서 보이는 둘레를 만든다. 완성된 background.png 의 층, 창, 벽돌, 길을 이어 그린
// 720x360 한 장이고 가운데 480x270 은 비어 있다(투명). background.png 를 다시 만들었으면 이것도 다시 돌린다.
//   node art/main-menu/build-surround.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), dir = path.join(repo, 'public/assets/images/main-menu');
const { decodePNG, encodePNG } = await import(pathToFileURL(path.join(process.env.DR_SKILL ?? path.join(repo, '.claude/skills/pixelcore'), 'scripts/lib/png.mjs')).href);
const src = decodePNG(fs.readFileSync(path.join(dir, 'background.png'))), [W, H, SX, SY] = [src.width, src.height, 120, 45], FW = W + SX * 2, FH = H + SY * 2;
const pix = new Uint32Array(Uint8Array.from(src.data).buffer), out = new Uint32Array(FW * FH);
const rnd = (/** @type {number} */ x, /** @type {number} */ y, k = 0) => { let h = Math.imul(x + 1009, 374761393) ^ Math.imul(y + 2003, 668265263) ^ Math.imul(k + 7, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** 원래 그림의 (x, y). 바깥 좌표도 원래 그림 기준이라 -SX..W+SX, -SY..H+SY 를 쓴다 */
const at = (/** @type {number} */ x, /** @type {number} */ y) => pix[y * W + x];
const get = (/** @type {number} */ x, /** @type {number} */ y) => (x >= 0 && y >= 0 && x < W && y < H ? at(x, y) : out[(y + SY) * FW + x + SX]);
const put = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ c) => { if (x < -SX || y < -SY || x >= W + SX || y >= H + SY || (x >= 0 && y >= 0 && x < W && y < H)) return; out[(y + SY) * FW + x + SX] = c; };
const mod = (/** @type {number} */ a, /** @type {number} */ n) => ((a % n) + n) % n;

// 하늘: 위쪽은 맨 윗줄의 색, 오른쪽은 물체가 없는 칸(x 372~398)을 좌우로 접어 가며 잇는다
const SKY = at(240, 0);
for (let y = -SY; y < 233; y++) for (let x = -SX; x < W + SX; x++) { const u = mod(x - W, 54), c = 372 + (u < 27 ? 26 - u : u - 27); put(x, y, y < 0 ? SKY : at(c, Math.min(y, 88))); }
for (let k = 0; k < 26; k++) { const x = 96 + Math.floor(rnd(k, 1) * (W + SX - 96)), y = -SY + Math.floor(rnd(k, 2) * (x < W ? SY : SY + 60)); put(x, y, rnd(k, 3) > 0.8 ? at(476, 1) : at(460, 3) === SKY ? at(0, 262) : at(460, 3)); }

// 왼쪽 아파트: 창 두 칸(48px)이 한 묶음, 한 층은 28px. 불빛과 핏자국이 없는 층을 골라 층마다 다르게 붙인다
const CALM = [0, 1, 2, 0, 0, 2, 1, 0];
for (let y = -SY; y < 233; y++) for (let x = -SX; x < 48; x++) { const floor = Math.floor(y / 28), unit = Math.floor(x / 48), from = floor >= 7 ? 7 : CALM[mod(floor * 3 + unit * 5 + (floor >> 1), 8)]; put(x, y, at(mod(x, 48), y >= 224 ? y : from * 28 + mod(y, 28))); }
for (let y = -SY; y < 0; y++) for (let x = 48; x < 93; x++) put(x, y, x < 91 ? at(x, y + 84) : SKY); // 옆벽과 배관
// 오른쪽 빌라: 가장 바깥 창 한 칸(36px)을 되풀이한다. 창은 층끼리 바꾸고, 핏자국이 있는 맨 아래층은 쓰지 않는다
for (let y = 89; y < 233; y++) for (let x = W; x < W + SX; x++) {
  const u = mod(x - W, 36), unit = Math.floor((x - W) / 36), floor = Math.floor((y - 97) / 34), v = mod(y - 97, 34);
  let c = at(444 + u, y >= 199 && y < 226 ? y - 34 : y); if (y >= 97 && floor < 4 && v < 28) c = at(444 + u, 97 + [0, 2, 1, 2, 0, 1][mod(floor * 2 + unit * 3 + (unit & floor), 6)] * 34 + v); put(x, y, c);
}
// 옥상: 물탱크 하나와 안테나
for (let y = 60; y < 89; y++) for (let x = 448; x < 475; x++) if (y < 63 || (x > 449 && x < 472)) { if (y < 87 || x === 452 || x === 453 || x === 469 || x === 470) put(x + 98, y, at(x, y)); }
const POLE = at(402, 70); for (let y = 52; y < 89; y++) put(508, y, POLE); for (const [y, a] of [[54, 7], [58, 5], [62, 6]]) for (let x = -a; x <= a; x++) put(508 + x, y, POLE);

// 길: 오른쪽은 빛이 닿지 않는 왼쪽 길을 쓰고, 이음매의 옅은 빛은 점점이 스러지게 한다
for (let y = 230; y < H; y++) for (let x = -SX; x < W + SX; x++) { if (x < 0) put(x, y, at(mod(x, 88), y)); else if (x >= W) { const d = x - W; put(x, y, rnd(x >> 1, y, 5) < 0.85 - d / 26 ? at(W - 1 - d, y) : at(mod(d + 4, 88), y)); } }
// 아래쪽: 맨 아래 몇 줄의 색을 흩뿌려 잇는다. 멀어질수록 불빛이 옅어진다. 마른 피는 빼고 고른다
const dark = (/** @type {number} */ x, /** @type {number} */ y) => at(Math.floor(rnd(x, y, 8) * 88), 262 + Math.floor(rnd(x, y, 9) * 8));
for (let y = H; y < H + SY; y++) for (let x = -SX; x < W + SX; x++) {
  const a = Math.floor(x / 3 + rnd(0, y, 6) * 3), jx = Math.max(-SX, Math.min(W + SX - 1, x + Math.round((rnd(a, y, 1) - 0.5) * 8))), c = get(jx, 264 + Math.floor(rnd(a, y, 2) * 6)), r = c & 255, g = (c >> 8) & 255;
  put(x, y, r > g * 1.7 || rnd(a, y, 3) < ((y - H) / SY) ** 2.2 * 0.9 ? dark(a, y) : c);
}
const png = encodePNG({ width: FW, height: FH, data: new Uint8Array(out.buffer) });
fs.writeFileSync(path.join(dir, 'surround.png'), png); console.log(`surround.png: ${FW}x${FH}, ${(png.length / 1024).toFixed(1)} kB`);
