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
const PAN_EL_METER = ['EXT', 'BAT', 'GEN 1', 'GEN 2', '~1', '~2'];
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
function panoBuild() {
  const host = document.getElementById('panovhd'); if (!host || host.dataset.built) return;
  host.dataset.built = '1';
  const tg = (key, label, title = '') => `<button class="po-tg" data-po="sw:${key}" title="${title}"><span>${label}</span><b></b></button>`;
  const lt = (key, label) => `<div class="po-lt"><button data-po="lt:${key}:-1">−</button><div><span>${label}</span><b data-pv="lt-${key}"></b></div><button data-po="lt:${key}:1">+</button></div>`;
  const sel3 = (n) => `<div class="po-start"><em>ENG ${n}</em>${['OFF', 'IDLE', 'FLT'].map(p => `<button data-po="start:${n}:${p}">${p}</button>`).join('')}</div>`;
  host.innerHTML =
    `<div class="po-sec po-left"><em class="po-h">LIGHTING</em><div class="po-row">${lt('cplt', 'PNL CPLT')}${lt('ohead', 'O/HEAD CONSOLE')}${lt('plt', 'PNL PLT')}</div>` +
      `<div class="po-grid">${tg('sandFlt', 'SAND FLT')}${tg('cabLt', 'CAB LT')}${tg('notices', 'NOTICES')}${tg('airCond', 'AIR COND')}${tg('cabFan', 'CAB FAN')}${tg('cabFan2', 'CAB FAN')}` +
      `${tg('antiCol', 'ANTI COL', '충돌방지등 — 3D 외부 등화')}${tg('posLts', 'POS LTS', '위치표시등 — 3D 외부 등화')}${tg('ice', 'ICE')}${tg('demist', 'DEMISTING')}${tg('hotAir', 'HOT AIR')}</div></div>` +
    `<div class="po-sec po-ctr"><em class="po-h">ENGINE ELECTRIC CONTROLS</em>` +
      `<div class="po-row"><div class="po-ro" data-pv="ro1"></div><div class="po-ro" data-pv="ro2"></div></div>` +
      `<div class="po-row po-mid"><button class="po-guard" data-po="gov:1" title="거버너 — AUTO(정상) · MANU(컴퓨터 고장 때 · 빨간 덮개)"><span>GOV 1</span><b></b></button>` +
        `<div class="po-rot"><button data-po="sel:-1">◀</button><div><span>MEM · FAULT · PRMTR · PWR CHK</span><b data-pv="sel"></b></div><button data-po="sel:1">▶</button><button data-po="mem:1" title="MEM — 기록 항목 넘기기(교범 3.3: A · B 고장 코드 · C 가동 시간 · E NG 주기 · G/H · J/K OEI · M 토크 차 · N T4 차 · P · R · S · T · X 연료 흐름 · OEI/AEO 최대 토크 · Z 최대 T4)">MEM ▶</button></div>` +
        `<button class="po-tg" data-po="nr365" title="NR 365 — ON: 365rpm(이착륙 · 갑판) · OFF: 가변 NR 345~360rpm"><span>RPM 365</span><b></b></button>` +
        `<button class="po-guard" data-po="gov:2"><span>GOV 2</span><b></b></button></div>` +
      `<div class="po-row po-mid">${sel3(1)}<div class="po-tng"><em>TNG</em>${['TNG1', 'FLT', 'TNG2'].map(p => `<button data-po="tng:${p}">${p}</button>`).join('')}</div>${sel3(2)}</div>` +
      `<div class="po-row po-fire">${[1, 2].map(n => `<div><em>ENG ${n}</em><button class="po-shut" data-po="shut:${n}" title="SHUT — 연료 차단 · 소화 준비">SHUT</button><button class="po-fail" data-po="fail:${n}">FAIL</button></div>`).join('')}` +
        `<button class="po-tg" data-pfire="1" title="FIRE TEST — 누르는 동안 SHUT · FAIL 등"><span>FIRE TEST</span><b>PUSH</b></button></div>` +
      `<em class="po-h">CONTROL QUADRANT</em><div class="po-row">` +
        `<button class="po-tg" data-po="cock:1" title="엔진 1 연료 차단 코크"><span>ENG 1 FUEL</span><b></b></button>` +
        `<button class="po-tg" data-po="sw:rotBrk" title="로터 브레이크 레버 — 170rpm 아래에서만"><span>ROTOR BRAKE</span><b></b></button>` +
        `<button class="po-tg" data-po="cock:2" title="엔진 2 연료 차단 코크"><span>ENG 2 FUEL</span><b></b></button></div></div>` +
    `<div class="po-sec po-right"><em class="po-h">SYSTEMS</em><div class="po-grid">${tg('hydIso', 'HYD ISOLATE', 'NORM · CUT(2번 계통)')}${tg('horn', 'HORN', 'OFF 면 HORN 주의등')}${tg('winch', 'WINCH')}${tg('cargo', 'CARGO')}` +
      `${tg('pitot1', 'PITOT 1')}${tg('pitot2', 'PITOT 2')}${tg('pitot3', 'PITOT 3')}${tg('wipers', 'WIPERS')}${tg('baran', 'BARAN')}${tg('atc', 'ATC')}${tg('msHtr', 'M/S HTR')}${tg('wsIce', 'W/S ANTI ICE')}</div>` +
      `<em class="po-h">ELECTRICAL MANAGEMENT</em><div class="po-grid po-el">` +
        [['inv1', 'INV 1', 'ON · OFF · TRF(다른 인버터로)'], ['gen1', 'GEN 1', 'RST · ON · OFF — 역전류 차단 계전기'], ['bat1', 'BAT RLY 1', '배터리 접촉기 1'], ['bat2', 'BAT RLY 2', '배터리 접촉기 2'], ['gen2', 'GEN 2', 'RST · ON · OFF'], ['inv2', 'INV 2', 'ON · OFF · TRF']]
          .map(([k, t, ti]) => `<button class="po-tg" data-po="el:${k}" title="${t} — ${ti}"><span>${t}</span><b></b></button>`).join('') +
        `<button class="po-tg" data-po="el:reset" title="EMERG RESET — 발전기 비상 재설정"><span>EMERG RESET</span><b>PUSH</b></button>` +
        `<button class="po-guard" data-po="el:shed" title="SHED BUS — 덮개를 열고(한 번) 누르면 필수 아닌 계통 부하 차단"><span>SHED BUS</span><b></b></button>` +
        `<button class="po-tg" data-po="el:meter" title="DC/AC 측정 선택 — EXT · BAT · GEN 1 · GEN 2 · ~1 · ~2"><span>DC / AC</span><b></b></button>` +
        `<div class="po-ro po-elm" data-pv="elm"></div>` +
        `<button class="po-guard" data-po="el:cut" title="EMERGENCY CUT OFF — 안전선 · 덮개를 열고(한 번) 누르면 배터리 · 발전기 · 인버터를 모두 끊는다"><span>EMERGENCY CUT OFF</span><b></b></button>` +
      `</div></div>`;
  host.addEventListener('click', e => { const b = e.target.closest('[data-po]'); if (!b) return; e.stopPropagation(); const a = b.dataset.po; if (a.startsWith('fail:')) return; panoAct(a); });
  const ft = host.querySelector('[data-pfire]');
  if (ft) { ft.addEventListener('pointerdown', e => { e.preventDefault(); pano.fireTest = true; panoRender(); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => ft.addEventListener(ev, () => { if (pano.fireTest) { pano.fireTest = false; panoRender(); } })); }
  panoRender();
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
function panGripHtml() {
  const hot = k => { try { return _kgOnK(k); } catch (e) { return false; } };
  const btn = (k, cx, cy, r, fill, lab, lx, ly, anchor = 'middle') => `<g data-kg="${k}" style="cursor:pointer"><circle cx="${cx}" cy="${cy}" r="${r}" fill="${hot(k) ? '#7dff3a' : fill}" stroke="#000" stroke-width="1.5"/></g>` +
    (lab ? `<text x="${lx}" y="${ly}" font-size="8" font-family="Arial" font-weight="bold" fill="#dfe3e6" text-anchor="${anchor}">${lab}</text>` : '');
  const beep = (k, pts) => `<polygon data-kg="${k}" points="${pts}" fill="${hot(k) ? '#7dff3a' : '#cfd4d9'}" style="cursor:pointer"/>`;
  let oei = ''; try { if (typeof simEng !== 'undefined' && simEng === 1) oei = `OEI ${simOeiMode}${typeof simOeiInfo === 'function' && (simOeiInfo() || {}).cont ? ' CONT' : ''}`; } catch (e) { _swallow(e); }
  let fl = ''; try { fl = panr.float === 'ARMED' ? (panr.floatInfl ? 'FLOATS INFLATED' : 'FLOAT ARMED') : 'FLOAT OFF'; } catch (e) { _swallow(e); }
  const coll = `<svg viewBox="0 0 220 300" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block">
    <path d="M150 150 C190 160 210 200 214 300 H176 C172 220 160 196 130 186 Z" fill="#2a2d31" stroke="#000"/>
    <path d="M20 40 L130 18 L176 60 L170 150 L120 196 L52 186 L14 120 Z" fill="#33373b" stroke="#000" stroke-width="2"/>
    <text x="100" y="12" font-size="10" font-family="Arial" font-weight="bold" fill="#b9c0c6" text-anchor="middle">COLLECTIVE</text>
    ${btn('float', 70, 160, 13, '#e0505a', 'FLOAT', 70, 186)}
    ${btn('collRel', 150, 120, 9, '#15171a', 'COLL REL', 150, 140)}
    ${btn('ga', 36, 112, 9, '#15171a', 'GO AROUND', 36, 132)}
    ${btn('ldgLt', 146, 52, 9, pano.ldgLt === 'ON' ? '#ffe9a8' : '#15171a', 'LDG LT', 146, 72)}
    ${btn('hcut', 96, 34, 8, '#c41f1f', 'HOIST CUT', 96, 28 - 0)}
    ${btn('wiper', 112, 152, 8, '#15171a', 'WIPER', 112, 170)}
    ${btn('oei', 60, 70, 11, '#15171a', 'OEI HI-LO', 60, 94)}
    ${btn('oeiCont', 120, 60, 11, '#15171a', 'OEI CONT', 120, 84)}
    <text x="110" y="236" font-size="10" font-family="Arial" font-weight="bold" fill="${oei ? '#ffd23a' : '#7d858c'}" text-anchor="middle">${oei || 'AEO'}</text>
    <text x="110" y="252" font-size="10" font-family="Arial" font-weight="bold" fill="${/INFL|ARMED/.test(fl) ? '#ffb000' : '#7d858c'}" text-anchor="middle">${fl}</text></svg>`;
  const cyc = `<svg viewBox="0 0 220 300" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block">
    <path d="M70 110 C62 160 70 200 92 230 C110 256 114 280 108 300 H150 C156 280 150 246 140 220 C128 190 134 150 150 104 Z" fill="#2a2d31" stroke="#000"/>
    <path d="M40 20 H170 Q186 20 186 36 L180 104 Q176 120 160 120 H58 Q42 120 40 104 Z" fill="#33373b" stroke="#000" stroke-width="2"/>
    <text x="112" y="14" font-size="10" font-family="Arial" font-weight="bold" fill="#b9c0c6" text-anchor="middle">CYCLIC</text>
    ${btn('jett', 58, 40, 8, '#c41f1f', '1 CARGO REL', 58, 60)}
    ${btn('apCut', 166, 40, 8, '#15171a', '2 AP/SAS DISC', 166, 60)}
    ${btn('gstc', 136, 32, 7, '#15171a', 'GSTC/SAS', 136, 24)}
    <circle cx="112" cy="62" r="20" fill="#15171a" stroke="#000"/>${beep('beepF', '112,44 106,54 118,54')}${beep('beepA', '112,80 106,70 118,70')}${beep('beepL', '94,62 104,56 104,68')}${beep('beepR', '130,62 120,56 120,68')}
    <text x="112" y="96" font-size="8" font-family="Arial" font-weight="bold" fill="#dfe3e6" text-anchor="middle">3 AP BEEP TRIM</text>
    ${btn('ftr', 150, 100, 8, '#15171a', '4 TRIM REL', 172, 116, 'start')}
    ${btn('apDis', 100, 160, 9, '#15171a', '5 UPPER MODE REL', 80, 182, 'end')}
    <g data-kg="ptt" style="cursor:pointer"><path d="M56 128 L74 124 L74 150 L60 150 Z" fill="${hot('ptt') ? '#7dff3a' : '#d8323c'}" stroke="#000"/></g>
    <text x="50" y="164" font-size="8" font-family="Arial" font-weight="bold" fill="#dfe3e6" text-anchor="end">6 ICS / RAD</text>
    ${btn('spdHold', 112, 210, 8, '#15171a', '7 IAS / G.SPD', 132, 214, 'start')}
    <text x="112" y="290" font-size="9" font-family="Arial" fill="${typeof iasModeOn === 'function' && iasModeOn() ? '#3cff6a' : '#7d858c'}" text-anchor="middle">IAS ${typeof iasModeOn === 'function' && iasModeOn() ? 'HOLD' : 'OFF'}</text></svg>`;
  return `<div class="grip-row"><div class="grip-cell"><div class="grip-t">COLLECTIVE (AS565)</div><div>${coll}</div></div><div class="grip-cell"><div class="grip-t">CYCLIC (AS565)</div><div>${cyc}</div></div></div>`;
}
// 손잡이 단추 중 팬더에만 있는 것(35-kuhgrip.js kgPress 가 먼저 묻는다) — 처리했으면 true
function panGripPress(k) {
  if (k === 'jett') { try { uiToast('EXT LOAD JETTISON — 화물 고리(외부 하중) 투하', 'warn', 2200); if (typeof fdrNote === 'function') fdrNote('외부 하중 투하'); } catch (e) { _swallow(e); } return true; }
  // 교범 7.6 · 9.21 — 컬렉티브: GO AROUND(G/A · T.UP) · 착륙등 · 호이스트 케이블 절단(덮개) · 와이퍼 · COLL REL(컬렉티브 채널 · 커플 모드 풀기)
  //                    사이클릭: GSTC/SAS 걸기 · 풀기 · IAS / G.SPD 유지(느리면 G.SPD)
  const toast = (m, kd = '', ms = 1800) => { try { uiToast(m, kd, ms); } catch (e) { _swallow(e); } };
  if (k === 'ga') { try { if (gaOn) { gaRelease(); toast('GO AROUND 풀림'); } else { gaEngage(); toast('GO AROUND — G/A(T.UP) 모드', '', 1800); } } catch (e) { _swallow(e); } return true; }
  if (k === 'ldgLt') { pano.ldgLt = pano.ldgLt === 'ON' ? 'OFF' : 'ON'; _panoSave(); toast(`LANDING LIGHT ${pano.ldgLt === 'ON' ? 'ON(내림)' : 'OFF · RETRACT'}`); return true; }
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
try { if (typeof iosMirrorAdd === 'function') iosMirrorAdd(['pano']); if (typeof iosFnAllow === 'function') iosFnAllow(['panoAct']); } catch (e) { _swallow(e); }
