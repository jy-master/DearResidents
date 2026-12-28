import { getMotion, type CharacterKind, type Motion } from '../data/motions';
import type { Leg, Location, Point, Room } from './routes';

/** 문을 열고 들어가 사라지는 시간, 복도를 지나는 시간, 나타나는 시간(초). */
const PASSAGE = { out: 0.3, hidden: 0.5, in: 0.3 };
/** 엘리베이터를 기다리고 문이 여닫히는 시간과, 한 층을 지나는 시간(초). */
const ELEVATOR = { wait: 1, perFloor: 0.5 };
/** 계단 동작 한 장에 비탈을 따라 나아가는 거리: 가로 1.55, 세로 1.5(MOTION.md). */
const STAIR_STRIDE = Math.hypot(1.55, 1.5);

/** 1 오른쪽, -1 왼쪽. */
export type Facing = 1 | -1;

/**
 * 건물 안의 한 사람 또는 좀비. 길을 받으면 걷기 동작 한 장마다 한 걸음 폭만큼 나아가고,
 * 멈추면 정해 준 동작을 그 자리에서 되풀이한다.
 */
export class Character {
  x: number;
  y: number;
  facing: Facing = 1;
  /** 0 안 보임(복도), 1 다 보임. */
  opacity = 1;
  private location: Location;
  private legs: Leg[] = [];
  private speed = 1;
  private currentMotion: Motion = 'idle';
  private currentFrame = 0;
  /** 다음 장까지 쌓인 시간(초). 문을 지날 때는 지나온 시간이다. */
  private clock = 0;

  constructor(
    readonly kind: CharacterKind,
    /** 걷기 한 장에 나아가는 거리(px). */
    private readonly pace: number,
    room: Room,
    point: Point,
  ) {
    this.x = point.x;
    this.y = point.y;
    this.location = { floor: room.floor, room };
  }

  /** 타고 있는 엘리베이터가 지나는 층. 타고 있지 않으면 null이다. */
  get elevatorFloor(): number | null {
    const [leg] = this.legs;
    if (leg?.kind !== 'elevator' || this.clock < PASSAGE.out) {
      return null;
    }
    const from = this.location.floor;
    const hidden = getHiddenSeconds(from, leg);
    const progress = Math.min(1, (this.clock - PASSAGE.out) / hidden);
    return Math.round(from + (leg.at.floor - from) * progress);
  }

  /** 지금 있는 곳. 걷는 중이면 마지막으로 지나온 곳이다. */
  get at(): Location {
    return this.location;
  }

  get motion(): Motion {
    return this.currentMotion;
  }

  get frame(): number {
    return this.currentFrame;
  }

  get isMoving(): boolean {
    return this.legs.length > 0;
  }

  /** 새 길을 시작할 수 있는 곳. 걷는 중이면 지금 가는 곧은 길의 끝이다. */
  get nextStop(): { point: Point; at: Location } {
    const [leg] = this.legs;
    return leg
      ? { point: leg.to, at: leg.at }
      : { point: { x: this.x, y: this.y }, at: this.location };
  }

  /** 지금 가던 길을 마치고 route까지 다 가는 데 원래 속도로 걸리는 시간(초). */
  getSecondsTo(route: readonly Leg[]): number {
    return getRouteSeconds(
      this,
      this.location.floor,
      [...this.legs.slice(0, 1), ...route],
      this.pace,
    );
  }

  /** nextStop부터 이어지는 길을 간다. speed는 빨리 감는 배수다. */
  go(route: readonly Leg[], speed = 1): void {
    const isMoving = this.isMoving;
    this.legs = [...this.legs.slice(0, 1), ...route];
    this.speed = speed;
    if (!isMoving) {
      this.clock = 0;
      this.startLeg();
    }
  }

  /** 멈춰 선 자리에서 동작을 되풀이한다. 앞모습과 뒷모습 동작은 방향을 주지 않는다. */
  act(motion: Motion, facing: Facing = 1): void {
    this.setMotion(motion);
    this.clock = 0;
    this.facing = facing;
  }

  /** 시간을 흘려보낸다. 여러 장을 건너뛸 만큼 긴 시간도 된다. */
  advance(seconds: number): void {
    this.clock += this.isMoving ? seconds * this.speed : seconds;
    for (;;) {
      const [leg] = this.legs;
      if (leg && isHiddenLeg(leg)) {
        if (!this.pass(leg)) {
          return;
        }
      } else {
        if (this.clock < this.frameSeconds) {
          return;
        }
        this.clock -= this.frameSeconds;
        this.currentFrame =
          (this.currentFrame + 1) % getMotion(this.kind, this.currentMotion).frames;
        this.step();
      }
    }
  }

  private get frameSeconds(): number {
    return 1 / getMotion(this.kind, this.currentMotion).fps;
  }

  /** 문이나 엘리베이터로 사라졌다가 나오는 중이면 false. 다 지나면 다음 길로 넘어간다. */
  private pass(leg: Leg): boolean {
    const appearAt = PASSAGE.out + getHiddenSeconds(this.location.floor, leg);
    const end = appearAt + PASSAGE.in;
    if (this.clock >= end) {
      this.clock -= end;
      this.opacity = 1;
      this.finishLeg(leg);
      return true;
    }
    if (this.clock < appearAt) {
      this.opacity = Math.max(0, 1 - this.clock / PASSAGE.out);
    } else {
      this.x = leg.to.x;
      this.y = leg.to.y;
      if (leg.kind === 'passage') {
        this.location = leg.at;
      }
      this.setMotion('idle');
      this.opacity = Math.max(0, 1 - (end - this.clock) / PASSAGE.in);
    }
    return false;
  }

  private step(): void {
    const [leg] = this.legs;
    if (!leg) {
      return;
    }
    const stride = leg.kind === 'walk' ? this.pace : STAIR_STRIDE;
    const [dx, dy] = [leg.to.x - this.x, leg.to.y - this.y];
    const distance = Math.hypot(dx, dy);
    if (distance <= stride + 0.01) {
      this.finishLeg(leg);
    } else {
      this.x += (dx / distance) * stride;
      this.y += (dy / distance) * stride;
    }
  }

  private finishLeg(leg: Leg): void {
    this.x = leg.to.x;
    this.y = leg.to.y;
    this.location = leg.at;
    this.legs.shift();
    this.startLeg();
  }

  private startLeg(): void {
    const [leg] = this.legs;
    if (!leg) {
      return;
    }
    if (leg.kind === 'passage' || leg.kind === 'elevator') {
      // 문을 열고 들어가는 그림이 없어 뒷모습으로 대신한다.
      this.setMotion('rummage');
      this.facing = 1;
      return;
    }
    this.setMotion(leg.kind);
    const dx = leg.to.x - this.x;
    if (Math.abs(dx) > 0.5) {
      this.facing = dx > 0 ? 1 : -1;
    }
  }

  /** 같은 동작이 이어지면 걸음이 끊기지 않게 장 번호를 그대로 둔다. */
  private setMotion(motion: Motion): void {
    if (this.currentMotion !== motion) {
      this.currentMotion = motion;
      this.currentFrame = 0;
    }
  }
}

/** 문이나 엘리베이터로 들어가 보이지 않는 길인지. */
function isHiddenLeg({ kind }: Leg): boolean {
  return kind === 'passage' || kind === 'elevator';
}

function getHiddenSeconds(fromFloor: number, { kind, at }: Leg): number {
  return kind === 'elevator'
    ? ELEVATOR.wait + Math.abs(at.floor - fromFloor) * ELEVATOR.perFloor
    : PASSAGE.hidden;
}

/** 원래 속도로 이 길을 가는 데 걸리는 시간(초). */
function getRouteSeconds(
  from: Point,
  fromFloor: number,
  route: readonly Leg[],
  pace: number,
): number {
  let last = from;
  let floor = fromFloor;
  return route.reduce((total, leg) => {
    const { kind, to, at } = leg;
    const distance = Math.hypot(to.x - last.x, to.y - last.y);
    const hidden = getHiddenSeconds(floor, leg);
    last = to;
    floor = at.floor;
    if (kind === 'passage' || kind === 'elevator') {
      return total + PASSAGE.out + hidden + PASSAGE.in;
    }
    const stride = kind === 'walk' ? pace : STAIR_STRIDE;
    return total + distance / stride / getMotion('person', kind).fps;
  }, 0);
}
