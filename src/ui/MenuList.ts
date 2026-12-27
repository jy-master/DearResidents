import Phaser from 'phaser';
import { addText, toCssColor } from './text';
import { COLORS } from './theme';

export interface MenuItem {
  label: string;
  onSelect: () => void;
}

const LINE_HEIGHT = 22;

/** 마우스와 키보드(↑/↓, Enter)로 고르는 세로 메뉴. */
export class MenuList {
  private readonly texts: Phaser.GameObjects.Text[];
  private selectedIndex = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    private readonly items: readonly MenuItem[],
  ) {
    this.texts = items.map((item, index) =>
      addText(scene, x, y + index * LINE_HEIGHT, item.label)
        .setInteractive({ useHandCursor: true })
        .on(Phaser.Input.Events.POINTER_OVER, () => this.select(index))
        .on(Phaser.Input.Events.POINTER_UP, () => item.onSelect()),
    );

    // 씬이 끝나면 Phaser가 키보드 리스너를 함께 정리한다.
    scene.input.keyboard?.on('keydown-UP', () => this.select(this.selectedIndex - 1));
    scene.input.keyboard?.on('keydown-DOWN', () => this.select(this.selectedIndex + 1));
    scene.input.keyboard?.on('keydown-ENTER', () => this.items[this.selectedIndex]?.onSelect());

    this.select(0);
  }

  private select(index: number): void {
    this.selectedIndex = Phaser.Math.Wrap(index, 0, this.items.length);
    this.texts.forEach((text, i) => {
      const selected = i === this.selectedIndex;
      text.setText(selected ? `> ${this.items[i]?.label ?? ''} <` : (this.items[i]?.label ?? ''));
      text.setColor(toCssColor(selected ? COLORS.accent : COLORS.text));
    });
  }
}
