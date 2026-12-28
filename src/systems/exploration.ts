import type { Unit } from './building';
import type { Resident } from './residents';

/** 탐색에 드는 시간 규칙(게임 속 분). */
export interface ExplorationRules {
  /** 아침 한 번에 쓸 수 있는 시간. */
  morningMinutes: number;
  /** 한 명이 호실 하나를 탐색하는 데 걸리는 시간. */
  soloMinutes: number;
}

/** 건물 안에서 오가는 데 드는 시간 규칙(게임 속 분). */
export interface TravelRules {
  /** 층과 상관없이 문을 나서 복도를 지나는 시간. */
  baseMinutes: number;
  /** 계단으로 한 층을 오르내리는 시간. */
  stairsMinutesPerFloor: number;
  /** 엘리베이터로 한 층을 지나는 시간. */
  elevatorMinutesPerFloor: number;
}

/** 탐색하러 가는 한 사람. */
export interface ExplorationMember {
  id: Resident['id'];
  /** 지금 있는 곳에서 그 호실까지. */
  outMinutes: number;
  /** 그 호실에서 자기 방까지. */
  backMinutes: number;
}

/** 진행 중인 탐색 하나. 모두 모이면 뒤지기 시작한다. */
export interface Exploration {
  readonly unitNumber: Unit['number'];
  readonly members: readonly ExplorationMember[];
  /** 마지막 사람이 닿을 때까지 남은 시간. 0이면 뒤지는 중이다. */
  readonly travelMinutesLeft: number;
  /** 뒤지는 데 드는 시간과 남은 시간. */
  readonly totalMinutes: number;
  readonly remainingMinutes: number;
}

/** 탐색을 마치고 자기 방으로 돌아가는 사람. */
export interface Homecoming {
  readonly memberId: Resident['id'];
  readonly unitNumber: Unit['number'];
  readonly totalMinutes: number;
  readonly minutesLeft: number;
}

/** 여럿이 나눠 하면 그만큼 빨리 끝난다. */
export function getExplorationMinutes(soloMinutes: number, memberCount: number): number {
  return Math.ceil(soloMinutes / memberCount);
}

export function getTravelMinutes(
  rules: TravelRules,
  fromFloor: number,
  toFloor: number,
  hasElevator: boolean,
): number {
  const perFloor = hasElevator ? rules.elevatorMinutesPerFloor : rules.stairsMinutesPerFloor;
  return rules.baseMinutes + Math.abs(toFloor - fromFloor) * perFloor;
}

/**
 * 아침 시간과 진행 중인 탐색. 시간은 나가 있는 사람이 있는 동안(가고, 뒤지고, 돌아오는 동안)에만 흐른다.
 * 돌아오는 것까지 아침 안에 끝낼 수 있는 탐색만 시작하므로 시간이 모자라 중단되는 일은 없다.
 */
export class ExplorationSystem {
  private readonly rules: ExplorationRules;
  private ongoing: Exploration[] = [];
  private returning: Homecoming[] = [];
  private minutesLeft: number;

  constructor(rules: ExplorationRules) {
    this.rules = rules;
    this.minutesLeft = rules.morningMinutes;
  }

  get explorations(): readonly Exploration[] {
    return this.ongoing;
  }

  get homecomings(): readonly Homecoming[] {
    return this.returning;
  }

  get remainingMinutes(): number {
    return this.minutesLeft;
  }

  getMinutes(memberCount: number): number {
    return getExplorationMinutes(this.rules.soloMinutes, memberCount);
  }

  /** 가서 뒤지고 모두 돌아올 때까지 걸리는 시간. */
  getTripMinutes(members: readonly ExplorationMember[]): number {
    return (
      Math.max(...members.map(({ outMinutes }) => outMinutes)) +
      this.getMinutes(members.length) +
      Math.max(...members.map(({ backMinutes }) => backMinutes))
    );
  }

  find(unitNumber: Unit['number']): Exploration | null {
    return this.ongoing.find((exploration) => exploration.unitNumber === unitNumber) ?? null;
  }

  isBusy(residentId: Resident['id']): boolean {
    return this.ongoing.some(({ members }) => members.some(({ id }) => id === residentId));
  }

  /** 돌아오던 사람은 그대로 발길을 돌린다. */
  start(unitNumber: Unit['number'], members: readonly ExplorationMember[]): void {
    const totalMinutes = this.getMinutes(members.length);
    this.returning = this.returning.filter(
      ({ memberId }) => !members.some(({ id }) => id === memberId),
    );
    this.ongoing.push({
      unitNumber,
      members: [...members],
      travelMinutesLeft: Math.max(...members.map(({ outMinutes }) => outMinutes)),
      totalMinutes,
      remainingMinutes: totalMinutes,
    });
  }

  /** 시간을 흘려보내고, 그사이 끝난 탐색을 끝난 순서대로 돌려준다. */
  advance(minutes: number): readonly Exploration[] {
    const finished: Exploration[] = [];
    let rest = minutes;
    while (rest > 0 && (this.ongoing.length > 0 || this.returning.length > 0)) {
      // 마지막 사람이 돌아오면 시간도 멈추도록, 가장 먼저 일어날 일까지만 나아간다.
      const step = Math.min(
        rest,
        ...this.ongoing.map((item) => item.travelMinutesLeft || item.remainingMinutes),
        ...this.returning.map((item) => item.minutesLeft),
      );
      rest -= step;
      this.minutesLeft -= step;
      this.returning = this.returning
        .map((item) => ({ ...item, minutesLeft: item.minutesLeft - step }))
        .filter((item) => item.minutesLeft > 0);
      const moved = this.ongoing.map((item) =>
        item.travelMinutesLeft > 0
          ? { ...item, travelMinutesLeft: item.travelMinutesLeft - step }
          : { ...item, remainingMinutes: item.remainingMinutes - step },
      );
      this.ongoing = moved.filter((item) => item.remainingMinutes > 0);
      for (const item of moved.filter(({ remainingMinutes }) => remainingMinutes <= 0)) {
        finished.push(item);
        this.sendHome(item);
      }
    }
    return finished;
  }

  startMorning(): void {
    this.minutesLeft = this.rules.morningMinutes;
  }

  private sendHome({ unitNumber, members }: Exploration): void {
    for (const { id, backMinutes } of members) {
      if (backMinutes > 0) {
        this.returning.push({
          memberId: id,
          unitNumber,
          totalMinutes: backMinutes,
          minutesLeft: backMinutes,
        });
      }
    }
  }
}
