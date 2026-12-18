import { createClient } from "@/lib/supabase/server";
import { cache } from "react";
import { defaultNickname } from "./nickname";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isEventId(value: string): boolean {
    return UUID.test(value);
}

export async function getViewerId(): Promise<string | null> {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    return data?.claims.sub ?? null;
}

/** 누구나 볼 수 있는 상세 정보. 메타데이터와 본문이 같은 요청 안에서 공유한다. */
export const getPublicEvent = cache(async (eventId: string) => {
    if (!isEventId(eventId)) return null;
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("get_public_event", { p_event_id: eventId });
    if (error) throw new Error("모임 정보를 불러오지 못했습니다.");
    const row = data[0];
    if (!row) return null;
    // 생성 타입은 함수 반환값의 null을 표현하지 못한다.
    return row as Omit<typeof row, "description" | "capacity" | "cancelled_at" | "host_name"> & {
        description: string | null;
        capacity: number | null;
        cancelled_at: string | null;
        host_name: string | null;
    };
});

/** RLS를 거치므로 주최자와 응답한 멤버에게만 값이 있다. */
export async function getMembership(eventId: string) {
    const supabase = await createClient();
    const { data, error } = await supabase
        .from("events")
        .select("*, event_participants(id, user_id, response, display_name, attending_at)")
        .eq("id", eventId)
        .maybeSingle();
    if (error) throw new Error("명단을 불러오지 못했습니다.");
    return data;
}

/** 별명 입력칸 기본값: 지난번 별명 → 프로필 이름 → 빈칸. */
export async function getDefaultNickname(userId: string): Promise<string> {
    const supabase = await createClient();
    const [last, profile] = await Promise.all([
        supabase
            .from("event_participants")
            .select("display_name")
            .eq("user_id", userId)
            .order("updated_at", { ascending: false })
            .limit(1)
            .maybeSingle(),
        supabase.from("profiles").select("full_name").eq("id", userId).maybeSingle(),
    ]);
    return defaultNickname(last.data?.display_name, profile.data?.full_name);
}
