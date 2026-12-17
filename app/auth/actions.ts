"use server";

import { safeNext } from "@/lib/auth/safe-next";
import { createClient } from "@/lib/supabase/server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

const LOGIN_FAILED = encodeURIComponent("구글 로그인을 시작하지 못했습니다. 다시 시도해 주세요.");

/**
 * 구글 로그인을 시작한다. Supabase가 만든 구글 인증 URL로 리다이렉트한다.
 * 폼의 `next`는 내부 경로만 허용하고, 콜백에서 한 번 더 검증한다.
 */
export async function signInWithGoogle(formData: FormData): Promise<void> {
    const rawNext = formData.get("next");
    const next = safeNext(typeof rawNext === "string" ? rawNext : null);

    const headerStore = await headers();
    const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
    const proto = headerStore.get("x-forwarded-proto") ?? "http";
    const origin = headerStore.get("origin") ?? `${proto}://${host}`;

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
            redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
        },
    });

    if (error || !data.url) {
        if (error) console.error("[auth/actions] signInWithOAuth failed:", error.message);
        redirect(`/auth/error?error=${LOGIN_FAILED}`);
    }

    redirect(data.url);
}
