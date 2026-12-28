import Phaser from 'phaser';
import { preloadBuildingArt } from '../ui/building/textures';
import { preloadMainMenuBackground } from '../ui/MainMenuBackground';
import { preloadProloguePictures } from '../ui/prologue-pictures';
import { COLORS, FONTS } from '../ui/theme';
import { SCENE_KEYS } from './scene-keys';

const BAR_WIDTH = 320;
const BAR_HEIGHT = 12;

/** 폰트와 에셋을 불러오며 진행 막대를 보여 준다. */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.preload);
  }

  preload(): void {
    const x = Math.round((this.scale.width - BAR_WIDTH) / 2);
    const y = Math.round((this.scale.height - BAR_HEIGHT) / 2);
    this.add.rectangle(x, y, BAR_WIDTH, BAR_HEIGHT, COLORS.panel).setOrigin(0);
    const bar = this.add.rectangle(x, y, BAR_WIDTH, BAR_HEIGHT, COLORS.accent).setOrigin(0);
    bar.scaleX = 0;
    this.load.on(Phaser.Loader.Events.PROGRESS, (progress: number) => {
      bar.scaleX = progress;
    });

    this.load.font(FONTS.regular, 'assets/fonts/Galmuri11.woff2', 'woff2');
    this.load.font(FONTS.bold, 'assets/fonts/Galmuri11-Bold.woff2', 'woff2');
    preloadMainMenuBackground(this);
    preloadBuildingArt(this);
    preloadProloguePictures(this);
  }

  create(): void {
    this.scene.start(SCENE_KEYS.mainMenu);
  }
}
