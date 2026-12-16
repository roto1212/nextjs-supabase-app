import { safeNext } from "@/lib/auth/safe-next";
import { createClient } from "@/lib/supabase/server";
import { NextResponse, type NextRequest } from "next/server";

/**
 * OAuth(구글 등) 로그인 콜백. Supabase가 붙여준 `code`를 세션으로 교환한다.
 */
export async function GET(request: NextRequest) {
    const { searchParams, origin } = new URL(request.url);
    const code = searchParams.get("code");
    const next = safeNext(searchParams.get("next"));

    if (code) {
        const supabase = await createClient();
        const { error } = await supabase.auth.exchangeCodeForSession(code);

        if (!error) {
            // 로드밸런서 뒤에서는 origin이 내부 주소일 수 있어 x-forwarded-host를 우선한다.
            const forwardedHost = request.headers.get("x-forwarded-host");
            const isLocal = process.env.NODE_ENV === "development";
            const base = !isLocal && forwardedHost ? `https://${forwardedHost}` : origin;
            return NextResponse.redirect(`${base}${next}`);
        }
        console.error("[auth/callback] exchangeCodeForSession failed:", error.message);
    }

    return NextResponse.redirect(
        `${origin}/auth/error?error=${encodeURIComponent("로그인에 실패했습니다. 다시 시도해 주세요.")}`,
    );
}
