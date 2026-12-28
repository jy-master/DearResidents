/*
 * 건물 안에서 걷는 길. 호실은 뒷벽의 현관문으로 드나들고, 문 뒤의 복도(보이지 않음)를 지나
 * 계단실 문으로 나와 엘리베이터를 타거나, 엘리베이터가 멈췄으면 계단을 오르내린다. 좌표는 건물 전체
 * 기준 px다.
 */

export interface Point {
  x: number;
  y: number;
}

export type RoomId = number | 'office' | 'entrance';

/** 사람이 머물 수 있는 칸. */
export interface Room {
  id: RoomId;
  floor: number;
  /** 걸어 다닐 수 있는 가로 범위. */
  left: number;
  right: number;
  /** 걷는 발의 높이. */
  walkY: number;
  /** 복도로 나가는 문 앞. 관리실처럼 계단실과 바로 이어진 칸은 null이다. */
  door: Point | null;
}

/** 한 층의 계단실. */
export interface StairFloor {
  walkY: number;
  /** 복도로 나가는 문 앞. */
  door: Point;
  /** 엘리베이터 문 앞. */
  elevator: Point;
  /** 위로 가는 계단의 첫 단. */
  up: Point;
  /** 아래층에서 올라와 닿는 곳. */
  down: Point;
  /** 위층과의 사이 계단참: 앞 계단 끝, 도는 곳, 뒤 계단 첫 단. */
  landing: { front: Point; turn: Point; back: Point };
}

export interface WalkMap {
  rooms: ReadonlyMap<RoomId, Room>;
  /** 1층부터. */
  stairs: readonly StairFloor[];
}

/** 지금 있는 곳. room이 null이면 계단실이고, isLanding이면 floor층과 위층 사이의 계단참이다. */
export interface Location {
  floor: number;
  room: Room | null;
  isLanding?: boolean;
}

/**
 * 한 번에 곧게 가는 길. passage는 문을 지나 복도로 사라졌다가 다른 문으로 나오고, elevator는
 * 엘리베이터에 타서 다른 층에서 내린다.
 */
export interface Leg {
  kind: 'walk' | 'up' | 'down' | 'passage' | 'elevator';
  to: Point;
  /** 다 갔을 때 있는 곳. */
  at: Location;
}

/** 가구 앞이나 문에서 걷는 줄로 비스듬히 나오는 거리. */
const SLANT = 12;

/** 걷는 줄로 나와서 가로로 걷고, 끝에서 목적지로 들어선다. */
function walkAlong(from: Point, to: Point, walkY: number, at: Location): Leg[] {
  const distance = Math.abs(to.x - from.x);
  const direction = Math.sign(to.x - from.x);
  const points =
    distance > SLANT * 2
      ? [
          { x: from.x + (from.y === walkY ? 0 : SLANT * direction), y: walkY },
          { x: to.x - (to.y === walkY ? 0 : SLANT * direction), y: walkY },
          to,
        ]
      : [to];
  let last = from;
  return points.flatMap((point): Leg[] => {
    const isSame = point.x === last.x && point.y === last.y;
    last = point;
    return isSame ? [] : [{ kind: 'walk', to: point, at }];
  });
}

/** 계단실에서 목적 층의 계단실까지. */
function climb(map: WalkMap, from: Location, floor: number): Leg[] {
  const legs: Leg[] = [];
  const stairsAt = (level: number): StairFloor => {
    const stairs = map.stairs[level - 1];
    if (!stairs) {
      throw new Error(`없는 층: ${level}층`);
    }
    return stairs;
  };
  const lobby = (level: number): Location => ({ floor: level, room: null });
  const goUpFromLanding = (level: number): void => {
    const { landing } = stairsAt(level);
    legs.push(
      { kind: 'walk', to: landing.back, at: { ...lobby(level), isLanding: true } },
      { kind: 'up', to: stairsAt(level + 1).down, at: lobby(level + 1) },
    );
  };
  const goDownFromLanding = (level: number): void => {
    const { landing, up } = stairsAt(level);
    legs.push(
      { kind: 'walk', to: landing.front, at: { ...lobby(level), isLanding: true } },
      { kind: 'down', to: up, at: lobby(level) },
    );
  };

  let level = from.floor;
  if (from.isLanding) {
    if (floor > level) {
      goUpFromLanding(level);
      level += 1;
    } else {
      goDownFromLanding(level);
    }
  }
  while (level < floor) {
    const { up, landing } = stairsAt(level);
    const at = { ...lobby(level), isLanding: true };
    legs.push(
      { kind: 'walk', to: up, at: lobby(level) },
      { kind: 'up', to: landing.front, at },
      { kind: 'walk', to: landing.turn, at },
    );
    goUpFromLanding(level);
    level += 1;
  }
  while (level > floor) {
    const { landing } = stairsAt(level - 1);
    const at = { ...lobby(level - 1), isLanding: true };
    legs.push(
      { kind: 'walk', to: stairsAt(level).down, at: lobby(level) },
      { kind: 'down', to: landing.back, at },
      { kind: 'walk', to: landing.turn, at },
    );
    goDownFromLanding(level - 1);
    level -= 1;
  }
  return legs;
}

/** 지금 있는 곳에서 방 안의 한 자리까지 가는 길. */
export function planRoute(
  map: WalkMap,
  from: { point: Point; at: Location },
  to: { point: Point; room: Room },
  hasElevator: boolean,
): Leg[] {
  const { room } = to;
  const inRoom: Location = { floor: room.floor, room };
  const start = from.at.room;
  if (start?.id === room.id) {
    return walkAlong(from.point, to.point, room.walkY, inRoom);
  }

  const legs: Leg[] = [];
  let { point, at } = from;
  const add = (...added: Leg[]): void => {
    legs.push(...added);
    const last = legs.at(-1);
    if (last) {
      point = last.to;
      at = last.at;
    }
  };

  if (start?.door) {
    add(...walkAlong(point, start.door, start.walkY, at));
    if (room.door && start.floor === room.floor) {
      add({ kind: 'passage', to: room.door, at: inRoom });
      add(...walkAlong(point, to.point, room.walkY, inRoom));
      return legs;
    }
    add({
      kind: 'passage',
      to: map.stairs[start.floor - 1]!.door,
      at: { floor: start.floor, room: null },
    });
  } else if (start) {
    // 계단실과 이어진 칸은 걷는 줄로 그대로 나간다.
    const stairs = map.stairs[start.floor - 1]!;
    const isRide = hasElevator && start.floor !== room.floor;
    const exit = start.floor === room.floor ? stairs.door : isRide ? stairs.elevator : stairs.up;
    add(...walkAlong(point, exit, start.walkY, { floor: start.floor, room: null }));
  }

  if (hasElevator && !at.isLanding && at.floor !== room.floor) {
    const { elevator, walkY } = map.stairs[at.floor - 1]!;
    add(...walkAlong(point, elevator, walkY, at));
    const arrival = map.stairs[room.floor - 1]!.elevator;
    add({ kind: 'elevator', to: arrival, at: { floor: room.floor, room: null } });
  } else {
    add(...climb(map, at, room.floor));
  }

  if (room.door) {
    const { door, walkY } = map.stairs[room.floor - 1]!;
    add(...walkAlong(point, door, walkY, at));
    add({ kind: 'passage', to: room.door, at: inRoom });
  }
  add(...walkAlong(point, to.point, room.walkY, inRoom));
  return legs;
}
