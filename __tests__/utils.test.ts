import { describe, expect, it } from "vitest";

import { cn } from "@/lib/utils";

describe("cn", () => {
    it("falsy 값을 제거하고 클래스를 합친다", () => {
        expect(cn("a", false, undefined, "b")).toBe("a b");
    });

    it("충돌하는 Tailwind 클래스는 뒤의 것이 이긴다", () => {
        expect(cn("px-2", "px-4")).toBe("px-4");
    });
});
