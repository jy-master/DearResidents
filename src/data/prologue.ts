/*
 * 스토리 모드의 시작: 0일차 밤, 관리실에서 야간 근무를 하던 보안요원이 뉴스로 사태를 알게 된다.
 * 대사와 보도 문구는 여기만 고치면 된다. 줄바꿈(\n)은 화면에 그대로 나온다.
 */

/** 프롤로그 화면의 크기(px). 그림도 이 크기로 그린다. */
export const PROLOGUE_SIZE = { width: 480, height: 270 } as const;

/**
 * 프롤로그 그림. public/assets/images/prologue/<이름>.png를 바꾸면 화면에 바로 쓰인다.
 * 움직이는 그림은 480x270 칸을 가로로 이어 붙이면 frameMs마다 한 칸씩 넘긴다.
 */
export const PROLOGUE_PICTURES = {
  'office-night': { frameMs: 250 },
  'news-meteor': { frameMs: 125 },
  'news-infection': { frameMs: 200 },
  broadcast: { frameMs: 150 },
} as const satisfies Readonly<Record<string, { frameMs: number }>>;

export type ProloguePicture = keyof typeof PROLOGUE_PICTURES;

export interface PrologueBeat {
  picture: ProloguePicture;
  /** 말하는 사람. 없으면 지문이다. */
  speaker?: string;
  text: string;
  /** 뉴스 화면 위쪽에 뜨는 제목. */
  headline?: string;
  /** 화면 가운데에 크게 나오는 안내 방송 문구. */
  announcement?: string;
}

const HEADLINES = {
  meteor: '소행성 파편, 전국 곳곳에 낙하',
  infection: '검은 액체 접촉자 이상 증세… 외출 자제',
} as const;

export const PROLOGUE_BEATS: readonly PrologueBeat[] = [
  { picture: 'office-night', text: '늦은 밤, 아파트 관리실.' },
  {
    picture: 'office-night',
    speaker: '보안요원',
    text: '순찰도 끝났고… 뉴스나 틀어 둘까.',
  },
  {
    picture: 'news-meteor',
    speaker: '앵커',
    headline: HEADLINES.meteor,
    text: '속보입니다. 오늘 밤 외계 소행성에서 떨어져 나온\n파편이 전국 곳곳에 떨어졌습니다.',
  },
  {
    picture: 'news-meteor',
    speaker: '앵커',
    headline: HEADLINES.meteor,
    text: '떨어진 자리마다 검은 액체 같은 물질이 발견됐습니다.\n절대 가까이 가지 마시기 바랍니다.',
  },
  {
    picture: 'office-night',
    speaker: '보안요원',
    text: '방금 그 소리가… 천둥이 아니었나.',
  },
  {
    picture: 'news-infection',
    speaker: '앵커',
    headline: HEADLINES.infection,
    text: '검은 액체에 닿은 사람들이 의식을 잃은 뒤,\n주변 사람을 공격하고 있습니다.',
  },
  {
    picture: 'news-infection',
    speaker: '앵커',
    headline: HEADLINES.infection,
    text: '이들은 더 이상… 말을 알아듣지 못합니다.\n현장에서는 이들을 좀비라고 부르고 있습니다.',
  },
  {
    picture: 'news-infection',
    speaker: '앵커',
    headline: HEADLINES.infection,
    text: '특히 밤에는 훨씬 빠르고 사나워집니다.\n해가 뜰 때까지 문을 잠그고 밖으로 나오지 마십시오.',
  },
  {
    picture: 'office-night',
    speaker: '보안요원',
    text: '서른 집이 아직 아무것도 모르고 자고 있다.\n…알려야 한다.',
  },
  { picture: 'broadcast', speaker: '보안요원', text: '아, 아. 관리실입니다.' },
  {
    picture: 'broadcast',
    speaker: '안내 방송',
    announcement: '입주민 여러분께 알립니다',
    text: '지금부터 문을 잠그고, 절대 밖으로 나오지 마십시오.',
  },
  {
    picture: 'broadcast',
    speaker: '안내 방송',
    announcement: '입주민 여러분께 알립니다',
    text: '제가 한 집씩 찾아가 확인하겠습니다.\n관리실이 여러분 곁에 있겠습니다.',
  },
];
