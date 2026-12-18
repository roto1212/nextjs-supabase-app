export type PaymentItem = {
    user_id: string;
    paid_reported_at: string | null;
    paid_confirmed_at: string | null;
};

export type PaymentState = "unpaid" | "reported" | "confirmed";

export const PAYMENT_LABELS: Record<PaymentState, string> = {
    unpaid: "미입금",
    reported: "신고됨",
    confirmed: "확인됨",
};

/** 참여자 상태 3단계: 미입금 → 신고됨 → 확인됨. */
export function paymentState(item: PaymentItem): PaymentState {
    if (item.paid_confirmed_at) return "confirmed";
    return item.paid_reported_at ? "reported" : "unpaid";
}

/**
 * 입금 현황. 주최자 본인 몫(자동 확인)은 분모에서 뺀다 (PRD 7장).
 * 전원 확인(주최자 몫 포함) 여부로 "정산 완료"를 판정한다.
 */
export function summarizePayments(items: PaymentItem[], hostId: string) {
    const others = items.filter((item) => item.user_id !== hostId);
    return {
        total: others.length,
        confirmed: others.filter((item) => item.paid_confirmed_at).length,
        reported: others.filter((item) => !item.paid_confirmed_at && item.paid_reported_at).length,
        allConfirmed: items.length > 0 && items.every((item) => item.paid_confirmed_at),
    };
}
