"use client";

import type { ActionResult } from "@/app/events/actions";
import { Button } from "@/components/ui/button";
import { GENERIC_ERROR } from "@/lib/events/messages";
import { useState, useTransition } from "react";

type PaymentButtonProps = {
    label: string;
    variant?: "default" | "outline" | "ghost";
    action: () => Promise<ActionResult>;
};

/** 입금 신고·취소, 입금 확인·해제 버튼. 요청 중에는 비활성이고 실패하면 사유를 보여 준다. */
export function PaymentButton({ label, variant = "outline", action }: PaymentButtonProps) {
    const [message, setMessage] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    const run = () =>
        startTransition(async () => {
            try {
                const result = await action();
                setMessage(result.ok ? null : result.message);
            } catch {
                setMessage(GENERIC_ERROR);
            }
        });

    return (
        <span className="flex flex-col items-end gap-1">
            <Button type="button" size="sm" variant={variant} disabled={pending} onClick={run}>
                {label}
            </Button>
            {message && (
                <span role="alert" className="text-xs text-red-500">
                    {message}
                </span>
            )}
        </span>
    );
}
