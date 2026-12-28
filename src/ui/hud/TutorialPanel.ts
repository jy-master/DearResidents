import type Phaser from 'phaser';
import { TUTORIAL_GUIDES } from '../../data/tutorial';
import { TUTORIAL_STEP_IDS, type Tutorial } from '../../systems/tutorial';
import type { Rect } from '../building/layout';
import { COLORS } from '../theme';
import { HUD_INSET } from './metrics';
import { PixelText } from './PixelText';
import { BUTTON_HEIGHT, TextButton } from './TextButton';

const PADDING = 10;
const WIDTH = 440;
const HEIGHT = 72;
const SKIP_WIDTH = 84;
const LINE_SPACING = 4;
/** 눌러야 할 호실의 테두리가 한 번 깜빡이는 시간. */
const BLINK_MS = 900;

/** 화면 위쪽에 뜨는 튜토리얼 안내. 눌러야 할 호실에는 깜빡이는 테두리를 두른다. */
export class TutorialPanel {
  readonly container: Phaser.GameObjects.Container;
  private readonly highlight: Phaser.GameObjects.Graphics;
  private readonly title: PixelText;
  private readonly text: PixelText;
  private readonly panel: Phaser.GameObjects.Container;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly tutorial: Tutorial,
    onSkip: () => void,
  ) {
    this.highlight = scene.add.graphics();
    this.title = new PixelText(scene, PADDING, 7, '', COLORS.accent);
    this.text = new PixelText(scene, PADDING, 26).setLineSpacing(LINE_SPACING);
    this.panel = scene.add.container(0, HUD_INSET + 8, [
      // 안내를 눌러도 뒤의 건물이 눌리지 않게 막는다.
      scene.add.rectangle(0, 0, WIDTH, HEIGHT, COLORS.accent).setOrigin(0).setInteractive(),
      scene.add.rectangle(1, 1, WIDTH - 2, HEIGHT - 2, COLORS.plate).setOrigin(0),
      this.title,
      this.text,
      new TextButton(
        scene,
        WIDTH - SKIP_WIDTH - PADDING,
        HEIGHT - BUTTON_HEIGHT - PADDING,
        SKIP_WIDTH,
        '건너뛰기',
        onSkip,
      ),
    ]);
    this.container = scene.add.container(0, 0, [this.highlight, this.panel]);
    this.refresh();
  }

  layout(width: number): void {
    this.panel.setX(Math.round((width - WIDTH) / 2));
  }

  refresh(): void {
    const { title, text } = TUTORIAL_GUIDES[this.tutorial.step];
    this.title.setText(`${title} (${this.tutorial.stepNumber}/${TUTORIAL_STEP_IDS.length})`);
    this.text.setText(text);
  }

  /** targetRect는 눌러야 할 호실이 HUD 좌표에서 차지하는 자리다. */
  update(targetRect: Rect | null): void {
    this.highlight.clear();
    if (targetRect && this.scene.time.now % BLINK_MS < BLINK_MS / 2) {
      const { x, y, width, height } = targetRect;
      this.highlight.lineStyle(2, COLORS.accent).strokeRect(x + 1, y + 1, width - 2, height - 2);
    }
  }
}
