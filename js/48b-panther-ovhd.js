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
function panCollSvg(id = '') {
  const L = (x, y, t, a = 'middle', s = 5.8, c = '#e9ecef') => _kgLab(x, y, t, s, a, c);
  const ldg = (pano.ldgLt || 'OFF'), oei = (() => { try { return typeof simEng !== 'undefined' && simEng === 1 ? 'OEI ' + simOeiMode : 'AEO'; } catch (e) { return 'AEO'; } })();
  let fl = ''; try { fl = panr.float === 'ARMED' ? (panr.floatInfl ? 'FLOATS INFLATED' : 'FLOAT ARMED') : 'FLOAT OFF'; } catch (e) { _swallow(e); }
  const cut = typeof ovhdState !== 'undefined' && ovhdState.cableCut === 'CUT', cov = (panGripPress._hc || 0) > performance.now();
  const rock = (k, x, y, w, h) => `<rect data-kg="${k}" x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${_pgHot(k) ? '#5d636a' : '#222528'}" stroke="#555" style="cursor:pointer"/>`;
  const arrow = (k, pts) => `<polygon data-kg="${k}" points="${pts}" fill="${_pgHot(k) ? '#7dff3a' : '#e9ecef'}" style="cursor:pointer"/>`;
  return `<svg viewBox="0 0 175 380" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block;overflow:visible">${_kgDefs(id)}
  <path d="M60 196 C58 236 70 262 74 300 L72 380 H112 L114 300 C118 262 128 232 126 196 Z" fill="url(#kg-tube${id})" stroke="#000" stroke-width="1.5"/>
  <path d="M14 26 Q14 10 30 10 H150 Q166 10 166 26 L162 168 Q160 196 132 200 H52 Q20 198 16 170 Z" fill="url(#kg-plate${id})" stroke="#000" stroke-width="2"/>
  <path d="M18 27 Q18 14 30 14 H150 Q162 14 162 27 L158 167" fill="none" stroke="#5a6067" stroke-width="1"/>
  ${[[24, 22], [156, 22], [26, 186], [152, 186]].map(([x, y]) => _kgScrew(x, y)).join('')}
  <!-- 윗줄 — SPARE · HOIST CABLE CUTTER(덮개) · LANDING LIGHT ON/OFF/RETRACT -->
  ${L(40, 30, 'SPARE')}${_pgBtn('spareC1', 40, 44, 6, `url(#kg-knob${id})`)}
  ${L(88, 24, 'HOIST CABLE', 'middle', 5.4)}${L(88, 31, 'CUTTER', 'middle', 5.4)}
  <g data-kg="hcut" style="cursor:pointer"><rect x="76" y="36" width="24" height="22" rx="3" fill="${cut ? '#5a0d06' : '#111'}" stroke="#000"/><circle cx="88" cy="47" r="7" fill="url(#kg-red${id})"/>
    <rect x="74" y="${cov ? 24 : 34}" width="28" height="${cov ? 8 : 26}" rx="3" fill="#c22a1c" fill-opacity="${cov ? 0.55 : 0.85}" stroke="#5a0d06"/></g>
  ${cut ? L(88, 68, 'CABLE CUT', 'middle', 5.5, '#ff6a5a') : ''}
  ${L(138, 24, 'LDG LT', 'middle', 5.6)}${L(152, 38, 'ON', 'start', 5)}${L(152, 52, 'OFF', 'start', 5)}${L(152, 66, 'RET', 'start', 5)}
  <rect x="128" y="30" width="20" height="42" rx="3" fill="#0b0c0d" stroke="#666"/>
  <rect data-kg="ldgOnP" x="130" y="32" width="16" height="12" rx="2" fill="${ldg === 'ON' ? '#3a5a2a' : '#222528'}" style="cursor:pointer"/>
  <rect data-kg="ldgOffP" x="130" y="45" width="16" height="12" rx="2" fill="${ldg === 'OFF' ? '#4a4f54' : '#222528'}" style="cursor:pointer"/>
  <rect data-kg="ldgRetP" x="130" y="58" width="16" height="12" rx="2" fill="${ldg === 'RET' ? '#5a4a1a' : '#222528'}" style="cursor:pointer"/>
  <!-- COLLECTIVE BEEP TRIM(왼쪽) · LANDING LIGHT MANEUVERING CONTROL(오른쪽) -->
  ${L(34, 80, 'COLL BEEP', 'middle', 5.4)}${L(34, 87, 'TRIM', 'middle', 5.4)}
  <rect x="24" y="92" width="20" height="44" rx="3" fill="#0b0c0d" stroke="#666"/>${rock('collUp', 26, 94, 16, 19)}${rock('collDn', 26, 115, 16, 19)}${L(34, 106, '▲', 'middle', 7, '#cfd4d9')}${L(34, 128, '▼', 'middle', 7, '#cfd4d9')}
  ${L(126, 82, 'LDG LT', 'middle', 5.4)}${L(126, 89, 'MANEUVERING', 'middle', 5)}
  <circle cx="126" cy="114" r="20" fill="#141618" stroke="#000"/>${_kgRibbed(126, 114, 10, id)}
  ${arrow('ldgRet', '126,94 121,101 131,101')}${arrow('ldgExt', '126,134 121,127 131,127')}${arrow('ldgMvL', '106,114 113,109 113,119')}${arrow('ldgMvR', '146,114 139,109 139,119')}
  <!-- OEI HI/LO · SPARE -->
  ${L(42, 152, 'OEI HI/LO', 'middle', 5.6)}${_pgBtn('oei', 42, 166, 7, `url(#kg-knob${id})`, id, oei !== 'AEO' ? '#ffd23a' : '#000')}
  ${L(136, 152, 'SPARE')}${_pgBtn('spareC2', 136, 166, 6, `url(#kg-knob${id})`)}
  ${L(88, 160, oei, 'middle', 6.5, oei !== 'AEO' ? '#ffd23a' : '#7d858c')}
  <!-- 손잡이 앞 — GO AROUND · COLLECTIVE RELEASE · OEI CONT · FLOAT(비상 플로트 9.x) · WINDSHIELD WIPER -->
  ${_pgBtn('ga', 66, 214, 7, `url(#kg-white${id})`)}${_pgLead(58, 214, 34, 214)}${L(32, 216, 'GO AROUND', 'end', 5.6)}
  ${_pgBtn('collRel', 120, 222, 7, `url(#kg-knob${id})`)}${_pgLead(128, 222, 142, 222)}${L(144, 220, 'COLL', 'start', 5.6)}${L(144, 227, 'RELEASE', 'start', 5.6)}
  ${_pgBtn('oeiCont', 114, 252, 7, `url(#kg-knob${id})`)}${_pgLead(122, 252, 142, 252)}${L(144, 254, 'OEI CONT', 'start', 5.6)}
  ${_pgBtn('float', 70, 252, 7, `url(#kg-red${id})`)}${_pgLead(62, 252, 34, 252)}${L(32, 254, 'FLOAT', 'end', 5.8, '#ff8a80')}
  <g data-kg="wiper" style="cursor:pointer"><rect x="78" y="276" width="30" height="20" rx="3" fill="${pano.sw.wipers === 'ON' ? '#3a5a2a' : '#222528'}" stroke="#666"/></g>${L(93, 306, 'WINDSHIELD WIPER', 'middle', 5.4)}
  ${L(88, 330, fl, 'middle', 6.2, /INFL|ARMED/.test(fl) ? '#ffb000' : '#7d858c')}${L(88, 342, 'LDG ' + ldg, 'middle', 6.2, ldg === 'ON' ? '#7dff3a' : '#7d858c')}
</svg>`;
}
function panCyclicSvg(id = '') {
  const L = (x, y, t, a = 'middle', s = 5.8, c = '#e9ecef') => _kgLab(x, y, t, s, a, c);
  const beep = (k, pts) => `<polygon data-kg="${k}" points="${pts}" fill="${_pgHot(k) ? '#7dff3a' : '#cfd4d9'}" style="cursor:pointer"/>`;
  let ias = false; try { ias = typeof iasModeOn === 'function' && iasModeOn(); } catch (e) { _swallow(e); }
  let gs = false; try { gs = typeof gspdOn !== 'undefined' && gspdOn; } catch (e) { _swallow(e); }
  return `<svg viewBox="0 0 200 380" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block;overflow:visible">${_kgDefs(id)}
  <!-- 손잡이 몸통(앞으로 굽음) -->
  <path d="M74 118 C66 170 72 210 96 238 C116 262 120 300 112 380 H154 C160 300 154 252 144 224 C134 194 140 152 154 106 Z" fill="url(#kg-tube${id})" stroke="#000" stroke-width="1.5"/>
  <path d="M100 150 C98 186 108 214 124 236" fill="none" stroke="#7a8087" stroke-width="5" stroke-dasharray="1.5 2.5" opacity=".5"/>
  <!-- 머리 -->
  <path d="M40 60 C40 34 66 20 100 20 C138 20 166 34 166 62 C166 92 150 112 130 120 H74 C54 116 40 92 40 60 Z" fill="url(#kg-plate${id})" stroke="#000" stroke-width="2"/>
  ${[[52, 46], [154, 48]].map(([x, y]) => _kgScrew(x, y)).join('')}
  <!-- 위 단추 무리 — SPARE · CARGO SLING RELEASE · GSTC/SAS · AP BEEP TRIM · AP/SAS disengage · IAS/G.SPD -->
  ${_pgBtn('spareY1', 80, 38, 6, `url(#kg-knob${id})`)}${_pgLead(74, 34, 38, 22)}${L(36, 20, 'SPARE', 'end')}
  ${_pgBtn('jett', 122, 34, 7, `url(#kg-red${id})`)}${_pgLead(130, 30, 160, 14)}${L(162, 12, 'CARGO SLING', 'start')}${L(162, 19, 'RELEASE', 'start')}
  ${_pgBtn('gstc', 62, 68, 7, `url(#kg-knob${id})`)}${_pgLead(54, 68, 30, 58)}${L(28, 52, 'GSTC/SAS', 'end')}${L(28, 59, 'engage-', 'end', 5)}${L(28, 65, 'disengage', 'end', 5)}
  <g style="cursor:pointer">${_kgRibbed(96, 72, 14, id)}${beep('beepF', '96,55 91,61 101,61')}${beep('beepA', '96,89 91,83 101,83')}${beep('beepL', '79,72 85,67 85,77')}${beep('beepR', '113,72 107,67 107,77')}
    <rect data-kg="beepF" x="86" y="58" width="20" height="10" fill="transparent"/><rect data-kg="beepA" x="86" y="76" width="20" height="10" fill="transparent"/><rect data-kg="beepL" x="82" y="62" width="10" height="20" fill="transparent"/><rect data-kg="beepR" x="100" y="62" width="10" height="20" fill="transparent"/></g>
  ${_pgLead(80, 82, 30, 92)}${L(28, 94, 'AP BEEP TRIM', 'end')}
  ${_pgBtn('apCut', 140, 66, 7, `url(#kg-red${id})`)}${_pgLead(148, 66, 164, 70)}${L(166, 68, 'AP/SAS', 'start')}${L(166, 75, 'disengage', 'start', 5)}
  ${_pgBtn('spdHold', 128, 100, 6, `url(#kg-knob${id})`, id, ias || gs ? '#3cff6a' : '#000')}${_pgLead(136, 102, 164, 110)}${L(166, 108, 'SPARE', 'start')}${L(166, 115, '(IAS/G.SPD)', 'start', 5, ias || gs ? '#3cff6a' : '#9aa0a6')}
  <!-- 앞쪽 — Artificial load release · UPPER mode RELEASE · SPARE -->
  <g data-kg="ftr" style="cursor:pointer"><path d="M60 122 L72 118 L76 136 L64 140 Z" fill="${_pgHot('ftr') ? '#7dff3a' : '#2a2d30'}" stroke="#000"/></g>${_pgLead(58, 130, 34, 136)}${L(32, 134, 'Artificial', 'end')}${L(32, 141, 'load release', 'end')}
  ${_pgBtn('apDis', 74, 162, 6.5, `url(#kg-white${id})`)}${_pgLead(66, 162, 34, 166)}${L(32, 164, 'UPPER mode', 'end')}${L(32, 171, 'RELEASE', 'end')}
  ${_pgBtn('spareY2', 86, 214, 6, `url(#kg-knob${id})`)}${_pgLead(78, 214, 34, 214)}${L(32, 216, 'SPARE', 'end')}
  <!-- ICS ALT(손가락 방아쇠) -->
  <g data-kg="ptt" style="cursor:pointer"><path d="M150 140 L162 146 L160 176 L148 172 Z" fill="${_pgHot('ptt') ? '#7dff3a' : '#d8323c'}" stroke="#000"/></g>${_pgLead(162, 158, 176, 158)}${L(178, 160, 'ICS ALT', 'start')}
  ${L(132, 300, ias ? 'IAS HOLD' : gs ? 'G.SPD' : '', 'middle', 6.5, '#3cff6a')}
</svg>`;
}
function panGripHtml() {
  return `<div class="grip-row"><div class="grip-cell"><div class="grip-t">COLLECTIVE (AS565)</div><div>${panCollSvg('gc')}</div></div><div class="grip-cell"><div class="grip-t">CYCLIC (AS565)</div><div>${panCyclicSvg('gy')}</div></div></div>`;
}
// 손잡이 단추 중 팬더에만 있는 것(35-kuhgrip.js kgPress 가 먼저 묻는다) — 처리했으면 true
function panGripPress(k) {
  if (k === 'jett') { try { uiToast('EXT LOAD JETTISON — 화물 고리(외부 하중) 투하', 'warn', 2200); if (typeof fdrNote === 'function') fdrNote('외부 하중 투하'); } catch (e) { _swallow(e); } return true; }
  // 교범 7.6 · 9.21 — 컬렉티브: GO AROUND(G/A · T.UP) · 착륙등 · 호이스트 케이블 절단(덮개) · 와이퍼 · COLL REL(컬렉티브 채널 · 커플 모드 풀기)
  //                    사이클릭: GSTC/SAS 걸기 · 풀기 · IAS / G.SPD 유지(느리면 G.SPD)
  const toast = (m, kd = '', ms = 1800) => { try { uiToast(m, kd, ms); } catch (e) { _swallow(e); } };
  if (k === 'ga') { try { if (gaOn) { gaRelease(); toast('GO AROUND 풀림'); } else { gaEngage(); toast('GO AROUND — G/A(T.UP) 모드', '', 1800); } } catch (e) { _swallow(e); } return true; }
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
