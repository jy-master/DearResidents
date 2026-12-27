import type { SlotKind } from '../../data/building-plan';
import { UNIT_PLANS, type SpaceKind, type UnitPlanId } from '../../data/unit-designs';
import type { Building, Slot, Unit } from '../../systems/building';
import type { Point } from '../../systems/routes';

export type { Point };

export interface Size {
  width: number;
  height: number;
}

export interface Rect extends Size {
  x: number;
  y: number;
}

/**
 * 건물 그림의 배치 수치(px, 1배 기준). 1m가 31px쯤이다. 그림의 원본(art/building/)과 같아야 하고,
 * 축소 그림(1/2, 1/3)이 화면 픽셀에 딱 맞도록 놓이는 위치는 모두 6의 배수로 둔다.
 */
export const BUILDING_METRICS = {
  /** 호실, 관리실, 출입구 한 칸. 벽과 바닥 슬래브를 포함하며 칸끼리 틈 없이 붙는다. */
  cell: { width: 372, height: 120 },
  /** 칸 양쪽 벽 두께. 이웃한 칸의 벽과 붙어 두 배로 보인다. */
  sideWall: 4,
  /** 호실 안에서 공간을 나누는 벽. 아래쪽은 사람이 지나가는 문 자리다. */
  partition: 8,
  /** 칸 아래쪽 바닥 슬래브. */
  slab: 10,
  /** 층마다 놓이는 계단 자리와 그 오른쪽 엘리베이터 자리. 층 사이를 오가는 경로가 된다. */
  stairsWidth: 120,
  elevatorWidth: 48,
  /** 건물 좌우 외벽 한쪽. */
  wallWidth: 18,
  /** 외벽 바깥으로 튀어나온 실외기, 홈통, 난간이 차지하는 폭. */
  facadeOverhang: 30,
  roofHeight: 114,
  /** 건물 아래 땅. */
  groundHeight: 132,
  /** 건물과 배경 그림 끝 사이의 하늘과 마당. */
  margin: { x: 198, top: 414 },
  /** 배경 그림이 월드 양옆으로 더 그려진 폭. 넓은 창의 전체 보기에서 보인다. */
  backdropSide: 492,
  /** 사람 그림 한 장. 발이 그림 맨 아래 가운데에 온다. */
  person: { width: 28, height: 58 },
} as const;

/**
 * 칸 안의 세로 기준선(칸 위쪽에서 잰 px). 바닥은 깊이가 있어 뒤에서 앞으로 겹친다.
 * 뒤 그림(벽, 벽에 붙은 가구, 소파와 침대) → 사람 → 앞 그림(낮은 탁자, 식탁 등) 순으로 그린다.
 */
export const DEPTH_LINES = {
  /** 문 위쪽 끝. 칸막이벽은 여기까지만 내려온다. */
  lintel: 30,
  /** 뒷벽과 바닥이 만나는 선. */
  backWall: 82,
  /** 벽에 붙은 가구(냉장고, 싱크대, 옷장, TV장)의 발. */
  furniture: 88,
  /** 소파와 침대의 발. */
  seat: 93,
  /** 걷는 사람의 발. */
  walk: 102,
  /** 앞 그림에 들어가는 가구의 발. 사람을 가린다. */
  front: 108,
  /** 바닥 앞끝이자 슬래브 윗면. */
  floorEdge: 110,
} as const;

/** 평면의 각 공간이 호실 칸 안에서 차지하는 자리(벽 제외, 천장부터 바닥 앞끝까지). */
export function getSpaceRects(planId: UnitPlanId): { kind: SpaceKind; rect: Rect }[] {
  let x: number = BUILDING_METRICS.sideWall;
  return UNIT_PLANS[planId].map(({ kind, width, open }, index) => {
    x += index > 0 && !open ? BUILDING_METRICS.partition : 0;
    const rect = { x, y: 0, width, height: DEPTH_LINES.floorEdge };
    x += width;
    return { kind, rect };
  });
}

const snap = (value: number): number => Math.round(value / 6) * 6;

/** 관리실 칸 안에서 주인공이 서는 자리(발, 칸 안 기준). */
export const GUARD_POSITION: Point = { x: 162, y: DEPTH_LINES.walk };

/** 호실에 있는 사람이나 좀비가 서는 자리(발, 칸 안 기준). 앞줄 탁자를 비켜 거실에 선다. */
export function getOccupantPosition(planId: UnitPlanId): Point {
  const { rect } = getSpaceRects(planId).find(({ kind }) => kind === 'living')!;
  return { x: snap(rect.x + rect.width * 0.7), y: DEPTH_LINES.walk };
}

export interface CellLayout {
  slot: Slot;
  floor: number;
  rect: Rect;
}

export interface BuildingLayout {
  /** 카메라가 볼 수 있는 전체 영역. 배경 그림과 크기가 같다. */
  world: Size;
  roof: Rect;
  cells: readonly CellLayout[];
  stairs: readonly Rect[];
  elevator: readonly Rect[];
  /** 층마다 왼쪽, 오른쪽 순서. */
  walls: readonly { side: 'left' | 'right'; floor: number; rect: Rect }[];
}

export function createBuildingLayout(building: Building): BuildingLayout {
  const { cell, stairsWidth, elevatorWidth, wallWidth, roofHeight, groundHeight, margin } =
    BUILDING_METRICS;
  const coreWidth = stairsWidth + elevatorWidth;
  const width = building.slotsPerFloor * cell.width + coreWidth + wallWidth * 2;
  const floorsHeight = building.floors.length * cell.height;
  const world = {
    width: width + margin.x * 2,
    height: margin.top + roofHeight + floorsHeight + groundHeight,
  };
  const left = margin.x;
  const groundY = world.height - groundHeight;
  const slotsLeft = left + wallWidth;
  const floorY = (floor: number): number => groundY - floor * cell.height;

  return {
    world,
    roof: { x: left, y: groundY - floorsHeight - roofHeight, width, height: roofHeight },
    cells: building.floors.flatMap(({ floor, slots }) =>
      slots.map((slot, index) => ({
        slot,
        floor,
        rect: {
          x: slotsLeft + index * cell.width + (index >= building.coreAfterSlot ? coreWidth : 0),
          y: floorY(floor),
          ...cell,
        },
      })),
    ),
    stairs: building.floors.map(({ floor }) => ({
      x: slotsLeft + building.coreAfterSlot * cell.width,
      y: floorY(floor),
      width: stairsWidth,
      height: cell.height,
    })),
    elevator: building.floors.map(({ floor }) => ({
      x: slotsLeft + building.coreAfterSlot * cell.width + stairsWidth,
      y: floorY(floor),
      width: elevatorWidth,
      height: cell.height,
    })),
    walls: building.floors.flatMap(({ floor }) =>
      (['left', 'right'] as const).map((side) => ({
        side,
        floor,
        rect: {
          x: side === 'left' ? left : left + width - wallWidth,
          y: floorY(floor),
          width: wallWidth,
          height: cell.height,
        },
      })),
    ),
  };
}

export function containsPoint(rect: Rect, x: number, y: number): boolean {
  return x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;
}

/** 화면에서 고를 수 있는 곳. 호실이거나 이름만 있는 공용 공간이다. */
export type Target =
  | { kind: 'unit'; unit: Unit; rect: Rect }
  | { kind: Exclude<SlotKind, 'unit'> | 'stairs' | 'elevator'; unit?: undefined; rect: Rect };

/** 고른 것. 건물 안의 한 곳이거나 사람(좀비)이다. */
export type Selection = Target | { kind: 'character'; id: string; unit?: undefined };

export function findTargetAt(layout: BuildingLayout, x: number, y: number): Target | null {
  const cell = layout.cells.find(({ rect }) => containsPoint(rect, x, y));
  if (cell) {
    const { slot, rect } = cell;
    return slot.unit ? { kind: 'unit', unit: slot.unit, rect } : { kind: slot.kind, rect };
  }
  for (const kind of ['stairs', 'elevator'] as const) {
    const rect = layout[kind].find((candidate) => containsPoint(candidate, x, y));
    if (rect) {
      return { kind, rect };
    }
  }
  return null;
}
