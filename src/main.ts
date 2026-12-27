import Phaser from 'phaser';
import { BASE_HEIGHT, BASE_WIDTH, getDisplayScale } from './config/display';
import { createGameConfig } from './config/game-config';

const container = document.querySelector<HTMLElement>('#game');
if (!container) {
  throw new Error('#game 요소를 찾을 수 없습니다.');
}

const resizeContainer = (): void => {
  const scale = getDisplayScale(window.innerWidth, window.innerHeight);
  container.style.width = `${BASE_WIDTH * scale}px`;
  container.style.height = `${BASE_HEIGHT * scale}px`;
};

// Phaser가 부모 크기를 읽기 전에 맞춰야 하므로 게임 생성보다 먼저 등록한다.
resizeContainer();
window.addEventListener('resize', resizeContainer);

new Phaser.Game(createGameConfig(container));
