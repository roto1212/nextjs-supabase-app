import type { Tables } from "@/lib/supabase/database.types";

export type EventResponse = "attending" | "declined" | "maybe";

export type EventRow = Tables<"events">;

export type Participant = Omit<Tables<"event_participants">, "response"> & {
    response: EventResponse;
};

export type EventStatus = "cancelled" | "open" | "ended" | "settling" | "settled";

/** 서버 작업이 화면에 돌려주는 오류. */
export type ActionError =
    | { type: "validation"; fields: Record<string, string> }
    | { type: "forbidden" }
    | { type: "not_found" }
    | { type: "network" };
