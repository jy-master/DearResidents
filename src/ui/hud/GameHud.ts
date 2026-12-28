import type Phaser from 'phaser';
import type { DayPhase } from '../../systems/day';
import type { BuildingLife } from '../../systems/building-life';
import type { GameSession } from '../../systems/game-session';
import type { Resident } from '../../systems/residents';
import type { Utility } from '../../systems/utilities';
import { MAX_ZOOM } from '../building/camera-view';
import type { BuildingLayout, Rect, Selection } from '../building/layout';
import { toCssColor } from '../text';
import { COLORS } from '../theme';
import { formatMinutes } from './format';
import { addIcon, ensureIconTexture } from './icons';
import { HUD_INSET } from './metrics';
import { PixelText } from './PixelText';
import { TargetCard, type CardActions } from './TargetCard';
import { BUTTON_HEIGHT, TextButton } from './TextButton';

const EDGE = 12;
const MENU_WIDTH = 84;
const PHASE_WIDTH = 112;
/** 배율 표시와 양옆 버튼을 합친 폭. */
const ZOOM_WIDTH = 94;
const GAP = 10;
const BAND_ALPHA = 0.88;

const PHASE_NAMES: Record<DayPhase, string> = { morning: '아침', night: '밤' };
const UTILITY_LABELS: Record<Utility, { name: string; off: string }> = {
  electricity: { name: '전기', off: '끊김' },
  water: { name: '수도', off: '끊김' },
  elevator: { name: '엘리베이터', off: '멈춤' },
};
const UTILITIES = Object.keys(UTILITY_LABELS) as Utility[];

export interface HudActions extends CardActions {
  onAdvancePhase: () => void;
  onZoom: (steps: number) => void;
  onExit: () => void;
  canAdvancePhase: () => boolean;
}

/** 건물 위에 겹치는 최소한의 표시. 위쪽 띠와 아래쪽 한 줄에만 둔다. */
export class GameHud {
  readonly container: Phaser.GameObjects.Container;
  private width = 0;
  private readonly band: Phaser.GameObjects.Rectangle;
  private readonly bandEdge: Phaser.GameObjects.Rectangle;
  private readonly day: PixelText;
  private readonly phaseIcon: Phaser.GameObjects.Image;
  private readonly phase: PixelText;
  private readonly time: PixelText;
  private readonly utilities: {
    utility: Utility;
    icon: Phaser.GameObjects.Image;
    text: PixelText;
  }[];
  private readonly menuButton: TextButton;
  private readonly phaseButton: TextButton;
  private readonly zoomPlate: Phaser.GameObjects.Rectangle;
  private readonly zoomText: PixelText;
  private readonly zoomOut: TextButton;
  private readonly zoomIn: TextButton;
  private readonly progress: Phaser.GameObjects.Graphics;
  private readonly card: TargetCard;
  private readonly unitRects: ReadonlyMap<number, Rect>;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly session: GameSession,
    life: BuildingLife,
    layout: BuildingLayout,
    private readonly modeName: string,
    private readonly actions: HudActions,
  ) {
    this.unitRects = new Map(
      layout.cells.flatMap(({ slot, rect }) => (slot.unit ? [[slot.unit.number, rect]] : [])),
    );
    this.container = scene.add.container();
    this.progress = this.add(scene.add.graphics());
    // 어떤 그림 위에서도 글자가 읽히게 하고, 띠를 눌러도 뒤의 건물이 눌리지 않게 막는다.
    this.band = this.add(
      scene.add
        .rectangle(0, 0, 1, HUD_INSET - 1, COLORS.plate, BAND_ALPHA)
        .setOrigin(0)
        .setInteractive(),
    );
    this.bandEdge = this.add(
      scene.add.rectangle(0, HUD_INSET - 1, 1, 1, COLORS.plateEdge).setOrigin(0),
    );

    this.day = this.add(new PixelText(scene, EDGE, 8, '', COLORS.text, 'title'));
    this.phaseIcon = this.add(addIcon(scene, 0, 9, 'sun'));
    this.phase = this.add(new PixelText(scene, 0, 7));
    this.time = this.add(new PixelText(scene, 0, 22, '', 0xc0c9d4));

    this.menuButton = this.add(
      new TextButton(scene, 0, 11, MENU_WIDTH, '메뉴 [ESC]', actions.onExit),
    );
    this.utilities = UTILITIES.map((utility) => ({
      utility,
      icon: this.add(addIcon(scene, 0, 17, utility)),
      text: this.add(new PixelText(scene, 0, 15)),
    }));

    this.phaseButton = this.add(
      new TextButton(scene, 0, 0, PHASE_WIDTH, '', actions.onAdvancePhase),
    );
    this.zoomPlate = this.add(
      scene.add
        .rectangle(EDGE, 0, ZOOM_WIDTH, BUTTON_HEIGHT, COLORS.plate, BAND_ALPHA)
        .setOrigin(0)
        .setInteractive(),
    );
    this.zoomOut = this.add(
      new TextButton(scene, EDGE, 0, BUTTON_HEIGHT, '-', () => actions.onZoom(-1)),
    );
    this.zoomText = this.add(new PixelText(scene, 0, 0));
    this.zoomIn = this.add(
      new TextButton(scene, EDGE + ZOOM_WIDTH - BUTTON_HEIGHT, 0, BUTTON_HEIGHT, '+', () =>
        actions.onZoom(1),
      ),
    );

    this.card = new TargetCard(scene, session, life, actions);
    this.add(this.card.container);
  }

  /** 화면 크기에 맞춰 가장자리에 붙인다. */
  layout(width: number, height: number): void {
    this.width = width;
    this.band.setSize(width, HUD_INSET - 1).setInteractive();
    this.bandEdge.setSize(width, 1);
    this.menuButton.setX(width - EDGE - MENU_WIDTH);
    const bottomY = height - (HUD_INSET + BUTTON_HEIGHT) / 2;
    this.phaseButton.setPosition(width - EDGE - PHASE_WIDTH, bottomY);
    [this.zoomPlate, this.zoomOut, this.zoomIn].forEach((item) => item.setY(bottomY));
    this.zoomText.setY(bottomY + 4);
    this.card.layout({
      left: EDGE + ZOOM_WIDTH + GAP,
      right: width - EDGE - PHASE_WIDTH - GAP,
      centerY: height - HUD_INSET / 2,
    });
    this.refreshStatus();
  }

  refresh(target: Selection | null, team: ReadonlySet<Resident['id']>): void {
    this.refreshStatus();
    this.phaseButton.setLabel(this.getPhaseLabel()).setEnabled(this.actions.canAdvancePhase());
    this.card.refresh(target, team);
  }

  private getPhaseLabel(): string {
    const { day, phase, explorations, homecomings } = this.session;
    if (explorations.length > 0) {
      return '탐색 중';
    }
    if (homecomings.length > 0) {
      return '돌아오는 중';
    }
    if (day === 0) {
      return this.actions.canAdvancePhase() ? '1일차 아침 [N]' : '0일차 밤';
    }
    return phase === 'morning' ? '밤으로 [N]' : '다음 날로 [N]';
  }

  /** 카메라와 시간에 따라 매 프레임 달라지는 표시. */
  update(toScreenRect: (rect: Rect) => Rect): void {
    const time = this.session.isExplorationTime
      ? `남은 시간 ${formatMinutes(this.session.remainingMinutes)}`
      : '';
    if (this.time.text !== time) {
      this.time.setText(time);
    }
    this.drawProgress(toScreenRect);
    this.card.update();
  }

  setZoom(zoom: number, overviewZoom: number): void {
    const label = zoom === overviewZoom ? '전체' : `${zoom}배`;
    this.zoomText.setText(label);
    this.zoomText.setX(Math.round(EDGE + (ZOOM_WIDTH - this.zoomText.width) / 2));
    this.zoomOut.setEnabled(zoom > overviewZoom);
    this.zoomIn.setEnabled(zoom < MAX_ZOOM);
  }

  /** 탐색 중인 호실 아래쪽에 진행 막대를 그린다. */
  private drawProgress(toScreenRect: (rect: Rect) => Rect): void {
    this.progress.clear();
    for (const { unitNumber, totalMinutes, remainingMinutes } of this.session.explorations) {
      const rect = toScreenRect(this.unitRects.get(unitNumber)!);
      const width = rect.width - 12;
      const y = rect.y + rect.height - 10;
      const done = Math.round((width - 2) * (1 - remainingMinutes / totalMinutes));
      this.progress.fillStyle(COLORS.plate).fillRect(rect.x + 6, y, width, 5);
      this.progress.fillStyle(COLORS.accent).fillRect(rect.x + 7, y + 1, done, 3);
    }
  }

  /** 위쪽 띠의 날짜와 설비 상태. 자리가 모자라면 모드 이름을 뺀다. */
  private refreshStatus(): void {
    const { phase, day, isExplorationTime } = this.session;
    const isMorning = phase === 'morning';
    this.day.setText(`${day}일차`);
    const x = EDGE + Math.ceil(this.day.width) + GAP;
    this.phaseIcon
      .setTexture(ensureIconTexture(this.scene, isMorning ? 'sun' : 'moon'))
      .setTint(isMorning ? COLORS.accent : 0xa9b8e0)
      .setX(x);
    // 탐색할 수 없는 밤에는 남은 시간이 없어 한 줄만 보인다.
    this.phaseIcon.setY(isExplorationTime ? 9 : 17);
    this.phase.setPosition(x + 16, isExplorationTime ? 7 : 15);
    this.time.setX(x);

    const utilitiesLeft = this.refreshUtilities();
    this.phase.setText(`${PHASE_NAMES[phase]} · ${this.modeName}`);
    if (this.phase.x + this.phase.width + GAP > utilitiesLeft) {
      this.phase.setText(PHASE_NAMES[phase]);
    }
  }

  /** 오른쪽부터 채우고, 맨 왼쪽 표시의 x를 돌려준다. */
  private refreshUtilities(): number {
    const status = this.session.utilities;
    let right = this.width - EDGE - MENU_WIDTH - 16;
    for (const { utility, icon, text } of [...this.utilities].reverse()) {
      const { name, off } = UTILITY_LABELS[utility];
      const isOn = status[utility];
      text
        .setText(isOn ? name : `${name} ${off}`)
        .setColor(toCssColor(isOn ? COLORS.text : COLORS.warning));
      icon.setTint(isOn ? COLORS.accent : COLORS.warning);
      text.setX(right - Math.ceil(text.width));
      icon.setX(text.x - 14);
      right = icon.x - 14;
    }
    return right + 14;
  }

  private add<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.container.add(object);
    return object;
  }
}
