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
  return 'M  000';                                                  // MEM — 기록된 한계 넘음 없음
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
  if (k === 'sw' && x === 'rotBrk' && pano.sw.rotBrk === 'ON') { try { if ((engParams().nr || 0) > 49) uiToast('ROTOR BRAKE — NR 170rpm(49%) 넘어서는 걸지 않습니다', 'warn', 2500); } catch (e) { _swallow(e); } }
  _panoSave(); panoApply(); panoRender();
}
function panoRender() {
  const host = document.getElementById('panovhd'); if (!host || !host.dataset.built) return;
  const set = (id, t) => { const e = host.querySelector(`[data-pv="${id}"]`); if (e && e.textContent !== t) e.textContent = t; };
  set('ro1', panoReadout(1)); set('ro2', panoReadout(2)); set('sel', pano.sel);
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
        `<div class="po-rot"><button data-po="sel:-1">◀</button><div><span>MEM · FAULT · PRMTR · PWR CHK</span><b data-pv="sel"></b></div><button data-po="sel:1">▶</button></div>` +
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
      `${tg('pitot1', 'PITOT 1')}${tg('pitot2', 'PITOT 2')}${tg('pitot3', 'PITOT 3')}${tg('wipers', 'WIPERS')}${tg('baran', 'BARAN')}${tg('atc', 'ATC')}${tg('msHtr', 'M/S HTR')}${tg('wsIce', 'W/S ANTI ICE')}</div></div>`;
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
  setInterval(() => { try { panoBuild(); panoRender(); panoLightApply(); } catch (e) { _swallow(e); } }, 500);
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
    ${btn('oei', 60, 70, 11, '#15171a', 'OEI HI-LO', 60, 94)}
    ${btn('oeiCont', 120, 60, 11, '#15171a', 'OEI CONT', 120, 84)}
    <text x="110" y="236" font-size="10" font-family="Arial" font-weight="bold" fill="${oei ? '#ffd23a' : '#7d858c'}" text-anchor="middle">${oei || 'AEO'}</text>
    <text x="110" y="252" font-size="10" font-family="Arial" font-weight="bold" fill="${/INFL|ARMED/.test(fl) ? '#ffb000' : '#7d858c'}" text-anchor="middle">${fl}</text></svg>`;
  const cyc = `<svg viewBox="0 0 220 300" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block">
    <path d="M70 110 C62 160 70 200 92 230 C110 256 114 280 108 300 H150 C156 280 150 246 140 220 C128 190 134 150 150 104 Z" fill="#2a2d31" stroke="#000"/>
    <path d="M40 20 H170 Q186 20 186 36 L180 104 Q176 120 160 120 H58 Q42 120 40 104 Z" fill="#33373b" stroke="#000" stroke-width="2"/>
    <text x="112" y="14" font-size="10" font-family="Arial" font-weight="bold" fill="#b9c0c6" text-anchor="middle">CYCLIC</text>
    ${btn('jett', 58, 40, 8, '#c41f1f', '1 JETT', 58, 60)}
    ${btn('apCut', 166, 40, 8, '#15171a', '2 AP CUT', 166, 60)}
    <circle cx="112" cy="62" r="20" fill="#15171a" stroke="#000"/>${beep('beepF', '112,44 106,54 118,54')}${beep('beepA', '112,80 106,70 118,70')}${beep('beepL', '94,62 104,56 104,68')}${beep('beepR', '130,62 120,56 120,68')}
    <text x="112" y="96" font-size="8" font-family="Arial" font-weight="bold" fill="#dfe3e6" text-anchor="middle">3 BEEP TRIM</text>
    ${btn('ftr', 150, 100, 8, '#15171a', '4 TRIM REL', 172, 116, 'start')}
    ${btn('apDis', 100, 160, 9, '#15171a', '5 CPL REL', 80, 182, 'end')}
    <g data-kg="ptt" style="cursor:pointer"><path d="M56 128 L74 124 L74 150 L60 150 Z" fill="${hot('ptt') ? '#7dff3a' : '#d8323c'}" stroke="#000"/></g>
    <text x="50" y="164" font-size="8" font-family="Arial" font-weight="bold" fill="#dfe3e6" text-anchor="end">6 PTT</text>
    ${btn('spdHold', 112, 210, 8, '#15171a', '7 SPEED HOLD', 132, 214, 'start')}
    <text x="112" y="290" font-size="9" font-family="Arial" fill="${typeof iasModeOn === 'function' && iasModeOn() ? '#3cff6a' : '#7d858c'}" text-anchor="middle">IAS ${typeof iasModeOn === 'function' && iasModeOn() ? 'HOLD' : 'OFF'}</text></svg>`;
  return `<div class="grip-row"><div class="grip-cell"><div class="grip-t">COLLECTIVE (AS565)</div><div>${coll}</div></div><div class="grip-cell"><div class="grip-t">CYCLIC (AS565)</div><div>${cyc}</div></div></div>`;
}
// 손잡이 단추 중 팬더에만 있는 것(35-kuhgrip.js kgPress 가 먼저 묻는다) — 처리했으면 true
function panGripPress(k) {
  if (k === 'jett') { try { uiToast('EXT LOAD JETTISON — 화물 고리(외부 하중) 투하', 'warn', 2200); if (typeof fdrNote === 'function') fdrNote('외부 하중 투하'); } catch (e) { _swallow(e); } return true; }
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
  if (k === 'collRel') { try { uiToast('COLL REL — 컬렉티브 마찰 · 트림 풀림(누르는 동안)', '', 1500); } catch (e) { _swallow(e); } return true; }
  return false;
}
// 교관 창(31-ios.js) — 이 상태를 미러로 받고 · 위 조작은 교육생 창으로 보낸다
try { if (typeof iosMirrorAdd === 'function') iosMirrorAdd(['pano']); if (typeof iosFnAllow === 'function') iosFnAllow(['panoAct']); } catch (e) { _swallow(e); }
