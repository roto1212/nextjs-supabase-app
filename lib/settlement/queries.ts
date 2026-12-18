import { createClient } from "@/lib/supabase/server";

/** RLS를 거치므로 주최자는 전체 항목을, 정산 대상자는 자기 항목만 받는다. 그 외는 null이다. */
export async function getSettlement(eventId: string) {
    const supabase = await createClient();
    const { data, error } = await supabase
        .from("settlements")
        .select("*, settlement_items(*)")
        .eq("event_id", eventId)
        .maybeSingle();
    if (error) throw new Error("정산 정보를 불러오지 못했습니다.");
    return data;
}
