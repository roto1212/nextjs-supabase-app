-- 구간 C 검증 (Task 017~019). 프로필이 5개 이상 필요하다.
-- 마지막에 예외를 던져 모두 되돌린다. 예외 메시지의 RESULT 값을 phase-2.sql의 기대값과 비교한다.
-- 기대값 요약:
--   nonhost=forbidden open=event_not_ended noresp/dup/empty=invalid_targets amt0/amtmax=invalid_amount
--   bank=invalid_account items=3 amount=33400/33400 host_auto_confirmed=1 second=settlement_exists
--   host_items=3 target_items=1 nontarget_*=0 nonmember_settlements=0 direct_update/direct_delete=denied
--   target_confirm=forbidden nontarget_report=item_not_found host_unconfirm=host_item_locked
--   cancel_after_confirm=already_confirmed delete_with_confirmed=has_confirmed date_change=settlement_exists
--   nonhost_delete=forbidden report_on_cancelled=ok confirm_on_cancelled=ok create_on_cancelled=event_cancelled
do $$
declare
    u uuid[]; e uuid; s uuid; r record; out text := ''; n int; iid2 uuid;
    future timestamptz := now() + interval '1 day';
begin
    select array_agg(id) into u from (select id from public.profiles order by created_at limit 5) x;
    if coalesce(array_length(u, 1), 0) < 5 then raise exception '프로필이 5개 이상 필요합니다'; end if;

    set local role authenticated;
    perform set_config('request.jwt.claims', json_build_object('sub', u[1], 'role', 'authenticated')::text, true);
    e := public.create_event('s', future, 'l', null, null, 'h');
    perform set_config('request.jwt.claims', json_build_object('sub', u[2], 'role', 'authenticated')::text, true);
    perform public.respond_to_event(e, 'attending', 'p2');
    perform set_config('request.jwt.claims', json_build_object('sub', u[3], 'role', 'authenticated')::text, true);
    perform public.respond_to_event(e, 'attending', 'p3');
    reset role;
    update public.events set starts_at = now() - interval '1 hour' where id = e;
    set local role authenticated;

    perform set_config('request.jwt.claims', json_build_object('sub', u[1], 'role', 'authenticated')::text, true);
    s := public.create_settlement(e, 100000, '은행', '123-45', '홍길동', array[u[1], u[2], u[3]]);
    select count(*) as c, min(amount) as mn, max(amount) as mx into r
        from public.settlement_items where settlement_id = s;
    out := out || format('items=%s amount=%s/%s ', r.c, r.mn, r.mx);

    -- 정산 대상자는 자기 행만 읽는다 (기대값: 1)
    perform set_config('request.jwt.claims', json_build_object('sub', u[2], 'role', 'authenticated')::text, true);
    select count(*) into n from public.settlement_items;
    out := out || 'target_items=' || n || ' ';

    -- 주최자 확정 후 삭제 조건 (기대값: has_confirmed)
    select id into iid2 from public.settlement_items where user_id = u[2];
    perform set_config('request.jwt.claims', json_build_object('sub', u[1], 'role', 'authenticated')::text, true);
    perform public.confirm_payment(iid2, true);
    begin
        perform public.delete_settlement(s);
        out := out || 'delete_with_confirmed=ALLOWED ';
    exception when others then out := out || 'delete_with_confirmed=' || sqlerrm || ' ';
    end;

    raise exception 'RESULT %', out;
end $$;
