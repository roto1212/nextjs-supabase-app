import { createSettlement } from "@/app/events/[id]/settlement/actions";
import { SettlementForm, type Candidate } from "@/components/settlement/settlement-form";
import { getMembership, getViewerId, isEventId } from "@/lib/events/queries";
import { buildRoster } from "@/lib/events/queue";
import { getEventStatus } from "@/lib/events/status";
import { getSettlement } from "@/lib/settlement/queries";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

type Props = { params: Promise<{ id: string }> };

async function NewSettlement({ params }: Props) {
    const { id } = await params;
    if (!isEventId(id)) notFound();
    const viewerId = await getViewerId();
    const event = await getMembership(id);

    if (!event || event.host_id !== viewerId) {
        return <p role="alert">이 모임의 정산을 만들 권한이 없습니다.</p>;
    }
    if (await getSettlement(id)) redirect(`/events/${id}/settlement`);
    if (getEventStatus(event, null, new Date()) !== "ended") {
        return (
            <p role="alert">
                {event.cancelled_at
                    ? "취소된 모임에는 정산을 만들 수 없습니다."
                    : "모임이 끝난 뒤에 정산을 만들 수 있습니다."}
            </p>
        );
    }

    // 후보는 응답한 사람만이다. 기본으로 체크하는 것은 참석 확정자다.
    const roster = buildRoster(event.event_participants, event.capacity);
    const groups = [
        { members: roster.confirmed, label: "참석 확정", checked: true },
        { members: roster.waiting, label: "대기", checked: false },
        { members: roster.maybe, label: "미정", checked: false },
        { members: roster.declined, label: "불참", checked: false },
    ];
    const candidates: Candidate[] = groups.flatMap((group) =>
        group.members.map((member) => ({
            userId: member.user_id,
            name: member.display_name,
            label: group.label,
            checked: group.checked,
        })),
    );

    return <SettlementForm action={createSettlement.bind(null, id)} candidates={candidates} />;
}

export default function Page({ params }: Props) {
    return (
        <main className="mx-auto flex w-full max-w-md flex-col gap-6 p-4">
            <h1 className="text-xl font-semibold">정산 만들기</h1>
            <Suspense fallback={<p className="text-muted-foreground">불러오는 중...</p>}>
                <NewSettlement params={params} />
            </Suspense>
            <Link href="/events" className="text-center text-sm underline underline-offset-4">
                내 이벤트
            </Link>
        </main>
    );
}
