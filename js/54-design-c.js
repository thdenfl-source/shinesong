'use strict';
// ══════════════════════════════════════════════════════
// 디자인 C — ④ 아날로그 계기 질감 · ⑦ 첫 화면(꾸밈만 — 00-style.js) · ⑧ 설정 창 분류
//   ④ 둥근 아날로그 계기(25-b206panel.js — Bell · R22 · 팬더 판이 같이 쓴다) 위에 유리 반사 · 테두리 안쪽 그늘을 얹는다
//   ⑧ 설정(⚙ — 33-train4.js toggleSettings)을 '소리 · 음성 / 조종 / 화면 / 단위 / 연결 · 자료' 탭으로 · 빠진 설정을 더한다
//      (소리 크기 · 야간 모드 · 3D 화질 · 처음 안내 다시 보기 · 이 기종 창 배치 처음으로)
// ══════════════════════════════════════════════════════

// ── ④ 유리 · 그늘 ──
let dzGlassOn = true;
function _dzGlass(g, cx, cy, R) {
  if (!dzGlassOn || !g || !(R > 4)) return;
  g.save();
  g.beginPath(); g.arc(cx, cy, R * 0.94, 0, Math.PI * 2); g.clip();
  // 테두리 안쪽 그늘 — 판이 유리 아래 조금 들어가 보이게
  const sh = g.createRadialGradient(cx, cy, R * 0.70, cx, cy, R * 0.95);
  sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.38)');
  g.fillStyle = sh; g.fillRect(cx - R, cy - R, R * 2, R * 2);
  // 유리 반사 — 왼쪽 위에서 비스듬히
  const hl = g.createLinearGradient(cx - R * 0.8, cy - R * 0.9, cx + R * 0.3, cy + R * 0.2);
  hl.addColorStop(0, 'rgba(255,255,255,0.13)'); hl.addColorStop(0.45, 'rgba(255,255,255,0.04)'); hl.addColorStop(0.46, 'rgba(255,255,255,0)');
  g.fillStyle = hl; g.beginPath(); g.ellipse(cx - R * 0.18, cy - R * 0.32, R * 0.78, R * 0.52, -0.5, 0, Math.PI * 2); g.fill();
  g.restore();
  // 쇠테 — 가는 밝은 선(빛 받는 위쪽)
  g.save(); g.lineWidth = Math.max(1, R * 0.025);
  const rim = g.createLinearGradient(cx, cy - R, cx, cy + R); rim.addColorStop(0, 'rgba(190,198,206,0.55)'); rim.addColorStop(1, 'rgba(40,44,48,0.4)');
  g.strokeStyle = rim; g.beginPath(); g.arc(cx, cy, R * 1.0, 0, Math.PI * 2); g.stroke(); g.restore();
}
function _dzGlassWrap() {
  ['b206RoundGauge', 'b206DualGauge', 'b206Airspeed', 'b206Attitude', 'b206Altimeter', 'b206Clock', 'b206Vsi', 'b206Dg', 'b206Rmi'].forEach(n => {
    const f = window[n]; if (typeof f !== 'function' || f._dzg) return;
    const w = function (g, cx, cy, R) { const r = f.apply(this, arguments); try { _dzGlass(g, cx, cy, R); } catch (e) { _swallow(e); } return r; };
    w._dzg = true; window[n] = w;
  });
}

// ── ⑧ 설정 창 — 분류 탭 · 더한 설정 ──
const DZ_SET_CATS = [['sound', '🔊 소리 · 음성', /소리|음성|관제|말 빠르기|리드백|콜사인|RA 콜아웃|임무/], ['ctl', '🎮 조종', /STICK|조종 장치/],
  ['view', '🖥 화면', /야간|3D 화질|처음 안내|창 배치/], ['unit', '📏 단위', /단위/], ['data', '🔗 연결 · 자료', /모든 설정/]];
let dzSetCat = 'sound';
try { const v = localStorage.getItem('dzSetCat'); if (v && DZ_SET_CATS.some(c => c[0] === v)) dzSetCat = v; } catch (e) { _swallow(e); }
function dzSetTab(k) { dzSetCat = k; try { localStorage.setItem('dzSetCat', k); } catch (e) { _swallow(e); } dzSetDecorate(); }
function dzSetLayoutReset() {
  try { const ac = typeof AC_TYPE !== 'undefined' ? AC_TYPE : 'aw189'; localStorage.removeItem('layout:' + ac); localStorage.removeItem('splitMode'); localStorage.removeItem('triSplit'); localStorage.removeItem('quadSplit'); localStorage.removeItem('splitRatio'); } catch (e) { _swallow(e); }
  try { setSplitMode(3); uiToast('이 기종의 창 배치를 처음(3분할)으로 돌렸습니다', 'ok', 2200); } catch (e) { _swallow(e); }
}
function dzSetDecorate() {
  const w = document.getElementById('set-wrap'), box = w && w.querySelector('.set-box'); if (!box) return;
  // 더한 설정(한 번만)
  if (!box.querySelector('[data-dz-extra]')) {
    const q = document.getElementById('q3d-btn');
    const night = typeof nightMode !== 'undefined' && nightMode, vol = typeof sndVol !== 'undefined' ? sndVol : 100;
    const rows = `<div class="set-row" data-dz-extra><span>소리 크기</span><div><button class="sim-btn" data-act="sndVolStep" data-arg="[-10]">−</button><span class="set-sum">${vol}%</span><button class="sim-btn" data-act="sndVolStep" data-arg="[10]">+</button></div></div>
      <div class="set-row" data-dz-extra><span>야간 모드(모든 화면)</span><div><button class="sim-btn ${night ? 'on' : ''}" data-act="toggleNightMode">${night ? '켬' : '끔'}</button></div></div>
      <div class="set-row" data-dz-extra><span>3D 화질</span><div><button class="sim-btn" data-act="cycleMap3dQuality">${q ? q.textContent : '화질'}</button><span class="set-sum">누를 때마다 상 → 중 → 하 → 자동</span></div></div>
      <div class="set-row" data-dz-extra><span>계기 유리 반사</span><div><button class="sim-btn ${dzGlassOn ? 'on' : ''}" data-act="dzGlassToggle">${dzGlassOn ? '켬' : '끔'}</button></div></div>
      <div class="set-row" data-dz-extra><span>처음 안내</span><div><button class="sim-btn" data-act="tourStart">🧭 다시 보기</button></div></div>
      <div class="set-row" data-dz-extra><span>이 기종 창 배치</span><div><button class="sim-btn" data-act="dzSetLayoutReset">처음으로</button></div></div>`;
    const bar = box.querySelector('.set-bar'); bar.insertAdjacentHTML('afterend', rows);
  }
  // 탭 줄
  let tabs = box.querySelector('.dz-set-tabs');
  if (!tabs) {
    tabs = document.createElement('div'); tabs.className = 'dz-set-tabs'; tabs.setAttribute('role', 'tablist');
    tabs.innerHTML = DZ_SET_CATS.map(([k, t]) => `<button type="button" class="sim-btn" role="tab" data-act="dzSetTab" data-arg='["${k}"]' data-cat="${k}">${t}</button>`).join('');
    box.querySelector('.set-bar').insertAdjacentElement('afterend', tabs);
  }
  tabs.querySelectorAll('[data-cat]').forEach(b => { const on = b.dataset.cat === dzSetCat; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
  box.querySelectorAll('.set-row').forEach(r => {
    const lab = (r.querySelector('span') || {}).textContent || '';
    const cat = (DZ_SET_CATS.find(([, , re]) => re.test(lab)) || ['data'])[0];
    r.dataset.cat = cat; r.style.display = cat === dzSetCat ? '' : 'none';
  });
  const note = box.querySelector('.set-note'); if (note) note.style.display = dzSetCat === 'data' ? '' : 'none';
}
function dzGlassToggle() { dzGlassOn = !dzGlassOn; try { localStorage.setItem('dzGlass', dzGlassOn ? '1' : '0'); drawPFD(); } catch (e) { _swallow(e); } _dzSetRefresh(); }
try { dzGlassOn = localStorage.getItem('dzGlass') !== '0'; } catch (e) { _swallow(e); }
function _dzSetRefresh() { try { if (typeof _setRender === 'function' && document.getElementById('set-wrap') && document.getElementById('set-wrap').style.display === 'flex') _setRender(); } catch (e) { _swallow(e); } }
function _dzSetWrap() {
  if (typeof _setRender !== 'function' || _setRender._dz) return;
  const f = _setRender;
  const w = function () { const r = f.apply(this, arguments); try { dzSetDecorate(); } catch (e) { _swallow(e); } return r; };
  w._dz = true; window._setRender = w;
  // 설정 창 안의 소리 크기 · 야간 단추를 누르면 바로 다시 그린다
  ['sndVolStep', 'toggleNightMode', 'cycleMap3dQuality'].forEach(n => {
    const g = window[n]; if (typeof g !== 'function' || g._dzs) return;
    const h = function () { const r = g.apply(this, arguments); setTimeout(_dzSetRefresh, 30); return r; };
    h._dzs = true; window[n] = h;
    try { if (typeof APP_ACT !== 'undefined' && APP_ACT[n] === g) APP_ACT[n] = h; } catch (e) { _swallow(e); }
  });
}

try { appRegister({ dzSetTab, dzSetLayoutReset, dzGlassToggle }); } catch (e) { _swallow(e); }
// 설정 창에서 부르는 것 — 다른 파일이 단추에 걸어 두지 않은 이름도 이어 둔다(있으면)
try { const m = {}; ['toggleNightMode', 'sndVolStep', 'cycleMap3dQuality', 'tourStart'].forEach(n => { if (typeof window[n] === 'function' && !(typeof APP_ACT !== 'undefined' && APP_ACT[n])) m[n] = (...a) => window[n](...a); }); appRegister(m); } catch (e) { _swallow(e); }
(function dzcInit() {
  const go = () => {
    try { _dzGlassWrap(); } catch (e) { _swallow(e); }
    try { _dzSetWrap(); } catch (e) { _swallow(e); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
