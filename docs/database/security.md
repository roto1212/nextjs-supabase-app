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

## 새 환경에 재현할 때

1. 위 SQL을 SQL Editor 또는 Supabase MCP의 `apply_migration`으로 실행한다.
2. 테이블을 새로 만들면 RLS가 켜지고 정책이 있는지 `get_advisors`로 다시 확인한다.
