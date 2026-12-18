import { describe, expect, it } from "vitest";
import { AUTH_GENERIC_ERROR, NETWORK_ERROR, toAuthMessage } from "@/lib/auth/messages";

describe("toAuthMessage", () => {
    it("알려진 코드는 한글 안내로 바꾼다", () => {
        expect(
            toAuthMessage({ code: "invalid_credentials", message: "Invalid login credentials" }),
        ).toBe("이메일 또는 비밀번호가 맞지 않습니다.");
    });

    it("연결 실패는 네트워크 안내다", () => {
        expect(toAuthMessage(new TypeError("Failed to fetch"))).toBe(NETWORK_ERROR);
        expect(toAuthMessage({ name: "AuthRetryableFetchError" })).toBe(NETWORK_ERROR);
    });

    it("모르는 오류는 원문을 노출하지 않는다", () => {
        expect(toAuthMessage({ code: "unexpected", message: "SELECT * FROM auth.users" })).toBe(
            AUTH_GENERIC_ERROR,
        );
        expect(toAuthMessage("문자열")).toBe(AUTH_GENERIC_ERROR);
        expect(toAuthMessage(null)).toBe(AUTH_GENERIC_ERROR);
    });
});
