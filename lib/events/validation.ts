import { kstInputToIso } from "./datetime";
import { charLength } from "./nickname";

export type EventFormValues = {
    title: string;
    /** `datetime-local` 값 (한국 시간) */
    startsAt: string;
    location: string;
    /** 빈 문자열이면 무제한 */
    capacity: string;
    description: string;
};

export type EventInput = {
    title: string;
    starts_at: string;
    location: string;
    capacity: number | null;
    description: string | null;
};

export type EventFields = Partial<Record<keyof EventFormValues, string>>;

/**
 * 이벤트 입력을 검증한다 (PRD F2). 서버와 화면이 같은 함수를 쓴다.
 * 수정할 때는 `previousStartsAt`을 넘기면 일시를 바꾼 경우에만 미래 일시를 요구한다.
 */
export function validateEvent(
    values: EventFormValues,
    now: Date,
    previousStartsAt?: string,
): { ok: true; data: EventInput } | { ok: false; errors: EventFields } {
    const errors: EventFields = {};

    const title = values.title.trim();
    if (!title || charLength(title) > 50) errors.title = "제목은 1~50자로 입력해 주세요.";

    const location = values.location.trim();
    if (!location || charLength(location) > 100)
        errors.location = "장소는 1~100자로 입력해 주세요.";

    const description = values.description.replaceAll("\r\n", "\n");
    if (charLength(description) > 2000)
        errors.description = "공지는 2,000자까지 입력할 수 있습니다.";

    let capacity: number | null = null;
    const rawCapacity = values.capacity.trim();
    if (rawCapacity) {
        capacity = Number(rawCapacity);
        if (!/^\d+$/.test(rawCapacity) || capacity < 1 || capacity > 500) {
            errors.capacity = "정원은 1~500명으로 입력하거나 비워 두세요.";
        }
    }

    const startsAt = kstInputToIso(values.startsAt);
    if (!startsAt) {
        errors.startsAt = "일시를 입력해 주세요.";
    } else {
        // 입력값은 분 단위라, 저장된 값도 분 단위로 비교한다.
        const unchanged =
            previousStartsAt !== undefined &&
            Math.floor(Date.parse(previousStartsAt) / 60000) === Date.parse(startsAt) / 60000;
        if (!unchanged && Date.parse(startsAt) <= now.getTime()) {
            errors.startsAt = "현재보다 뒤의 일시를 입력해 주세요.";
        }
    }

    if (Object.keys(errors).length > 0) return { ok: false, errors };

    return {
        ok: true,
        data: {
            title,
            starts_at: startsAt!,
            location,
            capacity,
            description: description.trim() ? description : null,
        },
    };
}
