import type { UtilityCutoffDays } from '../systems/utilities';

/** 설비가 끊기는 첫날(일차). 엘리베이터와 전기는 15일차, 물은 22일차부터 쓸 수 없다. */
export const UTILITY_CUTOFF_DAYS: UtilityCutoffDays = {
  elevator: 15,
  electricity: 15,
  water: 22,
};
