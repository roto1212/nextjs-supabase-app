"use client";

import type { ActionResult } from "@/app/events/actions";
import { Button } from "@/components/ui/button";
import { GENERIC_ERROR } from "@/lib/events/messages";
import { useEffect, useRef, useState, useTransition } from "react";

type ConfirmButtonProps = {
    label: string;
    question: string;
    confirmLabel: string;
    action: () => Promise<ActionResult>;
};

/** 되돌릴 수 없는 작업은 같은 자리에서 한 번 더 확인받는다. */
export function ConfirmButton({ label, question, confirmLabel, action }: ConfirmButtonProps) {
    const [asking, setAsking] = useState(false);
    const [message, setMessage] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();
    const openRef = useRef<HTMLButtonElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);
    const wasAsking = useRef(false);

    useEffect(() => {
        if (asking) closeRef.current?.focus();
        else if (wasAsking.current) openRef.current?.focus();
        wasAsking.current = asking;
    }, [asking]);

    const run = () => {
        startTransition(async () => {
            try {
                const result = await action();
                setMessage(result.ok ? null : result.message);
                setAsking(false);
            } catch {
                setMessage(GENERIC_ERROR);
            }
        });
    };

    return (
        <div className="flex flex-col items-end gap-2">
            {asking ? (
                <div
                    role="alertdialog"
                    aria-label={question}
                    onKeyDown={(e) => e.key === "Escape" && setAsking(false)}
                    className="flex flex-col items-end gap-2"
                >
                    <p className="text-sm">{question}</p>
                    <div className="flex gap-2">
                        <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            disabled={pending}
                            onClick={run}
                        >
                            {confirmLabel}
                        </Button>
                        <Button
                            ref={closeRef}
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={pending}
                            onClick={() => setAsking(false)}
                        >
                            닫기
                        </Button>
                    </div>
                </div>
            ) : (
                <Button
                    ref={openRef}
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setAsking(true)}
                >
                    {label}
                </Button>
            )}
            {message && (
                <p role="alert" className="text-sm text-red-500">
                    {message}
                </p>
            )}
        </div>
    );
}
