import type { EventStatus } from "./types";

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
