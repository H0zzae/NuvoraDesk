-- seed_sample.sql로 만든 샘플 고객과 그 고객들의 티켓(대화·첨부 포함)을 모두 지운다.
-- 실제 계정(상담원·관리자·일반 고객)과 그 티켓은 건드리지 않는다.
begin;
delete from public.tickets
where customer_id in (select id from auth.users where email like 'sample-%@nuvoradesk.test');
delete from auth.users where email like 'sample-%@nuvoradesk.test'; -- profiles는 cascade로 함께 삭제
commit;
