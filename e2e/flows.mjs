// 흐름 A(주최자), B(참여자·비로그인 응답), C(대기·승급).
import {
    BASE,
    as,
    anonymous,
    check,
    createEvent,
    log,
    login,
    none,
    respond,
    see,
    text,
} from "./lib.mjs";

export async function flows(browser, ctx) {
    log("== 흐름 A: 주최자");
    const host = await as(browser, "host");
    const guest = await as(browser, "guest");
    const outsider = await as(browser, "outsider");

    await host.goto(`${BASE}/events/new`);
    await host.locator("#nickname:visible").fill("");
    await host.locator("#capacity:visible").fill("501");
    await host.getByRole("button", { name: "만들기" }).click();
    for (const message of [
        "제목은 1~50자",
        "장소는 1~100자",
        "정원은 1~500명",
        "별명은 1~20자",
        "일시를 입력",
    ]) {
        check(`생성 검증: ${message}`, await see(host, new RegExp(message)));
    }
    check("오류 후 입력값 유지", (await host.locator("#capacity:visible").inputValue()) === "501");

    const id = await createEvent(host, {
        title: "[E2E] 정원 2 모임",
        capacity: "2",
        description: "첫 줄\n둘째 줄",
    });
    ctx.mainEvent = id;
    check("생성 직후 주최자 확정", await see(host, "내 상태: 참석 확정"));
    check("참석 1 / 정원 2", await see(host, /참석 1 \/ 정원 2/));
    await host.getByRole("button", { name: "링크 복사" }).click();
    check("복사됨 표시", await see(host, "복사됨"));
    check(
        "복사한 URL",
        (await host.evaluate(() => navigator.clipboard.readText())) === `${BASE}/events/${id}`,
    );

    log("== 흐름 B: 참여자");
    const visitor = await anonymous(browser);
    await visitor.goto(`${BASE}/events/${id}`);
    await see(visitor, "[E2E] 정원 2 모임");
    check("방문자: 명단 없음", (await visitor.getByRole("region", { name: "명단" }).count()) === 0);
    check("공지 줄바꿈", (await text(visitor)).includes("첫 줄\n둘째 줄"));
    check(
        "OG 제목",
        (await visitor.locator('meta[property="og:title"]').first().getAttribute("content")) ===
            "[E2E] 정원 2 모임",
    );
    check(
        "별명 비면 버튼 비활성",
        await visitor.getByRole("button", { name: "참석", exact: true }).isDisabled(),
    );

    await respond(visitor, "게스트E2E", "참석");
    await visitor.waitForURL(/\/auth\/login/);
    await login(visitor, "guest");
    check(
        "비로그인 응답: 로그인 후 자동 참석",
        await see(visitor, "내 상태: 참석 확정"),
        visitor.url(),
    );
    await visitor.waitForURL(`${BASE}/events/${id}`).catch(() => {});
    check("respond 쿼리 제거", !visitor.url().includes("respond"), visitor.url());
    await visitor.goto(`${BASE}/events/${id}?respond=declined`);
    await visitor.waitForURL(`${BASE}/events/${id}`);
    await visitor.reload();
    check("URL만으로는 응답되지 않음", await see(visitor, "내 상태: 참석 확정"));

    log("== 흐름 C: 대기와 승급");
    await outsider.goto(`${BASE}/events/${id}`);
    await see(outsider, "[E2E] 정원 2 모임");
    check(
        "미응답 로그인 사용자: 명단 없음",
        (await outsider.getByRole("region", { name: "명단" }).count()) === 0,
    );
    await respond(outsider, "게스트E2E", "참석");
    check("별명 중복 안내", await see(outsider, /이미 쓰는 별명/));
    await respond(outsider, "셋째E2E", "참석");
    check("정원 초과는 대기 1번", await see(outsider, "내 상태: 대기 1번"));

    await host.goto(`${BASE}/events/${id}/edit`);
    await host.locator("#description:visible").fill("바뀐 공지");
    await host.getByRole("button", { name: "저장" }).click();
    await host.waitForURL(`${BASE}/events/${id}`);
    check("수정 반영", await see(host, "바뀐 공지"));
    check("수정 후 명단 유지", await see(host, "셋째E2E"));
    await guest.goto(`${BASE}/events/${id}`);
    await see(guest, "바뀐 공지");
    check("비주최자: 제외·취소 버튼 없음", await none(guest, "button", /제외|모임 취소/));

    await host.reload();
    await host
        .locator("li:visible", { hasText: "게스트E2E" })
        .getByRole("button", { name: "제외" })
        .click();
    check(
        "제외 확인 창은 닫기에 포커스",
        await host.evaluate(() => document.activeElement?.textContent === "닫기"),
    );
    await host.getByRole("button", { name: "제외하기" }).click();
    await host.locator("li:visible", { hasText: "게스트E2E" }).waitFor({ state: "detached" });
    await outsider.reload();
    check("제외 후 대기자 승급", await see(outsider, "내 상태: 참석 확정"));
    await guest.reload();
    await see(guest, "바뀐 공지");
    check(
        "제외된 사람은 명단 못 봄",
        (await guest.getByRole("region", { name: "명단" }).count()) === 0,
    );
    await respond(guest, "게스트E2E", "참석");
    check("제외 후 재응답은 대기", await see(guest, "내 상태: 대기 1번"));
    await respond(guest, "게스트E2E", "미정");
    check("미정 전환", await see(guest, "내 상태: 미정"));

    await guest.goto(`${BASE}/events?tab=joined`);
    check("참여 탭 표시", await see(guest, "[E2E] 정원 2 모임"));
    await guest.goto(`${BASE}/events?tab=hosted`);
    check("주최 탭 빈 상태", await see(guest, "아직 만든 모임이 없습니다"));

    for (let round = 1; round <= 3; round++) {
        const rid = await createEvent(host, { title: `[E2E] 동시 응답 ${round}`, capacity: "2" });
        for (const [page, name] of [
            [guest, "동시A"],
            [outsider, "동시B"],
        ]) {
            await page.goto(`${BASE}/events/${rid}`);
            await page.locator("#nickname:visible").fill(name);
        }
        await Promise.all(
            [guest, outsider].map((page) =>
                page.getByRole("button", { name: "참석", exact: true }).click(),
            ),
        );
        const states = [];
        for (const page of [guest, outsider]) {
            const status = page.locator("main:visible").getByText(/^내 상태:/);
            await status.waitFor();
            states.push(await status.innerText());
        }
        check(
            `동시 응답 ${round}: 확정 1 + 대기 1`,
            states.sort().join() === "내 상태: 대기 1번,내 상태: 참석 확정",
            states.join(),
        );
    }

    await host.goto(`${BASE}/events/${id}`);
    await host.getByRole("button", { name: "모임 취소" }).click();
    check("확인 전에는 취소 안 됨", (await host.getByText("취소된 모임입니다").count()) === 0);
    await host.getByRole("button", { name: "취소하기" }).click();
    check("취소 배너", await see(host, "취소된 모임입니다"));
    check("취소 후 응답 버튼 없음", await none(host, "button", "참석"));

    const missing = await anonymous(browser);
    await missing.goto(`${BASE}/events/00000000-0000-0000-0000-000000000000`);
    check("없는 ID 404 화면", await see(missing, "404"));
    await missing.goto(`${BASE}/events/abc`);
    check("형식 틀린 ID 404 화면", await see(missing, "404"));
}
