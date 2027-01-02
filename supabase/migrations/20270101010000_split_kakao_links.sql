-- 공용: 가게와 카카오맵 장소의 매핑(kakao_links.csv). 가게 정보(stores)와 나눠서 관리합니다.
create table public.kakao_links (
  store_id bigint primary key references public.stores (id) on delete cascade,
  kakao_place_id text not null,
  status text not null check (status in ('confirmed', 'candidate')) -- confirmed: 확정, candidate: 확인이 필요한 후보
);
create index on public.kakao_links (kakao_place_id);
-- 후보끼리는 같은 카카오 ID를 가질 수 있지만, 확정된 가게는 하나뿐입니다.
create unique index on public.kakao_links (kakao_place_id) where status = 'confirmed';

-- stores에 있던 매핑은 모두 확정된 것이므로 그대로 옮깁니다.
insert into public.kakao_links (store_id, kakao_place_id, status)
select id, kakao_place_id, 'confirmed' from public.stores where kakao_place_id is not null;

alter table public.stores drop column kakao_place_id;

-- 권한: stores와 같습니다. 로그인한 사용자는 읽기만 하고, 서버만 수정합니다.
alter table public.kakao_links enable row level security;
revoke all on public.kakao_links from anon, authenticated;
grant select on public.kakao_links to authenticated;
grant select, insert, update on public.kakao_links to service_role;

create policy "로그인한 사용자는 카카오 매핑을 읽는다" on public.kakao_links
  for select to authenticated using (true);
