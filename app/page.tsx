import { GoogleLoginButton } from "@/components/google-login-button";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { hasEnvVars } from "@/lib/utils";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

async function RedirectIfSignedIn() {
    if (!hasEnvVars) return null;
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    if (data?.claims) redirect("/events");
    return null;
}

export default function Home() {
    return (
        <main className="mx-auto flex min-h-svh w-full max-w-sm flex-col justify-center gap-8 p-6">
            <Suspense>
                <RedirectIfSignedIn />
            </Suspense>
            <div className="flex flex-col gap-3 text-center">
                <h1 className="text-3xl font-bold">모임 이벤트 관리</h1>
                <p className="text-muted-foreground">
                    링크 하나로 공지하고, 참석을 자동으로 집계하고, 정산 입금까지 확인하세요.
                </p>
            </div>
            <div className="flex flex-col gap-3">
                <GoogleLoginButton label="구글로 시작하기" />
                <Button asChild variant="ghost">
                    <Link href="/auth/login">이메일로 로그인</Link>
                </Button>
            </div>
        </main>
    );
}
