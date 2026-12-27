/*
 * 할 일이 없는 사람과 호실 안 좀비의 평소 모습. 보여 주기만 하는 연출이라 게임 시간이나
 * 캐릭터 상태에 영향을 주지 않는다. 허기짐, 목마름, 수면 규칙이 정해지면 그 규칙이 동작을 고르게 바꾼다.
 */

/** 방에서 하는 일. stroll은 방 안을 걷기, tidy는 냉장고나 찬장을 살피기다. */
export type HomeActivity =
  'rest' | 'stroll' | 'cook' | 'eat' | 'sleep' | 'clean' | 'water' | 'tidy';

export interface Routine {
  /** 고를 비율. 방에 그 일을 할 자리가 없으면 빼고 고른다. */
  weight: number;
  /** 한 번에 이어지는 시간(실제 초)의 범위. */
  seconds: readonly [number, number];
}

export const ROUTINES: Readonly<
  Record<'morning' | 'night', Readonly<Partial<Record<HomeActivity, Routine>>>>
> = {
  morning: {
    rest: { weight: 3, seconds: [4, 9] },
    stroll: { weight: 4, seconds: [1, 4] },
    cook: { weight: 2, seconds: [8, 14] },
    eat: { weight: 2, seconds: [9, 15] },
    clean: { weight: 2, seconds: [6, 10] },
    water: { weight: 1, seconds: [4, 6] },
    tidy: { weight: 1, seconds: [3, 5] },
  },
  night: {
    sleep: { weight: 14, seconds: [40, 90] },
    rest: { weight: 1, seconds: [3, 6] },
    stroll: { weight: 1, seconds: [1, 3] },
    tidy: { weight: 1, seconds: [3, 5] },
  },
};

/** 좀비가 멈춰 서 있는 시간(실제 초)과 한 번에 걷는 거리(px)의 범위. */
export const ZOMBIE_WANDER = { seconds: [2, 7], distance: [30, 130] } as const;
/** 아침과 밤이 바뀐 뒤 하던 일을 마치는 시간(실제 초). */
export const PHASE_CHANGE_SECONDS = [0.5, 5] as const;
/** 탐색하는 사람이 한자리를 뒤지는 시간(실제 초). */
export const SEARCH_SECONDS = [1.6, 3] as const;
