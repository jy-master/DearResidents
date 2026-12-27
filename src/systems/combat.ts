import type { Wave } from './wave';

/** 자동 전투와 직접 전투. */
export type CombatMode = 'auto' | 'manual';

export interface CombatSystem {
  /** 웨이브에 맞서 거점 방어 전투를 시작한다. */
  startDefense(wave: Wave, mode: CombatMode): void;
}
