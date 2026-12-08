-- 답변 알림 메일 발송함(outbox)
-- 상담원·관리자가 고객에게 답변(kind = 'agent')을 남기면 트리거가 메일 한 통을 이 테이블에 쌓는다.
-- 포트폴리오 데모이므로 실제로 보내지 않고 status = 'simulated'로 남긴다.
-- 실제 발송을 붙일 때는 이 테이블을 읽어 메일 서비스(Resend, SES 등)로 보내고 status를 'sent'/'failed'로 바꾸는
-- 서버 작업(Edge Function, cron 등)을 추가하면 된다.

create table public.email_outbox (
  id bigint generated always as identity primary key,
  template text not null default 'ticket_reply',
  ticket_id bigint not null references public.tickets(id) on delete cascade,
  message_id bigint not null unique references public.ticket_messages(id) on delete cascade,
  to_email text not null,
  to_name text,
  payload jsonb not null,
  status text not null default 'simulated' check (status in ('simulated', 'sent', 'failed')),
  created_at timestamptz not null default now()
);

create index email_outbox_created_at_idx on public.email_outbox (created_at desc);
create index email_outbox_ticket_id_idx on public.email_outbox (ticket_id);

alter table public.email_outbox enable row level security;

-- 발송 내역은 관리자만 본다. 쓰기는 아래 트리거(security definer)만 한다.
create policy "admins can read email outbox" on public.email_outbox
  for select to authenticated
  using ((select private.current_role()) = 'admin');

revoke insert, update, delete on public.email_outbox from anon, authenticated;

create or replace function private.queue_reply_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  t record;
  to_addr text;
  customer_name text;
  agent_name text;
begin
  if new.kind <> 'agent' then
    return new;
  end if;

  select id, subject, status, customer_id into t from public.tickets where id = new.ticket_id;
  -- 고객이 없거나, 답변한 사람이 문의한 본인이면 보내지 않는다.
  if t.customer_id is null or t.customer_id = new.author_id then
    return new;
  end if;

  select u.email into to_addr from auth.users u where u.id = t.customer_id;
  if to_addr is null then
    return new;
  end if;

  select p.name into customer_name from public.profiles p where p.id = t.customer_id;
  select p.name into agent_name from public.profiles p where p.id = new.author_id;

  insert into public.email_outbox (ticket_id, message_id, to_email, to_name, payload, created_at)
  values (
    t.id, new.id, to_addr, customer_name,
    jsonb_build_object(
      'ticket_id', t.id,
      'subject', t.subject,
      'status', t.status,
      'customer_name', coalesce(customer_name, '고객'),
      'agent_name', coalesce(agent_name, 'NuvoraDesk 지원팀'),
      'reply', new.body,
      'replied_at', new.created_at
    ),
    new.created_at
  );
  return new;
end $$;

revoke all on function private.queue_reply_email() from public, anon, authenticated;

create trigger messages_queue_reply_email
  after insert on public.ticket_messages
  for each row execute function private.queue_reply_email();

-- 기존 답변도 발송함에 채워 두어 데모에서 바로 볼 수 있게 한다.
insert into public.email_outbox (ticket_id, message_id, to_email, to_name, payload, created_at)
select t.id, m.id, u.email, p.name,
  jsonb_build_object(
    'ticket_id', t.id,
    'subject', t.subject,
    'status', t.status,
    'customer_name', coalesce(p.name, '고객'),
    'agent_name', coalesce(a.name, 'NuvoraDesk 지원팀'),
    'reply', m.body,
    'replied_at', m.created_at
  ),
  m.created_at
from public.ticket_messages m
join public.tickets t on t.id = m.ticket_id
join auth.users u on u.id = t.customer_id
left join public.profiles p on p.id = t.customer_id
left join public.profiles a on a.id = m.author_id
where m.kind = 'agent' and m.author_id is distinct from t.customer_id
on conflict (message_id) do nothing;
