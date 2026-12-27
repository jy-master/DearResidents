import type { Unit } from './building';
import type { Resident } from './residents';

/** 탐색에 드는 시간 규칙(게임 속 분). */
export interface ExplorationRules {
  /** 아침 한 번에 쓸 수 있는 시간. */
  morningMinutes: number;
  /** 한 명이 호실 하나를 탐색하는 데 걸리는 시간. */
  soloMinutes: number;
}

/** 진행 중인 탐색 하나. */
export interface Exploration {
  readonly unitNumber: Unit['number'];
  readonly memberIds: readonly Resident['id'][];
  readonly totalMinutes: number;
  readonly remainingMinutes: number;
}

/** 여럿이 나눠 하면 그만큼 빨리 끝난다. */
export function getExplorationMinutes(soloMinutes: number, memberCount: number): number {
  return Math.ceil(soloMinutes / memberCount);
}

/**
 * 아침 시간과 진행 중인 탐색. 시간은 탐색이 진행되는 동안에만 흐른다.
 * 아침 안에 끝낼 수 있는 탐색만 시작하므로 시간이 모자라 중단되는 일은 없다.
 */
export class ExplorationSystem {
  private readonly rules: ExplorationRules;
  private ongoing: Exploration[] = [];
  private minutesLeft: number;

  constructor(rules: ExplorationRules) {
    this.rules = rules;
    this.minutesLeft = rules.morningMinutes;
  }

  get explorations(): readonly Exploration[] {
    return this.ongoing;
  }

  get remainingMinutes(): number {
    return this.minutesLeft;
  }

  getMinutes(memberCount: number): number {
    return getExplorationMinutes(this.rules.soloMinutes, memberCount);
  }

  find(unitNumber: Unit['number']): Exploration | null {
    return this.ongoing.find((exploration) => exploration.unitNumber === unitNumber) ?? null;
  }

  isBusy(residentId: Resident['id']): boolean {
    return this.ongoing.some(({ memberIds }) => memberIds.includes(residentId));
  }

  start(unitNumber: Unit['number'], memberIds: readonly Resident['id'][]): void {
    const totalMinutes = this.getMinutes(memberIds.length);
    this.ongoing.push({
      unitNumber,
      memberIds: [...memberIds],
      totalMinutes,
      remainingMinutes: totalMinutes,
    });
  }

  /** 시간을 흘려보내고, 그사이 끝난 탐색을 끝난 순서대로 돌려준다. */
  advance(minutes: number): readonly Exploration[] {
    const finished: Exploration[] = [];
    let rest = minutes;
    while (rest > 0 && this.ongoing.length > 0) {
      // 마지막 탐색이 끝나면 시간도 멈추도록, 가장 먼저 끝날 탐색까지만 나아간다.
      const step = Math.min(rest, ...this.ongoing.map((item) => item.remainingMinutes));
      rest -= step;
      this.minutesLeft -= step;
      const moved = this.ongoing.map((item) => ({
        ...item,
        remainingMinutes: item.remainingMinutes - step,
      }));
      finished.push(...moved.filter((item) => item.remainingMinutes <= 0));
      this.ongoing = moved.filter((item) => item.remainingMinutes > 0);
    }
    return finished;
  }

  startMorning(): void {
    this.minutesLeft = this.rules.morningMinutes;
  }
}
