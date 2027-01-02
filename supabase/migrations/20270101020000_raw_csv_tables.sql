-- 받은 CSV 두 개를 열 이름과 값 그대로 담습니다. 두 테이블은 서로 연결하지 않습니다.

-- restaurants.csv
create table public.restaurants (
  restaurant_id text primary key,
  name text not null,
  branch text,
  category text,
  subcategory text,
  district text,
  admin_dong text,
  legal_dong text,
  jibun_address text,
  road_address text,
  building text,
  floor text,
  lng double precision,
  lat double precision,
  merged_ids text
);

-- 개인 데이터(places)가 stores 대신 restaurants를 가리키게 합니다.
-- 이미 저장한 식당은 이름과 주소를 옮겨 적어 그대로 남깁니다.
update public.places p
set custom_name = s.name, custom_address = s.address
from public.stores s
where s.id = p.store_id;

alter table public.places drop column store_id; -- 이 열을 쓰던 제약 조건도 함께 지워집니다.
alter table public.places
  add column restaurant_id text references public.restaurants (restaurant_id),
  add unique (user_id, restaurant_id),
  add check (restaurant_id is not null or custom_name is not null);

drop table public.kakao_links;
drop table public.stores;

-- kakao_links.csv
create table public.kakao_links (
  kakao_place_id text not null,
  restaurant_id text primary key,
  status text not null, -- confirmed: 확정, candidate: 확인이 필요한 후보
  place_url text
);
create index on public.kakao_links (kakao_place_id);

-- 비교용 값. 테이블에 열을 추가하지 않고 조회할 때 계산합니다. lib/normalize.ts와 결과가 같아야 합니다.
create function public.name_key(r public.restaurants) returns text language sql immutable as $$
  select regexp_replace(lower(r.name || coalesce(r.branch, '')), '[^[:alnum:]]', '', 'g')
$$;
create function public.address_key(r public.restaurants) returns text language sql immutable as $$
  select regexp_replace(regexp_replace(r.road_address, '^(\S+?)(특별자치시|특별자치도|특별시|광역시)\s', '\1'), '[^[:alnum:]-]', '', 'g')
$$;
create function public.lot_address_key(r public.restaurants) returns text language sql immutable as $$
  select regexp_replace(regexp_replace(r.jibun_address, '^(\S+?)(특별자치시|특별자치도|특별시|광역시)\s', '\1'), '[^[:alnum:]-]', '', 'g')
$$;

-- 권한: 로그인한 사용자는 읽기만 합니다. 데이터는 가져오기 스크립트로만 넣습니다.
alter table public.restaurants enable row level security;
alter table public.kakao_links enable row level security;
revoke all on public.restaurants, public.kakao_links from anon, authenticated;
grant select on public.restaurants, public.kakao_links to authenticated;
grant select, insert, update on public.restaurants, public.kakao_links to service_role;

create policy "로그인한 사용자는 식당 목록을 읽는다" on public.restaurants
  for select to authenticated using (true);

create policy "로그인한 사용자는 카카오 매핑을 읽는다" on public.kakao_links
  for select to authenticated using (true);
