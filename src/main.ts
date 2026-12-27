import Phaser from 'phaser';
import { getDisplay, type Display } from './config/display';
import { createGameConfig } from './config/game-config';

const container = document.querySelector<HTMLElement>('#game');
if (!container) {
  throw new Error('#game 요소를 찾을 수 없습니다.');
}

const readDisplay = (): Display =>
  getDisplay(window.innerWidth, window.innerHeight, window.devicePixelRatio);

const game = new Phaser.Game(createGameConfig(container, readDisplay()));

window.addEventListener('resize', () => {
  const { width, height, scale } = readDisplay();
  // 크기가 바뀌었다는 알림을 받은 씬이 새 배율을 읽도록 값부터 바꿔 둔다.
  game.scale.zoom = scale;
  game.scale.resize(width, height);
  // resize()는 배율이 1이면 캔버스의 표시 크기를 갱신하지 않아, 배율을 다시 정해 맞춘다.
  game.scale.setZoom(scale);
});
