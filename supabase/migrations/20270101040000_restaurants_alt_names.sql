-- restaurants_ver3.csv에 추가된 열. 이름이 바뀐 가게의 이전 이름을 담습니다.
alter table public.restaurants
  add column alt_names text;
