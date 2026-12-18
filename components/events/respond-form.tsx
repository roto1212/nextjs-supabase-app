"use client";

import { respondToEvent } from "@/app/events/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GENERIC_ERROR, toUserMessage } from "@/lib/events/messages";
import { parseNickname } from "@/lib/events/nickname";
import { pendingKey, readPendingResponse, RESPONSE_LABELS, RESPONSES } from "@/lib/events/response";
import type { EventResponse } from "@/lib/events/types";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";

type RespondFormProps = {
    eventId: string;
    phase: "open" | "ended" | "cancelled";
    isLoggedIn: boolean;
    initialNickname: string;
    currentResponse: EventResponse | null;
    respondParam: string | null;
};

export function RespondForm({
    eventId,
    phase,
    isLoggedIn,
    initialNickname,
    currentResponse,
    respondParam,
}: RespondFormProps) {
    const router = useRouter();
    const [nickname, setNickname] = useState(initialNickname);
    const [message, setMessage] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    const submit = useCallback(
        (response: EventResponse, name: string, afterwards?: () => void) => {
            startTransition(async () => {
                setMessage(null);
                try {
                    const result = await respondToEvent(eventId, response, name);
                    if (!result.ok) setMessage(result.message);
                } catch {
                    setMessage(GENERIC_ERROR);
                }
                afterwards?.();
            });
        },
        [eventId],
    );

    // 로그인하고 돌아온 경우: 렌더링이 아니라 로드 후 Server Action으로 한 번만 처리한다.
    useEffect(() => {
        if (!isLoggedIn || !respondParam) return;
        const key = pendingKey(eventId);
        const intent = readPendingResponse(respondParam, sessionStorage.getItem(key));
        sessionStorage.removeItem(key);
        const clearQuery = () => router.replace(`/events/${eventId}`, { scroll: false });
        if (!intent) return clearQuery();

        startTransition(() => {
            setNickname(intent.nickname);
            if (phase !== "open") {
                setMessage(toUserMessage("event_closed"));
                clearQuery();
                return;
            }
            submit(intent.response, intent.nickname, clearQuery);
        });
    }, [eventId, isLoggedIn, phase, respondParam, router, submit]);

    const choose = (response: EventResponse) => {
        const name = parseNickname(nickname);
        if (!name) return;
        if (!isLoggedIn) {
            sessionStorage.setItem(
                pendingKey(eventId),
                JSON.stringify({ response, nickname: name }),
            );
            const next = `/events/${eventId}?respond=${response}`;
            router.push(`/auth/login?next=${encodeURIComponent(next)}`);
            return;
        }
        submit(response, name);
    };

    const notice = message && (
        <p role="alert" className="text-sm text-red-500">
            {message}
        </p>
    );

    if (phase === "cancelled") return notice || null;

    const disabled = pending || phase !== "open" || !parseNickname(nickname);

    return (
        <section aria-label="참석 응답" className="flex flex-col gap-3">
            <div className="flex flex-col gap-2">
                <Label htmlFor="nickname">별명</Label>
                <Input
                    id="nickname"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="이 모임에서 보일 이름 (1~20자)"
                    disabled={phase !== "open"}
                />
            </div>
            <div className="grid grid-cols-3 gap-2">
                {RESPONSES.map((response) => (
                    <Button
                        key={response}
                        type="button"
                        variant={currentResponse === response ? "default" : "outline"}
                        aria-pressed={currentResponse === response}
                        disabled={disabled}
                        onClick={() => choose(response)}
                    >
                        {RESPONSE_LABELS[response]}
                    </Button>
                ))}
            </div>
            {phase === "ended" && (
                <p className="text-sm text-muted-foreground">모집이 끝난 모임입니다.</p>
            )}
            {notice}
        </section>
    );
}
