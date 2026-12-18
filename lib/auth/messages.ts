const AUTH_MESSAGES: Record<string, string> = {
    invalid_credentials: "이메일 또는 비밀번호가 맞지 않습니다.",
    email_not_confirmed: "이메일 확인이 끝나지 않았습니다. 받은 편지함의 확인 메일을 눌러 주세요.",
    over_email_send_rate_limit: "메일을 너무 많이 보냈습니다. 잠시 후 다시 시도해 주세요.",
    over_request_rate_limit: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
    user_already_exists: "이미 가입된 이메일입니다. 로그인해 주세요.",
    weak_password: "비밀번호가 너무 약합니다. 더 길고 복잡하게 입력해 주세요.",
    same_password: "이전과 다른 비밀번호를 입력해 주세요.",
    email_address_invalid: "올바른 이메일 주소를 입력해 주세요.",
    validation_failed: "입력한 내용을 확인해 주세요.",
};

export const NETWORK_ERROR = "네트워크 연결을 확인하고 다시 시도해 주세요.";
export const AUTH_GENERIC_ERROR = "처리하지 못했습니다. 잠시 후 다시 시도해 주세요.";

/** 인증 오류를 한글 안내로 바꾼다. 서버가 준 영어 원문이나 내부 정보는 화면에 싣지 않는다. */
export function toAuthMessage(error: unknown): string {
    if (typeof error !== "object" || error === null) return AUTH_GENERIC_ERROR;
    const { code, name } = error as { code?: unknown; name?: unknown };
    if (typeof code === "string" && code in AUTH_MESSAGES) return AUTH_MESSAGES[code];
    // 연결 실패는 fetch가 던지는 TypeError이거나 Supabase의 재시도 가능 오류다.
    if (name === "AuthRetryableFetchError" || error instanceof TypeError) return NETWORK_ERROR;
    return AUTH_GENERIC_ERROR;
}
