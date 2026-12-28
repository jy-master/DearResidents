import { describe, expect, it } from 'vitest';
import { APARTMENT_PLAN } from '../src/data/building-plan';
import { PROLOGUE_BEATS } from '../src/data/prologue';
import {
  getTemporaryJoiningResident,
  getTemporaryUnitContent,
  getTemporaryUnitDesign,
  TEMP_EXPLORATION_RULES,
  TEMP_STARTING_RESIDENTS,
  TEMP_TRAVEL_RULES,
} from '../src/data/temporary-rules';
import { TUTORIAL_GUIDES, TUTORIAL_TEAM_SIZE, TUTORIAL_UNITS } from '../src/data/tutorial';
import { UTILITY_CUTOFF_DAYS } from '../src/data/utility-cutoffs';
import { GameSession } from '../src/systems/game-session';
import { Tutorial, TUTORIAL_STEP_IDS, type TutorialState } from '../src/systems/tutorial';

const { first, second } = TUTORIAL_UNITS;
const IDLE: TutorialState = {
  isOverview: false,
  isCloseUp: false,
  selectedUnit: null,
  teamSize: 1,
  exploringUnits: [],
  exploredUnits: [],
  isEveryoneHome: true,
};
const createTutorial = () => new Tutorial({ units: TUTORIAL_UNITS, teamSize: TUTORIAL_TEAM_SIZE });

/** 첫 집 탐색까지 마친 튜토리얼. */
const createAssignStep = (): Tutorial => {
  const tutorial = createTutorial();
  tutorial.update({ ...IDLE, isOverview: true });
  tutorial.update({ ...IDLE, isCloseUp: true });
  tutorial.update({ ...IDLE, exploredUnits: [first] });
  return tutorial;
};

describe('튜토리얼', () => {
  it('할 일을 해야만 다음 단계로 넘어간다', () => {
    const tutorial = createTutorial();
    const steps: [Partial<TutorialState>, string][] = [
      [{ isCloseUp: true }, 'zoom-out'],
      [{ isOverview: true }, 'zoom-in'],
      [{ isCloseUp: true }, 'select-first'],
      [{ selectedUnit: second }, 'select-first'],
      [{ selectedUnit: first }, 'explore-first'],
      [{ exploringUnits: [first], isEveryoneHome: false }, 'watch-first'],
      [{ exploredUnits: [first], isEveryoneHome: false }, 'assign'],
      [{ exploredUnits: [first], selectedUnit: second }, 'assign'],
      [{ exploredUnits: [first], selectedUnit: second, teamSize: 2 }, 'explore-second'],
      [{ exploredUnits: [first], exploringUnits: [second], isEveryoneHome: false }, 'watch-second'],
      [{ exploredUnits: [first, second], isEveryoneHome: false }, 'watch-second'],
      [{ exploredUnits: [first, second] }, 'finish'],
    ];
    for (const [state, step] of steps) {
      tutorial.update({ ...IDLE, ...state });
      expect(tutorial.step).toBe(step);
      expect(tutorial.canFinish).toBe(step === 'finish');
    }
  });

  it('골랐던 사람을 빼면 다시 고르라고 안내한다', () => {
    const tutorial = createAssignStep();
    const state = { ...IDLE, exploredUnits: [first], selectedUnit: second };
    tutorial.update({ ...state, teamSize: 2 });
    expect(tutorial.step).toBe('explore-second');
    expect(tutorial.update(state)).toBe(true);
    expect(tutorial.step).toBe('assign');
  });

  it('안내한 탐색만 보낼 수 있다', () => {
    const tutorial = createTutorial();
    expect(tutorial.getBlock(first, 1)).toEqual({ reason: 'not-yet' });
    tutorial.update({ ...IDLE, isOverview: true });
    tutorial.update({ ...IDLE, isCloseUp: true });
    expect(tutorial.getBlock(302, 1)).toEqual({ reason: 'other-unit', unitNumber: first });
    expect(tutorial.getBlock(first, 1)).toBeNull();

    const assigning = createAssignStep();
    expect(assigning.getBlock(second, 1)).toEqual({ reason: 'team-size' });
    expect(assigning.getBlock(second, 2)).toBeNull();
  });

  it('단계마다 두 줄 이하의 안내가 있다', () => {
    for (const step of TUTORIAL_STEP_IDS) {
      expect(TUTORIAL_GUIDES[step].text.split('\n').length).toBeLessThanOrEqual(2);
    }
  });

  it('안내하는 두 호실을 0일차 밤 안에 실제로 탐색할 수 있다', () => {
    const session = new GameSession({
      plan: APARTMENT_PLAN,
      getUnitDesign: getTemporaryUnitDesign,
      getUnitContent: getTemporaryUnitContent,
      startingResidents: TEMP_STARTING_RESIDENTS,
      getJoiningResident: getTemporaryJoiningResident,
      explorationRules: TEMP_EXPLORATION_RULES,
      travelRules: TEMP_TRAVEL_RULES,
      utilityCutoffDays: UTILITY_CUTOFF_DAYS,
      startDay: 0,
    });
    expect(session.startExploration(first, ['guard'])).toBeNull();
    session.advanceMinutes(1000);
    expect(session.residents).toHaveLength(TUTORIAL_TEAM_SIZE);
    const team = session.residents.map(({ id }) => id);
    expect(session.startExploration(second, team)).toBeNull();
    session.advanceMinutes(1000);
    // 첫날부터 싸움이 벌어지지 않게 둘째 집은 비어 있다.
    expect(session.getUnitView(second)).toEqual({ status: 'explored', content: 'empty' });
    expect(session.advancePhase()).toBe(true);
    expect(session.day).toBe(1);
  });
});

describe('프롤로그', () => {
  it('소행성 보도, 감염 보도, 안내 방송 순서로 이어지고 글은 두 줄 이하다', () => {
    const order = [...new Set(PROLOGUE_BEATS.map(({ picture }) => picture))];
    expect(order).toEqual(['office-night', 'news-meteor', 'news-infection', 'broadcast']);
    expect(PROLOGUE_BEATS.at(-1)?.announcement).toBe('입주민 여러분께 알립니다');
    for (const { text } of PROLOGUE_BEATS) {
      expect(text.split('\n').length).toBeLessThanOrEqual(2);
    }
  });
});
