import type Phaser from 'phaser';
import { COLORS, TEXTURES } from './theme';

/** 실제 픽셀아트가 나오기 전까지 쓸 임시 텍스처를 코드로 그린다. */
export function createPlaceholderTextures(scene: Phaser.Scene): void {
  const width = 200;
  const height = 84;
  const graphics = scene.make.graphics({}, false);

  graphics.fillStyle(COLORS.panel).fillRect(0, 0, width, height);
  graphics.fillStyle(COLORS.window);
  for (let y = 10; y < height - 10; y += 20) {
    for (let x = 12; x < width - 10; x += 24) {
      graphics.fillRect(x, y, 12, 10);
    }
  }

  graphics.generateTexture(TEXTURES.building, width, height);
  graphics.destroy();
}
