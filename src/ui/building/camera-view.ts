import { BUILDING_METRICS, type Size } from './layout';

/** 처음 보이는 배율. 원래 크기 그림을 쓴다. */
export const DEFAULT_ZOOM = 1;

/**
 * 배율 단계. 1/3배와 1/2배는 그 크기로 따로 줄여 그린 그림을 1:1로 찍어, 어느 단계에서도
 * 그림의 도트가 화면에서 정수 배가 된다.
 */
export const ZOOM_STEPS = [1 / 3, 1 / 2, DEFAULT_ZOOM, 2] as const;
export const MAX_ZOOM = Math.max(...ZOOM_STEPS);

/** 건물을 보여 주는 화면. inset은 위아래에서 HUD가 덮는 높이다. */
export interface Screen extends Size {
  inset: number;
}

/** 보고 있는 영역. x, y는 화면 왼쪽 위에 오는 월드 좌표다. */
export interface CameraView {
  x: number;
  y: number;
  zoom: number;
}

function clampAxis(position: number, visible: number, world: number): number {
  return visible >= world
    ? (world - visible) / 2
    : Math.min(Math.max(position, 0), world - visible);
}

/**
 * 건물 전체 보기의 배율. 지붕부터 1층까지가 HUD에 가리지 않고 들어가는 가장 큰 단계이며,
 * 이보다 더 축소하지 않는다. 넓은 창에서는 1/2배 그림으로도 건물이 다 보인다.
 */
export function getOverviewZoom(screen: Screen, world: Size): number {
  const { margin, groundHeight } = BUILDING_METRICS;
  const width = world.width - margin.x * 2;
  const height = world.height - margin.top - groundHeight;
  const fits = ZOOM_STEPS.filter(
    (zoom) => width * zoom <= screen.width && height * zoom + screen.inset * 2 <= screen.height,
  );
  return fits.at(-1) ?? ZOOM_STEPS[0];
}

/** 지금 배율에서 steps만큼 떨어진 단계. 전체 보기와 가장 큰 단계에서 멈춘다. */
export function stepZoom(zoom: number, steps: number, overviewZoom: number): number {
  const zooms = ZOOM_STEPS.filter((step) => step >= overviewZoom);
  const index = zooms.findIndex((step) => step >= zoom) + steps;
  return zooms[Math.min(Math.max(index, 0), zooms.length - 1)]!;
}

/** 배율과 위치를 볼 수 있는 범위로 맞춘다. 전체 보기에서는 건물이 가운데에 고정된다. */
export function clampView(view: CameraView, screen: Screen, world: Size): CameraView {
  const overviewZoom = getOverviewZoom(screen, world);
  if (view.zoom <= overviewZoom) {
    // 1층이 아래쪽 HUD에 가리지 않을 만큼 땅을 남긴다.
    const ground = Math.max(BUILDING_METRICS.groundHeight, screen.inset / overviewZoom);
    return {
      x: (world.width - screen.width / overviewZoom) / 2,
      y: world.height - BUILDING_METRICS.groundHeight + ground - screen.height / overviewZoom,
      zoom: overviewZoom,
    };
  }
  const { zoom } = view;
  return {
    x: clampAxis(view.x, screen.width / zoom, world.width),
    y: clampAxis(view.y, screen.height / zoom, world.height),
    zoom,
  };
}

/** zoom은 ZOOM_STEPS 중 하나다. 화면의 anchor 지점에 보이던 곳이 그대로 있도록 배율을 바꾼다. */
export function zoomAt(
  view: CameraView,
  zoom: number,
  anchor: { x: number; y: number },
  screen: Screen,
  world: Size,
): CameraView {
  return clampView(
    {
      x: view.x + anchor.x / view.zoom - anchor.x / zoom,
      y: view.y + anchor.y / view.zoom - anchor.y / zoom,
      zoom,
    },
    screen,
    world,
  );
}
