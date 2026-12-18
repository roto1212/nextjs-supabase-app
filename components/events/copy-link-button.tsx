"use client";

import { Button } from "@/components/ui/button";
import { useState } from "react";

export function CopyLinkButton({ eventId }: { eventId: string }) {
    const [result, setResult] = useState<"copied" | "failed" | null>(null);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(`${window.location.origin}/events/${eventId}`);
            setResult("copied");
        } catch {
            setResult("failed");
        }
    };

    return (
        <div className="flex flex-col gap-1">
            <Button type="button" variant="outline" onClick={copy}>
                {result === "copied" ? "복사됨" : "링크 복사"}
            </Button>
            {result === "failed" && (
                <p role="alert" className="text-sm text-red-500">
                    복사하지 못했습니다. 주소창의 링크를 직접 복사해 주세요.
                </p>
            )}
        </div>
    );
}
