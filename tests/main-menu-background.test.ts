import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getDisplay, getMenuPlacement, MENU_HEIGHT, MENU_WIDTH } from '../src/config/display';
import background from '../src/data/main-menu-background.json';

const readPngSize = (name: string): { width: number; height: number } => {
  const png = readFileSync(`public/assets/images/main-menu/${name}.png`);
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
};

describe('메인 메뉴 배경', () => {
  it('배경은 메뉴 화면과 크기가 같다', () => {
    expect(readPngSize('background')).toEqual({ width: MENU_WIDTH, height: MENU_HEIGHT });
  });

  it.each([
    [1280, 720, 1],
    [1440, 900, 1],
    [1440, 900, 2],
    [1512, 982, 2],
    [1728, 1000, 2],
    [1920, 950, 1],
    [2560, 1300, 1],
    [3440, 1440, 1],
  ])('%i x %i (픽셀 비율 %i) 창을 둘레 그림이 다 채운다', (width, height, pixelRatio) => {
    const surround = readPngSize('surround');
    const display = getDisplay(width, height, pixelRatio);
    const { zoom } = getMenuPlacement(display.width, display.height);
    expect(display.width / zoom).toBeLessThanOrEqual(surround.width);
    expect(display.height / zoom).toBeLessThanOrEqual(surround.height);
  });

  it('모든 부분의 반복 길이가 같다', () => {
    expect(new Set(background.parts.map((part) => part.sequence.length)).size).toBe(1);
  });

  it.each(background.parts)('$name 시트에 재생 순서의 모든 프레임이 있다', (part) => {
    const sheet = readPngSize(part.name);
    expect(sheet.width % part.width).toBe(0);
    expect(sheet.height % part.height).toBe(0);
    const frameCount = (sheet.width / part.width) * (sheet.height / part.height);
    expect(Math.max(...part.sequence)).toBeLessThan(frameCount);
  });
});
