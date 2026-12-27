export const COLORS = {
  background: 0x14161f,
  panel: 0x2a2e3f,
  /** 건물 화면의 문패와 HUD가 함께 쓰는 바탕과 테두리. */
  plate: 0x141b29,
  plateEdge: 0x4a5670,
  warning: 0xd2694f,
  accent: 0xf2c14e,
  text: 0xf4f1e8,
  textMuted: 0x8d93ab,
} as const;

/** Preload에서 불러오는 폰트 이름 (Galmuri, SIL OFL 1.1). */
export const FONTS = {
  regular: 'Galmuri11',
  bold: 'Galmuri11 Bold',
} as const;

/** Galmuri11은 12px 격자로 그려진 폰트라 12의 배수에서만 픽셀이 또렷하다. */
export const FONT_SIZES = {
  body: 12,
  title: 24,
} as const;
