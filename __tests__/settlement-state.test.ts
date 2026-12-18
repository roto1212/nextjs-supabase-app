import { describe, expect, it } from "vitest";
import { paymentState, summarizePayments } from "@/lib/settlement/state";
import { parseTotal, validateSettlementInput } from "@/lib/settlement/validation";

const item = (user_id: string, reported: boolean, confirmed: boolean) => ({
    user_id,
    paid_reported_at: reported ? "2026-12-20T00:00:00Z" : null,
    paid_confirmed_at: confirmed ? "2026-12-20T00:00:00Z" : null,
});

describe("paymentState", () => {
    it("미입금 → 신고됨 → 확인됨", () => {
        expect(paymentState(item("a", false, false))).toBe("unpaid");
        expect(paymentState(item("a", true, false))).toBe("reported");
        expect(paymentState(item("a", true, true))).toBe("confirmed");
        expect(paymentState(item("a", false, true))).toBe("confirmed");
    });
});

describe("summarizePayments", () => {
    it("주최자 몫은 분모에서 빼고, 전원 확인이면 정산 완료다", () => {
        const items = [item("host", false, true), item("a", true, false), item("b", false, true)];
        expect(summarizePayments(items, "host")).toEqual({
            total: 2,
            confirmed: 1,
            reported: 1,
            allConfirmed: false,
        });
        const done = [item("host", false, true), item("a", true, true)];
        expect(summarizePayments(done, "host").allConfirmed).toBe(true);
    });
});

describe("validateSettlementInput", () => {
    const base = { total: "100,000", bank: "국민", number: "123-45", holder: "홍길동" };
    const errorsOf = (patch: Partial<typeof base>, count = 3) => {
        const result = validateSettlementInput({ ...base, ...patch }, count);
        return result.ok ? [] : Object.keys(result.errors);
    };

    it("총액은 1원~1,000만 원 정수만 받는다", () => {
        expect(parseTotal("100,000")).toBe(100000);
        expect(parseTotal("0")).toBeNull();
        expect(parseTotal("10000001")).toBeNull();
        expect(parseTotal("1.5")).toBeNull();
        expect(parseTotal("")).toBeNull();
        expect(errorsOf({ total: "10,000,000" })).toEqual([]);
    });

    it("계좌 정보와 대상자가 없으면 거부한다", () => {
        expect(errorsOf({ bank: " " })).toEqual(["bank"]);
        expect(errorsOf({ number: "" })).toEqual(["number"]);
        expect(errorsOf({ holder: "가".repeat(31) })).toEqual(["holder"]);
        expect(errorsOf({}, 0)).toEqual(["targets"]);
    });
});
