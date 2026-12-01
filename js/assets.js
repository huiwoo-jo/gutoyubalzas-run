// 이미지 불러오기
// 불러온 이미지는 IMG[이름]으로 꺼내 사용
import { W, H, PANELS, CHAR_SCALE, MEMBERS, RUN_FRAMES, HEART_IMG, OBSTACLES, BULLET_WARNING } from './config.js';
import { fetchAssetOverrides } from './content.js';

export const IMG = {};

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

// DB 교체 이미지(run_assets.name = IMG 키)가 있으면 그것부터, 실패하면 저장소 기본 이미지
export async function loadAssets() {
  const overrides = await fetchAssetOverrides();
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
}
