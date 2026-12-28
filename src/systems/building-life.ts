import {
  PHASE_CHANGE_SECONDS,
  ROUTINES,
  SEARCH_SECONDS,
  ZOMBIE_WANDER,
  type HomeActivity,
} from '../data/daily-life';
import type { CharacterKind, Motion } from '../data/motions';
import { Character, type Facing } from './character';
import type { DayPhase } from './day';
import type { Exploration, Homecoming } from './exploration';
import { planRoute, type Leg, type Point, type Room, type RoomId, type WalkMap } from './routes';

/** 지금 하는 일. going은 탐색할 호실로, returning은 자기 방으로 가는 중이다. */
export type Activity = HomeActivity | 'wander' | 'going' | 'searching' | 'returning';

/** 방에서 어떤 일을 하는 자리. */
export interface ActivitySpot {
  activity: Exclude<HomeActivity, 'rest' | 'stroll' | 'clean'>;
  motion: Motion;
  point: Point;
  facing: Facing;
}

export interface RoomSpots {
  /** 처음 나타나는 자리. */
  start: Point;
  activities: readonly ActivitySpot[];
  /** 탐색하는 사람이 뒤지는 자리. */
  search: readonly Point[];
}

/** 건물에 있는 사람이나 좀비. */
export interface Inhabitant {
  id: string;
  kind: CharacterKind;
  /** 그림 이름. */
  look: string;
  /** 자기 방. */
  roomId: RoomId;
}

/** 사람들의 움직임을 정하는 게임 상태. */
export interface LifeState {
  explorations: readonly Exploration[];
  homecomings: readonly Homecoming[];
  /** 깨어서 지내는 때인지, 자는 때인지. */
  routine: DayPhase;
  hasElevator: boolean;
}

export interface BuildingLifeOptions {
  map: WalkMap;
  getSpots: (roomId: RoomId) => RoomSpots;
  getPace: (look: string) => number;
  /** 오가는 사람이 있는 동안 실제 1초에 흐르는 게임 속 시간(분). 걸음을 이 시계에 맞춘다. */
  travelMinutesPerSecond: number;
  /** 0 이상 1 미만. */
  random?: () => number;
}

/** 화면이 읽는 한 사람의 모습. */
export interface LivingCharacter extends Inhabitant {
  readonly body: Character;
  readonly activity: Activity;
  /** 탐색하러 간 호실. */
  readonly tripUnit: number | null;
}

interface Actor extends LivingCharacter {
  pace: number;
  activity: Activity;
  tripUnit: number | null;
  /** 이번 탐색에서 뒤지는 자리의 순서. */
  searchIndex: number;
  /** 자리에 닿으면 시작할 동작. */
  next: { motion: Motion; facing: Facing } | null;
  /** 지금 동작을 이어 갈 시간(초). */
  secondsLeft: number;
  /** 화면 밖에 있어 아직 반영하지 않은 시간(초). */
  lag: number;
}

/** 화면 밖에서 평소 생활을 하는 사람은 이만큼씩 모아서 갱신한다(초). */
const OFFSCREEN_STEP = 0.5;
/** 화면이 멈췄다 돌아왔을 때 한꺼번에 흘려보내는 시간의 한도(초). */
const MAX_STEP = 1;
/** 방 끝의 벽에 몸이 걸치지 않게 두는 거리(px). */
const ROOM_EDGE = 18;
/** 대걸레가 옆방으로 나가지 않게 두는 거리(px). */
const CLEANING_EDGE = 44;
/** 탐색하는 호실 안에서 자리를 옮길 때의 빨리 감는 배수. */
const SEARCH_SPEED = 1.5;

/**
 * 건물 사람들의 움직임. 게임 상태를 읽어 탐색하러 보내고 돌아오게 하며, 할 일이 없으면
 * 자기 방에서 지내는 모습을 고른다. 게임 상태는 바꾸지 않는다.
 */
export class BuildingLife {
  private readonly actors = new Map<string, Actor>();
  private readonly random: () => number;
  private routine: DayPhase | null = null;
  private hasElevator = true;

  constructor(private readonly options: BuildingLifeOptions) {
    this.random = options.random ?? Math.random;
  }

  get characters(): Iterable<LivingCharacter> {
    return this.actors.values();
  }

  find(id: string): LivingCharacter | null {
    return this.actors.get(id) ?? null;
  }

  /** 엘리베이터에 탄 사람이 있으면 지나는 층. */
  get elevatorFloor(): number | null {
    for (const { body } of this.actors.values()) {
      if (body.elevatorFloor !== null) {
        return body.elevatorFloor;
      }
    }
    return null;
  }

  /** 게임 상태가 바뀌면 부른다. 새로 온 사람을 세우고, 탐색하러 보내거나 돌아오게 한다. */
  sync(
    inhabitants: readonly Inhabitant[],
    { explorations, homecomings, routine, hasElevator }: LifeState,
  ): void {
    for (const inhabitant of inhabitants) {
      if (!this.actors.has(inhabitant.id)) {
        this.actors.set(inhabitant.id, this.createActor(inhabitant));
      }
    }
    const isNewRoutine = this.routine !== null && this.routine !== routine;
    this.routine = routine;
    this.hasElevator = hasElevator;
    for (const actor of this.actors.values()) {
      const exploration = explorations.find(({ members }) =>
        members.some(({ id }) => id === actor.id),
      );
      if (exploration) {
        if (actor.tripUnit !== exploration.unitNumber) {
          this.sendOut(actor, exploration);
        }
      } else if (actor.tripUnit !== null) {
        const homecoming = homecomings.find(({ memberId }) => memberId === actor.id);
        this.sendHome(actor, homecoming?.minutesLeft ?? 0);
      } else if (isNewRoutine && actor.kind === 'person' && actor.activity !== 'returning') {
        actor.secondsLeft = Math.min(actor.secondsLeft, this.pick(PHASE_CHANGE_SECONDS));
      }
    }
  }

  /** 화면에 보이지 않는 사람의 평소 생활은 드문드문 갱신한다. */
  update(seconds: number, isVisible: (character: LivingCharacter) => boolean): void {
    for (const actor of this.actors.values()) {
      actor.lag = Math.min(actor.lag + seconds, MAX_STEP);
      const isAway = actor.tripUnit !== null || actor.activity === 'returning';
      if (isAway || actor.lag >= OFFSCREEN_STEP || isVisible(actor)) {
        this.advance(actor, actor.lag);
        actor.lag = 0;
      }
    }
  }

  private createActor(inhabitant: Inhabitant): Actor {
    const { kind, look, roomId } = inhabitant;
    const pace = this.options.getPace(look);
    const { start } = this.options.getSpots(roomId);
    const body = new Character(kind, pace, this.getRoom(roomId), start);
    body.act(kind === 'zombie' ? 'stand' : 'idle');
    return {
      ...inhabitant,
      body,
      pace,
      activity: kind === 'zombie' ? 'wander' : 'rest',
      tripUnit: null,
      searchIndex: 0,
      next: null,
      // 모두 같은 때에 움직이지 않게 어긋나게 한다.
      secondsLeft: this.pick([1, 5]),
      lag: 0,
    };
  }

  private advance(actor: Actor, seconds: number): void {
    const { body } = actor;
    const wasMoving = body.isMoving;
    body.advance(seconds);
    if (body.isMoving) {
      return;
    }
    if (wasMoving) {
      if (actor.next) {
        body.act(actor.next.motion, actor.next.facing);
        actor.next = null;
      }
      if (actor.activity === 'going') {
        actor.activity = 'searching';
      } else if (actor.activity === 'returning') {
        actor.activity = 'rest';
      }
      return;
    }
    actor.secondsLeft -= seconds;
    if (actor.secondsLeft <= 0) {
      if (actor.kind === 'zombie') {
        this.wander(actor);
      } else if (actor.tripUnit !== null) {
        this.searchNext(actor, actor.tripUnit);
      } else {
        this.startRoutine(actor);
      }
    }
  }

  private sendOut(actor: Actor, { unitNumber, members }: Exploration): void {
    actor.activity = 'going';
    actor.tripUnit = unitNumber;
    actor.searchIndex = members.findIndex(({ id }) => id === actor.id);
    const { outMinutes } = members[actor.searchIndex]!;
    this.travel(actor, unitNumber, this.getSearchPoint(actor, unitNumber), outMinutes);
    this.prepare(actor, 'rummage', SEARCH_SECONDS);
  }

  private sendHome(actor: Actor, minutes: number): void {
    actor.activity = 'returning';
    actor.tripUnit = null;
    this.travel(actor, actor.roomId, this.options.getSpots(actor.roomId).start, minutes);
    this.prepare(actor, 'idle', [1, 4]);
  }

  /** 게임 시간으로 minutes가 흐르는 동안 닿도록 걸음을 빨리 감는다. */
  private travel(actor: Actor, roomId: RoomId, point: Point, minutes: number): void {
    const { body } = actor;
    const route = this.planRoute(actor, roomId, point);
    const seconds = Math.max(minutes / this.options.travelMinutesPerSecond, 1);
    body.go(route, Math.max(1, body.getSecondsTo(route) / seconds));
  }

  private planRoute({ body }: Actor, roomId: RoomId, point: Point): Leg[] {
    const room = this.getRoom(roomId);
    return planRoute(this.options.map, body.nextStop, { point, room }, this.hasElevator);
  }

  /** 같이 온 사람과 겹치지 않게 저마다 다른 자리부터 차례로 돌아가며 뒤진다. */
  private getSearchPoint({ searchIndex }: Actor, unitNumber: number): Point {
    const { search } = this.options.getSpots(unitNumber);
    const { x, y } = search[searchIndex % search.length]!;
    const lap = Math.floor(searchIndex / search.length);
    return { x: x + (lap % 2 ? 10 : 0), y };
  }

  private searchNext(actor: Actor, unitNumber: number): void {
    const { search } = this.options.getSpots(unitNumber);
    // 인원이 자리보다 많지 않은 한 모두 같은 칸수만큼 옮겨 가므로 서로 겹치지 않는다.
    actor.searchIndex += search.length > 1 ? 1 : 0;
    this.walkInRoom(actor, this.getSearchPoint(actor, unitNumber), SEARCH_SPEED);
    this.prepare(actor, 'rummage', SEARCH_SECONDS);
  }

  private wander(actor: Actor): void {
    const distance = this.pick(ZOMBIE_WANDER.distance) * (this.random() < 0.5 ? -1 : 1);
    const { left, right } = this.getRoom(actor.roomId);
    const { x } = actor.body;
    // 벽에 막히면 반대쪽으로 돌아선다.
    const isBlocked = x + distance < left + ROOM_EDGE || x + distance > right - ROOM_EDGE;
    this.walkOnFloor(actor, isBlocked ? x - distance : x + distance);
    this.prepare(actor, 'stand', ZOMBIE_WANDER.seconds, actor.body.facing);
  }

  /** 방에서 할 일을 새로 고른다. 걷기 말고는 같은 일을 잇달아 하지 않는다. */
  private startRoutine(actor: Actor): void {
    const routines = ROUTINES[this.routine ?? 'morning'];
    const { activities } = this.options.getSpots(actor.roomId);
    const choices = (Object.keys(routines) as HomeActivity[]).filter(
      (activity) =>
        (activity === 'stroll' || activity !== actor.activity) &&
        (['rest', 'stroll', 'clean'].includes(activity) ||
          activities.some((spot) => spot.activity === activity)),
    );
    const total = choices.reduce((sum, activity) => sum + routines[activity]!.weight, 0);
    let rest = this.random() * total;
    const chosen = choices.find((activity) => (rest -= routines[activity]!.weight) < 0) ?? 'rest';
    const { seconds } = routines[chosen] ?? { seconds: [3, 6] as const };

    actor.activity = chosen;
    const spots = activities.filter(({ activity }) => activity === chosen);
    const spot = spots[Math.floor(this.random() * spots.length)];
    if (spot) {
      this.walkInRoom(actor, spot.point);
      this.prepare(actor, spot.motion, seconds, spot.facing);
      return;
    }
    const { left, right } = this.getRoom(actor.roomId);
    const edge = chosen === 'clean' ? CLEANING_EDGE : 0;
    const x = chosen === 'rest' ? actor.body.x : this.pick([left + edge, right - edge]);
    this.walkOnFloor(actor, x);
    const motion = chosen === 'clean' ? 'clean' : chosen === 'stroll' ? 'stand' : 'idle';
    this.prepare(actor, motion, seconds, chosen === 'rest' ? 1 : actor.body.facing);
  }

  private walkOnFloor(actor: Actor, x: number): void {
    const { left, right, walkY } = this.getRoom(actor.roomId);
    const target = Math.min(right - ROOM_EDGE, Math.max(left + ROOM_EDGE, Math.round(x)));
    this.walkInRoom(actor, { x: target, y: walkY });
  }

  private walkInRoom(actor: Actor, point: Point, speed = 1): void {
    const { body, tripUnit, roomId } = actor;
    body.go(this.planRoute(actor, tripUnit ?? roomId, point), speed);
  }

  /** 자리에 닿으면 할 동작과 이어 갈 시간을 정해 둔다. 이미 그 자리면 바로 시작한다. */
  private prepare(
    actor: Actor,
    motion: Motion,
    seconds: readonly [number, number],
    facing: Facing = 1,
  ): void {
    actor.secondsLeft = this.pick(seconds);
    if (actor.body.isMoving) {
      actor.next = { motion, facing };
    } else {
      actor.next = null;
      actor.body.act(motion, facing);
      if (actor.activity === 'going') {
        actor.activity = 'searching';
      } else if (actor.activity === 'returning') {
        actor.activity = 'rest';
      }
    }
  }

  private pick([min, max]: readonly [number, number]): number {
    return min + this.random() * (max - min);
  }

  private getRoom(roomId: RoomId): Room {
    const room = this.options.map.rooms.get(roomId);
    if (!room) {
      throw new Error(`없는 방: ${roomId}`);
    }
    return room;
  }
}
