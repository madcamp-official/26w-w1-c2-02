-- 직접 등록한 식당의 업종. restaurants.category와 같은 값(한식, 비알코올 등)을 씁니다.
alter table public.places
  add column if not exists custom_category text;
