import { describe, expect, it } from "vitest";
import { formatKst, kstInputToIso } from "@/lib/events/datetime";
import { defaultNickname, parseNickname } from "@/lib/events/nickname";
import { getEventStatus } from "@/lib/events/status";
import { validateEvent, type EventFormValues } from "@/lib/events/validation";

const now = new Date("2026-12-20T00:00:00Z");

describe("getEventStatus", () => {
    const open = { cancelled_at: null, starts_at: "2026-12-20T00:00:01Z" };
    const past = { cancelled_at: null, starts_at: "2026-12-20T00:00:00Z" };

    it("PRD 상태 표의 다섯 가지를 구분한다", () => {
        expect(getEventStatus(open, null, now)).toBe("open");
        expect(getEventStatus(past, null, now)).toBe("ended");
        expect(getEventStatus(past, { allConfirmed: false }, now)).toBe("settling");
        expect(getEventStatus(past, { allConfirmed: true }, now)).toBe("settled");
        expect(
            getEventStatus({ ...past, cancelled_at: past.starts_at }, { allConfirmed: true }, now),
        ).toBe("cancelled");
    });
});

describe("nickname", () => {
    it("1~20자만 허용한다", () => {
        expect(parseNickname("   ")).toBeNull();
        expect(parseNickname(" a ")).toBe("a");
        expect(parseNickname("가".repeat(20))).toBe("가".repeat(20));
        expect(parseNickname("가".repeat(21))).toBeNull();
        expect(parseNickname("😀".repeat(20))).not.toBeNull();
    });

    it("지난번 별명, 프로필 이름 순으로 기본값을 고른다", () => {
        expect(defaultNickname("별명", "이름")).toBe("별명");
        expect(defaultNickname(null, "가".repeat(25))).toBe("가".repeat(20));
        expect(defaultNickname(undefined, null)).toBe("");
    });
});

describe("datetime", () => {
    it("한국 시간 입력을 UTC로 바꾼다", () => {
        expect(kstInputToIso("2026-12-20T09:00")).toBe("2026-12-20T00:00:00.000Z");
        expect(kstInputToIso("2026-02-30T09:00")).toBeNull();
        expect(kstInputToIso("")).toBeNull();
    });

    it("한국 시간으로 표시한다", () => {
        expect(formatKst("2026-12-20T15:00:00Z")).toContain("12월 21일");
        expect(formatKst("2026-12-20T00:00:00Z")).toContain("오전 9:00");
    });
});

describe("validateEvent", () => {
    const base: EventFormValues = {
        title: "수영",
        startsAt: "2026-12-25T10:00",
        location: "수영장",
        capacity: "",
        description: "",
    };
    const errorsOf = (patch: Partial<EventFormValues>, previous?: string) => {
        const result = validateEvent({ ...base, ...patch }, now, previous);
        return result.ok ? [] : Object.keys(result.errors);
    };

    it("경계값을 검사한다", () => {
        expect(errorsOf({ title: "" })).toEqual(["title"]);
        expect(errorsOf({ title: "a".repeat(50) })).toEqual([]);
        expect(errorsOf({ title: "a".repeat(51) })).toEqual(["title"]);
        expect(errorsOf({ location: "a".repeat(101) })).toEqual(["location"]);
        expect(errorsOf({ capacity: "0" })).toEqual(["capacity"]);
        expect(errorsOf({ capacity: "1" })).toEqual([]);
        expect(errorsOf({ capacity: "500" })).toEqual([]);
        expect(errorsOf({ capacity: "501" })).toEqual(["capacity"]);
        expect(errorsOf({ capacity: "1.5" })).toEqual(["capacity"]);
        expect(errorsOf({ description: "a".repeat(2000) })).toEqual([]);
        expect(errorsOf({ description: "a".repeat(2001) })).toEqual(["description"]);
    });

    it("생성할 때는 미래 일시만 받고, 수정 시 일시가 그대로면 과거도 받는다", () => {
        expect(errorsOf({ startsAt: "2026-12-01T10:00" })).toEqual(["startsAt"]);
        expect(errorsOf({ startsAt: "2026-12-01T10:00" }, "2026-12-01T01:00:30Z")).toEqual([]);
    });

    it("빈 정원과 빈 공지는 null로 저장한다", () => {
        const result = validateEvent(base, now);
        expect(result.ok && result.data.capacity).toBeNull();
        expect(result.ok && result.data.description).toBeNull();
    });
});
