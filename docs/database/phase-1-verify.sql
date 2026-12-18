-- 구간 B 검증 (Task 007·009·010). 프로필이 4개 이상 필요하다.
-- 마지막에 예외를 던져 모두 되돌린다. 예외 메시지의 RESULT 값을 확인한다.
do $$
declare
    u uuid[]; e uuid; r record; out text := ''; t1 timestamptz; t2 timestamptz;
    future timestamptz := now() + interval '1 day';
begin
    select array_agg(id) into u from (select id from public.profiles order by created_at limit 4) s;
    if coalesce(array_length(u, 1), 0) < 4 then raise exception '프로필이 4개 이상 필요합니다'; end if;
    set local role authenticated;

    perform set_config('request.jwt.claims', json_build_object('sub', u[1], 'role', 'authenticated')::text, true);
    e := public.create_event('t', future, 'l', 2, null, 'host');

    -- 기대값: u2 확정, u3 대기 1, u4 대기 2
    for i in 2..4 loop
        perform set_config('request.jwt.claims', json_build_object('sub', u[i], 'role', 'authenticated')::text, true);
        select * into r from public.respond_to_event(e, 'attending', 'g' || i);
        out := out || format('u%s=%s/%s ', i, r.status, coalesce(r.waiting_no::text, '-'));
    end loop;

    -- 기대값: u2 불참 후 u3 확정(순번 시각 유지), u2 복귀는 대기 2
    perform set_config('request.jwt.claims', json_build_object('sub', u[2], 'role', 'authenticated')::text, true);
    perform public.respond_to_event(e, 'declined', 'g2');
    perform set_config('request.jwt.claims', json_build_object('sub', u[3], 'role', 'authenticated')::text, true);
    select attending_at into t1 from public.event_participants where event_id = e and user_id = u[3];
    select * into r from public.respond_to_event(e, 'attending', 'g3renamed');
    select attending_at into t2 from public.event_participants where event_id = e and user_id = u[3];
    out := out || format('u3=%s u3_kept=%s ', r.status, t1 = t2);
    perform set_config('request.jwt.claims', json_build_object('sub', u[2], 'role', 'authenticated')::text, true);
    select * into r from public.respond_to_event(e, 'attending', 'g2');
    out := out || format('u2_back=%s/%s ', r.status, r.waiting_no);

    -- 기대값: cancel_is_permanent, event_closed
    perform set_config('request.jwt.claims', json_build_object('sub', u[1], 'role', 'authenticated')::text, true);
    update public.events set cancelled_at = now() where id = e;
    begin
        update public.events set cancelled_at = null where id = e;
        out := out || 'revert=ALLOWED ';
    exception when others then out := out || 'revert=' || sqlerrm || ' ';
    end;
    begin
        perform public.respond_to_event(e, 'declined', 'host');
        out := out || 'cancelled=ALLOWED ';
    exception when others then out := out || 'cancelled=' || sqlerrm || ' ';
    end;

    raise exception 'RESULT %', out;
end $$;
