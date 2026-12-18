"use client";

import { Button } from "@/components/ui/button";

// 오류 내용(`error.message`)은 화면에 싣지 않는다. 서버 로그에 남는다.
export default function Error({ reset }: { reset: () => void }) {
    return (
        <main className="mx-auto flex min-h-svh w-full max-w-md flex-col items-center justify-center gap-3 p-8 text-center">
            <p role="alert">문제가 생겼습니다. 잠시 후 다시 시도해 주세요.</p>
            <Button onClick={reset}>다시 시도</Button>
        </main>
    );
}
