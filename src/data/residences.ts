export type ResidenceTypeId =
  'one-room' | 'semi-basement' | 'apartment' | 'officetel' | 'villa' | 'detached-house';

/** 거주지 형태 정의. */
export interface ResidenceType {
  id: ResidenceTypeId;
  name: string;
  /** 최대 수용 인원. 기획 수치가 정해지기 전에는 null. */
  maxResidents: number | null;
}

/** 플레이어가 거점으로 삼는 실제 거주지 한 곳. */
export interface Residence {
  typeId: ResidenceTypeId;
  floor: number;
  /** 호수 */
  unit: number;
}

export const RESIDENCE_TYPES: readonly ResidenceType[] = [
  { id: 'one-room', name: '원룸', maxResidents: null },
  { id: 'semi-basement', name: '반지하', maxResidents: null },
  { id: 'apartment', name: '아파트', maxResidents: null },
  { id: 'officetel', name: '오피스텔', maxResidents: null },
  { id: 'villa', name: '빌라', maxResidents: null },
  { id: 'detached-house', name: '독채', maxResidents: null },
];
