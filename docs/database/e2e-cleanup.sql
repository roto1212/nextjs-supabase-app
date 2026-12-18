-- E2E가 만든 테스트 데이터 정리 (제목이 "[E2E]"로 시작하는 모임). 앱에는 모임 삭제 기능이 없어 직접 지운다.
-- 정산이 이벤트를 참조하므로 정산(과 항목)을 먼저 지운다. 응답 행은 이벤트 삭제 시 함께 지워진다.
delete from public.settlements
where event_id in (select id from public.events where title like '[E2E]%');
delete from public.events where title like '[E2E]%';
