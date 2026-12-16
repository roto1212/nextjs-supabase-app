"use server";

import { createClient } from "@/lib/supabase/server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

const LOGIN_FAILED = encodeURIComponent("구글 로그인을 시작하지 못했습니다. 다시 시도해 주세요.");

/**
 * 구글 로그인을 시작한다. Supabase가 만든 구글 인증 URL로 리다이렉트한다.
 */
export async function signInWithGoogle(): Promise<void> {
    const headerStore = await headers();
    const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
    const proto = headerStore.get("x-forwarded-proto") ?? "http";
    const origin = headerStore.get("origin") ?? `${proto}://${host}`;

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
            redirectTo: `${origin}/auth/callback?next=/protected`,
        },
    });

    if (error || !data.url) {
        if (error) console.error("[auth/actions] signInWithOAuth failed:", error.message);
        redirect(`/auth/error?error=${LOGIN_FAILED}`);
    }

    redirect(data.url);
}
