import type { TutorialStepId } from '../systems/tutorial';

/*
 * 0일차 밤의 튜토리얼. 안내 문구는 여기만 고치면 된다. 단계를 넘기는 조건은 systems/tutorial.ts에 있다.
 */

/**
 * 튜토리얼에서 살피는 두 호실. 첫 집에는 함께할 입주민이 있고 둘째 집은 비어 있어야 한다
 * (임시 규칙인 getTemporaryUnitContent의 배치에 맞췄다).
 */
export const TUTORIAL_UNITS = { first: 101, second: 201 } as const;

/** 두 번째 탐색에 보내야 하는 인원. */
export const TUTORIAL_TEAM_SIZE = 2;

/** 단계마다 보이는 안내. 두 줄까지 들어간다. */
export const TUTORIAL_GUIDES: Readonly<Record<TutorialStepId, { title: string; text: string }>> = {
  'zoom-out': {
    title: '건물 둘러보기',
    text: '마우스 휠을 내리거나 [-]를 눌러\n건물 전체가 보일 때까지 축소하세요.',
  },
  'zoom-in': {
    title: '가까이 보기',
    text: '휠을 올리거나 [+]를 눌러\n1배까지 확대하세요. 끌면 화면이 움직입니다.',
  },
  'select-first': {
    title: '첫 호실',
    text: `관리실 옆 ${TUTORIAL_UNITS.first}호에서 인기척이 납니다.\n${TUTORIAL_UNITS.first}호를 누르세요.`,
  },
  'explore-first': {
    title: '탐색 보내기',
    text: '불 꺼진 집은 가 봐야 안을 알 수 있습니다.\n탐색 버튼이나 [E]를 눌러 직접 가 보세요.',
  },
  'watch-first': {
    title: '탐색 중',
    text: '오가고 뒤지는 동안 시간이 흐릅니다.\n탐색이 끝날 때까지 지켜보세요.',
  },
  assign: {
    title: '함께 보내기',
    text: `${TUTORIAL_UNITS.first}호 입주민이 돕겠다고 합니다. 이번엔 ${TUTORIAL_UNITS.second}호입니다.\n${TUTORIAL_UNITS.second}호를 누르고, 얼굴을 눌러 두 사람을 모두 고르세요.`,
  },
  'explore-second': {
    title: '함께 보내기',
    text: '여럿이 가면 뒤지는 시간이 줄어듭니다.\n탐색 버튼이나 [E]를 누르세요.',
  },
  'watch-second': {
    title: '탐색 중',
    text: '다른 층은 엘리베이터로 오갑니다.\n두 사람이 모두 돌아올 때까지 기다리세요.',
  },
  finish: {
    title: '긴 밤의 끝',
    text: '밤에는 좀비가 더 사나워집니다. 오늘은 여기까지입니다.\n아침 버튼이나 [N]을 눌러 1일차를 맞으세요.',
  },
};

/** 안내한 것과 다른 일을 하려 할 때 정보 카드에 뜨는 말. */
export const TUTORIAL_BLOCKS = {
  otherUnit: (unitNumber: number) => `${unitNumber}호부터 살핍니다`,
  notYet: '아직은 안내를 따라 주세요',
  teamSize: '두 사람을 모두 고르세요',
} as const;
