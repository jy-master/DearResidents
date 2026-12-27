import Phaser from 'phaser';
import { toCssColor } from '../text';
import { COLORS, FONTS, FONT_SIZES } from '../theme';

/** 글자 가장자리의 반투명 픽셀을 없애 도트처럼 또렷한 글자. 기준점은 왼쪽 위다. */
export class PixelText extends Phaser.GameObjects.Text {
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    content = '',
    color: number = COLORS.text,
    size: keyof typeof FONT_SIZES = 'body',
  ) {
    super(scene, x, y, content, {
      fontFamily: `"${size === 'title' ? FONTS.bold : FONTS.regular}", sans-serif`,
      fontSize: FONT_SIZES[size],
      color: toCssColor(color),
    });
    scene.add.existing(this);
  }

  override updateText(): this {
    super.updateText();
    const { canvas, context, renderer } = this;
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 3; i < pixels.data.length; i += 4) {
      pixels.data[i] = pixels.data[i]! >= 128 ? 255 : 0;
    }
    context.putImageData(pixels, 0, 0);
    if (renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer) {
      const { source } = this.frame;
      source.glTexture = renderer.canvasToTexture(canvas, source.glTexture ?? undefined, true);
    }
    return this;
  }
}
