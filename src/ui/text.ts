import type Phaser from 'phaser';
import { COLORS, FONTS, FONT_SIZES } from './theme';

interface TextOptions {
  size?: keyof typeof FONT_SIZES;
  color?: number;
}

export function toCssColor(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`;
}

/** 가로 가운데, 세로 위쪽 기준으로 픽셀 폰트 텍스트를 놓는다. */
export function addText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  content: string,
  { size = 'body', color = COLORS.text }: TextOptions = {},
): Phaser.GameObjects.Text {
  return scene.add
    .text(x, y, content, {
      fontFamily: `"${size === 'title' ? FONTS.bold : FONTS.regular}", sans-serif`,
      fontSize: FONT_SIZES[size],
      color: toCssColor(color),
    })
    .setOrigin(0.5, 0);
}
