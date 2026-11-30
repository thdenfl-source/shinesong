'use strict';
// ══════════════════════════════════════════════════════
// 휴대폰 · 태블릿(손가락) — ⑬ 세로 화면 최적화
//   ① 계기판(PFD 창 — 흰수리 PFD · 팬더 · Bell · R22 · CN-235 아날로그 판)을 두 손가락으로 벌려 크게(최대 4배) ·
//      크게 본 채 한 손가락으로 끌어 옮긴다 · 두 번 톡 치면 원래대로. 단추 누르기는 확대한 채로도 그대로 된다
//      (누른 자리를 화면 좌표로 셈하므로 — 48-panther.js pantherPanelHit 등).
//   ② 손가락으로 쓰는 기기는 콘솔 · 무전기 · 오버헤드 단추를 크게(00-style.js @media (pointer: coarse)).
//   ③ 좁은 세로 화면(폭 600px 아래)을 처음 열면 2분할(위 PFD · 아래 지도)로 — 3분할은 창마다 너무 좁다.
// ══════════════════════════════════════════════════════
const TZ = { k: 1, x: 0, y: 0, max: 4 };
let _tzG = null, _tzTap = 0;
function _tzEl() { return document.getElementById('pfd'); }
function tzApply() {
  const c = _tzEl(); if (!c) return;
  const w = c.clientWidth, h = c.clientHeight;
  // 판 밖으로 나가지 않게 가둔다
  TZ.x = Math.min(0, Math.max(w - w * TZ.k, TZ.x)); TZ.y = Math.min(0, Math.max(h - h * TZ.k, TZ.y));
  const t = TZ.k > 1.001 ? `translate(${TZ.x.toFixed(1)}px, ${TZ.y.toFixed(1)}px) scale(${TZ.k.toFixed(3)})` : '';
  if (c.style.transform !== t) { c.style.transformOrigin = '0 0'; c.style.transform = t; }
  const wrap = c.parentElement; if (wrap) wrap.classList.toggle('tz-on', TZ.k > 1.001);
}
function tzReset() { TZ.k = 1; TZ.x = 0; TZ.y = 0; tzApply(); }
// 화면 좌표 (cx, cy) 를 붙박고 배율을 k 로
function tzZoomAt(k, cx, cy) {
  const c = _tzEl(); if (!c) return;
  const r = c.parentElement.getBoundingClientRect(), px = cx - r.left, py = cy - r.top;
  const nk = Math.max(1, Math.min(TZ.max, k));
  TZ.x = px - (px - TZ.x) * nk / TZ.k; TZ.y = py - (py - TZ.y) * nk / TZ.k; TZ.k = nk;
  tzApply();
}
function _tzMount() {
  const c = _tzEl(); if (!c || c._tz) return;
  c._tz = true;
  const host = c.parentElement; if (host) host.style.overflow = 'hidden';
  const d = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  const mid = (a, b) => [(a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2];
  c.addEventListener('touchstart', e => {
    if (e.touches.length === 2) {
      const [mx, my] = mid(e.touches[0], e.touches[1]);
      _tzG = { mode: 'pinch', d0: d(e.touches[0], e.touches[1]), k0: TZ.k, mx, my };
      e.preventDefault(); e.stopPropagation();
    } else if (e.touches.length === 1 && TZ.k > 1.001) {
      _tzG = { mode: 'pan', x0: e.touches[0].clientX, y0: e.touches[0].clientY, tx: TZ.x, ty: TZ.y, moved: false };
    }
    // 두 번 톡 — 원래대로
    if (e.touches.length === 1) { const now = performance.now(); if (now - _tzTap < 300 && TZ.k > 1.001) { tzReset(); e.preventDefault(); _tzG = null; } _tzTap = now; }
  }, { passive: false, capture: true });
  c.addEventListener('touchmove', e => {
    if (!_tzG) return;
    if (_tzG.mode === 'pinch' && e.touches.length >= 2) {
      const [mx, my] = mid(e.touches[0], e.touches[1]);
      const k = _tzG.k0 * d(e.touches[0], e.touches[1]) / Math.max(1, _tzG.d0);
      tzZoomAt(k, mx, my);
      // 두 손가락을 함께 끌면 옮긴다
      TZ.x += mx - _tzG.mx; TZ.y += my - _tzG.my; _tzG.mx = mx; _tzG.my = my; tzApply();
      e.preventDefault(); e.stopPropagation();
    } else if (_tzG.mode === 'pan' && e.touches.length === 1) {
      const dx = e.touches[0].clientX - _tzG.x0, dy = e.touches[0].clientY - _tzG.y0;
      if (Math.hypot(dx, dy) > 8) _tzG.moved = true;
      if (_tzG.moved) { TZ.x = _tzG.tx + dx; TZ.y = _tzG.ty + dy; tzApply(); e.preventDefault(); e.stopPropagation(); }
    }
  }, { passive: false, capture: true });
  const end = e => {
    if (!_tzG) return;
    // 끌어 옮긴 손은 누르기가 아니다(판의 단추가 눌리지 않게)
    if ((_tzG.mode === 'pan' && _tzG.moved) || _tzG.mode === 'pinch') { e.stopPropagation(); if (e.cancelable) e.preventDefault(); }
    if (!e.touches || e.touches.length === 0) _tzG = null;
  };
  c.addEventListener('touchend', end, { passive: false, capture: true });
  c.addEventListener('touchcancel', end, { passive: false, capture: true });
  // 창 크기가 바뀌면(돌리기 · 분할) 원래대로
  window.addEventListener('resize', () => { if (TZ.k > 1.001) tzReset(); });
}
// 좁은 세로 화면 — 처음이면 2분할
function _tzPhoneLayout() {
  try {
    const ac = typeof AC_TYPE !== 'undefined' ? AC_TYPE : 'aw189';
    if (localStorage.getItem('splitMode') || localStorage.getItem('layout:' + ac)) return false;
    if (/[?&]ios=1\b/.test(location.search)) return false;
    if (!(window.innerWidth < 600 && window.innerHeight > window.innerWidth)) return false;
    if (typeof setSplitMode === 'function') { setSplitMode(2); return true; }
  } catch (e) { _swallow(e); }
  return false;
}
try { appRegister({ tzReset }); } catch (e) { _swallow(e); }
(function tzInit() {
  try { _tzPhoneLayout(); } catch (e) { _swallow(e); }
  const go = () => { try { _tzMount(); } catch (e) { _swallow(e); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
