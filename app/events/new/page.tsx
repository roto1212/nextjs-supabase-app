import { createEvent } from "@/app/events/actions";
import { EventForm } from "@/components/events/event-form";
import { getDefaultNickname, getViewerId } from "@/lib/events/queries";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

async function CreateForm() {
    const viewerId = await getViewerId();
    if (!viewerId) redirect("/auth/login?next=/events/new");

    return (
        <EventForm
            action={createEvent}
            submitLabel="만들기"
            withNickname
            initialValues={{
                title: "",
                startsAt: "",
                location: "",
                capacity: "",
                description: "",
                nickname: await getDefaultNickname(viewerId),
            }}
        />
    );
}

export default function Page() {
    return (
        <main className="mx-auto flex w-full max-w-md flex-col gap-6 p-4">
            <h1 className="text-xl font-semibold">이벤트 만들기</h1>
            <Suspense fallback={<p className="text-muted-foreground">불러오는 중...</p>}>
                <CreateForm />
            </Suspense>
            <Link href="/events" className="text-center text-sm underline underline-offset-4">
                내 이벤트
            </Link>
        </main>
    );
}
