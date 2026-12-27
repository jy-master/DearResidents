import type { Resident } from './residents';

/** 팀을 꾸려 외부로 보내는 파밍. */
export interface ScavengingSystem {
  dispatchTeam(memberIds: readonly Resident['id'][]): void;
}
