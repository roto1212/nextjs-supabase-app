"use client";

import { Button } from "@/components/ui/button";

export default function Error({ reset }: { reset: () => void }) {
    return (
        <main className="mx-auto flex w-full max-w-md flex-col items-center gap-3 p-8 text-center">
            <p role="alert">화면을 불러오지 못했습니다.</p>
            <Button onClick={reset}>다시 시도</Button>
        </main>
    );
}
