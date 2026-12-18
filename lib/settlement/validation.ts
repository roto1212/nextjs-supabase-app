import { charLength } from "@/lib/events/nickname";
import { MAX_TOTAL } from "./calc";

export type SettlementFormValues = {
    total: string;
    bank: string;
    number: string;
    holder: string;
};

export type SettlementFields = Partial<Record<keyof SettlementFormValues | "targets", string>>;

export type SettlementInput = {
    total: number;
    bank: string;
    number: string;
    holder: string;
};

/** 총액은 "12,000"처럼 쉼표가 있어도 받는다. 정수만 허용한다. */
export function parseTotal(value: string): number | null {
    const cleaned = value.replaceAll(",", "").trim();
    if (!/^\d+$/.test(cleaned)) return null;
    const total = Number(cleaned);
    return total >= 1 && total <= MAX_TOTAL ? total : null;
}

/** 정산 입력을 검증한다. 서버와 화면이 같은 함수를 쓴다 (DB도 같은 범위를 다시 검사한다). */
export function validateSettlementInput(
    values: SettlementFormValues,
    targetCount: number,
): { ok: true; data: SettlementInput } | { ok: false; errors: SettlementFields } {
    const errors: SettlementFields = {};
    const total = parseTotal(values.total);
    if (total === null) errors.total = "총액은 1원~10,000,000원의 정수로 입력해 주세요.";

    const bank = values.bank.trim();
    if (!bank || charLength(bank) > 30) errors.bank = "은행은 1~30자로 입력해 주세요.";
    const number = values.number.trim();
    if (!number || charLength(number) > 50) errors.number = "계좌번호는 1~50자로 입력해 주세요.";
    const holder = values.holder.trim();
    if (!holder || charLength(holder) > 30) errors.holder = "예금주는 1~30자로 입력해 주세요.";
    if (targetCount < 1) errors.targets = "정산 대상자를 1명 이상 선택해 주세요.";

    if (Object.keys(errors).length > 0 || total === null) return { ok: false, errors };
    return { ok: true, data: { total, bank, number, holder } };
}
