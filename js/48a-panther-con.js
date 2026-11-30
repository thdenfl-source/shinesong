'use strict';
// AS565MB 팬더 — 하부 콘솔(48-panther.js 에서 나눴다 · PAN_ON · pano 는 그 파일)
// ══════════════════════════════════════════════════════
// 하부 콘솔(무전 · 항법 스택 — 배치도 왼쪽 · 오른쪽 두 줄) — 19-lower.js 가 만든 자리 #panrad
//   왼쪽: GPS 2101 I/O Approach(항법 표시) · AP 155(NAV · G/A) · VHF 22(COM1 — 사용/예비 · 노브 · ⇄) · ARC 210(49-arc210.js) · HF 9100 · BALISE DETRESSE KANNAD(ELT)
//   오른쪽: TDR(트랜스폰더 — CDU XPDR 코드와 같다) · FDC 155 · BREAKER PANEL 5 ALPHA
// 상태는 이 기기(localStorage 'panrad')에 남는다.
// ══════════════════════════════════════════════════════
const PANR_KEY = 'panrad';
const panr = { vhf: { on: true, f: [118.85, 124.6] }, hf: { on: false, f: 8.364, mode: 'USB' }, tdr: { mode: 'ALT', code: '1200', idt: 0 }, elt: 'ARM', float: 'OFF',
  gps: { on: true, page: 'NAV', i: 0 }, dop: { pwr: 'ON', sea: true, test: 'OFF' }, lane: { test: 0 } };
const PANR_GPS_PAGES = ['NAV', 'WPT', 'NRST', 'DTO', 'FPL', 'CALC', 'AUX', 'MSG'];
try { const v = JSON.parse(localStorage.getItem(PANR_KEY) || 'null'); if (v) for (const k of Object.keys(panr)) if (v[k] !== undefined) panr[k] = typeof panr[k] === 'object' ? Object.assign(panr[k], v[k]) : v[k]; } catch (e) { _swallow(e); }
function _panrSave() { try { localStorage.setItem(PANR_KEY, JSON.stringify(panr)); } catch (e) { _swallow(e); } }
function _panrSync() {
  try { if (typeof window.cduSetRadio === 'function') window.cduSetRadio('com1', panr.vhf.f[0], panr.vhf.f[1]); } catch (e) { _swallow(e); }
  try { if (typeof window.cduXpdrCode === 'function') window.cduXpdrCode(panr.tdr.code); } catch (e) { _swallow(e); }
}
function panrKnob(k, d, outer) {
  if (typeof iosFwd === 'function' && iosFwd('panrKnob', arguments)) return;   // 교관 창 — 교육생 창에서 한다(31-ios.js)
  if (k === 'vhf') { if (!panr.vhf.on) return; panr.vhf.f[1] = typeof _comTune === 'function' ? _comTune(panr.vhf.f[1], outer, d) : panr.vhf.f[1]; }
  else if (k === 'hf') { if (!panr.hf.on) return; panr.hf.f = Math.max(2, Math.min(29.9999, +(panr.hf.f + d * (outer ? 1 : 0.001)).toFixed(4))); try { if (typeof panHfRetune === 'function') panHfRetune(); } catch (e) { _swallow(e); } }
  else if (/^td[0-3]$/.test(k)) { const i = +k[2], c = panr.tdr.code.split(''); c[i] = String(((+c[i] + d) % 8 + 8) % 8); panr.tdr.code = c.join(''); }
  _panrSave(); _panrSync(); panrRender();
}
function panrAct(a) {
  if (typeof iosFwd === 'function' && iosFwd('panrAct', arguments)) return;   // 교관 창 — 교육생 창에서 한다(31-ios.js)
  if (a === 'vhf:flip') { if (panr.vhf.on) panr.vhf.f.reverse(); }
  else if (a === 'vhf:pwr') panr.vhf.on = !panr.vhf.on;
  else if (a === 'hf:pwr') panr.hf.on = !panr.hf.on;
  else if (a === 'hf:mode') { const M = ['USB', 'LSB', 'AM']; panr.hf.mode = M[(M.indexOf(panr.hf.mode) + 1) % M.length]; }
  else if (a.startsWith('tdr:m:')) panr.tdr.mode = a.slice(6);
  else if (a === 'tdr:idt') { if (panr.tdr.mode !== 'STBY') panr.tdr.idt = performance.now() + 18000; }
  else if (a === 'tdr:vfr') panr.tdr.code = '1200';
  else if (a.startsWith('elt:')) { panr.elt = a.slice(4); if (panr.elt === 'ON') { try { uiToast('KANNAD ELT ON — 406 MHz · 121.5 MHz 비상 신호 송신 중', 'warn', 2500); } catch (e) { _swallow(e); } } }
  else if (a.startsWith('flt:')) { panr.float = a.slice(4); if (panr.float !== 'ARMED') panr.floatInfl = false; try { if (typeof ovhdSet === 'function') ovhdSet('fltArmSw', panr.float === 'ARMED' ? 'ARMED' : 'OFF'); } catch (e) { _swallow(e); } if (panr.float === 'ARMED') { try { uiToast('EMER FLOAT ARMED — VNE 90kt', 'warn', 2000); } catch (e) { _swallow(e); } } }
  else if (a.startsWith('gps:')) {
    const G = panr.gps, k = a.slice(4);
    if (k === 'pwr') G.on = !G.on;
    else if (PANR_GPS_PAGES.includes(k)) { G.page = k; G.i = 0; }
    else if (k === 'up' || k === 'dn') { G.i = Math.max(0, G.i + (k === 'up' ? 1 : -1)); }
    else if (k === 'ent' && G.page === 'WPT') { try { const c = gnsNearest('APT', 9)[Math.min(8, G.i)]; if (c) { pushWP({ ident: c.id, lat: c.lat, lon: c.lon }); uiToast(`GPS 2101 — ${c.id} 을 비행계획 끝에 넣었습니다`, 'ok', 1800); } } catch (e) { _swallow(e); } }
    else if (k === 'clr' && G.page === 'FPL') { try { const W = S.wps || []; if (W.length) { const i = Math.max(0, Math.min(W.length - 1, G.i)), id = W[i].ident; removeWP(i); G.i = Math.max(0, Math.min(G.i, (S.wps || []).length - 1)); uiToast(`GPS 2101 — FPL ${id || 'WPT'} 지움`, 'ok', 1500); } } catch (e) { _swallow(e); } }
    else if (k === 'ent' && G.page === 'FPL') { try { const W = S.wps || [], i = Math.max(0, Math.min(W.length - 1, G.i)); if (W[i] && gnsDirectTo({ id: W[i].ident, lat: W[i].lat, lon: W[i].lon })) uiToast(`GPS 2101 — DIRECT TO ${W[i].ident}`, 'ok', 1500); } catch (e) { _swallow(e); } }
    else if (k === 'ent' && G.page === 'DTO') { try { const near = gnsNearest('APT', 9), c = near[Math.min(near.length - 1, G.i)]; if (c && gnsDirectTo(c)) { G.page = 'NAV'; uiToast(`GPS 2101 — DIRECT TO ${c.id}`, 'ok', 1800); } } catch (e) { _swallow(e); } }
  }
  else if (a === 'dop:pwr') { const M = ['ON', 'SIL', 'OFF']; panr.dop.pwr = M[(M.indexOf(panr.dop.pwr) + 1) % 3]; }
  else if (a === 'dop:sea') panr.dop.sea = !panr.dop.sea;
  else if (a === 'dop:test') { const M = ['OFF', 'FLIGHT', 'GROUND']; panr.dop.test = M[(M.indexOf(panr.dop.test) + 1) % 3]; }
  else if (a === 'lane:test') panr.lane.test = performance.now() + 3000;
  else if (a.startsWith('fuel:')) { const k = a.slice(5); if (k === 'xfer') pano.fuel.xfer = !pano.fuel.xfer; else pano.fuel[k] = pano.fuel[k] === 'ON' ? 'OFF' : 'ON'; _panoSave(); }
  else if (a === 'ap:nav') { try { toggleNavAp(); } catch (e) { _swallow(e); } }
  else if (a === 'ap:ga') { try { gaEngage(); } catch (e) { _swallow(e); } }
  _panrSave(); _panrSync(); panrRender();
}
// GPS 2101 I/O PLUS — 두 줄 표시(FreeFlight · 20자) · 쪽마다 · MENU 노브로 넘긴다 · ENT
function panrGpsText() {
  const G = panr.gps, pad = t => String(t).toUpperCase().slice(0, 20).padEnd(20, ' ');
  if (!G.on) return ['', ''];
  let n = null; try { n = _gnsNav(); } catch (e) { _swallow(e); }
  const near = (() => { try { return gnsNearest('APT', 9); } catch (e) { return []; } })();
  const W = S.wps || [];
  if (G.page === 'NAV') return n && n.wpt && !/^_/.test(n.wpt) ? [pad(`${n.wpt} ${n.dis}NM ${n.ete}`), pad(`DTK${n.dtk} TRK${n.trk} ${n.gs}KT`)] : [pad('NO ACTIVE WPT'), pad(`TRK${n ? n.trk : '___'} GS${n ? n.gs : '___'}KT`)];
  if (G.page === 'WPT' || G.page === 'NRST') {
    const a = near[Math.max(0, Math.min(near.length - 1, G.i))]; if (!a) return [pad('NO DATA'), pad('')];
    const b = Math.round(normA(toMag(bearing(S.lat, S.lon, a.lat, a.lon)))) || 360;
    return G.page === 'NRST' ? [pad(`NRST APT ${G.i + 1} ${a.id}`), pad(`BRG${String(b).padStart(3, '0')} ${a.d.toFixed(1)}NM`)] : [pad(`${a.id} ${a.name || ''}`), pad(`${a.lat.toFixed(3)} ${a.lon.toFixed(3)}`)];
  }
  if (G.page === 'DTO') { const a = near[Math.max(0, Math.min(near.length - 1, G.i))]; return [pad('-D-> DIRECT TO'), pad(a ? `${a.id}  ENT=ACTIVATE` : '---')]; }
  if (G.page === 'FPL') { if (!W.length) return [pad('FPL EMPTY'), pad('')]; const i = Math.max(0, Math.min(W.length - 1, G.i)), w = W[i], p = i > 0 ? W[i - 1] : null;
    return [pad(`FPL ${i + 1}/${W.length} ${i === S.awp ? '>' : ' '}${w.ident || 'WPT'}`), pad(p ? `DTK${String(Math.round(normA(toMag(bearing(p.lat, p.lon, w.lat, w.lon)))) || 360).padStart(3, '0')} ${distance(p.lat, p.lon, w.lat, w.lon).toFixed(1)}NM` : 'ORIGIN')]; }
  if (G.page === 'CALC') { let d = 0; const sub = G.i % 3; for (let i = Math.max(0, S.awp); i < W.length; i++) d += i === S.awp ? distance(S.lat, S.lon, W[i].lat, W[i].lon) : distance(W[i - 1].lat, W[i - 1].lon, W[i].lat, W[i].lon);
    const gs = Math.max(1, S.spd || 0), m = Math.round(d / gs * 60);
    // CALC 쪽 — 1 목적지 거리 · ETE / 2 도착 시각(UTC) / 3 필요 연료(팬더 순항 ≈ 320 kg/h)와 남는 연료
    if (sub === 1) { const t = new Date(Date.now() + m * 60000); return [pad('CALC 2/3 ETA UTC'), pad(W.length ? `${String(t.getUTCHours()).padStart(2, '0')}:${String(t.getUTCMinutes()).padStart(2, '0')}Z  ${d.toFixed(1)}NM` : 'NO FPL')]; }
    if (sub === 2) { let fk = null; try { fk = pantherVals().fuelKg; } catch (e) { _swallow(e); } const need = Math.round(m / 60 * 320);
      return [pad(`CALC 3/3 FUEL ${need}KG`), pad(fk == null ? 'REM ---' : `REM ${Math.round(fk)}KG ${fk - need >= 0 ? 'RSV ' + Math.round(fk - need) : 'SHORT ' + Math.round(need - fk)}`)]; }
    return [pad(`CALC 1/3 DEST ${d.toFixed(1)}NM`), pad(`ETE ${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} GS${Math.round(S.spd || 0)}`)]; }
  if (G.page === 'AUX') { const t = new Date(); return [pad('AUX  TIME UTC'), pad(`${String(t.getUTCHours()).padStart(2, '0')}:${String(t.getUTCMinutes()).padStart(2, '0')}:${String(t.getUTCSeconds()).padStart(2, '0')}`)]; }
  return panr.dop.pwr === 'OFF' ? [pad('DEAD RECKONING'), pad('ENTER GS & TRACK')] : [pad('NO MESSAGES'), pad('')];
}
function panrRender() {
  const host = document.getElementById('panrad'); if (!host || !host.dataset.built) return;
  const set = (id, html) => { const e = host.querySelector(`[data-pr="${id}"]`); if (e && e.innerHTML !== html) e.innerHTML = html; };
  // GPS 2101 — 활성 지점 · 거리 · DTK · GS · ETE(26-b206radio.js _gnsNav 셈)
  let n = null; try { n = _gnsNav(); } catch (e) { _swallow(e); }
  const brk = n => typeof panBrkOn !== 'function' || panBrkOn(n);   // 차단기(48c) — 당기면 그 장비 화면이 꺼진다
  { const [l1, l2] = panrGpsText(); set('gps', panr.gps.on && brk('GPS') ? `<b>${l1.replace(/ /g, '&nbsp;')}</b><b>${l2.replace(/ /g, '&nbsp;')}</b><i>MSG GPS RAIM · APR HLD PTK</i>` : ''); }
  host.querySelectorAll('[data-pg]').forEach(b => b.classList.toggle('on', panr.gps.page === b.dataset.pg));
  // DOPPLER · AFCS LANE(P · R · Yd — 오토파일럿 축이 걸려 있으면 주황) · 연료 관리반 등
  set('dop', !brk('DOPPLER') ? '' : `${panr.dop.pwr} · ${panr.dop.sea ? 'SEA' : 'LAND'}${panr.dop.test !== 'OFF' ? ' · ' + panr.dop.test + ' TEST' : ''}`);
  { let ax = null; try { ax = typeof afcsAxes === 'function' ? afcsAxes() : null; } catch (e) { _swallow(e); }
    const lit = !!ax && !ax.apOff && !ax.fail, tst = performance.now() < panr.lane.test;
    host.querySelectorAll('[data-lane]').forEach(e => e.classList.toggle('on', lit || tst)); set('lanet', tst ? '8' : ''); }
  { let v = null; try { v = pantherVals(); } catch (e) { _swallow(e); }
    const F = pano.fuel, lamp = (id, on) => { const e = host.querySelector(`[data-fl="${id}"]`); if (e) e.classList.toggle('on', !!on); };
    lamp('q1', v && v.fuelKg < 120); lamp('q2', v && v.fuelKg < 120); lamp('p1', F.p1 !== 'ON' && F.p3 !== 'ON'); lamp('p2', F.p2 !== 'ON' && F.p4 !== 'ON'); lamp('xf', F.xfer); }
  set('vhf', panr.vhf.on && brk('VHF') ? `<b>${panr.vhf.f[0].toFixed(3)}</b><span>${panr.vhf.f[1].toFixed(3)}</span>` : '');
  set('hf', panr.hf.on && brk('HF') ? `<b>${panr.hf.f.toFixed(4)}</b><span>${panr.hf.mode}${typeof pans !== 'undefined' && performance.now() < pans.hf.tune ? ' TUNE' : ''}</span>` : '');
  const reply = panr.tdr.mode !== 'STBY' && (performance.now() < panr.tdr.idt ? Math.floor(performance.now() / 300) % 2 === 0 : Math.floor(performance.now() / 1500) % 2 === 0);
  let fl = '---'; try { fl = String(Math.max(0, Math.round(S.alt / 100))).padStart(3, '0'); } catch (e) { _swallow(e); }
  set('tdr', !brk('TDR') ? '' : `<b>${panr.tdr.code}</b><span>${panr.tdr.mode}${panr.tdr.mode === 'ALT' ? ' FL' + fl : ''}${reply ? ' ◆R' : ''}</span>`);
  set('ap', (() => { let s = ''; try { s = `${navApOn ? 'NAV ' : ''}${typeof gaOn !== 'undefined' && gaOn ? 'G/A' : ''}`; } catch (e) { _swallow(e); } return s || '—'; })());
  host.querySelectorAll('[data-pa]').forEach(b => {
    const a = b.dataset.pa;
    const on = a === 'vhf:pwr' ? panr.vhf.on : a === 'hf:pwr' ? panr.hf.on : a.startsWith('tdr:m:') ? panr.tdr.mode === a.slice(6) : a.startsWith('elt:') ? panr.elt === a.slice(4) : a.startsWith('flt:') ? panr.float === a.slice(4) : a === 'gps:pwr' ? panr.gps.on : a === 'dop:sea' ? panr.dop.sea : a.startsWith('fuel:') ? (a === 'fuel:xfer' ? pano.fuel.xfer : pano.fuel[a.slice(5)] === 'ON') : false;
    b.classList.toggle('on', !!on);
  });
}
function panrBuild() {
  const host = document.getElementById('panrad'); if (!host || host.dataset.built) return;
  host.dataset.built = '1';
  const kn = (k, t, cls = '') => `<div class="pr-knob ${cls}" data-pk="${k}" title="${t} — 왼쪽 − · 오른쪽 +(안쪽 = 작은 칸) · 휠"><i></i></div>`;
  const btn = (a, t, title = '') => `<button class="pr-b" data-pa="${a}" title="${title}">${t}</button>`;
  host.innerHTML =
    `<div class="pr-col">` +
      `<div class="pr-u"><em>DOPPLER</em>${btn('dop:pwr', 'ON/SIL/OFF')}${btn('dop:sea', 'SEA/LAND')}${btn('dop:test', 'TEST')}<div class="pr-disp sm" data-pr="dop"></div></div>` +
      `<div class="pr-u pr-gps"><em>FreeFlight GPS 2101 <small>I/O PLUS</small></em>${btn('gps:pwr', 'ON')}<div class="pr-disp pr-vfd" data-pr="gps"></div>` +
        `<div class="pr-gk">${['NAV', 'WPT', 'NRST', 'DTO', 'FPL', 'CALC', 'AUX', 'MSG'].map(p => `<button class="pr-b" data-pa="gps:${p}" data-pg="${p}">${p === 'DTO' ? '-D->' : p}</button>`).join('')}</div>` +
        `${btn('gps:dn', '◀ MENU')}${btn('gps:up', 'MENU ▶')}${btn('gps:clr', 'CLR')}${btn('gps:ent', 'ENT')}</div>` +
      `<div class="pr-u"><em>AFCS <small>LANE 1</small></em>${['P', 'R', 'Yd'].map(t => `<span class="pr-lane" data-lane="${t}">${t}</span>`).join('')}${btn('lane:test', 'TEST')}<span class="pr-seg" data-pr="lanet"></span></div>` +
      `<div class="pr-u"><em>AP 155</em><div class="pr-disp sm" data-pr="ap"></div>${btn('ap:nav', 'NAV', 'NAV 결합(01-state.js)')}${btn('ap:ga', 'G/A', '복행')}</div>` +
      `<div class="pr-u"><em>VHF 22 <small>COM1</small></em>${btn('vhf:pwr', 'PWR')}<div class="pr-disp" data-pr="vhf"></div>${kn('vhf', 'COM1 예비 주파수 — 바깥 MHz · 안 25kHz', 'big')}${btn('vhf:flip', '⇄', '사용 ⇄ 예비')}</div>` +
      `<div class="pr-u pr-arc"><em>ARC 210 <small>V/UHF · MIC U/VHF</small></em><div data-arc-host data-arc-units="u1"></div></div>` +
      `<div class="pr-u"><em>HF 9100</em>${btn('hf:pwr', 'PWR')}<div class="pr-disp" data-pr="hf"></div>${kn('hf', 'HF 주파수 — 바깥 1MHz · 안 1kHz', 'big')}${btn('hf:mode', 'MODE')}<button class="pr-b" data-psa="hfch" title="HF 채널(2182 · 4125 · 6215 · 8291 · 8364 · 12290kHz)">CH</button></div>` +
      `<div class="pr-u"><em>BALISE DETRESSE KANNAD <small>ELT</small></em>${btn('elt:OFF', 'OFF')}${btn('elt:ARM', 'ARM')}${btn('elt:ON', 'ON', '비상 신호 송신')}</div>` +
    `</div><div class="pr-col">` +
      `<div class="pr-u"><em>TDR <small>XPDR</small></em><div class="pr-disp" data-pr="tdr"></div><div class="pr-row">${[0, 1, 2, 3].map(i => kn('td' + i, `코드 ${i + 1}째 자리`)).join('')}</div>` +
        `<div class="pr-row">${['STBY', 'ON', 'ALT'].map(m => btn('tdr:m:' + m, m)).join('')}${btn('tdr:idt', 'IDT')}${btn('tdr:vfr', 'VFR')}</div></div>` +
      `<div class="pr-u"><em>EMER FLOAT <small>비상 플로트 — ARMED 면 VNE 90kt</small></em>${btn('flt:OFF', 'OFF')}${btn('flt:ARMED', 'ARMED')}</div>` +
      `<div class="pr-u pr-blank"><em>FDC 155</em><span>FLIGHT DIRECTOR COMPUTER</span></div>` +
      `<div class="pr-u pr-fuel"><em>FUEL MANAGEMENT PANEL 3Q</em>` +
        `<div class="pr-row"><span class="pr-fl" data-fl="q1">FUEL Q</span><span class="pr-fl" data-fl="xf">⇐ ⇒</span><span class="pr-fl" data-fl="q2">FUEL Q</span></div>` +
        `<div class="pr-row"><span class="pr-fl" data-fl="p1">FUEL P</span><span class="pr-fl">FILT</span><span class="pr-fl" data-fl="p2">FUEL P</span></div>` +
        `<div class="pr-row">${btn('fuel:p1', 'PUMP 1')}${btn('fuel:xfer', 'TRANSFER')}${btn('fuel:p2', 'PUMP 2')}</div>` +
        `<div class="pr-row">${btn('fuel:p3', 'PUMP 3')}${btn('fuel:p4', 'PUMP 4')}</div></div>` +
      `<div class="pr-u pr-blank"><em>BREAKER PANEL 5 ALPHA</em><span>(차단기 — 표시만)</span></div>` +
    `</div>`;
  host.addEventListener('click', e => { const b = e.target.closest('[data-pa]'); if (!b) return; e.stopPropagation(); panrAct(b.dataset.pa); });
  host.querySelectorAll('[data-pk]').forEach(k => {
    let t0 = null, rep = null;
    const z = e => { const r = k.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); return { d: dx < 0 ? -1 : 1, outer: Math.hypot(dx, dy) / (r.width / 2) >= 0.55 }; };
    const stop = () => { clearTimeout(t0); clearInterval(rep); t0 = rep = null; };
    k.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const q = z(e), id = k.dataset.pk; panrKnob(id, q.d, q.outer); t0 = setTimeout(() => { rep = setInterval(() => panrKnob(id, q.d, q.outer), 140); }, 400); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => k.addEventListener(ev, stop));
    k.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); const q = z(e); panrKnob(k.dataset.pk, e.deltaY > 0 ? -1 : 1, q.outer); }, { passive: false });
  });
  try { if (typeof arcMount === 'function') host.querySelectorAll('[data-arc-host]').forEach(arcMount); } catch (e) { _swallow(e); }   // ARC-210 자리를 곧바로 채운다(49-arc210.js)
  _panrSync(); panrRender();
}
if (PAN_ON) { panrBuild(); setInterval(() => { try { panrBuild(); panrRender(); } catch (e) { _swallow(e); } }, 500); }
// 교관 창(31-ios.js) — 이 상태를 미러로 받고 · 위 조작은 교육생 창으로 보낸다
try { if (typeof iosMirrorAdd === 'function') iosMirrorAdd(['panr', 'pano']); if (typeof iosFnAllow === 'function') iosFnAllow(['panrKnob', 'panrAct']); } catch (e) { _swallow(e); }
