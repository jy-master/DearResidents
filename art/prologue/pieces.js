// @ts-check
// 프롤로그 그림 한 칸. 조각 이름은 그림이름-칸번호다. 건물 그림의 main.js 와 render.mjs 를 그대로 쓴다.
import { meteor, METEOR_FRAMES } from './meteor.js';
import { infection, INFECTION_FRAMES } from './infection.js';
import { office, OFFICE_FRAMES } from './office.js';
import { broadcast, BROADCAST_FRAMES } from './broadcast.js';

/** 그림마다의 칸 수, 빛 상태(dark: 빛을 계단으로 끊는다), 그리는 함수. 칸 간격은 게임의 src/data/prologue.ts 에 있다 */
export const SCENES = {
  'office-night': { frames: OFFICE_FRAMES, light: 'dark', paint: office },
  'news-meteor': { frames: METEOR_FRAMES, light: 'dark', paint: meteor },
  'news-infection': { frames: INFECTION_FRAMES, light: 'dark', paint: infection },
  broadcast: { frames: BROADCAST_FRAMES, light: 'dark', paint: broadcast },
};
const NIGHT = [0.05, 0.062, 0.1];
export const PIECES = (/** @type {string} */ name, _light) => {
  const cut = name.lastIndexOf('-'), scene = SCENES[name.slice(0, cut)], f = Number(name.slice(cut + 1));
  return { size: /** @type {[number, number]} */ ([480, 270]), seed: 11, env: { ambient: { near: NIGHT, far: NIGHT } }, paint: (/** @type {any} */ p) => scene.paint(p, f) };
};
