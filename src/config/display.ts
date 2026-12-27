/** 게임 내부 기준 해상도 (16:9). 모든 씬 좌표는 이 크기를 기준으로 한다. */
export const BASE_WIDTH = 480;
export const BASE_HEIGHT = 270;

/**
 * 창 안에 들어가는 가장 큰 정수 배율을 구한다.
 * 창이 기준 해상도보다 작으면 화면이 잘리지 않도록 1 미만의 배율을 그대로 쓴다.
 */
export function getDisplayScale(windowWidth: number, windowHeight: number): number {
  const scale = Math.min(windowWidth / BASE_WIDTH, windowHeight / BASE_HEIGHT);
  return scale >= 1 ? Math.floor(scale) : scale;
}
