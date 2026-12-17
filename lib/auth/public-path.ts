/**
 * 로그인 없이 열람할 수 있는 경로인지 판정한다.
 * 이벤트는 상세(`/events/<id>`)만 공개하고 목록·생성·수정·정산은 보호한다.
 */
export function isPublicPath(pathname: string): boolean {
    if (pathname === "/") return true;
    if (pathname.startsWith("/login") || pathname.startsWith("/auth")) return true;
    return /^\/events\/(?!new\/?$)[^/]+\/?$/.test(pathname);
}
