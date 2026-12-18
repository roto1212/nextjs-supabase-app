-- 구간 C(정산) 마이그레이션 (2026-12-18 원격 DB에 적용). `phase-1.sql` 다음에 순서대로 실행한다.

-- 1. create_settlements (Task 017): 테이블, 인덱스, RLS 활성화, 권한 회수
create table public.settlements (
    id             uuid primary key default gen_random_uuid(),
    event_id       uuid not null unique references public.events (id),
    total_amount   int not null check (total_amount between 1 and 10000000),
    bank_name      text not null check (char_length(btrim(bank_name)) between 1 and 30),
    account_number text not null check (char_length(btrim(account_number)) between 1 and 50),
    account_holder text not null check (char_length(btrim(account_holder)) between 1 and 30),
    created_at     timestamptz not null default now()
);

create table public.settlement_items (
    id                uuid primary key default gen_random_uuid(),
    settlement_id     uuid not null references public.settlements (id) on delete cascade,
    user_id           uuid not null references public.profiles (id),
    display_name      text not null check (char_length(display_name) between 1 and 20),
    amount            int not null check (amount >= 0),
    paid_reported_at  timestamptz,
    paid_confirmed_at timestamptz,
    unique (settlement_id, user_id)
);

create index settlement_items_user_idx on public.settlement_items (user_id);

alter table public.settlements enable row level security;
alter table public.settlement_items enable row level security;
revoke all on table public.settlements, public.settlement_items from anon, authenticated;

-- 2. add_settlement_rls (Task 017): 조회만 직접 허용한다. 쓰기는 모두 아래 함수로만 한다.
create function private.is_settlement_host(p_settlement_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
    select exists (select 1 from public.settlements s join public.events e on e.id = s.event_id
                   where s.id = p_settlement_id and e.host_id = (select auth.uid()));
$$;

create function private.is_settlement_target(p_settlement_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
    select exists (select 1 from public.settlement_items
                   where settlement_id = p_settlement_id and user_id = (select auth.uid()));
$$;

revoke execute on function private.is_settlement_host(uuid), private.is_settlement_target(uuid)
    from public, anon;
grant execute on function private.is_settlement_host(uuid), private.is_settlement_target(uuid)
    to authenticated;

grant select on public.settlements, public.settlement_items to authenticated;

-- 주최자와 정산 대상자만 정산(계좌 포함)을 읽는다. 대상이 아닌 멤버와 anon은 거부된다.
create policy settlements_select on public.settlements for select to authenticated
    using (private.is_event_host(event_id) or private.is_settlement_target(id));

-- 참여자는 자기 행만, 주최자는 전체를 읽는다.
create policy settlement_items_select on public.settlement_items for select to authenticated
    using (user_id = (select auth.uid()) or private.is_settlement_host(settlement_id));

-- 3. add_create_settlement (Task 018): 서버가 금액을 계산해 스냅샷으로 저장한다.
create function public.create_settlement(
    p_event_id       uuid,
    p_total_amount   int,
    p_bank_name      text,
    p_account_number text,
    p_account_holder text,
    p_user_ids       uuid[]
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
    v_user       uuid := (select auth.uid());
    v_event      public.events%rowtype;
    v_count      int;
    v_unit       int;
    v_per_person int;
    v_settlement uuid;
begin
    if v_user is null then raise exception 'not_authenticated'; end if;

    select * into v_event from public.events e where e.id = p_event_id for update;
    if not found or v_event.host_id <> v_user then raise exception 'forbidden'; end if;
    if v_event.cancelled_at is not null then raise exception 'event_cancelled'; end if;
    if v_event.starts_at > clock_timestamp() then raise exception 'event_not_ended'; end if;
    if exists (select 1 from public.settlements where event_id = p_event_id) then
        raise exception 'settlement_exists';
    end if;

    if p_total_amount is null or p_total_amount < 1 or p_total_amount > 10000000 then
        raise exception 'invalid_amount';
    end if;
    if char_length(btrim(coalesce(p_bank_name, ''))) not between 1 and 30
       or char_length(btrim(coalesce(p_account_number, ''))) not between 1 and 50
       or char_length(btrim(coalesce(p_account_holder, ''))) not between 1 and 30 then
        raise exception 'invalid_account';
    end if;

    -- 대상은 이 이벤트에 응답한 사람(응답 행 보유자)으로 한정한다. 중복·무응답자가 있으면 거부한다.
    select count(distinct u) into v_count from unnest(p_user_ids) as u;
    if v_count = 0 or v_count <> coalesce(array_length(p_user_ids, 1), 0)
       or v_count <> (select count(*) from public.event_participants p
                      where p.event_id = p_event_id and p.user_id = any (p_user_ids)) then
        raise exception 'invalid_targets';
    end if;

    -- 올림 단위와 1인당 금액: ceil(총액 / 인원 / 단위) * 단위 (정수 연산, lib/settlement/calc.ts와 같은 식)
    v_unit := case when p_total_amount < 10000 then 10 else 100 end;
    v_per_person := ((p_total_amount + v_count * v_unit - 1) / (v_count * v_unit)) * v_unit;

    insert into public.settlements (event_id, total_amount, bank_name, account_number, account_holder)
    values (p_event_id, p_total_amount, btrim(p_bank_name), btrim(p_account_number),
            btrim(p_account_holder))
    returning id into v_settlement;

    -- 주최자 몫은 확정 시점에 입금 확인 처리한다.
    insert into public.settlement_items (settlement_id, user_id, display_name, amount, paid_confirmed_at)
    select v_settlement, p.user_id, p.display_name, v_per_person,
           case when p.user_id = v_event.host_id then now() end
    from public.event_participants p
    where p.event_id = p_event_id and p.user_id = any (p_user_ids);

    return v_settlement;
end;
$$;

-- 4. add_payment_functions (Task 019, 020): 입금 신고·확인·정산 삭제
-- 참여자는 본인 항목의 paid_reported_at만 바꾼다. 금액과 확인 컬럼은 바꿀 수 없다.
create function public.report_payment(p_settlement_id uuid, p_report boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
    v_user uuid := (select auth.uid());
    v_item public.settlement_items%rowtype;
begin
    if v_user is null then raise exception 'not_authenticated'; end if;

    select * into v_item from public.settlement_items
    where settlement_id = p_settlement_id and user_id = v_user for update;
    if not found then raise exception 'item_not_found'; end if;
    if v_item.paid_confirmed_at is not null then raise exception 'already_confirmed'; end if;

    update public.settlement_items
    set paid_reported_at = case when p_report then coalesce(paid_reported_at, now()) end
    where id = v_item.id;
end;
$$;

-- 주최자만 입금 확인·해제를 한다. 신고가 없어도 확인할 수 있고, 주최자 본인 몫은 바꿀 수 없다.
create function public.confirm_payment(p_item_id uuid, p_confirmed boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
    v_user uuid := (select auth.uid());
    v_item public.settlement_items%rowtype;
begin
    if v_user is null then raise exception 'not_authenticated'; end if;

    select * into v_item from public.settlement_items where id = p_item_id for update;
    if not found or not private.is_settlement_host(v_item.settlement_id) then
        raise exception 'forbidden';
    end if;
    if v_item.user_id = v_user then raise exception 'host_item_locked'; end if;

    update public.settlement_items
    set paid_confirmed_at = case when p_confirmed then coalesce(paid_confirmed_at, now()) end
    where id = v_item.id;
end;
$$;

-- 주최자 본인 몫을 뺀 입금 확인이 0건일 때만 삭제한다. 신고만 있는 경우는 화면이 확인을 받는다.
create function public.delete_settlement(p_settlement_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
    v_user uuid := (select auth.uid());
begin
    if v_user is null then raise exception 'not_authenticated'; end if;
    if not private.is_settlement_host(p_settlement_id) then raise exception 'forbidden'; end if;

    perform 1 from public.settlements where id = p_settlement_id for update;
    if exists (select 1 from public.settlement_items
               where settlement_id = p_settlement_id and user_id <> v_user
                 and paid_confirmed_at is not null) then
        raise exception 'has_confirmed';
    end if;

    delete from public.settlements where id = p_settlement_id;
end;
$$;

revoke execute on function
    public.create_settlement(uuid, int, text, text, text, uuid[]),
    public.report_payment(uuid, boolean),
    public.confirm_payment(uuid, boolean),
    public.delete_settlement(uuid)
    from public, anon;
grant execute on function
    public.create_settlement(uuid, int, text, text, text, uuid[]),
    public.report_payment(uuid, boolean),
    public.confirm_payment(uuid, boolean),
    public.delete_settlement(uuid)
    to authenticated;

-- 5. lock_event_start_with_settlement (Task 021): 정산이 있으면 일시를 바꿀 수 없다.
create function private.guard_event_start_with_settlement() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
    if new.starts_at is distinct from old.starts_at
       and exists (select 1 from public.settlements where event_id = old.id) then
        raise exception 'settlement_exists';
    end if;
    return new;
end;
$$;

revoke execute on function private.guard_event_start_with_settlement()
    from public, anon, authenticated;

create trigger events_guard_start_with_settlement before update on public.events
    for each row execute function private.guard_event_start_with_settlement();
