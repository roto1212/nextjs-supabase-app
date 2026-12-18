// E2E 공용 도구. 실행 방법은 docs/e2e.md를 본다.
import { createClient } from "@supabase/supabase-js";
import { chromium } from "playwright";
import { existsSync, readFileSync } from "node:fs";

export const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const accountsPath = new URL("./test-accounts.local.json", import.meta.url);
if (!existsSync(accountsPath))
    throw new Error("e2e/test-accounts.local.json이 필요합니다 (docs/e2e.md)");
if (!SUPABASE_URL || !SUPABASE_KEY)
    throw new Error("NEXT_PUBLIC_SUPABASE_* 환경 변수가 필요합니다");
export const ACCOUNTS = JSON.parse(readFileSync(accountsPath, "utf8"));

// 출력에 계정 정보가 섞이지 않게 가린다.
const secrets = Object.values(ACCOUNTS).flatMap((account) => Object.values(account));
const redact = (value) =>
    secrets.reduce((text, secret) => text.split(secret).join("***"), String(value));
export const log = (...parts) => process.stdout.write(`${redact(parts.join(" "))}\n`);

let failures = 0;
export const check = (name, ok, detail = "") => {
    if (!ok) failures++;
    log(ok ? "PASS" : "FAIL", name, ok ? "" : detail);
};
export const failureCount = () => failures;

const tomorrow = () => new Date(Date.now() + 33 * 3600e3).toISOString().slice(0, 16);

export async function launch() {
    return chromium.launch({ executablePath: process.env.E2E_CHROMIUM_PATH });
}

const sessions = new Map();
export const pageErrors = [];

/** 역할별로 로그인한 페이지를 돌려준다 (한 번만 로그인). */
export async function as(browser, role, { width = 1024, height = 800 } = {}) {
    const key = `${role}:${width}`;
    if (sessions.has(key)) return sessions.get(key);
    const context = await browser.newContext({
        permissions: ["clipboard-read", "clipboard-write"],
        viewport: { width, height },
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await page.goto(`${BASE}/auth/login`);
    await login(page, role);
    sessions.set(key, page);
    return page;
}

export async function anonymous(browser) {
    const context = await browser.newContext({
        permissions: ["clipboard-read", "clipboard-write"],
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on("pageerror", (error) => pageErrors.push(error.message));
    return page;
}

export async function login(page, role, next) {
    if (next !== undefined) await page.goto(`${BASE}/auth/login?next=${encodeURIComponent(next)}`);
    await page.locator("#email:visible").fill(ACCOUNTS[role].email);
    await page.locator("#password:visible").fill(ACCOUNTS[role].password);
    await page.locator("#password:visible").press("Enter");
    await page.waitForURL((url) => !url.pathname.startsWith("/auth"));
}

const main = (page) => page.locator("main:visible").first();
export const text = (page) => main(page).innerText();
export const see = (page, value) =>
    main(page)
        .getByText(value)
        .first()
        .waitFor()
        .then(
            () => true,
            () => false,
        );
export const none = async (page, role, name) =>
    (await page.getByRole(role, { name }).count()) === 0;

export async function respond(page, nickname, button) {
    await page.locator("#nickname:visible").fill(nickname);
    await page.getByRole("button", { name: button, exact: true }).click();
}

export async function createEvent(page, options = {}) {
    const {
        title = "[E2E] 모임",
        capacity = "",
        location = "테스트 수영장",
        description = "",
        nickname = "주최E2E",
    } = options;
    await page.goto(`${BASE}/events/new`);
    await page.locator("#title:visible").fill(title);
    await page.locator("#startsAt:visible").fill(tomorrow());
    await page.locator("#location:visible").fill(location);
    await page.locator("#capacity:visible").fill(capacity);
    await page.locator("#description:visible").fill(description);
    await page.locator("#nickname:visible").fill(nickname);
    await page.getByRole("button", { name: "만들기" }).click();
    await page.waitForURL(/\/events\/[0-9a-f-]{36}$/);
    return page.url().split("/").pop();
}

/** 테스트용으로 모임을 종료 상태로 만든다. 주최자 본인 권한(RLS)으로 일시를 바꾼다. */
export async function makePast(eventId) {
    const client = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
    const { error } = await client.auth.signInWithPassword(ACCOUNTS.host);
    if (error) throw new Error("테스트 계정 로그인에 실패했습니다");
    const { data, error: updateError } = await client
        .from("events")
        .update({ starts_at: new Date(Date.now() - 3600e3).toISOString() })
        .eq("id", eventId)
        .select("id");
    if (updateError || data.length !== 1) throw new Error("일시를 과거로 바꾸지 못했습니다");
}

/** 지정한 역할로 로그인한 Supabase 클라이언트 (RLS 확인용). 역할이 없으면 비로그인이다. */
export async function apiClient(role) {
    const client = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
    if (role) {
        const { error } = await client.auth.signInWithPassword(ACCOUNTS[role]);
        if (error) throw new Error("테스트 계정 로그인에 실패했습니다");
    }
    return client;
}
