// 이미지 불러오기
// 불러온 이미지는 IMG[이름]으로 꺼내 사용
import { W, H, PANELS, CHAR_SCALE, MEMBERS, RUN_FRAMES, HEART_IMG, OBSTACLES, BULLET_WARNING, GAP, MAX_CREW_LENGTH } from './config.js';
import { fetchAssetOverrides } from './content.js';
import { loadGameBgm, loadTitleBgm } from './sfx.js';

export const IMG = {};
export let crewOffsets = MEMBERS.map((_, i) => i * GAP);   // 선두에서 i번째 멤버까지 거리 (불러온 의상 폭에 맞춤)
export let snow = false;     // 눈 효과: DB run_assets에 fx_snow가 있으면 (이미지 아님, 기간, 공개 설정 같이 적용)

const OVERRIDE_TIMEOUT_MS = 8000;   // 교체 이미지가 이보다 늦으면 기본 이미지

// [이름, 폴더, 키]: assets/폴더/이름.png를 IMG[키 또는 이름]으로
const assetList = [
  ...MEMBERS.flatMap(m => [
    ...Array.from({ length: RUN_FRAMES }, (_, i) => [`${m.id}_run${i + 1}`, `characters/${m.id}`]),
    [m.id + '_jump', `characters/${m.id}`],
    [m.id + '_gameover', `characters/${m.id}`],
    [m.id + '_slide', `characters/${m.id}`],
    [m.play, `characters/${m.id}`, 'play_' + m.id],   // 시작 화면 악기와 이름이 같아 키 분리
    [m.common, 'common'],
    ['uwek_' + m.id, 'uwek'],
  ]),
  ...Array.from({ length: PANELS }, (_, i) => ['bg_far' + (i + 1), 'backgrounds']),
  ['bg_ground', 'backgrounds'],
  [HEART_IMG, 'uwek'],
  ...Object.values(OBSTACLES).flat().map(o => [o.img, 'obstacles']),
  ['warning', 'common', BULLET_WARNING],
  ...['background', 'lamp', 'title', 'button'].map(n => [n, 'common']),
  ['note', 'common', 'note', 'svg'],   // 음표 (원래 크기 그대로)
];

function shrink(img, w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, 0, 0, w, h);
  return c;
}

// 그림이 있는 가로 범위 (그림 가운데 기준, drawMember가 가운데 맞춰 그림)
function spanX(canvas) {
  const { width: w, height: h } = canvas;
  const a = canvas.getContext('2d').getImageData(0, 0, w, h).data;
  let left = w, right = 0;
  for (let i = 3; i < a.length; i += 4) {
    if (a[i] > 127) { const x = (i >> 2) % w; left = Math.min(left, x); right = Math.max(right, x + 1); }
  }
  return { left: left - w / 2, right: right - w / 2 };
}

// 합류 순서(MEMBERS)로 앞뒤에 선 두 멤버가 달리거나 슬라이딩할 때 겹치지 않는 거리
function fitCrewOffsets() {
  const gaps = MEMBERS.slice(1).map((back, i) => Math.max(GAP, ...['_run1', '_slide'].map(
    pose => spanX(IMG[back.id + pose]).right - spanX(IMG[MEMBERS[i].id + pose]).left)));
  const scale = Math.min(1, MAX_CREW_LENGTH / gaps.reduce((sum, g) => sum + g, 0));
  return gaps.reduce((list, g) => [...list, list.at(-1) + g * scale], [0]);
}

// DB 교체 이미지(run_assets.name = IMG 키)가 있으면 그것부터, 실패하면 저장소 기본 이미지
export async function loadAssets(onBgmTitles = () => {}) {
  const { urls: overrides, weights, labels, credits } = await fetchAssetOverrides();
  snow = 'fx_snow' in overrides;
  // 이벤트 브금: 이름이 bgm_(플레이, 모바일), lobby_(대기실)로 시작하는 등록. 새로 시작할 때마다 weight 비율로 랜덤, 없으면 기본 곡
  // bgm_default, lobby_default는 파일 없이 기본 브금(game_bgm, title_bgm)을 후보에 넣는 표시, weight는 곡을 고르는 비율, label은 안내 문구에 쓰는 곡 제목
  const tracksOf = prefix => Object.keys(overrides).filter(name => name.startsWith(prefix))
    .map(name => ({ name, src: name === prefix + 'default' ? null : overrides[name], weight: weights[name] }));
  const titlesOf = tracks => tracks.filter(t => labels[t.name]).sort((a, b) => b.weight - a.weight).map(t => labels[t.name]);   // 확률이 높은 곡부터
  const play = tracksOf('bgm_'), lobby = tracksOf('lobby_');
  loadGameBgm(play);
  loadTitleBgm(lobby);
  // 크레딧: 곡 제목과 만든 사람이 둘 다 있는 곡만, 만든 사람(이름, 링크)이 같은 곡끼리 한 줄 (대기실 곡이 먼저)
  const groups = new Map();
  for (const [role, tracks] of [['lobby', lobby], ['play', play]]) {
    for (const t of [...tracks].sort((a, b) => b.weight - a.weight)) {
      const c = credits[t.name];
      if (!c || !labels[t.name]) continue;
      const key = `${c.name}|${c.link ?? ''}`;
      if (!groups.has(key)) groups.set(key, { ...c, lobby: [], play: [] });
      groups.get(key)[role].push(labels[t.name]);
    }
  }
  onBgmTitles({ play: titlesOf(play), lobby: titlesOf(lobby), credits: [...groups.values()] });
  await Promise.all(assetList.map(([n, dir, key = n, ext = 'png']) => new Promise((ok, fail) => {
    const fallback = `assets/${dir}/${n}.${ext}`;
    let src = overrides[key] || fallback;
    const img = new Image();
    let tries = 0, timer = 0;
    const useFallback = () => {
      clearTimeout(timer);
      console.warn(`교체 이미지를 불러오지 못해 기본 이미지를 씁니다: ${key}`);
      img.src = src = fallback;
    };
    img.onload = () => {
      clearTimeout(timer);
      if (ext === 'svg') {
        IMG[key] = img;
      } else if (dir.startsWith('characters/')) {
        IMG[key] = shrink(img, Math.round(img.width * CHAR_SCALE), Math.round(img.height * CHAR_SCALE));
      } else if (dir === 'obstacles') {
        IMG[key] = img;   // 원본 그대로 (그릴 때 OBSTACLES 크기로)
      } else if (dir === 'uwek') {
        IMG[key] = shrink(img, Math.round(img.width * 96 / img.height), 96);
      } else if (key === BULLET_WARNING) {
        IMG[key] = img;
      } else {
        IMG[key] = shrink(img, W, H);
      }
      ok();
    };
    img.onerror = () => {
      if (src !== fallback) return useFallback();
      if (++tries > 2) return fail(new Error('에셋을 불러오지 못했어요: ' + src));
      setTimeout(() => { img.src = src + '?retry=' + tries; }, 300 * tries);
    };
    if (src !== fallback) {
      img.crossOrigin = 'anonymous';   // 합류 카드가 픽셀을 읽음 (joincard.js)
      timer = setTimeout(useFallback, OVERRIDE_TIMEOUT_MS);
    }
    img.src = src;
  })));
  if (MEMBERS.some(m => overrides[m.id + '_run1'])) crewOffsets = fitCrewOffsets();   // 교체 의상일 때만
}
