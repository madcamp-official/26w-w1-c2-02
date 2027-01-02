-- 개인: 방문 기록(visits)에 붙인 사진. 파일은 Storage의 visit-photos 보관함에 있고, 여기에는 파일 위치만 적습니다.
-- 기록을 지우면 이 줄도 지워지지만 파일은 남습니다. 파일은 lib/photos.ts가 따로 지웁니다.
create table public.visit_photos (
  id bigint generated always as identity primary key,
  visit_id bigint not null references public.visits (id) on delete cascade,
  path text not null unique,             -- 사용자 ID/기록 ID/임의의 이름.jpg
  created_at timestamptz not null default now()
);
create index on public.visit_photos (visit_id);

-- 권한. 안쪽 조회에는 visits의 권한 규칙이 적용되므로 본인 기록일 때만 통과합니다.
alter table public.visit_photos enable row level security;
revoke all on public.visit_photos from anon, authenticated;
grant select, insert, delete on public.visit_photos to authenticated;

create policy "내 기록의 사진만 읽고 쓴다" on public.visit_photos
  for all to authenticated
  using (exists (select 1 from public.visits v where v.id = visit_id))
  with check (
    exists (select 1 from public.visits v where v.id = visit_id)
    and split_part(path, '/', 1) = (select auth.uid())::text
  );

-- 사진 파일 보관함. 공개하지 않고, 화면에서 줄여 올린 JPEG(4MB 이하)만 받습니다.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('visit-photos', 'visit-photos', false, 4194304, array['image/jpeg']);

-- 파일은 본인 ID로 된 폴더 안에서만 읽고, 올리고, 지울 수 있습니다.
create policy "내 사진 파일만 읽는다" on storage.objects
  for select to authenticated
  using (bucket_id = 'visit-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "내 폴더에만 사진 파일을 올린다" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'visit-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "내 사진 파일만 지운다" on storage.objects
  for delete to authenticated
  using (bucket_id = 'visit-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
