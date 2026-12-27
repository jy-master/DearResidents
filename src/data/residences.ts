import { APARTMENT_PLAN, type BuildingPlan } from './building-plan';

export type ResidenceTypeId =
  'one-room' | 'semi-basement' | 'apartment' | 'officetel' | 'villa' | 'detached-house';

/** 거주지 형태 정의. */
export interface ResidenceType {
  id: ResidenceTypeId;
  name: string;
  /** 최대 수용 인원. 기획 수치가 정해지기 전에는 null. */
  maxResidents: number | null;
  /** 건물 구조. 아직 고를 수 없는 거주지는 null. */
  plan: BuildingPlan | null;
}

export const RESIDENCE_TYPES: readonly ResidenceType[] = [
  { id: 'one-room', name: '원룸', maxResidents: null, plan: null },
  { id: 'semi-basement', name: '반지하', maxResidents: null, plan: null },
  { id: 'apartment', name: '아파트', maxResidents: null, plan: APARTMENT_PLAN },
  { id: 'officetel', name: '오피스텔', maxResidents: null, plan: null },
  { id: 'villa', name: '빌라', maxResidents: null, plan: null },
  { id: 'detached-house', name: '독채', maxResidents: null, plan: null },
];

/** 처음에는 거주지를 아파트로 고정한다. */
export const STARTING_RESIDENCE_ID: ResidenceTypeId = 'apartment';

export function getBuildingPlan(id: ResidenceTypeId): BuildingPlan {
  const plan = RESIDENCE_TYPES.find((type) => type.id === id)?.plan;
  if (!plan) {
    throw new Error(`건물 구조가 없는 거주지: ${id}`);
  }
  return plan;
}
