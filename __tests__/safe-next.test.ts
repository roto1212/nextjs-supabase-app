import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/auth/safe-next";

describe("safeNext", () => {
    it("같은 사이트의 상대 경로는 그대로 돌려준다", () => {
        expect(safeNext("/protected")).toBe("/protected");
        expect(safeNext("/a/b?c=1#d")).toBe("/a/b?c=1#d");
    });

    it("값이 없으면 fallback을 돌려준다", () => {
        expect(safeNext(null)).toBe("/protected");
        expect(safeNext(undefined)).toBe("/protected");
        expect(safeNext("")).toBe("/protected");
    });

    it("fallback을 지정할 수 있다", () => {
        expect(safeNext(null, "/")).toBe("/");
        expect(safeNext("//evil.com", "/")).toBe("/");
    });

    it("외부로 나가는 경로는 막는다", () => {
        expect(safeNext("//evil.com")).toBe("/protected");
        expect(safeNext("/\\evil.com")).toBe("/protected");
        expect(safeNext("\\/evil.com")).toBe("/protected");
        expect(safeNext("https://evil.com")).toBe("/protected");
        expect(safeNext("javascript:alert(1)")).toBe("/protected");
        expect(safeNext("evil.com")).toBe("/protected");
    });

    it("제어문자가 섞인 경로는 막는다", () => {
        expect(safeNext("/\t/evil.com")).toBe("/protected");
        expect(safeNext("/\n/evil.com")).toBe("/protected");
    });
});
