import type Phaser from 'phaser';
import { getMotion, IDLE_STEPS } from '../../data/motions';
import type { BuildingLife, LivingCharacter } from '../../systems/building-life';
import type { Rect } from './layout';
import {
  ensureCharacterMarkerTexture,
  figureArt,
  getArt,
  MARKER_SIZE,
  motionArt,
  type ArtScale,
} from './textures';

/** 화면 가장자리에서 그림이 갑자기 나타나지 않게 더 넓게 보는 거리(월드 px). */
const VIEW_MARGIN = 40;
/** 누를 때 그림보다 넉넉하게 잡는 거리(월드 px). */
const TOUCH_MARGIN = 4;

interface Sprite {
  image: Phaser.GameObjects.Image;
  art: string;
}

/** 건물 안의 사람과 좀비를 그린다. 화면 밖에 있는 사람은 그리지 않는다. */
export class CharacterLayer {
  /** 고른 사람의 머리 위에 뜨는 표시. */
  readonly marker: Phaser.GameObjects.Image;
  private readonly sprites = new Map<string, Sprite>();
  private scale: ArtScale = 1;
  private selectedId: string | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly container: Phaser.GameObjects.Container,
    private readonly life: BuildingLife,
    private readonly getTint: (character: LivingCharacter) => number,
  ) {
    this.marker = scene.add.image(0, 0, '__DEFAULT').setOrigin(0.5, 1).setVisible(false);
    this.applyMarkerTexture();
  }

  /** 배율에 맞는 그림으로 바꾼다. */
  setScale(scale: ArtScale): void {
    this.scale = scale;
    this.sprites.forEach((sprite) => (sprite.art = ''));
    this.applyMarkerTexture();
  }

  select(id: string | null): void {
    this.selectedId = id;
  }

  update(seconds: number, visible: Rect): void {
    this.life.update(seconds, (character) => isInView(character, visible));
    let isReordered = false;
    this.marker.setVisible(false);
    for (const character of this.life.characters) {
      isReordered = this.draw(character, visible) || isReordered;
    }
    if (isReordered) {
      // 바닥 앞쪽에 선 사람이 뒤쪽 사람을 가린다.
      this.container.sort('y');
    }
  }

  /** 겹쳐 있으면 앞에 보이는 사람을 고른다. */
  findAt(x: number, y: number): LivingCharacter | null {
    let found: LivingCharacter | null = null;
    for (const character of this.life.characters) {
      const { body } = character;
      const [width, height] = getTouchSize(character);
      const isHit =
        body.opacity > 0 &&
        Math.abs(x - body.x) <= width / 2 + TOUCH_MARGIN &&
        y <= body.y + TOUCH_MARGIN &&
        y >= body.y - height - TOUCH_MARGIN;
      if (isHit && (!found || body.y >= found.body.y)) {
        found = character;
      }
    }
    return found;
  }

  /** 앞뒤 순서가 달라졌으면 true. */
  private draw(character: LivingCharacter, visible: Rect): boolean {
    const { id, look, body } = character;
    let sprite = this.sprites.get(id);
    const isVisible = body.opacity > 0 && isInView(character, visible);
    if (!isVisible) {
      sprite?.image.setVisible(false);
      return false;
    }
    const isNew = !sprite;
    if (!sprite) {
      sprite = { image: this.scene.add.image(0, 0, '__DEFAULT').setOrigin(0.5, 1), art: '' };
      this.container.add(sprite.image);
      this.sprites.set(id, sprite);
    }
    const { image } = sprite;
    const art =
      body.motion === 'idle'
        ? figureArt(look, IDLE_STEPS[body.frame]!)
        : motionArt(look, body.motion, body.frame);
    if (sprite.art !== art) {
      sprite.art = art;
      const { key, frame } = getArt(art, this.scale);
      image.setTexture(key, frame).setScale(this.scale);
    }
    const [x, y] = [this.snap(body.x), this.snap(body.y)];
    const isReordered = isNew || image.y !== y;
    image
      .setPosition(x, y)
      .setFlipX(body.facing < 0)
      .setAlpha(body.opacity)
      .setTint(this.getTint(character))
      .setVisible(true);
    if (id === this.selectedId) {
      const [, height] = getTouchSize(character);
      this.marker.setPosition(x, this.snap(body.y - height - 4)).setVisible(true);
    }
    return isReordered;
  }

  /** 도트가 화면 픽셀에 딱 맞는 자리로 옮긴다. */
  private snap(value: number): number {
    return Math.round(value / this.scale) * this.scale;
  }

  private applyMarkerTexture(): void {
    const { key } = ensureCharacterMarkerTexture(this.scene);
    // 어느 배율에서도 화면에서 같은 크기로 보인다.
    this.marker.setTexture(key).setScale(this.scale);
  }
}

/** 그림 칸의 여백을 뺀, 눈에 보이는 몸의 크기쯤. */
function getTouchSize({ kind, body }: LivingCharacter): readonly [number, number] {
  const [width, height] = getMotion(kind, body.motion).size;
  return body.motion === 'lie' ? [width, height] : [26, Math.min(height, 58)];
}

function isInView({ body }: LivingCharacter, { x, y, width, height }: Rect): boolean {
  return (
    body.x >= x - VIEW_MARGIN &&
    body.x <= x + width + VIEW_MARGIN &&
    body.y >= y - VIEW_MARGIN &&
    body.y <= y + height + VIEW_MARGIN + MARKER_SIZE.height + 58
  );
}
