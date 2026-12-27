// @ts-check
// Fitted by pixelcore's tone.mjs: do not edit it. After a change of paint or light, fit again:
//   node $S/scripts/tone.mjs fit main.js --out fitted.js
// 12 moments of a 16 s loop, drawn without a browser (bounce light in one pass). Moved by the snap (Oklab distance x 100): mean 0.99, p95 2.20, 0.1 % of the px change hue.
// Flat steps in smooth gradients: 1.4 % of the px, the widest 49 px along the row at 312,232 in moment 10 (--smooth 0.2, from the picture).
export const KEPT = {};
/** the light on everything else, by hue, dark to light (_1, _2 … from dull to vivid) */
export const FITTED = {
  neutral_1: [0x0b0d15, 0x261c1c, 0x21272f, 0x323033, 0x3e3a3a, 0x4c4545, 0x564d47, 0x4d545d, 0x605f5f, 0x6d6a69], // the sky 70 %, ROAD 11 %
  neutral_2: [0x10141d, 0x171d26, 0x332923, 0x333b46, 0x473e34, 0x3a4b4d, 0x4c574e, 0x60544d, 0x4b5e60, 0x54616c, 0x807368], // the sky 43 %, paints in no ramp by name 15 %, PAINT 13 %
  orange_1: [0x140406, 0x2b0909, 0x372224, 0x472b29, 0x433227, 0x55332b, 0x5c3d2b, 0x684e39, 0x6d5d51, 0x7c644e, 0x927f6e, 0xa4876b, 0xac9680, 0xc8a684, 0xbcaa95], // CONC 30 %, BRICK 30 %, WOOD 14 %
  orange_2: [0x410f0e, 0x561511, 0x691b13, 0x673c32, 0x72442f, 0x824c34, 0x915936, 0x927250, 0x9e7034, 0xad693d, 0xbd9269, 0xd98830, 0xfd6a50, 0xdda56d, 0xf2a539, 0xd8b891], // BRICK 33 %, WOOD 23 %, CONC 13 %
  yellow: [0x6a6a51, 0xf8ca48, 0xebd194, 0xfcf3af], // WARM 68 %, PAINT 23 %
  teal: [0x264b42], // GREEN 100 %
  cyan: [0x21383a, 0x2e4246], // PAINT 87 %
  blue: [0x11283b, 0x262f3b, 0x1d3d54, 0x294b62, 0x385e73], // ROAD 69 %
};
/** the whole palette: env.palette = PALETTE, or registerPalette(name, PALETTE) */
export const PALETTE = [...new Set([...Object.values(KEPT), ...Object.values(FITTED)].flat())];
