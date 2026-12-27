import type { DayPhase } from '../systems/day';

export interface DevStart {
  day: number;
  phase: DayPhase;
}

/**
 * 개발용: 주소에 ?day=15&phase=night를 붙이면 그 날짜와 단계에서 시작한다.
 * 개발 서버에서만 부르므로 배포 빌드에는 들어가지 않는다.
 */
export function readDevStart(search: string): DevStart | null {
  const params = new URLSearchParams(search);
  const day = Number(params.get('day') ?? 1);
  const phase = params.get('phase') === 'night' ? 'night' : 'morning';
  return Number.isInteger(day) && day >= 1 && (day > 1 || phase === 'night')
    ? { day, phase }
    : null;
}
