"use client";

import { signInWithGoogle } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { useFormStatus } from "react-dom";

function GoogleIcon() {
    return (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4">
            <path
                fill="#4285F4"
                d="M23.5 12.27c0-.82-.07-1.6-.21-2.36H12v4.47h6.45a5.51 5.51 0 0 1-2.39 3.62v3h3.87c2.27-2.09 3.57-5.17 3.57-8.73Z"
            />
            <path
                fill="#34A853"
                d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1A12 12 0 0 0 12 24Z"
            />
            <path
                fill="#FBBC05"
                d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28v-3.1H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4-3.1Z"
            />
            <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4 3.1C6.22 6.86 8.87 4.75 12 4.75Z"
            />
        </svg>
    );
}

function SubmitButton({ label }: { label: string }) {
    const { pending } = useFormStatus();

    return (
        <Button type="submit" variant="outline" className="w-full" disabled={pending}>
            <GoogleIcon />
            {pending ? "구글로 이동 중..." : label}
        </Button>
    );
}

export function GoogleLoginButton({
    next,
    label = "구글로 계속하기",
}: {
    next?: string;
    label?: string;
}) {
    return (
        <form action={signInWithGoogle}>
            {next && <input type="hidden" name="next" value={next} />}
            <SubmitButton label={label} />
        </form>
    );
}
