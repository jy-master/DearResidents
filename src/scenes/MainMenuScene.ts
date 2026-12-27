import Phaser from 'phaser';
import { getMenuPlacement, MENU_WIDTH } from '../config/display';
import { GAME_MODES } from '../data/game-modes';
import { addMainMenuBackground } from '../ui/MainMenuBackground';
import { addMainMenuTitle } from '../ui/MainMenuTitle';
import { MenuList } from '../ui/MenuList';
import { onScreenResize } from '../ui/screen';
import type { GameSceneData } from './GameScene';
import { SCENE_KEYS } from './scene-keys';

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.mainMenu);
  }

  create(): void {
    this.cameras.main.setOrigin(0);
    onScreenResize(this, () => this.placeMenu());
    this.placeMenu();
    addMainMenuBackground(this);

    addMainMenuTitle(this);

    new MenuList(
      this,
      MENU_WIDTH / 2,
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

  private placeMenu(): void {
    const { zoom, x, y } = getMenuPlacement(this.scale.width, this.scale.height);
    this.cameras.main.setZoom(zoom).setScroll(-x / zoom, -y / zoom);
  }
}
