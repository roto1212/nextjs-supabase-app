// 전체 회귀 실행: node --env-file=.env.local e2e/run.mjs  (docs/e2e.md 참고)
import { failureCount, launch, log, pageErrors } from "./lib.mjs";
import { flows } from "./flows.mjs";
import { layout } from "./layout.mjs";
import { resilience } from "./resilience.mjs";
import { security } from "./security.mjs";
import { settlement } from "./settlement.mjs";

const only = process.argv[2];
const steps = { security, flows, settlement, layout, resilience };
const browser = await launch();
const ctx = {};
try {
    for (const [name, step] of Object.entries(steps)) {
        if (!only || only === name) await step(browser, ctx);
    }
} catch (error) {
    log("ERROR", String(error.message).split("\n").slice(0, 3).join(" | "));
    process.exitCode = 1;
}
log("pageErrors:", pageErrors.slice(0, 3).join(" / ") || "없음");
log("실패:", failureCount());
if (failureCount() > 0) process.exitCode = 1;
await browser.close();
