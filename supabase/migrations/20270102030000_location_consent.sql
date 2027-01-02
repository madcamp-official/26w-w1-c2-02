-- 위치 정보 수집 동의. null이면 아직 묻지 않은 것이라, 추천 화면을 처음 열 때 물어봅니다.
-- 동의 여부만 저장합니다. 위치 자체는 사용자의 기기에서만 쓰고 DB에 넣지 않습니다.
alter table public.profiles add column location_consent boolean;

-- 프로필에서 사용자가 직접 바꿀 수 있는 값은 이것뿐입니다.
grant update (location_consent) on public.profiles to authenticated;

create policy "내 프로필만 고친다" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);
