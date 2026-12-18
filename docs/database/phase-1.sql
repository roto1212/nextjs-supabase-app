-- 구간 B 마이그레이션 (2026-12-18 원격 DB에 적용). `phase-0.sql` 다음에 순서대로 실행한다.

-- 1. add_create_event (Task 007): 이벤트와 주최자 응답 행을 한 트랜잭션으로 만든다.
create function public.create_event(
    p_title        text,
    p_starts_at    timestamptz,
    p_location     text,
    p_capacity     int,
    p_description  text,
    p_display_name text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
    v_user  uuid := (select auth.uid());
    v_event uuid;
begin
    if v_user is null then
        raise exception 'not_authenticated';
    end if;
    if p_starts_at is null or p_starts_at <= now() then
        raise exception 'starts_at_past';
    end if;

    insert into public.events (host_id, title, starts_at, location, capacity, description)
    values (v_user, btrim(p_title), p_starts_at, btrim(p_location), p_capacity, p_description)
    returning id into v_event;

    insert into public.event_participants (event_id, user_id, response, display_name, attending_at)
    values (v_event, v_user, 'attending', btrim(p_display_name), clock_timestamp());

    return v_event;
end;
$$;

revoke execute on function public.create_event(text, timestamptz, text, int, text, text)
    from public, anon;
grant execute on function public.create_event(text, timestamptz, text, int, text, text)
    to authenticated;

-- 2. add_respond_to_event (Task 010, 011): 응답 저장과 확정/대기 판정.
create function public.respond_to_event(
    p_event_id     uuid,
    p_response     text,
    p_display_name text
) returns table (status text, waiting_no int)
language plpgsql security definer set search_path = '' as $$
declare
    v_user  uuid := (select auth.uid());
    v_event public.events%rowtype;
    v_mine  public.event_participants%rowtype;
    v_rank  int;
begin
    if v_user is null then
        raise exception 'not_authenticated';
    end if;

    -- 이벤트 행을 잠가 같은 이벤트의 응답과 정원 변경을 한 줄로 처리한다.
    select * into v_event from public.events e where e.id = p_event_id for update;
    if not found then
        raise exception 'event_not_found';
    end if;
    if v_event.cancelled_at is not null or v_event.starts_at <= clock_timestamp() then
        raise exception 'event_closed';
    end if;

    -- attending_at은 서버가 정한다. 참석을 유지하면 순번도 유지한다.
    -- now()는 트랜잭션 시작 시각이라, 잠금을 기다린 요청의 순서가 뒤집히지 않게 clock_timestamp()를 쓴다.
    begin
        insert into public.event_participants as p
            (event_id, user_id, response, display_name, attending_at)
        values (p_event_id, v_user, p_response, btrim(p_display_name),
                case when p_response = 'attending' then clock_timestamp() end)
        on conflict (event_id, user_id) do update
            set response     = excluded.response,
                display_name = excluded.display_name,
                attending_at = case
                    when excluded.response <> 'attending' then null
                    when p.response = 'attending' then p.attending_at
                    else excluded.attending_at
                end
        returning * into v_mine;
    exception when unique_violation then
        raise exception 'nickname_taken';
    end;

    if v_mine.response <> 'attending' then
        return query select v_mine.response, null::int;
        return;
    end if;

    select count(*) into v_rank from public.event_participants p
    where p.event_id = p_event_id and p.response = 'attending'
      and (p.attending_at, p.id) <= (v_mine.attending_at, v_mine.id);

    if v_event.capacity is null or v_rank <= v_event.capacity then
        return query select 'confirmed'::text, null::int;
    else
        return query select 'waiting'::text, v_rank - v_event.capacity;
    end if;
end;
$$;

revoke execute on function public.respond_to_event(uuid, text, text) from public, anon;
grant execute on function public.respond_to_event(uuid, text, text) to authenticated;

-- 3. guard_event_cancellation (Task 009): 취소는 되돌릴 수 없고 취소 시각은 서버가 정한다.
create function private.guard_event_cancellation() returns trigger
language plpgsql set search_path = '' as $$
begin
    if old.cancelled_at is not null and new.cancelled_at is distinct from old.cancelled_at then
        raise exception 'cancel_is_permanent';
    end if;
    if old.cancelled_at is null and new.cancelled_at is not null then
        new.cancelled_at := now();
    end if;
    return new;
end;
$$;

revoke execute on function private.guard_event_cancellation() from public, anon, authenticated;

create trigger events_guard_cancellation before update on public.events
    for each row execute function private.guard_event_cancellation();
