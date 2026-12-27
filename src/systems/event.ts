export interface GameEvent {
  id: string;
}

/** 날짜가 지나면서 발생하는 이벤트. */
export interface EventSystem {
  /** 해당 날짜에 발생할 이벤트를 돌려준다. */
  getEventsForDay(day: number): readonly GameEvent[];
}
