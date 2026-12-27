export interface Resident {
  id: string;
  name: string;
  /** 사는 호실. 관리실에 있는 보안요원은 null. */
  homeUnit: number | null;
}

/** 거주지 인원 관리. */
export interface ResidentSystem {
  readonly residents: readonly Resident[];
  /** 거주지의 최대 수용 인원. */
  readonly capacity: number;
  /** 리더 권한으로 인원을 내보낸다. */
  expel(residentId: Resident['id']): void;
}
