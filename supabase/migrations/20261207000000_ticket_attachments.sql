-- 문의 첨부 파일: 비공개 Storage 버킷 + 메타데이터 테이블
-- 첨부 파일은 메시지에 속하며, 메시지를 볼 수 있는 사람만 파일을 볼 수 있다.
-- (내부 메모의 첨부 파일은 고객에게 보이지 않는다.)
-- 저장 경로: {ticket_id}/{message_id}/{uuid}.{ext}

-- 1. Storage 버킷 (비공개, 파일당 10MB, 이미지·PDF만 허용)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'attachments', 'attachments', false, 10485760,
  array['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- 2. 메타데이터 테이블
create table public.ticket_attachments (
  id          bigint generated always as identity primary key,
  ticket_id   bigint not null references public.tickets(id) on delete cascade,
  message_id  bigint not null references public.ticket_messages(id) on delete cascade,
  uploader_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  path        text not null unique,
  name        text not null check (char_length(name) between 1 and 255),
  mime_type   text not null check (mime_type in ('image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf')),
  size_bytes  integer not null check (size_bytes > 0 and size_bytes <= 10485760),
  created_at  timestamptz not null default now(),
  check (path like ticket_id::text || '/' || message_id::text || '/%')
);
create index ticket_attachments_message_id_idx on public.ticket_attachments (message_id);
create index ticket_attachments_ticket_id_idx on public.ticket_attachments (ticket_id);
create index ticket_attachments_uploader_id_idx on public.ticket_attachments (uploader_id);

-- 3. 권한 확인 함수 (SECURITY INVOKER: 호출한 사용자의 RLS가 그대로 적용됨)
--    for_write = true면 본인이 작성한 메시지이고 티켓이 종료되지 않았을 때만 허용한다.
create or replace function private.can_access_attachment(p_ticket_id bigint, p_message_id bigint, for_write boolean)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1
    from public.ticket_messages m
    join public.tickets t on t.id = m.ticket_id
    where m.id = p_message_id
      and m.ticket_id = p_ticket_id
      and (not for_write or (m.author_id = (select auth.uid()) and t.status <> 'closed'))
  )
$$;

-- Storage 객체 이름({ticket_id}/{message_id}/파일)을 안전하게 해석한다.
create or replace function private.can_access_attachment_object(object_name text, for_write boolean)
returns boolean
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare parts text[];
begin
  if object_name !~ '^[0-9]{1,18}/[0-9]{1,18}/[^/]+$' then
    return false;
  end if;
  parts := string_to_array(object_name, '/');
  return private.can_access_attachment(parts[1]::bigint, parts[2]::bigint, for_write);
end $$;

grant execute on function private.can_access_attachment(bigint, bigint, boolean) to authenticated;
grant execute on function private.can_access_attachment_object(text, boolean) to authenticated;

-- 4. 테이블 RLS
alter table public.ticket_attachments enable row level security;

create policy "attachments: read" on public.ticket_attachments
  for select to authenticated
  using (private.can_access_attachment(ticket_id, message_id, false));

create policy "attachments: create" on public.ticket_attachments
  for insert to authenticated
  with check (
    uploader_id = (select auth.uid())
    and private.can_access_attachment(ticket_id, message_id, true)
  );

-- 5. Storage RLS (수정·삭제 정책은 두지 않는다 → 업로드 후 변경 불가)
create policy "attachments: read objects" on storage.objects
  for select to authenticated
  using (bucket_id = 'attachments' and private.can_access_attachment_object(name, false));

create policy "attachments: upload objects" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'attachments' and private.can_access_attachment_object(name, true));
