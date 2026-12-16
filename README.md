<a href="https://demo-nextjs-with-supabase.vercel.app/">
  <img alt="Next.js and Supabase Starter Kit - the fastest way to build apps with Next.js and Supabase" src="https://demo-nextjs-with-supabase.vercel.app/opengraph-image.png">
  <h1 align="center">Next.js and Supabase Starter Kit</h1>
</a>

<p align="center">
 The fastest way to build apps with Next.js and Supabase
</p>

<p align="center">
  <a href="#features"><strong>Features</strong></a> ·
  <a href="#demo"><strong>Demo</strong></a> ·
  <a href="#deploy-to-vercel"><strong>Deploy to Vercel</strong></a> ·
  <a href="#clone-and-run-locally"><strong>Clone and run locally</strong></a> ·
  <a href="#feedback-and-issues"><strong>Feedback and issues</strong></a>
  <a href="#more-supabase-examples"><strong>More Examples</strong></a>
</p>
<br/>

## Features

- Works across the entire [Next.js](https://nextjs.org) stack
    - App Router
    - Pages Router
    - Proxy
    - Client
    - Server
    - It just works!
- supabase-ssr. A package to configure Supabase Auth to use cookies
- Password-based authentication block installed via the [Supabase UI Library](https://supabase.com/ui/docs/nextjs/password-based-auth)
- Styling with [Tailwind CSS](https://tailwindcss.com)
- Components with [shadcn/ui](https://ui.shadcn.com/)
- Optional deployment with [Supabase Vercel Integration and Vercel deploy](#deploy-your-own)
    - Environment variables automatically assigned to Vercel project

## Demo

You can view a fully working demo at [demo-nextjs-with-supabase.vercel.app](https://demo-nextjs-with-supabase.vercel.app/).

## Deploy to Vercel

Vercel deployment will guide you through creating a Supabase account and project.

After installation of the Supabase integration, all relevant environment variables will be assigned to the project so the deployment is fully functioning.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fvercel%2Fnext.js%2Ftree%2Fcanary%2Fexamples%2Fwith-supabase&project-name=nextjs-with-supabase&repository-name=nextjs-with-supabase&demo-title=nextjs-with-supabase&demo-description=This+starter+configures+Supabase+Auth+to+use+cookies%2C+making+the+user%27s+session+available+throughout+the+entire+Next.js+app+-+Client+Components%2C+Server+Components%2C+Route+Handlers%2C+Server+Actions+and+Middleware.&demo-url=https%3A%2F%2Fdemo-nextjs-with-supabase.vercel.app%2F&external-id=https%3A%2F%2Fgithub.com%2Fvercel%2Fnext.js%2Ftree%2Fcanary%2Fexamples%2Fwith-supabase&demo-image=https%3A%2F%2Fdemo-nextjs-with-supabase.vercel.app%2Fopengraph-image.png)

The above will also clone the Starter kit to your GitHub, you can clone that locally and develop locally.

If you wish to just develop locally and not deploy to Vercel, [follow the steps below](#clone-and-run-locally).

## Clone and run locally

1. You'll first need a Supabase project which can be made [via the Supabase dashboard](https://database.new)

2. Create a Next.js app using the Supabase Starter template npx command

    ```bash
    npx create-next-app --example with-supabase with-supabase-app
    ```

    ```bash
    yarn create next-app --example with-supabase with-supabase-app
    ```

    ```bash
    pnpm create next-app --example with-supabase with-supabase-app
    ```

3. Use `cd` to change into the app's directory

    ```bash
    cd with-supabase-app
    ```

4. Rename `.env.example` to `.env.local` and update the following:

```env
NEXT_PUBLIC_SUPABASE_URL=[INSERT SUPABASE PROJECT URL]
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=[INSERT SUPABASE PROJECT API PUBLISHABLE OR ANON KEY]
```

> [!NOTE]
> This example uses `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, which refers to Supabase's new **publishable** key format.
> Both legacy **anon** keys and new **publishable** keys can be used with this variable name during the transition period. Supabase's dashboard may show `NEXT_PUBLIC_SUPABASE_ANON_KEY`; its value can be used in this example.
> See the [full announcement](https://github.com/orgs/supabase/discussions/29260) for more information.

Both `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` can be found in [your Supabase project's API settings](https://supabase.com/dashboard/project/_?showConnect=true)

5. You can now run the Next.js local development server:

    ```bash
    npm run dev
    ```

    The starter kit should now be running on [localhost:3000](http://localhost:3000/).

6. This template comes with the default shadcn/ui style initialized. If you instead want other ui.shadcn styles, delete `components.json` and [re-install shadcn/ui](https://ui.shadcn.com/docs/installation/next)

> Check out [the docs for Local Development](https://supabase.com/docs/guides/getting-started/local-development) to also run Supabase locally.

## Feedback and issues

Please file feedback and issues over on the [Supabase GitHub org](https://github.com/supabase/supabase/issues/new/choose).

## More Supabase examples

- [Next.js Subscription Payments Starter](https://github.com/vercel/nextjs-subscription-payments)
- [Cookie-based Auth and the Next.js 13 App Router (free course)](https://youtube.com/playlist?list=PL5S4mPUpp4OtMhpnp93EFSo42iQ40XjbF)
- [Supabase Auth and the Next.js App Router](https://github.com/supabase/supabase/tree/master/examples/auth/nextjs)

---

## 강의 정보

이 프로젝트는 인프런 강의 **클로드 코드 완벽 마스터: AI 개발 워크플로우 기초부터 실전까지** 수강 중 만든 Supabase 실습이다.

- 강의 URL: https://www.inflearn.com/course/%ED%81%B4%EB%A1%9C%EB%93%9C-%EC%BD%94%EB%93%9C-%EC%99%84%EB%B2%BD-%EB%A7%88%EC%8A%A4%ED%84%B0-ai-%EA%B0%9C%EB%B0%9C?cid=339317
- 조사일: 2026-12-16 (강의 페이지 기준, 이후 바뀔 수 있음)

### 기본 정보

| 항목                   | 내용                                                          |
| ---------------------- | ------------------------------------------------------------- |
| 강사                   | 짐코딩                                                        |
| 난이도                 | 입문                                                          |
| 분량                   | 30개 섹션, 191개 강의, 총 20시간 54분                         |
| 평점                   | 4.9점 (수강평 1,897개)                                        |
| 수강생                 | 11,885명                                                      |
| 게시일 / 최종 업데이트 | 2025-11-19 / 2026-08-18                                       |
| 수강기한               | 무제한                                                        |
| 선수 지식              | 필요 없음 (Claude Pro 이상 구독 필요, 넉넉한 학습엔 Max 추천) |

### 강의 소개

- "탐색 → 계획 → 구현 → 커밋" 워크플로우를 Claude Code로 익힌다.
- MCP, 서브에이전트, 프롬프트 엔지니어링을 23개 미션과 3개 실전 프로젝트로 배운다.
- 최신 기능(v2.0, Agent Teams 등)을 반영했다고 한다.

### 사용 기술 스택

- AI 도구: Claude Code (슬래시 명령어, CLAUDE.md, 권한 모드, 커스텀 커맨드, 서브에이전트, 훅, 플랜 모드, 스킬/플러그인)
- MCP 서버: Sequential Thinking, Context7, Playwright, ShadcnUI, Supabase
- 작업 관리: Shrimp Task Manager, TaskMaster
- 웹: Next.js, ShadcnUI, Supabase
- 외부 연동: Notion API, GitHub, GitHub Pages

### 커리큘럼 (섹션 목록)

1. 시작하기 전에
2. 터미널 익숙해지기
3. 개발환경 및 클로드 코드 설치
4. 클로드 코드 맛보기 및 초기화
5. IDE 통합
6. 클로드 코드 권한
7. 슬래시 명령어와 단축키
8. Git과 Github
9. 설정 파일과 메모리 관리
10. MCP 활용
11. 모던 기술스택과 개발 워크플로우
12. [프로젝트1] Starter Kit 만들기 - AI 활용
13. [프로젝트1] Starter Kit 만들기 - 공식문서
14. [프로젝트1] 클로드 코드 고급 - 커스텀 커맨드
15. [프로젝트1] 클로드 코드 고급 - 서브에이전트
16. [프로젝트1] 클로드 코드 고급 - 훅(hooks)
17. [프로젝트1] MCP Server 설치
18. [프로젝트2] Notion 기반 온라인 견적서 - 시작하기
19. 작업 관리 도구
20. [프로젝트2] 로드맵(ROADMAP.md) 만들기
21. [프로젝트2] Shrimp Task Manager 도입
22. [프로젝트2] MVP 개발 및 배포
23. [프로젝트2] 관리자 기능 확장
24. **Supabase 애플리케이션 시작하기** (9강, 1시간 7분) ← 이 실습과 관련
25. [프로젝트] 이벤트 관리 앱 - 시작하기 (Next.js + Supabase)
26. [프로젝트] 이벤트 관리 앱 - 구현하기 (Next.js + Supabase)
27. 클로드 스킬 & 플러그인
28. 주제별 심화
29. Agent Teams
30. 클로드 코드 실전 활용: 심화

Supabase는 섹션 24~26(약 4시간 40분)에서 다룬다.

### 확인하지 못한 것

- 섹션 4~30의 세부 강의 제목 (페이지에 펼쳐져 있지 않음)
- 가격, 교안/소스코드의 구체적 내용
- 페이지 문구는 "130개+ 강의, 24개 미션"이라 하지만 커리큘럼 표시는 191개 강의, 23개 미션으로 숫자가 서로 다르다.
