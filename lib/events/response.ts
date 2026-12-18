import { parseNickname } from "./nickname";
import type { EventResponse } from "./types";

export const RESPONSES: readonly EventResponse[] = ["attending", "declined", "maybe"];

export const RESPONSE_LABELS: Record<EventResponse, string> = {
    attending: "참석",
    declined: "불참",
    maybe: "미정",
};

/** 허용 목록에 있는 응답 값만 돌려준다. */
export function parseResponse(value: unknown): EventResponse | null {
    return RESPONSES.find((response) => response === value) ?? null;
}

export type PendingResponse = { response: EventResponse; nickname: string };

export function pendingKey(eventId: string): string {
    return `pending-response:${eventId}`;
}

/**
 * 로그인 왕복 뒤 자동으로 처리할 응답을 판정한다.
 * URL의 `respond`만으로는 실행하지 않는다. 남이 보낸 링크로 응답되지 않도록,
 * 같은 탭에서 버튼을 눌렀을 때 저장한 값과 일치해야 한다.
 */
export function readPendingResponse(
    respondParam: string | null,
    stored: string | null,
): PendingResponse | null {
    const response = parseResponse(respondParam);
    if (!response || !stored) return null;
    try {
        const value: unknown = JSON.parse(stored);
        if (typeof value !== "object" || value === null) return null;
        const { response: storedResponse, nickname } = value as Record<string, unknown>;
        if (storedResponse !== response || typeof nickname !== "string") return null;
        const parsed = parseNickname(nickname);
        return parsed ? { response, nickname: parsed } : null;
    } catch {
        return null;
    }
}
