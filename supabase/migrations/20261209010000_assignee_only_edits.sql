-- 담당자 전용 처리
-- 담당자가 정해진 티켓은 그 담당자(와 관리자)만 상태·우선순위를 바꾸고 고객에게 답변할 수 있다.
-- 내부 메모는 상담원끼리 정보를 나누는 용도이므로 담당이 아니어도 남길 수 있다.
-- 담당자가 없는 티켓은 지금처럼 모든 상담원이 처리할 수 있다.

create or replace function private.enforce_ticket_rules()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare r public.user_role := private.current_role();
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.status := 'received';
    new.assignee_id := null;
    return new;
  end if;
  if r = 'customer' then
    raise exception 'customers cannot modify tickets' using errcode = '42501';
  end if;
  -- 다른 상담원이 담당하는 티켓은 바꿀 수 없다. (관리자는 예외)
  if r = 'agent' and old.assignee_id is not null and old.assignee_id <> auth.uid() then
    raise exception 'only the assignee can modify this ticket' using errcode = '42501';
  end if;
  if new.assignee_id is distinct from old.assignee_id and r <> 'admin' then
    raise exception 'only admins can change the assignee' using errcode = '42501';
  end if;
  if new.status is distinct from old.status then
    if old.status = 'closed' then
      raise exception 'closed tickets cannot be changed' using errcode = 'P0001';
    end if;
    if not ((old.status='received' and new.status='in_progress')
         or (old.status='in_progress' and new.status='resolved')
         or (old.status='resolved' and new.status in ('closed','in_progress'))) then
      raise exception 'invalid status transition: % -> %', old.status, new.status using errcode = 'P0001';
    end if;
    if new.status = 'in_progress' and new.assignee_id is null then
      raise exception 'assign an agent before moving to in_progress' using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;

create or replace function private.enforce_message_rules()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  t_status public.ticket_status;
  t_assignee uuid;
begin
  select status, assignee_id into t_status, t_assignee from public.tickets where id = new.ticket_id;
  if t_status = 'closed' then
    raise exception 'closed tickets cannot receive messages' using errcode = 'P0001';
  end if;
  -- 고객에게 보내는 답변은 담당자만 (관리자는 예외, 내부 메모는 누구나)
  if new.kind = 'agent' and private.current_role() = 'agent'
     and t_assignee is not null and t_assignee <> auth.uid() then
    raise exception 'only the assignee can reply to the customer' using errcode = '42501';
  end if;
  return new;
end $$;
