import { describe, expect, it } from "vitest";
import { isoToKstInput } from "@/lib/events/datetime";
import { groupMyEvents } from "@/lib/events/my-events";
import { buildRoster, getMyStatus } from "@/lib/events/queue";
import { parseResponse, readPendingResponse } from "@/lib/events/response";

const person = (id: string, attending_at: string | null, response = "attending") => ({
    id,
    user_id: id,
    response,
    attending_at,
});

describe("buildRoster", () => {
    const people = [
        person("c", "2026-12-20T00:00:00.200001+00:00"),
        person("b", "2026-12-20T00:00:00.2+00:00"),
        person("a", "2026-12-20T00:00:00+00:00"),
        person("d", null, "maybe"),
    ];

    it("응답 시각의 마이크로초 순으로 정원만큼 확정한다", () => {
        const roster = buildRoster(people, 2);
        expect(roster.confirmed.map((p) => p.id)).toEqual(["a", "b"]);
        expect(roster.waiting.map((p) => p.id)).toEqual(["c"]);
        expect(getMyStatus(people, 2, "c")).toEqual({ kind: "waiting", no: 1 });
        expect(getMyStatus(people, 2, "d")).toEqual({ kind: "maybe" });
        expect(getMyStatus(people, 2, "z")).toBeNull();
    });

    it("정원이 없으면 전원 확정, 시각이 같으면 id 순이다", () => {
        const same = [person("y", "2026-12-20T00:00:00Z"), person("x", "2026-12-20T00:00:00Z")];
        expect(buildRoster(same, null).confirmed.map((p) => p.id)).toEqual(["x", "y"]);
    });
});

describe("pending response", () => {
    const stored = JSON.stringify({ response: "attending", nickname: " 별명 " });

    it("허용한 응답만 받는다", () => {
        expect(parseResponse("maybe")).toBe("maybe");
        expect(parseResponse("yes")).toBeNull();
    });

    it("버튼을 누른 기록과 URL이 일치할 때만 자동 처리한다", () => {
        expect(readPendingResponse("attending", stored)).toEqual({
            response: "attending",
            nickname: "별명",
        });
        expect(readPendingResponse("attending", null)).toBeNull();
        expect(readPendingResponse("declined", stored)).toBeNull();
        expect(readPendingResponse("attending", "{")).toBeNull();
    });
});

describe("groupMyEvents", () => {
    const event = (host_id: string, day: string) => ({
        host_id,
        starts_at: `2026-12-${day}T00:00:00Z`,
        event_participants: [{ user_id: "me" }],
    });
    const events = [event("me", "25"), event("me", "22"), event("me", "01"), event("other", "23")];
    const now = new Date("2026-12-20T00:00:00Z");

    it("탭과 예정·지난으로 나눈다", () => {
        const hosted = groupMyEvents(events, "me", "hosted", now);
        expect(hosted.upcoming.map((e) => e.starts_at.slice(8, 10))).toEqual(["22", "25"]);
        expect(hosted.past).toHaveLength(1);
        expect(groupMyEvents(events, "me", "joined", now).upcoming).toHaveLength(1);
    });
});

describe("isoToKstInput", () => {
    it("한국 시간 입력값으로 바꾼다", () => {
        expect(isoToKstInput("2026-12-20T15:30:00+00:00")).toBe("2026-12-21T00:30");
    });
});
