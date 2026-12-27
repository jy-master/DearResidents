import Phaser from 'phaser';
import { BootScene } from '../scenes/BootScene';
import { GameScene } from '../scenes/GameScene';
import { MainMenuScene } from '../scenes/MainMenuScene';
import { PreloadScene } from '../scenes/PreloadScene';
import { COLORS } from '../ui/theme';
import { BASE_HEIGHT, BASE_WIDTH } from './display';

export function createGameConfig(parent: HTMLElement): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    width: BASE_WIDTH,
    height: BASE_HEIGHT,
    backgroundColor: COLORS.background,
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    scale: {
      // 부모 요소가 항상 기준 해상도의 정수 배이므로(main.ts) FIT 결과도 정수 배율이 된다.
      mode: Phaser.Scale.FIT,
    },
    scene: [BootScene, PreloadScene, MainMenuScene, GameScene],
  };
}
