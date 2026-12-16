import { safeNext } from "@/lib/auth/safe-next";
import { createClient } from "@/lib/supabase/server";
import { type EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { type NextRequest } from "next/server";

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const token_hash = searchParams.get("token_hash");
    const type = searchParams.get("type") as EmailOtpType | null;
    const next = searchParams.get("next") ?? "/";

    if (token_hash && type) {
        const supabase = await createClient();

        const { error } = await supabase.auth.verifyOtp({
            type,
            token_hash,
        });
        if (!error) {
            // redirect user to specified redirect URL or root of app
            redirect(safeNext(next, "/"));
        } else {
            // 내부 에러 메시지는 URL에 노출하지 않고 서버 로그로만 남긴다.
            console.error("[auth/confirm] verifyOtp failed:", error.message);
            redirect(`/auth/error?error=${encodeURIComponent("인증에 실패했습니다.")}`);
        }
    }

    // redirect the user to an error page with some instructions
    redirect(`/auth/error?error=${encodeURIComponent("잘못된 인증 링크입니다.")}`);
}
