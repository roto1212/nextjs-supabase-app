import { toUserMessage } from "./messages";

/**
 * DB 오류를 안내 문구로 바꾼다. 우리가 정한 오류 코드가 아니면 예상 밖의 오류이므로
 * 서버 로그에만 남긴다 (화면과 주소에는 싣지 않는다). 사용자 정보는 기록하지 않는다.
 */
export function failureMessage(scope: string, error: { code?: string; message: string }): string {
    const message = toUserMessage(error.message);
    if (message === toUserMessage(undefined)) {
        console.error(`[${scope}] ${error.code ?? "-"} ${error.message}`);
    }
    return message;
}
