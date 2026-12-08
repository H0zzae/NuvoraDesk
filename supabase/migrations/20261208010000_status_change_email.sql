-- 상태 변경 알림 메일 (template = 'ticket_status')
-- 티켓 상태가 바뀌면 문의한 고객에게 보낼 메일을 email_outbox에 쌓는다. 답변 알림과 마찬가지로 실제로 보내지 않는다.

-- 상태 변경 메일은 메시지와 연결되지 않으므로 message_id를 비울 수 있게 한다. (unique는 유지: null끼리는 겹치지 않음)
alter table public.email_outbox alter column message_id drop not null;

alter table public.email_outbox
  add constraint email_outbox_template_check check (template in ('ticket_reply', 'ticket_status')),
  add constraint email_outbox_message_required check (template <> 'ticket_reply' or message_id is not null);

create or replace function private.queue_status_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  to_addr text;
  customer_name text;
  actor_name text;
  assignee_name text;
begin
  if new.status is not distinct from old.status or new.customer_id is null then
    return new;
  end if;
  -- 문의한 본인이 바꾼 경우에는 보내지 않는다.
  if new.customer_id = auth.uid() then
    return new;
  end if;

  select u.email into to_addr from auth.users u where u.id = new.customer_id;
  if to_addr is null then
    return new;
  end if;

  select p.name into customer_name from public.profiles p where p.id = new.customer_id;
  select p.name into actor_name from public.profiles p where p.id = auth.uid();
  select p.name into assignee_name from public.profiles p where p.id = new.assignee_id;

  insert into public.email_outbox (template, ticket_id, to_email, to_name, payload)
  values (
    'ticket_status', new.id, to_addr, customer_name,
    jsonb_build_object(
      'ticket_id', new.id,
      'subject', new.subject,
      'old_status', old.status,
      'status', new.status,
      'customer_name', coalesce(customer_name, '고객'),
      'agent_name', coalesce(assignee_name, actor_name, 'NuvoraDesk 지원팀'),
      'changed_at', now()
    )
  );
  return new;
end $$;

revoke all on function private.queue_status_email() from public, anon, authenticated;

create trigger tickets_queue_status_email
  after update of status on public.tickets
  for each row execute function private.queue_status_email();
