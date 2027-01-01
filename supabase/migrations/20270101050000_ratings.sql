-- 개인: 평점 항목. 기본 3개로 시작하고 마이페이지에서 추가하거나 뺍니다.
create table public.rating_items (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 20),
  is_active boolean not null default true, -- 뺀 항목은 지우지 않고 false로 둡니다. 이미 매긴 평점을 남기기 위해서입니다.
  unique (user_id, name)
);

-- 개인: 방문 기록(visits)마다 매긴 항목별 평점. 0.0~5.0점, 0.1점 단위입니다.
create table public.ratings (
  visit_id bigint not null references public.visits (id) on delete cascade,
  item_id bigint not null references public.rating_items (id) on delete cascade,
  score numeric(2, 1) not null check (score between 0 and 5),
  primary key (visit_id, item_id)
);
create index on public.ratings (item_id);

-- 권한
alter table public.rating_items enable row level security;
alter table public.ratings enable row level security;
revoke all on public.rating_items, public.ratings from anon, authenticated;
grant select, insert, update on public.rating_items to authenticated;
grant select, insert, delete on public.ratings to authenticated;

create policy "내 평점 항목만 읽고 쓴다" on public.rating_items
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 안쪽 조회에는 visits와 rating_items의 권한 규칙이 적용되므로, 둘 다 본인 것일 때만 통과합니다.
create policy "내 기록의 평점만 읽고 쓴다" on public.ratings
  for all to authenticated
  using (exists (select 1 from public.visits v where v.id = visit_id))
  with check (
    exists (select 1 from public.visits v where v.id = visit_id)
    and exists (select 1 from public.rating_items i where i.id = item_id)
  );

-- 메모와 평점을 한꺼번에 저장합니다. 중간에 실패하면 둘 다 저장되지 않습니다.
-- p_visit_id가 null이면 오늘 기록을 새로 만들고, 아니면 그 기록을 고칩니다. 고칠 기록이 없으면 null을 돌려줍니다.
-- p_scores는 {"항목 ID": 점수} 형태이고, 보낸 내용으로 모두 바뀝니다. null이면 평점을 건드리지 않습니다.
create function public.save_visit(p_place_id bigint, p_visit_id bigint, p_memo text, p_scores jsonb) returns bigint
language plpgsql set search_path = '' as $$
declare
  saved_id bigint;
begin
  if p_visit_id is null then
    insert into public.visits (place_id, memo) values (p_place_id, p_memo) returning id into saved_id;
  else
    update public.visits set memo = p_memo
    where id = p_visit_id and place_id = p_place_id
    returning id into saved_id;
  end if;

  if saved_id is not null and p_scores is not null then
    delete from public.ratings where visit_id = saved_id;
    insert into public.ratings (visit_id, item_id, score)
    select saved_id, key::bigint, value::numeric from jsonb_each_text(p_scores);
  end if;
  return saved_id;
end;
$$;
revoke execute on function public.save_visit(bigint, bigint, text, jsonb) from public, anon;
grant execute on function public.save_visit(bigint, bigint, text, jsonb) to authenticated;

-- 가입하면 프로필과 기본 평점 항목을 자동으로 만듭니다.
create or replace function public.create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, nickname)
  values (new.id, coalesce(
    nullif(new.raw_user_meta_data ->> 'name', ''),
    nullif(split_part(new.email, '@', 1), ''),
    '사용자'
  ));
  insert into public.rating_items (user_id, name)
  values (new.id, '맛'), (new.id, '위생'), (new.id, '친절');
  return new;
end;
$$;

-- 이미 가입한 사용자에게도 기본 항목을 넣습니다.
insert into public.rating_items (user_id, name)
select u.id, item.name
from auth.users u
cross join unnest(array['맛', '위생', '친절']) with ordinality as item (name, position)
order by u.id, item.position;
