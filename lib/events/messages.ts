const RPC_MESSAGES: Record<string, string> = {
    not_authenticated: "로그인이 필요합니다.",
    event_not_found: "모임을 찾을 수 없습니다.",
    event_closed: "모집이 끝났거나 취소된 모임이라 응답할 수 없습니다.",
    nickname_taken: "이 모임에서 이미 쓰는 별명입니다. 다른 별명을 입력해 주세요.",
    starts_at_past: "현재보다 뒤의 일시를 입력해 주세요.",
};

export const GENERIC_ERROR = "처리하지 못했습니다. 잠시 후 다시 시도해 주세요.";

/** DB 함수가 던진 오류 코드를 안내 문구로 바꾼다. 내부 오류 내용은 노출하지 않는다. */
export function toUserMessage(dbMessage: string | undefined): string {
    return RPC_MESSAGES[dbMessage ?? ""] ?? GENERIC_ERROR;
}
