# 천진우와 구토유발자들 RUN

천진우와 구토유발자들 멤버가 등장하는 도트 무한 달리기 웹 게임입니다.

## 실행

천진우와 구토유발자들 RUN을 실행할 수 있는 사이트입니다.

https://gutoyubalzas-run.vercel.app

## 설명서

천진우와 구토유발자들 RUN을 더 재미있게 즐길 수 있는 설정집입니다.

https://app.notion.com/p/RUN-41a3a2d82524803fa2f6f597ce87f2b2?source=copy_link

## 파일 구조

빌드 도구 없이 브라우저 기본 모듈(ES modules)로 나눠져 있습니다.

| 파일 | 역할 |
| --- | --- |
| `index.html` | 화면 뼈대 (캔버스, 이름 입력칸) |
| `css/style.css` | 스타일 |
| `js/config.js` | 설정 값 (속도, 점수, 배경 순서, 멤버) |
| `js/assets.js` | 이미지 불러오기 |
| `js/storage.js` | 랭킹 (서버), 마지막 이름 (브라우저) |
| `js/supabase.js` | Supabase 접속 (광고판, 랭킹 공용) |
| `js/game.js` | 게임 상태와 규칙 (물리, 합류·이탈, 장애물, 음표, 점수) |
| `js/render.js` | 화면 그리기 |
| `js/input.js` | 키보드 · 터치 조작, 이름 입력 |
| `js/bgm.js` | 브금 (유튜브 재생목록에서 랜덤 곡) |
| `js/sfx.js` | 효과음, 타이틀 브금 |
| `js/joincard.js` | 멤버 합류 카드 (악기 든 멤버, 왼쪽에서 슬라이드, 게임 화면 크기에 맞춰 축소) |
| `js/ads.js` | 빈 벽 광고판 (Mortals Log의 앞으로 있을 공연 · 구매 가능한 앨범) |
| `js/content.js` | DB에서 관리하는 홈 화면 공지, 교체 이미지 |
| `supabase/run_content.sql` | 공지, 교체 이미지 테이블 |
| `supabase/events/` | 이벤트별 등록 SQL (`christmas.sql`), 업로드할 이미지는 git에서 뺀 `supabase/upload/` |
| `js/main.js` | 시작점 (로딩, 게임 루프) |
| `assets/characters/멤버/` | 멤버별 달리기(`멤버_run1~3`), 점프(`멤버_jump`), 슬라이딩(`멤버_slide`), 게임 오버(`멤버_gameover`), 악기 든 모습(`멤버_악기`, 합류 카드) |
| `assets/backgrounds/` | 배경 패널(`bg_far1~11`) · 바닥(`bg_ground`) |
| `assets/common/` | 시작 화면 (배경, 조명, 로고, START 버튼, 멤버 악기), 피버 타임 무대, 음표(`note.svg`), 총알 발사 경고(`warning`) |
| `assets/icons/` | 버튼 아이콘 (흰색 도트 svg: `rank`, `instagram`, `help`, `home`, `info`, `pause`, `slide`, `jump`, 누른 상태 `slide_on`, `jump_on`, `rotate_phone`), 파비콘(`favicon`, `apple-touch-icon`: 기본 우웩이), 파일만 바꾸면 교체 |
| `assets/obstacles/` | 장애물 이미지 (`rainbow_uwek`: 천장 무지개 우웩이, `burning_trash`: 바닥 타는 쓰레기, `mold_meat`: 바닥 곰팡이 고기, `bullet`: 날아오는 총알) |
| `assets/sounds/` | 타이틀 브금(`title_bgm`: '아이스크림' 8bit 편곡 버전), 플레이 브금(`game_bgm`: '이번 방학엔 공부 좀 해라' 8bit 편곡 버전) 효과음(`intro_crew`: 5인 달리기 등장, `gamestart`: 출발, `jump`, `slide`, `eat`, `eat_uwek`: 우웩이(하트) 먹기, `hit`, `bullet_warn`: 총알 발사 예고, `bullet_fire`: 총알 발사, `join_멤버`, `gameover`) |
| `assets/uwek/` | 우웩이 (`uwek_멤버`: 진행 바 아이콘, `uwek_jinwoo`: 하트) |

## 공지, 이미지 바꾸기

코드 수정, 배포 없이 Supabase 대시보드에서 바꿉니다. 처음 한 번 `supabase/run_content.sql`을 SQL Editor에서 실행합니다.
바꾼 내용은 게임을 새로 열면 반영됩니다.

- `is_published`를 켜야 보입니다.
- `starts_at`, `ends_at`은 비우면 제한이 없고, 한국 시간은 `2026-12-24 00:00:00+09`처럼 `+09`를 붙여 입력합니다.

### 공지 (`run_notices`)

한 줄이 카드 하나입니다. `title`(필수), `lead`(굵은 첫 문장), `items`(목록), `due`(기간 안내 문구), `sort`(작은 수가 먼저)를 입력합니다.
`due`는 글자일 뿐이라, 자동으로 내리려면 `ends_at`도 입력합니다. 보일 공지가 없으면 창을 띄우지 않습니다.

```sql
insert into run_notices (title, lead, items, due, ends_at, is_published)
values ('🎄 크리스마스 이벤트', '산타 옷을 입었어요', array['첫 번째 안내', '두 번째 안내'],
        '기간: ~12월 25일', '2026-12-25 23:59:59+09', true);
```

### 이미지 (`run_assets`)

1. Storage `images` 버킷의 `run/` 폴더에 PNG를 올립니다. 수정판은 같은 이름으로 대체합니다 (브라우저, CDN 캐시 때문에 한동안 예전 그림이 보일 수 있습니다).
2. `name`에 바꿀 이미지 이름, `path`에 버킷 안 경로(`run/xmas/jinwoo_run1.png`)를 입력합니다.

기간이 끝나면 저장소의 기본 이미지로 돌아갑니다. 같은 `name`이 겹치면 `starts_at`이 가장 늦은 것을 씁니다.
불러오지 못한 이미지는 기본 이미지로 대신합니다.
**캐릭터, 장애물, 시작 화면 그림은 원본과 같은 픽셀 크기, 같은 위치로 그려야 합니다** (발 위치, 충돌 범위, START 버튼 영역은 `js/config.js`에 고정).

| 이미지 | `name` |
|---|---|
| 캐릭터 (`멤버`: `jinwoo`, `gito`, `beobyoung`, `donghun`, `jangdan`) | `멤버_run1`~`멤버_run3`, `멤버_jump`, `멤버_slide`, `멤버_gameover` |
| 합류 카드의 악기 든 모습 | `play_멤버` |
| 시작 화면 악기 | `jinwoo_mike`, `gito_guitar`, `beobyoung_guitar`, `donghun_guitar`, `jangdan_drum` |
| 시작 화면 | `background`, `lamp`, `title`, `button` |
| 배경, 바닥 | `bg_far1`~`bg_far11`, `bg_ground` |
| 장애물 | `rainbow_uwek`, `burning_trash`, `mold_meat`, `bullet`, `bullet_warning` |
| 우웩이, 음표 | `uwek_멤버`, `uwek_default`, `note` |

버튼 아이콘, 파비콘, 효과음, 음악은 DB로 바꾸지 않습니다.

- **눈 효과:** `run_assets`에 `name`이 `fx_snow`인 줄을 등록하면 픽셀 눈이 내립니다 (이미지 파일 없음, `path`는 아무 글자, 기간과 공개 설정은 이미지와 같음).
- **이벤트 브금 (모바일):** `run_assets`에 `name`이 `bgm_`으로 시작하는 줄을 등록하면 모바일 게임 중 브금 후보가 되고, 새 게임을 시작할 때마다 후보 중 하나를 `weight` 비율대로 랜덤으로 틀어요 (20, 75, 5로 적으면 20%, 75%, 5%). 기본 브금을 후보에 넣으려면 `name`이 `bgm_default`인 줄을 등록해요 (파일 없음). `label`에 곡 제목을 적으면 모바일 가로 안내와 만든 사람들 창의 음악 안내에 확률이 높은 곡부터 들어가요. `weight`, `label`, `credit_name`, `credit_link` 칸은 `supabase/run_content.sql` 맨 아래 `alter`로 추가해요. 이어하기는 같은 곡이에요. `path`는 오디오 전용 버킷 `run-audio`의 `.m4a` 파일이에요 (`images` 버킷은 이미지 형식만 받아서 `supabase/run_audio_bucket.sql`로 따로 만들어요).  후보가 없거나 불러오지 못하면 기본 브금이에요. PC는 유튜브 브금이라 바뀌지 않아요. WAV는 용량이 커서 m4a(AAC, 48kHz 스테레오, 약 160kbps)로 변환해 올려요 (맥: `afconvert -f m4af -d aac -b 160000 -q 127 입력.wav 출력.m4a`).
- **이벤트 대기실 브금 (PC, 모바일 모두):** 같은 방식으로 `name`이 `lobby_`로 시작하는 줄을 등록하면 대기실(첫 화면, 게임 오버 뒤) 브금 후보가 되고, 대기실로 돌아올 때마다 `weight` 비율대로 랜덤으로 틀어요. 기본 대기실 브금을 후보에 넣으려면 `name`이 `lobby_default`인 줄을 등록해요 (파일 없음, 없으면 새 곡만 나와요). 파일은 `run-audio` 버킷에 올려요.
- **이벤트 곡 크레딧:** `credit_name`(만든 사람 이름), `credit_link`(`https://`로 시작하는 주소, 인스타그램이면 `@아이디`로 보여요)를 적으면 만든 사람들 창의 제작진 줄이 **그 이벤트에서 쓰는 곡을 만든 사람별로** 바뀌고, 효과음 줄이 따로 나와요. 곡을 만든 사람이 같으면 한 줄에 모여요. `credit_name`을 비우면 그 곡은 크레딧에 안 나와요. 이벤트에서 쓰는 곡은 기본 곡(`bgm_default`, `lobby_default`)까지 모두 등록해요. 이벤트가 끝나면 원래 줄로 돌아와요.
- **곡 제목 안내:** `label`에 적은 제목은 `bgm_`(플레이)는 모바일 가로 안내와 만든 사람들 창의 `게임 중 음악`에, `lobby_`(대기실)는 `대기 중 음악`에 확률이 높은 곡부터 들어가요. 제작진 줄(`대기실 - 브금 …`)은 바뀌지 않아요.
- **멤버 간격:** 달리기 그림을 교체하면 앞뒤 멤버가 달리거나 슬라이딩할 때 겹치지 않도록 두 명씩 간격을 계산하고, 기본 그림으로 돌아가면 원래 간격이 됩니다.

## 조작

| 동작 | 키보드 | 터치 |
| --- | --- | --- |
| 시작 | START 버튼 클릭 | START 버튼 탭 |
| 점프 | Space / ↑ | JUMP 버튼 (오른쪽 아래) 또는 화면 오른쪽 탭 |
| 슬라이딩 | ↓ 누르고 있기 | SLIDE 버튼 (왼쪽 아래) 또는 화면 왼쪽 누르고 있기 |
| 자동 플레이 (테스트용) | A | `?auto` 주소 |
| 랭킹 이름 등록 (게임 오버 후) | 이름 입력 후 등록 버튼 (취소 버튼: 건너뛰기) | 같음 |

- **휴대폰, 태블릿** (터치 기기): 처음에 가로로 돌리라는 안내가 전체 화면으로 뜨고, 누르면 시작 화면으로 넘어갑니다. 지원하는 브라우저(안드로이드 크롬 등)는 이때 전체 화면, 가로 고정을 시도합니다 (iOS는 지원 안 함).
- 플레이 중에는 흰색 SLIDE, JUMP 버튼이 나오고, 세로로 돌리면 일시정지됩니다.

## 규칙

- **모으기**: 천진우로 시작해 배경의 멤버 스티커 패널이 나올 때마다 멤버가 합류합니다 (기토 → 법영이 → 양동훈 → 리장단).
- **피버 타임**: 5명이 모인 뒤 무대(시작 화면 배경)로 바뀌어 조명이 번쩍이고, 장애물 없이 음표가 쏟아집니다 (음표 점수 ×2).
- 피버가 끝나면 천진우 혼자부터 다시 모읍니다 (ROUND 2, 3 …). 속도는 계속 빨라집니다.
- **하트**: 3개로 시작해 부딪힐 때마다 1개씩 줄고, 0개면 게임 오버입니다. 길에 떠 있는 하트(우웩이)를 먹으면 1개 회복합니다 (최대 3개).
- 점수 = 달린 거리 + 장애물 회피 + 아슬아슬 회피 + 음표, 모두 함께 달리는 멤버 수만큼 배율이 붙습니다.
- 게임 오버 후 이름을 입력하면 랭킹에 등록되고 몇 위인지 알려 줍니다 (화면에는 상위 5명). 기록은 Mortals Log Supabase의 `run_rankings` 테이블에 저장되며, 자동 플레이 기록은 저장되지 않습니다.
- 랭킹 테이블은 `supabase/run_rankings.sql`을 Supabase SQL Editor에서 한 번 실행해 만듭니다 (누구나 읽기, 추가만 가능).
- 기록마다 점수와 함께 라운드, 거리, 음표 수, 날짜를 저장하고, 시작 화면의 트로피 버튼에서 오늘, 전체, 내 기록을 볼 수 있습니다. 내 기록은 브라우저마다 만든 무작위 ID로 모읍니다 (개인정보 아님, 다른 브라우저나 기기 기록은 따로). 저장 항목은 이름 입력칸, 랭킹 창, 만든 사람들 창의 '기록 저장 안내'에서 볼 수 있습니다.
- 플레이 중 왼쪽 위에 전체 1위(`BEST`)와 내 최고 기록(`MY`)이 함께 나옵니다.
- 게임 중 다른 창을 누르거나 탭을 바꾸면 일시정지되고, Space 또는 클릭으로 다시 시작합니다.

## 브금

시작할 때마다 유튜브 재생목록에서 랜덤으로 한 곡을 틀고, 게임 오버 화면에 이번 판 곡 제목을 보여 줍니다.

- `js/config.js`의 `BGM_PLAYLIST`에 재생목록 ID(주소의 `list=` 뒤 값)를 넣습니다. 채널 전체 영상을 쓰려면 채널 ID(`UC…`)의 앞 두 글자를 `UU`로 바꿔 넣습니다.
- 유튜브 정책상 플레이어는 숨기지 않고 화면 오른쪽 위에 200×200으로 보여 줍니다.
- 휴대폰, 태블릿(터치 기기)은 화면이 작아 플레이어가 게임을 가리므로, 유튜브 대신 게임 중에도 브금('이번 방학엔 공부 좀 해라' 8bit 편곡 버전)을 반복 재생합니다.
- 퍼가기가 막힌 영상은 건너뛰고, 인터넷이 없으면 브금 없이 진행됩니다. 유튜브 광고가 나올 수 있습니다.
- 시작 화면, 게임 오버 화면(효과음이 끝난 뒤)에는 타이틀 브금(`assets/sounds`)이 나옵니다. 브라우저가 자동 재생을 막으면 START 외의 곳을 누르면 타이틀 브금이 나옵니다.
- 점프, 슬라이딩, 음표 먹기, 멤버 합류, 게임 오버 효과음이 나옵니다. 크기는 `SFX_VOLUME`, `TITLE_BGM_VOLUME`으로 조절합니다.

## 광고판

빈 벽 패널(`bg_far1`)마다 광고판이 붙고, Mortals Log(Supabase)의 **앞으로 있을 공연**과 **구매 링크가 있는 앨범** 중 하나가 랜덤으로 나옵니다. 게임 오버 화면에는 가까운 공연 3개까지 버튼이 나오고, 예매 링크가 있으면 예매 페이지로, 매진이거나 링크가 없으면 Mortals Log 공연 정보로 연결됩니다. 주소·키 설정은 아래 '키 설정'을 보세요. 키가 없거나 불러오지 못하면 광고판 없이 게임만 진행됩니다.

## 키 설정

광고판용 Supabase 주소·키는 코드에 넣지 않고 환경 변수로 관리합니다. 브라우저가 읽는 `js/env.js`로 바뀌며, 이 파일은 git에 올리지 않습니다.

| 이름 | 값 |
| --- | --- |
| `SUPABASE_URL` | Mortals Log Supabase 프로젝트 주소 |
| `SUPABASE_KEY` | **publishable(anon) 키만** (service_role 키 금지) |

- **로컬**: 프로젝트 폴더의 `.env.local`에 위 두 값을 적고 `python3 serve.py`로 실행하면, 서버가 `/js/env.js`를 그때그때 만들어 줍니다.
- **배포**: 배포 서비스의 환경 변수에 위 두 값을 넣고, 빌드 명령을 `python3 serve.py build`로 지정합니다. 이 명령이 `js/env.js` 파일을 만들고, 그 뒤 프로젝트 폴더를 그대로 정적 사이트로 올리면 됩니다. 환경 변수가 `.env.local`보다 우선합니다.
- **Vercel**: `vercel.json`에 빌드 명령과 출력 폴더가 들어 있어, 저장소를 가져온 뒤 Settings > Environment Variables에 `SUPABASE_URL`, `SUPABASE_KEY`만 넣으면 됩니다. `main`에 올라가면 자동으로 배포됩니다.

## 설정 값

`js/config.js`에서 속도(`SPEED`, `SPEED_UP`, `MAX_SPEED`), 배경 순서(`PANEL_ORDER`), 점수(`NOTE_SCORE` 등)를 바꿀 수 있습니다.

## 테스트

주소에 `?debug`를 붙이면 브라우저 콘솔에서 `window.game.state`로 게임 상태를 보고 바꿀 수 있습니다. (예: `game.state.dist = 9000`으로 기토 합류 구간으로 이동)

## 만든 사람들

천진우와 구토유발자들을 응원하는 팬들이 만든 비공식 게임입니다. 캐릭터와 음악의 권리는 각 권리자에게 있습니다.
시작 화면 오른쪽 위의 `i` 버튼(게임 오버 화면에도 있음)에서 볼 수 있습니다. 그 옆에는 `?` 플레이 방법, 인스타그램(@gutoyubalzas) 바로가기, 트로피(랭킹)가 있습니다.

| 역할 | 이름 |
| --- | --- |
| 출연 | 천진우와 구토유발자들 ([@gutoyubalzas](https://www.instagram.com/gutoyubalzas/)): 천진우 [@1000_jinwoo](https://www.instagram.com/1000_jinwoo/), 기토 [@_guitae](https://www.instagram.com/_guitae/), 법영이 [@beob_young](https://www.instagram.com/beob_young/), 양동훈 [@yadohoo](https://www.instagram.com/yadohoo/), 리장단 [@leejangdan](https://www.instagram.com/leejangdan/) |
| 게임 개발 | 눈사람 ([카카오톡 오픈채팅](https://open.kakao.com/o/sButobqi)) |
| '아이스크림', '이번 방학엔 공부 좀 해라' 8bit 편곡 / 효과음 | 권주부 ([@hj.gwon.kr](https://www.instagram.com/hj.gwon.kr/))|
| 캐릭터, 그래픽 디자인 | 광순 ([@_gwangsun](https://www.instagram.com/_gwangsun/)) |
| 대기 중 음악 | '아이스크림' 8bit 편곡 버전 |
| 게임 중 음악 | PC: 천진우의 곡을 유튜브에서 랜덤 재생 / 모바일, 태블릿: '이번 방학엔 공부 좀 해라' 8bit 편곡 버전 |
