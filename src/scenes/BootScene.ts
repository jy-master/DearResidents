import Phaser from 'phaser';
import { createPlaceholderTextures } from '../ui/placeholder-textures';
import { SCENE_KEYS } from './scene-keys';

/** 로딩 화면에 필요한 최소 준비만 하고 Preload로 넘긴다. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.boot);
  }

  create(): void {
    createPlaceholderTextures(this);
    this.scene.start(SCENE_KEYS.preload);
  }
}
