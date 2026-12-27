import type { UnitContent } from '../../systems/building';
import type { Inhabitant } from '../../systems/building-life';
import type { GameSession } from '../../systems/game-session';
import type { Resident } from '../../systems/residents';
import { RESIDENT_LOOKS, ZOMBIE_LOOKS } from './textures';

/** 임시: 호수마다 정해진 생김새를 돌려 쓴다. 인물 데이터가 생기면 그쪽에서 정한다. */
export function getOccupantLook(
  unitNumber: number,
  content: Exclude<UnitContent, 'empty'>,
): string {
  const seed = Math.floor((Math.floor(unitNumber / 100) * 4 + (unitNumber % 100)) / 3);
  const count = content === 'resident' ? RESIDENT_LOOKS : ZOMBIE_LOOKS;
  return `${content}-${(seed % count) + 1}`;
}

/** 함께하는 사람의 생김새. 호실에서 만난 모습 그대로다. */
export function getResidentLook({ homeUnit }: Resident): string {
  return homeUnit === null ? 'guard' : getOccupantLook(homeUnit, 'resident');
}

/** 지금 화면에 보여야 할 사람과 좀비. 확인하지 않은 호실의 내용은 새어 나오지 않는다. */
export function getInhabitants(session: GameSession): Inhabitant[] {
  const people = session.residents.map((resident): Inhabitant => ({
    id: resident.id,
    kind: 'person',
    look: getResidentLook(resident),
    roomId: resident.homeUnit ?? 'office',
  }));
  const homes = new Set(people.map(({ roomId }) => roomId));
  const others = session.building.units.flatMap(({ number }): Inhabitant[] => {
    const view = session.getUnitView(number);
    if (view.status !== 'explored' || view.content === 'empty' || homes.has(number)) {
      return [];
    }
    return [
      {
        id: `${view.content}-${number}`,
        kind: view.content === 'zombie' ? 'zombie' : 'person',
        look: getOccupantLook(number, view.content),
        roomId: number,
      },
    ];
  });
  return [...people, ...others];
}
