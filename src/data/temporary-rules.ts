import type { UnitContent, UnitPosition } from '../systems/building';
import type { TripRules } from '../systems/building-life';
import type { ExplorationRules } from '../systems/exploration';
import type { Resident } from '../systems/residents';
import { INTERIOR_IDS, UNIT_PLAN_IDS, type UnitDesign } from './unit-designs';

/*
 * 임시 값 모음 (오너 결정 필요).
 * 기획에서 정하지 않은 규칙을 화면 확인용으로만 채워 둔 곳이다. 정해지면 이 파일에서 뺀다.
 */

/**
 * 임시: 아침 시간은 8시간, 한 명이 호실 하나를 탐색하면 2시간. 인원수로 나눈 만큼 빨리 끝난다
 * (systems/exploration.ts). 위험이나 부상은 아직 없다.
 */
export const TEMP_EXPLORATION_RULES: ExplorationRules = {
  morningMinutes: 8 * 60,
  soloMinutes: 2 * 60,
};

/** 임시: 탐색이 진행되는 동안 실제 1초에 흐르는 게임 속 시간(분). */
export const TEMP_MINUTES_PER_SECOND = 20;

/**
 * 임시: 탐색하러 오가는 데는 게임 시간이 들지 않는다. 가는 동안 시계가 멈추고, 모두 도착하면
 * 위의 탐색 시간이 흐른다. 화면에서는 먼 길일수록 빨리 걸어 12초쯤에 닿되 4배를 넘지 않는다.
 */
export const TEMP_TRIP_RULES: TripRules = { targetSeconds: 12, minSpeed: 1.5, maxSpeed: 4 };

/** 임시: 처음에는 보안요원 혼자다. */
export const TEMP_STARTING_RESIDENTS: readonly Resident[] = [
  { id: 'guard', name: '보안요원', homeUnit: null },
];

/** 임시: 확인한 호실의 생존 입주민은 한 명이며 바로 합류해 다음 탐색부터 보낼 수 있다. */
export function getTemporaryJoiningResident({ number }: UnitPosition): Resident {
  return { id: `unit-${number}`, name: `${number}호 입주민`, homeUnit: number };
}

const TEMP_CONTENT_CYCLE: readonly UnitContent[] = ['resident', 'zombie', 'empty'];

/** 임시: 세 가지 그림을 모두 볼 수 있게 차례로 돌려 채운다. 확률이나 생성 규칙이 아니다. */
export function getTemporaryUnitContent(_unit: UnitPosition, index: number): UnitContent {
  return TEMP_CONTENT_CYCLE[index % TEMP_CONTENT_CYCLE.length]!;
}

/**
 * 임시: 같은 줄은 위아래로 같은 평면을 쓴다. 인테리어는 위아래와 양옆이 겹치지 않게 돌려 쓴다.
 */
export function getTemporaryUnitDesign({ number, floor }: UnitPosition): UnitDesign {
  const order = number % 100;
  return {
    planId: UNIT_PLAN_IDS[(order - 1) % UNIT_PLAN_IDS.length]!,
    interiorId: INTERIOR_IDS[(floor * 5 + order * 2 + (order > 2 ? 1 : 0)) % INTERIOR_IDS.length]!,
  };
}
