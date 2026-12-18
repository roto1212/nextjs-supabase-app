"use server";

import { isoToKstInput } from "@/lib/events/datetime";
import { failureMessage } from "@/lib/events/log";
import { GENERIC_ERROR, toUserMessage } from "@/lib/events/messages";
import { parseNickname } from "@/lib/events/nickname";
import { isEventId } from "@/lib/events/queries";
import { parseResponse } from "@/lib/events/response";
import { validateEvent, type EventFields, type EventFormValues } from "@/lib/events/validation";
import { createClient } from "@/lib/supabase/server";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";

export type EventFormState = {
    values: EventFormValues & { nickname: string };
    errors: EventFields & { nickname?: string; form?: string };
};

export type ActionResult = { ok: true } | { ok: false; message: string };

const NICKNAME_ERROR = "별명은 1~20자로 입력해 주세요.";

function readForm(formData: FormData): EventFormState["values"] {
    const read = (name: string) => {
        const value = formData.get(name);
        return typeof value === "string" ? value : "";
    };
    return {
        title: read("title"),
        startsAt: read("startsAt"),
        location: read("location"),
        capacity: read("capacity"),
        description: read("description"),
        nickname: read("nickname"),
    };
}

async function getUser() {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    return { supabase, userId: data?.claims.sub ?? null };
}

export async function createEvent(
    _previous: EventFormState,
    formData: FormData,
): Promise<EventFormState> {
    const values = readForm(formData);
    const { supabase, userId } = await getUser();
    if (!userId) redirect("/auth/login?next=/events/new");

    const result = validateEvent(values, new Date());
    const nickname = parseNickname(values.nickname);
    if (!result.ok || !nickname) {
        const errors: EventFormState["errors"] = result.ok ? {} : result.errors;
        if (!nickname) errors.nickname = NICKNAME_ERROR;
        return { values, errors };
    }

    const { data } = result;
    // 생성 타입은 함수 인자의 null을 표현하지 못한다.
    const { data: eventId, error } = await supabase.rpc("create_event", {
        p_title: data.title,
        p_starts_at: data.starts_at,
        p_location: data.location,
        p_capacity: data.capacity as number,
        p_description: data.description as string,
        p_display_name: nickname,
    });
    if (error) return { values, errors: { form: failureMessage("create_event", error) } };

    redirect(`/events/${eventId}`);
}

export async function updateEvent(
    eventId: string,
    _previous: EventFormState,
    formData: FormData,
): Promise<EventFormState> {
    const values = readForm(formData);
    const { supabase, userId } = await getUser();
    if (!userId) redirect("/auth/login");

    const forbidden = { values, errors: { form: "이 모임을 수정할 권한이 없습니다." } };
    if (!isEventId(eventId)) return forbidden;
    const { data: event } = await supabase
        .from("events")
        .select("host_id, starts_at")
        .eq("id", eventId)
        .maybeSingle();
    if (!event || event.host_id !== userId) return forbidden;

    // 정산이 있으면 일시는 저장된 값으로 고정한다 (DB 트리거도 변경을 거부한다).
    const { data: settlement } = await supabase
        .from("settlements")
        .select("id")
        .eq("event_id", eventId)
        .maybeSingle();
    if (settlement) values.startsAt = isoToKstInput(event.starts_at);

    const result = validateEvent(values, new Date(), event.starts_at);
    if (!result.ok) return { values, errors: result.errors };

    const { starts_at, ...rest } = result.data;
    // 일시를 바꾸지 않았으면 저장된 값을 그대로 둔다.
    const changed =
        Math.floor(Date.parse(event.starts_at) / 60000) !== Date.parse(starts_at) / 60000;
    const { data: updated, error } = await supabase
        .from("events")
        .update(changed ? { ...rest, starts_at } : rest)
        .eq("id", eventId)
        .select("id");
    if (error) return { values, errors: { form: failureMessage("update_event", error) } };
    if (updated.length === 0) return { values, errors: { form: GENERIC_ERROR } };

    redirect(`/events/${eventId}`);
}

export async function cancelEvent(eventId: string): Promise<ActionResult> {
    const { supabase, userId } = await getUser();
    if (!userId || !isEventId(eventId)) return { ok: false, message: GENERIC_ERROR };

    // 취소 시각은 DB 트리거가 서버 시각으로 바꾼다.
    const { data, error } = await supabase
        .from("events")
        .update({ cancelled_at: new Date().toISOString() })
        .eq("id", eventId)
        .eq("host_id", userId)
        .is("cancelled_at", null)
        .select("id");
    if (error) return { ok: false, message: failureMessage("cancel_event", error) };
    if (data.length === 0) return { ok: false, message: GENERIC_ERROR };

    refresh();
    return { ok: true };
}

export async function respondToEvent(
    eventId: string,
    response: string,
    nickname: string,
): Promise<ActionResult> {
    const { supabase, userId } = await getUser();
    if (!userId) return { ok: false, message: toUserMessage("not_authenticated") };

    const parsed = parseResponse(response);
    const displayName = parseNickname(nickname);
    if (!isEventId(eventId) || !parsed) return { ok: false, message: GENERIC_ERROR };
    if (!displayName) return { ok: false, message: NICKNAME_ERROR };

    const { error } = await supabase.rpc("respond_to_event", {
        p_event_id: eventId,
        p_response: parsed,
        p_display_name: displayName,
    });
    if (error) return { ok: false, message: failureMessage("respond_to_event", error) };

    // 내 상태는 커밋 이후의 명단을 다시 읽어 표시한다.
    refresh();
    return { ok: true };
}

export async function removeParticipant(
    eventId: string,
    participantId: string,
): Promise<ActionResult> {
    const { supabase, userId } = await getUser();
    if (!userId || !isEventId(eventId) || !isEventId(participantId)) {
        return { ok: false, message: GENERIC_ERROR };
    }

    // 주최자가 아니거나 본인 행이면 RLS가 0행을 지운다.
    const { data, error } = await supabase
        .from("event_participants")
        .delete()
        .eq("id", participantId)
        .eq("event_id", eventId)
        .select("id");
    if (error) return { ok: false, message: failureMessage("remove_participant", error) };
    if (data.length === 0) return { ok: false, message: GENERIC_ERROR };

    refresh();
    return { ok: true };
}
