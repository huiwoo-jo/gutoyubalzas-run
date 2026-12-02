// 효과음, 타이틀 브금 (assets/sounds)
// 효과음은 Web Audio: 처음에 한 번 받아 디코딩, 지연 없이 재생하고 겹쳐도 끊기지 않음
import { SFX_VOLUME, TITLE_BGM_VOLUME, TOUCH_BOOST, IS_TOUCH } from './config.js';

const SFX = ['jump', 'slide', 'gameover', 'eat', 'eat_uwek', 'hit', 'gamestart', 'bullet_warn', 'bullet_fire', 'intro_crew', 'join_jinwoo', 'join_gito', 'join_beobyoung', 'join_donghun', 'join_jangdan'];
const ONE_AT_A_TIME = new Set(['jump', 'slide', 'hit', 'gamestart', 'gameover', 'bullet_warn', 'bullet_fire']);   // 다시 나면 앞 소리 끊기

const url = name => `assets/sounds/${name}.m4a`;
// iOS: 게임 소리로 재생 (무음 모드, 낮은 음량 영향 줄이기, 지원하는 Safari만)
if (navigator.audioSession) navigator.audioSession.type = 'playback';

const ctx = new AudioContext();
const boost = IS_TOUCH ? TOUCH_BOOST : 1;
// 리미터: 소리를 키워도 겹칠 때 찢어지지 않게
const master = ctx.createDynamicsCompressor();
master.threshold.value = -3; master.knee.value = 0; master.ratio.value = 20; master.attack.value = 0.003; master.release.value = 0.1;
master.connect(ctx.destination);
const out = ctx.createGain();
out.gain.value = SFX_VOLUME * boost;
out.connect(master);

const buffers = {};   // 이름: 디코딩된 소리
const playing = {};   // 이름: 재생 중인 소리 (ONE_AT_A_TIME만)
SFX.forEach(name => fetch(url(name))
  .then(r => r.arrayBuffer())
  .then(b => ctx.decodeAudioData(b))
  .then(buf => { buffers[name] = buf; })
  .catch(err => console.warn('효과음을 불러오지 못했어요: ' + name, err)));

// 자동 재생 정책: 첫 입력 때 소리 켜기
const unlock = () => { if (ctx.state === 'suspended') ctx.resume(); };
addEventListener('pointerdown', unlock);
addEventListener('keydown', unlock);

export function playSfx(name) {
  const buf = buffers[name];
  if (!buf) return;   // 없는 효과음, 아직 불러오는 중
  if (ONE_AT_A_TIME.has(name)) stopSfx(name);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.connect(out);
  if (name === 'gameover') src.onended = () => { if (playing.gameover === src) playTitleBgm(); };   // 끝까지 들으면 타이틀 브금
  if (ONE_AT_A_TIME.has(name)) playing[name] = src;
  src.start();
}

export function stopSfx(name) {
  const src = playing[name];
  if (!src) return;
  delete playing[name];
  src.onended = null;
  src.stop();
}

// 타이틀 브금: Web Audio로 반복
const titleOut = ctx.createGain();
titleOut.gain.value = TITLE_BGM_VOLUME * boost;
titleOut.connect(master);
let titleBuf = null, titleSrc = null, titleAt = 0, titleOffset = 0, titleWanted = false;
let titleNew = true;       // 새로 시작이면 곡을 새로 고름 (stopTitleBgm 때 true, 멈췄다 이어서는 같은 곡)
const titleBufs = [];      // 고를 수 있는 곡 { buf, weight } (이벤트 곡이 없으면 title_bgm 하나)

// weight 비율로 곡 고르기 (불러온 곡끼리 계산, 못 불러온 곡은 빠짐)
function pickWeighted(list) {
  let r = Math.random() * list.reduce((sum, t) => sum + t.weight, 0);
  for (const t of list) { r -= t.weight; if (r < 0) return t.buf; }
  return list.at(-1).buf;
}

// src가 null이면 기본 곡(title_bgm)
const loadTitle = ({ src, weight }) => fetch(src ?? url('title_bgm'))
  .then(r => r.arrayBuffer())
  .then(b => ctx.decodeAudioData(b))
  .then(buf => { titleBufs.push({ buf, weight: weight > 0 ? weight : 1 }); if (titleWanted) playTitleBgm(); });

// tracks: DB 대기실 곡 [{ src, weight }] (assets.js), 없거나 모두 실패하면 기본 곡
export function loadTitleBgm(tracks) {
  Promise.allSettled(tracks.map(loadTitle)).then(results => {
    results.forEach((r, i) => { if (r.status === 'rejected') console.warn('대기실 브금을 불러오지 못했어요: ' + tracks[i].src, r.reason); });
    if (titleBufs.length) return;
    return loadTitle({ src: null }).catch(err => console.warn('타이틀 브금을 불러오지 못했어요', err));
  });
}

export function playTitleBgm() {
  titleWanted = true;
  if (titleSrc || !titleBufs.length) return;   // 재생 중, 아직 불러오는 중이면 끝나고 재생
  if (titleNew || !titleBuf) titleBuf = pickWeighted(titleBufs);   // 새로 시작은 weight 비율로 랜덤, 이어서는 같은 곡
  titleNew = false;
  unlock();
  titleSrc = ctx.createBufferSource();
  titleSrc.buffer = titleBuf;
  titleSrc.loop = true;
  titleSrc.connect(titleOut);
  titleSrc.start(0, titleOffset % titleBuf.duration);
  titleAt = ctx.currentTime;
}

// 게임 플레이 브금: Web Audio로 반복
const gameBgmOut = ctx.createGain();
gameBgmOut.gain.value = TITLE_BGM_VOLUME * boost;
gameBgmOut.connect(master);
let gameBgmBuf = null, gameBgmSrc = null, gameBgmAt = 0, gameBgmOffset = 0, gameBgmWanted = false;
let gameBgmNew = true;    // 새 게임이면 곡을 새로 고름 (stopGameBgm 때 true, 이어하기는 같은 곡)
const gameBgmBufs = [];   // 고를 수 있는 곡 { buf, weight } (새 게임마다 weight 비율로 랜덤, 이벤트 곡이 없으면 game_bgm 하나)

// src가 null이면 기본 곡(game_bgm)
const loadBgm = ({ src, weight }) => fetch(src ?? url('game_bgm'))
  .then(r => r.arrayBuffer())
  .then(b => ctx.decodeAudioData(b))
  .then(buf => { gameBgmBufs.push({ buf, weight: weight > 0 ? weight : 1 }); if (gameBgmWanted) playGameBgm(); });


// 터치 기기만 받음 (PC는 유튜브 브금). tracks: DB 이벤트 곡 [{ src, weight }] (assets.js), 모두 실패하면 기본 곡
export function loadGameBgm(tracks) {
  if (!IS_TOUCH) return;
  Promise.allSettled(tracks.map(loadBgm)).then(results => {
    results.forEach((r, i) => { if (r.status === 'rejected') console.warn('이벤트 브금을 불러오지 못했어요: ' + tracks[i].src, r.reason); });
    if (gameBgmBufs.length) return;
    return loadBgm({ src: null }).catch(err => console.warn('게임 브금을 불러오지 못했어요', err));
  });
}

let gameFade = 0;   // 진행 중인 페이드 아웃 (새로 재생하면 취소)
let gameRate = 1;   // 게임 브금 빠르기
export function playGameBgm() {
  gameBgmWanted = true;
  clearTimeout(gameFade);
  gameBgmOut.gain.cancelScheduledValues(ctx.currentTime);
  gameBgmOut.gain.setValueAtTime(TITLE_BGM_VOLUME * boost, ctx.currentTime);   // 페이드 아웃 뒤 음량 되돌리기
  if (gameBgmSrc || !gameBgmBufs.length) return;   // 재생 중, 아직 불러오는 중이면 끝나고 재생
  if (gameBgmNew || !gameBgmBuf) gameBgmBuf = pickWeighted(gameBgmBufs);   // 새 게임은 weight 비율로 랜덤, 이어하기는 같은 곡
  gameBgmNew = false;
  unlock();
  gameBgmSrc = ctx.createBufferSource();
  gameBgmSrc.buffer = gameBgmBuf;
  gameBgmSrc.loop = true;
  gameBgmSrc.playbackRate.value = gameRate;
  gameBgmSrc.connect(gameBgmOut);
  gameBgmSrc.start(0, gameBgmOffset % gameBgmBuf.duration);
  gameBgmAt = ctx.currentTime;
}

// 자동 재생 차단(소리 꺼진 상태)도 멈춘 것으로 봄
export const titleBgmPaused = () => !titleSrc || ctx.state !== 'running';

export function pauseTitleBgm() {
  titleWanted = false;
  if (!titleSrc) return;
  titleOffset += ctx.currentTime - titleAt;   // 일시정지한 위치 기억
  titleSrc.stop();
  titleSrc = null;
}

export function stopTitleBgm() {
  pauseTitleBgm();
  titleOffset = 0;
  titleNew = true;
}

export function pauseGameBgm() {
  gameBgmWanted = false;
  if (!gameBgmSrc) return;
  gameBgmOffset += ctx.currentTime - gameBgmAt;   // 일시정지한 위치 기억
  gameBgmSrc.stop();
  gameBgmSrc = null;
}

export function stopGameBgm() {
  pauseGameBgm();
  gameBgmOffset = 0;
  gameBgmNew = true;
}

// 게임 오버 직전: ms 동안 줄인 뒤 멈춤
export function fadeOutGameBgm(ms = 800) {
  gameBgmWanted = false;
  const t = ctx.currentTime;
  gameBgmOut.gain.cancelScheduledValues(t);
  gameBgmOut.gain.setValueAtTime(gameBgmOut.gain.value, t);
  gameBgmOut.gain.linearRampToValueAtTime(0, t + ms / 1000);
  clearTimeout(gameFade);
  gameFade = setTimeout(stopGameBgm, ms);
}

// 게임 브금 빠르기 (라운드, 피버 타임), 0.5초에 걸쳐 바꿈
export function setGameBgmRate(rate) {
  gameRate = rate;
  if (gameBgmSrc) gameBgmSrc.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.15);
}
