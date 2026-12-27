import Phaser from 'phaser';
import { BASE_HEIGHT, BASE_WIDTH } from '../config/display';
import { COLORS, FONTS } from '../ui/theme';
import { SCENE_KEYS } from './scene-keys';

const BAR_WIDTH = 160;
const BAR_HEIGHT = 6;

/** 폰트와 에셋을 불러오며 진행 막대를 보여 준다. */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.preload);
  }

  preload(): void {
    const x = (BASE_WIDTH - BAR_WIDTH) / 2;
    const y = (BASE_HEIGHT - BAR_HEIGHT) / 2;
    this.add.rectangle(x, y, BAR_WIDTH, BAR_HEIGHT, COLORS.panel).setOrigin(0);
    const bar = this.add.rectangle(x, y, BAR_WIDTH, BAR_HEIGHT, COLORS.accent).setOrigin(0);
    bar.scaleX = 0;
    this.load.on(Phaser.Loader.Events.PROGRESS, (progress: number) => {
      bar.scaleX = progress;
    });

    this.load.font(FONTS.regular, 'assets/fonts/Galmuri11.woff2', 'woff2');
    this.load.font(FONTS.bold, 'assets/fonts/Galmuri11-Bold.woff2', 'woff2');
  }

  create(): void {
    this.scene.start(SCENE_KEYS.mainMenu);
  }
}
