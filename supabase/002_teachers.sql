-- 선생님 계정 + 세션 + 6자리 입장 코드
create table if not exists public.tree_teachers (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 20),
  pw_hash text not null,
  fail_count int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.tree_sessions (
  token text primary key,
  teacher_id uuid not null references public.tree_teachers(id) on delete cascade,
  expires_at timestamptz not null
);
alter table public.tree_teachers enable row level security;
alter table public.tree_sessions enable row level security;
revoke all on public.tree_teachers, public.tree_sessions from anon, authenticated;

alter table public.tree_boards add column if not exists teacher_id uuid references public.tree_teachers(id) on delete set null;
alter table public.tree_boards add column if not exists code text unique check (code ~ '^[0-9]{6}$');
alter table public.tree_boards alter column admin_hash drop not null;

drop function if exists public.tree_create_board(text,text,text,text,timestamptz);
drop function if exists public.tree_admin_update(text,text,uuid,real,real,real);
drop function if exists public.tree_admin_delete(text,text,uuid);
drop function if exists public.tree_admin_check(text,text);

create or replace function public.tree_session_teacher(p_token text)
returns uuid language sql stable security definer set search_path = public as $$
  select teacher_id from tree_sessions where token = p_token and expires_at > now();
$$;

create or replace function public.tree_new_session(p_teacher uuid)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare v text;
begin
  delete from tree_sessions where expires_at < now();
  v := encode(gen_random_bytes(24), 'hex');
  insert into tree_sessions(token, teacher_id, expires_at) values (v, p_teacher, now() + interval '60 days');
  return v;
end $$;

create or replace function public.tree_teacher_signup(p_name text, p_password text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_name text := trim(coalesce(p_name, '')); v_id uuid;
begin
  if char_length(v_name) < 2 or char_length(v_name) > 20 then return json_build_object('error', '선생님 이름은 2~20자로 적어 주세요'); end if;
  if p_password is null or char_length(p_password) < 4 or char_length(p_password) > 40 then return json_build_object('error', '비밀번호는 4~40자로 정해 주세요'); end if;
  if exists (select 1 from tree_teachers where lower(name) = lower(v_name)) then return json_build_object('error', '이미 있는 이름이에요. 로그인하거나 다른 이름(예: 이다빈2)을 써 주세요'); end if;
  if (select count(*) from tree_teachers where created_at > now() - interval '1 hour') > 100 then return json_build_object('error', '잠시 후 다시 시도해 주세요'); end if;
  insert into tree_teachers(name, pw_hash) values (v_name, crypt(p_password, gen_salt('bf'))) returning id into v_id;
  return json_build_object('token', public.tree_new_session(v_id), 'name', v_name);
end $$;

create or replace function public.tree_teacher_login(p_name text, p_password text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare t record;
begin
  select * into t from tree_teachers where lower(name) = lower(trim(coalesce(p_name, '')));
  if not found then return json_build_object('error', '이름 또는 비밀번호가 달라요'); end if;
  if t.locked_until is not null and t.locked_until > now() then return json_build_object('error', '비밀번호를 여러 번 틀려서 10분 동안 잠겼어요'); end if;
  if t.pw_hash <> crypt(coalesce(p_password, ''), t.pw_hash) then
    update tree_teachers
       set fail_count = case when fail_count + 1 >= 10 then 0 else fail_count + 1 end,
           locked_until = case when fail_count + 1 >= 10 then now() + interval '10 minutes' else locked_until end
     where id = t.id;
    return json_build_object('error', '이름 또는 비밀번호가 달라요');
  end if;
  update tree_teachers set fail_count = 0, locked_until = null where id = t.id;
  return json_build_object('token', public.tree_new_session(t.id), 'name', t.name);
end $$;

create or replace function public.tree_teacher_logout(p_token text)
returns boolean language sql security definer set search_path = public as $$
  delete from tree_sessions where token = p_token returning true;
$$;

create or replace function public.tree_teacher_me(p_token text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('name', t.name) from tree_teachers t where t.id = public.tree_session_teacher(p_token);
$$;

create or replace function public.tree_teacher_boards(p_token text)
returns json language plpgsql stable security definer set search_path = public as $$
declare v_t uuid := public.tree_session_teacher(p_token);
begin
  if v_t is null then return json_build_object('error', '다시 로그인해 주세요'); end if;
  return json_build_object('boards', coalesce((
    select json_agg(json_build_object('id', b.id, 'school', b.school, 'title', b.title, 'code', b.code, 'open_at', b.open_at,
      'count', (select count(*) from tree_ornaments o where o.board_id = b.id)) order by b.created_at desc)
    from tree_boards b where b.teacher_id = v_t), '[]'::json));
end $$;

create or replace function public.tree_teacher_create_board(p_token text, p_school text, p_title text, p_open_at timestamptz)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v_t uuid := public.tree_session_teacher(p_token); v_id text; v_code text; v_title text;
begin
  if v_t is null then return json_build_object('error', '다시 로그인해 주세요'); end if;
  if char_length(trim(coalesce(p_school, ''))) not between 1 and 40 then return json_build_object('error', '학교 이름을 적어 주세요'); end if;
  if (select count(*) from tree_boards where teacher_id = v_t) >= 50 then return json_build_object('error', '트리는 한 선생님당 50개까지 만들 수 있어요'); end if;
  v_title := left(coalesce(nullif(trim(coalesce(p_title, '')), ''), trim(p_school) || ' 크리스마스 트리'), 40);
  loop v_id := encode(gen_random_bytes(5), 'hex'); exit when not exists (select 1 from tree_boards where id = v_id); end loop;
  loop v_code := lpad((abs(('x' || encode(gen_random_bytes(4), 'hex'))::bit(32)::int) % 1000000)::text, 6, '0');
       exit when not exists (select 1 from tree_boards where code = v_code); end loop;
  insert into tree_boards(id, school, class_name, title, admin_hash, open_at, teacher_id, code)
  values (v_id, trim(p_school), '', v_title, null, coalesce(p_open_at, '2026-12-25 00:00:00+09'), v_t, v_code);
  return json_build_object('id', v_id, 'code', v_code, 'title', v_title);
end $$;

create or replace function public.tree_join(p_code text)
returns text language sql stable security definer set search_path = public as $$
  select id from tree_boards where code = regexp_replace(coalesce(p_code, ''), '[^0-9]', '', 'g');
$$;

create or replace function public.tree_is_owner(p_board text, p_token text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from tree_boards where id = p_board and teacher_id is not null and teacher_id = public.tree_session_teacher(p_token));
$$;

create or replace function public.tree_admin_update(p_board text, p_token text, p_id uuid, p_x real, p_y real, p_scale real)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.tree_is_owner(p_board, p_token) then raise exception '이 트리를 만든 선생님만 바꿀 수 있어요'; end if;
  update tree_ornaments set x = least(greatest(p_x, 0), 1), y = least(greatest(p_y, 0), 1),
         scale = least(greatest(coalesce(p_scale, scale), 0.4), 2.5)
   where id = p_id and board_id = p_board;
  return found;
end $$;

create or replace function public.tree_admin_delete(p_board text, p_token text, p_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.tree_is_owner(p_board, p_token) then raise exception '이 트리를 만든 선생님만 지울 수 있어요'; end if;
  delete from tree_ornaments where id = p_id and board_id = p_board;
  return found;
end $$;

create or replace function public.tree_get_board(p_id text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'id', b.id, 'school', b.school, 'class_name', b.class_name, 'title', b.title, 'code', b.code,
    'open_at', b.open_at, 'now', now(),
    'ornaments', coalesce((
      select json_agg(json_build_object(
        'id', o.id, 'nickname', o.nickname, 'image_path', o.image_path,
        'x', o.x, 'y', o.y, 'scale', o.scale, 'has_letter', o.letter <> '')
        order by o.created_at)
      from tree_ornaments o where o.board_id = b.id), '[]'::json))
  from tree_boards b where b.id = p_id;
$$;

revoke all on function public.tree_session_teacher(text), public.tree_new_session(uuid) from public, anon, authenticated;
revoke all on function public.tree_teacher_signup(text,text), public.tree_teacher_login(text,text), public.tree_teacher_logout(text),
  public.tree_teacher_me(text), public.tree_teacher_boards(text), public.tree_teacher_create_board(text,text,text,timestamptz),
  public.tree_join(text), public.tree_is_owner(text,text), public.tree_admin_update(text,text,uuid,real,real,real),
  public.tree_admin_delete(text,text,uuid), public.tree_get_board(text) from public;
grant execute on function public.tree_teacher_signup(text,text), public.tree_teacher_login(text,text), public.tree_teacher_logout(text),
  public.tree_teacher_me(text), public.tree_teacher_boards(text), public.tree_teacher_create_board(text,text,text,timestamptz),
  public.tree_join(text), public.tree_is_owner(text,text), public.tree_admin_update(text,text,uuid,real,real,real),
  public.tree_admin_delete(text,text,uuid), public.tree_get_board(text) to anon, authenticated;
