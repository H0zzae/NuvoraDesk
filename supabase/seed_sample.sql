-- 대시보드용 샘플 데이터
-- - 샘플 고객 12명 (sample-NN@nuvoradesk.test). 비밀번호가 없어 로그인할 수 없는 데이터 전용 계정이다.
-- - 최근 30일 동안의 샘플 티켓 40건과 대화(고객 문의, 상담원 답변, 내부 메모)
-- - 상담원·관리자는 이미 있는 계정에 배정한다.
-- 지우려면 supabase/seed_sample_cleanup.sql을 실행한다.
-- Supabase SQL Editor에서 실행한다. 여러 번 실행하면 샘플이 계속 추가되므로 먼저 정리 스크립트를 실행할 것.

begin;

-- 1. 샘플 고객 (auth.users에 넣으면 트리거가 profiles를 만든다)
insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
       format('sample-%s@nuvoradesk.test', lpad(i::text, 2, '0')), now(),
       '{"provider":"email","providers":["email"]}'::jsonb,
       jsonb_build_object('name', n, 'sample', true),
       now() - interval '45 days', now() - interval '45 days'
from unnest(array['이서연','박지훈','최유나','정민호','강하은','조성우','윤채원','장도윤','임수아','한준서','오지민','신예린'])
     with ordinality as t(n, i);

-- 2. 티켓과 대화
-- 실제 상태 흐름(접수 → 진행 중 → 해결 → 종료)을 따르는 완성된 데이터를 과거 시각으로 넣기 위해
-- 이 트랜잭션에서만 트리거(상태 규칙, updated_at 자동 갱신)를 끈다.
set local session_replication_role = replica;

do $$
declare
  customers uuid[] := array(select p.id from public.profiles p join auth.users u on u.id = p.id
                            where u.email like 'sample-%@nuvoradesk.test' order by u.email);
  -- 상담원은 관리자보다 2배 자주 배정되도록 목록에 두 번 넣는다
  staff uuid[] := array(select id from public.profiles where role = 'agent')
               || array(select id from public.profiles where role = 'agent')
               || array(select id from public.profiles where role = 'admin');
  cats text[] := array['결제·구독', '계정', '파일 첨부', 'API', '기타'];
  subjects jsonb := '{
    "결제·구독": ["카드 결제가 계속 실패합니다", "구독 플랜을 변경하고 싶어요", "세금계산서 발행 요청", "이중 결제된 것 같습니다", "연간 결제로 바꾸면 할인되나요?"],
    "계정": ["비밀번호 재설정 메일이 오지 않아요", "팀원 초대가 안 됩니다", "로그인 후 화면이 멈춥니다", "계정 이메일을 변경하고 싶어요", "2단계 인증을 해제해 주세요"],
    "파일 첨부": ["CSV 파일 첨부가 실패합니다", "PDF 미리보기가 깨져 보여요", "이미지 업로드 용량 제한 문의", "첨부한 파일이 사라졌어요"],
    "API": ["API 호출 시 401 오류가 납니다", "웹훅이 두 번씩 들어옵니다", "API 요청 한도를 늘리고 싶어요", "티켓 목록 API 페이지네이션 문의", "API 키 재발급 방법"],
    "기타": ["다크 모드 지원 계획이 있나요?", "모바일 앱은 언제 나오나요?", "데이터 내보내기 기능 요청", "서비스 이용 약관 문의"]
  }';
  bodies text[] := array[
    '오늘 오전부터 같은 문제가 반복됩니다. 확인 부탁드립니다.',
    '도움말 문서를 따라 해 봤는데 해결되지 않았어요.',
    '팀 전체가 같은 증상을 겪고 있어서 빠른 확인 부탁드립니다.',
    '언제부터 그런지는 정확하지 않지만 어제는 정상이었습니다.',
    '스크린샷이 필요하면 말씀해 주세요.'];
  replies text[] := array[
    '안녕하세요, NuvoraDesk 고객지원팀입니다. 말씀하신 내용 확인 중이며 곧 다시 안내드리겠습니다.',
    '불편을 드려 죄송합니다. 브라우저 캐시를 삭제한 뒤 다시 시도해 보시겠어요?',
    '확인해 보니 일시적인 오류였습니다. 지금은 정상적으로 동작합니다.',
    '요청하신 내용 처리했습니다. 추가로 궁금한 점이 있으면 알려 주세요.'];
  notes text[] := array['개발팀에 재현 경로 전달함', '같은 증상 문의 3건 더 있음. 묶어서 처리 예정', 'VIP 고객. 우선 처리 필요'];

  i int; tid bigint; cust uuid; who uuid; cat text; subj text;
  st public.ticket_status; pr public.ticket_priority;
  created timestamptz; replied timestamptz; finished timestamptz; age_days float; x float;
begin
  perform setseed(0.42); -- 같은 결과가 나오도록 고정
  for i in 1..40 loop
    cust := customers[1 + floor(random() * array_length(customers, 1))::int];
    cat := cats[1 + floor(random() * array_length(cats, 1))::int];
    subj := subjects -> cat ->> floor(random() * jsonb_array_length(subjects -> cat))::int;
    age_days := random() * 30;
    -- 한국 시간 근무 시간(9~18시) 사이에 등록된 것처럼 맞춘다.
    -- DB 세션 시간대는 UTC이므로, 한국 날짜의 자정을 구한 뒤 다시 한국 시간으로 해석해야 한다.
    created := (date_trunc('day', (now() - make_interval(secs => age_days * 86400)) at time zone 'Asia/Seoul')
                + interval '9 hours' + make_interval(secs => random() * 9 * 3600)) at time zone 'Asia/Seoul';
    if created > now() then created := now() - interval '1 hour'; end if;

    x := random();
    pr := case when x < 0.1 then 'urgent' when x < 0.35 then 'high' when x < 0.85 then 'normal' else 'low' end;

    -- 최근 티켓일수록 아직 처리 중일 가능성이 높다
    x := random();
    st := case
      when age_days < 2  then case when x < 0.6 then 'received' else 'in_progress' end
      when age_days < 7  then case when x < 0.2 then 'received' when x < 0.6 then 'in_progress' when x < 0.9 then 'resolved' else 'closed' end
      else                    case when x < 0.05 then 'received' when x < 0.2 then 'in_progress' when x < 0.55 then 'resolved' else 'closed' end
    end;

    -- 접수 상태는 절반 정도만 담당자가 있고, 그 외에는 반드시 담당자가 있다(상태 규칙)
    who := case when st = 'received' and random() < 0.5 then null
                else staff[1 + floor(random() * array_length(staff, 1))::int] end;

    -- 첫 응답: 긴급할수록 빠르게 (0.2 ~ 약 14시간)
    replied := created + make_interval(secs => (0.2 + random() * case pr when 'urgent' then 2 when 'high' then 6 else 14 end) * 3600);
    finished := replied + make_interval(secs => (0.5 + random() * 72) * 3600);
    if replied > now() then replied := now(); end if;
    if finished > now() then finished := now(); end if;

    insert into public.tickets (subject, category, priority, status, customer_id, assignee_id, created_at, updated_at)
    values (subj, cat, pr, st, cust, who, created,
            case when st in ('resolved', 'closed') then finished when st = 'in_progress' then replied else created end)
    returning id into tid;

    insert into public.ticket_messages (ticket_id, author_id, kind, body, created_at)
    values (tid, cust, 'customer', bodies[1 + floor(random() * array_length(bodies, 1))::int], created);

    if st <> 'received' then
      insert into public.ticket_messages (ticket_id, author_id, kind, body, created_at)
      values (tid, who, 'agent', replies[1 + floor(random() * array_length(replies, 1))::int], replied);
      if random() < 0.3 then
        insert into public.ticket_messages (ticket_id, author_id, kind, body, created_at)
        values (tid, who, 'note', notes[1 + floor(random() * array_length(notes, 1))::int], replied + interval '10 minutes');
      end if;
    end if;
    if st in ('resolved', 'closed') and random() < 0.5 then
      insert into public.ticket_messages (ticket_id, author_id, kind, body, created_at)
      values (tid, cust, 'customer', '확인했습니다. 빠른 처리 감사합니다!', finished);
    end if;
  end loop;
end $$;

commit;
