export type ListTab = "hosted" | "joined";

type Listed = { host_id: string; starts_at: string; event_participants: { user_id: string }[] };

/** 탭에 맞는 모임을 예정(가까운 순)과 지난 모임(최근 순)으로 나눈다. */
export function groupMyEvents<T extends Listed>(
    events: T[],
    userId: string,
    tab: ListTab,
    now: Date,
): { upcoming: T[]; past: T[] } {
    const mine = events.filter((event) =>
        tab === "hosted"
            ? event.host_id === userId
            : event.host_id !== userId &&
              event.event_participants.some((p) => p.user_id === userId),
    );
    const time = (event: T) => Date.parse(event.starts_at);
    return {
        upcoming: mine.filter((e) => time(e) > now.getTime()).sort((a, b) => time(a) - time(b)),
        past: mine.filter((e) => time(e) <= now.getTime()).sort((a, b) => time(b) - time(a)),
    };
}
