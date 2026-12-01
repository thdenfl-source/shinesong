'use strict';
// ══════════════════════════════════════════════════════
// 모든 패널 — 누르면 확대(팬더 콘솔 · 흰수리 LOWER 처럼)
//   콘솔 엔진(17-upper.js consoleZoom)을 쓰지 않는 창들을 같은 손놀림으로 크게 본다:
//     ARC-210(기기 한 대씩) · CONTROL(컬렉티브 · 사이클릭) · Vendor 전탐석(조작반 칸마다) · CN-235 판 그림(누른 자리 둘레)
//   손가락: 처음 누름은 확대에만(작은 단추를 잘못 누르지 않게) · 확대한 기기 안은 그대로 조작
//           옆 기기를 누르면 그쪽으로 · 빈 바닥을 누르면 전체로
//   마우스: 조작하는 곳이 아닌 자리(손 모양 커서가 아닌 곳)를 누르면 확대
//   돌아오기: '◀ 전체' 단추 · Esc · (기기 단위 창은) 빈 바닥 누르기
// 창의 자식들을 한꺼번에 옮기고 키운다(transform) — 누른 자리는 화면 좌표로 셈하므로 단추 · 캔버스 누르기가 그대로 맞는다.
// ══════════════════════════════════════════════════════
const TZK_PANELS = [
  { re: /^arc-wrap$/, units: '.arc-u' },
  { re: /^grip-wrap$/, units: '.grip-cell' },
  { re: /^msn-wrap$/, units: '.msn-eohcu, .msn-dvrz, .msn-clnz, .msn-slcz, .msn-panel, .msn-dkeys' },
  { re: /^cnp-.+-wrap$/, canvas: true },
];
const TZK_MAX = 4, TZK_PT = 2.4;   // 가장 크게 · 넓은 판은 누른 자리 둘레를 이만큼
let _tzkT = 0;                      // 확대에 쓴 누름의 시각(뒤따르는 click · touchstart 를 버린다)
function _tzkPanel(w) { return w && w.id ? TZK_PANELS.find(p => p.re.test(w.id)) : null; }
function _tzkWrapOf(t) {
  for (let w = t && t.closest ? t.closest('.page-content') : null; w; w = w.parentElement ? w.parentElement.closest('.page-content') : null)
    if (_tzkPanel(w)) return w;
  return null;
}
function _tzkScale(w) { return (w.getBoundingClientRect().width / (w.offsetWidth || 1)) || 1; }
// 화면 좌표 → 창 안 좌표(확대 전 기준)
function _tzkToWrap(w, cx, cy) {
  const wr = w.getBoundingClientRect(), s = _tzkScale(w), z = w._tzk;
  let x = (cx - wr.left) / s, y = (cy - wr.top) / s;
  if (z) { x = (x - z.tx) / z.k; y = (y - z.ty) / z.k; }
  return [x, y];
}
function _tzkBoxOf(w, el) {
  const r = el.getBoundingClientRect(), a = _tzkToWrap(w, r.left, r.top), b = _tzkToWrap(w, r.right, r.bottom);
  return [a[0], a[1], b[0] - a[0], b[1] - a[1]];
}
// CN-235 판 그림 — 캔버스 안에서 판이 그려진 칸(가운데 맞춤 — 43-cn235panel.js _cnHit 의 tx · ty)
function _tzkCanvasBox(w, c) {
  const b = _tzkBoxOf(w, c), H = c._cnHit; if (!H || !(c.width > 0)) return b;
  const cs = b[2] / c.width, ox = Math.max(0, H.tx) * cs, oy = Math.max(0, H.ty) * cs;
  return [b[0] + ox, b[1] + oy, Math.max(20, b[2] - ox * 2), Math.max(20, b[3] - oy * 2)];
}
// 누른 자리가 조작하는 것인가
function tzkIsCtrl(t, e) {
  if (!t || t.nodeType !== 1) return false;
  if (t.tagName === 'CANVAS' && t._cnHit && typeof _cnCanvasHit === 'function') return !!_cnCanvasHit(e, t);
  if (t.closest('button, input, select, textarea, a[href], [data-act]')) return true;
  try { const c = getComputedStyle(t).cursor; return c === 'pointer' || c === 'grab' || c === 'ns-resize' || c === 'ew-resize' || c === 'move'; } catch (er) { return false; }
}
function _tzkBack(w) {
  let b = w.querySelector(':scope > .tzk-back');
  if (!b) {
    b = document.createElement('button'); b.type = 'button'; b.className = 'tzk-back'; b.textContent = '◀ 전체'; b.title = '전체로 돌아가기(Esc)';
    b.addEventListener('click', e => { e.stopPropagation(); tzkZoom(w, null); });
    w.appendChild(b);
  }
  const s = _tzkScale(w); b.style.transform = s > 0 && s < 0.95 ? `scale(${Math.min(3, 1 / s).toFixed(3)})` : '';
  return b;
}
// 자식들에게 같은 옮김 · 키움을 준다(원점은 창의 왼쪽 위)
function _tzkApply(w) {
  const z = w._tzk;
  w.classList.toggle('tzk-on', !!z);
  [...w.children].forEach(ch => {
    if (ch.classList.contains('tzk-back')) return;
    if (!z) {
      if (ch._tzkOn) { ch.style.transform = ch._tzkT0 || ''; ch.style.transformOrigin = ch._tzkO0 || ''; ch._tzkOn = false; }
      return;
    }
    if (!ch._tzkOn) { ch._tzkT0 = ch.style.transform; ch._tzkO0 = ch.style.transformOrigin; ch._tzkOn = true; }
    ch.style.transform = '';
    const wr = w.getBoundingClientRect(), r = ch.getBoundingClientRect(), s = _tzkScale(w);
    ch.style.transformOrigin = `${((wr.left - r.left) / s + w.scrollLeft).toFixed(1)}px ${((wr.top - r.top) / s + w.scrollTop).toFixed(1)}px`;
    ch.style.transform = `translate(${z.tx.toFixed(1)}px, ${z.ty.toFixed(1)}px) scale(${z.k.toFixed(4)})`;
  });
  if (z) _tzkBack(w);
  // 캔버스 판은 커진 만큼 더 촘촘히 그린다(43-cn235panel.js cnScreensDraw 가 읽는다)
  w.querySelectorAll('canvas.cnp-cv').forEach(c => { c.dataset.tzk = z ? z.k.toFixed(2) : ''; });
  try { if (typeof cnScreensDraw === 'function' && w.querySelector('canvas.cnp-cv')) cnScreensDraw(true); } catch (e) { _swallow(e); }
}
// 확대 — unit: 기기 요소 · 'canvas' 면 캔버스 판 · null 이면 전체로. (px, py) 는 누른 화면 자리(넓은 판에서 그 둘레로)
function tzkZoom(w, unit, px, py) {
  if (typeof w === 'string') w = document.getElementById(w);
  if (!w) return;
  if (!unit) { w._tzk = null; _tzkApply(w); return; }
  const P = _tzkPanel(w); if (!P) return;
  if (w._tzk) { w._tzk = null; _tzkApply(w); }          // 옆 기기로 옮길 때 — 확대 전 자리로 셈한다
  w.scrollTop = 0; w.scrollLeft = 0;
  const W = w.clientWidth, H = w.clientHeight; if (!(W > 0 && H > 0)) return;
  const cv = unit.tagName === 'CANVAS' ? unit : null;
  let [x, y, bw, bh] = cv ? _tzkCanvasBox(w, cv) : _tzkBoxOf(w, unit);
  if (!cv) { const pad = 8; x -= pad; y -= pad; bw += pad * 2; bh += pad * 2; }
  let k = Math.min(W / bw, H / bh);
  if (k < 1.6) {                                          // 창 가득이어도 별로 안 커지는 판 — 누른 자리 둘레를 2.4 배로(그 판 안에서)
    const cl = (v, a, b) => Math.max(a, Math.min(b, v));
    const [cx, cy] = Number.isFinite(px) ? _tzkToWrap(w, px, py) : [x + bw / 2, y + bh / 2];
    const nw = Math.min(bw, W / TZK_PT), nh = Math.min(bh, H / TZK_PT);
    x = cl(cx - nw / 2, x, x + bw - nw); y = cl(cy - nh / 2, y, y + bh - nh); bw = nw; bh = nh;
    k = Math.min(W / bw, H / bh);
  }
  k = Math.max(1.2, Math.min(TZK_MAX, k));
  let tx = W / 2 - (x + bw / 2) * k, ty = H / 2 - (y + bh / 2) * k;
  tx = Math.min(0, Math.max(W - W * k, tx)); ty = Math.min(0, Math.max(H - H * k, ty));   // 창 밖(빈 바닥)이 덜 보이게
  w._tzk = { unit, k, tx, ty };
  _tzkApply(w);
  // 안의 그림을 새로 만들면(창을 다시 그림) 새 자식에게도 · 창 크기가 바뀌면 전체로
  if (!w._tzkObs) {
    w._tzkObs = true;
    try { new MutationObserver(() => { if (w._tzk) { if (!w._tzk.unit.isConnected) { w._tzk = null; } _tzkApply(w); } }).observe(w, { childList: true }); } catch (e) { _swallow(e); }
    let sz = [w.clientWidth, w.clientHeight];
    try { new ResizeObserver(() => { const n = [w.clientWidth, w.clientHeight]; if (Math.abs(n[0] - sz[0]) > 2 || Math.abs(n[1] - sz[1]) > 2) { sz = n; if (w._tzk) tzkZoom(w, null); } }).observe(w); } catch (e) { _swallow(e); }
  }
}
function tzkZoomed(id) { const w = document.getElementById(id); return !!(w && w._tzk); }
// 누르기 — 창(window) 붙잡기 단계에서 가장 먼저 본다(판 그림 · 단추의 누르기보다 앞)
window.addEventListener('pointerdown', e => {
  if (e.button) return;
  const w = _tzkWrapOf(e.target); if (!w || w.classList.contains('page-hidden')) return;
  if (e.target.closest('.tzk-back')) return;
  const P = _tzkPanel(w), touch = !!e.pointerType && e.pointerType !== 'mouse';
  const unit = P.canvas ? (e.target.tagName === 'CANVAS' && e.target.classList.contains('cnp-cv') ? e.target : null) : e.target.closest(P.units);
  const cur = w._tzk && w._tzk.unit;
  let go;
  if (!cur) { if (unit && (touch || !tzkIsCtrl(e.target, e))) go = unit; else return; }
  else if (unit === cur) return;                        // 확대한 기기 안 — 그대로 조작
  else go = unit || null;                                // 옆 기기 · 빈 바닥(전체로)
  e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
  _tzkT = performance.now();
  tzkZoom(w, go, e.clientX, e.clientY);
}, true);
// 확대에 쓴 누름 뒤에 따라오는 click · touchstart 는 버린다(장치 단추가 눌리지 않게)
window.addEventListener('click', e => {
  if (performance.now() - _tzkT > 700 || (e.target.closest && e.target.closest('.tzk-back'))) return;
  if (!_tzkWrapOf(e.target)) return;
  _tzkT = 0; e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
}, true);
window.addEventListener('touchstart', e => {
  if (performance.now() - _tzkT > 400 || !_tzkWrapOf(e.target)) return;
  e.stopPropagation(); e.stopImmediatePropagation();
}, { capture: true, passive: true });
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  document.querySelectorAll('.page-content.tzk-on').forEach(w => tzkZoom(w, null));
});
try { appRegister({ tzkZoom }); } catch (e) { _swallow(e); }
