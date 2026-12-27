import buildingArt from './building-art.json';

/** 정면으로 서 있는 idle과, 도트 작업자가 그린 동작들. 그림 명세는 art/building/MOTION.md에 있다. */
export type Motion = 'idle' | keyof typeof buildingArt.motions.person;
export type CharacterKind = 'person' | 'zombie';

export interface MotionData {
  frames: number;
  /** 초당 장 수. */
  fps: number;
  /** 그림 한 칸의 너비와 높이(1배 px). */
  size: readonly [number, number];
}

/** 정면 대기 동작의 순서. 숫자는 인물 정면 그림의 번호다. 고개 돌리기가 가끔 섞인다. */
export const IDLE_STEPS = [0, 0, 1, 1, 0, 0, 1, 1, 0, 2, 2, 2] as const;
const IDLE: MotionData = { frames: IDLE_STEPS.length, fps: 2.4, size: [28, 58] };

const MOTIONS = buildingArt.motions as unknown as Readonly<
  Record<CharacterKind, Readonly<Partial<Record<Motion, MotionData>>>>
>;

export function getMotion(kind: CharacterKind, motion: Motion): MotionData {
  const data = motion === 'idle' ? IDLE : MOTIONS[kind][motion];
  if (!data) {
    throw new Error(`${kind}에게 없는 동작: ${motion}`);
  }
  return data;
}

/** 걷기 한 장에 나아가는 거리(1배 px). 이만큼 옮겨야 딛은 발이 미끄러지지 않는다. */
export function getPace(look: string): number {
  const pace = (buildingArt.motions.pace as Readonly<Record<string, number>>)[look];
  if (pace === undefined) {
    throw new Error(`걸음 폭이 없는 인물: ${look}`);
  }
  return pace;
}
