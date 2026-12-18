/** 참석 명단 계산. DB의 `respond_to_event`와 같은 정의(`attending_at`, `id` 순)를 쓴다. */
export type QueueEntry = {
    id: string;
    response: string;
    attending_at: string | null;
};

export type MyStatus =
    | { kind: "confirmed" }
    | { kind: "waiting"; no: number }
    | { kind: "maybe" }
    | { kind: "declined" };

/** timestamptz 문자열을 마이크로초까지 비교할 수 있는 값으로 바꾼다. */
function sortKey(timestamp: string | null): [number, number] {
    if (!timestamp) return [0, 0];
    const fraction = /\.(\d+)/.exec(timestamp)?.[1] ?? "";
    const seconds = Math.floor(Date.parse(timestamp.replace(/\.\d+/, "")) / 1000);
    return [seconds, Number(fraction.padEnd(6, "0").slice(0, 6))];
}

function compare(a: QueueEntry, b: QueueEntry): number {
    const [aSec, aMicro] = sortKey(a.attending_at);
    const [bSec, bMicro] = sortKey(b.attending_at);
    return aSec - bSec || aMicro - bMicro || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

export function buildRoster<T extends QueueEntry>(participants: T[], capacity: number | null) {
    const attending = participants.filter((p) => p.response === "attending").sort(compare);
    const limit = capacity ?? attending.length;
    return {
        confirmed: attending.slice(0, limit),
        waiting: attending.slice(limit),
        maybe: participants.filter((p) => p.response === "maybe"),
        declined: participants.filter((p) => p.response === "declined"),
    };
}

export function getMyStatus<T extends QueueEntry & { user_id: string }>(
    participants: T[],
    capacity: number | null,
    userId: string,
): MyStatus | null {
    const roster = buildRoster(participants, capacity);
    const mine = (p: T) => p.user_id === userId;
    if (roster.confirmed.some(mine)) return { kind: "confirmed" };
    const index = roster.waiting.findIndex(mine);
    if (index >= 0) return { kind: "waiting", no: index + 1 };
    if (roster.maybe.some(mine)) return { kind: "maybe" };
    if (roster.declined.some(mine)) return { kind: "declined" };
    return null;
}

export function formatMyStatus(status: MyStatus): string {
    switch (status.kind) {
        case "confirmed":
            return "참석 확정";
        case "waiting":
            return `대기 ${status.no}번`;
        case "maybe":
            return "미정";
        case "declined":
            return "불참";
    }
}
