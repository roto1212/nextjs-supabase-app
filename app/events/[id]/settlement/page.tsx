import { ConfirmButton } from "@/components/events/confirm-button";
import { CopyTextButton } from "@/components/events/copy-text-button";
import { PaymentButton } from "@/components/settlement/payment-actions";
import { Badge } from "@/components/ui/badge";
import { getMembership, getViewerId, isEventId } from "@/lib/events/queries";
import { getSettlement } from "@/lib/settlement/queries";
import { PAYMENT_LABELS, paymentState, summarizePayments } from "@/lib/settlement/state";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { confirmPayment, deleteSettlement, reportPayment } from "./actions";

type Props = { params: Promise<{ id: string }> };

const won = (value: number) => `${value.toLocaleString("ko-KR")}원`;

async function SettlementView({ params }: Props) {
    const { id } = await params;
    if (!isEventId(id)) notFound();
    const viewerId = await getViewerId();
    const settlement = viewerId ? await getSettlement(id) : null;

    // 정산이 없는 경우와 볼 권한이 없는 경우를 구분해 알려 주지 않는다.
    if (!viewerId || !settlement) {
        return <p role="alert">정산을 볼 수 없습니다. 정산이 없거나 대상자가 아닙니다.</p>;
    }

    const event = await getMembership(id);
    const hostId = event?.host_id;
    const isHost = viewerId === hostId;
    const items = settlement.settlement_items;
    const summary = summarizePayments(items, hostId ?? "");

    if (isHost) {
        const reportedCount = summary.reported;
        return (
            <>
                <section aria-label="정산 요약" className="flex flex-col gap-1">
                    <p className="text-lg font-semibold">총액 {won(settlement.total_amount)}</p>
                    <p>
                        입금 현황 {summary.confirmed} / {summary.total}명 확인
                        {summary.allConfirmed && " · 정산 완료"}
                    </p>
                    {summary.allConfirmed && <Badge className="w-fit">정산 완료</Badge>}
                </section>
                <ul className="divide-y" aria-label="정산 항목">
                    {items.map((item) => {
                        const state = paymentState(item);
                        const isOwn = item.user_id === viewerId;
                        return (
                            <li
                                key={item.id}
                                className="flex items-center justify-between gap-2 py-3"
                            >
                                <div className="flex flex-col">
                                    <span className="break-all">
                                        {item.display_name}
                                        {isOwn && " (주최자)"}
                                    </span>
                                    <span className="text-sm text-muted-foreground">
                                        {won(item.amount)} · {PAYMENT_LABELS[state]}
                                    </span>
                                </div>
                                {!isOwn &&
                                    (state === "confirmed" ? (
                                        <PaymentButton
                                            label="확인 해제"
                                            variant="ghost"
                                            action={confirmPayment.bind(null, item.id, false)}
                                        />
                                    ) : (
                                        <PaymentButton
                                            label="입금 확인"
                                            action={confirmPayment.bind(null, item.id, true)}
                                        />
                                    ))}
                            </li>
                        );
                    })}
                </ul>
                {summary.confirmed === 0 ? (
                    <ConfirmButton
                        label="정산 삭제"
                        question={
                            reportedCount > 0
                                ? `입금 신고가 ${reportedCount}건 있습니다. 그래도 삭제할까요?`
                                : "정산을 삭제할까요? 삭제 후 다시 만들 수 있습니다."
                        }
                        confirmLabel="삭제하기"
                        action={deleteSettlement.bind(null, id, settlement.id)}
                    />
                ) : (
                    <p className="text-right text-sm text-muted-foreground">
                        입금이 확인된 항목이 있어 정산을 삭제할 수 없습니다.
                    </p>
                )}
            </>
        );
    }

    const mine = items.find((item) => item.user_id === viewerId);
    if (!mine) return <p role="alert">정산 대상자가 아닙니다.</p>;
    const state = paymentState(mine);

    return (
        <>
            <section aria-label="내 정산" className="flex flex-col gap-2 rounded-md border p-4">
                <p className="text-sm text-muted-foreground">내가 보낼 금액</p>
                <p className="text-2xl font-bold">{won(mine.amount)}</p>
                <p role="status">상태: {PAYMENT_LABELS[state]}</p>
            </section>
            <section aria-label="입금 계좌" className="flex flex-col gap-2">
                <p>
                    {settlement.bank_name}{" "}
                    <span className="break-all">{settlement.account_number}</span>
                </p>
                <p className="text-sm text-muted-foreground">예금주 {settlement.account_holder}</p>
                <CopyTextButton text={settlement.account_number} label="계좌 복사" />
            </section>
            {state === "unpaid" && (
                <PaymentButton
                    label="입금했어요"
                    variant="default"
                    action={reportPayment.bind(null, settlement.id, true)}
                />
            )}
            {state === "reported" && (
                <PaymentButton
                    label="신고 취소"
                    action={reportPayment.bind(null, settlement.id, false)}
                />
            )}
        </>
    );
}

export default function Page({ params }: Props) {
    return (
        <main className="mx-auto flex w-full max-w-md flex-col gap-6 p-4">
            <h1 className="text-xl font-semibold">정산 현황</h1>
            <Suspense fallback={<p className="text-muted-foreground">불러오는 중...</p>}>
                <SettlementView params={params} />
            </Suspense>
            <Suspense>
                <BackLink params={params} />
            </Suspense>
        </main>
    );
}

async function BackLink({ params }: Props) {
    const { id } = await params;
    return (
        <Link href={`/events/${id}`} className="text-center text-sm underline underline-offset-4">
            모임으로 돌아가기
        </Link>
    );
}
