'use strict';
// ══════════════════════════════════════════════════════
// 48f-panther-lowcon-op.js — 팬더 하부 콘솔 둘째 조각: 조작(노브 · 스위치 · CDV 155 · AFCS 엔벨로프) · 그리기(렌더) ·
//   확대 · 붙이기 · EMERG FLOAT. 48d-panther-lowcon.js(상태 · 그림 조각 · 장비 그림 · plcSvg)에서 떼어 냈다(묶음 6 · 26).
//   48d 다음에 읽힌다(index.html data-ac="as565") — 48d 가 읽히는 동안 이 파일의 함수를 부르지 않는다.
// ══════════════════════════════════════════════════════
// ── 조작 ── plcDo(이름, 방향, 안/바깥) — 교관 창은 교육생 창으로 보낸다
const PLC_HF_F = [['MODE'], [1], [0.1], [0.01], [0.001], [0.0001], ['PWR']];
const PLC_HHT = [30, 40, 60, 80, 100, 200, 300], PLC_CRHT = [100, 200, 300, 500, 1000, 1500, 2000, 2500];
const PLC_FLT = ['OFF', 'AUTO', 'MAN'], PLC_ADF = ['OFF', 'ANT', 'ADF', 'TONE'], PLC_ATC = ['OFF', 'STBY', 'ON', 'ALT'];
const plcUi = { cover: false, test: {}, act: { com: 0, nav: 0 }, cdvT: 0, sql: false, lev: {}, mch: {} };   // 저장하지 않는 것
const _plcStep = (L, cur, d) => L[_plcCl(L.indexOf(cur) + d, 0, L.length - 1)];
const _plcNav = () => { const r = _plcTry(() => window.cduRadio('nav1'), null); return r ? [+r.act, +r.stb] : [113.6, 110.5]; };
function _plcNavSet(a, b) { try { window.cduSetRadio('nav1', a, b); } catch (e) { _swallow(e); } try { if (typeof setNavRadio === 'function' && +_plcTry(() => navRadios.NAV1.freq, 0) !== a) setNavRadio('NAV1', a.toFixed(2), null); } catch (e) { _swallow(e); } }
// ── Collins XFR/MEM · STO — 기억 채널 10개(com · nav · adf) ──
//   XFR/MEM 스위치(스프링 가운데): 위 = 예비 → 사용(맞바꿈) · 아래 = 기억 채널을 하나씩 예비 줄에(1 → 10 → 1)
//   STO: 누르면 아래(예비) 주파수가 지금 기억 채널(MEM 으로 고른 채널 · 처음엔 CH 1)에 들어간다
const PLC_MEM_N = 10;
function _plcStb(k) { if (k === 'com') return panr.vhf.f[1]; if (k === 'nav') return _plcNav()[1]; const A = _plcAdf(); return A ? A.f[1] : null; }
function _plcStbSet(k, f) {
  if (k === 'com') { panr.vhf.f[1] = f; _panrSave(); _panrSync(); }
  else if (k === 'nav') _plcNavSet(_plcNav()[0], f);
  else { const A = _plcAdf(); if (A) { A.f[1] = f; try { _b206rSave(); } catch (e) { _swallow(e); } } }
}
function _plcRadOn(k) { if (k === 'com') return !!panr.vhf.on; if (k === 'nav') return !plc.navOff; const A = _plcAdf(); return !!(A && A.on); }
function plcMemStep(k) {                                          // 아래(MEM) — 다음 기억 채널을 예비 줄에
  if (!_plcRadOn(k)) return;
  const i = ((plc.memI[k] ?? -1) + 1) % PLC_MEM_N; plc.memI[k] = i;
  _plcStbSet(k, plc.mem[k][i]); plcUi.mch[k] = i + 1;
}
function plcSto(k) {                                              // STO — 누르면 아래(예비) 주파수를 지금 기억 채널에(MEM 으로 고른 채널 · 처음엔 CH 1)
  if (!_plcRadOn(k)) return;
  const i = Math.max(0, plc.memI[k] ?? -1), f = _plcStb(k);
  plc.mem[k][i] = f; plc.memI[k] = i; plcUi.mch[k] = i + 1;
  _plcToast(`${k.toUpperCase()} CH ${i + 1} ← ${k === 'adf' ? f : Number(f).toFixed(k === 'com' ? 3 : 2)} 기억`, 'ok', 1500);
}
// 예비 줄 옆 글자 — 기억 채널에서 꺼낸(또는 막 기억한) 그대로면 'CH n'
function _plcMemTxt(k) { const n = plcUi.mch[k]; return n && Math.abs(_plcStb(k) - plc.mem[k][n - 1]) < 1e-6 ? `CH ${n}` : ''; }
function _plcAdf() { return _plcTry(() => b206r.adf, null); }
function plcAtcMode() { return plc.atc2 ? 'OFF' : panr.tdr.mode === 'STBY' ? 'STBY' : panr.tdr.mode; }
// 송신 선택 — 기장 판이 CDU AUDIO 의 MIC 를 고른다
function _plcMic(m) { try { const now = typeof cduMic === 'function' ? cduMic() : null; const f = typeof CDU_ACT !== 'undefined' ? CDU_ACT.setMic : null; if (m && now !== m && f) f(m); } catch (e) { _swallow(e); } }
const _plcFd = () => { try { pansAct('fd'); } catch (e) { _swallow(e); } };
const _plcDopOk = () => { const ok = panr.dop.pwr === 'ON' && _plcBrk('DOPPLER'); if (!ok) _plcToast('DOPPLER 가 ON 이 아닙니다 — HOV · G.SPD 는 도플러 속도를 쓴다', 'warn'); return ok; };
// ── CDV 155 — 모드 켜짐 · 축 · 권장 엔벨로프(교범 9.21 · 4.2) ──
function plcCdvOn() {
  const m = {}, q = (k, f) => { m[k] = !!_plcTry(f, false); };
  q('hht', () => crhtOn && hhtOn); q('crht', () => crhtOn && !hhtOn); q('tdn', () => tdOn); q('tup', () => gaOn); q('hov', () => gspdOn && gspdRefFwd === 0 && gspdRefLat === 0); q('gspd', () => gspdOn && !(gspdRefFwd === 0 && gspdRefLat === 0));
  q('as', () => (simModeOn ? simIasOn : iasNsOn)); q('alt', () => altHoldOn || altArmed); q('vs', () => vsModeOn); q('hdg', () => hdgSelOn && !navApOn); q('nav', () => navApOn && navSrc === 'FMS'); q('loc', () => navApOn && navSrc === 'NAV1' && !!navRadios.NAV1.loc && !navBcOn); q('vora', () => navApOn && navSrc === 'NAV1' && !navRadios.NAV1.loc); q('gs', () => gsOn || gsArmed); q('bc', () => navApOn && navSrc === 'NAV1' && navBcOn);
  return m;
}
// 모드가 쓰는 채널 — 컬렉티브(4번째 축) · 사이클릭
const PLC_CDV_COLL = ['hht', 'crht', 'tdn', 'tup', 'alt', 'vs', 'gs'];
const _plcIas = () => _plcTry(() => (typeof simModeOn !== 'undefined' && simModeOn ? simAirspeed() : S.spd), 0) || 0;
const _plcVy = () => { const v = _plcTry(() => window.perfVy(), NaN); return Number.isFinite(v) && v > 30 ? v : 70; };
// ── AFCS APM 2010 / SFIM 155D(DUPLEX 4축) 모드 결합 로직 ──
//   기본: ATT(AUTO TRIM ON) · SAS(AUTO TRIM OFF) / 수평: HDG(26kt↑) · NAV · VOR · LOC(35kt↑) · HOV · GSPD /
//   수직: ALT(65kt↑ 사이클릭 · 60kt↓ 컬렉티브) · VS · IAS(30kt ~ VNE) · G/S · GA(1,000fpm · 75kt) · CR.HT(10 ~ 2,450ft) · FLY-UP · H.HT · TUP · TDN
//   지상(바퀴 접지)에서는 상위 모드를 걸지 않는다 · 선회 조화(Coordinated Turn)는 40kt 위
const PAN_AFCS = { vne: 175, iasMin: 30, hdgMin: 26, navMin: 35, coord: 40, altCyc: 65, altColl: 60, gaKt: 75, gaVs: 1000, crhtMin: 10, crhtMax: 2450,
  gsFwd: [-10, 50], gsLat: [-20, 20] };
const _plcGnd = () => _plcTry(() => typeof simModeOn !== 'undefined' && simModeOn && typeof _simOnGnd !== 'undefined' && _simOnGnd, false);   // 바퀴 접지(SIM)
const _plcVne = () => { const v = _plcTry(() => simVne(), NaN); return Number.isFinite(v) ? Math.min(PAN_AFCS.vne, v) : PAN_AFCS.vne; };
// 걸기 전 결합 조건 — 벗어나면 그 까닭(한국어) · 맞으면 ''
function plcCdvEnv(k) {
  const ias = _plcIas(), vs = Math.abs(_plcTry(() => S.vs, 0) || 0), vy = Math.round(_plcVy()), kt = v => `${Math.round(v)}kt`, U = k.toUpperCase();
  if (['hdg', 'nav', 'vora', 'loc', 'bc', 'alt', 'as', 'vs', 'gs', 'crht', 'tdn'].includes(k) && _plcGnd()) return `${U === 'VORA' ? 'VOR.A' : U} — 지상(접지)에서는 결합하지 않습니다`;
  if (k === 'hdg' && ias < PAN_AFCS.hdgMin) return `HDG — ${PAN_AFCS.hdgMin}kt 이상에서 겁니다(지금 ${kt(ias)})`;
  if ((k === 'nav' || k === 'vora' || k === 'loc' || k === 'bc') && ias < PAN_AFCS.navMin) return `${k === 'vora' ? 'VOR.A' : U} — ${PAN_AFCS.navMin}kt 이상에서 겁니다(지금 ${kt(ias)})`;
  if (k === 'gs' && !_plcTry(() => navApOn && navSrc === 'NAV1' && !!navRadios.NAV1.loc, false)) return 'G/S — LOC 를 잡은 뒤에만 겁니다';
  if (k === 'crht') { const h = _plcTry(() => selCrht, 500); if (h < PAN_AFCS.crhtMin || h > PAN_AFCS.crhtMax) return `CR.HT — ${PAN_AFCS.crhtMin} ~ ${PAN_AFCS.crhtMax.toLocaleString()}ft 에서 겁니다(설정 ${Math.round(h)}ft)`; }
  if (k === 'tdn') { if (ias < vy) return `T.DWN — Vy(${vy}kt) 넘어서 겁니다(지금 ${kt(ias)})`; if (vs > 200) return `T.DWN — 승강률 ±200ft/min 안에서 겁니다(지금 ${Math.round(vs)})`; }
  return '';
}
// ALT 를 잡는 축 — 65kt 위 사이클릭(피치) · 60kt 아래 컬렉티브(그 사이는 지난 축을 그대로 — 오락가락하지 않게)
let _plcAltAx = 'coll';
function plcAltAxis() { const ias = _plcIas(); if (ias >= PAN_AFCS.altCyc) _plcAltAx = 'cyc'; else if (ias < PAN_AFCS.altColl) _plcAltAx = 'coll'; if (!plc.cpl.coll) _plcAltAx = 'cyc'; return _plcAltAx; }
// 선회 조화(Coordinated Turn) — AFCS 가 걸려 있고 40kt 위일 때(14b-simgnd.js 볼)
function panCoordTurnOk() { return _plcIas() >= PAN_AFCS.coord; }
// FLY-UP — CR.HT · H.HT 가 목표 높이를 잡은 뒤 지나치게 내려가면(목표 − max(20ft, 20%)) 높이 모드를 풀고 비상 상승(GA)
const plcFly = { cap: false, on: 0 };
function plcAfcsTick() {
  if (!PLC_ON) return;
  const hold = _plcTry(() => crhtOn && !tdOn && !gaOn, false), tgt = _plcTry(() => selCrht, 500), ra = _plcTry(() => radarAltFt(), NaN);
  if (!hold || !Number.isFinite(ra)) { plcFly.cap = false; }
  else {
    if (Math.abs(ra - tgt) <= 20) plcFly.cap = true;
    const lim = tgt - Math.max(20, tgt * 0.2);
    if (plcFly.cap && ra < lim && !_plcGnd()) {
      plcFly.cap = false; plcFly.on = performance.now() + 8000;
      try { gaEngage(); } catch (e) { _swallow(e); }
      _plcToast(`FLY-UP — 레이더 고도 ${Math.round(ra)}ft(설정 ${Math.round(tgt)}ft) 안전 한계 이탈 · 자동 상승`, 'err', 3500);
      try { if (typeof fdrNote === 'function') fdrNote('AFCS FLY-UP'); } catch (e) { _swallow(e); }
    }
  }
  // GSPD — 지상속도 목표 범위(전후 −10 ~ +50kt · 좌우 −20 ~ +20kt)
  try { if (gspdOn) { gspdRefFwd = _plcCl(gspdRefFwd, PAN_AFCS.gsFwd[0], PAN_AFCS.gsFwd[1]); gspdRefLat = _plcCl(gspdRefLat, PAN_AFCS.gsLat[0], PAN_AFCS.gsLat[1]); } } catch (e) { _swallow(e); }
  // IAS 목표 — 30kt ~ VNE
  try { if (plcCdvOn().as) selSpd = _plcCl(selSpd, PAN_AFCS.iasMin, _plcVne()); } catch (e) { _swallow(e); }
}
// AFCS STRIP(지도 화면 위 · 48-panther.js _panMfd) — 축마다 걸린 모드 / 무장 · 기본 모드(ATT · SAS)
function panAfcsStrip() {
  const m = plcCdvOn(), arm = _plcTry(() => ({ alt: altArmed, gs: gsArmed }), {}), fly = plcFly.on > performance.now();
  const coll = !plc.cpl.coll ? '---' : fly ? 'FLY-UP' : m.tup ? 'GA' : m.tdn ? 'TDN' : m.hht ? 'H.HT' : m.crht ? 'CR.HT' : m.gs ? 'G/S' : m.vs ? 'VS' : (m.alt && !arm.alt && plcAltAxis() === 'coll') ? 'ALT' : '';
  const lat = m.hov ? 'HOV' : m.gspd ? 'GSPD' : m.loc ? 'LOC' : m.vora ? 'VOR' : m.nav ? 'NAV' : m.hdg ? 'HDG' : '';
  const basic = _plcOv('tfCyc') ? 'SAS' : 'ATT';
  const pit = (m.alt && !arm.alt && plcAltAxis() === 'cyc') ? 'ALT' : m.as ? 'IAS' : basic;
  return { coll: coll || '', lat: lat || '', pit, armC: arm.alt ? 'ALT.A' : arm.gs ? 'G/S' : '', armL: '', basic, coord: panCoordTurnOk() };
}
// CPL · F/D 선택 단추 — CPL COLL · CYCL 을 끄면 그 채널의 상위 모드가 풀린다 · F/D 는 비행지시 막대
function plcCdvSel(id) {
  if (id === 'cplC' || id === 'cplY') {
    const ax = id === 'cplC' ? 'coll' : 'cycl'; plc.cpl[ax] = !plc.cpl[ax];
    if (!plc.cpl[ax]) {
      const m = plcCdvOn();
      try {
        if (ax === 'coll') { if (altHoldOn) toggleAltHold(); if (vsModeOn) vsPush(); if (crhtOn) toggleCrht(); if (m.gs) toggleGs(); if (gaOn || tdOn) gaRelease(); }
        else { if (navApOn) toggleNavAp(); if (hdgSelOn || rollApOn) hdgRelease(); if (gspdOn) toggleGspd(); if (simIasOn && typeof simIasRelease === 'function') simIasRelease(); iasNsOn = false; }
        updateHoverBtns(); updateApInhibit();
      } catch (e) { _swallow(e); }
      _plcToast(`CPL ${ax === 'coll' ? 'COLL' : 'CYCL'} OFF — 그 채널의 커플 모드를 풀었습니다`, '', 1800);
    }
  } else {
    const ax = id === 'fdC' ? 'coll' : 'cycl'; plc.fdx[ax] = !plc.fdx[ax];
    const want = plc.fdx.coll || plc.fdx.cycl; if (_plcTry(() => pans.fd.on, false) !== want) _plcFd();
  }
  _plcSave();
}
function plcCdv(k) {
  try {
    if (k === 'test') { plcUi.cdvT = performance.now() + 3000; return; }
    if (k === 'ann') { plcUi.annT = performance.now() + 2500; return; }
    if (k === 'ck') { plcUi.ckT = performance.now() + 4000; return; }
    if (!_plcBrk('AP')) { _plcToast('AP 차단기가 당겨져 있습니다', 'warn'); return; }
    // 걸 때만 따진다(이미 걸린 모드를 누르면 푼다)
    if (!plcCdvOn()[k]) {
      if (_plcOv('ap1') && _plcOv('ap2')) { _plcToast('모드를 걸려면 오토파일럿 LANE 이 하나라도 ON 이어야 합니다', 'warn', 2500); return; }
      const ax = PLC_CDV_COLL.includes(k) ? 'coll' : 'cycl';
      if (!plc.cpl[ax] && k !== 'tup') { _plcToast(`CPL ${ax === 'coll' ? 'COLL' : 'CYCL'} 이 꺼져 있습니다 — 먼저 ON`, 'warn', 2200); return; }
      const why = plcCdvEnv(k); if (why) { _plcToast(why, 'warn', 3000); return; }
    }
    if (k === 'hht') {
      if (crhtOn && hhtOn) toggleCrht();
      else if ((S.spd || 0) > 60) _plcToast('H.HT 는 60kt 아래에서 겁니다', 'warn');
      else { const keep = selCrht; if (!crhtOn) toggleCrht(); selCrht = keep; hhtOn = true; if (typeof updateHoverBtns === 'function') updateHoverBtns(); }
    }
    else if (k === 'crht') crhtPush();
    else if (k === 'tdn') tdhEngage();
    else if (k === 'tup') { if (gaOn) gaRelease(); else gaEngage(); }
    else if (k === 'hov') { if (gspdOn) toggleGspd(); else if (_plcDopOk()) { toggleGspd(); if (gspdOn) { gspdRefFwd = 0; gspdRefLat = 0; plcUi.hov = true; } } }
    else if (k === 'gspd') { if (gspdOn) toggleGspd(); else if (_plcDopOk()) { toggleGspd(); plcUi.hov = false; if (gspdOn && Math.abs(S.spd || 0) < 60) { gspdRefFwd = Math.round(S.spd || 0); } } }
    else if (k === 'as') { if (!plcCdvOn().as) { try { fcpPre.ias = false; } catch (e) { _swallow(e); } } fcpSync('ias'); try { if (iasModeOn()) selSpd = Math.round(selSpd); } catch (e) { _swallow(e); } }   // 걸 때의 속도가 기준(1kt 단위)(노브로 미리 고른 값은 쓰지 않는다)
    else if (k === 'alt') toggleAltHold();
    else if (k === 'vs') vsPush();
    else if (k === 'hdg') fcpSync('hdg');
    else if (k === 'gs') toggleGs();
    else if (k === 'nav') { if (!navApOn && navSrc !== 'FMS') setNavSrc('FMS'); toggleNavAp(); }
    else if (k === 'loc' || k === 'vora') { if (navBcOn && navApOn) { navBcOn = false; return; } if (!navApOn && navSrc !== 'NAV1') setNavSrc('NAV1'); toggleNavAp(); }   // B/C 에서 LOC 를 누르면 전방 코스로
    else if (k === 'bc') {
      // B/C(백코스) — LOC 주파수일 때만 · 걸려 있으면 푼다 · LOC 가 걸려 있으면 백코스로 바꾼다. G/S 는 쓰지 않는다
      if (navBcOn && navApOn) { toggleNavAp(); return; }
      if (!_plcTry(() => navRadios.NAV1.loc, false)) { _plcToast('B/C — NAV1 에 LOC 주파수를 넣으십시오', 'warn', 2500); return; }
      if (navSrc !== 'NAV1') setNavSrc('NAV1');
      if (!navApOn) toggleNavAp();
      navBcOn = true;
      try { if (gsOn || gsArmed) toggleGs(); } catch (e) { _swallow(e); }
    }
  } catch (e) { _swallow(e); }
}
function plcDo(id, d = 1, inner = true) {
  const p = id.split(':'), up = d > 0;
  if (p[0] === 'gps') panrAct(id);
  else if (p[0] === 'brk' || p[0] === 'wb') pansAct(id);
  else if (p[0] === 'cdv') plcCdv(p[1]);
  else if (id === 'gpsOn') { if ((d > 0) !== panr.gps.on) panrAct('gps:pwr'); }
  else if (id === 'gpsMenu') panrAct(up ? 'gps:up' : 'gps:dn');
  // DOPPLER
  else if (id === 'dopPwr' || id === 'dopTest') { const k = id === 'dopPwr' ? 'pwr' : 'test', L = id === 'dopPwr' ? ['SIL', 'OFF', 'ON'] : ['GROUND', 'OFF', 'FLIGHT']; panr.dop[k] = _plcStep(L, panr.dop[k], d); _panrSave(); }
  else if (id === 'dopSea') panrAct('dop:sea');
  else if (id === 'dopCal') plc.cal = !plc.cal;
  // AFCS
  else if (id === 'lane1') _plcOvFlip('ap1'); else if (id === 'lane2') _plcOvFlip('ap2');
  else if (id === 'sas') { if (up === _plcOv('tfCyc')) _plcOvFlip('tfCyc'); }
  else if (/^tr[PRY]$/.test(id)) { const n = { P: 'atPitch', R: 'atRoll', Y: 'atYaw' }[id[2]]; if (up === _plcOv(n)) _plcOvFlip(n); }
  else if (id === 'laneTest') { if (up && d) panrAct('lane:test'); }
  else if (id === 'lanePush') panrAct('lane:test');
  else if (id === 'turb') plc.turb = up ? 'NORM' : 'TURB';
  else if (id === 'spareSw') plc.spare = up ? 'ON' : 'OFF';
  else if (id === 'master') plc.master = plc.master === 'PIL' ? 'COP' : 'PIL';
  // COM · NAV
  // XFR/MEM — 위로 밀면 XFR · 아래로 밀면 MEM(스프링 — 놓으면 가운데 · plcUp)
  else if (/^(com|nav|adf):xfr$/.test(id)) {
    plcUi.lev[p[0]] = up ? 'up' : 'dn';
    if (!up) plcMemStep(p[0]);
    else if (p[0] === 'com') panrAct('vhf:flip');
    else if (p[0] === 'nav') { if (!plc.navOff) { const [a, b] = _plcNav(); _plcNavSet(b, a); } }
    else { const A = _plcAdf(); if (A && A.on) { A.f.reverse(); try { _b206rSave(); } catch (e) { _swallow(e); } } }
  }
  else if (/^(com|nav|adf):sto$/.test(id)) plcSto(p[0]);
  else if (id === 'com') {
    if (plcUi.act.com > performance.now()) { const f = _plcTry(() => _comTune(panr.vhf.f[0], !inner, d), null); if (f && panr.vhf.on) { panr.vhf.f[0] = f; plcUi.act.com = performance.now() + 8000; _panrSave(); _panrSync(); } }
    else panrKnob('vhf', d, !inner);
  }
  else if (id === 'comSel') { if (d > 0 && !panr.vhf.on) panrAct('vhf:pwr'); else if (d > 0) plc.comSq = true; else if (plc.comSq) plc.comSq = false; else if (panr.vhf.on) panrAct('vhf:pwr'); }
  else if (id === 'nav') { if (plc.navOff) return; const [a, b] = _plcNav(), act = plcUi.act.nav > performance.now(), f = _plcTry(() => _navTune(act ? a : b, !inner, d), null); if (f) { if (act) { plcUi.act.nav = performance.now() + 8000; _plcNavSet(f, b); } else _plcNavSet(a, f); } }
  else if (id === 'navSel') plc.navOff = d < 0;
  else if ((p[0] === 'com' || p[0] === 'nav') && p[1] === 'act') plcUi.act[p[0]] = plcUi.act[p[0]] > performance.now() ? 0 : performance.now() + 8000;
  else if (p[1] === 'test' && p[0] !== 'cdv' && p[0] !== 'fu') plcUi.test[p[0]] = performance.now() + 2000;
  // ADF(RMI 바늘이 b206r.adf 를 읽는다 — 25-b206panel.js)
  else if (p[0] === 'adf' || id === 'adfSel') {
    const A = _plcAdf(); if (!A) return;
    if (id === 'adfSel') { const m = _plcStep(PLC_ADF, !A.on ? 'OFF' : A.bfo ? 'TONE' : A.mode, d); A.on = m !== 'OFF'; A.mode = m === 'ANT' ? 'ANT' : 'ADF'; A.bfo = m === 'TONE'; }
    else if (id === 'adf' && A.on) { const v = A.f[1] + d * (inner ? 1 : 100); A.f[1] = v > 1799 ? 190 : v < 190 ? 1799 : v; }
    try { _b206rSave(); } catch (e) { _swallow(e); }
  }
  // ATC
  else if (id === 'atcSel') { const m = _plcStep(PLC_ATC, plcAtcMode(), d); plc.atc2 = m === 'OFF' ? 1 : 0; panrAct('tdr:m:' + (m === 'OFF' ? 'STBY' : m)); }
  else if (id === 'atc') { const hi = !inner, i = hi ? 0 : 2, v = parseInt(panr.tdr.code.slice(i, i + 2), 8), n = (((v + d) % 64) + 64) % 64, s = n.toString(8).padStart(2, '0'); panr.tdr.code = hi ? s + panr.tdr.code.slice(2) : panr.tdr.code.slice(0, 2) + s; _panrSave(); _panrSync(); }
  else if (id === 'atc:idt') { if (!plc.atc2) panrAct('tdr:idt'); }
  else if (id === 'atc:pre') panrAct('tdr:vfr');
  // ARC-210
  else if (p[0] === 'arc') arcAct('u1', p[1]);
  else if (id === 'arcPush') arcAct('u1', 'crs');
  else if (id === 'arcVol') { arcKnob('u1', 'vol', d); }
  else if (id === 'arcSq') arcPull('u1', 'sq'); else if (id === 'arcPullOp') arcPull('u1', 'op'); else if (id === 'arcPullFrq') arcPull('u1', 'frq');
  else if (id === 'arcCrs') arcKnob('u1', 'crs', d); else if (id === 'arcOp') arcKnob('u1', 'op', d); else if (id === 'arcFrq') arcKnob('u1', 'frq', d);
  else if (id === 'atten') plc.atten = _plcStep(['OFF', 'AUTO', 'SEVERE'], plc.atten, d);
  // HF
  else if (id === 'hfVol') { if (inner) { plc.hf.vol = _plcCl(plc.hf.vol + d, 0, 10); if ((plc.hf.vol > 0) !== panr.hf.on) panrAct('hf:pwr'); } else plc.hf.sql = _plcCl(plc.hf.sql + d, 0, 10); }
  else if (id === 'hfDsbl') plcUi.sql = !plcUi.sql;
  else if (id === 'hfChan') { if (panr.hf.on) { const n = _plcTry(() => PAN_HF_CH.length, 1); pans.hf.ch = d > 0 ? pans.hf.ch : (pans.hf.ch - 2 + n * 2) % n; pansAct('hfch'); } }
  else if (id === 'hfLd') { plc.hf.cur = 1; if (panr.hf.on) try { panHfRetune(); } catch (e) { _swallow(e); } }
  else if (id === 'hfCur') {
    if (!inner) plc.hf.cur = _plcCl(plc.hf.cur + d, 0, PLC_HF_F.length - 1);
    else if (panr.hf.on) {
      const f = PLC_HF_F[plc.hf.cur][0];
      if (f === 'MODE') panrAct('hf:mode'); else if (f === 'PWR') plc.hf.pwr = _plcCl(plc.hf.pwr + d, 0, 2);
      else { panr.hf.f = _plcCl(+(panr.hf.f + d * f).toFixed(4), 2, 29.9999); try { panHfRetune(); } catch (e) { _swallow(e); } _panrSave(); }
    }
  }
  // EMERG FLOAT
  else if (id === 'fltSel') { const n = _plcStep(PLC_FLT, plc.fltMode, d); if (n !== plc.fltMode) { plc.fltMode = n; plcFloatTick(true); } }
  else if (id === 'fltGuard') { if (!plcUi.cover) { plcUi.cover = true; plcUi.coverT = performance.now() + 6000; } else { plcUi.cover = false; try { panGripPress('float'); } catch (e) { _swallow(e); } } }
  else if (id === 'fu:test') { plcUi.fuTest = performance.now() + 2500; }   // FUEL TEST — 등 시험(2.5초)
  else if (id === 'fu:jet1' || id === 'fu:jet2') {   // FUEL JET — 덮개(한 번) → 스위치
    const n = id.slice(-1), ck = 'jetCov' + n;
    if (pano.fuel['jet' + n] === 'ON') { if (!up) { pano.fuel['jet' + n] = 'OFF'; plcUi[ck] = 0; _panoSave(); } }
    else if (!(plcUi[ck] > performance.now())) plcUi[ck] = performance.now() + 6000;
    else if (up) { pano.fuel['jet' + n] = 'ON'; _panoSave(); _plcToast(`FUEL JET ${n} — ${n === '1' ? '앞(1)' : '뒤(2)'} 묶음 연료 배출 중`, 'warn', 2500); }
  }
  else if (id === 'fu:xfer') panrAct('fuel:xfer:' + _plcStep(['R', 'OFF', 'L'], pano.fuel.xfer, d));   // 왼쪽(+) ⇐ · 오른쪽(−) ⇒
  else if (p[0] === 'fu') { const k = p[1], isOn = pano.fuel[k] === 'ON'; if (up !== isOn) panrAct('fuel:' + k); }
  else if (id === 'elt') { const n = _plcStep(['OFF', 'ARM', 'ON'], panr.elt, d); if (n !== panr.elt) panrAct('elt:' + n); }
  else if (id === 'hook') { plc.nwLock = !plc.nwLock; try { uiToast(plc.nwLock ? 'NOSE WHEEL LOCKED — 앞바퀴 고정(곧게)' : 'NOSE WHEEL FREE — 앞바퀴 자유(택시 선회)', '', 1800); } catch (e) { _swallow(e); } }
  else if (id === 'hookArm') { try { if (typeof panSysHit === 'function') panSysHit('harpoon'); } catch (e) { _swallow(e); } }
  // DIRECT GYRO 1(기장 HSI — hdgRef) · 2(부조종사 쪽 상태)
  else if (id === 'dg1') { const want = up ? 'MG' : 'DG'; try { if (typeof hdgRef !== 'undefined' && hdgRef !== want && typeof toggleHdgRef === 'function') toggleHdgRef(); } catch (e) { _swallow(e); } }
  else if (id === 'dg2') plc.gyro.m2 = up ? 'MG' : 'DG';
  else if (id === 'leftLt') plc.leftLt = up ? 'PIL' : 'COP';
  else if (id === 'dgL1' || id === 'dgR1') { try { if (typeof dgAdjust === 'function') dgAdjust(id === 'dgL1' ? -1 : 1); } catch (e) { _swallow(e); } }
  else if (id === 'dgL2' || id === 'dgR2') { if (plc.gyro.m2 === 'DG') plc.gyro.e2 = (plc.gyro.e2 + (id === 'dgL2' ? -1 : 1) + 360) % 360; }
  // PARKING — 주기 브레이크(스페이스 두 번과 같은 것)
  else if (id === 'park') { try { if (typeof simParkBrake !== 'undefined') simParkBrake = !simParkBrake; } catch (e) { _swallow(e); } }
  // 커플러
  // H.HT · CR.HT 노브 — 한 칸이 10ft(10 단위로 맞춰 옮긴다 · 누르고 있으면 빨라진다 — 아래 _plcDown). 눈금 범위 안에서
  else if (id === 'hhtK') { selHht = _plcStep10(selHht, d, PLC_HHT[0], PLC_HHT[PLC_HHT.length - 1]); }
  else if (id === 'crhtK') { selCrht = _plcStep10(selCrht, d, PLC_CRHT[0], PLC_CRHT[PLC_CRHT.length - 1]); try { fcpPre.crht = true; } catch (e) { _swallow(e); } }
  else if (id === 'cplC' || id === 'cplY' || id === 'fdC' || id === 'fdY') plcCdvSel(id);
  else if (id === 'cdv:dim') plc.cdvDim = _plcCl((plc.cdvDim ?? 8) + d, 0, 10);
  // 오디오
  else if (p[0] === 'cop' || p[0] === 'pil') {
    const A = plc.aud[p[0]];
    if (p[1] === 'v') {
      if (inner && d === 0) { const t = PLC_AUD.find(x => x[0] === p[2]); if (t[2]) { A.mic = t[2]; if (p[0] === 'pil') _plcMic(t[2]); } }
      else { A.vol[p[2]] = _plcCl(A.vol[p[2]] + d, 0, 10); if (p[2] === 'uhf' && p[0] === 'pil') try { window.cduSetUvhfVol(A.vol.uhf * 10); } catch (e) { _swallow(e); } }
    }
    else if (p[1] === 'l') A.lis[p[2]] = !A.lis[p[2]];
    else if (p[1] === 'sel') A.sel = A.sel === 'N' ? 'EMER' : 'N';
    else if (p[1] === 'ptt') { if (d < 0) { if (p[0] === 'pil') _plcMic(A.mic); try { radioPtt(true); } catch (e) { _swallow(e); } plcUi.ptt = p[0]; } }
  }
  _plcSave(); plcRender();
}
function plcUp(id) {                                             // 스프링 스위치를 놓는다(RAD 송신 · TEST · XFR/MEM)
  if (/:xfr$/.test(id)) plcUi.lev[id.split(':')[0]] = 'mid';
  if (/:ptt$/.test(id)) { if (plcUi.ptt) try { radioPtt(false); } catch (e) { _swallow(e); } plcUi.ptt = null; }
  plcRender();
}
// 눈금 노브 — 지금 값에서 다음 눈금으로
// 10ft 한 칸 — 10 단위가 아니면(지금 높이로 건 1,237 등) 먼저 그쪽 10 단위로(▲ 1,240 · ▼ 1,230)
function _plcStep10(v, d, lo, hi) { const n = d > 0 ? Math.floor(v / 10) * 10 + 10 : Math.ceil(v / 10) * 10 - 10; return Math.max(lo, Math.min(hi, n)); }

// ── 다시 그리기(바뀐 것만) ──
let _plcRoot = null, _plcIdx = null;
function _plcIndex() {
  const q = (a) => { const m = {}; _plcRoot.querySelectorAll(`[data-${a}]`).forEach(e => { const k = e.getAttribute('data-' + a); (m[k] = m[k] || []).push(e); }); return m; };
  _plcIdx = { d: q('ld'), d7: q('ld7'), s: q('l7'), l: q('ll'), r: q('lr'), c: q('lc'), cap: q('lcap') };
}
function plcRender() {
  if (!_plcRoot || !_plcIdx) return;
  const I = _plcIdx, now = performance.now(), pw = _plcPwr();
  const txt = (k, t) => {
    const g7 = I.d7[k], ok = !!g7 && _lc7Ok(t);   // 숫자 글자창 — 일곱 조각으로 그릴 수 있으면 조각으로 · 아니면 주황 글자로
    (I.d[k] || []).forEach(e => { if (e._t !== t) { e._t = t; e.innerHTML = t; } if (g7 && e._h !== ok) { e._h = ok; e.classList.toggle('ld-hid', ok); } });   // 글은 늘 넣어 둔다(읽기 · 검사) — 조각으로 그리면 감춘다
    (g7 || []).forEach(e => { const v = ok ? t : ''; if (e._t !== v) { e._t = v; e.innerHTML = v === '' ? '' : _lc7Txt(v, e.dataset.a); } });
  };
  const seg = (k, t) => (I.s[k] || []).forEach(e => { if (e._t !== t) { e._t = t; e.innerHTML = t === '' ? '' : _lc7(t); } });
  const lamp = (k, on) => (I.l[k] || []).forEach(e => e.classList.toggle('on', !!on));
  const cap = (k, on) => (I.cap[k] || []).forEach(e => e.classList.toggle('on', !!on));
  const rot = (k, a) => (I.r[k] || []).forEach(e => { if (e._a !== a) { e._a = a; e.setAttribute('transform', `rotate(${a})`); } });
  const tog = (k, p) => (I.c[k] || []).forEach(e => { if (e.dataset.p !== p) e.dataset.p = p; });
  const on = (k, v) => (I.c[k] || []).forEach(e => e.classList.toggle('on', !!v));
  // DIRECT GYRO · PARKING
  { const dg1 = _plcTry(() => hdgRef === 'DG', false); tog('dg1', dg1 ? 'dn' : 'up'); tog('dg2', plc.gyro.m2 === 'DG' ? 'dn' : 'up'); lamp('dg1l', pw && dg1); lamp('dg2l', pw && plc.gyro.m2 === 'DG');
    const pk = _plcTry(() => !!simParkBrake, false); rot('parkH', pk ? 90 : 0); txt('parkS', pk ? 'SET' : 'OFF'); rot('leftLt', plc.leftLt === 'COP' ? -40 : 40); }
  // DOPPLER
  const D = panr.dop, dopOn = pw && _plcBrk('DOPPLER') && D.pwr !== 'OFF';
  tog('dopPwr', D.pwr === 'ON' ? 'up' : D.pwr === 'OFF' ? 'mid' : 'dn'); tog('dopTest', D.test === 'FLIGHT' ? 'up' : D.test === 'OFF' ? 'mid' : 'dn');
  cap('sea', dopOn && (D.sea || D.test !== 'OFF')); cap('land', dopOn && (!D.sea || D.test !== 'OFF')); cap('dopmem', dopOn && (D.pwr === 'SIL' || D.test !== 'OFF')); rot('dopCal', plc.cal ? 60 : -40);
  // GPS
  const gOn = pw && panr.gps.on && _plcBrk('GPS'), gt = gOn ? panrGpsText() : ['', ''], esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  txt('gps1', esc(gt[0])); txt('gps2', esc(gt[1])); rot('gpsOn', panr.gps.on ? 40 : -110);
  ['NAV', 'WPT', 'NRST', 'DTO', 'FPL', 'CALC', 'AUX', 'MSG'].forEach(k => on('gps:' + k, gOn && panr.gps.page === k));
  // AFCS
  const ax = _plcTry(() => afcsAxes(), null), brkAp = _plcBrk('AP'), tst = now < panr.lane.test;
  const l1 = pw && brkAp && !!ax && ax.ap1 && !ax.fail, l2 = pw && brkAp && !!ax && ax.ap2 && !ax.fail;
  const sasA = ax ? ax.sas : [true, true, true], axs = { P: sasA[2], R: sasA[1], Y: sasA[1] };
  ['P', 'R', 'Y'].forEach(k => [[1, l1], [2, l2]].forEach(([n, ok]) => { const g = ok && !axs[k]; lamp(`an${n}${k}g`, pw && (tst || g)); lamp(`an${n}${k}a`, pw && (tst || !g)); }));
  on('lane1', !_plcOv('ap1')); on('lane2', !_plcOv('ap2'));
  tog('laneTest', tst ? 'up' : 'dn'); tog('turb', plc.turb === 'NORM' ? 'up' : 'dn'); tog('spareSw', plc.spare === 'ON' ? 'up' : 'dn'); tog('sas', _plcOv('tfCyc') ? 'dn' : 'up');
  tog('trP', _plcOv('atPitch') ? 'dn' : 'up'); tog('trR', _plcOv('atRoll') ? 'dn' : 'up'); tog('trY', _plcOv('atYaw') ? 'dn' : 'up');
  lamp('lmP', pw && (tst || _plcOv('atPitch'))); lamp('lmR', pw && (tst || _plcOv('atRoll'))); lamp('lmY', pw && (tst || _plcOv('atYaw'))); lamp('lmC', pw && (tst || !l1 || !l2));
  seg('afcs', !pw ? '' : tst ? '8' : !ax || ax.fail ? 'F' : ax.apOff ? '-' : 'A');
  rot('master', plc.master === 'PIL' ? 0 : 180);
  // COM · NAV
  const tcom = now < (plcUi.test.com || 0), tnav = now < (plcUi.test.nav || 0), cOn = pw && panr.vhf.on && _plcBrk('VHF'), nOn = pw && !plc.navOff, nf = _plcNav();
  const fmt = f => Number(f).toFixed(2);
  seg('comA', !cOn ? '' : tcom ? '888.88' : fmt(panr.vhf.f[0])); seg('comB', !cOn ? '' : plcUi.act.com > now ? '------' : fmt(panr.vhf.f[1])); txt('comM', cOn ? (plcUi.act.com > now ? 'ACT' : _plcMemTxt('com') || (plc.comSq ? 'SQ' : '')) : '');
  seg('navA', !nOn ? '' : tnav ? '888.88' : fmt(nf[0])); seg('navB', !nOn ? '' : plcUi.act.nav > now ? '------' : fmt(nf[1])); txt('navM', nOn ? (plcUi.act.nav > now ? 'ACT' : _plcMemTxt('nav')) : '');
  rot('comSel', !panr.vhf.on ? -55 : plc.comSq ? 45 : 0); rot('navSel', plc.navOff ? -55 : 10);
  // ADF · ATC
  const A = _plcAdf(), aOn = pw && A && A.on; seg('adfA', aOn ? (now < (plcUi.test.adf || 0) ? '8888' : String(A.f[0]).padStart(4, ' ')) : ''); seg('adfB', aOn ? String(A.f[1]).padStart(4, ' ') : ''); txt('adfM', aOn ? (_plcMemTxt('adf') || (A.bfo ? 'TONE' : A.mode)) : '');
  ['com', 'nav', 'adf'].forEach(k => tog(k + ':xfr', plcUi.lev[k] || 'mid'));
  rot('adfSel', !A || !A.on ? -100 : A.bfo ? 35 : A.mode === 'ANT' ? -75 : -35);
  const am = plcAtcMode(), tOn = pw && am !== 'OFF' && _plcBrk('TDR'), idt = now < panr.tdr.idt, rep = am !== 'STBY' && (idt ? Math.floor(now / 300) % 2 === 0 : Math.floor(now / 1500) % 2 === 0);
  seg('atcA', tOn ? (now < (plcUi.test.atc || 0) ? '8888' : panr.tdr.code) : ''); seg('atcB', tOn && am === 'ALT' ? String(Math.max(0, Math.round(_plcTry(() => S.alt, 0) / 100))).padStart(3, '0') : ''); txt('atcM', tOn ? `${am}${idt ? ' ID' : rep ? ' R' : ''}` : '');
  rot('atcSel', { OFF: -100, STBY: -75, ON: -25, ALT: 35 }[am]);
  // 오디오
  ['cop', 'pil'].forEach(w => {
    const a = plc.aud[w]; let mic = a.mic; if (w === 'pil') mic = _plcTry(() => cduMic(), mic);
    PLC_AUD.forEach(([k, , m]) => { rot(`${w}:v:${k}`, (a.vol[k] - 5) * 27); on(`${w}:v:${k}`, m && m === mic); });
    Object.keys(a.lis).forEach(k => { on(`${w}:l:${k}`, a.lis[k]); lamp(`${w}l${k}`, a.lis[k]); });
    rot(`${w}:sel`, a.sel === 'N' ? -16 : 16); tog(`${w}:ptt`, plcUi.ptt === w ? 'dn' : 'mid');
  });
  // ARC-210
  const ad = _plcTry(() => arcDisplay('u1'), null), u1 = _plcTry(() => arc.u1, null);
  if (ad && u1) {
    const off = !pw || ad.off; txt('arcCh', off ? '' : ad.chCur ? `<tspan class="cur">${ad.ch}</tspan>` : (ad.ch || ''));
    let f = ad.l1 || ''; if (!off && ad.curIdx != null) { const s = f.padStart(7, '0'), q = [0, 1, 2, 4, 5][ad.curIdx], wd = ad.curIdx === 4 ? 2 : 1; f = `${s.slice(0, q)}<tspan class="cur">${s.slice(q, q + wd)}</tspan>${s.slice(q + wd)}`; }
    txt('arcF', off ? '' : f); txt('arcS', off ? '' : esc((ad.l2 || '').slice(0, 26)));
    const AO = [-84, -48, -14, 26, 62, 104, 240], AF = [-118, -82, -46, 4, 42, 78, 116];
    rot('arcOp', AO[ARC_OP.indexOf(u1.op)]); rot('arcFrq', AF[ARC_FRQ.indexOf(u1.frq)]); rot('arcVol', (u1.vol - 50) * 2.7);
    on('arcPullOp', u1.pull.op); on('arcPullFrq', u1.pull.frq); on('arcSq', u1.sqOff);
  }
  tog('atten', plc.atten === 'SEVERE' ? 'up' : plc.atten === 'AUTO' ? 'mid' : 'dn'); lamp('atten', pw && plc.atten === 'SEVERE');
  // HF
  const hOn = pw && panr.hf.on && _plcBrk('HF'), tune = _plcTry(() => now < pans.hf.tune, false), cur = plc.hf.cur;
  txt('hfO', hOn ? (tune ? 'TUNE' : plcUi.sql ? 'DSBL' : 'T/R') : ''); txt('hfM', hOn ? (cur === 0 ? `<tspan class="cur">${panr.hf.mode}</tspan>` : panr.hf.mode) : '');
  if (hOn) { const s = panr.hf.f.toFixed(4).padStart(7, '0'), q = [null, 1, 3, 4, 5, 6][cur]; txt('hfF', q != null ? `${s.slice(0, q)}<tspan class="cur">${s[q]}</tspan>${s.slice(q + 1)}` : s); const pwr = ['LO', 'MED', 'HI'][plc.hf.pwr]; txt('hfP', cur === 6 ? `<tspan class="cur">${pwr}</tspan>` : pwr); } else { txt('hfF', ''); txt('hfP', ''); }
  rot('hfVol', ((panr.hf.on ? plc.hf.vol : 0) - 5) * 27); rot('hfCur', cur * 40 - 120);
  // 부주 · 고리
  const arm = panr.float === 'ARMED'; rot('fltSel', { OFF: -135, AUTO: -70, MAN: -40 }[plc.fltMode] ?? -135);
  if (plcUi.cover && now > (plcUi.coverT || 0)) plcUi.cover = false;
  on('fltGuard', plcUi.cover); lamp('flt1', pw && arm); lamp('flt2', pw && arm);   // 1 · 2 — 점화 회로에 전기가 들어오면(교범)
  { const hp = _plcTry(() => pans.harp, 'OFF'); rot('nwH', plc.nwLock ? 90 : 0); txt('nwS', plc.nwLock ? 'LOCKED' : 'FREE'); cap('hk1', pw && hp !== 'OFF'); cap('hk2', pw && hp !== 'OFF'); }
  // 커플러
  const m = plcCdvOn(), ann = now < (plcUi.annT || 0);
  const ct = now < plcUi.cdvT; Object.keys(m).forEach(k => lamp('cdv' + k, pw && brkAp && (ct || ann || m[k])));
  const fdOn = _plcTry(() => pans.fd.on, false); if (!fdOn && (plc.fdx.coll || plc.fdx.cycl)) { plc.fdx.coll = plc.fdx.cycl = false; } else if (fdOn && !plc.fdx.coll && !plc.fdx.cycl) { plc.fdx.coll = plc.fdx.cycl = true; }   // 다른 곳(FD 단추)에서 켜고 끈 것도
  on('cplC', pw && brkAp && (ann || ct || plc.cpl.coll)); on('cplY', pw && brkAp && (ann || ct || plc.cpl.cycl)); on('fdC', pw && (ann || ct || plc.fdx.coll)); on('fdY', pw && (ann || ct || plc.fdx.cycl));
  const ck = now < (plcUi.ckT || 0), cfail = !brkAp || !ax || !!ax.fail || (_plcOv('ap1') && _plcOv('ap2')); lamp('cdvfail', pw && (ann || ct || (ck && cfail)));   // CHECK/FAIL
  rot('cdv:dim', ((plc.cdvDim ?? 8) - 5) * 27);
  rot('hhtK', _plcDial(PLC_HHT, [-20, 30, 65, 100, 170, 240, 290], _plcTry(() => selHht, 50))); rot('crhtK', _plcDial(PLC_CRHT, [35, 62, 90, 118, 178, 238, 270, 302], _plcTry(() => selCrht, 500)));
  txt('cdv', !pw ? '' : ck ? (!brkAp ? 'FAIL CB AP' : !ax || ax.fail ? 'FAIL AFCS' : _plcOv('ap1') && _plcOv('ap2') ? 'FAIL LANE' : 'CHECK OK') : !brkAp ? '' : ct ? '8888888888' : m.hht || m.tdn ? `H.HT ${Math.round(selHht)}` : m.crht ? `CR.HT ${Math.round(selCrht)}` : m.alt ? `ALT ${Math.round(selAlt)}` : m.vs ? `VS ${Math.round(selVS)}` : '');
  // 사진 밖 장비
  const F = _plcTry(() => pano.fuel, {}), fq = k => _plcTry(() => pans.fuel[k] < 60, false);
  const ft = now < (plcUi.fuTest || 0);   // FUEL TEST — 모든 등이 켜진다
  ['p1', 'p2', 'p3', 'p4', 'add'].forEach(k => tog('fu:' + k, F[k] === 'ON' ? 'up' : 'dn'));
  [1, 2].forEach(n => { tog('fu:jet' + n, F['jet' + n] === 'ON' ? 'up' : 'dn'); on('fu:jet' + n, F['jet' + n] === 'ON' || (plcUi['jetCov' + n] || 0) > now); lamp('fuJ' + n, pw && (ft || F['jet' + n] === 'ON')); lamp('fuF' + n, pw && ft); }); tog('fu:xfer', F.xfer === 'L' ? 'up' : F.xfer === 'R' ? 'dn' : 'mid');
  lamp('fuQ1', pw && (ft || fq('fwd'))); lamp('fuQ2', pw && (ft || fq('aft'))); lamp('fuP1', pw && (ft || (F.p1 !== 'ON' && F.p3 !== 'ON'))); lamp('fuP2', pw && (ft || (F.p2 !== 'ON' && F.p4 !== 'ON'))); { const fl = _plcTry(() => panXferFlow(), 0); lamp('fuXL', pw && (ft || fl === 1)); lamp('fuXR', pw && (ft || fl === 2)); }   // 연료가 흐르는 쪽 화살표만 녹색
  tog('elt', panr.elt === 'ON' ? 'up' : panr.elt === 'ARM' ? 'mid' : 'dn'); lamp('elt', panr.elt === 'ON' && Math.floor(now / 500) % 2 === 0);
  // W&B
  const wbv = _plcTry(() => panWb(), null), WB = _plcTry(() => pans.wb, null);
  if (wbv && WB) {
    txt('wbcrew', String(WB.crew)); txt('wbpax', String(WB.pax)); txt('wbcargo', String(WB.cargo));
    const fu = _plcTry(() => Math.round(pans.fuel.fwd + pans.fuel.aft), 0);
    txt('wbS', `GW ${Math.round(wbv.gw)}kg${wbv.over ? ' ▲MTOW' : ''} · CG ${wbv.cg.toFixed(2)}m${wbv.cgOk ? '' : ' ▲'} · FUEL ${fu}kg`);
  }
  // 차단기
  Object.keys(I.c).forEach(k => { if (k.startsWith('brk:')) on(k, _plcTry(() => !!pans.brk[k.slice(4)], false)); });
  // 조명 — 밤이면 판이 어두워지고 글자만 남는다(오버헤드 조명 노브 pano.lt)
  const tod = _plcTry(() => env.tod, 'DAY'), lt = _plcTry(() => (+pano.lt.plt + +pano.lt.cplt) / 20, 0.6);
  _plcRoot.parentNode.style.setProperty('--lc-k', tod === 'NIGHT' ? Math.round(16 + lt * 22) + '%' : tod === 'DUSK' ? Math.round(45 + lt * 35) + '%' : '100%');
  _plcRoot.classList.toggle('night', tod === 'NIGHT');
}
function _plcDial(V, A, v) { for (let i = 1; i < V.length; i++) if (v <= V[i]) { const t = _plcCl((v - V[i - 1]) / (V[i] - V[i - 1]), 0, 1); return Math.round(A[i - 1] + (A[i] - A[i - 1]) * t); } return A[A.length - 1]; }

// ── 누름 ──
let _plcHold = null, _plcRep = null, _plcMom = null;
let _plcAcc = null;   // 누르고 있으면 빨라지는 노브(H.HT · CR.HT — 48-panther.js panAccel)
function _plcStop() { if (_plcAcc) { _plcAcc.on = false; _plcAcc.stop(); _plcAcc = null; } clearTimeout(_plcHold); clearInterval(_plcRep); _plcHold = _plcRep = null; if (_plcMom) { const id = _plcMom; _plcMom = null; plcUp(id); } }
// 누른 자리 — 컨트롤 가운데에서의 어긋남(눕힌 판은 되돌려서) · 반지름 비
function _plcPos(el, e) {
  const r = (el.querySelector(':scope > circle') || el).getBoundingClientRect();   // 몸통(첫 원)이 기준 — 돌아가는 바늘이 상자를 키우지 않게
  let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
  if (el.dataset.lrot) { const t = dx; dx = -dy; dy = t; }                     // −90° 눕힌 판(기장 오디오)
  return { dx, dy, q: Math.hypot(dx, dy) / (Math.min(r.width, r.height) / 2) };
}
function _plcDown(e) {
  if (e.button) return;
  const el = e.target.closest('[data-lc]');
  if (_plcZoomTap(e, el)) { e.preventDefault(); e.stopPropagation(); _plcStop(); return; }
  if (!el) return;
  e.preventDefault(); e.stopPropagation();
  const id = el.dataset.lc, k = el.dataset.lk, p = _plcPos(el, e), inner = p.q < (+el.dataset.lin || 2);
  _plcStop();
  if (k === 'b') plcDo(id, 1);
  else if (k === 't') plcDo(id, p.dy < 0 ? 1 : -1);
  else if (k === 'tm') { plcDo(id, p.dy < 0 ? 1 : -1); _plcMom = id; }
  else {
    const d = p.dx < 0 ? -1 : 1;
    if (k === 'v' && inner) { plcDo(id, 0, true); return; }                      // 음량 노브 흰 머리 — 송신 선택
    if ((id === 'hhtK' || id === 'crhtK') && typeof panAccel === 'function') {   // 10ft · 누르고 있으면 빨라진다
      const A = { on: true, t0: performance.now() }; _plcAcc = A;
      A.stop = panAccel(() => plcDo(id, d, inner), () => A.on && performance.now() - A.t0 < 15000);
      return;
    }
    plcDo(id, d, inner); _plcHold = setTimeout(() => { _plcRep = setInterval(() => plcDo(id, d, inner), 140); }, 420);
  }
}
function _plcWheel(e) {
  const el = e.target.closest('[data-lc]'); if (!el || !['k', 'v', 't'].includes(el.dataset.lk)) return;
  e.preventDefault(); e.stopPropagation();
  const p = _plcPos(el, e); plcDo(el.dataset.lc, e.deltaY > 0 ? -1 : 1, el.dataset.lk === 'v' ? false : p.q < (+el.dataset.lin || 2));
}
// ── 기기 확대 — 판(.lc-pl)을 누르면 그 판이 창에 꽉 차게(SVG viewBox) · '◀ 전체' · Esc · 판 밖 누르기로 돌아온다 ──
const PLC_ZM = { vb: [0, 0, LC_W, LC_H], cur: null, raf: 0, min: [300, 220] };
function _plcSvgEl() { return _plcRoot ? _plcRoot.querySelector('.lc-svg') : null; }
function _plcVbSet(v) { PLC_ZM.vb = v; const s = _plcSvgEl(); if (s) s.setAttribute('viewBox', v.map(n => +n.toFixed(1)).join(' ')); }
function _plcVbTo(t, ms = 240) {
  cancelAnimationFrame(PLC_ZM.raf);
  const f = PLC_ZM.vb.slice(), t0 = performance.now();
  if (ms <= 0 || document.hidden) { _plcVbSet(t); PLC_ZM.busy = false; return; }
  PLC_ZM.busy = true;   // 움직이는 중(검사가 끝날 때까지 기다린다)
  const tok = PLC_ZM.tok = (PLC_ZM.tok || 0) + 1;
  const step = now => { if (tok !== PLC_ZM.tok) return; const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3); _plcVbSet(f.map((v, i) => v + (t[i] - v) * e)); if (k < 1) PLC_ZM.raf = requestAnimationFrame(step); else PLC_ZM.busy = false; };
  // 바쁘거나 가려진 창에서는 그리기 신호(rAF)가 멈출 수 있다 — 제때 끝나지 않으면 끝 자리로 곧바로
  setTimeout(() => { if (tok === PLC_ZM.tok && PLC_ZM.busy) { cancelAnimationFrame(PLC_ZM.raf); _plcVbSet(t); PLC_ZM.busy = false; } }, ms + 150);
  PLC_ZM.raf = requestAnimationFrame(step);
}
// 화면 좌표 → 그림 좌표(지금 viewBox · 가운데 맞춤)
function _plcToSvg(cx, cy) {
  const s = _plcSvgEl(), r = s.getBoundingClientRect(), [vx, vy, vw, vh] = PLC_ZM.vb, k = Math.min(r.width / vw, r.height / vh) || 1;
  return [vx + (cx - r.left - (r.width - vw * k) / 2) / k, vy + (cy - r.top - (r.height - vh * k) / 2) / k];
}
// 판의 그림 좌표 상자(눕힌 기장 오디오도 화면 상자로 셈하므로 그대로 맞는다)
function _plcBox(pl) {
  const r = pl.getBoundingClientRect(), a = _plcToSvg(r.left, r.top), b = _plcToSvg(r.right, r.bottom);
  return [a[0], a[1], b[0] - a[0], b[1] - a[1]];
}
function plcZoom(pl, ms, px, py) {
  if (!_plcRoot) return;
  if (typeof pl === 'string') pl = _plcRoot.querySelector(`[data-lc="${pl}"]`)?.closest('.lc-pl') || null;   // 컨트롤 이름으로도(검사 · 교관)
  if (!pl) { PLC_ZM.cur = null; _plcRoot.classList.remove('lc-zoom'); _plcVbTo([0, 0, LC_W, LC_H], ms); return; }
  let [x, y, w, h] = _plcBox(pl); const pad = 12;
  x -= pad; y -= pad; w += pad * 2; h += pad * 2;
  // 아주 작은 판(AFCS MASTER 등)은 너무 커지지 않게 둘레를 조금 함께
  const [mw, mh] = PLC_ZM.min; if (w < mw) { x -= (mw - w) / 2; w = mw; } if (h < mh) { y -= (mh - h) / 2; h = mh; }
  // 넓은 판(전기 관리 · 차단기 판 등)은 판 전체로는 별로 커지지 않는다 — 누른 자리 둘레를 2.4배로
  { const zk = 2.4, mw = LC_W / zk, mh = LC_H / zk;
    if ((w > mw * 1.05 || h > mh * 1.05) && Number.isFinite(px)) {
      const [cx, cy] = _plcToSvg(px, py), nw = Math.min(w, mw), nh = Math.min(h, Math.max(mh * 0.5, nw * 0.75));
      x = _plcCl(cx - nw / 2, x, x + w - nw); y = _plcCl(cy - nh / 2, y, y + h - nh); w = nw; h = nh; } }
  x = w < LC_W ? _plcCl(x, 0, LC_W - w) : x; y = h < LC_H ? _plcCl(y, 0, LC_H - h) : y;   // 그림 밖(검은 바닥)이 덜 보이게
  PLC_ZM.cur = pl; _plcRoot.classList.add('lc-zoom'); _plcVbTo([x, y, w, h], ms);
  // 창이 통째로 줄어 보이면(07a 창 배율) 돌아가기 단추가 손가락보다 작아진다 — 줄어든 만큼 되키운다
  const bk = _plcRoot.querySelector('.lc-back'), k = _plcRoot.getBoundingClientRect().width / (_plcRoot.offsetWidth || 1);
  if (bk) bk.style.transform = k > 0 && k < 0.95 ? `scale(${Math.min(3, 1 / k).toFixed(3)})` : '';
}
// 누르기 앞 — 확대를 먼저 가린다. 돌려주는 값이 true 면 이 누름은 확대에만 쓴다
function _plcZoomTap(e, el) {
  if (PLC_ZM.cur && !PLC_ZM.cur.isConnected) { PLC_ZM.cur = null; PLC_ZM.vb = [0, 0, LC_W, LC_H]; }   // 그림을 새로 얹었으면(창을 다시 만듦) 확대 기억을 버린다
  const pl = e.target.closest('.lc-pl'), touch = !!e.pointerType && e.pointerType !== 'mouse';
  if (!PLC_ZM.cur) { if (pl && (touch || !el)) { plcZoom(pl, undefined, e.clientX, e.clientY); return true; } return false; }
  if (pl === PLC_ZM.cur) return false;
  if (pl) { plcZoom(pl, undefined, e.clientX, e.clientY); return true; }          // 커진 채로 옆 판을 누르면 그 판으로
  plcZoom(null); return true;                    // 판 밖(빈 바닥)
}
function plcMount() {
  const host = document.getElementById('panrad');
  if (host && !host.dataset.built && typeof panrBuild === 'function') { panrBuild(); return; }   // panrBuild 가 다시 부른다
  if (!host || !host.dataset.built || host.querySelector('.lc-root')) return;
  lcDefsMount(host.ownerDocument);
  const d = host.ownerDocument.createElement('div'); d.className = 'lc-root'; d.innerHTML = plcSvg();
  host.insertBefore(d, host.firstChild);
  const b = host.ownerDocument.createElement('button'); b.type = 'button'; b.className = 'lc-back'; b.textContent = '◀ 전체 콘솔'; b.title = '전체 콘솔로 돌아가기(Esc)'; d.appendChild(b);
  b.addEventListener('pointerdown', e => e.stopPropagation());
  b.addEventListener('click', e => { e.stopPropagation(); plcZoom(null); });
  host.classList.add('lc-on');
  _plcRoot = d; _plcIndex(); PLC_ZM.cur = null; PLC_ZM.vb = [0, 0, LC_W, LC_H];
  d.addEventListener('pointerdown', _plcDown); ['pointerup', 'pointercancel', 'pointerleave'].forEach(v => d.addEventListener(v, _plcStop));
  d.addEventListener('wheel', _plcWheel, { passive: false });
  plcRender();
}
if (PLC_ON) {
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && PLC_ZM.cur && _plcRoot && _plcRoot.getClientRects().length) plcZoom(null); });
  try { appRegister({ plcZoom }); } catch (e) { _swallow(e); }
}
// ── EMERG FLOAT — MAN: 늘 무장 · AUTO: 80kt 이상 · 200ft 이상에서 무장(땅에 닿으면 해제) · OFF ──
//   무장(회로 통전)이면 1 · 2 등과 계기판 FLOAT 등이 켜지고, 오른쪽 바퀴집의 침수 감지기가 물에 닿으면 저절로 부풀린다
const PLC_FLT_KT = 80, PLC_FLT_FT = 200;   // AUTO 무장 조건(속도 · 전파고도)
// AUTO — 속도 80kt 이상 · 높이 200ft 이상을 함께 넘으면 무장(그 뒤 낮게 내려와도 착수 때까지 무장 유지) · 땅에 내려앉으면 풀린다
function plcFloatArmedWant() {
  if (plc.fltMode === 'MAN') return true;
  if (plc.fltMode !== 'AUTO') { plcUi.fltLatch = false; return false; }
  const ias = _plcTry(() => (typeof simModeOn !== 'undefined' && simModeOn ? simAirspeed() : S.spd), 0) || 0;
  const agl = _plcTry(() => (typeof radarAltFt === 'function' ? radarAltFt() : S.alt), 0) || 0;
  if (ias >= PLC_FLT_KT && agl >= PLC_FLT_FT) plcUi.fltLatch = true;
  else if (agl < 5 && ias < 30) plcUi.fltLatch = false;
  return !!plcUi.fltLatch;
}
function plcFloatTick(user) {
  if (typeof panr === 'undefined') return;
  const want = plcFloatArmedWant() && _plcBrk('FLOAT') ? 'ARMED' : 'OFF';
  if (panr.float === want) { if (user) _plcSave(); return; }
  if (user) { panrAct('flt:' + want); }                                   // 손으로 돌렸으면 알림(VNE 90kt)까지
  else { panr.float = want; try { ovhdSet('fltArmSw', want === 'ARMED' ? 'ARMED' : 'OFF'); } catch (e) { _swallow(e); } _panrSave(); }
  _plcSave();
}
// 침수 감지 — 무장한 채 물에 닿으면 플로트를 부풀린다(14-simmode.js simDitchCheck 앞에서)
if (PLC_ON && typeof simDitchCheck === 'function') {
  const f0 = simDitchCheck;
  simDitchCheck = function () {
    try { if (panr.float === 'ARMED' && !panr.floatInfl && typeof simWaterBelow === 'function' && simWaterBelow()) { panr.floatInfl = true; _panrSave(); _plcToast('침수 감지 — 비상 플로트 자동 팽창', 'warn', 3000); } } catch (e) { _swallow(e); }
    return f0.apply(this, arguments);
  };
}
if (PLC_ON) { plcMount(); setInterval(() => { try { plcFloatTick(); plcMount(); plcRender(); } catch (e) { _swallow(e); } }, 400); setInterval(() => { try { plcAfcsTick(); } catch (e) { _swallow(e); } }, 200); }
