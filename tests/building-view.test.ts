import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import buildingArt from '../src/data/building-art.json';
import { APARTMENT_PLAN } from '../src/data/building-plan';
import { getTemporaryUnitDesign } from '../src/data/temporary-rules';
import { INTERIOR_IDS, UNIT_PLAN_IDS } from '../src/data/unit-designs';
import { createBuilding } from '../src/systems/building';
import {
  clampView,
  DEFAULT_ZOOM,
  MAX_ZOOM,
  getOverviewZoom,
  type Screen,
  stepZoom,
  ZOOM_STEPS,
  zoomAt,
} from '../src/ui/building/camera-view';
import { getDisplay, getHudZoom } from '../src/config/display';
import { HUD_INSET } from '../src/ui/hud/metrics';
import {
  BUILDING_METRICS,
  createBuildingLayout,
  findTargetAt,
  getOccupantPosition,
  getSpaceRects,
  GUARD_POSITION,
} from '../src/ui/building/layout';
import {
  ART_SCALES,
  backdropArt,
  cellArt,
  cellFrontArt,
  coreArt,
  FIGURE_FRAMES,
  figureArt,
  getArtScale,
  getArtSize,
  motionArt,
  nightWindowArt,
  RESIDENT_LOOKS,
  roofArt,
  TRACE_LOOKS,
  WALL_LOOKS,
  wallArt,
  ZOMBIE_LOOKS,
  type LayeredCell,
} from '../src/ui/building/textures';

const layout = createBuildingLayout(createBuilding(APARTMENT_PLAN, getTemporaryUnitDesign));
const { cell, stairsWidth, elevatorWidth, wallWidth, facadeOverhang, person } = BUILDING_METRICS;
const wallRects = layout.walls.map(({ rect }) => rect);

/** 기준 창(1920x1080)의 화면. */
const SCREEN: Screen = { width: 960, height: 540, inset: HUD_INSET };
/** 창 크기에 따라 나오는 화면들. */
const SCREENS: readonly Screen[] = [
  SCREEN,
  ...(
    [
      [1440, 780, 2],
      [1512, 860, 2],
      [1512, 982, 2],
      [1920, 950, 1],
      [1440, 900, 1],
      [1280, 720, 1],
      [2560, 1440, 1],
    ] as const
  ).map(([width, height, pixelRatio]) => {
    const display = getDisplay(width, height, pixelRatio);
    return { ...display, inset: HUD_INSET * getHudZoom(display) };
  }),
];

describe('건물 배치', () => {
  it.each(SCREENS)('$width x $height 전체 보기에서 건물이 HUD에 가리지 않는다', (screen) => {
    const { x, y, zoom } = clampView({ x: 0, y: 0, zoom: 0 }, screen, layout.world);
    for (const rect of [layout.roof, ...wallRects, ...layout.cells.map((c) => c.rect)]) {
      expect((rect.x - x) * zoom).toBeGreaterThanOrEqual(0);
      expect((rect.x + rect.width - x) * zoom).toBeLessThanOrEqual(screen.width);
      expect((rect.y - y) * zoom).toBeGreaterThanOrEqual(screen.inset);
      expect((rect.y + rect.height - y) * zoom).toBeLessThanOrEqual(
        screen.height - screen.inset + 0.001,
      );
    }
  });

  it('누른 곳의 호실이나 공용 공간을 찾고, 건물의 방이 아니면 null이다', () => {
    for (const { slot, rect } of layout.cells) {
      for (const [x, y] of [
        [rect.x, rect.y],
        [rect.x + rect.width - 1, rect.y + rect.height - 1],
      ] as const) {
        const target = findTargetAt(layout, x, y);
        expect(target?.kind).toBe(slot.kind);
        expect(target?.unit).toBe(slot.unit);
      }
    }
    for (const kind of ['stairs', 'elevator'] as const) {
      for (const rect of layout[kind]) {
        expect(findTargetAt(layout, rect.x, rect.y)).toEqual({ kind, rect });
      }
    }
    expect(findTargetAt(layout, layout.roof.x, layout.roof.y)).toBeNull();
  });
});

describe('호실 평면', () => {
  it.each(UNIT_PLAN_IDS)('%s 평면의 공간이 칸 안쪽을 빈틈없이 채운다', (planId) => {
    const last = getSpaceRects(planId).at(-1)!.rect;
    expect(last.x + last.width).toBe(BUILDING_METRICS.cell.width - BUILDING_METRICS.sideWall);
  });

  it('같은 층의 호실과 위아래 호실은 인테리어가 서로 다르다', () => {
    const { floors } = createBuilding(APARTMENT_PLAN, getTemporaryUnitDesign);
    const interiors = floors.map(({ slots }) => slots.map(({ unit }) => unit?.design.interiorId));
    interiors.forEach((floor, index) => {
      const units = floor.filter((id) => id !== undefined);
      expect(new Set(units).size).toBe(units.length);
      floor.forEach((id, slot) => {
        if (id !== undefined) {
          expect(interiors[index + 1]?.[slot]).not.toBe(id);
        }
      });
    });
  });
});

describe('인물 자리', () => {
  it('기본 자리의 인물이 칸막이벽에 걸치지 않는다', () => {
    for (const planId of UNIT_PLAN_IDS) {
      const { x } = getOccupantPosition(planId);
      const { rect } = getSpaceRects(planId).find(({ kind }) => kind === 'living')!;
      expect(x - person.width / 2).toBeGreaterThanOrEqual(rect.x);
      expect(x + person.width / 2).toBeLessThanOrEqual(rect.x + rect.width);
    }
  });
});

describe('건물 그림', () => {
  it.each(buildingArt.sheets.map(({ file, frames }) => [file, frames] as const))(
    '%s 파일이 좌표 파일의 모든 그림을 담을 만큼 크다',
    (file, frames) => {
      const png = readFileSync(`public/assets/images/building/${file}`);
      const [width, height] = [png.readUInt32BE(16), png.readUInt32BE(20)];
      for (const [x, y, w, h] of Object.values(frames) as number[][]) {
        expect(x! + w!).toBeLessThanOrEqual(width);
        expect(y! + h!).toBeLessThanOrEqual(height);
      }
    },
  );

  it('축소 그림이 화면 픽셀에 딱 맞도록 놓이는 위치가 모두 6의 배수다', () => {
    const rects = [
      layout.roof,
      ...wallRects,
      ...layout.stairs,
      ...layout.elevator,
      ...layout.cells.map((c) => c.rect),
    ];
    const values = [
      layout.world.width / 2,
      BUILDING_METRICS.backdropSide,
      facadeOverhang,
      ...rects.flatMap(({ x, y }) => [x, y]),
      ...[GUARD_POSITION, ...UNIT_PLAN_IDS.map(getOccupantPosition)].flatMap(({ x, y }) => [x, y]),
    ];
    expect(values.filter((value) => value % 6 !== 0)).toEqual([]);
  });

  const outdoors = ['morning', 'night', 'blackout'] as const;
  const count = (length: number): number[] => Array.from({ length }, (_, index) => index);
  const layered = (name: LayeredCell, lights: readonly ('lit' | 'unlit' | 'dark')[]): string[] =>
    lights.flatMap((light) => [cellArt(name, light), cellFrontArt(name, light)]);
  const figures = [
    'guard',
    ...count(RESIDENT_LOOKS).map((i) => `resident-${i + 1}`),
    ...count(ZOMBIE_LOOKS).map((i) => `zombie-${i + 1}`),
  ];
  const expectedArt: [string, { width: number; height: number }, string[]][] = [
    [
      '호실',
      cell,
      UNIT_PLAN_IDS.flatMap((plan) =>
        INTERIOR_IDS.flatMap((id) => layered(`unit-${plan}-${id}`, ['lit', 'unlit', 'dark'])),
      ),
    ],
    [
      '관리실과 출입구',
      cell,
      (['office', 'entrance'] as const).flatMap((name) => layered(name, ['lit', 'unlit'])),
    ],
    [
      '계단',
      { width: stairsWidth, height: cell.height },
      (['stairs', 'stairs-ground'] as const).flatMap((part) => [
        coreArt(part, 'lit'),
        coreArt(part, 'unlit'),
      ]),
    ],
    [
      '엘리베이터',
      { width: elevatorWidth, height: cell.height },
      [coreArt('elevator', 'lit'), coreArt('elevator', 'unlit')],
    ],
    [
      '밤 창',
      cell,
      [
        ...UNIT_PLAN_IDS.flatMap((plan) =>
          INTERIOR_IDS.flatMap((id) =>
            (['lit', 'dark'] as const).map((light) => nightWindowArt(`unit-${plan}-${id}`, light)),
          ),
        ),
        ...UNIT_PLAN_IDS.flatMap((plan) =>
          INTERIOR_IDS.map((id) => nightWindowArt(`unit-${plan}-${id}`, 'dark', 'blackout')),
        ),
        ...(['office', 'entrance'] as const).flatMap((name) => [
          nightWindowArt(name, 'lit'),
          nightWindowArt(name, 'unlit'),
          nightWindowArt(name, 'unlit', 'blackout'),
        ]),
      ],
    ],
    [
      '계단실의 밤 창',
      { width: stairsWidth, height: cell.height },
      (['stairs', 'stairs-ground'] as const).flatMap((part) => [
        nightWindowArt(part, 'lit'),
        nightWindowArt(part, 'unlit'),
        nightWindowArt(part, 'unlit', 'blackout'),
      ]),
    ],
    [
      '외벽',
      { width: wallWidth + facadeOverhang, height: cell.height },
      outdoors.flatMap((outdoor) => count(WALL_LOOKS).map((look) => wallArt(look, outdoor))),
    ],
    [
      '옥상',
      { width: layout.roof.width + facadeOverhang * 2, height: layout.roof.height },
      outdoors.map(roofArt),
    ],
    [
      '배경',
      {
        width: layout.world.width / 2 + BUILDING_METRICS.backdropSide,
        height: layout.world.height,
      },
      outdoors.flatMap((outdoor) => [backdropArt(outdoor, 0), backdropArt(outdoor, 1)]),
    ],
  ];

  it.each(expectedArt)('%s 그림이 모든 배율에 배치와 같은 크기로 있다', (_, size, names) => {
    for (const scale of ART_SCALES) {
      for (const name of names) {
        expect({ name, ...getArtSize(name, scale) }).toEqual({
          name,
          width: size.width / scale,
          height: size.height / scale,
        });
      }
    }
  });

  it('인물의 모든 동작과 흔적 그림이 모든 배율에 있다', () => {
    for (const scale of ART_SCALES) {
      for (const name of figures.flatMap((who) =>
        count(FIGURE_FRAMES).map((frame) => figureArt(who, frame)),
      )) {
        expect(getArtSize(name, scale).height).toBe(Math.ceil(person.height / scale));
      }
      count(TRACE_LOOKS).forEach((i) =>
        expect(() => getArtSize(`trace-${i + 1}`, scale)).not.toThrow(),
      );
    }
  });

  it('동작 그림이 모든 배율에 빠짐없이 있고, 칸의 가운데가 도트 사이에 온다', () => {
    const { person: living, zombie } = buildingArt.motions;
    for (const scale of ART_SCALES) {
      for (const who of figures) {
        const motions = who.startsWith('zombie') ? zombie : living;
        for (const [motion, { frames, size }] of Object.entries(motions)) {
          for (const frame of count(frames)) {
            const { width, height } = getArtSize(motionArt(who, motion, frame), scale);
            expect(width % 2).toBe(0);
            expect(width * scale).toBeGreaterThanOrEqual(size[0]!);
            expect(height).toBe(Math.ceil(size[1]! / scale));
          }
        }
      }
    }
  });
});

describe('카메라', () => {
  it('전체 보기에서 한 단계씩 바뀌고 양 끝에서 멈춘다', () => {
    const overview = getOverviewZoom(SCREEN, layout.world);
    expect(overview).toBe(1 / 3);
    expect(stepZoom(overview, 1, overview)).toBe(1 / 2);
    expect(stepZoom(1 / 2, 1, overview)).toBe(DEFAULT_ZOOM);
    expect(stepZoom(DEFAULT_ZOOM, 1, overview)).toBe(2);
    expect(stepZoom(MAX_ZOOM, 1, overview)).toBe(MAX_ZOOM);
    expect(stepZoom(overview, -1, overview)).toBe(overview);
  });

  it('넓은 화면에서는 1/2배가 전체 보기이고 더 축소하지 않는다', () => {
    const screen: Screen = { width: 1280, height: 720, inset: HUD_INSET * 2 };
    const overview = getOverviewZoom(screen, layout.world);
    expect(overview).toBe(1 / 2);
    expect(stepZoom(DEFAULT_ZOOM, -5, overview)).toBe(1 / 2);
  });

  it('어느 단계에서도 그림이 화면에 정수 배로 찍힌다', () => {
    const screenScales = ZOOM_STEPS.map((zoom) => zoom * getArtScale(zoom));
    expect(screenScales).toEqual([1, 1, 1, 2]);
  });

  it('건물 밖으로 나가지 않는다', () => {
    const view = clampView({ x: 9999, y: -9999, zoom: 2 }, SCREEN, layout.world);
    expect(view).toEqual({ x: layout.world.width - SCREEN.width / 2, y: 0, zoom: 2 });
  });

  it('확대해도 가리키던 곳이 그대로 있다', () => {
    const anchor = { x: 400, y: 200 };
    const view = zoomAt({ x: 100, y: 0, zoom: 1 / 2 }, 1, anchor, SCREEN, layout.world);
    expect(view.x + anchor.x).toBeCloseTo(900);
    expect(view.y + anchor.y).toBeCloseTo(400);
  });
});
