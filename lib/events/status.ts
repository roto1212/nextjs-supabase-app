import type { EventStatus } from "./types";

export const STATUS_LABELS: Record<EventStatus, string> = {
    cancelled: "취소됨",
    open: "모집 중",
    ended: "종료",
    settling: "정산 중",
    settled: "정산 완료",
};

/**
 * 이벤트 상태를 저장하지 않고 계산한다 (PRD 3장 상태 표).
 * `settlement`는 정산이 없으면 null이다.
 */
export function getEventStatus(
    event: { cancelled_at: string | null; starts_at: string },
    settlement: { allConfirmed: boolean } | null,
    now: Date,
): EventStatus {
    if (event.cancelled_at) return "cancelled";
    if (settlement) return settlement.allConfirmed ? "settled" : "settling";
    return new Date(event.starts_at) > now ? "open" : "ended";
}
