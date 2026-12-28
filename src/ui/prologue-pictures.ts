import type Phaser from 'phaser';
import { PROLOGUE_PICTURES, PROLOGUE_SIZE, type ProloguePicture } from '../data/prologue';

export const getProloguePictureKey = (name: ProloguePicture): string => `prologue-${name}`;

/** 한 장이든 여러 칸을 가로로 이은 것이든 480x270 칸으로 나눠 불러온다. */
export function preloadProloguePictures(scene: Phaser.Scene): void {
  for (const name of Object.keys(PROLOGUE_PICTURES) as ProloguePicture[]) {
    scene.load.spritesheet(getProloguePictureKey(name), `assets/images/prologue/${name}.png`, {
      frameWidth: PROLOGUE_SIZE.width,
      frameHeight: PROLOGUE_SIZE.height,
    });
  }
}
