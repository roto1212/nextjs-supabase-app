"use client";

import type { SettlementFormState } from "@/app/events/[id]/settlement/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { calculateSettlement } from "@/lib/settlement/calc";
import { parseTotal } from "@/lib/settlement/validation";
import { withNetworkFallback } from "@/lib/events/guard-action";
import { useActionState, useMemo, useState } from "react";

export type Candidate = { userId: string; name: string; label: string; checked: boolean };

type Props = {
    action: (state: SettlementFormState, formData: FormData) => Promise<SettlementFormState>;
    candidates: Candidate[];
};

const won = (value: number) => `${value.toLocaleString("ko-KR")}원`;

function FieldError({ id, message }: { id: string; message?: string }) {
    if (!message) return null;
    return (
        <p id={`${id}-error`} role="alert" className="text-sm text-red-500">
            {message}
        </p>
    );
}

export function SettlementForm({ action, candidates }: Props) {
    const guarded = useMemo(() => withNetworkFallback(action), [action]);
    const [state, formAction, pending] = useActionState(guarded, {
        values: { total: "", bank: "", number: "", holder: "" },
        errors: {},
    });
    const [total, setTotal] = useState("");
    const [checked, setChecked] = useState(
        () => new Set(candidates.filter((c) => c.checked).map((c) => c.userId)),
    );
    const { values, errors } = state;

    const parsedTotal = parseTotal(total);
    const preview = parsedTotal === null ? null : calculateSettlement(parsedTotal, checked.size);

    const toggle = (userId: string) =>
        setChecked((previous) => {
            const next = new Set(previous);
            if (!next.delete(userId)) next.add(userId);
            return next;
        });

    return (
        <form action={formAction} noValidate className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
                <Label htmlFor="total">총액 (원)</Label>
                <Input
                    id="total"
                    name="total"
                    inputMode="numeric"
                    value={total}
                    onChange={(e) => setTotal(e.target.value)}
                    aria-invalid={Boolean(errors.total)}
                />
                <FieldError id="total" message={errors.total} />
            </div>

            <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 text-sm font-medium">정산 대상 ({checked.size}명)</legend>
                {candidates.map((candidate) => (
                    <label key={candidate.userId} className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            checked={checked.has(candidate.userId)}
                            onChange={() => toggle(candidate.userId)}
                            className="size-4"
                        />
                        {checked.has(candidate.userId) && (
                            <input type="hidden" name="target" value={candidate.userId} />
                        )}
                        <span className="break-all">{candidate.name}</span>
                        <span className="text-xs text-muted-foreground">{candidate.label}</span>
                    </label>
                ))}
                <FieldError id="targets" message={errors.targets} />
            </fieldset>

            <section aria-label="계산 미리보기" className="rounded-md border p-3 text-sm">
                {preview?.ok ? (
                    <dl className="grid grid-cols-2 gap-1">
                        <dt>1인당 금액</dt>
                        <dd className="text-right font-medium">{won(preview.perPerson)}</dd>
                        <dt>걷히는 합계</dt>
                        <dd className="text-right">{won(preview.collected)}</dd>
                        <dt>차액 (주최자 몫)</dt>
                        <dd className="text-right">{won(preview.surplus)}</dd>
                        <dt className="col-span-2 mt-1 text-xs text-muted-foreground">
                            {preview.unit}원 단위로 올려 계산합니다.
                        </dt>
                    </dl>
                ) : (
                    <p className="text-muted-foreground">총액과 대상자를 입력하면 계산됩니다.</p>
                )}
            </section>

            <div className="flex flex-col gap-2">
                <Label htmlFor="bank">은행</Label>
                <Input id="bank" name="bank" defaultValue={values.bank} />
                <FieldError id="bank" message={errors.bank} />
            </div>
            <div className="flex flex-col gap-2">
                <Label htmlFor="number">계좌번호</Label>
                <Input id="number" name="number" inputMode="numeric" defaultValue={values.number} />
                <FieldError id="number" message={errors.number} />
            </div>
            <div className="flex flex-col gap-2">
                <Label htmlFor="holder">예금주</Label>
                <Input id="holder" name="holder" defaultValue={values.holder} />
                <FieldError id="holder" message={errors.holder} />
            </div>

            <p className="text-xs text-muted-foreground">
                확정하면 대상자와 금액을 바꿀 수 없습니다. 계좌 정보는 정산 대상자에게만 보입니다.
            </p>
            <FieldError id="form" message={errors.form} />
            <Button type="submit" disabled={pending}>
                {pending ? "확정 중..." : "정산 확정"}
            </Button>
        </form>
    );
}
