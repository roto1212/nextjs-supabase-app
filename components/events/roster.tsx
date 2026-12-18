import { removeParticipant } from "@/app/events/actions";
import { ConfirmButton } from "@/components/events/confirm-button";
import { buildRoster, type QueueEntry } from "@/lib/events/queue";

type Member = QueueEntry & { user_id: string; display_name: string };

type RosterProps = {
    eventId: string;
    hostId: string;
    viewerId: string;
    capacity: number | null;
    participants: Member[];
};

export function Roster({ eventId, hostId, viewerId, capacity, participants }: RosterProps) {
    const roster = buildRoster(participants, capacity);
    const sections = [
        { title: "참석 확정", members: roster.confirmed, numbered: false },
        { title: "대기", members: roster.waiting, numbered: true },
        { title: "미정", members: roster.maybe, numbered: false },
        { title: "불참", members: roster.declined, numbered: false },
    ];
    const isHost = viewerId === hostId;

    return (
        <section aria-label="명단" className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">명단</h2>
            {sections
                .filter((section) => section.members.length > 0)
                .map((section) => (
                    <div key={section.title} className="flex flex-col gap-1">
                        <h3 className="text-sm font-medium text-muted-foreground">
                            {section.title} {section.members.length}
                        </h3>
                        <ul className="divide-y">
                            {section.members.map((member, index) => (
                                <li
                                    key={member.id}
                                    className="flex items-center justify-between gap-2 py-2"
                                >
                                    <span className="break-all">
                                        {section.numbered && `${index + 1}. `}
                                        {member.display_name}
                                        {member.user_id === hostId && " (주최자)"}
                                        {member.user_id === viewerId && " (나)"}
                                    </span>
                                    {isHost && member.user_id !== hostId && (
                                        <ConfirmButton
                                            label="제외"
                                            question={`${member.display_name} 님을 제외할까요?`}
                                            confirmLabel="제외하기"
                                            action={removeParticipant.bind(
                                                null,
                                                eventId,
                                                member.id,
                                            )}
                                        />
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            {participants.every((member) => member.user_id === hostId) && (
                <p className="text-sm text-muted-foreground">
                    아직 응답한 사람이 없습니다. 링크를 공유해 보세요.
                </p>
            )}
        </section>
    );
}
