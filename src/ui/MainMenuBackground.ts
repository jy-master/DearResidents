import type Phaser from 'phaser';
import { MENU_HEIGHT, MENU_WIDTH } from '../config/display';
import background from '../data/main-menu-background.json';

const ASSET_DIR = 'assets/images/main-menu';
const BASE_KEY = 'main-menu-background';
const SURROUND_KEY = `${BASE_KEY}-surround`;
const partKey = (name: string): string => `${BASE_KEY}-${name}`;

export function preloadMainMenuBackground(scene: Phaser.Scene): void {
  scene.load.image(BASE_KEY, `${ASSET_DIR}/background.png`);
  scene.load.image(SURROUND_KEY, `${ASSET_DIR}/surround.png`);
  for (const { name, width, height } of background.parts) {
    scene.load.spritesheet(partKey(name), `${ASSET_DIR}/${name}.png`, {
      frameWidth: width,
      frameHeight: height,
    });
  }
}

/** 배경 한 장 위에 움직이는 부분만 겹쳐 그린다. 원본 장면은 art/main-menu에 있다. */
export function addMainMenuBackground(scene: Phaser.Scene): void {
  // 메뉴보다 넓거나 높은 창에서는 같은 풍경이 둘레로 이어진다.
  scene.add.image(MENU_WIDTH / 2, MENU_HEIGHT / 2, SURROUND_KEY);
  scene.add.image(0, 0, BASE_KEY).setOrigin(0);
  const parts = background.parts.map(({ name, x, y, sequence }) => ({
    image: scene.add.image(x, y, partKey(name), 0).setOrigin(0),
    sequence,
  }));

  // 모든 부분이 한 시계를 따라야 빛과 창이 원본 장면대로 맞는다.
  let step = 0;
  const showStep = (): void => {
    for (const { image, sequence } of parts) {
      // -1은 이 순간 배경과 같다는 뜻이다.
      const frame = sequence[step % sequence.length] ?? -1;
      image.setVisible(frame >= 0);
      if (frame >= 0) {
        image.setFrame(frame);
      }
    }
    step += 1;
  };
  showStep();
  scene.time.addEvent({ delay: background.stepMs, loop: true, callback: showStep });
}
