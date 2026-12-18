export const MAX_TOTAL = 10_000_000;

export type SettlementCalc =
    | { ok: true; unit: number; perPerson: number; collected: number; surplus: number }
    | { ok: false; reason: "total_out_of_range" | "no_targets" };

/** 올림 단위: 총액이 1만 원 미만이면 10원, 그 외 100원. */
export function roundingUnit(total: number): number {
    return total < 10_000 ? 10 : 100;
}

/**
 * 1인당 금액 = ceil(총액 ÷ 인원 ÷ 올림 단위) × 올림 단위 (PRD 7장).
 * 소수 나눗셈의 오차를 피하려고 정수 연산만 쓴다. DB의 `create_settlement`와 같은 식이다.
 */
export function calculateSettlement(total: number, count: number): SettlementCalc {
    if (!Number.isInteger(total) || total < 1 || total > MAX_TOTAL) {
        return { ok: false, reason: "total_out_of_range" };
    }
    if (!Number.isInteger(count) || count < 1) return { ok: false, reason: "no_targets" };

    const unit = roundingUnit(total);
    const step = count * unit;
    const perPerson = Math.floor((total + step - 1) / step) * unit;
    const collected = perPerson * count;
    return { ok: true, unit, perPerson, collected, surplus: collected - total };
}
