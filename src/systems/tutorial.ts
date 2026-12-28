export const TUTORIAL_STEP_IDS = [
  'zoom-out',
  'zoom-in',
  'select-first',
  'explore-first',
  'watch-first',
  'assign',
  'explore-second',
  'watch-second',
  'finish',
] as const;

export type TutorialStepId = (typeof TUTORIAL_STEP_IDS)[number];

/** 단계를 넘길지 정하는 데 보는 화면과 게임의 상태. */
export interface TutorialState {
  isOverview: boolean;
  /** 기본 배율 이상으로 가까이 보고 있는지. */
  isCloseUp: boolean;
  selectedUnit: number | null;
  teamSize: number;
  exploringUnits: readonly number[];
  exploredUnits: readonly number[];
  /** 나가 있는 사람 없이 모두 자기 방에 있는지. */
  isEveryoneHome: boolean;
}

export interface TutorialOptions {
  units: { first: number; second: number };
  teamSize: number;
}

/** 탐색을 보낼 수 없는 이유. */
export type TutorialBlock =
  { reason: 'other-unit'; unitNumber: number } | { reason: 'not-yet' | 'team-size' };

/**
 * 0일차 튜토리얼의 진행. 플레이어가 안내한 일을 실제로 해야 다음 단계로 넘어간다.
 * 마지막 단계는 1일차로 넘기면 끝난다.
 */
export class Tutorial {
  private index = 0;

  constructor(private readonly options: TutorialOptions) {}

  get step(): TutorialStepId {
    return TUTORIAL_STEP_IDS[this.index]!;
  }

  /** 1부터 세는 지금 단계. */
  get stepNumber(): number {
    return this.index + 1;
  }

  /** 지금 눌러야 하는 호실. */
  get targetUnit(): number | null {
    const { first, second } = this.options.units;
    switch (this.step) {
      case 'select-first':
      case 'explore-first':
        return first;
      case 'assign':
      case 'explore-second':
        return second;
      default:
        return null;
    }
  }

  /** 1일차로 넘길 수 있는지. */
  get canFinish(): boolean {
    return this.step === 'finish';
  }

  /** 할 일을 마쳤으면 다음 단계로 넘기고 true를 돌려준다. */
  update(state: TutorialState): boolean {
    const before = this.index;
    while (this.step !== 'finish' && this.isDone(state)) {
      this.index += 1;
    }
    // 두 사람을 골랐다가 다시 빼거나 다른 곳을 누르면 고르는 안내로 돌아간다.
    if (
      this.step === 'explore-second' &&
      !this.isAssigned(state) &&
      !this.isSent(state, 'second')
    ) {
      this.index = TUTORIAL_STEP_IDS.indexOf('assign');
    }
    return this.index !== before;
  }

  /** 안내한 탐색만 보낼 수 있다. 보낼 수 있으면 null. */
  getBlock(unitNumber: number, teamSize: number): TutorialBlock | null {
    const { targetUnit } = this;
    if (targetUnit === null) {
      return { reason: 'not-yet' };
    }
    if (unitNumber !== targetUnit) {
      return { reason: 'other-unit', unitNumber: targetUnit };
    }
    const isTeamStep = targetUnit === this.options.units.second;
    return isTeamStep && teamSize < this.options.teamSize ? { reason: 'team-size' } : null;
  }

  private isDone(state: TutorialState): boolean {
    const { first, second } = this.options.units;
    switch (this.step) {
      case 'zoom-out':
        return state.isOverview;
      case 'zoom-in':
        return state.isCloseUp;
      case 'select-first':
        return state.selectedUnit === first || this.isSent(state, 'first');
      case 'explore-first':
        return this.isSent(state, 'first');
      case 'watch-first':
        return state.exploredUnits.includes(first);
      case 'assign':
        return this.isAssigned(state) || this.isSent(state, 'second');
      case 'explore-second':
        return this.isSent(state, 'second');
      case 'watch-second':
        return state.exploredUnits.includes(second) && state.isEveryoneHome;
      case 'finish':
        return false;
    }
  }

  private isAssigned({ selectedUnit, teamSize }: TutorialState): boolean {
    return selectedUnit === this.options.units.second && teamSize >= this.options.teamSize;
  }

  private isSent(state: TutorialState, which: 'first' | 'second'): boolean {
    const unit = this.options.units[which];
    return state.exploringUnits.includes(unit) || state.exploredUnits.includes(unit);
  }
}
