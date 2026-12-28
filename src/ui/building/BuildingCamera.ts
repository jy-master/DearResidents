import Phaser from 'phaser';
import {
  clampView,
  DEFAULT_ZOOM,
  getOverviewZoom,
  stepZoom,
  zoomAt,
  type CameraView,
  type Screen,
} from './camera-view';
import type { Point, Rect, Size } from './layout';

/** 이보다 적게 움직이고 떼면 끌기가 아니라 누르기로 본다(게임 px). */
const DRAG_THRESHOLD = 6;
/** 키 이동 속도(게임 px/초). */
const KEY_PAN_SPEED = 400;
/** 안내하는 곳으로 화면을 옮길 때 1초에 다가가는 정도. */
const GLIDE_RATE = 5;
/** 휠과 트랙패드가 한 번에 여러 단계를 건너뛰지 않게 하는 간격. */
const WHEEL_INTERVAL_MS = 180;
/** 두 손가락 거리가 이만큼 변할 때마다 한 단계 확대·축소한다. */
const PINCH_STEP_RATIO = 1.4;

interface CameraCallbacks {
  /** 끌지 않고 누른 곳의 월드 좌표. */
  onTap: (x: number, y: number) => void;
  /** 배율이나 화면 크기가 바뀌었다. */
  onZoom: (zoom: number, overviewZoom: number) => void;
}

type PanKey = 'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd';

/** 건물 영역의 확대·축소와 이동. 씬의 update에서 update()를 불러야 키 이동이 동작한다. */
export class BuildingCamera {
  private view: CameraView = { x: 0, y: 0, zoom: DEFAULT_ZOOM };
  /** 보던 곳(월드 좌표). 창 크기가 바뀌면 다시 이곳을 가운데에 둔다. */
  private focus: Point;
  private drag: { pointer: Phaser.Input.Pointer; x: number; y: number; moved: boolean } | null =
    null;
  private pinchDistance: number | null = null;
  /** 스스로 옮겨 가는 중이면 가운데에 둘 곳. 플레이어가 화면을 움직이면 멈춘다. */
  private glideTarget: Point | null = null;
  private lastWheelAt = -Infinity;
  private readonly keys: Record<PanKey, Phaser.Input.Keyboard.Key> | undefined;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly camera: Phaser.Cameras.Scene2D.Camera,
    private readonly world: Size,
    private screen: Screen,
    start: Point,
    private readonly callbacks: CameraCallbacks,
  ) {
    camera.setOrigin(0);
    this.focus = start;
    this.centerOnFocus();

    const { input } = scene;
    input.on(
      Phaser.Input.Events.POINTER_DOWN,
      (pointer: Phaser.Input.Pointer, over: readonly unknown[]) =>
        this.handleDown(pointer, over.length > 0),
    );
    input.on(Phaser.Input.Events.POINTER_MOVE, (pointer: Phaser.Input.Pointer) =>
      this.handleMove(pointer),
    );
    input.on(Phaser.Input.Events.POINTER_UP, (pointer: Phaser.Input.Pointer) =>
      this.handleUp(pointer),
    );
    input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, () => this.cancelDrag());
    input.on(
      Phaser.Input.Events.POINTER_WHEEL,
      (pointer: Phaser.Input.Pointer, over: readonly unknown[], _dx: number, dy: number) => {
        if (dy === 0 || over.length > 0) {
          return;
        }
        if (scene.time.now - this.lastWheelAt >= WHEEL_INTERVAL_MS) {
          this.lastWheelAt = scene.time.now;
          this.zoomBy(dy < 0 ? 1 : -1, pointer);
        }
      },
    );
    this.keys = input.keyboard?.addKeys({
      up: 'UP',
      down: 'DOWN',
      left: 'LEFT',
      right: 'RIGHT',
      w: 'W',
      a: 'A',
      s: 'S',
      d: 'D',
    }) as Record<PanKey, Phaser.Input.Keyboard.Key> | undefined;
  }

  /** 창 크기가 바뀌어도 보던 곳을 계속 보여 준다. */
  resize(screen: Screen): void {
    this.screen = screen;
    this.centerOnFocus();
  }

  /**
   * 버튼과 키로 단계를 바꾼다. 고른 곳(target)이 화면 안에 있으면 그 자리에 그대로 두고,
   * 없거나 화면 밖이면 보던 곳의 가운데를 유지한다.
   */
  zoomStep(steps: number, target: Rect | null): void {
    const center = target && {
      x: target.x + target.width / 2,
      y: target.y + target.height / 2,
    };
    const anchor = center && this.toScreen(center);
    const isVisible =
      anchor !== null &&
      anchor.x >= 0 &&
      anchor.y >= 0 &&
      anchor.x <= this.screen.width &&
      anchor.y <= this.screen.height;
    this.zoomBy(steps, isVisible ? anchor : this.screenCenter);
  }

  /** 그곳이 가운데에 오도록 화면을 부드럽게 옮긴다. */
  glideTo({ x, y, width, height }: Rect): void {
    this.glideTarget = { x: x + width / 2, y: y + height / 2 };
  }

  /** 월드 좌표가 보이는 화면 좌표. */
  toScreen({ x, y }: Point): Point {
    const { scrollX, scrollY, zoom } = this.camera;
    return { x: Math.round((x - scrollX) * zoom), y: Math.round((y - scrollY) * zoom) };
  }

  /** 월드의 사각형이 화면에서 차지하는 자리. */
  toScreenRect(rect: Rect): Rect {
    const { zoom } = this.camera;
    return {
      ...this.toScreen(rect),
      width: Math.round(rect.width * zoom),
      height: Math.round(rect.height * zoom),
    };
  }

  private get screenCenter(): Point {
    return { x: this.screen.width / 2, y: this.screen.height / 2 };
  }

  private centerOnFocus(): void {
    const { zoom } = this.view;
    const { x, y } = this.focus;
    this.show({
      x: x - this.screenCenter.x / zoom,
      y: y - this.screenCenter.y / zoom,
      zoom,
    });
  }

  /** 화면 좌표 anchor를 기준으로 단계를 바꾼다. */
  private zoomBy(steps: number, anchor: Point): void {
    const { view, screen, world } = this;
    const zoom = stepZoom(view.zoom, steps, getOverviewZoom(screen, world));
    this.apply(zoomAt(view, zoom, anchor, screen, world));
  }

  update(deltaMs: number): void {
    this.glide(deltaMs);
    if (!this.keys) {
      return;
    }
    const { up, down, left, right, w, a, s, d } = this.keys;
    const dx = Number(right.isDown || d.isDown) - Number(left.isDown || a.isDown);
    const dy = Number(down.isDown || s.isDown) - Number(up.isDown || w.isDown);
    if (dx !== 0 || dy !== 0) {
      const distance = (KEY_PAN_SPEED * deltaMs) / 1000;
      this.panBy(dx * distance, dy * distance);
    }
  }

  private glide(deltaMs: number): void {
    const { glideTarget: target, view } = this;
    if (!target) {
      return;
    }
    const { width, height } = this.screen;
    const { x, y } = clampView(
      {
        x: target.x - width / view.zoom / 2,
        y: target.y - height / view.zoom / 2,
        zoom: view.zoom,
      },
      this.screen,
      this.world,
    );
    const isNear = Math.hypot(x - view.x, y - view.y) * view.zoom < 1;
    const ratio = isNear ? 1 : 1 - Math.exp((-GLIDE_RATE * deltaMs) / 1000);
    this.apply({
      x: view.x + (x - view.x) * ratio,
      y: view.y + (y - view.y) * ratio,
      zoom: view.zoom,
    });
    this.glideTarget = isNear ? null : target;
  }

  private panBy(screenX: number, screenY: number): void {
    const { x, y, zoom } = this.view;
    this.apply({ x: x + screenX / zoom, y: y + screenY / zoom, zoom });
  }

  /** 사용자가 움직이거나 확대·축소한 결과. 이제 이 화면의 가운데가 보던 곳이 된다. */
  private apply(view: CameraView): void {
    this.glideTarget = null;
    this.show(view);
    const { x, y, zoom } = this.view;
    this.focus = { x: x + this.screenCenter.x / zoom, y: y + this.screenCenter.y / zoom };
  }

  private show(view: CameraView): void {
    this.view = clampView(view, this.screen, this.world);
    const { x, y, zoom } = this.view;
    // 화면 픽셀에 맞춰 놓아야 이동 중에도 도트가 흔들리지 않는다.
    this.camera.setZoom(zoom).setScroll(Math.round(x * zoom) / zoom, Math.round(y * zoom) / zoom);
    this.callbacks.onZoom(zoom, getOverviewZoom(this.screen, this.world));
  }

  /** 화면 위의 버튼이나 정보 표시(isOverHud)에서 시작한 누르기는 건물로 보내지 않는다. */
  private handleDown(pointer: Phaser.Input.Pointer, isOverHud: boolean): void {
    if (this.getPinch()) {
      this.cancelDrag();
      return;
    }
    if (!isOverHud) {
      this.drag = { pointer, x: pointer.x, y: pointer.y, moved: false };
    }
  }

  private handleMove(pointer: Phaser.Input.Pointer): void {
    const pinch = this.getPinch();
    if (pinch) {
      this.handlePinch(pinch);
      return;
    }
    this.pinchDistance = null;
    const { drag } = this;
    if (!drag || drag.pointer !== pointer) {
      return;
    }
    if (!pointer.isDown) {
      this.cancelDrag();
      return;
    }
    const dx = pointer.x - drag.x;
    const dy = pointer.y - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) {
      return;
    }
    this.drag = { pointer, x: pointer.x, y: pointer.y, moved: true };
    this.panBy(-dx, -dy);
  }

  private handleUp(pointer: Phaser.Input.Pointer): void {
    const { drag, view } = this;
    this.pinchDistance = null;
    if (drag?.pointer !== pointer) {
      return;
    }
    this.cancelDrag();
    if (!drag.moved && pointer.button === 0) {
      this.callbacks.onTap(view.x + pointer.x / view.zoom, view.y + pointer.y / view.zoom);
    }
  }

  private cancelDrag(): void {
    this.drag = null;
  }

  private getPinch(): { distance: number; x: number; y: number } | null {
    const { pointer1, pointer2 } = this.scene.input;
    if (!pointer1?.isDown || !pointer2?.isDown) {
      return null;
    }
    const x = (pointer1.x + pointer2.x) / 2;
    const y = (pointer1.y + pointer2.y) / 2;
    return { distance: Math.hypot(pointer1.x - pointer2.x, pointer1.y - pointer2.y), x, y };
  }

  private handlePinch({ distance, x, y }: { distance: number; x: number; y: number }): void {
    this.cancelDrag();
    this.pinchDistance ??= distance;
    const ratio = distance / this.pinchDistance;
    if (ratio >= PINCH_STEP_RATIO || ratio <= 1 / PINCH_STEP_RATIO) {
      this.pinchDistance = distance;
      this.zoomBy(ratio > 1 ? 1 : -1, { x, y });
    }
  }
}
