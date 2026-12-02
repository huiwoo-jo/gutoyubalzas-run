-- 오디오 전용 공개 버킷 (SQL Editor에서 한 번 실행, 여러 번 실행해도 같음)
-- images 버킷은 Mortals Log와 같이 쓰고 이미지 형식만 허용해서, 게임 브금은 이 버킷에 올림
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('run-audio', 'run-audio', true, 10485760, array['audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/mpeg'])
on conflict (id) do update
  set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
