// 흐름 D: 정산 만들기 → 입금 신고 → 확인 → 정산 완료, 그리고 엣지 케이스.
import {
    BASE,
    anonymous,
    as,
    check,
    createEvent,
    log,
    makePast,
    none,
    respond,
    see,
    text,
} from "./lib.mjs";

const row = (page, name) =>
    page.locator('ul[aria-label="정산 항목"] li:visible', { hasText: name });
const box = (page, name) =>
    page.locator("label:visible", { hasText: name }).locator("input[type=checkbox]");
const preview = (page) => page.locator('section[aria-label="계산 미리보기"]').innerText();

async function fillSettlement(host, id, targets, total) {
    await host.goto(`${BASE}/events/${id}/settlement/new`);
    await host.locator("#total").waitFor();
    for (const name of ["주최E2E", "게스트E2E", "셋째E2E"]) {
        const want = targets.includes(name);
        if ((await box(host, name).isChecked()) !== want) await box(host, name).setChecked(want);
    }
    await host.locator("#total").fill(total);
    await host.locator("#bank").fill("테스트은행");
    await host.locator("#number").fill("110-123-456789");
    await host.locator("#holder").fill("주최자");
}

async function endedEvent(browser, title) {
    const host = await as(browser, "host");
    const id = await createEvent(host, { title });
    for (const [role, name, button] of [
        ["guest", "게스트E2E", "참석"],
        ["outsider", "셋째E2E", "미정"],
    ]) {
        const page = await as(browser, role);
        await page.goto(`${BASE}/events/${id}`);
        await respond(page, name, button);
        await page
            .locator("main:visible")
            .getByText(/^내 상태:/)
            .waitFor();
    }
    await makePast(id);
    return id;
}

export async function settlement(browser, ctx) {
    log("== 흐름 D: 정산");
    const host = await as(browser, "host");
    const guest = await as(browser, "guest");
    const outsider = await as(browser, "outsider");
    const A = await endedEvent(browser, "[E2E] 정산 흐름");
    const B = await endedEvent(browser, "[E2E] 정산 비대상");
    ctx.settlementEvents = [A, B];

    await host.goto(`${BASE}/events/${A}`);
    check("종료 모임: 주최자에게 정산 만들기", await see(host, "정산 만들기"));
    await guest.goto(`${BASE}/events/${A}`);
    await see(guest, "종료");
    check("참여자에게 정산 만들기 없음", await none(guest, "link", "정산 만들기"));

    await fillSettlement(host, A, ["주최E2E", "게스트E2E"], "100000");
    check("기본 후보 라벨(미정) 표시", await see(host, "미정"));
    let p = await preview(host);
    check(
        "2명: 50,000원/100,000원/0원",
        p.includes("50,000원") && p.includes("100,000원") && p.includes("0원"),
        p,
    );
    await box(host, "셋째E2E").check();
    p = await preview(host);
    check(
        "체크 시 재계산: 33,400원/100,200원/200원",
        p.includes("33,400원") && p.includes("100,200원") && p.includes("200원"),
        p,
    );
    await host.locator("#bank").fill("");
    await host.getByRole("button", { name: "정산 확정" }).click();
    check("은행 없으면 확정 안 됨", await see(host, "은행은 1~30자"));
    await host.locator("#bank").fill("테스트은행");
    await host.locator("#total").fill("10000001");
    await host.getByRole("button", { name: "정산 확정" }).click();
    check("총액 범위 오류", await see(host, "총액은 1원~10,000,000원"));
    await host.locator("#total").fill("100000");
    await host.getByRole("button", { name: "정산 확정" }).click();
    await host.waitForURL(`${BASE}/events/${A}/settlement`);

    check("현황: 총액", await see(host, "총액 100,000원"));
    check("주최자 몫 자동 확인", (await row(host, "주최E2E").innerText()).includes("확인됨"));
    check("항목 금액 33,400원", (await row(host, "게스트E2E").innerText()).includes("33,400원"));
    check("현황 분모는 주최자 제외", await see(host, "0 / 2명 확인"));
    await host.goto(`${BASE}/events/${A}/settlement/new`);
    await host.waitForURL(`${BASE}/events/${A}/settlement`);
    check("두 번째 생성은 현황으로 이동", true);
    await host.goto(`${BASE}/events/${A}`);
    check(
        "정산 후: 정산 현황 버튼, 정산 만들기 없음",
        (await see(host, "정산 현황")) && (await none(host, "link", "정산 만들기")),
    );

    await guest.goto(`${BASE}/events/${A}`);
    check("참여자 상세의 내 정산 카드", await see(guest, "33,400원 · 미입금"));
    await guest.goto(`${BASE}/events/${A}/settlement`);
    check(
        "참여자: 금액과 계좌",
        (await see(guest, "33,400원")) && (await see(guest, "110-123-456789")),
    );
    check("다른 사람 금액 없음", !(await text(guest)).includes("셋째E2E"));
    await guest.getByRole("button", { name: "계좌 복사" }).click();
    check("계좌 복사됨", await see(guest, "복사됨"));
    await guest.getByRole("button", { name: "입금했어요" }).click();
    check("신고됨", await see(guest, "상태: 신고됨"));
    await guest.getByRole("button", { name: "신고 취소" }).click();
    check("신고 취소 → 미입금", await see(guest, "상태: 미입금"));
    await guest.getByRole("button", { name: "입금했어요" }).click();
    await see(guest, "상태: 신고됨");

    await host.goto(`${BASE}/events/${A}/settlement`);
    check("주최자 화면에 신고됨", (await row(host, "게스트E2E").innerText()).includes("신고됨"));
    await host.getByRole("button", { name: "정산 삭제" }).click();
    check("신고만 있으면 N건 확인 창", await see(host, "입금 신고가 1건 있습니다"));
    await host.getByRole("button", { name: "닫기" }).click();
    await row(host, "게스트E2E").getByRole("button", { name: "입금 확인" }).click();
    check("입금 확인", await see(host, "1 / 2명 확인"));
    check(
        "확인 있으면 삭제 불가",
        (await none(host, "button", "정산 삭제")) && (await see(host, "삭제할 수 없습니다")),
    );
    await guest.reload();
    check(
        "확인 후 신고 취소 없음",
        (await none(guest, "button", "신고 취소")) && (await see(guest, "상태: 확인됨")),
    );
    await row(host, "셋째E2E").getByRole("button", { name: "입금 확인" }).click();
    check("전원 확인: 정산 완료", await see(host, /입금 현황 2 \/ 2명 확인 · 정산 완료/));
    await host.goto(`${BASE}/events/${A}`);
    check("상세 배지 정산 완료", await see(host, "정산 완료"));

    await host
        .locator("li:visible", { hasText: "셋째E2E" })
        .getByRole("button", { name: "제외" })
        .click();
    await host.getByRole("button", { name: "제외하기" }).click();
    await host.locator("li:visible", { hasText: "셋째E2E" }).waitFor({ state: "detached" });
    await host.goto(`${BASE}/events/${A}/settlement`);
    await row(host, "주최E2E").waitFor(); // 목록이 그려진 뒤에 센다
    check("응답자 제외 후에도 항목 유지", (await row(host, "셋째E2E").count()) === 1);
    await host.goto(`${BASE}/events/${A}/edit`);
    check(
        "정산 있으면 일시 잠금",
        (await host.locator("#startsAt:visible").getAttribute("readonly")) !== null,
    );
    await host.goto(`${BASE}/events/${A}`);
    await host.getByRole("button", { name: "모임 취소" }).click();
    await host.getByRole("button", { name: "취소하기" }).click();
    check("취소 배너", await see(host, "취소된 모임입니다"));
    check(
        "취소 후 정산 현황 진입, 정산 만들기 없음",
        (await see(host, "정산 현황")) && (await none(host, "link", "정산 만들기")),
    );
    await host.goto(`${BASE}/events/${A}/settlement`);
    await row(host, "게스트E2E").getByRole("button", { name: "확인 해제" }).click();
    check("취소 모임에서 확인 해제", await see(host, "1 / 2명 확인"));
    await guest.goto(`${BASE}/events/${A}/settlement`);
    await guest.getByRole("button", { name: "신고 취소" }).click();
    check("취소 모임에서 신고 취소", await see(guest, "상태: 미입금"));
    await guest.getByRole("button", { name: "입금했어요" }).click();
    check("취소 모임에서 입금 신고", await see(guest, "상태: 신고됨"));

    await fillSettlement(host, B, ["주최E2E", "게스트E2E"], "9999");
    p = await preview(host);
    check("1만 원 미만은 10원 단위: 5,000원", p.includes("5,000원") && p.includes("10원 단위"), p);
    await host.getByRole("button", { name: "정산 확정" }).click();
    await host.waitForURL(`${BASE}/events/${B}/settlement`);
    await outsider.goto(`${BASE}/events/${B}/settlement`);
    check("비대상 멤버: 정산 열람 거부", await see(outsider, "정산을 볼 수 없습니다"));
    check("비대상 멤버: 계좌 노출 없음", !(await outsider.content()).includes("110-123-456789"));
    await outsider.goto(`${BASE}/events/${B}`);
    await see(outsider, "[E2E] 정산 비대상");
    check("비대상 멤버: 내 정산 카드 없음", (await outsider.getByText("내 정산").count()) === 0);
    await guest.goto(`${BASE}/events?tab=joined`);
    check("목록에 입금 필요 배지", await see(guest, "입금 필요"));
    await guest.goto(`${BASE}/events/${B}/settlement`);
    await guest.getByRole("button", { name: "입금했어요" }).click();
    await see(guest, "상태: 신고됨");
    await host.goto(`${BASE}/events/${B}/settlement`);
    await host.getByRole("button", { name: "정산 삭제" }).click();
    await host.getByRole("button", { name: "삭제하기" }).click();
    await host.waitForURL(`${BASE}/events/${B}/settlement/new`);
    await fillSettlement(host, B, ["주최E2E", "게스트E2E", "셋째E2E"], "1000");
    p = await preview(host);
    check(
        "1,000원/3명: 340원/1,020원/20원",
        p.includes("340원") && p.includes("1,020원") && p.includes("20원"),
        p,
    );
    await host.getByRole("button", { name: "정산 확정" }).click();
    await host.waitForURL(`${BASE}/events/${B}/settlement`);
    check("삭제 후 재생성 성공", await see(host, "총액 1,000원"));
    const visitor = await anonymous(browser);
    await visitor.goto(`${BASE}/events/${A}/settlement`);
    check("비로그인은 로그인으로 이동", visitor.url().includes("/auth/login"));
}
