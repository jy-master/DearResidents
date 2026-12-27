/*
 * 호실 내부 설계. 호실은 평면(공간 구성)과 인테리어를 id로 가리킨다.
 * 그림의 원본은 art/building/에 있다. 평면이나 인테리어를 바꾸면 그림도 다시 만들어야 한다.
 */

export type SpaceKind = 'veranda' | 'living' | 'kitchen' | 'bathroom' | 'room';

/** 호실 안의 공간 하나. */
export interface Space {
  kind: SpaceKind;
  /** 벽을 뺀 안쪽 폭(px). 한 평면의 합은 호실 칸에 맞아야 한다(ui/building/layout.ts). */
  width: number;
  /** 왼쪽 공간과 벽 없이 이어진다. */
  open?: true;
}

/** 평면 유형. 왼쪽부터 놓이는 공간. */
export const UNIT_PLANS: Readonly<Record<'a' | 'b', readonly Space[]>> = {
  a: [
    { kind: 'veranda', width: 22 },
    { kind: 'living', width: 108 },
    { kind: 'kitchen', width: 98, open: true },
    { kind: 'bathroom', width: 42 },
    { kind: 'room', width: 70 },
  ],
  b: [
    { kind: 'room', width: 86 },
    { kind: 'living', width: 114 },
    { kind: 'kitchen', width: 100, open: true },
    { kind: 'bathroom', width: 48 },
  ],
};

/**
 * 인테리어 변형: 1 가족, 2 어르신, 3 자취생, 4 신혼, 5 아이 있는 집, 6 비상 물자를 쌓은 집.
 */
export const INTERIOR_IDS = ['1', '2', '3', '4', '5', '6'] as const;

export type UnitPlanId = keyof typeof UNIT_PLANS;
export type InteriorId = (typeof INTERIOR_IDS)[number];

export const UNIT_PLAN_IDS = Object.keys(UNIT_PLANS) as UnitPlanId[];

/** 호실 하나의 생김새. */
export interface UnitDesign {
  planId: UnitPlanId;
  interiorId: InteriorId;
}
