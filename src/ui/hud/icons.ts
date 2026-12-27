import type Phaser from 'phaser';

/** 한 글자가 한 픽셀이다. 색은 tint로 입힌다. */
const ICONS = {
  sun: [
    '.....#.....',
    '.#...#...#.',
    '..#.....#..',
    '....###....',
    '...#####...',
    '##.#####.##',
    '...#####...',
    '....###....',
    '..#.....#..',
    '.#...#...#.',
    '.....#.....',
  ],
  moon: [
    '....###....',
    '..###......',
    '.###.......',
    '.###.......',
    '####.......',
    '####.......',
    '#####.....#',
    '.######.##.',
    '.#########.',
    '..#######..',
    '....###....',
  ],
  electricity: [
    '.....###...',
    '....###....',
    '....###....',
    '...###.....',
    '..#######..',
    '..######...',
    '.....##....',
    '....##.....',
    '....#......',
    '...##......',
    '...#.......',
  ],
  water: [
    '.....#.....',
    '.....#.....',
    '....###....',
    '....###....',
    '...#####...',
    '..#######..',
    '..##.####..',
    '..##.####..',
    '..###..##..',
    '...#####...',
    '....###....',
  ],
  elevator: [
    '.#########.',
    '.#...#...#.',
    '.#...#...#.',
    '.#...#...#.',
    '.#...#...#.',
    '.#..###..#.',
    '.#...#...#.',
    '.#...#...#.',
    '.#...#...#.',
    '.#...#...#.',
    '.#########.',
  ],
} as const;

export type IconName = keyof typeof ICONS;

export function addIcon(
  scene: Phaser.Scene,
  x: number,
  y: number,
  name: IconName,
): Phaser.GameObjects.Image {
  return scene.add.image(x, y, ensureIconTexture(scene, name)).setOrigin(0);
}

export function ensureIconTexture(scene: Phaser.Scene, name: IconName): string {
  const key = `hud-icon-${name}`;
  if (!scene.textures.exists(key)) {
    const rows = ICONS[name];
    const texture = scene.textures.createCanvas(key, rows[0].length, rows.length)!;
    texture.context.fillStyle = '#ffffff';
    rows.forEach((row, y) =>
      [...row].forEach((pixel, x) => {
        if (pixel === '#') {
          texture.context.fillRect(x, y, 1, 1);
        }
      }),
    );
    texture.refresh();
  }
  return key;
}
