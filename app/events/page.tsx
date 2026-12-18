import { LogoutButton } from "@/components/logout-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatKst } from "@/lib/events/datetime";
import { groupMyEvents, type ListTab } from "@/lib/events/my-events";
import { getViewerId } from "@/lib/events/queries";
import { formatMyStatus, getMyStatus } from "@/lib/events/queue";
import { getEventStatus, STATUS_LABELS } from "@/lib/events/status";
import { paymentState, summarizePayments } from "@/lib/settlement/state";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

type SearchParams = Promise<{ tab?: string | string[] }>;

const TABS: { key: ListTab; label: string; empty: string }[] = [
    { key: "hosted", label: "내가 만든 모임", empty: "아직 만든 모임이 없습니다." },
    { key: "joined", label: "참여 중인 모임", empty: "참여 중인 모임이 없습니다." },
];

async function EventList({ searchParams }: { searchParams: SearchParams }) {
    const { tab: rawTab } = await searchParams;
    const current = TABS.find((t) => t.key === rawTab) ?? TABS[0];
    const viewerId = await getViewerId();
    if (!viewerId) redirect("/auth/login?next=/events");

    // RLS가 내가 주최하거나 응답한 모임만 돌려준다. 명단까지 한 번에 읽는다.
    const supabase = await createClient();
    const { data, error } = await supabase
        .from("events")
        .select(
            "*, event_participants(id, user_id, response, attending_at), settlements(id, settlement_items(user_id, paid_reported_at, paid_confirmed_at))",
        );
    if (error) return <p role="alert">목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>;

    const now = new Date();
    const groups = groupMyEvents(data, viewerId, current.key, now);

    return (
        <>
            <nav aria-label="목록 구분" className="grid grid-cols-2 gap-2">
                {TABS.map((t) => (
                    <Button key={t.key} asChild variant={t === current ? "default" : "outline"}>
                        <Link
                            href={`/events?tab=${t.key}`}
                            aria-current={t === current ? "page" : undefined}
                        >
                            {t.label}
                        </Link>
                    </Button>
                ))}
            </nav>
            {groups.upcoming.length + groups.past.length === 0 && (
                <p className="py-8 text-center text-sm text-muted-foreground">{current.empty}</p>
            )}
            {(
                [
                    ["예정", groups.upcoming],
                    ["지난 모임", groups.past],
                ] as const
            )
                .filter(([, events]) => events.length > 0)
                .map(([title, events]) => (
                    <section key={title} className="flex flex-col gap-2">
                        <h2 className="text-sm font-medium text-muted-foreground">{title}</h2>
                        <ul className="flex flex-col gap-2">
                            {events.map((event) => {
                                const mine = getMyStatus(
                                    event.event_participants,
                                    event.capacity,
                                    viewerId,
                                );
                                const items = event.settlements?.settlement_items ?? [];
                                const isHost = event.host_id === viewerId;
                                const status = getEventStatus(
                                    event,
                                    event.settlements
                                        ? {
                                              allConfirmed: isHost
                                                  ? summarizePayments(items, viewerId).allConfirmed
                                                  : false,
                                          }
                                        : null,
                                    now,
                                );
                                const myItem = items.find((item) => item.user_id === viewerId);
                                const needsPayment =
                                    !isHost && myItem && paymentState(myItem) === "unpaid";
                                return (
                                    <li key={event.id}>
                                        <Link
                                            href={`/events/${event.id}`}
                                            className="flex flex-col gap-1 rounded-md border p-3 hover:bg-accent"
                                        >
                                            <span className="break-all font-medium">
                                                {event.title}
                                            </span>
                                            <span className="text-sm text-muted-foreground">
                                                {formatKst(event.starts_at)}
                                            </span>
                                            <div className="flex gap-1">
                                                <Badge variant="outline">
                                                    {STATUS_LABELS[status]}
                                                </Badge>
                                                {mine && <Badge>{formatMyStatus(mine)}</Badge>}
                                                {needsPayment && (
                                                    <Badge variant="destructive">입금 필요</Badge>
                                                )}
                                            </div>
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                ))}
        </>
    );
}

export default function Page({ searchParams }: { searchParams: SearchParams }) {
    return (
        <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
            <header className="flex items-center justify-between">
                <h1 className="text-xl font-semibold">내 이벤트</h1>
                <LogoutButton />
            </header>
            <Button asChild>
                <Link href="/events/new">이벤트 만들기</Link>
            </Button>
            <Suspense fallback={<p className="text-muted-foreground">불러오는 중...</p>}>
                <EventList searchParams={searchParams} />
            </Suspense>
        </main>
    );
}
