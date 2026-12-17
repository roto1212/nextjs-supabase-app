const KST_OFFSET = "+09:00";

const formatter = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
});

/** 저장된 UTC 시각을 한국 시간 문자열로 바꾼다. */
export function formatKst(iso: string): string {
    return formatter.format(new Date(iso));
}

/** `datetime-local` 입력값(한국 시간)을 UTC ISO 문자열로 바꾼다. 형식이 틀리면 null. */
export function kstInputToIso(value: string): string | null {
    const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(value);
    if (!match) return null;
    const date = new Date(`${value}:00${KST_OFFSET}`);
    if (Number.isNaN(date.getTime())) return null;
    // 2월 30일처럼 넘친 날짜는 다른 날로 바뀌므로 거부한다.
    const roundTrip = new Date(date.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 16);
    return roundTrip === value ? date.toISOString() : null;
}
