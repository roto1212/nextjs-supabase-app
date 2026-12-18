// 보안 회귀: 공개 키로 직접 조회 거부, 이메일 비노출, 외부 next 무시, 접근 거부.
import {
    ACCOUNTS,
    BASE,
    anonymous,
    apiClient,
    as,
    check,
    createEvent,
    log,
    login,
    respond,
    see,
    text,
} from "./lib.mjs";

export async function security(browser, ctx) {
    log("== 보안 회귀");
    const anon = await apiClient();
    for (const table of [
        "events",
        "event_participants",
        "settlements",
        "settlement_items",
        "profiles",
    ]) {
        const { data, error } = await anon.from(table).select("*").limit(1);
        check(
            `anon 직접 조회 거부: ${table}`,
            Boolean(error) || data.length === 0,
            JSON.stringify(data),
        );
    }
    const rpc = await anon.rpc("create_event", {
        p_title: "x",
        p_starts_at: new Date(Date.now() + 86400e3).toISOString(),
        p_location: "x",
        p_capacity: null,
        p_description: null,
        p_display_name: "x",
    });
    check("anon create_event 거부", Boolean(rpc.error));
    const publicEvent = await anon.rpc("get_public_event", {
        p_event_id: "00000000-0000-0000-0000-000000000000",
    });
    check(
        "anon get_public_event: 없는 ID는 0행",
        !publicEvent.error && publicEvent.data.length === 0,
    );

    // 다른 사용자의 이메일을 읽을 수 없다.
    const guestApi = await apiClient("guest");
    const profiles = await guestApi.from("profiles").select("email");
    const others = (profiles.data ?? []).filter(
        (row) => row.email && row.email !== ACCOUNTS.guest.email,
    );
    check(
        "로그인 사용자는 다른 사용자의 profiles를 읽지 못함",
        others.length === 0,
        `${others.length}행`,
    );

    // 화면 HTML에 어떤 테스트 계정의 이메일도 없다.
    const host = await as(browser, "host");
    const guest = await as(browser, "guest");
    const id = await createEvent(host, { title: "[E2E] 보안 회귀" });
    ctx.securityEvent = id;
    await guest.goto(`${BASE}/events/${id}`);
    await respond(guest, "게스트E2E", "참석");
    await see(guest, "내 상태: 참석 확정");
    const emails = Object.values(ACCOUNTS).map((account) => account.email);
    for (const [name, page] of [
        ["주최자", host],
        ["참여자", guest],
    ]) {
        await page.goto(`${BASE}/events/${id}`);
        await see(page, "[E2E] 보안 회귀");
        const html = await page.content();
        check(`상세 화면에 이메일 없음 (${name})`, !emails.some((email) => html.includes(email)));
    }
    const visitor = await anonymous(browser);
    await visitor.goto(`${BASE}/events/${id}`);
    await see(visitor, "[E2E] 보안 회귀");
    const visitorHtml = await visitor.content();
    check("방문자 화면에 이메일 없음", !emails.some((email) => visitorHtml.includes(email)));

    // 외부 next는 무시하고 /events로 간다.
    const external = await anonymous(browser);
    await external.goto(`${BASE}/auth/login?next=${encodeURIComponent("https://evil.example/")}`);
    await login(external, "outsider");
    check("외부 next 무시", external.url() === `${BASE}/events`, external.url());
    const slashes = await anonymous(browser);
    await slashes.goto(`${BASE}/auth/login?next=${encodeURIComponent("//evil.example/")}`);
    await login(slashes, "outsider");
    check("// 로 시작하는 next 무시", slashes.url() === `${BASE}/events`, slashes.url());

    // 보호 경로는 비로그인이면 로그인으로 이동한다.
    for (const path of [
        "/events",
        "/events/new",
        `/events/${id}/edit`,
        `/events/${id}/settlement`,
        `/events/${id}/settlement/new`,
    ]) {
        const page = await anonymous(browser);
        await page.goto(`${BASE}${path}`);
        check(
            `비로그인 보호: ${path.replace(id, "<id>")}`,
            page.url().includes("/auth/login"),
            page.url(),
        );
    }

    // 비주최자의 수정·정산 URL
    await guest.goto(`${BASE}/events/${id}/edit`);
    check("비주최자 수정 URL 거부", await see(guest, "권한이 없습니다"));
    await guest.goto(`${BASE}/events/${id}/settlement/new`);
    check("비주최자 정산 만들기 URL 거부", await see(guest, "권한이 없습니다"));
    await guest.goto(`${BASE}/events/${id}/settlement`);
    check("정산 없는 모임의 정산 현황은 열람 거부", await see(guest, "정산을 볼 수 없습니다"));
    check(
        "Server Action 응답에 내부 정보 없음",
        !(await text(guest)).match(/SELECT|stack|supabase\.co/i),
    );
}
