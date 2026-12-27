import type { BuildingPlan } from '../data/building-plan';
import {
  createBuilding,
  type Building,
  type GetUnitDesign,
  type Unit,
  type UnitContent,
} from './building';
import { createDaySystem, type DayPhase } from './day';
import { ExplorationSystem, type Exploration, type ExplorationRules } from './exploration';
import type { Resident } from './residents';
import { getUtilityStatus, type UtilityCutoffDays, type UtilityStatus } from './utilities';

/** 플레이어가 아는 호실 상황. 미확인 호실의 내용은 여기로 새어 나오지 않는다. */
export type UnitView =
  | { status: 'unexplored' }
  | { status: 'exploring'; exploration: Exploration }
  | { status: 'explored'; content: UnitContent };

/** 탐색을 시작할 수 없는 이유. */
export type ExploreBlock =
  | 'not-morning'
  | 'already-explored'
  | 'already-exploring'
  | 'no-members'
  | 'member-unavailable'
  | 'not-enough-time';

export interface GameSessionOptions {
  plan: BuildingPlan;
  getUnitDesign: GetUnitDesign;
  /** 호실 내용을 정하는 규칙. index는 1층부터 센 호실 순서다. */
  getUnitContent: (unit: Unit, index: number) => UnitContent;
  /** 처음부터 함께하는 사람. */
  startingResidents: readonly Resident[];
  /** 생존 입주민이 있는 호실을 확인했을 때 합류할 사람. 합류하지 않으면 null. */
  getJoiningResident: (unit: Unit) => Resident | null;
  explorationRules: ExplorationRules;
  utilityCutoffDays: UtilityCutoffDays;
}

/** 한 판의 게임 상태. 화면은 이 상태를 읽어 그리고, 행동은 메서드로만 한다. */
export class GameSession {
  readonly building: Building;
  private readonly options: GameSessionOptions;
  private readonly daySystem = createDaySystem();
  private readonly explorationSystem: ExplorationSystem;
  private readonly contents: ReadonlyMap<Unit['number'], { unit: Unit; content: UnitContent }>;
  private readonly explored = new Set<Unit['number']>();
  private readonly joined: Resident[];

  constructor(options: GameSessionOptions) {
    this.options = options;
    this.building = createBuilding(options.plan, options.getUnitDesign);
    this.explorationSystem = new ExplorationSystem(options.explorationRules);
    this.joined = [...options.startingResidents];
    this.contents = new Map(
      this.building.units.map((unit, index) => [
        unit.number,
        { unit, content: options.getUnitContent(unit, index) },
      ]),
    );
  }

  get day(): number {
    return this.daySystem.currentDay;
  }

  get phase(): DayPhase {
    return this.daySystem.phase;
  }

  /** 오늘 전기, 수도, 엘리베이터를 쓸 수 있는지. */
  get utilities(): UtilityStatus {
    return getUtilityStatus(this.day, this.options.utilityCutoffDays);
  }

  /** 함께하는 사람들. 합류한 순서다. */
  get residents(): readonly Resident[] {
    return this.joined;
  }

  get explorations(): readonly Exploration[] {
    return this.explorationSystem.explorations;
  }

  /** 오늘 아침에 남은 시간(게임 속 분). */
  get remainingMinutes(): number {
    return this.explorationSystem.remainingMinutes;
  }

  /** 탐색하러 나가 있는지. */
  isBusy(residentId: Resident['id']): boolean {
    return this.explorationSystem.isBusy(residentId);
  }

  getUnitView(unitNumber: Unit['number']): UnitView {
    const { content } = this.getEntry(unitNumber);
    if (this.explored.has(unitNumber)) {
      return { status: 'explored', content };
    }
    const exploration = this.explorationSystem.find(unitNumber);
    return exploration ? { status: 'exploring', exploration } : { status: 'unexplored' };
  }

  /** 그 인원이 호실 하나를 탐색하는 데 걸리는 시간(게임 속 분). */
  getExplorationMinutes(memberCount: number): number {
    return this.explorationSystem.getMinutes(memberCount);
  }

  /** 탐색을 시작할 수 있으면 null, 없으면 이유를 돌려준다. */
  getExploreBlock(
    unitNumber: Unit['number'],
    memberIds: readonly Resident['id'][],
  ): ExploreBlock | null {
    const { status } = this.getUnitView(unitNumber);
    if (status === 'explored') {
      return 'already-explored';
    }
    if (status === 'exploring') {
      return 'already-exploring';
    }
    if (this.phase !== 'morning') {
      return 'not-morning';
    }
    if (memberIds.length === 0) {
      return 'no-members';
    }
    const isAvailable = (id: Resident['id']): boolean =>
      this.joined.some((resident) => resident.id === id) && !this.isBusy(id);
    if (new Set(memberIds).size !== memberIds.length || !memberIds.every(isAvailable)) {
      return 'member-unavailable';
    }
    return this.getExplorationMinutes(memberIds.length) > this.remainingMinutes
      ? 'not-enough-time'
      : null;
  }

  /** 아침 행동: 사람을 보내 호실을 탐색한다. 할 수 없으면 아무것도 바꾸지 않고 이유를 돌려준다. */
  startExploration(
    unitNumber: Unit['number'],
    memberIds: readonly Resident['id'][],
  ): ExploreBlock | null {
    const block = this.getExploreBlock(unitNumber, memberIds);
    if (!block) {
      this.explorationSystem.start(unitNumber, memberIds);
    }
    return block;
  }

  /** 탐색 중인 시간을 흘려보내고, 그사이 확인이 끝난 호수를 돌려준다. */
  advanceMinutes(minutes: number): readonly Unit['number'][] {
    return this.explorationSystem.advance(minutes).map(({ unitNumber }) => {
      this.explored.add(unitNumber);
      const { unit, content } = this.getEntry(unitNumber);
      const resident = content === 'resident' ? this.options.getJoiningResident(unit) : null;
      if (resident) {
        this.joined.push(resident);
      }
      return unitNumber;
    });
  }

  /** 탐색하러 나간 사람이 있으면 단계를 넘길 수 없다. */
  get canAdvancePhase(): boolean {
    return this.explorations.length === 0;
  }

  /** 다음 단계로 넘긴다. 넘길 수 없으면 아무것도 바꾸지 않고 false를 돌려준다. */
  advancePhase(): boolean {
    if (!this.canAdvancePhase) {
      return false;
    }
    this.daySystem.advancePhase();
    if (this.phase === 'morning') {
      this.explorationSystem.startMorning();
    }
    return true;
  }

  private getEntry(unitNumber: Unit['number']): { unit: Unit; content: UnitContent } {
    const entry = this.contents.get(unitNumber);
    if (!entry) {
      throw new Error(`없는 호실: ${unitNumber}호`);
    }
    return entry;
  }
}
