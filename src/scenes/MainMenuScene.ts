import Phaser from 'phaser';
import { readDevStart } from '../config/dev-start';
import { getMenuPlacement, MENU_WIDTH } from '../config/display';
import { GAME_MODES, type GameModeId } from '../data/game-modes';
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
        onSelect: () => this.startMode(mode.id),
      })),
    );
  }

  /** 스토리 모드는 0일차 프롤로그에서 시작한다. */
  private startMode(modeId: GameModeId): void {
    const isDevStart = import.meta.env.DEV && readDevStart(window.location.search) !== null;
    if (modeId === 'story' && !isDevStart) {
      this.scene.start(SCENE_KEYS.prologue);
      return;
    }
    const data: GameSceneData = { modeId };
    this.scene.start(SCENE_KEYS.game, data);
  }

  private placeMenu(): void {
    const { zoom, x, y } = getMenuPlacement(this.scale.width, this.scale.height);
    this.cameras.main.setZoom(zoom).setScroll(-x / zoom, -y / zoom);
  }
}
