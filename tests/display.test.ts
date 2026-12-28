import { describe, expect, it } from 'vitest';
import { readDevStart } from '../src/config/dev-start';
import { getDisplay, getHudZoom, getMenuPlacement } from '../src/config/display';
import { formatMinutes } from '../src/ui/hud/format';

/** 창 크기(CSS px)와 픽셀 비율. 브라우저 주소창을 뺀 안쪽 크기를 섞어 둔다. */
const WINDOWS = [
  [1440, 780, 2],
  [1440, 900, 2],
  [1512, 860, 2],
  [1512, 982, 2],
  [1920, 950, 1],
  [1920, 1080, 1],
  [1440, 900, 1],
  [1280, 720, 1],
  [1280, 600, 1],
  [960, 540, 1],
  [2560, 1440, 1],
] as const;

describe('getDisplay', () => {
  it.each([
    [1920, 1080, 1, { width: 960, height: 540, scale: 2 }],
    [1920, 950, 1, { width: 960, height: 475, scale: 2 }],
    [1440, 780, 2, { width: 960, height: 520, scale: 1.5 }],
    [1512, 982, 2, { width: 1008, height: 654, scale: 1.5 }],
    [1280, 720, 1, { width: 1280, height: 720, scale: 1 }],
  ])('%i x %i (픽셀 비율 %i) 창', (width, height, pixelRatio, expected) => {
    expect(getDisplay(width, height, pixelRatio)).toEqual(expected);
  });

  it.each(WINDOWS)('%i x %i (픽셀 비율 %i) 창을 정수 배율로 채운다', (width, height, ratio) => {
    const display = getDisplay(width, height, ratio);
    const deviceScale = display.scale * ratio;
    expect(Number.isInteger(deviceScale)).toBe(true);
    for (const [size, shown] of [
      [width * ratio, display.width * deviceScale],
      [height * ratio, display.height * deviceScale],
    ] as const) {
      expect(size - shown).toBeGreaterThanOrEqual(0);
      expect(size - shown).toBeLessThan(deviceScale);
    }
  });

  it('가로가 좁은 창에서만 줄이고, 그래도 창을 채운다', () => {
    expect(getDisplay(480, 540)).toEqual({ width: 960, height: 1080, scale: 0.5 });
    expect(getDisplay(1280, 400)).toEqual({ width: 1280, height: 400, scale: 1 });
  });
});

describe('getMenuPlacement', () => {
  it('기준 화면에서는 두 배로 딱 맞고, 넓으면 가운데에 놓인다', () => {
    expect(getMenuPlacement(960, 540)).toEqual({ zoom: 2, x: 0, y: 0 });
    expect(getMenuPlacement(1280, 720)).toEqual({ zoom: 2, x: 160, y: 90 });
    expect(getMenuPlacement(1440, 900)).toEqual({ zoom: 3, x: 0, y: 45 });
  });

  it('세로가 모자라면 위아래를 조금 자른다', () => {
    expect(getMenuPlacement(960, 520)).toEqual({ zoom: 2, x: 0, y: -10 });
  });
});

describe('getHudZoom', () => {
  it('글자가 작게 보이는 넓은 화면에서만 키운다', () => {
    expect(getHudZoom({ width: 1280, height: 720, scale: 1 })).toBe(2);
    expect(getHudZoom({ width: 1000, height: 700, scale: 1 })).toBe(1);
    expect(getHudZoom({ width: 960, height: 540, scale: 2 })).toBe(1);
    expect(getHudZoom({ width: 1008, height: 654, scale: 1.5 })).toBe(1);
  });
});

describe('readDevStart', () => {
  it('날짜와 단계를 읽고, 없거나 잘못된 값이면 처음부터 시작한다', () => {
    expect(readDevStart('?day=15&phase=night')).toEqual({ day: 15, phase: 'night' });
    expect(readDevStart('?day=22')).toEqual({ day: 22, phase: 'morning' });
    expect(readDevStart('?day=1')).toEqual({ day: 1, phase: 'morning' });
    expect(readDevStart('')).toBeNull();
    expect(readDevStart('?day=-3')).toBeNull();
    expect(readDevStart('?day=abc')).toBeNull();
  });
});

describe('formatMinutes', () => {
  it.each([
    [40, '40분'],
    [120, '2시간'],
    [80, '1시간 20분'],
    [0, '0분'],
  ])('%i분은 "%s"', (minutes, expected) => {
    expect(formatMinutes(minutes)).toBe(expected);
  });
});
