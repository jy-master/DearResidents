export interface Resident {
  id: string;
  name: string;
}

/** 거주지 인원 관리. */
export interface ResidentSystem {
  readonly residents: readonly Resident[];
  /** 거주지의 최대 수용 인원. */
  readonly capacity: number;
  /** 리더 권한으로 인원을 내보낸다. */
  expel(residentId: Resident['id']): void;
}
