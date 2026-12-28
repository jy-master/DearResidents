// @ts-check
// DearResidents 건물 화면의 조각 하나를 그린다. 주소의 ?piece=이름&light=상태(&back=1: 앞줄 가구를 뺀 그림, &night=1, &blackout=1: 창밖이 밤, 정전된 밤, &door1=1, &door2=1: 현관문이 반쯤, 활짝 열림) 로 고른다. 전체를 뽑는 방법은 README.md 참고.
import { createApp, setFrame, setStyle, mergeEnv, bakeScene, layerStack, keyLight, hexToLinear } from './engine/pixelcore.js';
import { AMBIENT, Pen } from './kit.js';
import { PIECES } from './pieces.js';

const query = new URLSearchParams(location.search), name = query.get('piece') ?? 'unit-a-1', light = query.get('light') ?? 'lit', back = query.get('back') === '1', phase = ['night', 'blackout'].find((n) => query.get(n) === '1') ?? 'morning', ajar = [2, 1].find((n) => query.get(`door${n}`) === '1') ?? 0;
const { size: [W, H], paint, seed = 7, env = {}, key = false } = PIECES(name, light);
setFrame(W, H); setStyle({ seed });
const stack = layerStack({ planes: 1, near: 0, sky: true });
const A = AMBIENT[light] ?? AMBIENT.lit;
const ENV = stack.apply(mergeEnv({
  palette: null, // 색 수는 build.mjs 가 상태마다 한 벌로 줄인다
  ambient: { near: A.near, far: A.near }, sun: { color: hexToLinear(A.sunColor), intensity: A.sun },
  bloom: { halo: 0, radius: 4 }, lights: { dither: 0, breath: 0 }, litClamp: 0.82, gi: { emissiveGain: 0 },
}, keyLight({ azimuth: 118, elevation: 48 }), env));
/** @type {any[]} */ let lamps = [];
const scene = (/** @type {any} */ app) => ({
  camera: { x: 0, y: 0 },
  enter() {
    const baked = bakeScene({ seed, view: [W, H], size: [W, H], layers: stack.layers.map((l) => ({ ...l, finish: l.finish ? { join: false } : l.finish })), stages: [{ name, paint({ layers: L }) {
      const p = new Pen(L.surface, light, seed); p.backOnly = back; p.phase = phase; p.ajar = ajar; if (key) { L.sky.brush({ mat: { unlit: true } }); L.sky.rect(0, 0, W, H, 0xff00ff); } paint(p, L); lamps = p.lamps; } }] });
    app.renderer.setEnvironment(ENV); app.setLayers(baked);
  },
  time() {},
  render(/** @type {any} */ r) { for (const l of lamps) r.addLight(l); },
});
const app = await createApp({ canvas: /** @type {HTMLCanvasElement} */ (document.getElementById('view')), width: W, height: H, seed, rendererOptions: { depth: stack.depth }, scenes: { main: scene }, initial: 'main' });
app.start();
