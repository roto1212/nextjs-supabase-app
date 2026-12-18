import { cancelEvent } from "@/app/events/actions";
import { ConfirmButton } from "@/components/events/confirm-button";
import { CopyLinkButton } from "@/components/events/copy-link-button";
import { RespondForm } from "@/components/events/respond-form";
import { Roster } from "@/components/events/roster";
import { Button } from "@/components/ui/button";
import { formatKst } from "@/lib/events/datetime";
import {
    getDefaultNickname,
    getMembership,
    getPublicEvent,
    getViewerId,
} from "@/lib/events/queries";
import { formatMyStatus, getMyStatus } from "@/lib/events/queue";
import { parseResponse } from "@/lib/events/response";
import { getEventStatus } from "@/lib/events/status";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

type Props = {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ respond?: string | string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { id } = await params;
    const event = await getPublicEvent(id);
    if (!event) return { title: "모임을 찾을 수 없습니다" };
    const description = `${formatKst(event.starts_at)} · ${event.location}`;
    return {
        title: event.title,
        description,
        openGraph: { title: event.title, description, type: "website" },
    };
}

async function EventDetail({ params, searchParams }: Props) {
    const { id } = await params;
    const event = await getPublicEvent(id);
    if (!event) notFound();

    const viewerId = await getViewerId();
    const membership = viewerId ? await getMembership(id) : null;
    const participants = membership?.event_participants ?? [];
    const mine = participants.find((p) => p.user_id === viewerId);
    const myStatus =
        viewerId && membership ? getMyStatus(participants, event.capacity, viewerId) : null;
    const isHost = Boolean(viewerId) && membership?.host_id === viewerId;

    const status = getEventStatus(event, null, new Date());
    const phase = status === "cancelled" ? "cancelled" : status === "open" ? "open" : "ended";
    const { respond } = await searchParams;
    const nickname = mine?.display_name ?? (viewerId ? await getDefaultNickname(viewerId) : "");

    return (
        <>
            {phase === "cancelled" && (
                <p role="status" className="rounded-md border border-red-500 p-3 text-red-500">
                    취소된 모임입니다.
                </p>
            )}
            <header className="flex flex-col gap-2">
                <h1 className="break-all text-2xl font-bold">{event.title}</h1>
                <p>{formatKst(event.starts_at)}</p>
                <p className="break-all">{event.location}</p>
                <p className="text-sm text-muted-foreground">
                    참석 {event.attending_count}
                    {event.capacity === null ? "명" : ` / 정원 ${event.capacity}`}
                    {event.host_name && ` · 주최 ${event.host_name}`}
                </p>
            </header>
            {event.description && (
                <p className="whitespace-pre-wrap break-words">{event.description}</p>
            )}
            <CopyLinkButton eventId={id} />
            {myStatus && (
                <p role="status" className="font-medium">
                    내 상태: {formatMyStatus(myStatus)}
                </p>
            )}
            <RespondForm
                key={id}
                eventId={id}
                phase={phase}
                isLoggedIn={Boolean(viewerId)}
                initialNickname={nickname}
                currentResponse={parseResponse(mine?.response)}
                respondParam={typeof respond === "string" ? respond : null}
            />
            {isHost && (
                <div className="flex items-start justify-end gap-2">
                    <Button asChild size="sm" variant="outline">
                        <Link href={`/events/${id}/edit`}>수정</Link>
                    </Button>
                    {phase !== "cancelled" && (
                        <ConfirmButton
                            label="모임 취소"
                            question="취소하면 되돌릴 수 없습니다. 취소할까요?"
                            confirmLabel="취소하기"
                            action={cancelEvent.bind(null, id)}
                        />
                    )}
                </div>
            )}
            {viewerId && membership && (
                <Roster
                    eventId={id}
                    hostId={membership.host_id}
                    viewerId={viewerId}
                    capacity={membership.capacity}
                    participants={participants}
                />
            )}
            {viewerId && (
                <Link href="/events" className="text-center text-sm underline underline-offset-4">
                    내 이벤트
                </Link>
            )}
        </>
    );
}

export default function Page(props: Props) {
    return (
        <main className="mx-auto flex w-full max-w-md flex-col gap-6 p-4">
            <Suspense fallback={<p className="text-muted-foreground">불러오는 중...</p>}>
                <EventDetail {...props} />
            </Suspense>
        </main>
    );
}
