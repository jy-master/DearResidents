export interface Wave {
  id: string;
}

/** 랜덤 웨이브. */
export interface WaveSystem {
  /** 해당 날짜에 웨이브가 발생하면 돌려주고, 없으면 null. */
  rollWave(day: number): Wave | null;
}
