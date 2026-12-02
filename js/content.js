// DB에서 관리하는 홈 화면 공지, 교체 이미지 (supabase/run_content.sql)
// 공개 여부, 기간은 DB(RLS)가 거름. 실패하면 빈 목록: 공지 없이, 기본 이미지로 진행
import { sb, storageUrl } from './supabase.js';

const TIMEOUT_MS = 3000;   // 응답이 늦으면 기다리지 않고 기본값으로

// failed: 서버가 오류(예: 없는 칸 요청)로 답했을 때 돌려줄 값. 시간 초과, 연결 실패는 다시 시도해 봐야 소용없어서 항상 []
const rows = async (path, failed = []) => {
  try {
    const res = await sb(path, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    return await res.json();
  } catch (err) {
    console.warn('DB 내용을 불러오지 못해 기본값으로 진행합니다.', err);
    return /^\d{3} /.test(err.message) ? failed : [];   // sb()의 오류 문구가 상태 번호로 시작하면 서버 오류
  }
};

export const fetchNotices = () => rows('run_notices?select=title,lead,items,due&order=sort,id');

// { urls: { 이미지 이름: 주소 }, weights: { 이름: 가중치 }, labels: { 이름: 곡 제목 }, credits: { 이름: { name, link } } }, 같은 이름은 뒤(starts_at이 늦은 것)가 덮어씀
export async function fetchAssetOverrides() {
  const order = '&order=starts_at.asc.nullsfirst,id';
  // weight, label, credit 칸이 아직 없는 DB(SQL 실행 전)는 오류라서, 있는 칸만으로 다시 조회 (이미지, 브금, 확률이 통째로 사라지지 않게)
  const columns = ['name,path,weight,label,credit_name,credit_link', 'name,path,weight,label', 'name,path,weight', 'name,path'];
  let list = null;
  for (const [i, cols] of columns.entries()) {
    list = await rows(`run_assets?select=${cols}${order}`, i < columns.length - 1 ? null : []);
    if (list) break;
  }
  // 브금(bgm_ 플레이, lobby_ 대기실)은 오디오 전용 버킷 run-audio, 나머지 이미지는 images (images는 이미지 형식만 허용)
  const isAudio = name => /^(bgm|lobby)_/.test(name);
  return {
    urls: Object.fromEntries(list.map(a => [a.name, isAudio(a.name) ? storageUrl(a.path, 'run-audio') : storageUrl(a.path)])),
    weights: Object.fromEntries(list.map(a => [a.name, a.weight > 0 ? a.weight : 1])),
    labels: Object.fromEntries(list.filter(a => a.label).map(a => [a.name, a.label])),
    credits: Object.fromEntries(list.filter(a => a.credit_name).map(a => [a.name, { name: a.credit_name, link: a.credit_link }])),
  };
}
