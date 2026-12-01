'use strict';
// AS565MB 팬더 — 하부 콘솔(48-panther.js 에서 나눴다 · PAN_ON · pano 는 그 파일)
// ══════════════════════════════════════════════════════
// 하부 콘솔의 상태와 조작(무전 · 항법 스택) — 그림은 48d-panther-lowcon.js(실기 배치 · 19-lower.js 가 만든 자리 #panrad)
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
  else if (a.startsWith('flt:')) { panr.float = a.slice(4); try { if (typeof plc !== 'undefined' && (panr.float === 'ARMED') !== (plc.fltMode !== 'OFF' && typeof plcFloatArmedWant === 'function' && plcFloatArmedWant())) plc.fltMode = panr.float === 'ARMED' ? 'MAN' : 'OFF'; } catch (e) { _swallow(e); } if (panr.float !== 'ARMED') panr.floatInfl = false; try { if (typeof ovhdSet === 'function') ovhdSet('fltArmSw', panr.float === 'ARMED' ? 'ARMED' : 'OFF'); } catch (e) { _swallow(e); } if (panr.float === 'ARMED') { try { uiToast('EMER FLOAT ARMED — VNE 90kt', 'warn', 2000); } catch (e) { _swallow(e); } } }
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
  else if (a.startsWith('fuel:xfer')) { const d = a.split(':')[2]; pano.fuel.xfer = ['L', 'OFF', 'R'].includes(d) ? d : (pano.fuel.xfer === 'OFF' ? 'L' : pano.fuel.xfer === 'L' ? 'R' : 'OFF'); _panoSave(); }   // TRANSFER — L(⇐ 1 묶음으로) · OFF · R(⇒ 2 묶음으로)
  else if (a.startsWith('fuel:')) { const k = a.slice(5); pano.fuel[k] = pano.fuel[k] === 'ON' ? 'OFF' : 'ON'; _panoSave(); }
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
// 화면은 실기 배치 그림 하나(48d-panther-lowcon.js) — 여기는 상태 · 조작만 갖는다. 바뀌면 그림을 곧바로 다시 그린다.
function panrRender() { try { if (typeof plcRender === 'function') plcRender(); } catch (e) { _swallow(e); } }
function panrBuild() {
  const host = document.getElementById('panrad'); if (!host || host.dataset.built) return;
  host.dataset.built = '1'; host.innerHTML = '';
  _panrSync();
  try { if (typeof plcMount === 'function') plcMount(); } catch (e) { _swallow(e); }   // 그림을 곧바로 얹는다(48d)
}
if (PAN_ON) { panrBuild(); setInterval(() => { try { panrBuild(); } catch (e) { _swallow(e); } }, 500); }
// 교관 창(31-ios.js) — 이 상태를 미러로 받고 · 위 조작은 교육생 창으로 보낸다
try { if (typeof iosMirrorAdd === 'function') iosMirrorAdd(['panr', 'pano']); if (typeof iosFnAllow === 'function') iosFnAllow(['panrKnob', 'panrAct']); } catch (e) { _swallow(e); }
