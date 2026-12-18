// 360px 레이아웃: 긴 제목·장소·공지·이름·계좌에서도 가로 스크롤이 생기지 않는다.
import { BASE, anonymous, as, check, createEvent, log, makePast, respond } from "./lib.mjs";

const long = (char, length) => char.repeat(length);

export async function layout(browser, ctx) {
    log("== 360px 레이아웃");
    const size = { width: 360, height: 740 };
    const host = await as(browser, "host", size);
    const guest = await as(browser, "guest", size);
    const id = await createEvent(host, {
        title: `[E2E] ${long("가", 44)}`, // 제목 최대 50자
        location: long("B", 100),
        description: `${long("C", 400)}\n${long("긴공지 ", 300)}`.slice(0, 2000),
        nickname: long("N", 20),
    });
    ctx.layoutEvent = id;
    await guest.goto(`${BASE}/events/${id}`);
    await respond(guest, long("G", 20), "참석");
    await guest
        .locator("main:visible")
        .getByText(/^내 상태:/)
        .waitFor();
    await makePast(id);

    const fillLongSettlement = async () => {
        await host.goto(`${BASE}/events/${id}/settlement/new`);
        await host.locator("#total").fill("1234567");
        await host.locator("#bank").fill(long("은", 30));
        await host.locator("#number").fill(long("1", 50));
        await host.locator("#holder").fill(long("예", 30));
        await host.getByRole("button", { name: "정산 확정" }).click();
        await host.waitForURL(`${BASE}/events/${id}/settlement`);
    };

    const overflow = (page) =>
        page.evaluate(() => ({
            scroll: document.documentElement.scrollWidth,
            view: document.documentElement.clientWidth,
        }));
    const visit = async (name, page, path) => {
        await page.goto(`${BASE}${path}`);
        await page.locator("main:visible, form:visible").first().waitFor();
        const { scroll, view } = await overflow(page);
        check(`360px 가로 스크롤 없음: ${name}`, scroll <= view, `${scroll} > ${view}`);
    };

    const visitor = await anonymous(browser);
    await visitor.setViewportSize(size);
    await visit("랜딩", visitor, "/");
    await visit("로그인", visitor, "/auth/login");
    await visit("가입", visitor, "/auth/sign-up");
    await visit("방문자 상세", visitor, `/events/${id}`);
    await visit("내 이벤트", host, "/events");
    await visit("이벤트 만들기", host, "/events/new");
    await visit("주최자 상세", host, `/events/${id}`);
    await visit("이벤트 수정", host, `/events/${id}/edit`);
    await visit("정산 만들기", host, `/events/${id}/settlement/new`);
    await fillLongSettlement();
    await visit("주최자 정산 현황", host, `/events/${id}/settlement`);
    await visit("참여자 상세", guest, `/events/${id}`);
    await visit("참여자 정산 현황", guest, `/events/${id}/settlement`);

    // 확인 창이 열린 상태에서도 넘치지 않는다.
    await host.goto(`${BASE}/events/${id}`);
    await host.getByRole("button", { name: "모임 취소" }).click();
    const { scroll, view } = await overflow(host);
    check("360px 가로 스크롤 없음: 취소 확인 창", scroll <= view, `${scroll} > ${view}`);

    // 터치 영역: 주요 버튼의 높이가 44px 이상이다.
    await guest.goto(`${BASE}/events/${id}/settlement`);
    await guest.locator("main button").first().waitFor(); // 렌더링 후 측정
    const heights = await guest
        .locator("main button")
        .evaluateAll((buttons) =>
            buttons.map((button) => Math.round(button.getBoundingClientRect().height)),
        );
    check(
        "버튼 터치 영역 44px 이상",
        heights.length > 0 && heights.every((h) => h >= 44),
        heights.join(),
    );
}
