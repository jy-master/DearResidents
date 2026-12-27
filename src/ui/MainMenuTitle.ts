import type Phaser from 'phaser';
import { MENU_WIDTH } from '../config/display';
import { toCssColor } from './text';
import { COLORS, FONTS, FONT_SIZES } from './theme';

const KEY = 'main-menu-title';
const WIDTH = 304;
const HEIGHT = 56;

function drawTitle(ctx: CanvasRenderingContext2D): void {
  const center = WIDTH / 2;
  ctx.textBaseline = 'top';
  ctx.font = `${FONT_SIZES.title}px "${FONTS.bold}"`;
  const intro = '입주민 여러분께 ';
  const notice = '알립니다';
  const left = center - Math.round(ctx.measureText(intro + notice).width / 2);
  ctx.fillStyle = toCssColor(COLORS.text);
  ctx.fillText(intro, left, 0);
  ctx.fillStyle = '#ff9866';
  ctx.fillText(notice, left + Math.round(ctx.measureText(intro).width), 0);

  ctx.font = `${FONT_SIZES.body}px "${FONTS.regular}"`;
  ctx.fillStyle = '#c0c9d4';
  const subtitle = 'Dear Residents';
  ctx.fillText(subtitle, center - Math.round(ctx.measureText(subtitle).width / 2), 36);

  // 브라우저의 글꼴 가장자리 보정을 제거한 뒤 같은 픽셀로 그림자를 찍는다.
  const pixels = ctx.getImageData(0, 0, WIDTH, HEIGHT);
  for (let i = 3; i < pixels.data.length; i += 4) {
    pixels.data[i] = pixels.data[i]! >= 128 ? 255 : 0;
  }
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.save();
  ctx.shadowColor = '#080c17';
  ctx.shadowOffsetY = 2;
  const face = document.createElement('canvas');
  face.width = WIDTH;
  face.height = HEIGHT;
  face.getContext('2d')!.putImageData(pixels, 0, 0);
  ctx.drawImage(face, 0, 0);
  ctx.restore();

  for (const side of [-1, 1]) {
    ctx.fillStyle = '#825448';
    ctx.fillRect(center + side * 98 - 16, 42, 33, 1);
    ctx.fillStyle = '#ff9866';
    [1, 2, 4, 2, 6, 3, 1].forEach((radius, i) => {
      ctx.fillRect(center + side * (58 + i * 3), 42 - radius, 1, radius * 2 + 1);
    });
  }
}

export function addMainMenuTitle(scene: Phaser.Scene): void {
  if (!scene.textures.exists(KEY)) {
    const texture = scene.textures.createCanvas(KEY, WIDTH, HEIGHT)!;
    drawTitle(texture.context);
    texture.refresh();
  }
  scene.add.image(MENU_WIDTH / 2, 36, KEY).setOrigin(0.5, 0);
}
