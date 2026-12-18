import { updateEvent } from "@/app/events/actions";
import { EventForm } from "@/components/events/event-form";
import { isoToKstInput } from "@/lib/events/datetime";
import { getMembership, getViewerId, isEventId } from "@/lib/events/queries";
import { getSettlement } from "@/lib/settlement/queries";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

type Props = { params: Promise<{ id: string }> };

async function EditForm({ params }: Props) {
    const { id } = await params;
    if (!isEventId(id)) notFound();
    const viewerId = await getViewerId();
    const event = await getMembership(id);

    if (!event || event.host_id !== viewerId) {
        return <p role="alert">이 모임을 수정할 권한이 없습니다.</p>;
    }

    const hasSettlement = Boolean(await getSettlement(id));

    return (
        <>
            <EventForm
                lockStartsAt={hasSettlement}
                key={event.updated_at}
                action={updateEvent.bind(null, id)}
                submitLabel="저장"
                initialValues={{
                    title: event.title,
                    startsAt: isoToKstInput(event.starts_at),
                    location: event.location,
                    capacity: event.capacity?.toString() ?? "",
                    description: event.description ?? "",
                    nickname: "",
                }}
            />
            <Link href={`/events/${id}`} className="text-center text-sm underline">
                돌아가기
            </Link>
        </>
    );
}

export default function Page({ params }: Props) {
    return (
        <main className="mx-auto flex w-full max-w-md flex-col gap-6 p-4">
            <h1 className="text-xl font-semibold">이벤트 수정</h1>
            <Suspense fallback={<p className="text-muted-foreground">불러오는 중...</p>}>
                <EditForm params={params} />
            </Suspense>
        </main>
    );
}
