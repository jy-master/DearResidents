/** 날짜가 지나면 끊기는 건물 설비. */
export type Utility = 'electricity' | 'water' | 'elevator';

/** 설비마다 쓸 수 없게 되는 첫날(일차). */
export type UtilityCutoffDays = Readonly<Record<Utility, number>>;

/** 설비마다 지금 쓸 수 있는지. 끊겼을 때의 효과는 아직 정하지 않았다. */
export type UtilityStatus = Readonly<Record<Utility, boolean>>;

export function getUtilityStatus(day: number, cutoffDays: UtilityCutoffDays): UtilityStatus {
  return {
    electricity: day < cutoffDays.electricity,
    water: day < cutoffDays.water,
    elevator: day < cutoffDays.elevator,
  };
}
