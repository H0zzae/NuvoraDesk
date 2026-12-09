-- 사용자 권한 관리
-- 관리자가 화면에서 사용자 역할(고객·상담원·관리자)을 바꿀 수 있게 한다.
-- 바꾸는 경로(화면, SQL Editor)와 상관없이 같은 규칙을 지키고 이력을 남기도록 profiles 트리거에서 처리한다.

-- 1) 역할 변경 이력
create table public.role_changes (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  old_role public.user_role not null,
  new_role public.user_role not null,
  changed_by uuid references public.profiles (id) on delete set null, -- SQL Editor에서 바꾸면 비어 있음
  created_at timestamptz not null default now()
);
create index role_changes_user_id_idx on public.role_changes (user_id);
create index role_changes_changed_by_idx on public.role_changes (changed_by);
create index role_changes_created_at_idx on public.role_changes (created_at desc);

alter table public.role_changes enable row level security;
create policy "role_changes: admin read" on public.role_changes
  for select to authenticated
  using ((select private.current_role()) = 'admin');
-- 이력은 트리거만 쓴다.
revoke insert, update, delete on public.role_changes from anon, authenticated;

-- 2) 역할 변경 규칙 + 이력 기록
create or replace function private.guard_role_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  open_count int;
begin
  if new.role is not distinct from old.role then
    return new;
  end if;

  -- 자기 역할은 바꿀 수 없다. (마지막 관리자가 스스로 권한을 잃는 일을 막는다)
  if auth.uid() is not null and new.id = auth.uid() then
    raise exception 'cannot change your own role' using errcode = '42501';
  end if;

  -- 고객으로 바꾸려면 담당 중인 미완료 티켓이 없어야 한다.
  if new.role = 'customer' then
    select count(*) into open_count
    from public.tickets
    where assignee_id = new.id and status <> 'closed';
    if open_count > 0 then
      raise exception 'user has % open assigned tickets', open_count using errcode = 'P0001';
    end if;
  end if;

  insert into public.role_changes (user_id, old_role, new_role, changed_by)
  values (new.id, old.role, new.role, auth.uid());
  return new;
end $$;

create trigger profiles_guard_role_change
  before update of role on public.profiles
  for each row execute function private.guard_role_change();

-- 3) 관리자는 이름과 역할만 바꿀 수 있다. (id, created_at은 수정 불가)
revoke update on public.profiles from anon, authenticated;
grant update (name, role) on public.profiles to authenticated;

-- 4) 사용자 목록 (관리자 전용)
-- 이메일·최근 로그인은 auth.users에만 있으므로 security definer 함수로 필요한 열만 꺼낸다.
create or replace function public.admin_list_users()
returns table (
  id uuid,
  name text,
  email text,
  role public.user_role,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  open_assigned int,
  submitted int
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select private.current_role()) is distinct from 'admin' then
    raise exception 'only admins can list users' using errcode = '42501';
  end if;
  return query
    select p.id, p.name, u.email::text, p.role, p.created_at, u.last_sign_in_at,
      (select count(*)::int from public.tickets t where t.assignee_id = p.id and t.status <> 'closed'),
      (select count(*)::int from public.tickets t where t.customer_id = p.id)
    from public.profiles p
    join auth.users u on u.id = p.id
    order by p.created_at desc;
end $$;

revoke execute on function public.admin_list_users() from public, anon;
grant execute on function public.admin_list_users() to authenticated;
