'use strict';
// ══════════════════════════════════════════════════════
// 77-glove.js — 🧤 큰 단추 모드(장갑 · 진동 환경)
//   · 켜면 <html class="glove"> — 단추 · 탭 · 입력칸을 손가락(장갑) 크기로 · 글자도 크게(00-style-c '큰 단추 모드')
//   · 두 번 닿음 막기 — 기체 진동 · 두꺼운 장갑으로 같은 단추가 짧은 사이에 다시 눌리면 두 번째는 버린다(0.3 · 0.6 s)
//     - 같은 단추(또는 같은 자리 30px 안)일 때만 — 옆 단추를 바로 누르는 것은 그대로 된다
//     - 자판(Enter · Space)으로 누른 것 · 앱이 스스로 누른 것은 막지 않는다
//     - +/− 처럼 여러 번 눌러야 하는 것은 누르고 있기(holdRepeat)로 — 계속 누르고 있는 것은 막지 않는다
//   · ⚙ 설정 🖥 화면 탭 '큰 단추(장갑 · 진동)' 줄 · 도구 메뉴 · 기능 찾기(gloveToggle)
//   · 고른 것은 localStorage 'gloveMode' = { on, gap }(⚙ 모든 설정 내보내기 · 들여오기에 함께)
// ══════════════════════════════════════════════════════
const GLOVE_LS = 'gloveMode';
const GLOVE_GAPS = [[0, '끔'], [300, '0.3초'], [600, '0.6초']];
const GLOVE_SEL = 'button, a, label, [data-act], [data-set], [data-tool], [role="button"], .page-tab';
const glove = { on: false, gap: 300, eaten: 0, ck: { el: null, t: 0, x: 0, y: 0 }, pd: { el: null, t: 0, x: 0, y: 0 } };
(function _gloveLoad() {
  const v = lsJson(GLOVE_LS, null);
  if (v && typeof v === 'object') { glove.on = !!v.on; if (GLOVE_GAPS.some(g => g[0] === v.gap)) glove.gap = v.gap; }
})();
function _gloveApply() { document.documentElement.classList.toggle('glove', glove.on); }
_gloveApply();
function _gloveSave() { if (!glove.on && glove.gap === 300) lsDel(GLOVE_LS); else lsSetJson(GLOVE_LS, { on: glove.on, gap: glove.gap }); }
function _gloveSetRefresh() { const w = document.getElementById('set-wrap'); if (w && w.style.display === 'flex') _setRender(); }
// 켜기 · 끄기 · 두 번 닿음 막기 간격(ms — 0 끔)
function gloveSet(on, gap) {
  if (on != null) glove.on = !!on;
  if (gap != null && GLOVE_GAPS.some(g => g[0] === +gap)) glove.gap = +gap;
  _gloveApply(); _gloveSave(); _gloveSetRefresh();
  return { on: glove.on, gap: glove.gap };
}
function gloveToggle() {
  gloveSet(!glove.on);
  uiToast(glove.on ? '🧤 큰 단추 모드 — 단추를 크게 · 같은 단추 두 번 닿음은 한 번으로' : '🧤 큰 단추 모드를 껐습니다', 'ok', 2400);
}
// 같은 단추를 짧은 사이에 다시 누른 것인가(진동 · 장갑의 두 번 닿음)
function _gloveDup(rec, e) {
  const el = (e.target && e.target.closest && e.target.closest(GLOVE_SEL)) || e.target, now = performance.now();
  const dup = el === rec.el && now - rec.t < glove.gap && Math.hypot(e.clientX - rec.x, e.clientY - rec.y) < 30;
  if (!dup) { rec.el = el; rec.t = now; rec.x = e.clientX; rec.y = e.clientY; }
  return dup;
}
function _gloveEat(e) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); glove.eaten++; }
// 창(window) 붙잡기 단계 — 단추의 처리보다 먼저 본다
window.addEventListener('pointerdown', e => {
  if (!glove.on || !glove.gap || !e.isTrusted || e.button || e.pointerType === 'mouse') return;
  if (_gloveDup(glove.pd, e)) _gloveEat(e);
}, true);
window.addEventListener('click', e => {
  if (!glove.on || !glove.gap || !e.isTrusted || !e.detail) return;      // detail 0 — 자판 · 앱이 누른 것
  if (e.target && e.target.closest && e.target.closest('input, select, textarea')) return;
  if (_gloveDup(glove.ck, e)) _gloveEat(e);
}, true);
// ⚙ 설정 — 🖥 화면 탭에 줄 하나(33-train4 _setRender 가 부르는 걸이 · 54-design-c 탭 나눔보다 먼저)
appHook('setRender', () => {
  const box = document.querySelector('#set-wrap .set-box'); if (!box || box.querySelector('#glove-set-row')) return;
  const row = document.createElement('div'); row.className = 'set-row'; row.id = 'glove-set-row';
  const b = (v, cur, lbl, arg) => `<button type="button" class="sim-btn ${cur ? 'on' : ''}" data-act="gloveSet" data-arg='${arg}'>${lbl}</button>`;
  row.innerHTML = `<span>큰 단추(장갑 · 진동)</span><div>${b(1, glove.on, '켬', '[true]')}${b(0, !glove.on, '끔', '[false]')}</div>`;
  const row2 = document.createElement('div'); row2.className = 'set-row'; row2.id = 'glove-gap-row';
  row2.innerHTML = `<span>두 번 닿음 막기(큰 단추)</span><div>${GLOVE_GAPS.map(([g, l]) => b(g, glove.gap === g, l, `[null,${g}]`)).join('')}</div>`;
  const note = box.querySelector('.set-note');
  box.insertBefore(row, note); box.insertBefore(row2, note);
});
appRegister({ gloveSet, gloveToggle });
