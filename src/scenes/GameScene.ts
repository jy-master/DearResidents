import Phaser from 'phaser';
import { BASE_HEIGHT, BASE_WIDTH } from '../config/display';
import { getGameMode, type GameModeId } from '../data/game-modes';
import { addText } from '../ui/text';
import { COLORS } from '../ui/theme';
import { SCENE_KEYS } from './scene-keys';

export interface GameSceneData {
  modeId: GameModeId;
}

/** 실제 플레이가 들어갈 자리. 지금은 전환 확인용 빈 화면이다. */
export class GameScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.game);
  }

  create(data: GameSceneData): void {
    const mode = getGameMode(data.modeId);
    addText(this, BASE_WIDTH / 2, BASE_HEIGHT / 2 - 20, mode.name);
    addText(
      this,
      BASE_WIDTH / 2,
      BASE_HEIGHT / 2 + 4,
      '아직 구현되지 않았습니다. (ESC / 클릭: 메뉴로)',
      {
        color: COLORS.textMuted,
      },
    );

    const backToMenu = (): void => {
      this.scene.start(SCENE_KEYS.mainMenu);
    };
    this.input.keyboard?.once('keydown-ESC', backToMenu);
    this.input.once(Phaser.Input.Events.POINTER_UP, backToMenu);
  }
}
