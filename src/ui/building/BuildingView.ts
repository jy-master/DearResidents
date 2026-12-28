import type Phaser from 'phaser';
import type { Unit } from '../../systems/building';
import type { BuildingLife, LivingCharacter } from '../../systems/building-life';
import type { GameSession } from '../../systems/game-session';
import { COLORS } from '../theme';
import { DEFAULT_ZOOM } from './camera-view';
import { CharacterLayer } from './CharacterLayer';
import {
  BUILDING_METRICS,
  getOccupantPosition,
  type BuildingLayout,
  type Point,
  type Rect,
  type Selection,
  type Size,
} from './layout';
import {
  backdropArt,
  cellArt,
  cellFrontArt,
  coreArt,
  ensureDigitsTexture,
  ensureSelectionTexture,
  ensureSideShadeTexture,
  ensureUnitLabelTexture,
  getArt,
  getArtScale,
  nightWindowArt,
  registerBuildingArt,
  roofArt,
  TRACE_LOOKS,
  WALL_LOOKS,
  wallArt,
  type ArtScale,
  type LayeredCell,
  type OutdoorLook,
  type TextureRef,
} from './textures';

type GetTexture = (scale: ArtScale) => TextureRef;

/** 화면에 놓인 그림 하나. 배율에 따라 같은 그림의 원래 크기, 1/2, 1/3을 바꿔 쓴다. */
interface Piece {
  image: Phaser.GameObjects.Image;
  getTexture: GetTexture;
}

interface CellPieces {
  cell: LayeredCell;
  back: Piece;
  /** 밤에만 back 위에 보이는 창밖. */
  nightWindow: Piece;
  front: Piece;
}

interface UnitPieces extends CellPieces {
  unit: Unit;
  rect: Rect;
  trace: Piece;
  label: Piece;
}

/** 계단 벽의 층수나 엘리베이터 표시판의 숫자. */
interface PaintedNumber {
  piece: Piece;
  pixelSize: number;
  isLift: boolean;
}

const FLOOR_NUMBER = { x: 48, y: 42, pixelSize: 4, color: 0x2c4a4a, isLift: false };
const LIFT_NUMBER = { x: 21, y: 9, pixelSize: 1, color: 0xff6a4a, isLift: true };
/** 처음에 엘리베이터가 서 있는 층. */
const LIFT_START_FLOOR = 1;
/** 전기가 끊긴 밤의 공용부와 사람에게 입히는 색. */
const NIGHT_TINT = 0x66789c;
/** 확인하지 않은 호실에 들어간 사람. 어두운 방에서도 어디를 뒤지는지 보이게 조금만 가라앉힌다. */
const UNEXPLORED_TINT = 0xb4bfdc;
/** 전기가 끊긴 밤의 호실. 불 꺼진 그림이 이미 어두워 조금만 가라앉힌다. */
const BLACKOUT_ROOM_TINT = 0x8490b4;
/** 배경 그림까지 벗어난 아주 넓은 화면에서 양옆이 어두워지는 최소 폭(월드 px). */
const SIDE_SHADE_WIDTH = 396;
/** 배경 그림 위아래로 더 보일 수 있는 하늘과 땅의 높이(월드 px). */
const BEYOND_HEIGHT = 3000;
const TRACE_SIZE = { width: 110, height: 84 };

/** 배치에 맞춰 건물 그림을 놓고, 게임 상태에 따라 바꾼다. */
export class BuildingView {
  readonly container: Phaser.GameObjects.Container;
  private readonly pieces: Piece[] = [];
  private readonly backdrops: { half: 0 | 1; piece: Piece }[];
  /** 큰 창의 전체 보기에서 배경 그림 위아래로 이어지는 단색 하늘과 땅. */
  private readonly beyond: {
    sky: Phaser.GameObjects.Rectangle;
    ground: Phaser.GameObjects.Rectangle;
  };
  private readonly sideShades: Phaser.GameObjects.Image[];
  private readonly roof: Piece;
  private readonly walls: { look: number; piece: Piece }[];
  private readonly stairs: { part: 'stairs' | 'stairs-ground'; back: Piece; nightWindow: Piece }[] =
    [];
  private readonly elevators: Piece[] = [];
  private readonly numbers: PaintedNumber[] = [];
  private liftFloor = LIFT_START_FLOOR;
  private readonly publicCells: CellPieces[] = [];
  private readonly characters: CharacterLayer;
  private readonly selection: Piece;
  private readonly units = new Map<Unit['number'], UnitPieces>();
  private selectionSize: Size = BUILDING_METRICS.cell;
  private scale: ArtScale = getArtScale(DEFAULT_ZOOM);

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly session: GameSession,
    private readonly layout: BuildingLayout,
    private readonly life: BuildingLife,
  ) {
    registerBuildingArt(scene);
    this.container = scene.add.container();
    const { facadeOverhang } = BUILDING_METRICS;

    // 배경 그림은 월드보다 양옆으로 넓다. 그보다 더 넓은 화면은 좌우로 뒤집은 배경으로 잇고 어둡게 한다.
    const { width: worldWidth, height: worldHeight } = layout.world;
    const { backdropSide } = BUILDING_METRICS;
    const backdropWidth = worldWidth + backdropSide * 2;
    this.backdrops = ([0, 0, 1, 1] as const).map((half, index) => {
      const piece = this.placeArt(backdropArt('morning', half), {
        x: ((index - 1) * backdropWidth) / 2 - backdropSide,
        y: 0,
      });
      piece.image.setFlipX(index === 0 || index === 3);
      return { half, piece };
    });
    const addBeyond = (y: number): Phaser.GameObjects.Rectangle =>
      scene.add
        .rectangle(-backdropWidth / 2 - backdropSide, y, backdropWidth * 2, BEYOND_HEIGHT, 0)
        .setOrigin(0);
    this.beyond = { sky: addBeyond(-BEYOND_HEIGHT), ground: addBeyond(worldHeight) };
    this.container.add([this.beyond.sky, this.beyond.ground]);
    const shade = ensureSideShadeTexture(scene);
    this.sideShades = [false, true].map((isRight) =>
      scene.add
        .image(isRight ? worldWidth + backdropSide : -backdropSide, -BEYOND_HEIGHT, shade.key)
        .setOrigin(isRight ? 0 : 1, 0)
        .setFlipX(isRight),
    );
    this.container.add(this.sideShades);
    this.roof = this.placeArt(roofArt('morning'), {
      x: layout.roof.x - facadeOverhang,
      y: layout.roof.y,
    });
    this.walls = layout.walls.map(({ side, floor, rect }) => {
      const look = (floor * 3 + (side === 'left' ? 0 : 2)) % WALL_LOOKS;
      const piece = this.placeArt(wallArt(look, 'morning'), {
        x: side === 'left' ? rect.x - facadeOverhang : rect.x,
        y: rect.y,
      });
      piece.image.setFlipX(side === 'right');
      return { look, piece };
    });
    layout.stairs.forEach((rect, index) => {
      const part = index === 0 ? 'stairs-ground' : 'stairs';
      this.stairs.push({
        part,
        back: this.placeArt(coreArt(part, 'lit'), rect),
        nightWindow: this.placeArt(nightWindowArt(part, 'lit'), rect),
      });
      this.placeNumber(() => index + 1, rect, FLOOR_NUMBER);
    });
    layout.elevator.forEach((rect) => {
      this.elevators.push(this.placeArt(coreArt('elevator', 'lit'), rect));
      this.placeNumber(() => this.liftFloor, rect, LIFT_NUMBER);
    });
    // 사람은 층과 칸을 오가므로 모든 칸의 뒤 그림 위, 앞 그림 아래에 한 겹으로 그린다.
    const people = scene.add.container();
    this.characters = new CharacterLayer(scene, people, life, (character) =>
      this.getCharacterTint(character),
    );
    const fronts = layout.cells.map(({ slot, rect }) =>
      slot.unit ? this.placeUnit(slot.unit, rect) : this.placePublicCell(slot.kind, rect),
    );
    this.container.add(people);
    fronts.forEach((placeFront) => placeFront());
    this.container.add(this.characters.marker);
    this.selection = this.addPiece({ x: 0, y: 0 }, (scale) =>
      ensureSelectionTexture(this.scene, this.selectionSize, scale),
    );
  }

  /** 배율에 맞는 크기로 그려 둔 그림으로 바꾼다. screenWidth는 화면의 폭이다. */
  setZoom(zoom: number, screenWidth: number): void {
    const { world } = this.layout;
    const sideWidth = Math.max(
      SIDE_SHADE_WIDTH,
      (screenWidth / zoom - world.width) / 2 - BUILDING_METRICS.backdropSide,
    );
    this.sideShades.forEach((shade) =>
      shade.setDisplaySize(sideWidth, world.height + BEYOND_HEIGHT * 2),
    );
    const scale = getArtScale(zoom);
    if (this.scale !== scale) {
      this.scale = scale;
      this.pieces.forEach((piece) => this.applyTexture(piece));
      this.characters.setScale(scale);
      this.refreshNumbers();
    }
  }

  /** 사람들의 움직임. visible은 카메라에 보이는 월드의 범위다. */
  update(seconds: number, visible: Rect): void {
    this.characters.update(seconds, visible);
    this.updateLiftFloor();
  }

  /** 어느 층 표시판에나 엘리베이터가 지나는 층이 뜬다. 내린 뒤에는 그 층에 서 있다. */
  private updateLiftFloor(): void {
    const floor = this.life.elevatorFloor ?? this.liftFloor;
    if (floor !== this.liftFloor) {
      this.liftFloor = floor;
      this.numbers.filter(({ isLift }) => isLift).forEach(({ piece }) => this.applyTexture(piece));
    }
  }

  /** 그 자리에 보이는 사람이나 좀비. */
  findCharacterAt(x: number, y: number): LivingCharacter | null {
    return this.characters.findAt(x, y);
  }

  /** 사람이 있는 곳의 어둠에 맞춰 입히는 색. */
  private getCharacterTint({ body }: LivingCharacter): number {
    const { utilities, phase } = this.session;
    if (!utilities.electricity && phase === 'night') {
      return NIGHT_TINT;
    }
    const { room } = body.at;
    const isUnexplored =
      typeof room?.id === 'number' && this.session.getUnitView(room.id).status !== 'explored';
    return isUnexplored ? UNEXPLORED_TINT : 0xffffff;
  }

  refresh(selected: Selection | null): void {
    const { phase, utilities } = this.session;
    const publicLight = utilities.electricity ? 'lit' : 'unlit';
    const isBlackout = !utilities.electricity && phase === 'night';
    const outdoor: OutdoorLook = isBlackout ? 'blackout' : phase;
    const nightLook = isBlackout ? 'blackout' : 'night';

    this.backdrops.forEach(({ half, piece }) => this.setArt(piece, backdropArt(outdoor, half)));
    this.refreshBeyond(outdoor);
    this.setArt(this.roof, roofArt(outdoor));
    this.walls.forEach(({ look, piece }) => this.setArt(piece, wallArt(look, outdoor)));
    this.stairs.forEach(({ part, back, nightWindow }) => {
      this.setArt(back, coreArt(part, publicLight));
      setTint(back, isBlackout);
      this.setArt(nightWindow, nightWindowArt(part, publicLight, nightLook));
      nightWindow.image.setVisible(phase === 'night');
      setTint(nightWindow, isBlackout);
    });
    this.elevators.forEach((piece) => {
      this.setArt(piece, coreArt('elevator', publicLight));
      setTint(piece, isBlackout);
    });
    this.refreshNumbers();
    this.publicCells.forEach((pieces) => {
      this.setArt(pieces.back, cellArt(pieces.cell, publicLight));
      this.setArt(pieces.nightWindow, nightWindowArt(pieces.cell, publicLight, nightLook));
      pieces.nightWindow.image.setVisible(phase === 'night');
      setTint(pieces.nightWindow, isBlackout);
      this.setArt(pieces.front, cellFrontArt(pieces.cell, publicLight));
      setTint(pieces.back, isBlackout);
      setTint(pieces.front, isBlackout);
    });
    this.refreshSelection(selected);

    for (const [number, unit] of this.units) {
      const view = this.session.getUnitView(number);
      const explored = view.status === 'explored';
      const content = explored ? view.content : 'empty';
      // 전기가 끊긴 밤에는 확인한 호실도 불 꺼진 집과 같다.
      const light = !explored || isBlackout ? 'dark' : publicLight;
      this.setArt(unit.back, cellArt(unit.cell, light));
      unit.nightWindow.image.setVisible(phase === 'night');
      if (light !== 'unlit') {
        this.setArt(unit.nightWindow, nightWindowArt(unit.cell, light, nightLook));
      }
      this.setArt(unit.front, cellFrontArt(unit.cell, light));
      [unit.back, unit.nightWindow, unit.front].forEach((piece) =>
        setTint(piece, isBlackout, BLACKOUT_ROOM_TINT),
      );

      unit.trace.image.setVisible(content === 'zombie');
      setTint(unit.trace, isBlackout);

      const isSelected = number === selected?.unit?.number;
      unit.label.image.setTint(
        isSelected ? COLORS.accent : explored ? COLORS.text : COLORS.textMuted,
      );
    }
  }

  /** 배경 그림의 맨 윗줄과 맨 아랫줄 색으로 하늘과 땅을 잇는다. */
  private refreshBeyond(outdoor: OutdoorLook): void {
    const { key, frame } = getArt(backdropArt(outdoor, 0), 1);
    const { width, height } = this.scene.textures.getFrame(key, frame);
    const colorAt = (y: number): number =>
      this.scene.textures.getPixel(Math.floor(width / 2), y, key, frame)?.color ?? 0;
    this.beyond.sky.setFillStyle(colorAt(0));
    this.beyond.ground.setFillStyle(colorAt(height - 1));
  }

  private refreshSelection(selected: Selection | null): void {
    const { image } = this.selection;
    const isPlace = selected !== null && selected.kind !== 'character';
    image.setVisible(isPlace);
    this.characters.select(selected?.kind === 'character' ? selected.id : null);
    if (isPlace) {
      this.selectionSize = selected.rect;
      image.setPosition(selected.rect.x, selected.rect.y);
      this.applyTexture(this.selection);
    }
  }

  /** 뒤 그림을 놓고, 사람 위에 겹칠 앞 그림을 놓는 함수를 돌려준다. */
  private placeUnit(unit: Unit, rect: Rect): () => void {
    const { number, design } = unit;
    const cell: LayeredCell = `unit-${design.planId}-${design.interiorId}`;
    const spot = getOccupantPosition(design.planId);
    const back = this.placeArt(cellArt(cell, 'dark'), rect);
    const nightWindow = this.placeArt(nightWindowArt(cell, 'dark'), rect);
    const trace = this.placeArt(`trace-${(number % TRACE_LOOKS) + 1}`, {
      x: rect.x + spot.x - 48,
      y: rect.y + BUILDING_METRICS.cell.height - BUILDING_METRICS.slab - TRACE_SIZE.height - 2,
    });
    trace.image.setVisible(false).setAlpha(0.85);
    return () => {
      const front = this.placeArt(cellFrontArt(cell, 'dark'), rect);
      const label = this.addPiece({ x: rect.x + 6, y: rect.y + 6 }, (scale) =>
        ensureUnitLabelTexture(this.scene, number, scale),
      );
      this.units.set(number, { unit, cell, rect, back, nightWindow, trace, front, label });
    };
  }

  private placePublicCell(cell: 'office' | 'entrance', rect: Rect): () => void {
    const back = this.placeArt(cellArt(cell, 'lit'), rect);
    const nightWindow = this.placeArt(nightWindowArt(cell, 'lit'), rect);
    return () => {
      const front = this.placeArt(cellFrontArt(cell, 'lit'), rect);
      this.publicCells.push({ cell, back, nightWindow, front });
    };
  }

  /** 그림 위에 얹는 숫자. */
  private placeNumber(
    getValue: () => number,
    rect: Rect,
    { x, y, pixelSize, color, isLift }: typeof FLOOR_NUMBER,
  ): void {
    const piece = this.addPiece({ x: rect.x + x, y: rect.y + y }, (scale) =>
      ensureDigitsTexture(this.scene, getValue(), Math.max(1, Math.floor(pixelSize / scale))),
    );
    piece.image.setTint(color);
    this.numbers.push({ piece, pixelSize, isLift });
  }

  /** 한 점이 화면 픽셀보다 작아지는 배율에서는 숫자를 숨긴다. 멈춘 엘리베이터는 표시판도 꺼진다. */
  private refreshNumbers(): void {
    this.numbers.forEach(({ piece, pixelSize, isLift }) =>
      piece.image.setVisible(
        pixelSize >= this.scale && (!isLift || this.session.utilities.elevator),
      ),
    );
  }

  private placeArt(name: string, position: Point): Piece {
    return this.addPiece(position, (scale) => getArt(name, scale));
  }

  private addPiece({ x, y }: Point, getTexture: GetTexture): Piece {
    const image = this.scene.add.image(x, y, '__DEFAULT').setOrigin(0);
    this.container.add(image);
    const piece = { image, getTexture };
    this.pieces.push(piece);
    this.applyTexture(piece);
    return piece;
  }

  private setArt(piece: Piece, name: string): void {
    piece.getTexture = (scale) => getArt(name, scale);
    this.applyTexture(piece);
  }

  private applyTexture({ image, getTexture }: Piece): void {
    // 축소해 그린 만큼 되키워 두면 카메라를 거쳐 화면에 1:1로 찍힌다.
    const { key, frame } = getTexture(this.scale);
    image.setTexture(key, frame).setScale(this.scale);
  }
}

function setTint({ image }: Piece, isBlackout: boolean, tint = NIGHT_TINT): void {
  image.setTint(isBlackout ? tint : 0xffffff);
}
