import { describe, expect, it } from 'vitest';
import { getDisplayScale } from '../src/config/display';

describe('getDisplayScale', () => {
  it.each([
    [480, 270, 1],
    [1366, 768, 2],
    [1920, 1080, 4],
    // 16:9이지만 정수 배가 아닌 창에서도 내림한다.
    [2560, 1440, 5],
  ])('%i x %i 창에서는 정수 %i배', (width, height, expected) => {
    expect(getDisplayScale(width, height)).toBe(expected);
  });

  it('기준 해상도보다 작은 창에서는 잘리지 않게 축소한다', () => {
    expect(getDisplayScale(240, 270)).toBe(0.5);
  });
});
