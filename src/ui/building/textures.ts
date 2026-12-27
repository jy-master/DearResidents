import type Phaser from 'phaser';
import buildingArt from '../../data/building-art.json';
import type { InteriorId, UnitPlanId } from '../../data/unit-designs';
import type { DayPhase } from '../../systems/day';
import { FONTS, FONT_SIZES } from '../theme';
import { ZOOM_STEPS } from './camera-view';
import type { Size } from './layout';

/*
 * 건물 화면의 그림. 시트와 좌표(data/building-art.json)는 art/building/build.mjs가 만든다.
 * 그림마다 원래 크기, 1/2, 1/3로 따로 만든 것이 있어 어느 배율에서도 도트가 뭉개지지 않는다.
 */

/** 실내의 빛. lit 불을 켠 집, unlit 전기가 끊겨 창빛만 드는 집, dark 아직 확인하지 않은 집. */
export type RoomLight = 'lit' | 'unlit' | 'dark';
export type PublicLight = Exclude<RoomLight, 'dark'>;
/** 바깥의 모습. blackout은 가로등과 먼 단지의 불까지 꺼진 정전된 밤이다. */
export type OutdoorLook = DayPhase | 'blackout';

/** 사람 앞에 겹치는 가구가 따로 있는 칸. */
export type LayeredCell = `unit-${UnitPlanId}-${InteriorId}` | 'office' | 'entrance';
export type CorePart = 'stairs' | 'stairs-ground' | 'elevator';

export const RESIDENT_LOOKS = 6;
export const ZOMBIE_LOOKS = 4;
export const WALL_LOOKS = 4;
export const TRACE_LOOKS = 2;
/** 인물 동작: 0 기본, 1 숨쉬기(좀비는 왼쪽으로 기울기), 2 고개 돌리기(좀비는 오른쪽으로 기울기). */
export const FIGURE_FRAMES = 3;

/** 그림을 만든 축소 배율. 1/k 크기로 그려져 있고 화면에는 k배로 놓는다. */
export const ART_SCALES = [1, 2, 3] as const;
export type ArtScale = (typeof ART_SCALES)[number];

/** zoom 배율에서 화면에 1:1 또는 정수 배로 찍히는 그림. */
export function getArtScale(zoom: number): ArtScale {
  return zoom === ZOOM_STEPS[0] ? 3 : zoom < 1 ? 2 : 1;
}

const ASSET_DIR = 'assets/images/building';

export interface TextureRef {
  key: string;
  frame?: string;
}

/** [시트 x, y, 너비, 높이, 원래 그림 안에서의 x, y, 원래 너비, 높이] */
type FrameData = readonly [number, number, number, number, number, number, number, number];

const SHEETS = buildingArt.sheets as unknown as readonly {
  file: string;
  scale: number;
  frames: Readonly<Record<string, FrameData>>;
}[];

const sheetKey = (file: string): string => `building-${file}`;

const FRAME_SHEETS = new Map(
  SHEETS.flatMap(({ file, scale, frames }) =>
    Object.keys(frames).map((name) => [`${name}@${scale}`, sheetKey(file)] as const),
  ),
);

/** 이름과 배율로 그림을 찾는다. 없으면 만들어야 할 그림이 빠진 것이므로 바로 알린다. */
export function getArt(name: string, scale: ArtScale): TextureRef {
  const key = FRAME_SHEETS.get(`${name}@${scale}`);
  if (!key) {
    throw new Error(`건물 그림이 없습니다: ${name} (1/${scale})`);
  }
  return { key, frame: name };
}

/** 그림의 원래 크기(잘라 낸 투명 여백 포함). */
export function getArtSize(name: string, scale: ArtScale): Size {
  const frame = SHEETS.find((sheet) => sheet.scale === scale && name in sheet.frames)?.frames[name];
  if (!frame) {
    throw new Error(`건물 그림이 없습니다: ${name} (1/${scale})`);
  }
  return { width: frame[6], height: frame[7] };
}

export function preloadBuildingArt(scene: Phaser.Scene): void {
  for (const { file } of SHEETS) {
    scene.load.image(sheetKey(file), `${ASSET_DIR}/${file}`);
  }
}

/** 불러온 시트에 그림 자리를 등록한다. 여러 번 불러도 한 번만 등록한다. */
export function registerBuildingArt(scene: Phaser.Scene): void {
  for (const { file, frames } of SHEETS) {
    addFrames(scene.textures.get(sheetKey(file)), file, frames);
  }
}

function addFrames(
  texture: Phaser.Textures.Texture,
  file: string,
  frames: Readonly<Record<string, FrameData>>,
): void {
  const source = texture.source[0]!;
  for (const [name, [x, y, width, height, left, top, fullWidth, fullHeight]] of Object.entries(
    frames,
  )) {
    if (x + width > source.width || y + height > source.height) {
      throw new Error(
        `${file}(${source.width}x${source.height})가 좌표 파일보다 작습니다: ${name}. art/building을 다시 만들어 주세요.`,
      );
    }
    if (!texture.has(name)) {
      texture
        .add(name, 0, x, y, width, height)
        ?.setTrim(fullWidth, fullHeight, left, top, width, height);
    }
  }
}

export const cellArt = (cell: LayeredCell, light: RoomLight): string => `${cell}-${light}`;
export const cellFrontArt = (cell: LayeredCell, light: RoomLight): string =>
  `${cell}-front-${light}`;
export const coreArt = (part: CorePart, light: PublicLight): string => `${part}-${light}`;
/** 밤 창. 아침 창이 그려진 칸 위에 얹는다. 엘리베이터에는 창이 없고, 호실의 unlit은 아침에만 쓴다.
 * 정전된 밤(blackout)의 창은 호실은 dark, 공용부는 unlit만 있다. */
export const nightWindowArt = (
  name: LayeredCell | Exclude<CorePart, 'elevator'>,
  light: RoomLight,
  look: Exclude<OutdoorLook, 'morning'> = 'night',
): string => `${name}-${look}-${light}`;
export const wallArt = (look: number, outdoor: OutdoorLook): string => `wall-${look}-${outdoor}`;
export const roofArt = (outdoor: OutdoorLook): string => `roof-${outdoor}`;
export const backdropArt = (outdoor: OutdoorLook, half: 0 | 1): string =>
  `backdrop-${outdoor}-${half}`;
export const figureArt = (who: string, frame: number): string => `${who}-${frame}`;
/** 동작 그림. 이름과 장 수, 속도는 building-art.json의 motions에 있다. 옆모습은 오른쪽을 본다. */
export const motionArt = (who: string, motion: string, frame: number): string =>
  `${who}-${motion}-${frame}`;

function ensureCanvasTexture(
  scene: Phaser.Scene,
  key: string,
  { width, height }: Size,
  draw: (context: CanvasRenderingContext2D) => void,
): TextureRef {
  if (!scene.textures.exists(key)) {
    const texture = scene.textures.createCanvas(key, width, height)!;
    draw(texture.context);
    texture.refresh();
  }
  return { key };
}

const PLATE = '#141b29';
const PLATE_EDGE = '#4a5670';

/** 폰트를 쓰기 어려운 작은 자리의 3x5 숫자. 한 줄이 한 행이다. */
const TINY_DIGITS = [
  '111101101101111',
  '010110010010111',
  '111001111100111',
  '111001111001111',
  '101101111001001',
  '111100111001111',
  '111100111101111',
  '111001001001001',
  '111101111101111',
  '111101111001111',
];

function drawTinyDigits(
  context: CanvasRenderingContext2D,
  text: string,
  left: number,
  top: number,
  pixelSize = 1,
): void {
  [...text].forEach((digit, order) => {
    [...TINY_DIGITS[Number(digit)]!].forEach((pixel, i) => {
      if (pixel === '1') {
        const x = left + (order * 4 + (i % 3)) * pixelSize;
        context.fillRect(x, top + Math.floor(i / 3) * pixelSize, pixelSize, pixelSize);
      }
    });
  });
}

/** 벽에 칠하거나 표시판에 뜨는 숫자. 흰색이라 색은 tint로 입힌다. */
export function ensureDigitsTexture(
  scene: Phaser.Scene,
  value: number,
  pixelSize: number,
): TextureRef {
  const text = `${value}`;
  const size = { width: (text.length * 4 - 1) * pixelSize, height: 5 * pixelSize };
  return ensureCanvasTexture(scene, `building-digits-${text}-${pixelSize}`, size, (context) => {
    context.fillStyle = '#ffffff';
    drawTinyDigits(context, text, 0, 0, pixelSize);
  });
}

/** 문패 모양의 호수 표시. 흰 글자라 색은 tint로 입힌다. */
export function ensureUnitLabelTexture(
  scene: Phaser.Scene,
  unitNumber: number,
  scale: ArtScale,
): TextureRef {
  const digits = `${unitNumber}`;
  if (scale > 1) {
    // 축소한 화면에서는 한 점을 두세 배로 키운 숫자가 폰트보다 잘 읽힌다.
    const dot = scale === 3 ? 2 : 3;
    const size = { width: (digits.length * 4 - 1) * dot + 4, height: 5 * dot + 4 };
    return ensureCanvasTexture(scene, `building-label-${digits}-${dot}`, size, (context) => {
      context.fillStyle = PLATE;
      context.fillRect(0, 0, size.width, size.height);
      context.fillStyle = '#ffffff';
      drawTinyDigits(context, digits, 2, 2, dot);
    });
  }
  const size = { width: digits.length * 8 + 6, height: 16 };
  return ensureCanvasTexture(scene, `building-label-${digits}`, size, (context) => {
    context.font = `${FONT_SIZES.body}px "${FONTS.regular}"`;
    context.textBaseline = 'top';
    context.fillStyle = '#ffffff';
    // 글자가 기준선보다 살짝 위로 나와 윗줄이 잘리지 않게 내려 찍는다.
    context.fillText(digits, 3, 3);
    // 확대해도 번지지 않도록 글자 가장자리의 반투명 픽셀을 없앤다.
    const pixels = context.getImageData(0, 0, size.width, size.height);
    for (let i = 3; i < pixels.data.length; i += 4) {
      pixels.data[i] = pixels.data[i]! >= 128 ? 255 : 0;
    }
    context.putImageData(pixels, 0, 0);
    context.globalCompositeOperation = 'destination-over';
    context.fillStyle = PLATE;
    context.fillRect(1, 1, size.width - 2, size.height - 2);
    context.fillStyle = PLATE_EDGE;
    context.fillRect(0, 0, size.width, size.height);
  });
}

/** 인물 그림에서 머리와 어깨만 잘라 낸 얼굴 그림. */
export const PORTRAIT_SIZE = 24;

export function ensurePortraitTexture(scene: Phaser.Scene, look: string): TextureRef {
  const size = { width: PORTRAIT_SIZE, height: PORTRAIT_SIZE };
  return ensureCanvasTexture(scene, `building-portrait-${look}`, size, (context) => {
    const name = figureArt(look, 0);
    const { key } = getArt(name, 1);
    const frame = SHEETS.find((sheet) => sheet.scale === 1 && name in sheet.frames)!.frames[name]!;
    const [x, y, width, height, left, , fullWidth] = frame;
    const source = scene.textures.get(key).getSourceImage() as HTMLImageElement;
    const offset = (PORTRAIT_SIZE - fullWidth) / 2;
    // 키가 작은 사람도 머리가 같은 높이에 오도록 그림 위쪽 여백은 빼고 놓는다.
    context.drawImage(source, x, y, width, height, offset + left, 1, width, height);
  });
}

/** 고른 사람의 머리 위에 뜨는 아래쪽 화살표(화면 px). */
export const MARKER_SIZE = { width: 14, height: 9 };

export function ensureCharacterMarkerTexture(scene: Phaser.Scene): TextureRef {
  return ensureCanvasTexture(scene, 'building-character-marker', MARKER_SIZE, (context) => {
    const { width, height } = MARKER_SIZE;
    const fill = (inset: number, top: number, rows: number, color: string): void => {
      context.fillStyle = color;
      for (let row = 0; row < rows; row += 1) {
        const left = inset + Math.max(0, row - 1);
        context.fillRect(left, top + row, width - left * 2, 1);
      }
    };
    fill(0, 0, height - 1, PLATE);
    fill(2, 1, height - 4, '#f2c14e');
  });
}

/** 선택한 칸의 테두리: 방 둘레를 도는 불빛과 네 모서리의 꺾쇠. */
export function ensureSelectionTexture(
  scene: Phaser.Scene,
  target: Size,
  scale: ArtScale,
): TextureRef {
  const size = { width: target.width / scale, height: target.height / scale };
  const { width, height } = size;
  const isOverview = scale === 3;
  const corner = isOverview ? 8 : 18 / scale;
  const thick = isOverview ? 2 : 4 / scale;
  return ensureCanvasTexture(
    scene,
    `building-selection-${target.width}x${target.height}-${scale}`,
    size,
    (context) => {
      const frame = (inset: number, line: number, color: string): void => {
        context.fillStyle = color;
        context.fillRect(inset, inset, width - inset * 2, line);
        context.fillRect(inset, height - inset - line, width - inset * 2, line);
        context.fillRect(inset, inset + line, line, height - (inset + line) * 2);
        context.fillRect(width - inset - line, inset + line, line, height - (inset + line) * 2);
      };
      if (!isOverview) {
        for (let i = 0; i < 4; i += 1) {
          frame(1 + i, 1, `rgba(242, 193, 78, ${0.3 - i * 0.07})`);
        }
      }
      frame(0, isOverview ? 2 : 1, '#f2c14e');
      context.fillStyle = '#ffe9b0';
      for (const x of [0, 1]) {
        for (const y of [0, 1]) {
          context.fillRect(x * (width - corner), y * (height - thick), corner, thick);
          context.fillRect(x * (width - thick), y * (height - corner), thick, corner);
        }
      }
    },
  );
}

/** 배경 그림 양옆을 어둡게 가라앉히는 가로 그러데이션. 왼쪽이 어둡다. */
export function ensureSideShadeTexture(scene: Phaser.Scene): TextureRef {
  const width = 66;
  return ensureCanvasTexture(scene, 'building-side-shade', { width, height: 1 }, (context) => {
    for (let x = 0; x < width; x += 1) {
      context.fillStyle = `rgba(8, 11, 20, ${0.85 * (1 - x / width)})`;
      context.fillRect(x, 0, 1, 1);
    }
  });
}
