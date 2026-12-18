"use client";

import { Button } from "@/components/ui/button";
import { useState } from "react";

export function CopyTextButton({ text, label }: { text: string; label: string }) {
    const [result, setResult] = useState<"copied" | "failed" | null>(null);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setResult("copied");
        } catch {
            setResult("failed");
        }
    };

    return (
        <span className="flex flex-col items-start gap-1">
            <Button type="button" size="sm" variant="outline" onClick={copy}>
                {result === "copied" ? "복사됨" : label}
            </Button>
            {result === "failed" && (
                <span role="alert" className="text-xs text-red-500">
                    복사하지 못했습니다. 직접 복사해 주세요.
                </span>
            )}
        </span>
    );
}
