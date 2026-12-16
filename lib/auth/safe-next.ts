/**
 * 로그인/인증 후 이동할 경로(`next`)를 검증한다. 오픈 리다이렉트 방지용.
 * 같은 사이트의 상대 경로(`/foo`)만 허용하고, 그 외에는 fallback을 돌려준다.
 */
export function safeNext(next: string | null | undefined, fallback = "/protected"): string {
    if (!next) return fallback;
    // 백슬래시를 슬래시로 취급하는 브라우저가 있어 정규화 후 검사한다.
    const normalized = next.replaceAll("\\", "/");
    if (!normalized.startsWith("/") || normalized.startsWith("//")) return fallback;
    // 제어문자(탭, 개행 등)는 브라우저가 제거해 `//`로 바뀔 수 있다.
    if (/[\u0000-\u001f\u007f]/.test(next)) return fallback;
    return next;
}
