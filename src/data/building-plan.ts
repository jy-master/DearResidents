/** 층의 한 칸에 들어가는 공간. */
export type SlotKind = 'unit' | 'office' | 'entrance';

/** 건물 구조 설정. 층수와 호수를 바꾸려면 이 값만 고치면 된다. */
export interface BuildingPlan {
  floors: number;
  /** 한 층의 칸 수. 따로 적지 않은 층은 모든 칸이 호실이다. */
  slotsPerFloor: number;
  /** 왼쪽에서 이만큼의 칸을 지나 계단과 엘리베이터 자리가 온다. */
  coreAfterSlot: number;
  /** 구성이 다른 층(왼쪽부터). 칸 수는 slotsPerFloor와 같아야 한다. */
  specialFloors: Readonly<Partial<Record<number, readonly SlotKind[]>>>;
}

/** 8층, 층당 4호. 1층은 관리실과 출입구가 두 칸을 써서 호실이 2개다(총 30호). */
export const APARTMENT_PLAN: BuildingPlan = {
  floors: 8,
  slotsPerFloor: 4,
  coreAfterSlot: 2,
  specialFloors: {
    1: ['unit', 'office', 'entrance', 'unit'],
  },
};
