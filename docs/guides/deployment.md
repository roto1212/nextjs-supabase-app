# 배포 가이드

외부망(Vercel 등 Node 런타임 지원 플랫폼)에 배포하는 절차입니다. 예시는 Vercel 기준이며, 다른 플랫폼은 같은 항목을 해당 설정에서 찾으면 됩니다. 이 문서의 메뉴 이름은 플랫폼 화면 변경에 따라 달라질 수 있습니다.

## 1. 배포 전 확인

```bash
pnpm check-all   # 타입·린트·포맷·단위 테스트
pnpm build       # 프로덕션 빌드
```

- 빌드 결과에서 `/`는 정적(○), `/quotes/[token]`은 부분 프리렌더(◐), `/quotes/[token]/pdf`는 동적(ƒ)입니다.
- PDF는 **Node 런타임**이 필요합니다. 라우트에 Edge 런타임을 지정하지 마세요(지정하지 않으면 Node가 기본입니다).
- 한글 폰트(`src/assets/fonts/*.ttf`)는 코드에서 import하지 않고 경로로 읽습니다. `next.config.ts`의 `outputFileTracingIncludes`가 배포 산출물에 포함시킵니다(빌드의 `.nft.json`에 폰트가 들어 있는 것을 확인했습니다). **배포된 환경에서 PDF에 한글이 나오는지는 스모크 테스트로 확인해야 합니다.**
- Node.js 20.9 이상, 패키지 매니저는 `package.json`의 `packageManager`(pnpm 11)를 따릅니다.

## 2. 환경변수

배포 플랫폼의 **시크릿/환경변수 기능**에 등록합니다(Vercel: Project → Settings → Environment Variables). 저장소에는 값을 넣지 않고 `.env.example`(값 비움)만 둡니다. `.env*` 파일은 커밋하지 않습니다.

| 이름                                | 필수 | 설명                                                                                                              |
| ----------------------------------- | ---- | ----------------------------------------------------------------------------------------------------------------- |
| `NOTION_API_KEY`                    | 필수 | Notion Integration(내부 연결) 시크릿. **읽기 전용** 권한만 주고, 견적서·견적항목 DB가 있는 페이지에만 연결합니다. |
| `NOTION_QUOTES_DATA_SOURCE_ID`      | 필수 | 견적서 DB의 data source ID(하이픈 유무 모두 가능)                                                                 |
| `NOTION_QUOTE_ITEMS_DATA_SOURCE_ID` | 필수 | 견적항목 DB의 data source ID                                                                                      |
| `QUOTE_CACHE_REVALIDATE_SECONDS`    | 선택 | 견적서 캐시 재검증 주기(초). 60~3600, 기본 300                                                                    |

### 관리자 환경변수 (Production에만 등록)

| 이름                            | 필수        | 설명                                                          |
| ------------------------------- | ----------- | ------------------------------------------------------------- |
| `ADMIN_PASSWORD_HASH`           | 필수        | 관리자 비밀번호의 해시. 원문을 넣지 않습니다                  |
| `ADMIN_SESSION_SECRET`          | 필수        | 세션 서명 비밀값(32자 이상의 무작위 문자열)                   |
| `ADMIN_SESSION_MAX_AGE_SECONDS` | 선택        | 로그인 유지 시간(초). 10~28800, 기본 28800(8시간)             |
| `QUOTE_LINK_BASE_URL`           | 복사에 필수 | 링크의 기준 주소(`https://<운영 도메인>`). 경로 없이 적습니다 |

- 해시 만들기: `node scripts/hash-admin-password.mjs`를 본인 터미널에서 실행해 비밀번호(16자 이상의 긴 무작위 값)를 입력합니다. 입력은 화면에 보이지 않고 해시만 출력됩니다.
- 값이 없거나 틀리면 로그인만 실패하고 공개 견적서는 영향이 없습니다. 로그에 `admin_login_failed`와 `reason: 'config'`가 남습니다.
- Preview에는 등록하지 않습니다.
- 환경변수를 바꾸면 다시 배포해야 적용됩니다.

- 이름 앞에 `NEXT_PUBLIC_`을 붙이지 마세요. 붙이면 브라우저 번들에 값이 들어갑니다.
- 값이 없거나 형식이 틀리면 조회가 실패해 모든 견적서가 "열람할 수 없음"으로 보입니다. 로그에서 `lookup_failed`를 확인하세요.
- 운영과 미리보기(Preview)가 같은 Notion 데이터를 읽어도 되는지 정하세요. 분리하려면 환경별로 다른 키·DB를 등록합니다.

## 3. 배포 절차(Vercel 예)

1. 저장소를 Vercel 프로젝트로 가져옵니다(Framework: Next.js, 설치·빌드 명령은 기본값 `pnpm install`, `pnpm build`).
2. 위 환경변수를 Production(필요하면 Preview)에 등록합니다.
3. 배포하고 운영 주소를 확인합니다.
4. 함수 지역은 Notion API에 가까운 곳을 고르면 캐시 미스 응답이 빨라집니다(선택).
5. 4장의 요청 제한을 설정합니다.
6. 5장의 스모크 테스트를 실행합니다.

## 4. 남용 방어(요청 제한)

형식(32~128자)만 맞으면 존재하지 않는 토큰도 요청마다 Notion을 조회합니다(실패는 캐시하지 않음). 무작위 토큰을 대량으로 보내면 Notion 요청 제한(평균 초당 3회)이 소진돼 캐시되지 않은 정상 요청이 실패할 수 있습니다(캐시에 있는 견적서는 영향이 없습니다). 이는 코드가 아니라 플랫폼에서 막습니다.

- Vercel 설정 순서: 프로젝트 → **Firewall** → **Configure** → **+ New Rule**.
    1. If: `Request Path` / **Starts with** / `/quotes/` (기본값 `Equals`는 정확히 같은 주소만 걸리므로 바꿉니다. PDF 주소도 포함됩니다)
    2. Then: **Rate Limit**(기본값 `Log`는 기록만 함), 방식 Fixed Window, IP 기준, 60초에 60회 정도로 시작
    3. **Add Rule** → 오른쪽 위 **Review Changes** → **Publish**(Publish해야 운영에 적용됩니다)
- 확인: 형식이 틀린 토큰 경로로 한도보다 많이 요청해 429가 오는지 봅니다. 이 경로는 Notion을 호출하지 않아 안전합니다.

    ```bash
    for i in $(seq 1 90); do curl -s -o /dev/null -w "%{http_code}\n" https://<운영 주소>/quotes/short/pdf; done | sort | uniq -c
    ```

    한도 60이면 404가 60번, 이후 429가 나옵니다. 걸린 IP는 시간 창이 지나면 풀립니다.

- **로그인 시도 제한:** 같은 규칙에 `Request Path` / Starts with / `/admin` 조건을 **OR**로 더합니다(한도를 함께 씁니다). 저장 후 `/admin/login`을 한도보다 많이 요청해 429가 오는지, `/quotes/` 제한이 유지되는지 확인합니다.
- 로그인 요청은 다른 주소로 보내도 실행될 수 있어, `src/proxy.ts`가 `/admin` 밖의 POST를 405로 거부합니다. 이 파일이 있어야 위 경로 제한이 유효합니다.
- Hobby 요금제는 Rate Limit 규칙을 1개까지(커스텀 규칙 총 3개) 만들 수 있습니다.
- 제한이 걸린 클라이언트는 정상 요청도 막히므로, 사내 공용 IP에서 여러 명이 열람하는 경우 한도를 넉넉히 잡으세요.

## 5. 스모크 테스트

`scripts/smoke-test.sh`가 핵심 경로를 curl로 확인합니다(안내 페이지, 정상 견적서 페이지, PDF 다운로드, 잘못된 토큰·비공개 상태의 접근 불가). 테스트용으로 **발송 상태 견적서 1건**과 **작성중 또는 취소 상태 견적서 1건**을 Notion에 두세요.

```bash
BASE_URL=https://<운영 주소> \
SMOKE_VALID_TOKEN=<발송/확정 견적서의 공유토큰> \
SMOKE_PRIVATE_TOKEN=<작성중/취소 견적서의 공유토큰> \
bash scripts/smoke-test.sh
```

- 토큰은 환경변수로만 받고 출력하지 않습니다. 실행 기록(셸 히스토리)에 남기고 싶지 않다면 `read -s`로 변수에 넣은 뒤 실행하세요.
- 로컬 개발 서버(`http://localhost:3000`)에 대해 19개 항목이 모두 통과하는 것을 확인했습니다.
- 스크립트가 보지 못하는 것은 직접 확인하세요.
    - 브라우저에서 PDF 버튼을 눌러 `견적서_{견적번호}.pdf`가 저장되는지, 열어 한글이 깨지지 않았는지
    - 모바일 화면과 인쇄 미리보기(A4)
    - 시크릿 창에서 링크가 열리는지

## 6. 배포 후 점검

- 런타임 로그에 `[quote-access]`, `[notion]`, `[quote-pdf]` 오류가 없는지 봅니다(의도한 비공개 상태는 `not_public`으로 남습니다).
- Notion에서 값을 바꿔 보고 `QUOTE_CACHE_REVALIDATE_SECONDS` 안에 반영되는지 확인합니다.
- 응답 헤더에 `X-Robots-Tag: noindex`와 `Referrer-Policy: no-referrer`가 있는지 확인합니다(스모크 테스트에 포함).

## 7. 알려진 한계

- **서버리스에서 조회 캐시가 유지되지 않습니다.** 견적서 조회는 `'use cache'`(인스턴스별 메모리)를 쓰는데, Vercel 같은 서버리스에서는 요청 사이에 비워질 수 있어 요청마다 Notion을 호출합니다(운영에서 견적서 페이지 완료 1~2초). 그래서 4장의 요청 제한이 더 중요하고, 5장의 "최대 5분" 반영 지연은 상한일 뿐 실제로는 더 빠를 수 있습니다. 영속 캐시가 필요하면 `'use cache: remote'` 전환을 검토합니다.
- CSP(Content-Security-Policy) 헤더는 아직 없습니다.
- 개발 도구(eslint) 경로의 `cross-spawn`·`minimatch` 취약점 3건은 패치 릴리스가 충분히 지난 뒤 올릴 예정입니다(운영 번들과 무관, `pnpm audit --prod`는 0건).
- 회사 정보는 `src/lib/company.ts`의 **가짜 예시 값**입니다. 운영 전에 실제 값으로 바꿔야 합니다.
