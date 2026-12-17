import { LogoutButton } from "@/components/logout-button";

export default function Page() {
    return (
        <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
            <header className="flex items-center justify-between">
                <h1 className="text-xl font-semibold">내 이벤트</h1>
                <LogoutButton />
            </header>
            <p className="text-sm text-muted-foreground">이벤트 목록은 준비 중입니다.</p>
        </main>
    );
}
