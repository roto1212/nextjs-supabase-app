const RPC_MESSAGES: Record<string, string> = {
    not_authenticated: "로그인이 필요합니다.",
    event_not_found: "모임을 찾을 수 없습니다.",
    event_closed: "모집이 끝났거나 취소된 모임이라 응답할 수 없습니다.",
    nickname_taken: "이 모임에서 이미 쓰는 별명입니다. 다른 별명을 입력해 주세요.",
    starts_at_past: "현재보다 뒤의 일시를 입력해 주세요.",
    forbidden: "이 작업을 할 권한이 없습니다.",
    event_cancelled: "취소된 모임에는 정산을 만들 수 없습니다.",
    event_not_ended: "모임이 끝난 뒤에 정산을 만들 수 있습니다.",
    settlement_exists: "이미 정산이 있습니다.",
    invalid_amount: "총액은 1원~10,000,000원의 정수로 입력해 주세요.",
    invalid_account: "은행·계좌번호·예금주를 모두 입력해 주세요.",
    invalid_targets: "정산 대상자를 확인해 주세요. 응답하지 않은 사람은 포함할 수 없습니다.",
    item_not_found: "내 정산 항목을 찾을 수 없습니다.",
    already_confirmed: "이미 입금이 확인되어 바꿀 수 없습니다.",
    has_confirmed: "입금이 확인된 항목이 있어 정산을 삭제할 수 없습니다.",
    host_item_locked: "주최자 본인 몫은 바꿀 수 없습니다.",
};

export const GENERIC_ERROR = "처리하지 못했습니다. 잠시 후 다시 시도해 주세요.";

/** DB 함수가 던진 오류 코드를 안내 문구로 바꾼다. 내부 오류 내용은 노출하지 않는다. */
export function toUserMessage(dbMessage: string | undefined): string {
    return RPC_MESSAGES[dbMessage ?? ""] ?? GENERIC_ERROR;
}
