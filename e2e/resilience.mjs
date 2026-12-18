// 오류·지연 상황: 네트워크 차단, 느린 응답에서의 안내와 버튼 비활성.
import { BASE, as, check, createEvent, log, see } from "./lib.mjs";

export async function resilience(browser) {
    log("== 네트워크 오류와 느린 응답");
    const host = await as(browser, "host");
    const guest = await as(browser, "guest");
    const id = await createEvent(host, { title: "[E2E] 오류 상황", capacity: "5" });

    await guest.goto(`${BASE}/events/${id}`);
    await guest.locator("#nickname:visible").fill("게스트E2E");

    // 느린 응답: 요청 중에는 버튼이 비활성이고, 끝나면 다시 활성이다.
    await guest.route("**/*", async (route) => {
        if (route.request().method() === "POST")
            await new Promise((resolve) => setTimeout(resolve, 1500));
        await route.continue();
    });
    const attend = guest.getByRole("button", { name: "참석", exact: true });
    await attend.click();
    check("요청 중 버튼 비활성", await attend.isDisabled());
    check("느린 응답 후 반영", await see(guest, "내 상태: 참석 확정"));
    await guest.unroute("**/*");

    // 네트워크 차단: 안내 문구가 나오고 버튼이 다시 활성이 된다.
    await guest.context().setOffline(true);
    await guest.getByRole("button", { name: "불참", exact: true }).click();
    check("응답 중 네트워크 오류 안내", await see(guest, /처리하지 못했습니다/));
    check(
        "오류 후 버튼 다시 활성",
        await guest.getByRole("button", { name: "불참", exact: true }).isEnabled(),
    );
    await guest.context().setOffline(false);

    // 폼: 네트워크가 끊겨도 입력값이 남고 안내가 나온다.
    await host.goto(`${BASE}/events/new`);
    await host.locator("#title:visible").fill("[E2E] 오프라인 생성");
    await host.locator("#startsAt:visible").fill("2099-01-01T10:00");
    await host.locator("#location:visible").fill("장소");
    await host.locator("#nickname:visible").fill("주최E2E");
    await host.context().setOffline(true);
    await host.getByRole("button", { name: "만들기" }).click();
    check("폼 네트워크 오류 안내", await see(host, /네트워크 연결을 확인/));
    check(
        "폼 입력값 유지",
        (await host.locator("#title:visible").inputValue()) === "[E2E] 오프라인 생성",
    );
    await host.context().setOffline(false);
    await host.getByRole("button", { name: "만들기" }).click();
    await host.waitForURL(/\/events\/[0-9a-f-]{36}$/);
    check("복구 후 다시 만들기 성공", true);
}
