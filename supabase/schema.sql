-- 크리스마스 트리 편지 (christmas-tree) 전용 스키마
-- 기존 프로젝트 데이터와 섞이지 않도록 모든 이름이 tree_ 로 시작합니다.
-- 학생·선생님은 로그인 없이 쓰므로, 표에는 직접 접근을 막고 아래 함수(RPC)로만 읽고 씁니다.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.tree_boards (
  id          text primary key check (id ~ '^[a-f0-9]{10}$'),
  school      text not null check (char_length(school) between 1 and 40),
  class_name  text not null check (char_length(class_name) between 1 and 30),
  title       text not null check (char_length(title) between 1 and 40),
  admin_hash  text not null,
  open_at     timestamptz not null,
  created_at  timestamptz not null default now()
);

create table if not exists public.tree_ornaments (
  id          uuid primary key default gen_random_uuid(),
  board_id    text not null references public.tree_boards(id) on delete cascade,
  nickname    text not null check (char_length(nickname) between 1 and 12),
  image_path  text not null check (image_path ~ '^[a-f0-9]{10}/[a-f0-9-]{36}\.png$'),
  x           real not null check (x between 0 and 1),
  y           real not null check (y between 0 and 1),
  scale       real not null default 1 check (scale between 0.4 and 2.5),
  letter      text not null default '' check (char_length(letter) <= 500),
  created_at  timestamptz not null default now()
);
create index if not exists tree_ornaments_board_idx on public.tree_ornaments(board_id);

alter table public.tree_boards    enable row level security;
alter table public.tree_ornaments enable row level security;
revoke all on public.tree_boards, public.tree_ornaments from anon, authenticated;

-- 선생님: 트리 만들기 -------------------------------------------------------
create or replace function public.tree_create_board(
  p_school text, p_class text, p_title text, p_password text, p_open_at timestamptz)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare v_id text;
begin
  if p_password is null or char_length(p_password) < 4 or char_length(p_password) > 40 then
    raise exception '관리 비밀번호는 4~40자로 정해 주세요';
  end if;
  if (select count(*) from tree_boards where created_at > now() - interval '1 hour') > 200 then
    raise exception '잠시 후 다시 시도해 주세요';
  end if;
  loop
    v_id := encode(gen_random_bytes(5), 'hex');
    exit when not exists (select 1 from tree_boards where id = v_id);
  end loop;
  insert into tree_boards(id, school, class_name, title, admin_hash, open_at)
  values (v_id, trim(p_school), trim(p_class), trim(p_title),
          crypt(p_password, gen_salt('bf')), coalesce(p_open_at, '2026-12-25 00:00:00+09'));
  return v_id;
end $$;

-- 누구나: 트리 보기 (편지 내용은 빠짐) --------------------------------------
create or replace function public.tree_get_board(p_id text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'id', b.id, 'school', b.school, 'class_name', b.class_name, 'title', b.title,
    'open_at', b.open_at, 'now', now(),
    'ornaments', coalesce((
      select json_agg(json_build_object(
        'id', o.id, 'nickname', o.nickname, 'image_path', o.image_path,
        'x', o.x, 'y', o.y, 'scale', o.scale, 'has_letter', o.letter <> '')
        order by o.created_at)
      from tree_ornaments o where o.board_id = b.id), '[]'::json))
  from tree_boards b where b.id = p_id;
$$;

-- 학생: 그림 달기 ------------------------------------------------------------
create or replace function public.tree_add_ornament(
  p_board text, p_nickname text, p_image_path text,
  p_x real, p_y real, p_scale real, p_letter text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not exists (select 1 from tree_boards where id = p_board) then
    raise exception '트리를 찾을 수 없어요';
  end if;
  if split_part(p_image_path, '/', 1) <> p_board then
    raise exception '잘못된 그림이에요';
  end if;
  if (select count(*) from tree_ornaments where board_id = p_board) >= 300 then
    raise exception '트리가 꽉 찼어요 (최대 300개)';
  end if;
  insert into tree_ornaments(board_id, nickname, image_path, x, y, scale, letter)
  values (p_board, trim(p_nickname), p_image_path,
          least(greatest(p_x, 0), 1), least(greatest(p_y, 0), 1),
          least(greatest(coalesce(p_scale, 1), 0.4), 2.5), coalesce(trim(p_letter), ''))
  returning id into v_id;
  return v_id;
end $$;

-- 누구나: 편지 열기 (공개일 전에는 내용을 주지 않음) -------------------------
create or replace function public.tree_get_letter(p_id uuid)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'nickname', o.nickname, 'open_at', b.open_at, 'now', now(),
    'locked', now() < b.open_at,
    'letter', case when now() >= b.open_at then o.letter else null end)
  from tree_ornaments o join tree_boards b on b.id = o.board_id
  where o.id = p_id;
$$;

-- 선생님: 비밀번호 확인 / 위치 수정 / 삭제 -----------------------------------
create or replace function public.tree_admin_check(p_board text, p_password text)
returns boolean language sql stable security definer set search_path = public, extensions as $$
  select exists (select 1 from tree_boards
                 where id = p_board and admin_hash = crypt(coalesce(p_password, ''), admin_hash));
$$;

create or replace function public.tree_admin_update(
  p_board text, p_password text, p_id uuid, p_x real, p_y real, p_scale real)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.tree_admin_check(p_board, p_password) then raise exception '비밀번호가 달라요'; end if;
  update tree_ornaments set x = least(greatest(p_x, 0), 1), y = least(greatest(p_y, 0), 1),
         scale = least(greatest(coalesce(p_scale, scale), 0.4), 2.5)
   where id = p_id and board_id = p_board;
  return found;
end $$;

create or replace function public.tree_admin_delete(p_board text, p_password text, p_id uuid)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.tree_admin_check(p_board, p_password) then raise exception '비밀번호가 달라요'; end if;
  delete from tree_ornaments where id = p_id and board_id = p_board;
  return found;
end $$;

-- 업로드 정책에서 쓰는 도우미
create or replace function public.tree_board_exists(p_id text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from tree_boards where id = p_id);
$$;

revoke all on function public.tree_create_board(text,text,text,text,timestamptz),
  public.tree_get_board(text), public.tree_add_ornament(text,text,text,real,real,real,text),
  public.tree_get_letter(uuid), public.tree_admin_check(text,text),
  public.tree_admin_update(text,text,uuid,real,real,real), public.tree_admin_delete(text,text,uuid),
  public.tree_board_exists(text) from public;
grant execute on function public.tree_create_board(text,text,text,text,timestamptz),
  public.tree_get_board(text), public.tree_add_ornament(text,text,text,real,real,real,text),
  public.tree_get_letter(uuid), public.tree_admin_check(text,text),
  public.tree_admin_update(text,text,uuid,real,real,real), public.tree_admin_delete(text,text,uuid),
  public.tree_board_exists(text) to anon, authenticated;

-- 그림 저장공간: 누구나 볼 수 있고, 있는 트리 폴더에 PNG만 새로 올릴 수 있음 ------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tree-ornaments', 'tree-ornaments', true, 1048576, array['image/png'])
on conflict (id) do update set public = true, file_size_limit = 1048576, allowed_mime_types = array['image/png'];

drop policy if exists "tree ornaments upload" on storage.objects;
create policy "tree ornaments upload" on storage.objects for insert to anon, authenticated
with check (
  bucket_id = 'tree-ornaments'
  and name ~ '^[a-f0-9]{10}/[a-f0-9-]{36}\.png$'
  and public.tree_board_exists(split_part(name, '/', 1))
);
