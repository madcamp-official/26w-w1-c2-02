-- restaurants_ver2.csv에 추가된 열. 인허가 데이터로 확인한 영업 상태를 담습니다.
alter table public.restaurants
  add column source text,      -- sbiz: 상가업소 데이터, license: 인허가 데이터에만 있는 가게
  add column status text,      -- open: 영업, closed: 폐업, unknown: 확인 안 됨
  add column opened_on date,
  add column closed_on date,
  add column license_no text;
