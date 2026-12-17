import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/auth/safe-next";

describe("safeNext", () => {
    it("같은 사이트의 상대 경로는 그대로 돌려준다", () => {
        expect(safeNext("/events/abc")).toBe("/events/abc");
        expect(safeNext("/a/b?c=1#d")).toBe("/a/b?c=1#d");
    });

    it("값이 없으면 fallback을 돌려준다", () => {
        expect(safeNext(null)).toBe("/events");
        expect(safeNext(undefined)).toBe("/events");
        expect(safeNext("")).toBe("/events");
    });

    it("fallback을 지정할 수 있다", () => {
        expect(safeNext(null, "/")).toBe("/");
        expect(safeNext("//evil.com", "/")).toBe("/");
    });

    it("외부로 나가는 경로는 막는다", () => {
        expect(safeNext("//evil.com")).toBe("/events");
        expect(safeNext("/\\evil.com")).toBe("/events");
        expect(safeNext("\\/evil.com")).toBe("/events");
        expect(safeNext("https://evil.com")).toBe("/events");
        expect(safeNext("javascript:alert(1)")).toBe("/events");
        expect(safeNext("evil.com")).toBe("/events");
    });

    it("제어문자가 섞인 경로는 막는다", () => {
        expect(safeNext("/\t/evil.com")).toBe("/events");
        expect(safeNext("/\n/evil.com")).toBe("/events");
    });
});
