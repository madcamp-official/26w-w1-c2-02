-- 사용자가 고르거나 고친 세부 분류. restaurants.subcategory와 같은 값(국수/칼국수, 치킨 등)을 씁니다.
-- custom_name, custom_category, custom_subcategory에 값이 있으면 식당 목록(restaurants)의 값보다 먼저 보여 줍니다.
alter table public.places
  add column if not exists custom_subcategory text;
