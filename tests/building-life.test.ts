import { describe, expect, it } from 'vitest';
import { APARTMENT_PLAN } from '../src/data/building-plan';
import { getMotion, getPace } from '../src/data/motions';
import { getTemporaryUnitDesign, TEMP_TRAVEL_RULES } from '../src/data/temporary-rules';
import { INTERIOR_IDS, UNIT_PLAN_IDS } from '../src/data/unit-designs';
import { createBuilding } from '../src/systems/building';
import { BuildingLife, type Inhabitant, type LifeState } from '../src/systems/building-life';
import { Character } from '../src/systems/character';
import { getTravelMinutes, type Exploration, type Homecoming } from '../src/systems/exploration';
import { planRoute, type Leg, type RoomId } from '../src/systems/routes';
import { BUILDING_METRICS, createBuildingLayout, getSpaceRects } from '../src/ui/building/layout';
import { getOccupantLook } from '../src/ui/building/looks';
import { createSpotFinder, createWalkMap, getUnitSpots } from '../src/ui/building/walk-map';

const building = createBuilding(APARTMENT_PLAN, getTemporaryUnitDesign);
const layout = createBuildingLayout(building);
const map = createWalkMap(layout);
const getSpots = createSpotFinder(layout);
const FRAME = 1 / 60;

/** 같은 순서로 나오는 난수. */
const createRandom = (seed = 1) => {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
};

const route = (from: RoomId, to: RoomId, hasElevator = false): Leg[] => {
  const start = map.rooms.get(from)!;
  return planRoute(
    map,
    { point: getSpots(from).start, at: { floor: start.floor, room: start } },
    { point: getSpots(to).start, room: map.rooms.get(to)! },
    hasElevator,
  );
};
const kinds = (legs: Leg[]): string[] =>
  legs.map(({ kind }) => kind).filter((kind) => kind !== 'walk');

const guard: Inhabitant = { id: 'guard', kind: 'person', look: 'guard', roomId: 'office' };
const zombie: Inhabitant = { id: 'zombie-502', kind: 'zombie', look: 'zombie-1', roomId: 502 };
const AT_HOME: LifeState = {
  explorations: [],
  homecomings: [],
  routine: 'morning',
  hasElevator: false,
};
const MINUTES_PER_SECOND = 2.5;
const createLife = (seed?: number) =>
  new BuildingLife({
    map,
    getSpots,
    getPace,
    travelMinutesPerSecond: MINUTES_PER_SECOND,
    random: createRandom(seed),
  });
/** 조건이 될 때까지 흘려보내고 걸린 시간을 돌려준다. */
const runUntil = (life: BuildingLife, isDone: () => boolean, limit = 60): number => {
  let seconds = 0;
  while (!isDone()) {
    life.update(FRAME, () => true);
    seconds += FRAME;
    if (seconds > limit) {
      throw new Error('시간 안에 끝나지 않았습니다');
    }
  }
  return seconds;
};

describe('건물 안의 길', () => {
  it('관리실에서 위층 호실로는 계단을 층마다 두 번씩 오르고 현관문으로 들어간다', () => {
    expect(kinds(route('office', 302))).toEqual(['up', 'up', 'up', 'up', 'passage']);
    expect(kinds(route(302, 'office'))).toEqual(['passage', 'down', 'down', 'down', 'down']);
  });

  it('같은 층의 호실끼리는 복도로 바로 지나간다', () => {
    expect(kinds(route(501, 504))).toEqual(['passage']);
    expect(kinds(route(504, 101))).toEqual([
      'passage',
      ...Array<string>(8).fill('down'),
      'passage',
    ]);
  });

  it('어느 방에서 어느 방으로든 목적지에서 끝나고, 보이는 길이 다른 호실을 지나지 않는다', () => {
    const ids: RoomId[] = ['office', ...building.units.map(({ number }) => number)];
    for (const from of ids) {
      for (const to of ids.filter((id) => id !== from)) {
        const legs = route(from, to);
        expect(legs.at(-1)?.to).toEqual(getSpots(to).start);
        expect(legs.at(-1)?.at.room?.id).toBe(to);
        for (const { at } of legs) {
          expect([from, to, undefined]).toContain(at.room?.id);
        }
      }
    }
  });

  it('계단은 그림의 비탈과 같은 기울기로 오르내린다', () => {
    let last = getSpots('office').start;
    for (const { kind, to } of route('office', 204)) {
      if (kind === 'up') {
        expect(Math.abs((to.y - last.y) / (to.x - last.x))).toBeCloseTo(6 / 6.2, 1);
      }
      last = to;
    }
  });

  it('엘리베이터가 되면 다른 층으로는 엘리베이터로 한 번에 간다', () => {
    expect(kinds(route('office', 802, true))).toEqual(['elevator', 'passage']);
    expect(kinds(route(504, 101, true))).toEqual(['passage', 'elevator', 'passage']);
    expect(kinds(route(501, 504, true))).toEqual(['passage']);
  });

  it('계단참에서 길을 바꾸면 그 자리에서 이어 간다', () => {
    const climbing = route('office', 302);
    const landing = climbing.find(({ at }) => at.isLanding)!;
    const back = planRoute(
      map,
      { point: landing.to, at: landing.at },
      { point: getSpots('office').start, room: map.rooms.get('office')! },
      false,
    );
    expect(kinds(back)).toEqual(['down']);
  });
});

describe('걷기', () => {
  it('동작 한 장에 한 걸음 폭만큼만 나아가고, 가는 쪽을 본다', () => {
    const room = map.rooms.get(502)!;
    const y = room.walkY;
    const body = new Character('person', 5, room, { x: room.left + 200, y });
    body.go([{ kind: 'walk', to: { x: room.left + 100, y }, at: { floor: 5, room } }]);
    expect(body.facing).toBe(-1);
    const { fps } = getMotion('person', 'walk');
    let last = body.x;
    for (let i = 0; i < 60; i += 1) {
      body.advance(1 / fps);
      expect(last - body.x).toBeLessThanOrEqual(5.001);
      last = body.x;
    }
    expect(body.x).toBe(room.left + 100);
    expect(body.isMoving).toBe(false);
  });
});

describe('평소 생활', () => {
  it('할 일이 없는 사람은 자기 방에서만 지내고 여러 가지 일을 한다', () => {
    const life = createLife();
    const resident: Inhabitant = {
      id: 'unit-101',
      kind: 'person',
      look: getOccupantLook(101, 'resident'),
      roomId: 101,
    };
    life.sync([guard, resident], AT_HOME);
    const seen = new Set<string>();
    for (let i = 0; i < 60 * 600; i += 1) {
      life.update(FRAME, () => true);
      for (const { body, roomId, activity } of life.characters) {
        const { left, right } = map.rooms.get(roomId)!;
        expect(body.x).toBeGreaterThan(left);
        expect(body.x).toBeLessThan(right);
        seen.add(activity);
      }
    }
    expect([...seen]).toEqual(
      expect.arrayContaining(['rest', 'stroll', 'cook', 'eat', 'clean', 'tidy']),
    );
    expect(seen).not.toContain('sleep');
  });

  it('밤이 되면 잠자리에 눕고 아침이 되면 일어난다', () => {
    const life = createLife();
    life.sync([guard], AT_HOME);
    life.sync([guard], { ...AT_HOME, routine: 'night' });
    const { body } = life.find('guard')!;
    runUntil(life, () => body.motion === 'lie');
    life.sync([guard], AT_HOME);
    runUntil(life, () => body.motion !== 'lie', 6);
  });

  it('좀비는 자기 호실 안에서만 서성인다', () => {
    const life = createLife();
    life.sync([zombie], AT_HOME);
    const { left, right } = map.rooms.get(502)!;
    const { body } = life.find('zombie-502')!;
    const xs = new Set<number>();
    for (let i = 0; i < 60 * 300; i += 1) {
      life.update(FRAME, () => true);
      expect(body.x).toBeGreaterThan(left);
      expect(body.x).toBeLessThan(right);
      xs.add(Math.round(body.x));
    }
    expect(xs.size).toBeGreaterThan(20);
  });

  it('화면 밖에서는 모아서 갱신한다', () => {
    const life = createLife();
    life.sync([guard], AT_HOME);
    const { body } = life.find('guard')!;
    let changes = 0;
    let last = '';
    for (let i = 0; i < 600; i += 1) {
      life.update(FRAME, () => false);
      const state = `${body.x},${body.motion},${body.frame}`;
      changes += state === last ? 0 : 1;
      last = state;
    }
    expect(changes).toBeLessThanOrEqual(21);
  });
});

describe('탐색하러 오가기', () => {
  const travel = (from: number, to: number, hasElevator: boolean): number =>
    getTravelMinutes(TEMP_TRAVEL_RULES, from, to, hasElevator);
  const send = (
    unitNumber: number,
    ids: string[],
    minutes: number,
  ): { explorations: Exploration[] } => ({
    explorations: [
      {
        unitNumber,
        members: ids.map((id) => ({ id, outMinutes: minutes, backMinutes: minutes })),
        travelMinutesLeft: minutes,
        totalMinutes: 120,
        remainingMinutes: 120,
      },
    ],
  });
  const comeHome = (unitNumber: number, minutes: number): { homecomings: Homecoming[] } => ({
    homecomings: [{ memberId: 'guard', unitNumber, totalMinutes: minutes, minutesLeft: minutes }],
  });

  it.each([
    { name: '엘리베이터', hasElevator: true },
    { name: '계단', hasElevator: false },
  ])('$name로 가서 뒤지고 돌아오는 걸음이 게임 시간과 맞는다', ({ hasElevator }) => {
    const life = createLife();
    const minutes = travel(1, 8, hasElevator);
    const guardState = () => life.find('guard')!;
    const state = { ...AT_HOME, hasElevator };
    life.sync([guard], state);
    life.sync([guard], { ...state, ...send(804, ['guard'], minutes) });
    expect(guardState().activity).toBe('going');
    const out = runUntil(life, () => guardState().activity === 'searching');
    expect(Math.abs(out - minutes / MINUTES_PER_SECOND)).toBeLessThan(1.5);
    expect(guardState().body.at.room?.id).toBe(804);
    expect(guardState().body.motion).toBe('rummage');

    life.sync([guard], { ...state, ...comeHome(804, minutes) });
    expect(guardState().activity).toBe('returning');
    const back = runUntil(life, () => guardState().activity !== 'returning');
    expect(Math.abs(back - minutes / MINUTES_PER_SECOND)).toBeLessThan(1.5);
    expect(guardState().body.at.room?.id).toBe('office');
  });

  it('엘리베이터를 타는 동안 지나는 층을 알려 준다', () => {
    const life = createLife();
    const state = { ...AT_HOME, hasElevator: true };
    life.sync([guard], state);
    expect(life.elevatorFloor).toBeNull();
    life.sync([guard], { ...state, ...send(501, ['guard'], travel(1, 5, true)) });
    const floors: number[] = [];
    runUntil(life, () => {
      const floor = life.elevatorFloor;
      if (floor !== null && floors.at(-1) !== floor) {
        floors.push(floor);
      }
      return life.find('guard')!.activity === 'searching';
    });
    expect(floors).toEqual([1, 2, 3, 4, 5]);
    expect(life.elevatorFloor).toBeNull();
  });

  it('돌아오던 사람을 다시 보내면 관리실에 들르지 않고 바로 간다', () => {
    const life = createLife();
    life.sync([guard], AT_HOME);
    life.sync([guard], { ...AT_HOME, ...send(601, ['guard'], 48) });
    runUntil(life, () => life.find('guard')!.activity === 'searching');
    life.sync([guard], { ...AT_HOME, ...comeHome(601, 48) });
    const { body } = life.find('guard')!;
    runUntil(life, () => body.at.isLanding === true);
    const floors = new Set<number>();
    life.sync([guard], { ...AT_HOME, ...send(602, ['guard'], 16) });
    runUntil(life, () => {
      floors.add(body.at.floor);
      return life.find('guard')!.activity === 'searching';
    });
    expect(body.at.room?.id).toBe(602);
    expect(Math.min(...floors)).toBeGreaterThanOrEqual(5);
  });

  it('여럿이 가면 서로 다른 자리를 뒤진다', () => {
    const team = [101, 402, 703].map((number): Inhabitant => ({
      id: `unit-${number}`,
      kind: 'person',
      look: getOccupantLook(number, 'resident'),
      roomId: number,
    }));
    const people = [guard, ...team];
    const ids = people.map(({ id }) => id);
    const life = createLife();
    life.sync(people, AT_HOME);
    life.sync(people, { ...AT_HOME, ...send(302, ids, 40) });
    const everyone = () => [...life.characters];
    runUntil(life, () => everyone().every(({ activity }) => activity === 'searching'));
    expect(new Set(everyone().map(({ body }) => Math.round(body.x))).size).toBe(4);
    for (let i = 0; i < 1200; i += 1) {
      life.update(FRAME, () => true);
    }
    expect(everyone().every(({ body }) => body.at.room?.id === 302)).toBe(true);
  });
});

describe('가구를 쓰는 자리', () => {
  const designs = UNIT_PLAN_IDS.flatMap((planId) =>
    INTERIOR_IDS.map((interiorId) => ({ planId, interiorId })),
  );

  it.each(designs)('$planId 평면 인테리어 $interiorId: 자리가 알맞은 공간 안에 있다', (design) => {
    const { activities, search } = getUnitSpots(design);
    const spaces = getSpaceRects(design.planId);
    const isIn = (x: number, kind: string): boolean =>
      spaces.some(({ kind: k, rect }) => k === kind && x >= rect.x && x <= rect.x + rect.width);
    const find = (activity: string) => activities.find((spot) => spot.activity === activity);
    expect(isIn(find('cook')!.point.x, 'kitchen')).toBe(true);
    expect(isIn(find('sleep')!.point.x, 'room')).toBe(true);
    expect(find('eat')).toBeDefined();
    expect(search.length).toBeGreaterThanOrEqual(5);
    for (const { x, y } of [...search, ...activities.map(({ point }) => point)]) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(BUILDING_METRICS.cell.width);
      expect(y).toBeLessThanOrEqual(BUILDING_METRICS.cell.height - BUILDING_METRICS.slab);
    }
  });
});
