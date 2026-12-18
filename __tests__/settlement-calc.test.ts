import { describe, expect, it } from "vitest";
import { calculateSettlement, roundingUnit } from "@/lib/settlement/calc";

const calc = (total: number, count: number) => {
    const result = calculateSettlement(total, count);
    if (!result.ok) throw new Error(result.reason);
    return result;
};

describe("calculateSettlement (PRD 7장)", () => {
    it.each([
        [100_000, 3, 33_400, 100_200, 200],
        [100_000, 4, 25_000, 100_000, 0],
        [45_000, 7, 6_500, 45_500, 500],
        [1_000, 3, 340, 1_020, 20],
    ])("%i원 / %i명", (total, count, perPerson, collected, surplus) => {
        expect(calc(total, count)).toMatchObject({ perPerson, collected, surplus });
    });

    it("1만 원 미만은 10원, 그 이상은 100원 단위로 올린다", () => {
        expect(roundingUnit(9_999)).toBe(10);
        expect(roundingUnit(10_000)).toBe(100);
        expect(calc(9_999, 1).perPerson).toBe(10_000);
        expect(calc(10_000, 3).perPerson).toBe(3_400);
    });

    it("경계: 1원/1명, 1,000만 원", () => {
        expect(calc(1, 1)).toMatchObject({ unit: 10, perPerson: 10, surplus: 9 });
        expect(calc(10_000_000, 1)).toMatchObject({ perPerson: 10_000_000, surplus: 0 });
        expect(calc(10_000_000, 500).collected).toBe(10_000_000);
    });

    it("범위 밖 총액과 대상 0명은 오류다", () => {
        expect(calculateSettlement(0, 3).ok).toBe(false);
        expect(calculateSettlement(10_000_001, 3).ok).toBe(false);
        expect(calculateSettlement(1.5, 3).ok).toBe(false);
        expect(calculateSettlement(1_000, 0).ok).toBe(false);
        expect(calculateSettlement(1_000, 1.5).ok).toBe(false);
    });

    it("차액은 올림 단위 × 인원 미만이고, 걷히는 합계는 총액 이상이다", () => {
        for (const total of [1, 99, 9_999, 10_000, 12_345, 99_999, 1_234_567, 10_000_000]) {
            for (const count of [1, 2, 3, 7, 11, 50, 500]) {
                const { unit, collected, surplus } = calc(total, count);
                expect(surplus).toBeGreaterThanOrEqual(0);
                expect(surplus).toBeLessThan(unit * count);
                expect(collected - surplus).toBe(total);
            }
        }
    });
});
