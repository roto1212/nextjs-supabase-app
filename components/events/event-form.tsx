"use client";

import type { EventFormState } from "@/app/events/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { withNetworkFallback } from "@/lib/events/guard-action";
import { useActionState, useMemo } from "react";

type EventFormProps = {
    action: (state: EventFormState, formData: FormData) => Promise<EventFormState>;
    initialValues: EventFormState["values"];
    submitLabel: string;
    withNickname?: boolean;
    /** 정산이 있으면 일시를 바꿀 수 없다. */
    lockStartsAt?: boolean;
};

function FieldError({ id, message }: { id: string; message?: string }) {
    if (!message) return null;
    return (
        <p id={`${id}-error`} role="alert" className="text-sm text-red-500">
            {message}
        </p>
    );
}

export function EventForm({
    action,
    initialValues,
    submitLabel,
    withNickname,
    lockStartsAt,
}: EventFormProps) {
    const guarded = useMemo(() => withNetworkFallback(action), [action]);
    const [state, formAction, pending] = useActionState(guarded, {
        values: initialValues,
        errors: {},
    });
    const { values, errors } = state;

    const field = (name: keyof EventFormState["values"]) => ({
        id: name,
        name,
        defaultValue: values[name],
        "aria-invalid": Boolean(errors[name]),
        "aria-describedby": errors[name] ? `${name}-error` : undefined,
    });

    return (
        <form action={formAction} noValidate className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
                <Label htmlFor="title">제목</Label>
                <Input {...field("title")} placeholder="토요일 아침 수영" />
                <FieldError id="title" message={errors.title} />
            </div>
            <div className="flex flex-col gap-2">
                <Label htmlFor="startsAt">일시 (한국 시간)</Label>
                <Input {...field("startsAt")} type="datetime-local" readOnly={lockStartsAt} />
                {lockStartsAt && (
                    <p className="text-xs text-muted-foreground">
                        정산이 있는 모임은 일시를 바꿀 수 없습니다.
                    </p>
                )}
                <FieldError id="startsAt" message={errors.startsAt} />
            </div>
            <div className="flex flex-col gap-2">
                <Label htmlFor="location">장소</Label>
                <Input {...field("location")} />
                <FieldError id="location" message={errors.location} />
            </div>
            <div className="flex flex-col gap-2">
                <Label htmlFor="capacity">정원 (주최자 포함, 비우면 무제한)</Label>
                <Input {...field("capacity")} inputMode="numeric" />
                <FieldError id="capacity" message={errors.capacity} />
            </div>
            <div className="flex flex-col gap-2">
                <Label htmlFor="description">공지</Label>
                <textarea
                    {...field("description")}
                    rows={6}
                    className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring md:text-sm"
                />
                <p className="text-xs text-muted-foreground">
                    공지는 링크를 받은 누구나 로그인 없이 볼 수 있습니다.
                </p>
                <FieldError id="description" message={errors.description} />
            </div>
            {withNickname && (
                <div className="flex flex-col gap-2">
                    <Label htmlFor="nickname">이 모임에서 쓸 내 별명</Label>
                    <Input {...field("nickname")} />
                    <FieldError id="nickname" message={errors.nickname} />
                </div>
            )}
            <FieldError id="form" message={errors.form} />
            <Button type="submit" disabled={pending}>
                {pending ? "저장 중..." : submitLabel}
            </Button>
        </form>
    );
}
