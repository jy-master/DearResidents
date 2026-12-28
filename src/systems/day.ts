export type DayPhase = 'morning' | 'night';

/** 날짜와 아침/밤 진행. */
export interface DaySystem {
  /** 1일차부터 시작한다. 이야기의 첫날 밤은 0일차다. */
  readonly currentDay: number;
  readonly phase: DayPhase;
  /** 아침이면 같은 날 밤으로, 밤이면 다음 날 아침으로 넘긴다. */
  advancePhase(): void;
}

/** 0일차에는 아침이 없고 밤에서 시작해 1일차 아침으로 이어진다. */
export function createDaySystem(startDay: 0 | 1 = 1): DaySystem {
  let currentDay: number = startDay;
  let phase: DayPhase = startDay === 0 ? 'night' : 'morning';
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
