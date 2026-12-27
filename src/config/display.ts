/**
 * 화면에 언제나 보여야 하는 최소 크기(게임 px). 배율은 이만큼이 창에 들어가는 가장 큰 값으로 정하고,
 * 창이 더 크면 그만큼 화면을 넓혀 창을 채운다. 1920x1080 창에서는 960x540이 2배로 보인다.
 */
export const MIN_VIEW = { width: 960, height: 440 } as const;

/** 메인 메뉴 그림의 크기. 메뉴 안의 좌표는 이 크기를 기준으로 한다. */
export const MENU_WIDTH = 480;
export const MENU_HEIGHT = 270;

export interface Display {
  /** 게임 화면(캔버스)의 크기. */
  width: number;
  height: number;
  /** 게임 1px을 CSS 몇 px로 보여 주는지. */
  scale: number;
}

/**
 * 창을 채우는 화면 크기와 배율을 구한다. 도트가 고르게 보이도록 실제 화면 픽셀로 정수 배가 되게
 * 맞추므로, 고해상도 화면(pixelRatio 2)에서는 1.5배도 나올 수 있다. 가로가 최소 크기보다 좁은
 * 창에서만 정수로 맞추지 않고 줄인다.
 */
export function getDisplay(windowWidth: number, windowHeight: number, pixelRatio = 1): Display {
  const deviceWidth = Math.max(1, Math.round(windowWidth * pixelRatio));
  const deviceHeight = Math.max(1, Math.round(windowHeight * pixelRatio));
  const fit = Math.min(deviceWidth / MIN_VIEW.width, deviceHeight / MIN_VIEW.height);
  const scale =
    deviceWidth < MIN_VIEW.width ? deviceWidth / MIN_VIEW.width : Math.max(1, Math.floor(fit));
  return {
    width: Math.floor(deviceWidth / scale),
    height: Math.max(1, Math.floor(deviceHeight / scale)),
    scale: scale / pixelRatio,
  };
}

/**
 * 메인 메뉴 그림을 몇 배로, 어디에 놓을지. 가운데에 두고 정수 배로 키운다. 세로가 조금 모자라면
 * 작게 줄이는 대신 그림의 위아래 끝을 자른다(글자는 잘리지 않는다).
 */
export function getMenuPlacement(
  width: number,
  height: number,
): { zoom: number; x: number; y: number } {
  const visibleHeight = MIN_VIEW.height / 2;
  const zoom = Math.max(2, Math.floor(Math.min(width / MENU_WIDTH, height / visibleHeight)));
  return {
    zoom,
    x: Math.round((width - MENU_WIDTH * zoom) / 2),
    y: Math.round((height - MENU_HEIGHT * zoom) / 2),
  };
}

/** 이보다 작게 보이면(1.5배 미만) 12px 글자를 읽기 어렵다. */
const COMFORTABLE_SCALE = 1.5;

/** HUD를 몇 배로 그릴지. 글자가 작게 보이는 배율이고 자리가 넉넉하면 두 배로 키운다. */
export function getHudZoom({ width, height, scale }: Display): number {
  return scale < COMFORTABLE_SCALE && width >= 1280 && height >= 560 ? 2 : 1;
}
