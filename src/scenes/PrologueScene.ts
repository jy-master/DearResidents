import Phaser from 'phaser';
import { getMenuPlacement } from '../config/display';
import {
  PROLOGUE_BEATS,
  PROLOGUE_PICTURES,
  PROLOGUE_SIZE,
  type ProloguePicture,
} from '../data/prologue';
import { getProloguePictureKey } from '../ui/prologue-pictures';
import { PixelText } from '../ui/hud/PixelText';
import { TextButton } from '../ui/hud/TextButton';
import { onScreenResize } from '../ui/screen';
import { COLORS } from '../ui/theme';
import type { GameSceneData } from './GameScene';
import { SCENE_KEYS } from './scene-keys';

const { width: WIDTH } = PROLOGUE_SIZE;
const BOX = { x: 12, y: 200, width: WIDTH - 24, height: 60 };
const SKIP_WIDTH = 104;
const FADE_MS = 500;
/** 글자가 하나씩 나타나는 간격. 안내 방송 문구는 더 천천히 나온다. */
const LETTER_MS = 35;
const ANNOUNCEMENT_LETTER_MS = 130;
/** 안내 방송 문구 양옆에서 퍼지는 음파 막대의 길이. */
const WAVE_HEIGHTS = [6, 14, 9, 20, 12, 5];

/** 0일차의 시작: 관리실의 밤, 뉴스 보도, 첫 안내 방송. 누르면 다음으로 넘어가고 끝나면 튜토리얼이다. */
export class PrologueScene extends Phaser.Scene {
  private index = 0;
  private picture!: Phaser.GameObjects.Sprite;
  private headline!: Phaser.GameObjects.Container;
  private headlineText!: PixelText;
  private announcement!: Phaser.GameObjects.Container;
  private announcementText!: PixelText;
  private waves: Phaser.GameObjects.Rectangle[] = [];
  private speaker!: PixelText;
  private text!: PixelText;
  private more!: PixelText;
  private reveals: { text: PixelText; content: string; letterMs: number; startedAt: number }[] = [];
  /** 이 씬에서 흐른 시간(ms). */
  private elapsed = 0;
  private isLeaving = false;

  constructor() {
    super(SCENE_KEYS.prologue);
  }

  create(): void {
    this.index = 0;
    this.elapsed = 0;
    this.isLeaving = false;
    this.cameras.main.setOrigin(0).setBackgroundColor(0x05070c);
    this.place();
    onScreenResize(this, () => this.place());

    this.picture = this.add.sprite(0, 0, '__DEFAULT').setOrigin(0);
    this.addHeadline();
    this.addAnnouncement();
    this.addDialogue();
    new TextButton(this, WIDTH - SKIP_WIDTH - 8, 8, SKIP_WIDTH, '건너뛰기 [S]', () => this.leave());

    this.input.on(
      Phaser.Input.Events.POINTER_DOWN,
      (_pointer: Phaser.Input.Pointer, over: readonly unknown[]) => {
        if (over.length === 0) {
          this.next();
        }
      },
    );
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => this.handleKey(event));
    this.cameras.main.fadeIn(FADE_MS);
    this.showBeat();
  }

  override update(_time: number, delta: number): void {
    this.elapsed += delta;
    const time = this.elapsed;
    for (const { text, content, letterMs, startedAt } of this.reveals) {
      const visible = content.slice(0, Math.floor((time - startedAt) / letterMs));
      if (text.text !== visible) {
        text.setText(visible);
      }
    }
    this.more.setVisible(this.isRevealed && time % 900 < 550);
    this.waves.forEach((wave, order) => {
      wave.setScale(1, 0.4 + 0.6 * Math.abs(Math.sin(time / 260 - Math.floor(order / 2) * 0.7)));
    });
  }

  private handleKey(event: KeyboardEvent): void {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    switch (event.code) {
      case 'Space':
      case 'Enter':
        this.next();
        break;
      case 'KeyS':
        this.leave();
        break;
      case 'Escape':
        this.scene.start(SCENE_KEYS.mainMenu);
        break;
    }
  }

  private get isRevealed(): boolean {
    return this.reveals.every(({ text, content }) => text.text === content);
  }

  /** 글자가 나오는 중이면 마저 보여 주고, 다 나왔으면 다음 장면으로 간다. */
  private next(): void {
    if (this.isLeaving) {
      return;
    }
    if (!this.isRevealed) {
      this.reveals.forEach((reveal) => (reveal.startedAt = -Infinity));
      this.reveals.forEach(({ text, content }) => text.setText(content));
      return;
    }
    this.index += 1;
    if (this.index < PROLOGUE_BEATS.length) {
      this.showBeat();
    } else {
      this.leave();
    }
  }

  private leave(): void {
    if (this.isLeaving) {
      return;
    }
    this.isLeaving = true;
    const data: GameSceneData = { modeId: 'story', isDayZero: true };
    this.cameras.main.fadeOut(FADE_MS);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () =>
      this.scene.start(SCENE_KEYS.game, data),
    );
  }

  private showBeat(): void {
    const { picture, speaker, text, headline, announcement } = PROLOGUE_BEATS[this.index]!;
    const previous = PROLOGUE_BEATS[this.index - 1];
    this.showPicture(picture);
    this.headline.setVisible(headline !== undefined);
    this.headlineText.setText(headline ?? '');
    this.speaker.setText(speaker ?? '');
    this.text.setText('').setY(BOX.y + (speaker ? 24 : 14));

    const startedAt = this.elapsed;
    this.reveals = [{ text: this.text, content: text, letterMs: LETTER_MS, startedAt }];
    this.announcement.setVisible(announcement !== undefined);
    if (announcement && previous?.announcement !== announcement) {
      // 방송 문구가 다 나온 다음에 이어지는 말이 나온다.
      this.announcementText.setText('');
      this.reveals[0]!.startedAt += (announcement.length + 4) * ANNOUNCEMENT_LETTER_MS;
      this.reveals.push({
        text: this.announcementText,
        content: announcement,
        letterMs: ANNOUNCEMENT_LETTER_MS,
        startedAt,
      });
    }
  }

  private showPicture(name: ProloguePicture): void {
    const key = getProloguePictureKey(name);
    if (this.picture.texture.key === key) {
      return;
    }
    const frames = this.textures.get(key).frameTotal - 1;
    this.picture.stop().setTexture(key, 0);
    if (frames > 1) {
      if (!this.anims.exists(key)) {
        this.anims.create({
          key,
          frames: this.anims.generateFrameNumbers(key, {}),
          duration: frames * PROLOGUE_PICTURES[name].frameMs,
          repeat: -1,
        });
      }
      this.picture.play(key);
    }
  }

  /** 뉴스 화면 위쪽의 속보 띠. */
  private addHeadline(): void {
    const label = new PixelText(this, 20, 16, '속보', COLORS.text);
    this.headlineText = new PixelText(this, 62, 16, '', COLORS.text);
    this.headline = this.add.container(0, 0, [
      this.add.rectangle(12, 10, 350, 26, COLORS.plate, 0.92).setOrigin(0),
      this.add.rectangle(12, 10, 42, 26, 0xa8402f).setOrigin(0),
      label,
      this.headlineText,
    ]);
  }

  private addAnnouncement(): void {
    const y = 64;
    const dim = this.add.rectangle(0, y - 34, WIDTH, 68, COLORS.plate, 0.82).setOrigin(0);
    this.announcementText = new PixelText(this, 0, y - 15, '', COLORS.text, 'title');
    this.waves = WAVE_HEIGHTS.flatMap((height, order) =>
      [-1, 1].map((side) =>
        this.add.rectangle(WIDTH / 2 + side * (164 + order * 7), y, 3, height * 2, 0xff9866),
      ),
    );
    this.announcement = this.add.container(0, 0, [dim, ...this.waves, this.announcementText]);
    // 글자가 하나씩 나와도 자리가 밀리지 않게 다 나온 폭으로 가운데를 잡는다.
    const content = PROLOGUE_BEATS.find(({ announcement }) => announcement)?.announcement ?? '';
    this.announcementText.setText(content);
    this.announcementText.setX(Math.round((WIDTH - this.announcementText.width) / 2));
  }

  private addDialogue(): void {
    this.add.rectangle(BOX.x, BOX.y, BOX.width, BOX.height, COLORS.plateEdge).setOrigin(0);
    this.add
      .rectangle(BOX.x + 1, BOX.y + 1, BOX.width - 2, BOX.height - 2, COLORS.plate)
      .setOrigin(0);
    this.speaker = new PixelText(this, BOX.x + 12, BOX.y + 7, '', COLORS.accent);
    this.text = new PixelText(this, BOX.x + 12, BOX.y + 24).setLineSpacing(2);
    this.more = new PixelText(this, BOX.x + BOX.width - 22, BOX.y + BOX.height - 20, '▼');
  }

  private place(): void {
    const { zoom, x, y } = getMenuPlacement(this.scale.width, this.scale.height);
    this.cameras.main.setZoom(zoom).setScroll(-x / zoom, -y / zoom);
  }
}
