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
    // 실행 환경의 ICU에 따라 오전/오후가 AM/PM으로 나올 수 있어 고정한다.
    return formatter.format(new Date(iso)).replace("AM", "오전").replace("PM", "오후");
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

/** 저장된 UTC 시각을 `datetime-local` 입력값(한국 시간)으로 바꾼다. */
export function isoToKstInput(iso: string): string {
    return new Date(Date.parse(iso) + 9 * 60 * 60 * 1000).toISOString().slice(0, 16);
}
