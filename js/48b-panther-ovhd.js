'use strict';
// AS565MB 팬더 — 오버헤드(UPPER) · 조종간(48-panther.js 에서 나눴다 · PAN_ON · pano 는 그 파일)
// ══════════════════════════════════════════════════════
// 오버헤드(UPPER · 사진) — 왼쪽 조명 · 객실 스위치 / 가운데 엔진 전기 제어반(DECU) · 화재 SHUT/FAIL · 제어 사분면 / 오른쪽 유압 · 혼 · 피토 · 와이퍼 …
//   엔진 전기 제어반 — 판독창 둘(회전 셀렉터 MEM · FAULT · PRMTR · PWR CHK) · 거버너 AUTO/MANU(빨간 덮개) · NR 365 OFF/ON ·
//                      시동 셀렉터 OFF · IDLE(N1 68%) · FLT(자동 시동 → 정격) · 훈련 셀렉터 TNG1 · FLT · TNG2
//   흰수리 엔진 계통(17-upper.js 의 pcd · trng · fuel · fire 스위치 상태 → 14-simmode.js simEngApply · 36-kuhsys.js 시동 순서)에 그대로 잇는다:
//     시동 셀렉터 → pcd(OFF · IDLE · FLY) · TNG1/2 → trng1/2(TRNG) · 연료 차단 코크 → fuel(OPEN/CLOSE) · SHUT → fire(ARM)
//   NR 365 ON — 거버너 NR(03-pfd.js NR_GOV) 104.3%(365rpm) · RPM.365 등 · VNE 135kt(14-simmode.js simVne)
//   ANTI COL · POS LTS — 3D 외부 등화(15-heli3d.js extLightState 가 읽는 acolMode · posMode)
// ══════════════════════════════════════════════════════
const PANO_SEL = ['MEM', 'FAULT', 'PRMTR', 'PWR CHK'];
const _povSet = (id, v) => { try { if (typeof ovhdGet === 'function' && ovhdGet(id) !== v && typeof ovhdSet === 'function') ovhdSet(id, v); } catch (e) { _swallow(e); } };
// 오버헤드 상태 → 흰수리 엔진 계통 · 등화
function panoApply() {
  [1, 2].forEach(n => {
    _povSet('pcd' + n, { OFF: 'OFF', IDLE: 'IDLE', FLT: 'FLY' }[pano.start[n]] || 'FLY');
    _povSet('fire' + n, pano.shut[n] ? 'ARM' : 'UNARMED');
    _povSet('fuel' + n, (pano.cock || {})[n] === 'SHUT' ? 'CLOSE' : 'OPEN');
    _povSet('trng' + n, pano.tng === 'TNG' + n ? 'TRNG' : 'NORM');
  });
  _povSet('acolMode', pano.sw.antiCol === 'ON' ? 'BRT' : 'OFF');
  _povSet('posMode', pano.sw.posLts === 'ON' ? 'STEADY' : 'OFF');
  _povSet('wiper', pano.sw.wipers === 'ON' ? 'LOW' : 'OFF');
  // 전기 관리 패널 → 흰수리 전원 스위치(18-system.js elecState 가 읽는다 — DC 가 없으면 콘솔 · 계기 등이 꺼진다)
  const E = pano.el;
  _povSet('gen1', E.gen1 === 'ON' && !E.cut ? 'ON' : 'OFF'); _povSet('gen2', E.gen2 === 'ON' && !E.cut ? 'ON' : 'OFF');
  _povSet('batt', (E.bat1 === 'ON' || E.bat2 === 'ON') && !E.cut ? 'ON' : 'OFF');
  try { if (typeof NR_GOV !== 'undefined') NR_GOV = pano.nr365 ? 365 / _PP.nr100 * 100 : 100; } catch (e) { _swallow(e); }
}
// 처음 — 흰수리 스위치에 남은 엔진 상태를 셀렉터로 옮긴다(저장된 상태와 엇갈리지 않게)
function panoSyncIn() {
  const g = id => { try { return typeof ovhdGet === 'function' ? ovhdGet(id) : undefined; } catch (e) { return undefined; } };
  if (!pano.cock) pano.cock = { 1: 'OPEN', 2: 'OPEN' };
  [1, 2].forEach(n => { const p = g('pcd' + n); if (p) pano.start[n] = p === 'OFF' ? 'OFF' : p === 'IDLE' ? 'IDLE' : 'FLT'; });
}
// 엔진이 멎었나(FLT 인데 NG 50% 아래 · 자동 시동 중은 빼고)
function panEngFail(n, e) {
  if (!e) { try { e = engParams()['e' + n]; } catch (er) { return false; } }
  let starting = false; try { starting = ['CRANK', 'IGN', 'MOTOR'].includes(fadec.e[n].ph); } catch (er) { _swallow(er); }   // 자동 시동 중(36-kuhsys.js FADEC)
  return pano.start[n] === 'FLT' && e.ng < 50 && !starting;
}
// 판독창 — 회전 셀렉터대로(엔진 1 · 엔진 2)
function panoReadout(n) {
  let ep = null; try { ep = engParams(); } catch (e) { _swallow(e); }
  const e = ep ? ep['e' + n] : { ng: 0, tq: 0, tgt: 0 };
  const failed = panEngFail(n, e);
  if (pano.sel === 'PRMTR') return e.ng > 0 ? `${n === 1 ? 'Y' : 'Y'} ${e.ng.toFixed(1)}` : 'Y  0.0';
  if (pano.sel === 'PWR CHK') { const m = (PAN_LIM.t4Cont - e.tgt) / 10; return e.ng > 50 ? `P ${m >= 0 ? '+' : '-'}${Math.abs(m).toFixed(1)}` : 'P ---'; }
  if (pano.sel === 'FAULT') return pano.gov[n] === 'MANU' ? 'F MANU' : failed ? 'F FAIL' : 'F NONE';
  return panMemText(n);                                             // MEM — 기록 값(교범 3.3 표)
}
// ── FADEC MEM 모드(교범 3.3) — 첫 자리 글자 + 값 · ▶ 로 넘긴다. 이 기기에서 잰 값(엔진마다) ──
const PAN_MEM = ['A', 'B', 'C', 'E', 'G', 'H', 'J', 'K', 'M', 'N', 'P', 'R', 'S', 'T', 'X', 'OEITQ', 'AEOTQ', 'Z'];
const panMem = { 1: { runS: 0, starts: 0, oeiS: 0, oeiN: 0, oeiHS: 0, oeiHN: 0, tqMax: 0, oeiTqMax: 0, t4Max: 0, wasRun: false, wasOei: false }, 2: null };
panMem[2] = JSON.parse(JSON.stringify(panMem[1]));
try { const v = JSON.parse(localStorage.getItem('panmem') || 'null'); if (v) [1, 2].forEach(n => Object.assign(panMem[n], v[n] || {})); } catch (e) { _swallow(e); }
function panMemTick(dt) {
  let ep = null; try { ep = engParams(); } catch (e) { return; }
  const oei = (() => { try { return typeof simEng !== 'undefined' && simEng === 1; } catch (e) { return false; } })();
  [1, 2].forEach(n => {
    const e = ep['e' + n] || {}, M = panMem[n], run = e.ng > 50;
    if (run) { M.runS += dt; M.tqMax = Math.max(M.tqMax, e.tq || 0); M.t4Max = Math.max(M.t4Max, e.tgt || 0); }
    if (run && !M.wasRun) M.starts++;
    const o = run && oei; if (o) { const hi = (e.tq || 0) > PAN_LIM.tqMax; if (hi) M.oeiHS += dt; else M.oeiS += dt; M.oeiTqMax = Math.max(M.oeiTqMax, e.tq || 0); if (!M.wasOei) { if (hi) M.oeiHN++; else M.oeiN++; } }
    M.wasRun = run; M.wasOei = o;
  });
  if (Math.random() < dt / 20) { try { localStorage.setItem('panmem', JSON.stringify(panMem)); } catch (e) { _swallow(e); } }
}
function panMemText(n) {
  let ep = null; try { ep = engParams(); } catch (e) { _swallow(e); }
  const e = ep ? ep['e' + n] || {} : {}, o = ep ? ep['e' + (3 - n)] || {} : {}, M = panMem[n], k = PAN_MEM[pano.memI % PAN_MEM.length];
  const f = (v, d = 0) => (Number.isFinite(v) ? v : 0).toFixed(d);
  let oat = 15; try { oat = _panOat(); } catch (er) { _swallow(er); }
  const val = { A: panEngFail(n, e) ? '01' : '00', B: '00', C: f(M.runS / 3600, 1), E: f(M.starts), G: f(M.oeiS), H: f(M.oeiN), J: f(M.oeiHS), K: f(M.oeiHN),
    M: f((e.tq || 0) - (o.tq || 0), 1), N: f((e.tgt || 0) - (o.tgt || 0)), P: f(1013.25 * Math.pow(1 - 6.8756e-6 * Math.max(0, S.alt || 0), 5.2559)), R: f(oat), S: f(e.ng, 1), T: f(e.nf ?? e.ng, 1),
    X: f(e.ng > 0 ? (60 + (e.tq || 0) * 1.1) / 0.8 : 0), OEITQ: f(M.oeiTqMax), AEOTQ: f(M.tqMax), Z: f(M.t4Max) }[k];
  return `${k} ${val}`;
}
function panoAct(a) {
  if (typeof iosFwd === 'function' && iosFwd('panoAct', arguments)) return;   // 교관 창 — 교육생 창에서 한다(31-ios.js)
  const [k, x, y] = a.split(':');
  if (k === 'start') pano.start[x] = y;
  else if (k === 'tng') pano.tng = x;
  else if (k === 'gov') pano.gov[x] = pano.gov[x] === 'AUTO' ? 'MANU' : 'AUTO';
  else if (k === 'nr365') { pano.nr365 = !pano.nr365; try { uiToast(pano.nr365 ? 'NR 365 ON — 365rpm(이착륙 · 갑판) · VNE 135kt' : 'NR 365 OFF — 가변 NR(345~360rpm)', '', 2000); } catch (e) { _swallow(e); } }
  else if (k === 'sel') pano.sel = PANO_SEL[(PANO_SEL.indexOf(pano.sel) + (+x || 1) + PANO_SEL.length) % PANO_SEL.length];
  else if (k === 'shut') pano.shut[x] = !pano.shut[x];
  else if (k === 'cock') { if (!pano.cock) pano.cock = { 1: 'OPEN', 2: 'OPEN' }; pano.cock[x] = pano.cock[x] === 'SHUT' ? 'OPEN' : 'SHUT'; }
  else if (k === 'sw') pano.sw[x] = y || (pano.sw[x] === 'ON' ? 'OFF' : pano.sw[x] === 'OFF' ? 'ON' : pano.sw[x] === 'NORM' ? 'CUT' : 'NORM');
  else if (k === 'lt') pano.lt[x] = Math.max(0, Math.min(10, pano.lt[x] + (+y || 0)));
  else if (k === 'mem') { if (pano.sel !== 'MEM') pano.sel = 'MEM'; else pano.memI = (pano.memI + (+x || 1) + PAN_MEM.length) % PAN_MEM.length; }
  else if (k === 'el') panElAct(x);
  if (k === 'sw' && x === 'rotBrk' && pano.sw.rotBrk === 'ON') { try { if ((engParams().nr || 0) > 49) uiToast('ROTOR BRAKE — NR 170rpm(49%) 넘어서는 걸지 않습니다', 'warn', 2500); } catch (e) { _swallow(e); } }
  _panoSave(); panoApply(); panoRender();
}
// ── 전기 관리 패널(교범 7.8 Figure 5) ──
//   INV 1 · 2(ON · OFF · TRF) · GEN 1 · 2(RST · ON · OFF) · BAT RLY 1 · 2 · EMERG RESET · SHED BUS(덮개) · DC/AC 선택(전압 · 전류 %) · EMERGENCY CUT OFF(덮개)
const PAN_EL_METER = ['EXT', 'BAT', 'GEN 1', 'GEN 2', '~1', '~2', '~A', '~B', '~C'];   // ~A · ~B · ~C — ALT(MGB 교류 발전기) 상
const panElUi = { shedCov: 0, cutCov: 0 };
function panElAct(x) {
  const E = pano.el, now = performance.now(), toast = (m, k = '', ms = 1800) => { try { uiToast(m, k, ms); } catch (e) { _swallow(e); } };
  if (x === 'inv1' || x === 'inv2') E[x] = { ON: 'OFF', OFF: 'TRF', TRF: 'ON' }[E[x]] || 'ON';
  else if (x === 'gen1' || x === 'gen2') { if (E[x] === 'ON') E[x] = 'OFF'; else { E[x] = 'ON'; toast(`${x.toUpperCase().replace('GEN', 'GEN ')} RST — 발전기 재설정 · 다시 연결`, '', 1600); } }
  else if (x === 'bat1' || x === 'bat2') E[x] = E[x] === 'ON' ? 'OFF' : 'ON';
  else if (x === 'reset') { if (E.cut) toast('EMERGENCY CUT OFF 가 걸려 있습니다 — 먼저 되돌리십시오', 'warn'); else { E.gen1 = 'ON'; E.gen2 = 'ON'; toast('EMERG RESET — 두 발전기 비상 재설정', '', 1800); } }
  else if (x === 'meter') E.meter = PAN_EL_METER[(PAN_EL_METER.indexOf(E.meter) + 1) % PAN_EL_METER.length];
  else if (x === 'shed') { if (E.shed === 'SHED') E.shed = 'NORM'; else if (panElUi.shedCov > now) { E.shed = 'SHED'; toast('SHED BUS — 필수 아닌 계통 부하 차단', 'warn'); } else panElUi.shedCov = now + 6000; }
  else if (x === 'cut') { if (E.cut) { E.cut = false; toast('EMERGENCY CUT OFF 해제 — 배터리 · 발전기 다시 연결', '', 2000); } else if (panElUi.cutCov > now) { E.cut = true; toast('EMERGENCY CUT OFF — 배터리 접촉기 · 발전기 · 인버터 모두 끊김', 'err', 3000); } else panElUi.cutCov = now + 6000; }
}
// CROSS TALK — 팬더(Arriel 2C · FADEC)는 공압 시동이 아니라 배터리 전기 시동기로 돈다: 배터리를 켜면 두 엔진 FADEC 이
//   서로 잇는 CROSS TALK 줄이 10초 안에 선다 → 그 뒤에는 배터리 전기만으로 시동(36-kuhsys.js _fBleed 가 묻는다)
//   배터리가 처음부터 켜져 있던 상태로 시작하면(정비 · 시동 준비 끝) 이미 선 것으로 본다
const PAN_XTALK_S = 10;
const panXt = { on: false, t0: 0, ok: false };
function panBatOn() { const E = (typeof pano !== 'undefined' && pano.el) || {}; return !E.cut && (E.bat1 === 'ON' || E.bat2 === 'ON'); }
function panXtalkTick() {
  const on = panBatOn(), now = performance.now();
  if (on && !panXt.on) { panXt.t0 = now; panXt.ok = false; }
  if (!on) panXt.ok = false;
  else if (!panXt.ok && now - panXt.t0 >= PAN_XTALK_S * 1000) { panXt.ok = true; try { uiToast('CROSS TALK 형성 — 배터리 전기로 시동할 수 있습니다', '', 2000); } catch (e) { _swallow(e); } }
  panXt.on = on;
}
function panXtalkOk() { panXtalkTick(); return panXt.ok; }
function panXtalkWhy() { panXtalkTick(); return !panBatOn() ? '배터리 OFF — BAT 1 · 2 를 켜십시오(전기 시동기)' : `CROSS TALK 형성 중 — 배터리 ON 뒤 ${Math.max(1, Math.ceil(PAN_XTALK_S - (performance.now() - panXt.t0) / 1000))}초 기다리십시오`; }
if (typeof PAN_ON !== 'undefined' && PAN_ON) {
  if (panBatOn()) Object.assign(panXt, { on: true, t0: performance.now() - PAN_XTALK_S * 1000, ok: true });
  setInterval(() => { try { panXtalkTick(); } catch (e) { _swallow(e); } }, 250);
}
// 측정 창 — 고른 것의 전압 · 전류(%) (교범 계기: DC 24~30V · AC 100~120V 녹색 · 전류 100% 넘으면 황색)
function panElMeter() {
  const E = pano.el; let v = null; try { v = pantherVals(); } catch (e) { _swallow(e); }
  const g1 = v && v.run1 && E.gen1 === 'ON' && !E.cut, g2 = v && v.run2 && E.gen2 === 'ON' && !E.cut, dc = !E.cut && (g1 || g2 || E.bat1 === 'ON' || E.bat2 === 'ON');
  const ld = v ? Math.round(v.amp / 1.6) : 0;   // 160A = 100%
  switch (E.meter) {
    case 'EXT': return 'EXT  0.0V';
    case 'BAT': return E.cut || (E.bat1 !== 'ON' && E.bat2 !== 'ON') ? 'BAT  0.0V' : `BAT ${(g1 || g2) ? '27.8' : '24.2'}V`;
    case 'GEN 1': return g1 ? `G1 28.5V ${g2 ? Math.round(ld / 2) : ld}%` : 'G1  0.0V  0%';
    case 'GEN 2': return g2 ? `G2 28.5V ${g1 ? Math.round(ld / 2) : ld}%` : 'G2  0.0V  0%';
    case '~A': case '~B': case '~C': { const ok = !E.cut && (E.alt || 'ON') === 'ON' && v && v.nr >= 85; return ok ? `${E.meter} 115V 400Hz` : `${E.meter}   0V`; }
    default: { const n = E.meter === '~1' ? 1 : 2, on = dc && E['inv' + n] !== 'OFF' || (dc && E['inv' + (3 - n)] === 'TRF'); return on ? `${E.meter} 115V ${E['inv' + n] === 'TRF' ? 'TRF' : ''}` : `${E.meter}   0V`; }
  }
}
function panoRender() {
  const host = document.getElementById('panovhd'); if (!host || !host.dataset.built) return;
  const set = (id, t) => { const e = host.querySelector(`[data-pv="${id}"]`); if (e && e.textContent !== t) e.textContent = t; };
  set('ro1', panoReadout(1)); set('ro2', panoReadout(2)); set('sel', pano.sel); set('elm', panElMeter());
  let ep = null; try { ep = engParams(); } catch (e) { _swallow(e); }
  host.querySelectorAll('[data-po]').forEach(b => {
    const [k, x, y] = b.dataset.po.split(':');
    let on = false, txt = null;
    if (k === 'start') on = pano.start[x] === y;
    else if (k === 'tng') on = pano.tng === x;
    else if (k === 'gov') { on = pano.gov[x] === 'MANU'; txt = pano.gov[x]; }
    else if (k === 'nr365') { on = pano.nr365; txt = pano.nr365 ? 'ON' : 'OFF'; }
    else if (k === 'shut') on = pano.shut[x] || pano.fireTest;
    else if (k === 'fail') on = pano.fireTest || panEngFail(+x, ep ? ep['e' + x] : null);
    else if (k === 'cock') { on = (pano.cock || {})[x] === 'SHUT'; txt = on ? 'SHUT' : 'OPEN'; }
    else if (k === 'sw') { const v = pano.sw[x]; on = y ? v === y : (v === 'ON' || v === 'CUT'); if (!y) txt = v; }
    else if (k === 'lt') { const e = host.querySelector(`[data-pv="lt-${x}"]`); if (e) e.textContent = String(pano.lt[x]); }
    else if (k === 'mem') on = pano.sel === 'MEM';
    else if (k === 'el') { const E = pano.el, now = performance.now();
      if (/^(inv|gen|bat)/.test(x)) { on = E[x] !== 'OFF' && !E.cut; txt = E.cut ? 'CUT' : E[x]; }
      else if (x === 'shed') { on = E.shed === 'SHED'; txt = E.shed === 'SHED' ? 'SHED' : panElUi.shedCov > now ? 'OPEN' : 'NORM'; }
      else if (x === 'cut') { on = E.cut; txt = E.cut ? 'CUT' : panElUi.cutCov > now ? 'OPEN' : 'NORM'; }
      else if (x === 'meter') txt = E.meter; }
    b.classList.toggle('on', !!on);
    if (txt !== null) { const s = b.querySelector('b'); if (s && s.textContent !== txt) s.textContent = txt; }
  });
}
// 화면은 그림 한 장(48e-panther-ovsvg.js — 교범 · 사진 배치 · 조종석 모드에서도 전체가 줄어 보인다) — 여기는 자리만 만든다
function panoBuild() {
  const host = document.getElementById('panovhd'); if (!host || host.dataset.built) return;
  host.dataset.built = '1';
  try { if (typeof ocMount === 'function') ocMount(); } catch (e) { _swallow(e); }
}
if (PAN_ON) {
  panoSyncIn(); panoApply();
  window.EXTRA_WRAPS = Object.assign(window.EXTRA_WRAPS || {}, { povhd: 'povhd-wrap' });
  const R = document.getElementById('right-panel');
  if (R && !document.getElementById('povhd-wrap')) {
    const d = document.createElement('div'); d.id = 'povhd-wrap'; d.className = 'page-content page-hidden povhd-wrap';
    d.innerHTML = '<div id="panovhd"></div>'; R.appendChild(d);
  }
  [['left-tabs', 'left'], ['mid-tabs', 'mid'], ['page-tabs', 'right'], ['bot-tabs', 'bot']].forEach(([id, side]) => {
    const row = document.getElementById(id); if (!row || row.querySelector('.page-tab[data-sel="povhd"]')) return;
    const b = document.createElement('button'); b.className = 'page-tab'; b.dataset.sel = 'povhd'; b.dataset.short = 'UPR';
    b.dataset.act = 'selectPanel'; b.dataset.arg = JSON.stringify([side, 'povhd']); b.textContent = 'UPPER'; b.title = '팬더 오버헤드 — 엔진 전기 제어반 · 조명 · 계통 스위치';
    row.insertBefore(b, row.querySelector('.tab-act') || null);
  });
  try { if (typeof SIMPLE_SCREENS !== 'undefined' && !SIMPLE_SCREENS.some(x => x[0] === 'povhd')) SIMPLE_SCREENS.push(['povhd', 'UPPER']); } catch (e) { _swallow(e); }
  try { if (typeof applyPanels === 'function') applyPanels(); } catch (e) { _swallow(e); }
  panoBuild();
  // 3D 조종석의 Upper console 단추 — 팬더는 이 오버헤드를 띄운다(15-heli3d.js CKPIT_CON.povhd)
  { const ub = document.getElementById('upperc-btn'); if (ub) ub.dataset.arg = JSON.stringify(['povhd']); }
  setInterval(() => { try { panoBuild(); panoRender(); panoLightApply(); panoApply(); panMemTick(0.5); } catch (e) { _swallow(e); } }, 500);
}
// O/HEAD CONSOLE 조명 노브 → 오버헤드 판 밝기(밤에는 크게 · 낮에는 조금)
function panoLightApply() {
  const h = document.getElementById('panovhd'); if (!h) return;
  let night = false; try { night = env.tod === 'NIGHT' || env.tod === 'DUSK'; } catch (e) { _swallow(e); }
  const n = Number.isFinite(+pano.lt.ohead) ? +pano.lt.ohead : 6, b = 1 - (1 - n / 10) * (night ? 0.75 : 0.3);
  const f = `brightness(${b.toFixed(2)})`; if (h.style.filter !== f) h.style.filter = f;
}

// ══════════════════════════════════════════════════════
// 조종간(창 탭 CONTROL · 35-kuhgrip.js gripPanelRender 가 부른다) — 사진 · 교범 19.2.4
//   사이클릭: 1 외부 하중 투하 · 2 AP 끊기 · 3 AP BEEP TRIM(4방향) · 4 인공 감각 해제(TRIM REL) · 5 커플러 해제(CPL REL) · 6 무전 PTT(빨간 방아쇠) · 7 속도 유지(IAS)
//   컬렉티브: FLOAT(빨간 단추 — 비상 플로트 · 콘솔 EMER FLOAT ARMED 일 때) · COLL REL · OEI HI-LO · OEI CONT
//   단추는 흰수리 손잡이와 같은 동작(kgPress — 35-kuhgrip.js)으로 이어진다
// ══════════════════════════════════════════════════════
// ── 조종간 그림(교범 7.6 FLIGHT CONTROLS 그림) — 조종석 작은 그림 · 팝아웃 · CONTROL 창이 함께 쓴다(35-kuhgrip.js 가 있으면 부른다)
//   크기는 흰수리 그림과 같다(컬렉티브 175×380 · 사이클릭 200×380) — 조종석 자리(KG_MINI)에 그대로 들어간다
const _pgHot = k => { try { return _kgOnK(k); } catch (e) { return false; } };
const _pgBtn = (k, x, y, r, fill, id, ring = '#000') => `<g data-kg="${k}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="${r + 2.5}" fill="#0b0c0d" stroke="${_pgHot(k) ? '#7dff3a' : ring}" stroke-width="${_pgHot(k) ? 2.5 : 1.2}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/></g>`;
const _pgLead = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#9aa0a6" stroke-width=".7" opacity=".8"/>`;
// 사진(팬더 실기) 결 — 손잡이는 반들거리는 검정(위에서 비치는 줄 빛) · 머리의 동그란 홈 단추(코올리 햇) · 분홍 버섯 단추 · 검은 이름표에 흰 글자
const _pgTag = (x, y, t, w) => { w = w || t.length * 4.1 + 8; return `<rect x="${x - w / 2}" y="${y - 5}" width="${w}" height="10" rx="1.5" fill="#0b0b0c" stroke="#3a3c40" stroke-width=".6"/><text x="${x}" y="${y + 2.3}" font-size="6" font-weight="bold" fill="#f2f2f0" text-anchor="middle" font-family="Arial, sans-serif">${t}</text>`; };
const _pgDome = (k, x, y, r, id) => `<g${k ? ` data-kg="${k}" style="cursor:pointer"` : ''}><circle cx="${x + 1}" cy="${y + 2}" r="${r + 2.5}" fill="#000" opacity=".55"/><circle cx="${x}" cy="${y}" r="${r + 2}" fill="#0b0b0c" stroke="${_pgHot(k) ? '#7dff3a' : '#2c2e31'}" stroke-width="${_pgHot(k) ? 2.2 : 1}"/>` +
  `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#kg-knob${id})"/>` + [0.82, 0.62, 0.42, 0.22].map(f => `<circle cx="${x}" cy="${y}" r="${(r * f).toFixed(1)}" fill="none" stroke="#000" stroke-opacity=".75" stroke-width=".9"/><circle cx="${x - 0.4}" cy="${y - 0.6}" r="${(r * f).toFixed(1)}" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width=".6"/>`).join('') + '</g>';
const _pgPink = (k, x, y, r, id) => `<g data-kg="${k}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="${r + 5}" fill="#060607" stroke="${_pgHot(k) ? '#7dff3a' : '#34363a'}" stroke-width="${_pgHot(k) ? 2.2 : 1.2}"/><circle cx="${x}" cy="${y}" r="${r + 2.5}" fill="#141516"/>` +
  `<circle cx="${x}" cy="${y + 0.8}" r="${r}" fill="url(#kg-pink${id})"/><ellipse cx="${x - r * 0.3}" cy="${y - r * 0.35}" rx="${r * 0.38}" ry="${r * 0.22}" fill="#fff" opacity=".35"/></g>`;
const _pgShine = (d, w = 3) => `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="${w}" stroke-linecap="round"/>`;
function panCollSvg(id = '') {
  // 사진(실기 컬렉티브) — 머리 상자 두 줄: 위 SHEAR(빨간 덮개) · BEAM 토글(OFF · RTRCT) / 아래 HARPOON 렌즈 · 미끄럼 단추 · 세로 SPARE · 홈 단추
  //   머리 밑 은빛 명판(S.N.I.R.G.E.) · 손잡이 가운데 이음줄 · 왼쪽 빨간 단추 · 오른쪽 검은 돌기 · 빨강/흰 고리 · 아래 작은 검은 상자(토글 · 노브)
  const L = (x, y, t, a = 'middle', s = 5.8, c = '#e9ecef') => _kgLab(x, y, t, s, a, c);
  const ldg = (pano.ldgLt || 'OFF'), oei = (() => { try { return typeof simEng !== 'undefined' && simEng === 1 ? 'OEI ' + simOeiMode : 'AEO'; } catch (e) { return 'AEO'; } })();
  let fl = ''; try { fl = panr.float === 'ARMED' ? (panr.floatInfl ? 'FLOATS INFLATED' : 'FLOAT ARMED') : 'FLOAT OFF'; } catch (e) { _swallow(e); }
  let hp = 'OFF'; try { hp = (typeof pans !== 'undefined' && pans.harp) || 'OFF'; } catch (e) { _swallow(e); }
  const cut = typeof ovhdState !== 'undefined' && ovhdState.cableCut === 'CUT', cov = (panGripPress._hc || 0) > performance.now();
  const lev = ldg === 'ON' ? -1 : ldg === 'RET' ? 1 : 0, wip = pano.sw.wipers === 'ON';
  const hot = k => _pgHot(k), ring = k => hot(k) ? 'stroke="#7dff3a" stroke-width="2.2"' : 'stroke="#2c2e31" stroke-width="1"';
  return `<svg viewBox="-12 0 224 420" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block;overflow:visible">${_kgDefs(id)}
  <!-- 손잡이(반들거리는 검정 · 가운데 이음줄) -->
  <path d="M70 188 C66 230 74 262 76 300 L74 420 H126 L124 300 C126 262 134 230 130 188 Z" fill="url(#kg-gloss${id})" stroke="#000" stroke-width="1.5"/>
  <path d="M100 196 C100 250 101 300 100 420" stroke="#000" stroke-width="1.4" opacity=".8"/><path d="M102 196 C102 250 103 300 102 420" stroke="#fff" stroke-opacity=".08" stroke-width="1"/>
  ${_pgShine('M80 200 C78 236 84 266 85 300 L84 412', 3.5)}${_pgShine('M118 204 C120 236 116 266 116 296', 1.4)}
  <!-- 머리 상자(닳은 검은 금속 · 오른쪽 아래가 둥글게 내려온다) -->
  <path d="M16 24 Q16 10 30 10 H172 Q186 10 186 24 L186 146 Q186 192 150 194 H48 Q20 194 18 168 Z" fill="url(#kg-boxm${id})" stroke="#000" stroke-width="2"/>
  <path d="M20 25 Q20 14 30 14 H172 Q182 14 182 25" fill="none" stroke="#8a8c90" stroke-opacity=".55" stroke-width="1.4"/>
  <path d="M18 74 H186" stroke="#000" stroke-opacity=".5" stroke-width="1.2"/>
  <!-- SHEAR — 은빛 받침에 빨간 덮개(덮개를 열고 다시 누르면 호이스트 케이블 절단) -->
  <g data-kg="hcut" style="cursor:pointer"><title>HOIST CABLE CUTTER(SHEAR) — 덮개를 열고 다시 누르면 호이스트 케이블 절단</title><path d="M24 22 H38 V60 H24 Z M24 22 H112 V30 H38" fill="#8a8478" stroke="#2a2824" stroke-width=".8"/><rect x="30" y="30" width="80" height="30" rx="2" fill="#050506" stroke="#2c2e31"/>
    <circle cx="70" cy="45" r="6" fill="${cut ? '#5a0d06' : 'url(#kg-red' + id + ')'}"/>
    <g transform="translate(40 ${cov ? 16 : 26})"><path d="M0 3 Q0 0 4 0 H64 Q70 0 70 6 V${cov ? 12 : 34} H0 Z" fill="url(#kg-redl${id})" stroke="#5a0d06"/>${_pgShine('M5 4H62', 1.8)}
      <rect x="20" y="${cov ? 3 : 12}" width="34" height="10" rx="1" fill="#1a1a1c" stroke="#6a6458" stroke-width=".6"/><text x="37" y="${cov ? 10.2 : 19.2}" font-size="6.6" font-weight="bold" fill="#e8dcc0" text-anchor="middle" font-family="Arial">SHEAR</text></g></g>
  ${cut ? L(70, 70, 'CABLE CUT', 'middle', 5.5, '#ff6a5a') : ''}
  <!-- BEAM(착륙등) — 토글: 위 ON · 가운데 OFF · 아래 RTRCT(사진: 오른쪽에 세로 OFF · 아래 RTRCT 이름표) -->
  ${_pgTag(148, 20, 'BEAM', 40)}${_pgTag(148, 66, 'RTRCT', 36)}${L(128, 36, 'ON', 'middle', 5, '#c9ccd0')}
  ${['O', 'F', 'F'].map((c, i) => L(170, 36 + i * 6.5, c, 'middle', 5.6)).join('')}
  <circle cx="148" cy="43" r="8" fill="#1a1a1b" stroke="#9a9a9e"/><circle cx="148" cy="43" r="4.5" fill="#77777b"/>
  <path d="M146.4 43 L145.6 ${43 + (lev === 0 ? -13 : lev * 14)} L150.4 ${43 + (lev === 0 ? -13 : lev * 14)} L149.6 43 Z" fill="#d9dbdd" stroke="#333" stroke-width=".6"/>
  <rect data-kg="ldgOnP" x="118" y="26" width="24" height="16" fill="transparent" style="cursor:pointer"/><rect data-kg="ldgOffP" x="156" y="30" width="26" height="22" fill="transparent" style="cursor:pointer"/><rect data-kg="ldgRetP" x="128" y="54" width="40" height="18" fill="transparent" style="cursor:pointer"/>
  <!-- HARPOON(갑판 고정 — 렌즈 단추 · 옆 은빛 받침) -->
  ${_pgTag(44, 84, 'HARPOON', 38)}
  <rect x="62" y="98" width="5" height="40" rx="2" fill="#8a8478" stroke="#2a2824" stroke-width=".6"/>
  <g data-kg="harp" style="cursor:pointer"><circle cx="42" cy="118" r="17" fill="#08080a" stroke="${hp === 'ARMED' ? '#3cff6a' : hp === 'LOCKED' ? '#ffb000' : '#3a3c40'}" stroke-width="${hp === 'OFF' ? 1.4 : 2.6}"/><circle cx="42" cy="118" r="12.5" fill="url(#kg-lens${id})"/><circle cx="42" cy="118" r="6" fill="#000" opacity=".35"/><ellipse cx="37" cy="112" rx="4.4" ry="2.6" fill="#fff" opacity=".35"/></g>
  ${L(42, 146, hp === 'OFF' ? '' : 'HRPN ' + hp, 'middle', 5, hp === 'ARMED' ? '#3cff6a' : '#ffb000')}
  <!-- 미끄럼 단추(COLL TRIM ▲ ▼ — 줄무늬 손잡이) -->
  <rect x="80" y="82" width="34" height="82" rx="3" fill="#050506" stroke="#3a3c40"/><rect x="85" y="86" width="24" height="74" rx="2" fill="#17181a"/>
  <g style="cursor:pointer"><g data-kg="collUp"><rect x="84" y="86" width="26" height="36" rx="2" fill="${hot('collUp') ? '#4a5a3a' : '#8e9196'}" stroke="#222"/>${[90, 93, 96, 99, 102, 105].map(y => `<path d="M87 ${y}H107" stroke="#3a3b3d" stroke-width="1"/>`).join('')}</g>
    <g data-kg="collDn"><path d="M88 124 H106 L108 160 H86 Z" fill="${hot('collDn') ? '#4a5a3a' : '#a7aaae'}" stroke="#222"/>${[134, 138, 142, 146, 150, 154].map(y => `<path d="M89 ${y}H105" stroke="#55575a" stroke-width=".9"/>`).join('')}</g></g>
  ${L(97, 172, 'COLL TRIM ▲/▼', 'middle', 4.6, '#c9ccd0')}
  ${['S', 'P', 'A', 'R', 'E'].map((c, i) => L(126, 96 + i * 9, c, 'middle', 6)).join('')}<rect x="120" y="86" width="12" height="50" fill="none" stroke="#3a3c40" stroke-width=".6"/>
  <!-- 홈 단추(SPARE — 회색 테 · 동심원 홈) -->
  <circle cx="160" cy="120" r="19" fill="#0b0b0c" stroke="#2c2e31"/><circle cx="160" cy="120" r="15" fill="none" stroke="#9a9a9e" stroke-width="2.4"/>${_pgDome('spareC1', 160, 120, 11, id)}
  <!-- 머리 밑 은빛 명판 -->
  <rect x="58" y="180" width="76" height="11" rx="1" fill="#b9b6ae" stroke="#4a4842" stroke-width=".6"/><text x="96" y="188" font-size="5.4" font-weight="bold" fill="#1a1a1a" text-anchor="middle" font-family="Arial">S.N.I.R.G.E.  F7794</text>
  <!-- 손잡이 둘레 — 왼쪽 빨간 단추(FLOAT) · 오른쪽 검은 돌기(OEI HI/LO) · GO AROUND · COLL RELEASE 상자 · OEI CONT -->
  <g data-kg="float" style="cursor:pointer"><rect x="60" y="206" width="10" height="16" rx="3" fill="#0b0b0c" stroke="${hot('float') ? '#7dff3a' : '#000'}"/><rect x="61.5" y="208" width="7" height="12" rx="2.5" fill="url(#kg-red${id})"/></g>${_pgLead(60, 214, 40, 214)}${L(38, 216, 'FLOAT', 'end', 5.8, '#ff8a80')}
  <g data-kg="oei" style="cursor:pointer"><path d="M128 220 L142 214 Q148 212 148 218 L148 230 Q148 236 142 234 L128 230 Z" fill="#141516" ${ring('oei')}/>${_pgShine('M132 219 L144 216', 1)}</g>${_pgLead(148, 224, 160, 224)}${L(162, 222, 'OEI HI/LO', 'start', 5.6)}${L(162, 229, oei, 'start', 5.4, oei !== 'AEO' ? '#ffd23a' : '#7d858c')}
  ${_pgBtn('ga', 90, 250, 6.5, `url(#kg-white${id})`)}${_pgLead(83, 250, 40, 250)}${L(38, 252, 'GO AROUND', 'end', 5.6)}
  <g data-kg="collRel" style="cursor:pointer"><rect x="122" y="262" width="26" height="40" rx="3" fill="#0e0f10" stroke="${hot('collRel') ? '#7dff3a' : '#000'}" stroke-width="${hot('collRel') ? 2.2 : 1.2}"/>${_pgShine('M125 266V298', 1)}<circle cx="135" cy="282" r="6" fill="url(#kg-knob${id})" stroke="#000"/></g>${_pgLead(148, 280, 160, 280)}${L(162, 278, 'COLL', 'start', 5.6)}${L(162, 285, 'RELEASE', 'start', 5.6)}
  ${_pgBtn('oeiCont', 92, 296, 6, `url(#kg-knob${id})`)}${_pgLead(85, 296, 40, 296)}${L(38, 298, 'OEI CONT', 'end', 5.6)}
  <!-- 빨강/흰 고리(사진 — 칠이 닳은 붉은 띠) -->
  <path d="M62 318 Q62 312 68 312 H132 Q138 312 138 318 V340 Q138 346 132 346 H68 Q62 346 62 340 Z" fill="#d8d2c8" stroke="#1a1a1a"/>
  <path d="M64 314 H97 V344 H64 Z" fill="#c8281e" opacity=".88"/><path d="M103 314 H136 V344 H103 Z" fill="#c8281e" opacity=".7"/>
  ${Array.from({ length: 46 }, (_, i) => [64 + (i * 37) % 72, 315 + (i * 53) % 29, 0.5 + (i % 4) * 0.35]).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r.toFixed(2)}" fill="#efe9e0" opacity=".7"/>`).join('')}
  <path d="M100 312 V346" stroke="#000" stroke-width="2"/><circle cx="66" cy="329" r="2.4" fill="#000"/>
  <!-- 작은 검은 상자 — 토글(WINDSHIELD WIPER) · 노브(SPARE) -->
  <rect x="44" y="358" width="30" height="46" rx="2" fill="#0e0f10" stroke="#000"/>${_pgShine('M47 361V400', 1)}
  <g data-kg="wiper" style="cursor:pointer"><title>WINDSHIELD WIPER — 와이퍼 ON / OFF</title><rect x="44" y="384" width="30" height="20" fill="transparent"/><circle cx="56" cy="394" r="4" fill="#77777b" stroke="#222"/><path d="M55 394 L${wip ? 52 : 60} ${wip ? 384 : 404} L${wip ? 55.5 : 62.5} ${wip ? 384 : 404} L57 394 Z" fill="#d9dbdd" stroke="#333" stroke-width=".5"/></g>
  ${_pgBtn('spareC2', 60, 370, 4.5, `url(#kg-knob${id})`)}
  ${_pgLead(44, 394, 30, 394)}${L(28, 392, 'WINDSHIELD', 'end', 5.4)}${L(28, 399, 'WIPER ' + (wip ? 'ON' : 'OFF'), 'end', 5.4, wip ? '#7dff3a' : '#e9ecef')}
  ${L(170, 382, fl, 'middle', 5.6, /INFL|ARMED/.test(fl) ? '#ffb000' : '#7d858c')}${L(170, 394, 'LDG ' + ldg, 'middle', 5.6, ldg === 'ON' ? '#7dff3a' : '#7d858c')}
</svg>`;
}
function panCyclicSvg(id = '') {
  // 사진(실기 사이클릭) — 머리: 왼쪽으로 튀어나온 큰 홈 단추(AP BEEP TRIM 4방향) · 위 · 아래 홈 단추 · 가운데 빨간 덮개(SPARE 글씨) ·
  //   오른쪽 깊은 통의 분홍 버섯 단추 둘 / 손잡이 앞: TRIM · TRIM REL 이름표 · 원통 단추 · 꼭지 단추 · CPL REL · SPARE 원통 · 아래 별 나사
  const L = (x, y, t, a = 'middle', s = 5.8, c = '#e9ecef') => _kgLab(x, y, t, s, a, c);
  const beep = (k, pts) => `<polygon data-kg="${k}" points="${pts}" fill="${_pgHot(k) ? '#7dff3a' : '#d9dcdf'}" style="cursor:pointer"/>`;
  let ias = false; try { ias = typeof iasModeOn === 'function' && iasModeOn(); } catch (e) { _swallow(e); }
  let gs = false; try { gs = typeof gspdOn !== 'undefined' && gspdOn; } catch (e) { _swallow(e); }
  const pttOn = _pgHot('ptt');
  const cyl = (k, x, y, w, h, hotK) => `<g${k ? ` data-kg="${k}" style="cursor:pointer"` : ''}><ellipse cx="${x + 1}" cy="${y + h + 1}" rx="${w / 2 + 2}" ry="${w * 0.3 + 1}" fill="#000" opacity=".5"/>` +
    `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" fill="#1c1d1f" stroke="${_pgHot(hotK || k) ? '#7dff3a' : '#000'}" stroke-width="${_pgHot(hotK || k) ? 1.8 : .8}"/><ellipse cx="${x}" cy="${y + h}" rx="${w / 2}" ry="${w * 0.3}" fill="#121314"/>` +
    `<ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="${w * 0.3}" fill="#3a3b3e" stroke="#000" stroke-width=".6"/><path d="M${x - w / 2 + 2} ${y + 2}V${y + h - 1}" stroke="#fff" stroke-opacity=".25" stroke-width="1.4"/></g>`;
  return `<svg viewBox="0 0 200 380" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block;overflow:visible">${_kgDefs(id)}
  <!-- 손잡이 몸통(앞으로 굽음 · 반들거리는 검정) -->
  <path d="M74 118 C66 170 72 210 96 238 C116 262 120 300 112 380 H154 C160 300 154 252 144 224 C134 194 140 152 154 106 Z" fill="url(#kg-gloss${id})" stroke="#000" stroke-width="1.5"/>
  ${_pgShine('M80 130 C76 172 84 206 104 232 C120 254 124 290 120 372', 4)}${_pgShine('M146 120 C138 158 142 196 150 222', 1.6)}
  <!-- 머리(검정 · 닳은 가장자리 · 왼쪽 아래로 큰 홈 단추 혹) -->
  <path d="M34 58 C34 34 60 18 100 18 C140 18 168 32 168 60 C168 92 152 112 132 120 H76 C70 120 62 116 56 110 C40 108 24 96 24 80 C24 70 28 62 34 58 Z" fill="url(#kg-gloss${id})" stroke="#000" stroke-width="2"/>
  ${_pgShine('M46 50 C52 32 74 24 100 23', 2.6)}<path d="M40 60 C46 40 70 30 98 28" fill="none" stroke="#8a8c90" stroke-opacity=".3" stroke-width="1"/>
  ${_pgTag(104, 112, 'CPL', 22)}
  <!-- 홈 단추 셋 — 위 SPARE · 왼쪽 큰 것 AP BEEP TRIM(4방향 · 가운데 꼭지) · 아래 GSTC/SAS -->
  ${_pgDome('spareY1', 74, 42, 10, id)}${_pgLead(64, 38, 38, 22)}${L(36, 20, 'SPARE', 'end')}
  <g style="cursor:pointer"><circle cx="44" cy="80" r="19" fill="#0b0b0c" stroke="#2c2e31"/>${_pgDome('', 44, 80, 15, id)}<circle cx="44" cy="80" r="4" fill="#2a2b2d" stroke="#000"/><circle cx="43" cy="79" r="1.6" fill="#77787b"/>
    ${beep('beepF', '44,62 40,67 48,67')}${beep('beepA', '44,98 40,93 48,93')}${beep('beepL', '26,80 31,76 31,84')}${beep('beepR', '62,80 57,76 57,84')}
    <rect data-kg="beepF" x="34" y="60" width="20" height="12" fill="transparent"/><rect data-kg="beepA" x="34" y="88" width="20" height="12" fill="transparent"/><rect data-kg="beepL" x="24" y="70" width="12" height="20" fill="transparent"/><rect data-kg="beepR" x="52" y="70" width="12" height="20" fill="transparent"/></g>
  ${_pgLead(26, 92, 18, 104)}${L(16, 110, 'AP BEEP TRIM', 'end')}
  ${_pgDome('gstc', 78, 94, 9, id)}${_pgLead(72, 102, 30, 124)}${L(28, 124, 'GSTC/SAS', 'end')}${L(28, 131, 'engage-disengage', 'end', 4.6)}
  <!-- 가운데 빨간 덮개(사진 글씨 SPARE — 이 기체에서는 ICS ALT 송신) -->
  <g data-kg="ptt" style="cursor:pointer"><rect x="96" y="20" width="22" height="10" rx="2" fill="#2a2a2c" stroke="#000"/>
    <path d="M98 22 L116 22 L117 74 L99 74 Z" fill="${pttOn ? '#7dff3a' : 'url(#kg-redl' + id + ')'}" stroke="#4a0a06"/>${_pgShine('M101 26 L102 70', 1.4)}
    <rect x="99.5" y="38" width="16" height="9" rx="1" fill="#1a1a1b" stroke="#6a6458" stroke-width=".5"/><text x="107.5" y="44.6" font-size="5" font-weight="bold" fill="#e8dcc0" text-anchor="middle" font-family="Arial">SPARE</text></g>
  ${_pgLead(116, 24, 160, 6)}${L(162, 4, 'SPARE', 'start')}${L(162, 11, '(ICS ALT)', 'start', 5, pttOn ? '#7dff3a' : '#9aa0a6')}
  <!-- 오른쪽 분홍 버섯 단추 — 깊은 통(CARGO SLING RELEASE) · 아래(AP/SAS disengage) -->
  <circle cx="142" cy="40" r="15" fill="#050506" stroke="#3a3c40" stroke-width="1.6"/><circle cx="142" cy="40" r="12" fill="#0e0f10"/>${_pgPink('jett', 142, 40, 7.5, id)}${_pgLead(156, 32, 162, 22)}${L(164, 22, 'CARGO SLING', 'start')}${L(164, 29, 'RELEASE', 'start')}
  ${_pgPink('apCut', 146, 78, 7, id)}${_pgLead(156, 78, 164, 74)}${L(166, 72, 'AP/SAS', 'start')}${L(166, 79, 'disengage', 'start', 5)}
  ${_pgBtn('spdHold', 118, 98, 5.5, `url(#kg-knob${id})`, id, ias || gs ? '#3cff6a' : '#000')}${_pgLead(124, 100, 164, 108)}${L(166, 106, 'SPARE', 'start')}${L(166, 113, '(IAS/G.SPD)', 'start', 5, ias || gs ? '#3cff6a' : '#9aa0a6')}
  <!-- 손잡이 앞 — TRIM · TRIM REL 이름표 · 원통 단추(TRIM REL) · 꼭지 단추(CPL REL) · SPARE 원통 -->
  ${_pgTag(106, 134, 'TRIM', 24)}${_pgTag(110, 147, 'TRIM REL', 40)}
  ${cyl('ftr', 84, 150, 12, 12)}${_pgLead(77, 158, 34, 150)}${L(32, 148, 'Artificial', 'end')}${L(32, 155, 'load release', 'end')}
  <g data-kg="apDis" style="cursor:pointer"><circle cx="104" cy="176" r="9" fill="#0b0b0c" stroke="${_pgHot('apDis') ? '#7dff3a' : '#2c2e31'}" stroke-width="${_pgHot('apDis') ? 2.2 : 1}"/><circle cx="104" cy="176" r="6.5" fill="url(#kg-knob${id})"/><circle cx="104" cy="174" r="2.6" fill="#3a3b3e" stroke="#000" stroke-width=".6"/></g>
  ${_pgTag(110, 192, 'CPL REL', 36)}${_pgLead(95, 176, 34, 178)}${L(32, 176, 'UPPER mode', 'end')}${L(32, 183, 'RELEASE', 'end')}
  ${cyl('spareY2', 104, 204, 12, 10)}${_pgTag(110, 226, 'SPARE', 28)}${_pgLead(97, 210, 34, 214)}${L(32, 216, 'SPARE', 'end')}
  <circle cx="126" cy="254" r="7" fill="#0b0b0c" stroke="#2c2e31"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * Math.PI / 4; return `<path d="M${(126 + Math.cos(a) * 2).toFixed(1)} ${(254 + Math.sin(a) * 2).toFixed(1)}L${(126 + Math.cos(a) * 6).toFixed(1)} ${(254 + Math.sin(a) * 6).toFixed(1)}" stroke="#55575a" stroke-width="1"/>`; }).join('')}
  ${L(132, 300, ias ? 'IAS HOLD' : gs ? 'G.SPD' : '', 'middle', 6.5, '#3cff6a')}
</svg>`;
}
function panGripHtml() {
  return `<div class="grip-row"><div class="grip-cell"><div class="grip-t">COLLECTIVE (AS565)</div><div>${panCollSvg('gc')}</div></div><div class="grip-cell"><div class="grip-t">CYCLIC (AS565)</div><div>${panCyclicSvg('gy')}</div></div></div>`;
}
// 손잡이 단추 중 팬더에만 있는 것(35-kuhgrip.js kgPress 가 먼저 묻는다) — 처리했으면 true
function panGripPress(k) {
  if (k === 'harp') { try { if (typeof panSysHit === 'function') panSysHit('harpoon'); } catch (e) { _swallow(e); } try { if (typeof gripPanelRender === 'function') gripPanelRender(); } catch (e) { _swallow(e); } return true; }   // 컬렉티브 HARPOON(사진) — ARMED ⇄ 풀림(48c)
  if (k === 'jett') { try { uiToast('EXT LOAD JETTISON — 화물 고리(외부 하중) 투하', 'warn', 2200); if (typeof fdrNote === 'function') fdrNote('외부 하중 투하'); } catch (e) { _swallow(e); } return true; }
  // 교범 7.6 · 9.21 — 컬렉티브: GO AROUND(G/A · T.UP) · 착륙등 · 호이스트 케이블 절단(덮개) · 와이퍼 · COLL REL(컬렉티브 채널 · 커플 모드 풀기)
  //                    사이클릭: GSTC/SAS 걸기 · 풀기 · IAS / G.SPD 유지(느리면 G.SPD)
  const toast = (m, kd = '', ms = 1800) => { try { uiToast(m, kd, ms); } catch (e) { _swallow(e); } };
  if (k === 'ga') { try { if (gaOn) { gaRelease(); toast('GO AROUND 풀림'); } else { gaEngage(); toast('GO AROUND — G/A(T.UP) 모드', '', 1800); } } catch (e) { _swallow(e); } return true; }
  // LEFT LIGHT SELECT(하부 콘솔 · 48d) 가 CO-PILOT 이면 착륙등은 부조종사 컬렉티브가 맡는다 — 기장 컬렉티브의 착륙등 조작은 듣지 않는다
  if (/^ldg/.test(k) && typeof plc !== 'undefined' && plc.leftLt === 'COP') { toast('LEFT LIGHT SELECT — CO-PILOT: 착륙등은 부조종사 컬렉티브가 조작합니다(하부 콘솔 노브를 PILOT 으로)', 'warn', 2400); return true; }
  if (k === 'ldgLt') k = pano.ldgLt === 'ON' ? 'ldgOffP' : 'ldgOnP';   // 예전 단추(한 번에 켜고 끄기)
  if (k === 'ldgOnP' || k === 'ldgOffP' || k === 'ldgRetP') {   // LANDING LIGHT ON / OFF / RETRACT — 3D 착륙등(35-kuhgrip.js kgLdgSet)
    pano.ldgLt = { ldgOnP: 'ON', ldgOffP: 'OFF', ldgRetP: 'RET' }[k]; _panoSave();
    try { if (typeof kgLdgSet === 'function') kgLdgSet(pano.ldgLt === 'ON'); if (pano.ldgLt === 'RET' && typeof kgLt !== 'undefined') kgLt.ldgTgt = 0; } catch (e) { _swallow(e); }
    toast(`LANDING LIGHT ${pano.ldgLt === 'RET' ? 'RETRACT(접음)' : pano.ldgLt}`); return true;
  }
  if (k === 'ldgMvL' || k === 'ldgMvR') { toast('착륙등 좌우 조절 — 이 시뮬레이터의 착륙등은 위아래(EXT · RET)만 움직입니다', '', 1800); return true; }
  if (/^spare/.test(k)) return true;   // SPARE — 기능 없음
  if (k === 'wiper') { panoAct('sw:wipers'); toast(`WINDSHIELD WIPER ${pano.sw.wipers}`); return true; }
  if (k === 'hcut') {
    // 24-sar.js 가 읽는 'cableCut'(흰수리 오버헤드 스위치 — 팬더에는 그 스위치가 없어 값만 둔다)
    const now = performance.now(), cut = typeof ovhdState !== 'undefined' && ovhdState.cableCut === 'CUT';
    if (cut) { ovhdState.cableCut = 'NORM'; toast('호이스트 케이블 — 새 케이블(훈련 재설정)'); }
    else if ((panGripPress._hc || 0) > now) { ovhdState.cableCut = 'CUT'; toast('HOIST CABLE CUT — 호이스트 케이블 절단', 'err', 3000); try { if (typeof fdrNote === 'function') fdrNote('호이스트 케이블 절단'); } catch (e) { _swallow(e); } }
    else { panGripPress._hc = now + 4000; toast('HOIST CABLE CUTTER — 덮개 열림 · 다시 누르면 절단', 'warn', 2500); }
    return true;
  }
  if (k === 'gstc') { try { const v = ovhdGet('tfCyc') === 'IN' ? 'OUT' : 'IN'; ovhdSet('tfCyc', v); toast(`GSTC/SAS — ${v === 'IN' ? 'SAS 만(자세 유지 풀림)' : '자세 유지(GSTC) 다시 걸림'}`); } catch (e) { _swallow(e); } return true; }
  if (k === 'spdHold' && (S.spd || 0) < 40) { try { toggleGspd(); toast(`G.SPD ${gspdOn ? '유지' : '풀림'}`, '', 1500); } catch (e) { _swallow(e); } return true; }
  if (k === 'spdHold') { try { simIasToggle(); uiToast(`SPEED HOLD ${iasModeOn() ? 'ON' : 'OFF'}`, '', 1500); } catch (e) { try { uiToast('속도 유지는 SIM 모드에서 씁니다', 'warn', 1800); } catch (er) { _swallow(er); } } return true; }
  if (k === 'oeiCont') {
    try { if (typeof simEng === 'undefined' || simEng !== 1) uiToast('OEI 연속 정격은 한 엔진 상황(OEI)에서만 씁니다', 'warn', 2200); else { simOeiT = simOeiLim(); uiToast('OEI CONT — 연속 정격', '', 2000); } } catch (e) { _swallow(e); }
    return true;
  }
  if (k === 'float') {
    try {
      if (panr.float !== 'ARMED') uiToast('FLOAT — 콘솔 EMER FLOAT 가 ARMED 일 때만 부풀린다', 'warn', 2200);
      else { panr.floatInfl = true; _panrSave(); uiToast('EMERGENCY FLOATS INFLATED — 비상 플로트 팽창', 'warn', 2500); }
    } catch (e) { _swallow(e); }
    return true;
  }
  if (k === 'collRel') { try { if (typeof plc !== 'undefined' && plc.cpl.coll && typeof plcCdvSel === 'function') plcCdvSel('cplC'); else uiToast('COLL REL — 컬렉티브 채널이 이미 풀려 있습니다', '', 1500); } catch (e) { _swallow(e); } return true; }
  return false;
}
// 교관 창(31-ios.js) — 이 상태를 미러로 받고 · 위 조작은 교육생 창으로 보낸다
try { if (typeof iosMirrorAdd === 'function') iosMirrorAdd(['pano']); if (typeof iosFnAllow === 'function') iosFnAllow(['panoAct', 'panNavSel']); } catch (e) { _swallow(e); }
try { if (typeof iosMirrorTimers === 'function') { iosMirrorTimers('panElUi', () => panElUi, ['shedCov', 'cutCov']); iosMirrorTimers('panHc', () => panGripPress, ['_hc']); } } catch (e) { _swallow(e); }   // 덮개(SHED · CUT · 호이스트 케이블 절단) — 모든 기기에
