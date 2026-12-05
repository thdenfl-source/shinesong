'use strict';
// 검사 손잡이(최적화 15) — 앱 안에서는 부르지 않고 검사(tests/)에서만 부르는 함수들. 예전에는 앱 파일에 두었다(관리 24 ·
//   tests/test-hooks.json) — 사용자 기기에는 필요 없는 글이라 검사 쪽으로 옮겼다.
//   tests/run.mjs 가 모든 검사 창(브라우저 문맥)에 '먼저 읽는 글'(addInitScript)로 넣는다 — Playwright 가 함수로 감싸 돌리므로
//   tests/lib/env.mjs appHooksScript 가 맨 위 function 이름마다 window 에 붙인다(맨 위에는 function 만 둔다).
//   앱 파일보다 먼저 정의되지만 불릴 때(검사가 page.evaluate 로 부를 때) 앱의 맨 위 이름(let · const · 함수)을 그대로 본다(같은 전역 범위).
//   새 손잡이는 앱 파일이 아니라 여기에 둔다(파일 · 이름이 바뀌면 함께 고친다). 앱 함수와 이름이 겹치면 안 된다(check-globals 가 본다).

// ── js/00-aircraft.js ──
// 기종 전용 파일을 어떻게 읽었는지(효율 1 · 코드 위험)
function acLoadInfo() {
  return [...document.querySelectorAll('script[data-ac]')].map(s => ({ src: s.getAttribute('src'), ac: s.dataset.ac, st: s.dataset.acdone || '' }));
}

// ── js/00-style-c.js ──
// 기종 전용 꾸밈이 그 기종 것만 붙었는지(검사 infra8 · acmix4)
function appStyleTags() { return [..._appStyleAc]; }

// ── js/01b-state-nav.js ──
// 함정 TACAN 접근 단계 읽기
function shipNavPhase() { return _shipNavPhase; }

// ── js/04-map.js ──
// 지형 일꾼(Web Worker) 처리 수(효율 12)
function demWorkerStats() { return { on: !!_demW.w, off: _demW.off, done: _demW.n, waiting: _demW.wait.size }; }

// ── js/06-nav.js ──
// Flight Plan 지점 옮기기 — 끌어 옮기기와 같은 결과를 검사가 직접
function fpMoveWp(from, to) {
  const n = S.wps.length;
  if (!(from >= 0 && from < n && to >= 0 && to < n) || from === to) return false;
  const order = S.wps.map((_, i) => i);
  order.splice(to, 0, order.splice(from, 1)[0]);
  return fpReorder(order);
}

// ── js/07b-fcp.js ──
// PFD 소프트키 쪽 바로 가기
function pfdSkGo(m) {
  _skStack = m === 'TOP' ? [] : _skStack;
  skMenu = m; pfdSkRender(); _skArmIdle();
}

// ── js/12-joystick.js ──
// 조이스틱 읽기 멈춤 — 검사가 가짜 조종 장치를 끼운다
function joyStop() { if (_joyRaf != null) { cancelAnimationFrame(_joyRaf); _joyRaf = null; } joyReleaseAll(); }

// ── js/14b-simgnd.js ──
// 기종별 최대 상승률
function simClimbMax() { return simVsForTq(CLIMB_REF_TQ - tqRequired()); }

// ── js/16-sound.js ──
// 소리 자동 켜짐 여부
function sndAutoOn() {
  if (!sndOn) {
    sndOn = true;
    lsSet(SND_PREF, '1');
    updateSoundBtn();
  }
  sndStart();
  if (_snd && _snd.ctx.state === 'suspended') {
    const go = () => { document.removeEventListener('pointerdown', go, true); document.removeEventListener('keydown', go, true); if (sndOn) sndStart(); };
    document.addEventListener('pointerdown', go, true); document.addEventListener('keydown', go, true);
  }
}

// ── js/17-upper.js ──
// 오버헤드 스위치 덮개 열림 여부
function ovhdGuardOpen(id) { return !!_ovhdGuard[id]; }
// 콘솔 판 확대 여부
function consoleZoomed(key) { const C = OVHD_CONSOLES[key]; return C && C.zm ? (C.zm.p.nodeType === 1 ? 99 : C.plates.indexOf(C.zm.p)) : -1; }

// ── js/19-lower.js ──
// 블레이드 방빙 가열 중인지
function bdiHeating() { return bdiHeat().mr > 0; }

// ── js/25-b206panel.js ──
// Bell 206 유압 고장 넣기
function b206HydFail(on) { b206Hyd.fail = !!on; try { if (typeof fdrNote === 'function' && on) fdrNote('유압 고장(HYD PRESS)', 'err'); } catch (e) { /* 그만 */ } }

// ── js/26-b206radio.js ──
// Bell 206 송신 중인지
function b206TxOn() { return _b206Tx; }

// ── js/27-b206coll.js ──
// Bell 206 엔진 고장 넣기
function b206cEngFail(kind, on) {
  if (kind === 'gov') { b206c.govFail = on ? (on === 'LO' ? 'LO' : 'HI') : null; }
  else if (kind === 'chip') { b206c.chip = !!on; b206c.chipT = 0; }
  else if (kind === 'thStuck') b206c.thStuck = !!on;
  const nm = { gov: `거버너 고장(${b206c.govFail || ''})`, chip: 'ENG CHIP', thStuck: '스로틀 고착' }[kind];
  try { if (typeof fdrNote === 'function') fdrNote(`${nm} ${on ? '걸림' : '풀림'}`, on ? 'err' : ''); } catch (e) { _swallow(e); }
  if (on) _b206cToast(kind === 'gov' ? `거버너 고장(${b206c.govFail}) — GOV RPM INCR/DECR 로 NR 을 손으로 맞추십시오` : kind === 'chip' ? 'ENG CHIP — 가까운 곳에 내려앉으십시오' : '스로틀 고착 — 스로틀이 움직이지 않습니다', 'err');
  b206cRender();
}

// ── js/33-train4.js ──
// 바로 띄운 교통은 ENV 교통량에 더해진다 — 그만큼 교통량 칸을 넓혀 두어 지우지 않게
function _tfcEnvSync() { try { if (typeof env !== 'undefined') env.traffic = Math.max(env.traffic || 0, traffic.length); } catch (e) { _swallow(e); } }
// 계기 고장 넣기
function instFailSet(kind, on, val) {
  if (kind === 'asi') instFail.asi = on ? S.spd : null;
  else if (kind === 'alt') instFail.alt = on ? S.alt : null;
  else if (kind === 'vsi') instFail.vsi = on ? S.vs : null;
  else if (kind === 'ahrs') instFail.ahrs = on ? { pit: S.pit, bnk: S.bnk } : null;
  else if (kind === 'hdg') instFail.hdg = on ? (Number.isFinite(+val) ? +val : 25) : 0;
  try { fdrNote(`계기 고장 ${kind} ${on ? '걸림' : '풀림'}`, on ? 'err' : ''); } catch (e) { _swallow(e); }
}
// 교통(TCAS) 표적 넣기
function trafficAdd(o = {}) {
  const ac = o.ac === 'b206' ? 'b206' : 'kuh', id = ++_tfcSeq;
  if (o.pat) { const nr = _tfcNearRwy(); if (nr) { const t = _tfcPatOne(nr, ac, id, 0); t.byIos = true; traffic.push(t); _tfcEnvSync(); return t; } }
  const b = (+o.brg || 0) * D2R, r = Math.max(0.2, +o.nm || 3);
  const t = { id, ac, mode: 'rte', byIos: true, lat: S.lat + r * Math.cos(b) / 60, lon: S.lon + r * Math.sin(b) / 60 / Math.cos(S.lat * D2R),
              alt: Math.max(100, S.alt + (+o.rel || 0)), hdg: normA(+o.hdg || 0), spd: +o.spd || (ac === 'kuh' ? 130 : 105), vs: 0, bnk: 0, pit: -3, st: 'OT' };
  traffic.push(t); _tfcEnvSync(); return t;
}
// 교통 표적 지우기
function trafficClear() { for (let i = traffic.length - 1; i >= 0; i--) if (!traffic[i].remote) traffic.splice(i, 1); try { if (typeof env !== 'undefined') env.traffic = 0; } catch (e) { _swallow(e); } }

// ── js/34-infra.js ──
// 진단 이름표가 없는 읽힌 파일(진단 · 코드 묶음 2)
function diagLabelMissing() {
  return [...document.querySelectorAll('script[src]')].map(e => (e.getAttribute('src') || '').match(/js\/([^/?]+)\.js/)).filter(Boolean).map(m => m[1])
    .filter(k => !/^data$/.test(k) && !DIAG_FILE_LABEL[k]);
}

// ── js/36-kuhsys.js ──
// FADEC 고장 넣기
function fadecFault(n, f, on) {
  const e = fadec.e[n]; if (!e) return;
  e.fault = on ? f : null; e.faultAlt = _ks(() => S.alt, 0);
  try { fdrNote(`ENG${n} ${f} ${on ? '고장' : '풀림'}`, on ? 'err' : ''); } catch (er) { _swallow(er); }
}
// MFD 고장 넣기
function mfdFailSet(k, on) { mfdSys.fail[k] = !!on; if (on) { mfdSys.revDue = 8; mfdSys.revT = 0; } else mfdSys.recT = 17.5; }

// ── js/37-mission.js ──
// 레이더 전원 상태
function rdrPower(on) { rdr.pwr = !!on; if (rdr.pwr) rdr.warm = RDR_WARM_S; else { rdr.tx = false; rdr.warm = 0; } }

// ── js/37c-msn-light.js ──
// Vendor 화면 확대 배율 · 옮김 읽기(두 손가락 벌리기 · ＋ − 단추)
function msnZoomGet() { return { k: mz.k, tx: mz.tx, ty: mz.ty }; }

// ── js/37b-msnview.js ──
// 전탐석이 패널 안에 열렸는지
function msnInPanel() { return _msnInPanel; }

// ── js/38-mirror.js ──
// 미러로 연결된 창 목록
function mirrorList() { return [..._mirrors.values()].map(r => ({ k: r.k, host: r.host.id || r.host.className, src: r.src.id })); }

// ── js/49-arc210.js ──
// ARC-210 자체 시험(BIT) 결과 넣기
function arcSetBit(u, code) { if (arc[u] && ARC_BIT.includes(code)) { arc[u].bit = code; _arcSave(); arcRender(); } }

// ── js/62b-ka32con.js ──
// KA-32 콘솔 판 확대 여부
function kaConZoomed() { return KC_ZM.cur; }

// ── js/63-s92.js ──
// S-92 예비 계기 그리기(그림 비교)
function s92StbyDraw(c) {
  const g = c.getContext('2d'); if (!g) return;
  const W = c.width, H = c.height, k = Math.min(W, H) / 200;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#050607'; g.fillRect(0, 0, W, H);
  g.setTransform(k, 0, 0, k, (W - 200 * k) / 2, (H - 200 * k) / 2);
  _s92EsisPaint(g);
}

// ── js/63f-s92con-ped.js ──
// S-92 콘솔 판 확대 여부
function s92ConZoomed(hid) { const SH = S9_SHEETS[hid]; return SH ? SH.zm.cur : null; }

// ── js/59-tapzoom.js ──
// 판 확대(탭 확대) 여부
function tzkZoomed(id) { const w = document.getElementById(id); return !!(w && w._tzk); }
