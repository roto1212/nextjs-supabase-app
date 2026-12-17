import { describe, expect, it } from "vitest";
import { isPublicPath } from "@/lib/auth/public-path";

describe("isPublicPath", () => {
    it("랜딩, 인증, 이벤트 상세는 공개한다", () => {
        expect(isPublicPath("/")).toBe(true);
        expect(isPublicPath("/auth/login")).toBe(true);
        expect(isPublicPath("/events/3f2b9c1e")).toBe(true);
        expect(isPublicPath("/events/3f2b9c1e/")).toBe(true);
        expect(isPublicPath("/events/newest")).toBe(true);
    });

    it("그 밖의 이벤트 경로는 보호한다", () => {
        expect(isPublicPath("/events")).toBe(false);
        expect(isPublicPath("/events/")).toBe(false);
        expect(isPublicPath("/events/new")).toBe(false);
        expect(isPublicPath("/events/new/")).toBe(false);
        expect(isPublicPath("/events/abc/edit")).toBe(false);
        expect(isPublicPath("/events/abc/settlement")).toBe(false);
        expect(isPublicPath("/events/abc/settlement/new")).toBe(false);
        expect(isPublicPath("/protected")).toBe(false);
    });
});
