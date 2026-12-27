export type DayPhase = 'morning' | 'night';

/** 날짜와 아침/밤 진행. */
export interface DaySystem {
  /** 1일차부터 시작한다. */
  readonly currentDay: number;
  readonly phase: DayPhase;
  /** 아침이면 같은 날 밤으로, 밤이면 다음 날 아침으로 넘긴다. */
  advancePhase(): void;
}

export function createDaySystem(): DaySystem {
  let currentDay = 1;
  let phase: DayPhase = 'morning';
  return {
    get currentDay() {
      return currentDay;
    },
    get phase() {
      return phase;
    },
    advancePhase() {
      if (phase === 'morning') {
        phase = 'night';
      } else {
        phase = 'morning';
        currentDay += 1;
      }
    },
  };
}
