-- 공용: 공공데이터로 만든 가게 목록(통합 DB). 로그인한 사용자는 읽기만 하고, 서버만 수정합니다.
create table public.stores (
  id bigint generated always as identity primary key,
  public_id text not null unique,        -- 공공데이터의 상가업소번호
  kakao_place_id text unique,            -- 공유가 들어올 때 하나씩 채움
  name text not null,
  category text,
  address text,                          -- 도로명주소
  lot_address text,                      -- 지번주소
  lat double precision,
  lng double precision,
  is_active boolean not null default true,
  -- 비교용 값. lib/normalize.ts가 만듭니다.
  name_key text not null,
  address_key text,
  lot_address_key text
);
create index on public.stores (name_key);
create index on public.stores (address_key);
create index on public.stores (lot_address_key);

-- 개인: 로그인 정보는 Supabase(auth.users)가 관리하고, 여기에는 닉네임만 둡니다.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null
);

-- 개인: 내가 저장한 식당
create table public.places (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  store_id bigint references public.stores (id),
  kakao_place_id text,
  custom_name text,                      -- 통합 DB에 없는 가게일 때만 사용
  custom_address text,
  source_url text,
  created_at timestamptz not null default now(),
  unique (user_id, store_id),
  unique (user_id, kakao_place_id),
  check (store_id is not null or custom_name is not null)
);

-- 개인: 식당별 날짜 메모. 한 번 방문할 때마다 한 줄씩 쌓입니다.
create table public.visits (
  id bigint generated always as identity primary key,
  place_id bigint not null references public.places (id) on delete cascade,
  visited_on date not null default (now() at time zone 'Asia/Seoul')::date,
  memo text not null,
  created_at timestamptz not null default now()
);
create index on public.visits (place_id);

-- 권한: 먼저 모두 막고 필요한 것만 엽니다.
alter table public.stores enable row level security;
alter table public.profiles enable row level security;
alter table public.places enable row level security;
alter table public.visits enable row level security;

revoke all on public.stores, public.profiles, public.places, public.visits from anon, authenticated;
grant select on public.stores, public.profiles to authenticated;
grant select, insert, update, delete on public.places, public.visits to authenticated;
grant select, insert, update on public.stores to service_role;

create policy "로그인한 사용자는 가게 목록을 읽는다" on public.stores
  for select to authenticated using (true);

create policy "내 프로필만 읽는다" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

create policy "내 식당만 읽고 쓴다" on public.places
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "내 식당의 메모만 읽고 쓴다" on public.visits
  for all to authenticated
  using (exists (select 1 from public.places p where p.id = place_id and p.user_id = (select auth.uid())))
  with check (exists (select 1 from public.places p where p.id = place_id and p.user_id = (select auth.uid())));

-- 가입하면 프로필을 자동으로 만듭니다.
create function public.create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, nickname)
  values (new.id, coalesce(
    nullif(new.raw_user_meta_data ->> 'name', ''),
    nullif(split_part(new.email, '@', 1), ''),
    '사용자'
  ));
  return new;
end;
$$;
revoke execute on function public.create_profile() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.create_profile();
