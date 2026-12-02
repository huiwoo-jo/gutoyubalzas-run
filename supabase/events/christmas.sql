-- 크리스마스 이벤트: 공지 1개, 캐릭터 이미지 30개 + 임시 악기 그림 5개, 눈, 브금 2곡 (Supabase SQL Editor에서 실행, 여러 번 실행해도 같음)
-- 먼저: supabase/run_content.sql 실행, Storage images 버킷의 run/christmas/ 폴더에 이미지 30개, run-audio 버킷의 christmas/ 폴더에 브금 2개(.m4a) 업로드
-- 끝나는 시각이 지나면 공지는 사라지고 기본 이미지로 돌아감 (바꾸려면 ends_at 두 곳)

begin;

delete from public.run_notices where title = '🎄 크리스마스 이벤트';
insert into public.run_notices (title, lead, items, due, ends_at, is_published)
values (
  '🎄 크리스마스 이벤트',
  '멤버들이 크리스마스 옷으로 갈아입었어요!',
  array['크리스마스 의상을 입은 멤버들과 달려 보세요', '의상은 이벤트 기간에만 볼 수 있어요'],
  '기간: ~2026년 12월 25일 23시 59분',
  '2026-12-25 23:59:59+09',
  true
);

delete from public.run_assets where path like 'run/christmas/%';
insert into public.run_assets (name, path, ends_at, is_published)
select name, 'run/christmas/' || name || '.png', '2026-12-25 23:59:59+09', true
from (values
  ('jinwoo_run1'),
  ('jinwoo_run2'),
  ('jinwoo_run3'),
  ('jinwoo_jump'),
  ('jinwoo_slide'),
  ('jinwoo_gameover'),
  ('gito_run1'),
  ('gito_run2'),
  ('gito_run3'),
  ('gito_jump'),
  ('gito_slide'),
  ('gito_gameover'),
  ('beobyoung_run1'),
  ('beobyoung_run2'),
  ('beobyoung_run3'),
  ('beobyoung_jump'),
  ('beobyoung_slide'),
  ('beobyoung_gameover'),
  ('donghun_run1'),
  ('donghun_run2'),
  ('donghun_run3'),
  ('donghun_jump'),
  ('donghun_slide'),
  ('donghun_gameover'),
  ('jangdan_run1'),
  ('jangdan_run2'),
  ('jangdan_run3'),
  ('jangdan_jump'),
  ('jangdan_slide'),
  ('jangdan_gameover')
) as t(name);

-- 임시: 악기 든 모습(합류 카드, 피버 타임 안내, 모드 선택)은 크리스마스 run1을 같이 씀 (추가 업로드 없음)
-- 디자이너 그림을 받으면 run/christmas/멤버_play.png로 올리고 아래 path의 '_run1.png'를 '_play.png'로 바꿔 다시 실행
insert into public.run_assets (name, path, ends_at, is_published)
select 'play_' || m, 'run/christmas/' || m || '_run1.png', '2026-12-25 23:59:59+09', true
from unnest(array['jinwoo', 'gito', 'beobyoung', 'donghun', 'jangdan']) as m;

-- 눈 효과: 이미지가 아니라 켜기 표시 (path는 파일 없음, 아래 delete에 같이 걸리게 같은 폴더 이름)
insert into public.run_assets (name, path, ends_at, is_published)
values ('fx_snow', 'run/christmas/fx_snow', '2026-12-25 23:59:59+09', true);

-- 이벤트 브금: 모바일 게임 중 새 게임마다 아래 곡 중 weight 비율로 랜덤 (이름이 bgm_으로 시작하면 후보)
--   구석지기 산타 20%, 12월 31일 75%, 공부좀해라(기존 브금) 5%  (weight 20, 75, 5)
-- 파일은 오디오 전용 버킷 run-audio의 christmas/ 폴더 (supabase/run_audio_bucket.sql로 먼저 버킷 만들기)
-- bgm_default는 파일 없이 기본 브금을 후보에 넣는 표시 (path는 아무 글자)
-- weight 칸이 없으면 먼저 supabase/run_content.sql의 맨 아래 alter를 실행
delete from public.run_assets where name like 'bgm\_christmas\_%' or name = 'bgm_default';
insert into public.run_assets (name, path, weight, ends_at, is_published)
values
  ('bgm_christmas_nerdsanta', 'christmas/bgm_christmas_nerdsanta.m4a', 20, '2026-12-25 23:59:59+09', true),
  ('bgm_christmas_dec31', 'christmas/bgm_christmas_dec31.m4a', 75, '2026-12-25 23:59:59+09', true),
  ('bgm_default', 'default', 5, '2026-12-25 23:59:59+09', true);

commit;
