"use server";

import type { ActionResult } from "@/app/events/actions";
import { failureMessage } from "@/lib/events/log";
import { GENERIC_ERROR, toUserMessage } from "@/lib/events/messages";
import { isEventId } from "@/lib/events/queries";
import {
    validateSettlementInput,
    type SettlementFields,
    type SettlementFormValues,
} from "@/lib/settlement/validation";
import { createClient } from "@/lib/supabase/server";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";

export type SettlementFormState = {
    values: SettlementFormValues;
    errors: SettlementFields & { form?: string };
};

async function getUser() {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    return { supabase, userId: data?.claims.sub ?? null };
}

export async function createSettlement(
    eventId: string,
    _previous: SettlementFormState,
    formData: FormData,
): Promise<SettlementFormState> {
    const read = (name: string) => {
        const value = formData.get(name);
        return typeof value === "string" ? value : "";
    };
    const values = {
        total: read("total"),
        bank: read("bank"),
        number: read("number"),
        holder: read("holder"),
    };
    const targets = [
        ...new Set(formData.getAll("target").filter((v): v is string => typeof v === "string")),
    ];

    const { supabase, userId } = await getUser();
    if (!userId) redirect(`/auth/login?next=/events/${eventId}/settlement/new`);
    if (!isEventId(eventId) || !targets.every(isEventId)) {
        return { values, errors: { form: GENERIC_ERROR } };
    }

    const result = validateSettlementInput(values, targets.length);
    if (!result.ok) return { values, errors: result.errors };

    // 금액은 보내지 않는다. DB 함수가 총액과 대상 수로 직접 계산해 저장한다.
    const { error } = await supabase.rpc("create_settlement", {
        p_event_id: eventId,
        p_total_amount: result.data.total,
        p_bank_name: result.data.bank,
        p_account_number: result.data.number,
        p_account_holder: result.data.holder,
        p_user_ids: targets,
    });
    if (error) return { values, errors: { form: failureMessage("create_settlement", error) } };

    redirect(`/events/${eventId}/settlement`);
}

async function paymentAction(
    run: (supabase: Awaited<ReturnType<typeof createClient>>) => PromiseLike<{
        error: { message: string } | null;
    }>,
): Promise<ActionResult> {
    const { supabase, userId } = await getUser();
    if (!userId) return { ok: false, message: toUserMessage("not_authenticated") };
    const { error } = await run(supabase);
    if (error) return { ok: false, message: failureMessage("payment", error) };
    refresh();
    return { ok: true };
}

export async function reportPayment(settlementId: string, report: boolean): Promise<ActionResult> {
    if (!isEventId(settlementId)) return { ok: false, message: GENERIC_ERROR };
    return paymentAction((supabase) =>
        supabase.rpc("report_payment", { p_settlement_id: settlementId, p_report: report }),
    );
}

export async function confirmPayment(itemId: string, confirmed: boolean): Promise<ActionResult> {
    if (!isEventId(itemId)) return { ok: false, message: GENERIC_ERROR };
    return paymentAction((supabase) =>
        supabase.rpc("confirm_payment", { p_item_id: itemId, p_confirmed: confirmed }),
    );
}

export async function deleteSettlement(
    eventId: string,
    settlementId: string,
): Promise<ActionResult> {
    if (!isEventId(eventId) || !isEventId(settlementId))
        return { ok: false, message: GENERIC_ERROR };
    const result = await paymentAction((supabase) =>
        supabase.rpc("delete_settlement", { p_settlement_id: settlementId }),
    );
    if (result.ok) redirect(`/events/${eventId}/settlement/new`);
    return result;
}
