// DB에서 관리하는 홈 화면 공지, 교체 이미지 (supabase/run_content.sql)
// 공개 여부, 기간은 DB(RLS)가 거름. 실패하면 빈 목록: 공지 없이, 기본 이미지로 진행
import { sb, storageUrl } from './supabase.js';

const TIMEOUT_MS = 3000;   // 응답이 늦으면 기다리지 않고 기본값으로

const rows = async path => {
  try {
    const res = await sb(path, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    return await res.json();
  } catch (err) {
    console.warn('DB 내용을 불러오지 못해 기본값으로 진행합니다.', err);
    return [];
  }
};

export const fetchNotices = () => rows('run_notices?select=title,lead,items,due&order=sort,id');

// { 이미지 이름: 주소 }, 같은 이름은 뒤(starts_at이 늦은 것)가 덮어씀
export async function fetchAssetOverrides() {
  const list = await rows('run_assets?select=name,path&order=starts_at.asc.nullsfirst,id');
  // 브금(bgm_)은 오디오 전용 버킷 run-audio, 나머지 이미지는 images (images는 이미지 형식만 허용)
  return Object.fromEntries(list.map(a => [a.name, a.name.startsWith('bgm_') ? storageUrl(a.path, 'run-audio') : storageUrl(a.path)]));
}
