'use strict';
// ══════════════════════════════════════════════════════
// 68-wb.js — S-92 · KA-32 무게 · 무게중심(W&B) — 그 기종일 때만 읽힌다(index.html data-ac="s92 ka32")
//   빈 무게 · 승무원 · 승객 · 화물 · 연료 → 총중량 · 무게중심(팔 길이 m) · 한계 · SIM 성능(호버 토크 · 상승률) 반영
//   팬더(48c-panther-sys.js panWb)와 같은 방식. 숫자는 연습용 근사(교범 값 아님 — 실제 운용은 그 기체의 W&B 표로)
//   연료는 계기판과 같은 연료(fuelLeft + fuelRight — 흰수리 lbs 비율)를 그 기종 탱크 크기(TUNE.*Perf.fuelKg)로 옮긴 값
//   열기: 🧰 도구 → ⚖ 무게 · 무게중심 · 기능 찾기
// ══════════════════════════════════════════════════════
const ACWB_KEY = 'acwb';
// mtow 는 TUNE(00-params.js) 의 기종 성능 · ref 는 성능 기준 총중량(흰수리 16,000lb 몫)
const ACWB_SPEC = {
  s92:  { name: 'S-92', empty: 7400, person: 85, mtow: TUNE.s92Perf.mtowKg, fuelCap: TUNE.s92Perf.fuelKg, ref: 10500, maxPax: 19, maxCargo: 1500,
          arm: { empty: 7.95, crew: 3.10, pax: 8.20, cargo: 9.60, fuel: 8.35 }, cgFwd: 7.55, cgAft: 8.30 },
  ka32: { name: 'KA-32', empty: 6600, person: 85, mtow: TUNE.ka32Perf.mtowKg, fuelCap: TUNE.ka32Perf.fuelKg, ref: 10000, maxPax: 16, maxCargo: 1500,
          arm: { empty: 4.95, crew: 2.30, pax: 5.20, cargo: 5.60, fuel: 4.90 }, cgFwd: 4.70, cgAft: 5.20 },
};
function acwbKey() { return (typeof acIs === 'function' && acIs('s92')) ? 's92' : (typeof acIs === 'function' && acIs('ka32')) ? 'ka32' : null; }
const acwb = { crew: 4, pax: 0, cargo: 0 };
try { const v = JSON.parse(localStorage.getItem(ACWB_KEY) || 'null'); if (v && typeof v === 'object') Object.assign(acwb, v); } catch (e) { _swallow(e); }
function _acwbSave() { try { localStorage.setItem(ACWB_KEY, JSON.stringify(acwb)); } catch (e) { _swallow(e); } }
// 연료(kg) — 계기판 연료 비율 × 그 기종 탱크
function acwbFuelKg(W) {
  let frac = 0.7;
  try { frac = Math.max(0, Math.min(1, (fuelLeft() + fuelRight()) / FUEL_MAX)); } catch (e) { _swallow(e); }
  return frac * W.fuelCap;
}
// 총중량 · 무게중심(m) · 한계
const ACWB_LB = 2.20462;
// S-92 는 MFD UTIL → AGW(63e-s92mfd.js s92Agw · s92m.ag)가 이미 총중량을 센다 — 같은 값(승무원 · 승객 · 화물 + 호이스트 · 연료)을 쓴다
function _acwbS92() { return acwbKey() === 's92' && typeof s92Agw === 'function' && typeof s92m === 'object' && s92m && s92m.ag; }
function acwbLoad() {
  if (_acwbS92()) { const A = s92m.ag; return { crew: A.crew, pax: A.pax, cargo: ((+A.cargo || 0) + (+A.hoist || 0)) / ACWB_LB }; }
  return { crew: acwb.crew, pax: acwb.pax, cargo: acwb.cargo };
}
// 되돌이 막기 — S-92 AGW 는 연료를 EICAS 자료(eisData)에서 읽고, 그 자료가 다시 성능(perfHoverTq → 이 총중량)을 묻는다.
//   안에서 다시 불리면 바로 전 값을 돌려준다(전에는 서로 부르다 시작이 멈췄다)
let _acwbIn = false, _acwbLast = null;
function acWb() {
  if (_acwbIn) return _acwbLast;
  _acwbIn = true;
  try { return (_acwbLast = _acWbCalc()); } finally { _acwbIn = false; }
}
function _acWbCalc() {
  const k = acwbKey(); if (!k) return null;
  const W = ACWB_SPEC[k], A = W.arm, L = acwbLoad();
  const crew = L.crew * W.person, pax = L.pax * W.person, cargo = L.cargo;
  let f = acwbFuelKg(W), gw = W.empty + crew + pax + cargo + f, mtow = W.mtow, empty = W.empty;
  if (_acwbS92()) { const G = s92Agw(); f = G.fuel / ACWB_LB; gw = G.gw / ACWB_LB; mtow = G.max / ACWB_LB; empty = gw - crew - pax - cargo - f; }
  const cg = (empty * A.empty + crew * A.crew + pax * A.pax + cargo * A.cargo + f * A.fuel) / gw;
  return { ac: k, gw, cg, fuel: f, crew, pax, cargo, load: L, empty, mtow, over: gw > mtow, cgOk: cg >= W.cgFwd && cg <= W.cgAft, spec: W };
}
function acwbSet(k, d) {
  const W = ACWB_SPEC[acwbKey()]; if (!W) return;
  const lim = { crew: [2, 6], pax: [0, W.maxPax], cargo: [0, W.maxCargo] }[k]; if (!lim) return;
  const cur = acwbLoad()[k], v = Math.max(lim[0], Math.min(lim[1], (+cur || 0) + Number(d || 0)));
  if (_acwbS92()) {   // MFD AGW 칸에 그대로(화물은 lb — 호이스트 몫은 그대로 두고 나머지를 화물로)
    const A = s92m.ag;
    if (k === 'cargo') A.cargo = Math.max(0, Math.round(v * ACWB_LB - (+A.hoist || 0))); else A[k] = v;
    try { if (typeof _s92mSave === 'function') _s92mSave(); } catch (e) { _swallow(e); }
  } else { acwb[k] = v; _acwbSave(); }
  _acwbRender();
}
// ── 창 ──
function _acwbRender() {
  const w = document.getElementById('acwb-wrap'); if (!w || w.style.display !== 'flex') return;
  const R = acWb(); if (!R) return;
  const W = R.spec, L = R.load, kg = v => `${Math.round(v).toLocaleString()} kg`;
  const step = (k, lbl, v, d) => `<div class="set-row"><span>${lbl}</span><div><button class="sim-btn" data-wb='["${k}", ${-d}]'>−</button> <b style="display:inline-block;min-width:76px;text-align:center">${v}</b> <button class="sim-btn" data-wb='["${k}", ${d}]'>+</button></div></div>`;
  const gwCol = R.over ? 'warn' : 'ok', cgCol = R.cgOk ? 'ok' : 'warn';
  w.innerHTML = `<div class="set-box"><div class="set-bar"><b>⚖ ${W.name} 무게 · 무게중심</b><button class="sim-btn" data-wb="x">✕</button></div>
    <div class="set-note">연습용 근사값입니다 — 실제 운용은 그 기체의 W&amp;B 표로 하십시오. 총중량은 SIM 의 호버 토크 · 상승률에 들어갑니다.</div>
    <div class="set-row"><span>빈 무게</span><div>${kg(R.empty)}${R.ac === 's92' ? ' <i>(MFD UTIL → AGW 와 같은 값)</i>' : ''}</div></div>
    ${step('crew', `승무원(${W.person}kg)`, `${L.crew}명`, 1)}
    ${step('pax', `승객 · 요구조자(${W.person}kg)`, `${L.pax}명`, 1)}
    ${step('cargo', R.ac === 's92' ? '화물 · 호이스트' : '화물 · 장비', kg(L.cargo), 50)}
    <div class="set-row"><span>연료</span><div>${kg(R.fuel)} <i>(탱크 ${kg(W.fuelCap)} · 연료 화면과 같다)</i></div></div>
    <div class="set-row"><span>총중량</span><div><b class="${gwCol}">${kg(R.gw)}</b> / 최대 ${kg(R.mtow)}${R.over ? ' — <b class="warn">초과</b>' : ''}</div></div>
    <div class="set-row"><span>무게중심</span><div><b class="${cgCol}">${R.cg.toFixed(2)} m</b> (허용 ${W.cgFwd.toFixed(2)} ~ ${W.cgAft.toFixed(2)})${R.cgOk ? '' : ' — <b class="warn">벗어남</b>'}</div></div></div>`;
}
function toggleAcWb(force) {
  let w = document.getElementById('acwb-wrap');
  if (!acwbKey()) return false;
  if (w && w.style.display === 'flex' && force !== true) { w.style.display = 'none'; return false; }
  if (!w) {
    w = document.createElement('div'); w.id = 'acwb-wrap'; document.body.appendChild(w);
    // 창 안 단추는 이 창이 받는다(기종 전용 파일이라 data-act 로 두지 않는다 — 흰수리 화면에는 이 이름이 없다)
    w.addEventListener('click', e => {
      if (e.target === w) { w.style.display = 'none'; return; }
      const b = e.target.closest('[data-wb]'); if (!b) return;
      if (b.dataset.wb === 'x') { w.style.display = 'none'; return; }
      try { const [k, d] = JSON.parse(b.dataset.wb); acwbSet(k, d); } catch (er) { _swallow(er); }
    });
  }
  w.style.display = 'flex'; _acwbRender();
  return true;
}
// ── 성능 — SIM 의 무게 보정(perfWeightLb) · 호버 토크(perfHoverTq)를 총중량으로(팬더 _panPerfWrap 과 같다) ──
function _acwbPerfWrap() {
  if (!acwbKey() || window._acwbPerfWrapped || typeof window.perfHoverTq !== 'function') return;
  window._acwbPerfWrapped = true;
  const h0 = window.perfHoverTq;
  const ratio = () => { const R = acWb(); return R ? R.gw / R.spec.ref : 1; };   // 되돌이 중에는 바로 전 값(처음이면 1)
  window.perfHoverTq = function () {
    const p = h0.apply(this, arguments); if (!p) return p;
    const k = Math.pow(ratio(), 1.5);
    return Object.assign({}, p, { oge: Number.isFinite(p.oge) ? p.oge * k : p.oge, ige: Number.isFinite(p.ige) ? p.ige * k : p.ige, wt: 16000 * ratio() });
  };
  window.perfWeightLb = function () { return 16000 * ratio(); };
}
try { _acwbPerfWrap(); } catch (e) { _swallow(e); }
if (acwbKey()) setInterval(() => { try { _acwbRender(); } catch (e) { _swallow(e); } }, 1000);   // 연료가 타면 창 숫자도
try { if (typeof TOOLS !== 'undefined' && acwbKey()) { const i = TOOLS.findIndex(t => t[1] === 'toggleBingo'); TOOLS.splice(i < 0 ? TOOLS.length : i + 1, 0, ['⚖ 무게 · 무게중심', 'toggleAcWb']); } } catch (e) { _swallow(e); }
// 기능 찾기(65-find.js)는 이 파일보다 뒤에 읽힌다 — 먼저 읽히면 window.FIND_ITEMS_AC 에 두고 65-find 가 합친다
try { if (acwbKey()) (typeof FIND_ITEMS !== 'undefined' ? FIND_ITEMS : (window.FIND_ITEMS_AC = window.FIND_ITEMS_AC || [])).push(['⚖ 무게 · 무게중심(W&B)', 'toggleAcWb', '무게 무게중심 W&B 총중량 승객 화물 S-92 KA-32 성능']); } catch (e) { _swallow(e); }
