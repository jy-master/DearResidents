import type { InteriorId, UnitDesign } from '../../data/unit-designs';
import type { ActivitySpot, RoomSpots } from '../../systems/building-life';
import type { Point, Room, RoomId, StairFloor, WalkMap } from '../../systems/routes';
import {
  BUILDING_METRICS,
  DEPTH_LINES,
  getOccupantPosition,
  getSpaceRects,
  GUARD_POSITION,
  type BuildingLayout,
  type Rect,
} from './layout';

/*
 * 건물 그림 위에서 사람이 다니는 길과 가구를 쓰는 자리. 모두 그림(art/building/)의 가구 위치에서
 * 나온 값이라 그림을 바꾸면 함께 고쳐야 한다. 명세는 art/building/MOTION.md와 LAYERS.md에 있다.
 */

/** 문 앞에 선 발의 높이. */
const DOOR_Y = 86;
/** 뒷벽 가구를 마주 보고 서는 높이. */
const FURNITURE_Y = 92;
/** 탐색하는 사람이 뒤지는 자리의 높이. 소파 앞에서도 가구에 묻히지 않는다. */
const SEARCH_Y = 96;

/** 계단 칸 안의 좌표. 앞 계단은 오른쪽 위로, 뒤 계단은 계단참에서 왼쪽 위로 오른다. */
export const STAIR_POINTS = {
  door: { x: 17, y: DOOR_Y },
  /** 계단 칸 바로 오른쪽 엘리베이터 칸의 문 앞. */
  elevator: { x: BUILDING_METRICS.stairsWidth + 21, y: 90 },
  up: { x: 40, y: 104 },
  /** 뒤 계단이 이 층에 닿는 곳. */
  down: { x: 38, y: 110 },
  landing: { front: { x: 96, y: 50 }, turn: { x: 104, y: 50 }, back: { x: 94, y: 44 } },
} as const;

/** 거실, 주방, 방 안의 가구 자리. x는 그 공간 그림의 기준점에서 잰 값이다(rooms.js). */
interface Furniture {
  /** 소파나 의자에 앉는 자리(거실). 없으면 잠자리에 걸터앉는다. */
  seat?: Point;
  /** 화분에 물을 주는 자리(거실). */
  plant?: Point;
  /** 눕는 자리(방). */
  bed: Point;
  /** 싱크대가 현관문 쪽, 냉장고가 안쪽에 있다. */
  isSwapped?: true;
}

const FURNITURE: Readonly<Record<InteriorId, Furniture>> = {
  1: { seat: { x: 44, y: 96 }, plant: { x: 77, y: 93 }, bed: { x: 31, y: 86 } },
  2: { bed: { x: 32, y: 96 }, isSwapped: true },
  3: { seat: { x: 26, y: 95 }, bed: { x: 36, y: 96 } },
  4: { seat: { x: 32, y: 96 }, bed: { x: 33, y: 86 } },
  5: { bed: { x: 26, y: 82 }, isSwapped: true },
  6: { bed: { x: 41, y: 96 } },
};

const OFFICE_SPOTS: { activities: ActivitySpot[]; search: Point[] } = {
  activities: [
    { activity: 'eat', motion: 'sit', point: { x: 69, y: 95 }, facing: 1 },
    { activity: 'cook', motion: 'cook', point: { x: 200, y: FURNITURE_Y }, facing: 1 },
    { activity: 'tidy', motion: 'rummage', point: { x: 160, y: FURNITURE_Y }, facing: 1 },
    { activity: 'tidy', motion: 'rummage', point: { x: 110, y: FURNITURE_Y }, facing: 1 },
    { activity: 'sleep', motion: 'lie', point: { x: 319, y: 85 }, facing: 1 },
  ],
  search: [],
};

/** 호실 칸 안에서 가구를 쓰는 자리(발, 칸 왼쪽 위 기준). */
export function getUnitSpots({ planId, interiorId }: UnitDesign): RoomSpots {
  const { width: cellWidth } = BUILDING_METRICS.cell;
  const spaces = new Map(getSpaceRects(planId).map(({ kind, rect }) => [kind, rect]));
  const living = spaces.get('living')!;
  // 그림에서 거실 가구는 폭 108의 가운데에, 주방 가구는 폭 98의 오른쪽에 맞춰 놓인다.
  const livingX = living.x + Math.floor((living.width - 108) / 2);
  const kitchen = getKitchenX(planId);
  const room = spaces.get('room')!;
  const bathroom = spaces.get('bathroom')!;
  const { seat, plant, bed, isSwapped } = FURNITURE[interiorId];

  const bedPoint = { x: room.x + bed.x, y: bed.y };
  const sinkX = kitchen + (isSwapped ? 34 : 57);
  const fridge = { x: kitchen + (isSwapped ? 86 : 44), y: FURNITURE_Y };
  const activities: ActivitySpot[] = [
    { activity: 'cook', motion: 'cook', point: { x: sinkX + 16, y: FURNITURE_Y }, facing: 1 },
    { activity: 'tidy', motion: 'rummage', point: fridge, facing: 1 },
    { activity: 'sleep', motion: 'lie', point: bedPoint, facing: 1 },
    {
      activity: 'eat',
      motion: 'sit',
      point: seat ? { x: livingX + seat.x, y: seat.y } : { x: bedPoint.x, y: bed.y + 3 },
      facing: 1,
    },
  ];
  if (plant) {
    const point = { x: livingX + plant.x, y: plant.y };
    activities.push({ activity: 'water', motion: 'water', point, facing: 1 });
  }
  const search = [
    livingX + 24,
    sinkX + 20,
    livingX + 88,
    room.x + Math.round(room.width * 0.45),
    fridge.x,
    livingX + 56,
    bathroom.x + 24,
  ].map((x) => ({ x: Math.min(x, cellWidth), y: SEARCH_Y }));
  return { start: getOccupantPosition(planId), activities, search };
}

function getKitchenX(planId: UnitDesign['planId']): number {
  const { rect } = getSpaceRects(planId).find(({ kind }) => kind === 'kitchen')!;
  return rect.x + rect.width - 98;
}

const shift = (rect: Rect, { x, y }: Point): Point => ({ x: rect.x + x, y: rect.y + y });

export function createWalkMap(layout: BuildingLayout): WalkMap {
  const rooms = new Map<RoomId, Room>();
  for (const { slot, floor, rect } of layout.cells) {
    const id = slot.unit?.number ?? (slot.kind as 'office' | 'entrance');
    rooms.set(id, {
      id,
      floor,
      left: rect.x,
      right: rect.x + rect.width,
      walkY: rect.y + DEPTH_LINES.walk,
      // 현관문은 주방 왼쪽 끝에 있다.
      door: slot.unit
        ? shift(rect, { x: getKitchenX(slot.unit.design.planId) + 21, y: DOOR_Y })
        : null,
    });
  }
  const { door, elevator, up, down, landing } = STAIR_POINTS;
  const stairs = layout.stairs.map((rect): StairFloor => ({
    walkY: rect.y + DEPTH_LINES.walk,
    door: shift(rect, door),
    elevator: shift(rect, elevator),
    up: shift(rect, up),
    down: shift(rect, down),
    landing: {
      front: shift(rect, landing.front),
      turn: shift(rect, landing.turn),
      back: shift(rect, landing.back),
    },
  }));
  return { rooms, stairs };
}

/** 칸마다 가구를 쓰는 자리를 건물 전체 좌표로 돌려준다. */
export function createSpotFinder(layout: BuildingLayout): (roomId: RoomId) => RoomSpots {
  const spots = new Map(
    layout.cells.map(({ slot, rect }): [RoomId, RoomSpots] => {
      const { start, activities, search } = slot.unit
        ? getUnitSpots(slot.unit.design)
        : { start: GUARD_POSITION, ...OFFICE_SPOTS };
      return [
        slot.unit?.number ?? (slot.kind as 'office' | 'entrance'),
        {
          start: shift(rect, start),
          activities: activities.map((spot) => ({ ...spot, point: shift(rect, spot.point) })),
          search: search.map((point) => shift(rect, point)),
        },
      ];
    }),
  );
  return (roomId) => spots.get(roomId)!;
}
