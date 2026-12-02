-- 홈 화면 공지, 교체 이미지 (Supabase SQL Editor에서 한 번 실행)
-- 게임은 읽기만 (공개 + 기간 안인 것만 보임), 추가, 수정, 삭제는 대시보드에서
-- 시각은 한국 시간이면 +09를 붙여 입력: 2026-12-24 00:00:00+09 (비우면 제한 없음)

-- 공지: 한 줄이 카드 하나, 글자만 표시 (HTML은 그대로 글자로 보임)
create table if not exists public.run_notices (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 1 and 40),
  lead text,                              -- 굵은 첫 문장
  items text[] not null default '{}',     -- 목록 한 줄씩
  due text,                               -- 기간 안내 문구 (자동 숨김은 ends_at)
  starts_at timestamptz,
  ends_at timestamptz,
  sort integer not null default 0,        -- 작은 수가 먼저
  is_published boolean not null default false,
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);

-- 교체 이미지: name은 게임 이미지 이름 (README의 '공지, 이미지 바꾸기'), path는 images 버킷 안 경로
-- 같은 name이 여러 개면 starts_at이 가장 늦은 것 (상시 교체 위에 이벤트 교체)
create table if not exists public.run_assets (
  id bigint generated always as identity primary key,
  name text not null,
  path text not null,                     -- 예: run/xmas/jinwoo_run1.png
  starts_at timestamptz,
  ends_at timestamptz,
  is_published boolean not null default false,
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);

alter table public.run_notices enable row level security;
alter table public.run_assets enable row level security;

drop policy if exists "run_notices read" on public.run_notices;
create policy "run_notices read" on public.run_notices for select to anon, authenticated
  using (is_published and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()));

drop policy if exists "run_assets read" on public.run_assets;
create policy "run_assets read" on public.run_assets for select to anon, authenticated
  using (is_published and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()));

grant select on public.run_notices, public.run_assets to anon, authenticated;

-- 브금 확률: 같은 때 공개된 bgm_ 후보끼리 weight 비율대로 고름 (20, 75, 5면 20%, 75%, 5%)
-- 이미 만든 테이블에도 적용됨 (여러 번 실행해도 같음), 이 칸이 없어도 게임은 같은 확률로 동작
alter table public.run_assets add column if not exists weight integer not null default 1 check (weight > 0);

-- 브금 제목: 모바일 가로 안내, 만든 사람들 창의 음악 안내에 확률이 높은 곡부터 '제목'으로 들어감 (비우면 안내는 그대로)
alter table public.run_assets add column if not exists label text;

-- 브금 만든 사람: 만든 사람들 창의 제작진 줄에 곡을 만든 사람별로 묶여 나옴 (credit_name이 비면 그 곡은 크레딧 줄에 안 나옴)
-- credit_link는 https://로 시작하는 주소만 링크가 됨 (인스타그램 주소면 @아이디로 표시)
alter table public.run_assets add column if not exists credit_name text;
alter table public.run_assets add column if not exists credit_link text;
