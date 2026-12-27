import Phaser from 'phaser';
import { readDevStart } from '../config/dev-start';
import { getHudZoom } from '../config/display';
import { getGameMode, type GameModeId } from '../data/game-modes';
import { getBuildingPlan, STARTING_RESIDENCE_ID } from '../data/residences';
import {
  getTemporaryJoiningResident,
  getTemporaryUnitContent,
  getTemporaryUnitDesign,
  TEMP_EXPLORATION_RULES,
  TEMP_MINUTES_PER_SECOND,
  TEMP_STARTING_RESIDENTS,
  TEMP_TRIP_RULES,
} from '../data/temporary-rules';
import { getPace } from '../data/motions';
import { UTILITY_CUTOFF_DAYS } from '../data/utility-cutoffs';
import { BuildingLife } from '../systems/building-life';
import { GameSession } from '../systems/game-session';
import type { Resident } from '../systems/residents';
import { BuildingCamera } from '../ui/building/BuildingCamera';
import { BuildingView } from '../ui/building/BuildingView';
import type { Screen } from '../ui/building/camera-view';
import {
  BUILDING_METRICS,
  createBuildingLayout,
  findTargetAt,
  GUARD_POSITION,
  type Rect,
  type Selection,
} from '../ui/building/layout';
import { getInhabitants } from '../ui/building/looks';
import { createSpotFinder, createWalkMap } from '../ui/building/walk-map';
import { GameHud } from '../ui/hud/GameHud';
import { HUD_INSET } from '../ui/hud/metrics';
import { onScreenResize } from '../ui/screen';
import { SCENE_KEYS } from './scene-keys';

export interface GameSceneData {
  modeId: GameModeId;
}

/** 건물 화면. 게임 상태(GameSession)와 그리는 부분, 입력을 잇기만 한다. */
export class GameScene extends Phaser.Scene {
  private session!: GameSession;
  private life!: BuildingLife;
  private buildingView!: BuildingView;
  private buildingCamera!: BuildingCamera;
  private hud!: GameHud;
  private selected: Selection | null = null;
  /** 고른 호실로 보내려고 고른 사람들. */
  private team = new Set<Resident['id']>();
  /** 아직 게임 시간으로 바꾸지 않은 1분 미만의 시간. */
  private pendingMinutes = 0;
  private hudCamera!: Phaser.Cameras.Scene2D.Camera;

  constructor() {
    super(SCENE_KEYS.game);
  }

  create(data: GameSceneData): void {
    // 씬 객체는 다시 쓰이므로 들어올 때마다 새로 시작한다.
    this.selected = null;
    this.team = new Set();
    this.pendingMinutes = 0;
    this.session = new GameSession({
      plan: getBuildingPlan(STARTING_RESIDENCE_ID),
      getUnitDesign: getTemporaryUnitDesign,
      getUnitContent: getTemporaryUnitContent,
      startingResidents: TEMP_STARTING_RESIDENTS,
      getJoiningResident: getTemporaryJoiningResident,
      explorationRules: TEMP_EXPLORATION_RULES,
      utilityCutoffDays: UTILITY_CUTOFF_DAYS,
    });
    if (import.meta.env.DEV) {
      this.skipToDevStart();
    }

    const layout = createBuildingLayout(this.session.building);
    this.life = new BuildingLife({
      map: createWalkMap(layout),
      getSpots: createSpotFinder(layout),
      getPace,
      tripRules: TEMP_TRIP_RULES,
    });
    this.buildingView = new BuildingView(this, this.session, layout, this.life);
    this.hud = new GameHud(this, this.session, this.life, layout, getGameMode(data.modeId).name, {
      onToggleMember: (residentId) => this.toggleMember(residentId),
      onExplore: () => this.explore(),
      onAdvancePhase: () => this.advancePhase(),
      onZoom: (steps) => this.zoom(steps),
      onExit: () => this.exit(),
    });

    // 건물만 확대되도록 HUD는 위에 겹친 별도 카메라로 그린다.
    this.hudCamera = this.cameras.add().setOrigin(0);
    this.hudCamera.ignore(this.buildingView.container);
    this.cameras.main.ignore(this.hud.container);

    const office = layout.cells.find(({ slot }) => slot.kind === 'office')?.rect;
    const start = office
      ? { x: office.x + GUARD_POSITION.x, y: office.y + GUARD_POSITION.y }
      : { x: layout.world.width / 2, y: layout.world.height };
    this.buildingCamera = new BuildingCamera(
      this,
      this.cameras.main,
      layout.world,
      this.layoutHud(),
      start,
      {
        onTap: (worldX, worldY) => {
          const character = this.buildingView.findCharacterAt(worldX, worldY);
          this.select(
            character
              ? { kind: 'character', id: character.id }
              : findTargetAt(layout, worldX, worldY),
          );
        },
        onZoom: (zoom, overviewZoom) => {
          this.buildingView.setZoom(zoom, this.scale.width);
          this.hud.setZoom(zoom, overviewZoom);
        },
      },
    );
    onScreenResize(this, () => this.buildingCamera.resize(this.layoutHud()));

    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => this.handleKey(event));
    this.refresh();
  }

  override update(_time: number, delta: number): void {
    this.passTime(delta);
    this.buildingCamera.update(delta);
    this.buildingView.update(delta / 1000, this.cameras.main.worldView);
    this.hud.update((rect) => this.toHudRect(rect));
  }

  /** HUD를 화면 크기에 맞춰 놓고, 건물이 쓸 화면을 돌려준다. */
  private layoutHud(): Screen {
    const { width, height, zoom: scale } = this.scale;
    const hudZoom = getHudZoom({ width, height, scale });
    this.hudCamera.setZoom(hudZoom);
    this.hud.layout(Math.floor(width / hudZoom), Math.floor(height / hudZoom));
    return { width, height, inset: HUD_INSET * hudZoom };
  }

  /** 월드의 사각형이 HUD 좌표에서 차지하는 자리. */
  private toHudRect(rect: Rect): Rect {
    const { zoom } = this.hudCamera;
    const { x, y, width, height } = this.buildingCamera.toScreenRect(rect);
    return { x: x / zoom, y: y / zoom, width: width / zoom, height: height / zoom };
  }

  private handleKey(event: KeyboardEvent): void {
    // 브라우저 단축키(Ctrl/Cmd와 +/- 등)는 건드리지 않고, 누르고 있어도 한 번만 동작한다.
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    // 한글 입력 상태에서도 동작하도록 글자가 아니라 키 위치로 구분한다.
    switch (event.code) {
      case 'Escape':
        this.exit();
        break;
      case 'KeyE':
        this.explore();
        break;
      case 'KeyN':
        this.advancePhase();
        break;
      case 'Equal':
      case 'NumpadAdd':
        this.zoom(1);
        break;
      case 'Minus':
      case 'NumpadSubtract':
        this.zoom(-1);
        break;
    }
  }

  private select(target: Selection | null): void {
    this.selected = target;
    this.resetTeam();
    this.refresh();
  }

  /** 바로 보낼 수 있게 쉬고 있는 첫 사람을 골라 둔다. */
  private resetTeam(): void {
    const first = this.session.residents.find(({ id }) => !this.session.isBusy(id));
    this.team = new Set(first ? [first.id] : []);
  }

  private toggleMember(residentId: Resident['id']): void {
    if (!this.team.delete(residentId)) {
      this.team.add(residentId);
    }
    this.refresh();
  }

  private explore(): void {
    const { selected } = this;
    if (selected?.unit && !this.session.startExploration(selected.unit.number, [...this.team])) {
      this.resetTeam();
      this.refresh();
    }
  }

  /** 탐색이 진행되는 동안에만 게임 시간이 흐른다. 호실로 가는 사람이 있으면 닿을 때까지 멈춘다. */
  private passTime(delta: number): void {
    if (this.session.explorations.length === 0) {
      this.pendingMinutes = 0;
      return;
    }
    if (this.life.isTravelling()) {
      return;
    }
    this.pendingMinutes += (delta / 1000) * TEMP_MINUTES_PER_SECOND;
    const minutes = Math.floor(this.pendingMinutes);
    this.pendingMinutes -= minutes;
    if (this.session.advanceMinutes(minutes).length > 0) {
      if (this.team.size === 0) {
        this.resetTeam();
      }
      this.refresh();
    }
  }

  private advancePhase(): void {
    if (this.session.advancePhase()) {
      this.resetTeam();
      this.refresh();
    }
  }

  private zoom(steps: number): void {
    this.buildingCamera.zoomStep(steps, this.getSelectedRect());
  }

  /** 확대할 때 가운데에 둘 곳. */
  private getSelectedRect(): Rect | null {
    const { selected } = this;
    if (selected?.kind !== 'character') {
      return selected?.rect ?? null;
    }
    const body = this.life.find(selected.id)?.body;
    const { width, height } = BUILDING_METRICS.person;
    return body ? { x: body.x - width / 2, y: body.y - height, width, height } : null;
  }

  private exit(): void {
    this.scene.start(SCENE_KEYS.mainMenu);
  }

  private refresh(): void {
    const { explorations, phase } = this.session;
    this.life.sync(getInhabitants(this.session), explorations, phase);
    this.buildingView.refresh(this.selected);
    this.hud.refresh(this.selected, this.team);
  }

  private skipToDevStart(): void {
    const start = readDevStart(window.location.search);
    while (start && (this.session.day < start.day || this.session.phase !== start.phase)) {
      this.session.advancePhase();
    }
  }
}
