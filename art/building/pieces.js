// @ts-check
// 조각 이름 → 크기와 그리는 함수. build.mjs 의 목록과 짝이다.
import { CELL_W, CELL_H } from './kit.js';
import { paintUnit } from './rooms.js';
import { stairs, elevator, office, entrance, facade, roof, backdrop, ground, AIR, STAIRS_W, LIFT_W, WALL_W, OUTSIDE_W, ROOF_H, WORLD_W, SCENE_W, WORLD_H, GROUND_H } from './building.js';
import { motion, motionOf } from './motion.js';
import { person, trace, PERSON_W, PERSON_H, TRACE_W, TRACE_H, FRAMES } from './people.js';

/** 밖의 빛: 아침은 낮은 해, 밤은 달빛. 정전된 밤은 불빛이 없어 달빛이 더 뚜렷하다 */
const OUTDOOR = { morning: { ambient: { near: [0.36, 0.39, 0.42], far: [0.36, 0.39, 0.42] }, sun: { color: [1, 0.82, 0.62], intensity: 0.42 } }, night: { ambient: { near: [0.1, 0.13, 0.2], far: [0.1, 0.13, 0.2] }, sun: { color: [0.42, 0.55, 0.8], intensity: 0.22 } }, blackout: { ambient: { near: [0.075, 0.105, 0.17], far: [0.075, 0.105, 0.17] }, sun: { color: [0.44, 0.58, 0.86], intensity: 0.3 } } };
const FLAT = { ambient: { near: [1, 1, 1], far: [1, 1, 1] }, sun: { intensity: 0 }, litClamp: 1.5 };

/** @returns {{ size: [number, number], paint: (p: any, layers: any) => void, seed?: number, env?: any, key?: boolean }} */
export const PIECES = (/** @type {string} */ name, /** @type {string} */ light) => {
  const [kind, a, b] = name.split('-'), out = OUTDOOR[light];
  switch (kind) {
    case 'unit': return { size: [CELL_W, CELL_H], seed: 40 + Number(b), paint: (p) => paintUnit(p, /** @type {'a'} */ (a), b) };
    case 'stairs': return { size: [STAIRS_W, CELL_H], paint: (p) => stairs(p, a === 'ground') };
    case 'elevator': return { size: [LIFT_W, CELL_H], paint: (p) => elevator(p, a === 'open' ? Number(b) : -1) };
    case 'office': return { size: [CELL_W, CELL_H], paint: (p) => office(p) };
    case 'entrance': return { size: [CELL_W, CELL_H], paint: (p) => entrance(p) };
    case 'wall': return { size: [OUTSIDE_W + WALL_W, CELL_H], key: true, env: out, seed: 3 + Number(a), paint: (p) => facade(p, Number(a)) };
    case 'roof': return { size: [WORLD_W, ROOF_H], key: true, env: out, paint: (p) => roof(p) };
    case 'backdrop': return { size: [SCENE_W, WORLD_H - GROUND_H], env: FLAT, paint: (p) => backdrop(p, light) };
    case 'ground': return { size: [SCENE_W, AIR + GROUND_H], key: true, env: out, paint: (p) => ground(p, light) };
    case 'people': return { size: [PERSON_W * FRAMES, PERSON_H], key: true, env: { ambient: { near: [0.6, 0.57, 0.53], far: [0.6, 0.57, 0.53] }, sun: { intensity: 0.4 } },
      paint: (p) => { const who = b === undefined ? a : `${a}-${b}`; for (let f = 0; f < FRAMES; f++) person(p, who, f, f * PERSON_W); } };
    case 'motion': { // motion-인물-동작. 인물 이름에 - 가 들어간다
      const parts = name.split('-').slice(1), act = parts.pop(), who = parts.join('-'), m = motionOf(who, act); return { size: [m.size[0] * m.frames, m.size[1]], key: true, env: { ambient: { near: [0.6, 0.57, 0.53], far: [0.6, 0.57, 0.53] }, sun: { intensity: 0.4 } }, paint: (p) => motion(p, who, act) }; }
    case 'trace': return { size: [TRACE_W, TRACE_H], key: true, env: { ambient: { near: [0.7, 0.66, 0.62], far: [0.7, 0.66, 0.62] } }, paint: (p) => trace(p, Number(a === 'black' ? b : a)) };
    default: throw new Error(`모르는 조각: ${name}`);
  }
};
