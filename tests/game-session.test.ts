import { describe, expect, it } from 'vitest';
import { APARTMENT_PLAN } from '../src/data/building-plan';
import { getBuildingPlan, STARTING_RESIDENCE_ID } from '../src/data/residences';
import { getTemporaryUnitDesign } from '../src/data/temporary-rules';
import { createBuilding, type UnitContent } from '../src/systems/building';
import type { TravelRules } from '../src/systems/exploration';
import { GameSession } from '../src/systems/game-session';

const guard = { id: 'guard', name: '보안요원', homeUnit: null };
const partner = { id: 'partner', name: '동료', homeUnit: null };

interface TestOptions {
  content?: UnitContent;
  morningMinutes?: number;
  /** 없으면 오가는 시간이 들지 않는다. */
  travelRules?: TravelRules;
  startDay?: 0 | 1;
  exploredUnits?: number[];
}

const NO_TRAVEL: TravelRules = {
  baseMinutes: 0,
  stairsMinutesPerFloor: 0,
  elevatorMinutesPerFloor: 0,
};
const TRAVEL: TravelRules = {
  baseMinutes: 5,
  stairsMinutesPerFloor: 10,
  elevatorMinutesPerFloor: 1,
};

const createSession = ({
  content = 'zombie',
  morningMinutes = 300,
  travelRules = NO_TRAVEL,
  startDay,
  exploredUnits,
}: TestOptions = {}) =>
  new GameSession({
    plan: APARTMENT_PLAN,
    getUnitDesign: getTemporaryUnitDesign,
    getUnitContent: () => content,
    startingResidents: [guard, partner],
    getJoiningResident: ({ number }) => ({
      id: `unit-${number}`,
      name: `${number}호`,
      homeUnit: number,
    }),
    explorationRules: { morningMinutes, soloMinutes: 120 },
    travelRules,
    startDay,
    exploredUnits,
    utilityCutoffDays: { electricity: 2, water: 3, elevator: 2 },
  });

describe('건물 생성', () => {
  const building = createBuilding(getBuildingPlan(STARTING_RESIDENCE_ID), getTemporaryUnitDesign);

  it('8층, 총 30호이고 호수가 겹치지 않는다', () => {
    expect(building.floors).toHaveLength(8);
    expect(building.units).toHaveLength(30);
    expect(new Set(building.units.map((unit) => unit.number)).size).toBe(30);
  });

  it('1층은 호실 2개와 관리실, 출입구이고 나머지 층은 호실 4개다', () => {
    const [ground, ...upper] = building.floors;
    expect(ground?.slots.map((slot) => slot.kind).sort()).toEqual([
      'entrance',
      'office',
      'unit',
      'unit',
    ]);
    expect(building.units.filter(({ floor }) => floor === 1).map((u) => u.number)).toEqual([
      101, 102,
    ]);
    for (const { floor, slots } of upper) {
      expect(slots.map((slot) => slot.unit?.number)).toEqual(
        [1, 2, 3, 4].map((order) => floor * 100 + order),
      );
    }
  });

  it('설정값을 바꾸면 층수와 호수가 따라 바뀐다', () => {
    const small = createBuilding(
      {
        floors: 3,
        slotsPerFloor: 2,
        coreAfterSlot: 1,
        specialFloors: {},
      },
      getTemporaryUnitDesign,
    );
    expect(small.units.map((unit) => unit.number)).toEqual([101, 102, 201, 202, 301, 302]);
  });

  it('호실마다 정해진 평면과 인테리어를 가리킨다', () => {
    const design = { planId: 'b', interiorId: '3' } as const;
    const { units } = createBuilding(APARTMENT_PLAN, ({ number }, index) =>
      number === 101 && index === 0 ? design : { planId: 'a', interiorId: '1' },
    );
    expect(units[0]?.design).toEqual(design);
    expect(units[1]?.design).toEqual({ planId: 'a', interiorId: '1' });
  });

  it('칸 수가 맞지 않는 층은 거부한다', () => {
    expect(() =>
      createBuilding(
        { ...APARTMENT_PLAN, specialFloors: { 1: ['office'] } },
        getTemporaryUnitDesign,
      ),
    ).toThrow();
  });
});

describe('호실 탐색', () => {
  it('처음에는 모든 호실이 미확인이고 내용이 드러나지 않는다', () => {
    const session = createSession();
    for (const { number } of session.building.units) {
      expect(session.getUnitView(number)).toEqual({ status: 'unexplored' });
    }
  });

  it('시간이 다 지나야 확인되고, 그 전에는 내용이 드러나지 않는다', () => {
    const session = createSession();
    expect(session.startExploration(502, ['guard'])).toBeNull();
    expect(session.advanceMinutes(119)).toEqual([]);
    const view = session.getUnitView(502);
    expect(view).toMatchObject({ status: 'exploring', exploration: { remainingMinutes: 1 } });
    expect(JSON.stringify(view)).not.toContain('zombie');
    expect(session.advanceMinutes(1)).toEqual([502]);
    expect(session.getUnitView(502)).toEqual({ status: 'explored', content: 'zombie' });
    expect(session.getUnitView(503)).toEqual({ status: 'unexplored' });
  });

  it('여럿이 가면 더 빨리 끝난다', () => {
    const session = createSession();
    expect(session.getExplorationMinutes(1)).toBe(120);
    expect(session.getExplorationMinutes(2)).toBe(60);
    session.startExploration(502, ['guard', 'partner']);
    expect(session.advanceMinutes(60)).toEqual([502]);
  });

  it('나눠서 동시에 탐색할 수 있고, 모두 끝나면 시간이 멈춘다', () => {
    const session = createSession();
    session.startExploration(502, ['guard']);
    session.advanceMinutes(30);
    session.startExploration(503, ['partner']);
    expect(session.advanceMinutes(1000)).toEqual([502, 503]);
    expect(session.remainingMinutes).toBe(300 - 150);
    session.advanceMinutes(50);
    expect(session.remainingMinutes).toBe(150);
  });

  it('나가 있는 사람은 돌아올 때까지 다시 보낼 수 없다', () => {
    const session = createSession();
    session.startExploration(502, ['guard']);
    expect(session.isBusy('guard')).toBe(true);
    expect(session.startExploration(503, ['guard'])).toBe('member-unavailable');
    expect(session.getUnitView(503)).toEqual({ status: 'unexplored' });
    session.advanceMinutes(120);
    expect(session.startExploration(503, ['guard'])).toBeNull();
  });

  it('보낼 수 없는 인원 구성은 거절한다', () => {
    const session = createSession();
    expect(session.startExploration(502, [])).toBe('no-members');
    expect(session.startExploration(502, ['nobody'])).toBe('member-unavailable');
    expect(session.startExploration(502, ['guard', 'guard'])).toBe('member-unavailable');
  });

  it('탐색 중이거나 확인한 호실은 다시 탐색하지 않는다', () => {
    const session = createSession();
    session.startExploration(502, ['guard']);
    expect(session.startExploration(502, ['partner'])).toBe('already-exploring');
    session.advanceMinutes(120);
    expect(session.startExploration(502, ['partner'])).toBe('already-explored');
  });

  it('아침 안에 끝낼 수 없으면 시작하지 않고, 다음 날 아침에 시간이 다시 찬다', () => {
    const session = createSession({ morningMinutes: 150 });
    session.startExploration(101, ['guard']);
    session.advanceMinutes(120);
    expect(session.startExploration(102, ['guard', 'partner'])).toBe('not-enough-time');
    session.advancePhase();
    session.advancePhase();
    expect(session.remainingMinutes).toBe(150);
    expect(session.startExploration(102, ['guard', 'partner'])).toBeNull();
  });

  it('밤에는 탐색할 수 없다', () => {
    const session = createSession();
    session.advancePhase();
    expect(session.startExploration(502, ['guard'])).toBe('not-morning');
  });

  it('생존 입주민이 있던 호실만 확인한 뒤 사람이 합류한다', () => {
    const session = createSession({ content: 'resident' });
    session.startExploration(502, ['guard']);
    expect(session.residents).toEqual([guard, partner]);
    session.advanceMinutes(120);
    expect(session.residents.at(-1)?.homeUnit).toBe(502);
    expect(session.startExploration(503, ['guard', 'partner', 'unit-502'])).toBeNull();

    const zombies = createSession();
    zombies.startExploration(502, ['guard']);
    zombies.advanceMinutes(120);
    expect(zombies.residents).toEqual([guard, partner]);
  });

  it('없는 호실은 오류다', () => {
    expect(() => createSession().startExploration(103, ['guard'])).toThrow();
  });
});

describe('오가는 시간', () => {
  it('도착한 뒤에 뒤지기 시작하고, 돌아올 때까지 시간이 흐른다', () => {
    const session = createSession({ travelRules: TRAVEL });
    expect(session.getTravelMinutes(502, ['guard'])).toBe(9);
    session.startExploration(502, ['guard']);
    expect(session.isTravelling).toBe(true);
    session.advanceMinutes(9);
    expect(session.isTravelling).toBe(false);
    expect(session.advanceMinutes(119)).toEqual([]);
    expect(session.advanceMinutes(1)).toEqual([502]);
    expect(session.homecomings).toHaveLength(1);
    expect(session.advancePhase()).toBe(false);
    session.advanceMinutes(1000);
    expect(session.homecomings).toHaveLength(0);
    expect(session.remainingMinutes).toBe(300 - 9 - 120 - 9);
    expect(session.advancePhase()).toBe(true);
  });

  it('엘리베이터가 멈추면 먼 층일수록 훨씬 오래 걸린다', () => {
    const session = createSession({ travelRules: TRAVEL });
    const getMinutes = () =>
      [102, 201, 801].map((unit) => session.getTravelMinutes(unit, ['guard']));
    expect(getMinutes()).toEqual([5, 6, 12]);
    session.advancePhase();
    session.advancePhase();
    expect(session.utilities.elevator).toBe(false);
    expect(getMinutes()).toEqual([5, 15, 75]);
  });

  it('돌아오는 시간까지 아침 안에 들어야 보낸다', () => {
    const trip = 9 + 120 + 9;
    const session = createSession({ travelRules: TRAVEL, morningMinutes: trip - 1 });
    expect(session.startExploration(502, ['guard'])).toBe('not-enough-time');
    const enough = createSession({ travelRules: TRAVEL, morningMinutes: trip });
    expect(enough.startExploration(502, ['guard'])).toBeNull();
  });

  it('돌아오는 사람은 지금 있는 층에서 바로 다시 보낼 수 있다', () => {
    const session = createSession({ travelRules: TRAVEL });
    session.startExploration(801, ['guard']);
    session.advanceMinutes(12 + 120);
    expect(session.isBusy('guard')).toBe(false);
    expect(session.getTravelMinutes(802, ['guard'])).toBe(5);
    expect(session.startExploration(802, ['guard'])).toBeNull();
    expect(session.homecomings).toHaveLength(0);
  });
});

describe('0일차 밤', () => {
  it('밤이지만 탐색할 수 있고, 넘기면 1일차 아침이다', () => {
    const session = createSession({ startDay: 0 });
    expect([session.day, session.phase, session.isExplorationTime]).toEqual([0, 'night', true]);
    expect(session.startExploration(101, ['guard'])).toBeNull();
    session.advanceMinutes(120);
    session.advancePhase();
    expect([session.day, session.phase]).toEqual([1, 'morning']);
    expect(session.remainingMinutes).toBe(300);
    session.advancePhase();
    expect(session.isExplorationTime).toBe(false);
  });

  it('확인한 호실을 정해 시작하면 그 집의 입주민도 함께한다', () => {
    const session = createSession({ content: 'resident', exploredUnits: [101] });
    expect(session.getUnitView(101)).toEqual({ status: 'explored', content: 'resident' });
    expect(session.residents.at(-1)?.homeUnit).toBe(101);
    expect(session.remainingMinutes).toBe(300);
  });
});

describe('하루 흐름', () => {
  it('1일차 아침 → 1일차 밤 → 2일차 아침', () => {
    const session = createSession();
    expect([session.day, session.phase]).toEqual([1, 'morning']);
    session.advancePhase();
    expect([session.day, session.phase]).toEqual([1, 'night']);
    session.advancePhase();
    expect([session.day, session.phase]).toEqual([2, 'morning']);
  });

  it('탐색하러 나간 사람이 있으면 단계를 넘기지 않는다', () => {
    const session = createSession();
    session.startExploration(502, ['guard']);
    expect(session.advancePhase()).toBe(false);
    expect(session.phase).toBe('morning');
    session.advanceMinutes(120);
    expect(session.advancePhase()).toBe(true);
    expect(session.phase).toBe('night');
  });

  it('설비는 정한 날부터 쓸 수 없다', () => {
    const session = createSession();
    const nextDay = (): void => {
      session.advancePhase();
      session.advancePhase();
    };
    expect(session.utilities).toEqual({ electricity: true, water: true, elevator: true });
    nextDay();
    expect(session.utilities).toEqual({ electricity: false, water: true, elevator: false });
    nextDay();
    expect(session.utilities).toEqual({ electricity: false, water: false, elevator: false });
  });
});
