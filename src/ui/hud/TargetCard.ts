import Phaser from 'phaser';
import type { UnitContent } from '../../systems/building';
import type { Activity, BuildingLife, LivingCharacter } from '../../systems/building-life';
import type { ExploreBlock, GameSession } from '../../systems/game-session';
import type { Resident } from '../../systems/residents';
import type { Selection, Size, Target } from '../building/layout';
import { getResidentLook } from '../building/looks';
import { ensurePortraitTexture, PORTRAIT_SIZE } from '../building/textures';
import { COLORS } from '../theme';
import { formatMinutes } from './format';
import { PixelText } from './PixelText';
import { BUTTON_HEIGHT, TextButton } from './TextButton';

const PADDING = 10;
const GAP = 10;
/** 카드 높이는 얼굴 한 줄에 맞춘다. */
const PORTRAIT_BOX = PORTRAIT_SIZE + 4;
const PORTRAIT_GAP = 4;
const PORTRAIT_MARGIN = 6;
const HEIGHT = PORTRAIT_BOX + PORTRAIT_MARGIN * 2;
const LINE_HEIGHT = 16;
/** 사람을 고르는 동안 글자가 바뀌어도 얼굴과 버튼이 움직이지 않게 잡아 두는 글자 자리. */
const INFO_WIDTH = 168;
const BUTTON_WIDTH = 84;

const PUBLIC_NAMES: Record<Exclude<Target['kind'], 'unit'>, string> = {
  office: '관리실',
  entrance: '출입구',
  stairs: '계단',
  elevator: '엘리베이터',
};
const CONTENT_NAMES: Record<UnitContent, string> = {
  resident: '생존 입주민',
  zombie: '좀비 있음',
  empty: '빈집',
};
const BLOCK_MESSAGES: Partial<Record<ExploreBlock, string>> = {
  'not-morning': '탐색은 아침에 할 수 있습니다',
  'no-members': '보낼 사람을 고르세요',
  'not-enough-time': '남은 시간이 모자랍니다',
};

/** 사람과 좀비가 지금 하는 일. 호실을 오가는 일은 getActivityLabel에서 호수를 붙인다. */
const ACTIVITY_NAMES: Record<Exclude<Activity, 'going' | 'searching'>, string> = {
  rest: '쉬는 중',
  stroll: '거니는 중',
  cook: '요리하는 중',
  eat: '식사하는 중',
  sleep: '자는 중',
  clean: '청소하는 중',
  water: '화분에 물 주는 중',
  tidy: '살림을 살피는 중',
  returning: '돌아오는 중',
  wander: '서성이는 중',
};

export interface CardActions {
  onToggleMember: (residentId: Resident['id']) => void;
  onExplore: () => void;
  /** 규칙으로는 보낼 수 있어도 지금은 막아야 할 때 보여 줄 말. */
  getExploreNotice: (unitNumber: number) => string | null;
}

/** 카드가 들어갈 자리. 아래쪽 버튼들 사이다. */
interface CardArea {
  left: number;
  right: number;
  /** 카드 맨 아랫줄의 가운데. */
  centerY: number;
}

/** 화면 아래 가운데에 고정된, 고른 곳의 정보와 그 자리에서 고르는 행동. */
export class TargetCard {
  readonly container: Phaser.GameObjects.Container;
  private target: Selection | null = null;
  private team: ReadonlySet<Resident['id']> = new Set();
  private area: CardArea = { left: 0, right: 0, centerY: 0 };
  /** 보이는 탐색 버튼이 켜져 있는지. 버튼이 없으면 null이다. */
  private canExplore: boolean | null = null;
  /** 시간이 흐르며 내용만 바뀌는 글자. */
  private live: { text: PixelText; getLabel: () => string | null } | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly session: GameSession,
    private readonly life: BuildingLife,
    private readonly actions: CardActions,
  ) {
    this.container = scene.add.container();
  }

  layout(area: CardArea): void {
    this.area = area;
    this.refresh(this.target, this.team);
  }

  /** 고른 곳과 게임 상태에 맞게 내용을 새로 만든다. */
  refresh(target: Selection | null, team: ReadonlySet<Resident['id']>): void {
    this.target = target;
    this.team = team;
    this.live = null;
    this.canExplore = null;
    this.container.removeAll(true);
    const content = target?.kind === 'character' ? this.life.find(target.id) : target;
    if (!content) {
      return;
    }

    const edge = this.scene.add.rectangle(0, 0, 1, 1, COLORS.plateEdge).setOrigin(0);
    const face = this.scene.add.rectangle(1, 1, 1, 1, COLORS.plate).setOrigin(0);
    this.container.add([edge, face]);
    const { width, height } = this.addContent(content);
    // 카드를 눌러도 뒤의 건물이 눌리지 않게 막는다.
    edge.setSize(width, height).setInteractive();
    face.setSize(width - 2, height - 2);

    const { left, right, centerY } = this.area;
    this.container.setPosition(
      Math.round((left + right - width) / 2),
      centerY + HEIGHT / 2 - height,
    );
  }

  /** 시간이 흐르며 달라지는 표시. 다른 탐색이 도는 동안 시간이 모자라게 되면 버튼도 꺼진다. */
  update(): void {
    if (this.canExplore !== null && this.canExplore !== (this.getBlockMessage() === null)) {
      this.refresh(this.target, this.team);
    }
    const label = this.live?.getLabel();
    if (label && this.live?.text.text !== label) {
      this.live?.text.setText(label);
    }
  }

  private addContent(content: LivingCharacter | Target): Size {
    if ('body' in content) {
      return this.addCharacter(content);
    }
    return content.unit ? this.addUnit(content.unit.number) : this.addPublic(content.kind);
  }

  /** 얼굴, 이름과 지금 하는 일. */
  private addCharacter(character: LivingCharacter): Size {
    const { id, look, kind } = character;
    const resident = this.session.residents.find((item) => item.id === id);
    const { key } = ensurePortraitTexture(this.scene, look);
    this.container.add([
      this.scene.add
        .rectangle(PADDING, PORTRAIT_MARGIN, PORTRAIT_BOX, PORTRAIT_BOX, COLORS.panel)
        .setOrigin(0),
      this.scene.add.image(PADDING + 2, PORTRAIT_MARGIN + 2, key).setOrigin(0),
    ]);
    const x = PADDING + PORTRAIT_BOX + GAP;
    this.addText(x, getLineY(0), resident?.name ?? (kind === 'zombie' ? '좀비' : '입주민'));
    const getLabel = (): string => getActivityLabel(character);
    const color = kind === 'zombie' ? COLORS.warning : COLORS.accent;
    this.live = { text: this.addText(x, getLineY(1), getLabel(), color), getLabel };
    return { width: x + INFO_WIDTH + PADDING, height: HEIGHT };
  }

  private addPublic(kind: Exclude<Target['kind'], 'unit'>): Size {
    const isStopped = kind === 'elevator' && !this.session.utilities.elevator;
    return this.addInfo(PUBLIC_NAMES[kind], isStopped ? '멈춤' : '', COLORS.warning);
  }

  private addUnit(unitNumber: number): Size {
    const title = `${unitNumber}호`;
    const view = this.session.getUnitView(unitNumber);
    switch (view.status) {
      case 'explored':
        return this.addInfo(
          title,
          CONTENT_NAMES[view.content],
          view.content === 'zombie' ? COLORS.warning : COLORS.text,
        );
      case 'exploring': {
        const size = this.addInfo(`${title} 탐색 중`, '', undefined, INFO_WIDTH);
        const getLabel = (): string | null => this.getRemainingLabel(unitNumber);
        const text = this.addText(PADDING, getLineY(1), getLabel() ?? '', COLORS.accent);
        this.live = { text, getLabel };
        return size;
      }
      case 'unexplored':
        return this.session.isExplorationTime
          ? this.addTeamPicker(`${title} 미확인`)
          : this.addInfo(`${title} 미확인`, BLOCK_MESSAGES['not-morning']!, COLORS.textMuted);
    }
  }

  private getRemainingLabel(unitNumber: number): string | null {
    const view = this.session.getUnitView(unitNumber);
    if (view.status !== 'exploring') {
      return null;
    }
    const { members, travelMinutesLeft, remainingMinutes } = view.exploration;
    return travelMinutesLeft > 0
      ? `${members.length}명 · 도착까지 ${formatMinutes(travelMinutesLeft)}`
      : `${members.length}명 · ${formatMinutes(remainingMinutes)} 남음`;
  }

  /** 고른 사람을 보낼 수 있으면 null, 없으면 이유. */
  private getBlockMessage(): string | null {
    const { target, team, session } = this;
    if (!target?.unit) {
      return null;
    }
    const { number } = target.unit;
    const block = session.getExploreBlock(number, [...team]);
    return (
      this.actions.getExploreNotice(number) ??
      (block && (BLOCK_MESSAGES[block] ?? '지금은 보낼 수 없습니다'))
    );
  }

  /** 두 줄 글자만 있는 카드. 아랫줄이 없으면 한 줄을 가운데에 둔다. */
  private addInfo(title: string, status: string, statusColor?: number, minWidth = 0): Size {
    const isSingle = status === '' && minWidth === 0;
    const texts = [
      this.addText(PADDING, isSingle ? (HEIGHT - 14) / 2 : getLineY(0), title),
      this.addText(PADDING, getLineY(1), status, statusColor),
    ];
    const textWidth = Math.max(minWidth, ...texts.map((text) => Math.ceil(text.width)));
    return { width: textWidth + PADDING * 2, height: HEIGHT };
  }

  /** 보낼 사람을 고르고 바로 보낸다. 자리가 모자라면 얼굴을 여러 줄로 쌓는다. */
  private addTeamPicker(title: string): Size {
    const { residents } = this.session;
    const { team, area } = this;
    const step = PORTRAIT_BOX + PORTRAIT_GAP;
    const fixedWidth = PADDING * 2 + INFO_WIDTH + GAP + GAP + BUTTON_WIDTH;
    const room = area.right - area.left - fixedWidth + PORTRAIT_GAP;
    const columns = Math.min(residents.length, Math.max(1, Math.floor(room / step)));
    const rows = Math.ceil(residents.length / columns);
    const portraitsWidth = columns * step - PORTRAIT_GAP;
    const height = HEIGHT + (rows - 1) * step;

    const message = this.getBlockMessage();
    this.canExplore = message === null;
    const top = (height - HEIGHT) / 2;
    this.addText(PADDING, top + getLineY(0), `${title} · ${team.size}명`);
    this.addText(
      PADDING,
      top + getLineY(1),
      message ?? this.getTimeLabel(),
      message ? COLORS.textMuted : COLORS.accent,
    );
    residents.forEach((resident, index) => {
      this.addPortrait(
        resident,
        PADDING + INFO_WIDTH + GAP + (index % columns) * step,
        PORTRAIT_MARGIN + Math.floor(index / columns) * step,
        team.has(resident.id),
      );
    });
    this.container.add(
      new TextButton(
        this.scene,
        PADDING + INFO_WIDTH + GAP + portraitsWidth + GAP,
        (height - BUTTON_HEIGHT) / 2,
        BUTTON_WIDTH,
        '탐색 [E]',
        this.actions.onExplore,
      ).setEnabled(this.canExplore),
    );
    return { width: fixedWidth + portraitsWidth, height };
  }

  /** 가는 시간과 뒤지는 시간. */
  private getTimeLabel(): string {
    const { target, team, session } = this;
    const travel = target?.unit ? session.getTravelMinutes(target.unit.number, [...team]) : 0;
    const search = session.getExplorationMinutes(Math.max(team.size, 1));
    return `이동 ${formatMinutes(travel)} + 탐색 ${formatMinutes(search)}`;
  }

  /** 누르면 탐색할 사람에 넣거나 뺀다. 나가 있는 사람은 고를 수 없다. */
  private addPortrait(resident: Resident, x: number, y: number, isChosen: boolean): void {
    const isBusy = this.session.isBusy(resident.id);
    const { key } = ensurePortraitTexture(this.scene, getResidentLook(resident));
    const frame = this.scene.add
      .rectangle(x, y, PORTRAIT_BOX, PORTRAIT_BOX, isChosen ? COLORS.accent : COLORS.plateEdge)
      .setOrigin(0);
    const face = this.scene.add
      .rectangle(x + 1, y + 1, PORTRAIT_BOX - 2, PORTRAIT_BOX - 2, COLORS.panel)
      .setOrigin(0);
    const portrait = this.scene.add
      .image(x + 2, y + 2, key)
      .setOrigin(0)
      .setTint(isChosen ? 0xffffff : 0x8088a0)
      .setAlpha(isBusy ? 0.35 : 1);
    if (!isBusy) {
      frame
        .setInteractive({ useHandCursor: true })
        .on(Phaser.Input.Events.POINTER_DOWN, () => this.actions.onToggleMember(resident.id));
    }
    this.container.add([frame, face, portrait]);
  }

  private addText(x: number, y: number, content: string, color?: number): PixelText {
    const text = new PixelText(this.scene, x, y, content, color);
    this.container.add(text);
    return text;
  }
}

const getLineY = (line: number): number => 6 + line * LINE_HEIGHT;

function getActivityLabel({ activity, tripUnit }: LivingCharacter): string {
  switch (activity) {
    case 'going':
      return `${tripUnit}호로 가는 중`;
    case 'searching':
      return `${tripUnit}호 탐색 중`;
    default:
      return ACTIVITY_NAMES[activity];
  }
}
