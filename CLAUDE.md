# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 명령어

- `npm run dev` — 개발 서버 (`next dev`)
- `npm run build` / `npm run start` — 프로덕션 빌드 / 실행
- `npm run lint` / `lint:fix` — ESLint (flat config, `eslint-config-next` core-web-vitals + typescript + prettier)
- `npm run format` / `format:check` — Prettier (4칸, 100열, Tailwind 클래스 정렬)
- `npm run typecheck` — `tsc --noEmit`
- `npm test` — Vitest 1회 실행 (`test:watch`, `test:coverage`). 단일 파일은 `npx vitest run __tests__/utils.test.ts`, 이름 필터는 `-t "<이름>"`. async Server Component는 Vitest로 테스트할 수 없으니 E2E로 다룬다.
- `npm run check` — typecheck + lint + format:check + test (커밋 전 전체 검증)
- `npm run knip` — 미사용 파일/의존성 탐지
- 커밋 훅 (husky): pre-commit은 lint-staged(변경 파일에 eslint --fix, prettier), typecheck, test를 실행한다. commit-msg는 commitlint(Conventional Commits)다. `--no-verify`로 우회하지 말 것.
- Claude가 파일을 수정하면 `.claude/hooks/format-hook.sh`(PostToolUse)가 Prettier를 자동 적용한다.
- 패키지 매니저: 전역 지침은 pnpm이 기본이지만, 이 저장소는 `package-lock.json`을 커밋하고 있어 현재 npm 기준이다. 바꾸려면 먼저 사용자에게 확인할 것.

## 반드시 알아둘 점: Next.js 버전

설치된 Next.js는 **16.5.x**이고 `package.json`은 `"next": "latest"`다. 학습 데이터의 Next.js와 API·파일 규칙이 다르다. 코드를 쓰기 전에 `node_modules/next/dist/docs/` (`app/`, `architecture/` 등)의 해당 문서를 읽을 것 (`AGENTS.md`의 지침).

- 미들웨어 파일명이 **`proxy.ts`** (루트)이고, export 함수명도 `proxy`다. `middleware.ts`를 만들지 말 것.
- `next.config.ts`에 `cacheComponents: true`가 켜져 있다. 요청 시점 데이터(`cookies()`, Supabase 쿼리 등)는 `<Suspense>` 경계 안에서 읽어야 한다. `app/instruments/page.tsx`가 참고 패턴이다. 데이터를 읽는 async 컴포넌트를 분리하고 페이지 본체는 동기로 둔 채 Suspense로 감싼다.
- `eslint-config-next`는 15.3.1로 Next 본체와 버전이 다르다.

## 아키텍처

Supabase 쿠키 기반 인증을 쓰는 Next.js App Router 스타터(with-supabase 템플릿)다. 인증 흐름은 여러 파일에 걸쳐 있다.

- **세션 갱신 / 라우트 보호**: `proxy.ts`가 거의 모든 요청에서 `lib/supabase/proxy.ts`의 `updateSession()`을 호출한다. 여기서 `supabase.auth.getClaims()`로 세션을 갱신하고, 로그인하지 않은 사용자를 `/auth/login`으로 리다이렉트한다. 예외 경로는 `/`, `/login*`, `/auth*`다. 새 공개 라우트를 만들면 이 예외 목록을 직접 수정해야 한다. `createServerClient`와 `getClaims()` 사이에 다른 코드를 넣지 말고, 반환하는 `supabaseResponse` 객체를 그대로 유지할 것 (쿠키 동기화가 깨져 세션이 끊긴다).
- **Supabase 클라이언트 3종** (`lib/supabase/`):
    - `server.ts` — Server Component / Route Handler / Server Action용 `createClient()`. **요청마다 새로 생성**하고 전역 변수에 캐시하지 않는다.
    - `client.ts` — 브라우저(Client Component)용.
    - `proxy.ts` — `proxy.ts`(루트)에서만 쓰는 세션 갱신 로직.
    - `database.types.ts` — 생성된 DB 타입 (Supabase MCP의 `generate_typescript_types`로 갱신 가능).
- **환경 변수**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (anon key가 아니라 publishable key). `.env.local`에 있다. 읽거나 수정하지 말 것. `lib/utils.ts`의 `hasEnvVars`로 미설정 상태를 감지하고, 미설정이면 proxy가 인증 검사를 건너뛴다. 튜토리얼용 코드라 제거해도 된다.
- **인증 페이지**: `app/auth/*` (login, sign-up, forgot-password, update-password, error, sign-up-success). 이메일 링크 확인은 Route Handler `app/auth/confirm/route.ts`가 처리한다. 폼은 `components/*-form.tsx`다.
- **로그인 필요 영역**: `app/protected/` (자체 레이아웃 포함). `app/instruments/`는 Supabase `instruments` 테이블을 읽는 데이터 조회 예제 페이지다.
- **UI**: Tailwind CSS 3 + shadcn/ui (`components.json`, `components/ui/`) + `next-themes`. `@/*` 경로 별칭을 쓴다. 클래스 병합은 `lib/utils.ts`의 `cn()`.

## 문서 주의

`docs/guides/*.md`(project-structure, component-patterns 등)는 `invoice-web`이라는 다른 프로젝트 기준으로 쓰인 것으로 보인다. 예를 들어 `src/` 디렉터리 구조, `scripts/`, `tasks/`를 전제한다. 이 저장소는 `src/` 없이 `app/`, `components/`, `lib/`가 루트에 있다. 가이드를 따르기 전에 실제 구조와 맞는지 확인할 것.

## 코딩 스타일 (프로젝트 내 혼재)

전역 지침은 4칸 들여쓰기·TypeScript·Tailwind다. 스타터 원본 파일은 2칸이고 `lib/supabase/server.ts`, `app/instruments/`는 4칸으로 바뀌어 있다. 기존 파일을 수정할 때는 그 파일의 들여쓰기를 따르고, 새 파일은 4칸을 쓴다.

## 도구

`.mcp.json`에 supabase(특정 프로젝트 고정), playwright(headless), context7, sequential-thinking, shadcn MCP 서버가 설정되어 있다. DB 스키마를 바꾸면 `database.types.ts`를 다시 생성할 것. shadcn 컴포넌트는 shadcn MCP/CLI로 추가한다.
