import Phaser from 'phaser';
import { toCssColor } from '../text';
import { COLORS } from '../theme';
import { PixelText } from './PixelText';

export const BUTTON_HEIGHT = 22;

/** 누르고 같은 곳에서 떼면 동작하는 버튼. 문패와 같은 바탕과 테두리를 쓴다. 좌표는 왼쪽 위 기준이다. */
export class TextButton extends Phaser.GameObjects.Container {
  private readonly face: Phaser.GameObjects.Rectangle;
  private readonly edge: Phaser.GameObjects.Rectangle;
  private readonly label: PixelText;
  private enabled = true;
  private pressed = false;
  private hovered = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    private readonly buttonWidth: number,
    label: string,
    onPress: () => void,
  ) {
    super(scene, x, y);
    this.edge = scene.add.rectangle(0, 0, buttonWidth, BUTTON_HEIGHT, COLORS.plateEdge);
    this.face = scene.add.rectangle(1, 1, buttonWidth - 2, BUTTON_HEIGHT - 2, COLORS.plate);
    this.label = new PixelText(scene, 0, 4);
    this.add([this.edge.setOrigin(0), this.face.setOrigin(0), this.label]);
    scene.add.existing(this);

    this.edge
      .setInteractive({ useHandCursor: true })
      .on(Phaser.Input.Events.POINTER_OVER, () => {
        this.hovered = true;
        this.refresh();
      })
      .on(Phaser.Input.Events.POINTER_OUT, () => {
        this.hovered = false;
        this.pressed = false;
        this.refresh();
      })
      .on(Phaser.Input.Events.POINTER_DOWN, () => {
        this.pressed = true;
      })
      .on(Phaser.Input.Events.POINTER_UP, () => {
        const fire = this.pressed && this.enabled;
        this.pressed = false;
        if (fire) {
          onPress();
        }
      });
    this.setLabel(label);
    this.refresh();
  }

  setLabel(label: string): this {
    this.label.setText(label);
    this.label.setX(Math.round((this.buttonWidth - this.label.width) / 2));
    return this;
  }

  setEnabled(enabled: boolean): this {
    this.enabled = enabled;
    this.refresh();
    return this;
  }

  private refresh(): void {
    const isActive = this.enabled && this.hovered;
    this.edge.setFillStyle(isActive ? COLORS.accent : COLORS.plateEdge);
    this.face.setFillStyle(COLORS.plate);
    this.label.setColor(
      toCssColor(!this.enabled ? COLORS.textMuted : isActive ? COLORS.accent : COLORS.text),
    );
  }
}
