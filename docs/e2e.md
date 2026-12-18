# E2E 회귀 테스트

Playwright로 실제 Supabase(원격)와 앱을 함께 검증한다. 흐름 A~D와 보안 회귀, 360px 레이아웃, 네트워크 오류를 한 번에 실행한다 (122개 항목).

## 준비

1. `e2e/test-accounts.local.json` (gitignore 대상)에 이메일·비밀번호 계정 3개를 둔다. 구글 로그인 계정은 쓸 수 없다.

    ```json
    {
        "host": { "email": "", "password": "" },
        "guest": { "email": "", "password": "" },
        "outsider": { "email": "", "password": "" }
    }
    ```

    가입 확인 메일은 시간당 2통 제한이 있으므로 Supabase 대시보드에서 Auto Confirm으로 만든다.

2. 브라우저: `npx playwright install chromium`. 이미 설치된 실행 파일을 쓰려면 `E2E_CHROMIUM_PATH`로 지정한다.
3. 앱을 프로덕션 모드로 띄운다: `npm run build && npx next start -p 3917`.

## 실행

```bash
E2E_BASE_URL=http://localhost:3917 npm run e2e          # 전체
E2E_BASE_URL=http://localhost:3917 npm run e2e -- layout # 일부: security | flows | settlement | layout | resilience
```

`npm run e2e`는 `.env.local`을 `--env-file`로 읽어 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`를 사용한다. 출력에서 계정 정보는 `***`로 가려진다.

## 정리

테스트가 `[E2E]` 접두사 제목의 모임을 만든다. 끝난 뒤 `docs/database/e2e-cleanup.sql`을 SQL Editor로 실행해 지운다. `layout` 시나리오는 제목이 `[E2E]`로 시작하므로 같은 SQL로 지워진다.

## 시나리오

| 파일             | 내용                                                                                                                 |
| ---------------- | -------------------------------------------------------------------------------------------------------------------- |
| `security.mjs`   | 공개 키 직접 조회 거부, 비로그인 RPC 거부, 이메일 비노출, 외부 `next` 무시, 보호 경로 리다이렉트, 비주최자 접근 거부 |
| `flows.mjs`      | 흐름 A(생성·검증·수정·취소), B(비로그인 열람 → 로그인 → 자동 응답), C(대기·승급·제외·동시 응답), 404                 |
| `settlement.mjs` | 흐름 D(정산 만들기·미리보기·입금 신고/확인·완료·삭제·재생성), 날짜 잠금, 취소 모임, 비대상 멤버 차단                 |
| `layout.mjs`     | 360px에서 12개 화면과 확인 창이 가로로 넘치지 않음, 버튼 터치 영역 44px 이상                                         |
| `resilience.mjs` | 느린 응답 중 버튼 비활성, 네트워크 차단 시 안내 문구와 입력값 유지, 복구 후 재시도                                   |

종료 상태가 필요한 시나리오는 주최자 계정으로 `starts_at`을 과거로 바꿔 만든다(RLS 허용 범위).
