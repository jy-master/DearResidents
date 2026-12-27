import Phaser from 'phaser';
import { BASE_HEIGHT, BASE_WIDTH } from '../config/display';
import { GAME_MODES } from '../data/game-modes';
import { MenuList } from '../ui/MenuList';
import { addText } from '../ui/text';
import { COLORS, TEXTURES } from '../ui/theme';
import type { GameSceneData } from './GameScene';
import { SCENE_KEYS } from './scene-keys';

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.mainMenu);
  }

  create(): void {
    this.add.image(BASE_WIDTH / 2, BASE_HEIGHT, TEXTURES.building).setOrigin(0.5, 1);

    addText(this, BASE_WIDTH / 2, 40, '입주민 여러분께 알립니다', { size: 'title' });
    addText(this, BASE_WIDTH / 2, 74, 'DearResidents', { color: COLORS.textMuted });

    new MenuList(
      this,
      BASE_WIDTH / 2,
      120,
      GAME_MODES.map((mode) => ({
        label: mode.implemented ? mode.name : `${mode.name} (미구현)`,
        onSelect: () => {
          const data: GameSceneData = { modeId: mode.id };
          this.scene.start(SCENE_KEYS.game, data);
        },
      })),
    );
  }
}
