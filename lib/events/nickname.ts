export const NICKNAME_MAX = 20;

/** 글자 수는 DB의 `char_length`와 같게 코드 포인트로 센다. */
export function charLength(value: string): number {
    return [...value].length;
}

/** 앞뒤 공백을 지운 별명을 돌려준다. 1~20자가 아니면 null. */
export function parseNickname(value: string): string | null {
    const trimmed = value.trim();
    const length = charLength(trimmed);
    return length >= 1 && length <= NICKNAME_MAX ? trimmed : null;
}

/** 별명 입력칸의 기본값: 지난번 별명 → 프로필 이름(20자로 자름) → 빈칸. */
export function defaultNickname(
    lastNickname: string | null | undefined,
    fullName: string | null | undefined,
): string {
    for (const candidate of [lastNickname, fullName]) {
        const value = [...(candidate?.trim() ?? "")].slice(0, NICKNAME_MAX).join("").trim();
        if (value) return value;
    }
    return "";
}
