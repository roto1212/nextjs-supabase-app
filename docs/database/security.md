# Supabase 보안 점검 및 DB 변경 기록

이 프로젝트는 로컬 Supabase CLI를 쓰지 않아 `supabase/migrations/`가 없다. 원격 DB에 직접 적용한 변경은 이 문서에 기록한다.

## 점검 기록 (2026-12-16)

Supabase MCP의 `get_advisors(type: "security")`로 점검했다.

### 테이블 RLS 현황

| 테이블               | RLS  | 정책                                             | 비고                             |
| -------------------- | ---- | ------------------------------------------------ | -------------------------------- |
| `public.instruments` | 켜짐 | `anon`, `authenticated`가 SELECT 전체 허용       | 공개 예제 데이터. 쓰기 정책 없음 |
| `public.profiles`    | 켜짐 | 본인 행만 조회·수정 (`(select auth.uid()) = id`) | INSERT/DELETE 정책 없음          |

`profiles`는 `auth.users`와 1:1이다. 클라이언트에서 직접 INSERT/DELETE가 필요해지면 정책을 추가해야 한다.

### 어드바이저 경고

| 경고                                                                     | 상태                     | 조치                                                                                   |
| ------------------------------------------------------------------------ | ------------------------ | -------------------------------------------------------------------------------------- |
| `anon_security_definer_function_executable` (`rls_auto_enable`)          | 해소                     | 아래 마이그레이션 적용                                                                 |
| `authenticated_security_definer_function_executable` (`rls_auto_enable`) | 해소                     | 아래 마이그레이션 적용                                                                 |
| `auth_leaked_password_protection`                                        | 미조치 (학습용이라 유지) | 대시보드 Authentication > Providers > Email에서 활성화. Pro 플랜 이상이 필요할 수 있음 |

## 적용한 마이그레이션

### `revoke_rls_auto_enable_execute`

`public.rls_auto_enable()`은 새 테이블 생성 시 RLS를 자동으로 켜 주는 이벤트 트리거 함수(`ensure_rls`)다. `SECURITY DEFINER`이고 `/rest/v1/rpc/`로 노출돼 있었다. 이벤트 트리거 함수라 RPC로 직접 실행되지는 않지만, 불필요한 노출이므로 EXECUTE 권한을 회수했다.

```sql
revoke execute on function public.rls_auto_enable() from anon, authenticated, public;
```

권한을 회수해도 이벤트 트리거는 그대로 동작한다. 적용 후 `ensure_rls`가 활성(`evtenabled = 'O'`) 상태임을 확인했다.

## profiles 점검 (2026-12-17, ROADMAP Task 001)

Supabase MCP `execute_sql`(조회만)와 `get_advisors(type: "security")`로 확인했다. DB는 변경하지 않았다.
다른 사용자 계정으로 직접 조회해 본 것은 아니며, 정책·권한·함수 정의를 읽어 판단했다.

### 실제 상태

| 항목                   | 상태                                                                                           |
| ---------------------- | ---------------------------------------------------------------------------------------------- |
| RLS                    | 켜짐 (강제 적용 `forced`는 꺼짐)                                                               |
| 정책                   | `본인 프로필 조회`(SELECT), `본인 프로필 수정`(UPDATE). 둘 다 `authenticated`의 본인 행만      |
| INSERT/DELETE 정책     | 없음 (RLS가 차단)                                                                              |
| 테이블 권한            | `anon`, `authenticated`에 SELECT·INSERT·UPDATE·DELETE·TRUNCATE·REFERENCES·TRIGGER 전부 부여    |
| `public` 스키마의 뷰   | 없음                                                                                           |
| `public` 스키마의 함수 | `set_updated_at`, `handle_new_user`, `rls_auto_enable`. `profiles`를 읽어 반환하는 함수는 없음 |

위 2026-12-16 기록("본인 행만 조회·수정")과 실제 정책이 일치한다. 다른 사용자에게 이메일이 노출되는 경로는 `public` 스키마에서 찾지 못했다.

### 발견 사항 (모두 미조치)

| #   | 내용                                                                                                                                         | 조치 계획                                                                                                                    |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| 1   | 수정 정책이 행만 제한해, 본인이 `email` 등 모든 컬럼을 고칠 수 있다                                                                          | 프로필 수정 기능이 없으므로 `authenticated`의 UPDATE 권한을 회수한다 (Task 001)                                              |
| 2   | `full_name`에 길이 제약이 없다                                                                                                               | 조치하지 않는다. 별명 기본값으로만 쓰고 화면에서 20자로 자른다. 저장하는 별명은 `display_name` 제약(1~20자)을 적용한다       |
| 3   | `anon`, `authenticated`에 불필요한 테이블 권한이 있다. `TRUNCATE`에는 RLS가 적용되지 않는다 (일반 API로는 실행할 수 없어 당장의 위험은 낮다) | 필요 없는 권한을 회수한다 (Task 001, 신규 테이블은 Task 002·017)                                                             |
| 4   | Email provider를 통한 가입·로그인                                                                                                            | 조치하지 않는다. 구글과 이메일 로그인을 모두 유지하기로 결정했다 (PRD v1.2). `auth_leaked_password_protection` 경고는 남는다 |

어드바이저 경고는 `auth_leaked_password_protection` 1건이다.

### 이름 표시 결정

- 명단과 정산은 모임별 별명(`event_participants.display_name`)을 쓴다 (PRD v1.3). 다른 사람의 `profiles`를 읽는 RPC·뷰는 만들지 않고, 정책도 넓히지 않는다.

## Phase 0 적용과 검증 (2026-12-17)

적용한 SQL은 [`phase-0.sql`](./phase-0.sql)에 있다. 위 점검의 발견 사항 1·3번은 `tighten_profiles_privileges`로 조치했다.

검증은 트랜잭션 안에서 역할과 JWT `sub`를 바꿔 가며 실행하고 예외로 모두 되돌렸다. 공개 키를 이용한 HTTP 호출은 하지 않았다.

| 역할   | events 조회 | 명단 조회 | events 수정           | 생성·삭제 | 응답 직접 수정 | 주최자의 응답자 삭제 |
| ------ | ----------- | --------- | --------------------- | --------- | -------------- | -------------------- |
| anon   | 거부        | 거부      | 거부                  | 거부      | 거부           | 거부                 |
| 주최자 | 가능        | 가능      | 가능 (`host_id` 제외) | 거부      | 거부           | 본인 행 제외 가능    |
| 멤버   | 가능        | 가능      | 0행                   | 거부      | 거부           | 0행                  |
| 비멤버 | 0행         | 0행       | 0행                   | 거부      | 거부           | -                    |

- 로그인 사용자는 `profiles`에서 본인 1행만 읽고 수정은 거부된다. anon 조회는 거부된다.
- 중복 응답·중복 별명·21자 별명·정원 501은 제약 위반으로 거부된다.
- anon의 `get_public_event`는 지정한 1건을 반환하고, 없는 ID는 0행이다.
- 어드바이저의 `security_definer_function_executable` 2건(`get_public_event`)은 방문자 상세를 위해 의도한 것이다.

## 구간 B 적용과 검증 (2026-12-18)

적용한 SQL은 [`phase-1.sql`](./phase-1.sql)에 있다. 응답 쓰기와 이벤트 생성은 테이블 권한을 열지 않고 `security definer` 함수로만 허용한다. 함수는 사용자를 인자가 아닌 `auth.uid()`로만 정하고, `anon`의 실행 권한은 회수했다.

트랜잭션 안에서 역할을 바꿔 검증하고 예외로 모두 되돌렸다.

| 항목                                               | 결과                              |
| -------------------------------------------------- | --------------------------------- |
| 과거 일시 생성, 생성 도중 실패                     | 거부, 남는 행 없음                |
| 중복·공백 별명, 허용하지 않은 응답 값, 없는 이벤트 | 거부                              |
| 정원 2에 4명 응답, 불참 후 승급, 복귀, 정원 확대   | 순번 일치, 별명 변경 시 순번 유지 |
| 종료·취소된 모임 응답                              | 거부                              |
| 취소 되돌리기, 클라이언트가 지정한 취소 시각       | 거부, 서버 시각으로 대체          |
| `anon`의 `create_event`·`respond_to_event` 호출    | 거부                              |

- 링크를 아는 로그인 사용자는 누구나 응답할 수 있다 (PRD의 링크 공유 방식).
- 로그인 복귀 후 자동 응답은 같은 탭에서 버튼을 누른 기록이 있을 때만 실행한다. 남이 보낸 `?respond=` 링크로는 응답되지 않는다.
- 어드바이저의 `security_definer_function_executable` 경고(`create_event`, `respond_to_event`, `get_public_event`)는 의도한 것이다.

## 구간 C 적용과 검증 (2026-12-18)

적용한 SQL은 [`phase-2.sql`](./phase-2.sql), 검증 스크립트는 [`phase-2-verify.sql`](./phase-2-verify.sql)에 있다. 정산 테이블은 조회만 직접 허용하고, 생성·입금 신고·입금 확인·삭제는 모두 `security definer` 함수로만 한다. 삭제 조건("주최자 본인 몫을 뺀 확인 0건")과 대상자 검증을 우회할 수 없게 하려는 것이다.

| 항목                                                       | 결과                                                              |
| ---------------------------------------------------------- | ----------------------------------------------------------------- |
| 비주최자·모집 중·취소된 모임·중복 생성                     | 거부                                                              |
| 무응답자·중복·빈 대상자, 총액 0원·1,000만 원 초과, 빈 은행 | 거부, 남는 행 없음                                                |
| 금액                                                       | 서버 계산 (100,000원 / 3명 → 33,400원). 클라이언트 값은 받지 않음 |
| 주최자                                                     | 정산 전체 조회, 본인 몫은 자동 확인, 본인 몫 확인 해제 거부       |
| 정산 대상자                                                | 정산(계좌 포함)과 자기 항목만 조회                                |
| 대상 아닌 멤버, 비멤버, anon                               | 정산·항목 0행                                                     |
| 참여자의 직접 UPDATE·DELETE                                | 거부                                                              |
| 타인 항목 신고, 대상자의 입금 확인                         | 거부                                                              |
| 확인 후 신고 취소                                          | 거부                                                              |
| 확인된 입금이 있을 때 정산 삭제, 비주최자 삭제             | 거부                                                              |
| 정산이 있을 때 일시 변경                                   | 거부 (트리거)                                                     |
| 취소된 모임의 신고·확인                                    | 허용 (돈이 오간 기록 보존)                                        |

- 알려진 한계: 정산 대상이 아닌 멤버는 정산 존재를 알 수 없고, 대상자가 아닌 참여자는 전체 입금 현황을 모르므로 "정산 완료" 상태는 주최자 화면에서만 계산된다. 필요하면 요약 함수를 추가한다.
- 어드바이저의 `security_definer_function_executable` 경고(`create_settlement`, `report_payment`, `confirm_payment`, `delete_settlement` 포함)는 의도한 것이다.

## 출시 전 어드바이저 점검 (Task 026)

- security: WARN 9건, 모두 의도한 것이다. 새 항목이 생기면 이 표와 비교한다.
    - `anon_security_definer_function_executable` 1건: `get_public_event`. 비로그인 방문자가 공유 링크로 공개 정보(제목·일시·장소·공지·참석 수)만 보도록 설계한 유일한 anon 진입점이다. 이메일·명단은 반환하지 않는다.
    - `authenticated_security_definer_function_executable` 7건: `create_event`, `respond_to_event`, `create_settlement`, `report_payment`, `confirm_payment`, `delete_settlement`, `get_public_event`. 쓰기는 모두 이 RPC로만 하며 함수 안에서 `auth.uid()`와 주최자·대상자 여부를 검사한다. 테이블 직접 쓰기 권한은 없다.
    - `auth_leaked_password_protection` 1건: Supabase 대시보드 설정이며 Pro 플랜 기능이라 무료 플랜에서는 켤 수 없다. 이메일 가입 비밀번호는 최소 길이 검증만 한다.
- performance: INFO 1건. `settlement_items_user_idx` 미사용. 데이터가 적어 아직 쓰이지 않은 것이며, "내 정산 항목" 조회와 RLS 검사에 쓰이므로 유지한다.
- E2E 보안 회귀(`e2e/security.mjs`)가 공개 키 직접 조회 거부, 다른 사용자 이메일 비노출, 외부 `next` 무시, 비주최자 접근 거부를 매번 검증한다.

## 새 환경에 재현할 때

1. 위 SQL과 `phase-0.sql`, `phase-1.sql`, `phase-2.sql`을 SQL Editor 또는 Supabase MCP의 `apply_migration`으로 실행한다.
2. 테이블을 새로 만들면 RLS가 켜지고 정책이 있는지 `get_advisors`로 다시 확인한다.

## 구글 로그인 (Google OAuth)

- 흐름: 버튼(Server Action `signInWithGoogle`) → 구글 → Supabase → `/auth/callback`(`exchangeCodeForSession`) → `/protected`
- DB 변경 없음. 기존 `handle_new_user` 트리거가 구글 메타데이터의 `full_name`, `avatar_url`을 `profiles`에 넣는다.
- 같은 이메일(검증됨)로 이미 가입한 계정은 Supabase 기본 정책으로 자동 연결된다.
- 외부 설정(코드 밖):
    - Google Cloud Console: OAuth 클라이언트(웹 애플리케이션)의 승인된 리디렉션 URI에 `https://<project-ref>.supabase.co/auth/v1/callback`
    - Supabase 대시보드: Authentication > Providers > Google에 Client ID/Secret 입력 (코드나 `.env`에 넣지 않는다)
    - Supabase 대시보드: Authentication > URL Configuration > Redirect URLs에 `<사이트>/auth/callback` 등록 (허용 목록에 없으면 Site URL로 폴백됨)

### 오픈 리다이렉트 수정

`app/auth/confirm/route.ts`가 `next` 파라미터를 검증 없이 `redirect()`에 넘기던 문제를 고쳤다. `lib/auth/safe-next.ts`의 `safeNext()`가 같은 사이트의 상대 경로만 허용한다(`//evil.com`, `/\evil.com`, 절대 URL, 제어문자 차단). 에러 메시지도 URL에 그대로 싣지 않고 서버 로그로만 남긴다.
