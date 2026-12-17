import { LoginForm } from "@/components/login-form";
import { safeNext } from "@/lib/auth/safe-next";
import { Suspense } from "react";

type SearchParams = Promise<{ next?: string | string[] }>;

async function LoginFormWithNext({ searchParams }: { searchParams: SearchParams }) {
    const { next } = await searchParams;
    return <LoginForm next={safeNext(typeof next === "string" ? next : null)} />;
}

export default function Page({ searchParams }: { searchParams: SearchParams }) {
    return (
        <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
            <div className="w-full max-w-sm">
                <Suspense>
                    <LoginFormWithNext searchParams={searchParams} />
                </Suspense>
            </div>
        </div>
    );
}
