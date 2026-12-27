/** 날짜 진행. */
export interface DaySystem {
  readonly currentDay: number;
  advanceDay(): void;
}
