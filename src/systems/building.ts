import type { BuildingPlan, SlotKind } from '../data/building-plan';
import type { UnitDesign } from '../data/unit-designs';

/** 확인한 호실에서 알 수 있는 상황. 생성 규칙은 아직 정하지 않았다. */
export type UnitContent = 'resident' | 'zombie' | 'empty';

export interface UnitPosition {
  /** 호수 (예: 5층 두 번째 호실은 502). */
  number: number;
  floor: number;
}

export interface Unit extends UnitPosition {
  design: UnitDesign;
}

/** 호실의 평면과 인테리어를 정하는 규칙. index는 1층부터 센 호실 순서다. */
export type GetUnitDesign = (unit: UnitPosition, index: number) => UnitDesign;

export type Slot =
  { kind: 'unit'; unit: Unit } | { kind: Exclude<SlotKind, 'unit'>; unit?: undefined };

export interface Floor {
  floor: number;
  /** 왼쪽부터 놓이는 칸. */
  slots: readonly Slot[];
}

export interface Building {
  /** 1층부터 위로. */
  floors: readonly Floor[];
  slotsPerFloor: number;
  coreAfterSlot: number;
  units: readonly Unit[];
}

export function createBuilding(plan: BuildingPlan, getUnitDesign: GetUnitDesign): Building {
  let unitIndex = 0;
  const floors = Array.from({ length: plan.floors }, (_, index): Floor => {
    const floor = index + 1;
    const kinds = plan.specialFloors[floor] ?? Array<SlotKind>(plan.slotsPerFloor).fill('unit');
    if (kinds.length !== plan.slotsPerFloor) {
      throw new Error(`${floor}층의 칸 수가 ${plan.slotsPerFloor}개가 아닙니다.`);
    }
    // 호수는 관리실과 출입구를 건너뛰고 왼쪽 호실부터 차례로 붙인다.
    let order = 0;
    const slots = kinds.map((kind): Slot => {
      if (kind !== 'unit') {
        return { kind };
      }
      order += 1;
      const position = { number: floor * 100 + order, floor };
      const design = getUnitDesign(position, unitIndex);
      unitIndex += 1;
      return { kind, unit: { ...position, design } };
    });
    return { floor, slots };
  });

  return {
    floors,
    slotsPerFloor: plan.slotsPerFloor,
    coreAfterSlot: plan.coreAfterSlot,
    units: floors.flatMap(({ slots }) => slots.flatMap(({ unit }) => (unit ? [unit] : []))),
  };
}
