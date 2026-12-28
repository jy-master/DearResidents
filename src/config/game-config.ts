import Phaser from 'phaser';
import { BootScene } from '../scenes/BootScene';
import { GameScene } from '../scenes/GameScene';
import { MainMenuScene } from '../scenes/MainMenuScene';
import { PreloadScene } from '../scenes/PreloadScene';
import { PrologueScene } from '../scenes/PrologueScene';
import { COLORS } from '../ui/theme';
import type { Display } from './display';

export function createGameConfig(
  parent: HTMLElement,
  { width, height, scale }: Display,
): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    backgroundColor: COLORS.background,
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    // 두 손가락 확대·축소에 터치 포인터가 둘 필요하다.
    input: { activePointers: 2 },
    scale: {
      // 크기와 배율은 창에 맞춰 직접 정한다(display.ts, main.ts).
      mode: Phaser.Scale.NONE,
      width,
      height,
      zoom: scale,
    },
    scene: [BootScene, PreloadScene, MainMenuScene, PrologueScene, GameScene],
  };
}
