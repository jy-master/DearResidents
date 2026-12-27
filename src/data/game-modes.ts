export type GameModeId = 'story' | 'infinity';

export interface GameMode {
  id: GameModeId;
  name: string;
  implemented: boolean;
}

export const GAME_MODES: readonly GameMode[] = [
  { id: 'story', name: '스토리 모드', implemented: false },
  { id: 'infinity', name: '인피니티 모드', implemented: false },
];

export function getGameMode(id: GameModeId): GameMode {
  const mode = GAME_MODES.find((candidate) => candidate.id === id);
  if (!mode) {
    throw new Error(`알 수 없는 게임 모드: ${id}`);
  }
  return mode;
}
