import Link from "next/link";

export default function NotFound() {
    return (
        <main className="mx-auto flex min-h-svh w-full max-w-md flex-col items-center justify-center gap-3 p-8 text-center">
            <h1 className="text-xl font-semibold">404 · 페이지를 찾을 수 없습니다</h1>
            <p className="text-sm text-muted-foreground">주소가 정확한지 확인해 주세요.</p>
            <Link href="/" className="text-sm underline underline-offset-4">
                처음으로
            </Link>
        </main>
    );
}
