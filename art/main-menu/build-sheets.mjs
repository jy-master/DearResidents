// 녹화한 PNG 프레임(frames/f_*.png)을 게임용 파일로 나눈다.
//   배경 PNG 한 장(첫 프레임) + 움직이는 부분마다 바뀐 픽셀만 담은 프레임 시트 + 재생 순서 JSON
// 겹쳐 그린 결과가 원래 프레임과 한 픽셀도 다르지 않은지 확인하고, 다르면 실패한다.
//
//   node build-sheets.mjs <픽셀코어 스킬 폴더> <프레임 폴더> <게임 저장소 폴더>
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { pathToFileURL } from 'node:url';

const [skill, framesDir, repo] = process.argv.slice(2).map((p) => path.resolve(p));
if (!repo) throw new Error('사용법: node build-sheets.mjs <스킬 폴더> <프레임 폴더> <저장소 폴더>');
const { decodePNG, encodePNG } = await import(pathToFileURL(path.join(skill, 'scripts/lib/png.mjs')).href);

const STEP_MS = 100;
/** 작은 부분들 [이름, x, y, 너비, 높이]. 나머지 변화(가로등 빛)는 'lamp' 한 장으로 모인다. */
const PARTS = [
  ['laundry', 402, 57, 62, 33],
  ['indicator', 336, 138, 50, 44],
  ['window-1', 106, 165, 26, 26],
  ['window-2', 370, 177, 26, 26],
  ['window-3', 94, 137, 26, 26],
  ['window-4', 94, 179, 26, 26],
  ['villa-window', 398, 126, 46, 40],
  ['apartment-window', 0, 92, 48, 66],
  ['roof', 220, 163, 20, 14],
];
const names = fs.readdirSync(framesDir).filter((n) => /^f_\d+\.png$/.test(n)).sort();
const images = names.map((n) => decodePNG(fs.readFileSync(path.join(framesDir, n))));
const { width: W, height: H } = images[0];
const frames = images.map((i) => new Uint32Array(Uint8Array.from(i.data).buffer));
const base = frames[0];

const inPart = new Uint8Array(W * H);
for (const [, x, y, w, h] of PARTS) for (let j = y; j < y + h; j++) inPart.fill(1, j * W + x, j * W + x + w);
let [x0, y0, x1, y1] = [W, H, -1, -1];
for (const f of frames) for (let i = 0; i < f.length; i++) if (f[i] !== base[i] && !inPart[i]) {
  const x = i % W, y = (i / W) | 0;
  x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
}
const layers = [...(x1 < 0 ? [] : [['lamp', x0, y0, x1 - x0 + 1, y1 - y0 + 1]]), ...PARTS];

const outDir = path.join(repo, 'public/assets/images/main-menu');
fs.mkdirSync(outDir, { recursive: true });
/** 색이 256개 이하면 색인 PNG로 만든다(투명색은 0번). 넘으면 null. */
const encodeIndexed = (w, h, data) => {
  const index = new Map([[0, 0]]), rows = Buffer.alloc((w + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = data[y * w + x];
    if (!index.has(c)) { if (index.size === 256) return null; index.set(c, index.size); }
    rows[y * (w + 1) + 1 + x] = index.get(c);
  }
  const chunk = (type, body) => {
    const out = Buffer.alloc(body.length + 12);
    out.writeUInt32BE(body.length, 0); out.write(type, 4, 'latin1'); body.copy(out, 8);
    out.writeUInt32BE(zlib.crc32(out.subarray(4, body.length + 8)), body.length + 8);
    return out;
  };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 3, 0, 0, 0], 8);
  const colors = Buffer.from([...index.keys()].flatMap((c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255]));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', colors), chunk('tRNS', Buffer.from([0])),
    chunk('IDAT', zlib.deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
};
const save = (name, w, h, data) => {
  const png = encodeIndexed(w, h, data) ?? encodePNG({ width: w, height: h, data: new Uint8Array(data.buffer) });
  const back = new Uint32Array(Uint8Array.from(decodePNG(png).data).buffer);
  if (back.some((c, i) => c !== data[i])) throw new Error(`${name}: 저장한 PNG가 원본과 다르다`);
  fs.writeFileSync(path.join(outDir, name), png);
  return png.length;
};
let bytes = save('background.png', W, H, base);
const parts = [];
const composed = frames.map(() => base.slice());
for (const [name, x, y, w, h] of layers) {
  const unique = new Map(), cells = [], sequence = [];
  frames.forEach((f) => {
    const cell = new Uint32Array(w * h);
    let changed = false;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const at = (y + j) * W + x + i;
      if (f[at] !== base[at] && !(name === 'lamp' && inPart[at])) { cell[j * w + i] = f[at]; changed = true; }
    }
    if (!changed) return sequence.push(-1); // 배경과 같으면 아무것도 그리지 않는다
    const key = Buffer.from(cell.buffer).toString('latin1');
    if (!unique.has(key)) { unique.set(key, cells.length); cells.push(cell); }
    sequence.push(unique.get(key));
  });
  if (!cells.length) throw new Error(`${name}: 움직임이 없다`);
  const cols = Math.max(1, Math.min(cells.length, Math.floor(2048 / w))), rows = Math.ceil(cells.length / cols);
  if (rows * h > 2048) throw new Error(`${name}: 시트가 너무 크다 (${cells.length}장)`); // 어느 기기에서나 올라가는 텍스처 크기
  const sheet = new Uint32Array(cols * w * rows * h);
  cells.forEach((cell, n) => { for (let j = 0; j < h; j++) sheet.set(cell.subarray(j * w, j * w + w), (((n / cols) | 0) * h + j) * cols * w + (n % cols) * w); });
  const size = save(`${name}.png`, cols * w, rows * h, sheet);
  bytes += size;
  parts.push({ name, x, y, width: w, height: h, sequence });
  sequence.forEach((n, k) => { if (n >= 0) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = cells[n][j * w + i]; if (c) composed[k][(y + j) * W + x + i] = c; } });
  console.log(`${name}: ${w}x${h} x ${cells.length}장, ${size} B`);
}
composed.forEach((c, k) => { const bad = c.findIndex((v, i) => v !== frames[k][i]); if (bad >= 0) throw new Error(`프레임 ${k}: (${bad % W}, ${(bad / W) | 0}) 이 원본과 다르다`); });
fs.writeFileSync(path.join(repo, 'src/data/main-menu-background.json'), JSON.stringify({ stepMs: STEP_MS, parts }, null, 2) + '\n');
console.log(`${frames.length}프레임 모두 원본과 일치, 합계 ${(bytes / 1024).toFixed(1)} kB`);
