'use strict';
// ══════════════════════════════════════════════════════
// S-92A MFD — HLTH(MDC · HUMS) · UTIL(AGW · EPAC · CONFIG) 화면과 라인 셀렉트 키 메뉴
//   63d-s92du.js 의 DU(베젤 · 키 · 화면 고르기)가 부른다: s92HlthMenus · s92UtilMenus(메뉴) · s92HlthDraw · s92UtilDraw(그림 600×800)
//   HLTH — MDC 계통 상태 맨 위: L4 LDI TEST · R3 HIST · R4 LINE UP · R5 LINE DOWN · B1 SUB STAT ▸ · B2 CURR FAULT · B5 EXBIT · B6 HUMS ▸
//          SUB STAT: R3 IBIT · R5 PAGE DOWN · B3 RTN · B6 HUMS ▸
//          HUMS: L2 ENG TRANS DIAG · L3 VIB DIAG · L4 TRACK BAL · L5 ACTVE EXCD · L6 ADMIN · B1 MAINT · B2 CREW CHANGE · B5 EXBIT · B6 HUMS(돌아감)
//   UTIL — B1 AGW(기본 · 총중량) · B2 EPAC(엔진 출력 점검) · B3 CONFIG ▸ · B4 SYS(계통 그림) · R5 CLEAR · R6 ENTER
//          CONFIG: B1 AMS · B2 ACFT · R1 ACCEPT CONFIG · R2 REJECT CONFIG · B7 RTN
//   (data-ac="s92" — S-92 일 때만 읽는다 · 00-acload.js)
// ══════════════════════════════════════════════════════
const S92M_KEY = 's92mfd';
const S92M_AMS = ['3.2', '4.1', '5.1'];   // AMS 소프트웨어 판 — 3.2 는 FD SELECT 쪽 MSP 만 · 4.1 · 5.1 은 둘 다(63g-s92afcs.js)
const s92m = {
  hl: { view: 'STAT', line: 0, ldiT: 0, exbitT: 0, ibitT: 0, ssPg: 0, hums: 'ENG', crewT: 0, maint: false, hist: [] },
  ag: { crew: 2, pax: 0, cargo: 0, hoist: 0, sel: 'PAX', pend: null },
  ep: { eng: 1, t0: 0, res: null },
  cfg: { altGw: false, hoist: true, floats: true, aux: false, srch: true, flir: true, ams: '5.1', fcc111: true }, cfgP: null,   // ams · fcc111 — AFCS(63g-s92afcs.js)
  exc: [],
};
// HLTH 화면에서 보는 곳(보기 · 줄 · 쪽 · HUMS 쪽)은 DU 마다 따로 — 63d-s92du.js 가 지금 다루는 DU(s92DuUse)의 것을 읽고 쓴다
//   (시험 시각 · 기록처럼 기체 전체의 것은 하나)
['view', 'line', 'ssPg', 'hums'].forEach(k => {
  const d0 = s92m.hl[k];
  Object.defineProperty(s92m.hl, k, { enumerable: true,
    get() { const d = typeof s92DuUse === 'function' ? s92DuUse() : null; if (!d) return d0; if (!d.hlv) d.hlv = { view: 'STAT', line: 0, ssPg: 0, hums: 'ENG' }; return d.hlv[k]; },
    set(v) { const d = typeof s92DuUse === 'function' ? s92DuUse() : null; if (!d) return; if (!d.hlv) d.hlv = { view: 'STAT', line: 0, ssPg: 0, hums: 'ENG' }; d.hlv[k] = v; } });
});
try {
  const v = lsJson(S92M_KEY, null);
  if (v) {
    if (v.ag) ['crew', 'pax', 'cargo', 'hoist'].forEach(k => { if (Number.isFinite(v.ag[k])) s92m.ag[k] = v.ag[k]; });
    if (v.cfg) Object.keys(s92m.cfg).forEach(k => { if (typeof v.cfg[k] === 'boolean') s92m.cfg[k] = v.cfg[k]; });
    if (v.cfg && S92M_AMS.includes(v.cfg.ams)) s92m.cfg.ams = v.cfg.ams;
    if (Array.isArray(v.exc)) s92m.exc = v.exc.slice(-30);
    if (Number.isFinite(v.crewT)) s92m.hl.crewT = v.crewT;
  }
} catch (e) { _swallow(e); }
function _s92mSave() {
  consoleSave(S92M_KEY, () => ({ ag: s92m.ag, cfg: s92m.cfg, exc: s92m.exc.slice(-30), crewT: s92m.hl.crewT }));
}
const _s92mT = (g, t, x, y, fs, col = S92P_C.wht, al = 'left') => { g.font = _spF(fs); g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillStyle = col; g.fillText(t, x, y); };
const _s92mZ = ms => { const d = new Date(ms); return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}:${String(d.getUTCSeconds()).padStart(2, '0')}Z`; };
const _s92mE = () => { try { return eisData(); } catch (e) { return null; } };
const _s92mP = () => _spV(() => engParams(), { e1: { ng: 0, tgt: 0, tq: 0, np: 0 }, e2: { ng: 0, tgt: 0, tq: 0, np: 0 }, nr: 0 });
function _s92mTitle(g, t, sub) {
  _s92mT(g, t, 300, 40, 24, S92P_C.wht, 'center');
  if (sub) _s92mT(g, sub, 300, 64, 16, S92P_C.cyn, 'center');
  g.strokeStyle = '#3a3e43'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(40, 76); g.lineTo(560, 76); g.stroke();
}

// ── 초과(Exceedance) 기록 — 1초마다 한계를 넘은 값을 시작 · 끝 · 최대로 적는다(HUMS ACTVE EXCD · MAINT) ──
const S92M_LIM = [['ENG 1 TGT', P => P.e1.tgt, 903, '°C'], ['ENG 2 TGT', P => P.e2.tgt, 903, '°C'], ['ENG 1 TQ', P => P.e1.tq, 120, '%'], ['ENG 2 TQ', P => P.e2.tq, 120, '%'],
  ['ENG 1 NG', P => P.e1.ng, 104.5, '%'], ['ENG 2 NG', P => P.e2.ng, 104.5, '%'], ['NR HIGH', P => P.nr, 108, '%']];
const _s92mOpen = {};
function s92ExcStep() {
  const P = _s92mP(), now = Date.now();
  S92M_LIM.forEach(([n, f, lim, u]) => {
    let v = 0; try { v = +f(P) || 0; } catch (e) { v = 0; }
    const o = _s92mOpen[n];
    if (v > lim) {
      if (!o) { const r = { n, lim, u, t0: now, t1: now, max: v }; _s92mOpen[n] = r; s92m.exc.push(r); s92m.hl.maint = true; }
      else { o.t1 = now; o.max = Math.max(o.max, v); }
    } else if (o) { delete _s92mOpen[n]; _s92mSave(); }
  });
  // 고장 이력(HIST) — 새로 뜬 경고 · 주의(CAS 1 · 2)를 시각과 함께
  try {
    const cur = (typeof _s92dCasList === 'function' ? _s92dCasList([1, 2]) : []).map(m => String(m.t).toUpperCase()), H = s92m.hl.hist;
    cur.forEach(t => { if (!(_s92mOpen['cas:' + t])) { _s92mOpen['cas:' + t] = 1; H.push({ t, at: now }); if (H.length > 40) H.shift(); } });
    Object.keys(_s92mOpen).filter(k => k.startsWith('cas:') && !cur.includes(k.slice(4))).forEach(k => delete _s92mOpen[k]);
  } catch (e) { _swallow(e); }
}
setInterval(() => { try { s92ExcStep(); } catch (e) { _swallow(e); } }, 1000);

// ══ HLTH ══
function _s92mStatRows() {
  const E = _s92mE(), P = (E && E.P) || _s92mP();
  const fad = n => _spV(() => ({ RUN: 'RUN', OFF: 'OFF', CRANK: 'CRANK', IGN: 'IGN', ABORT: 'ABORT', MOTOR: 'MOTOR' })[fadec.e[n].ph] || 'RUN', P['e' + n].ng > 50 ? 'RUN' : 'OFF');
  const hyd = E ? E.hyd : [0, 0], bat = E ? E.bat : { v: 0 }, cas = typeof _s92dCasList === 'function' ? _s92dCasList : () => [];
  return [
    ['ENG 1 FADEC', fad(1), fad(1) === 'RUN'], ['ENG 2 FADEC', fad(2), fad(2) === 'RUN'],
    ['NR', `${Math.round(P.nr || 0)} %`, (P.nr || 0) >= 95 && (P.nr || 0) <= 108],
    ['HYD 1', `${Math.round(hyd[0])} PSI`, hyd[0] >= 2600], ['HYD 2', `${Math.round(hyd[1])} PSI`, hyd[1] >= 2600],
    ['BATTERY', `${(+bat.v || 0).toFixed(1)} V`, (+bat.v || 0) >= 24],
    ['FUEL TOTAL', `${Math.round(E ? E.qty.tot : 0)} LB`, (E ? E.qty.tot : 0) > 400],
    ['AFCS', _spV(() => (afcsPhase() ? 'TEST' : 'NORM'), 'NORM'), true],
    ['GEAR', _spV(() => (s92GearDown() ? 'DOWN' : 'UP'), 'DOWN'), true],
    ['CAS', `${cas([1]).length} W · ${cas([2]).length} C · ${cas([3, 4, 5]).length} A`, cas([1, 2]).length === 0],
    ['HUMS', s92m.hl.maint ? 'MAINT MSG' : 'NORMAL', !s92m.hl.maint],
  ];
}
// 하위 계통(SUB STAT) — 둘씩 있는 장비 · 상태(GO · INHB · STBY) · IBIT
function _s92mSubRows() {
  const N = typeof s92du !== 'undefined' ? s92du.nav : {}, rev = k => _spV(() => s92c[k], 'NORM');
  return [
    ['AMS 1', 'GO'], ['AMS 2', 'GO'], ['DCU 1', rev('revDcu') === '2' ? 'REV' : 'GO'], ['DCU 2', rev('revDcu') === '1' ? 'REV' : 'GO'],
    ['AHRS 1', rev('revAhrs') === '2' ? 'REV' : 'GO'], ['AHRS 2', rev('revAhrs') === '1' ? 'REV' : 'GO'], ['ADC 1', rev('revAdc') === '2' ? 'REV' : 'GO'], ['ADC 2', rev('revAdc') === '1' ? 'REV' : 'GO'],
    ['FMS 1', 'GO'], ['FMS 2', 'GO'], ['RAD ALT 1', 'GO'], ['RAD ALT 2', 'GO'],
    ['TCAS', _spV(() => tcasCfg.mode, 'TA/RA') === 'STBY' ? 'STBY' : 'GO'], ['TAWS', N.terInhb ? 'INHB' : 'GO'], ['WXR', N.ovly === 'WXR' ? 'GO' : 'STBY'], ['VHF 1', 'GO'],
    ['VHF 2', 'GO'], ['UHF', 'GO'], ['HF', 'GO'], ['XPDR 1', 'GO'], ['XPDR 2', 'GO'], ['CVR/FDR', 'GO'], ['AFCS 1', 'GO'], ['AFCS 2', 'GO'],
  ];
}
const S92M_HUMS = [['ENG', 'ENG TRANS DIAG'], ['VIB', 'VIB DIAG'], ['TB', 'TRACK BAL'], ['EXC', 'ACTVE EXCD'], ['ADMIN', 'ADMIN']];
function s92HlthMenus() {
  const H = s92m.hl, now = () => performance.now();
  const view = v => ({ on: () => H.view === v, act: () => { H.view = H.view === v ? 'STAT' : v; H.line = 0; } });
  const exbit = { lbl: 'EXBIT', on: () => H.exbitT && now() - H.exbitT < 6000, act: () => { H.exbitT = now(); } };
  const humsK = k => ({ lbl: S92M_HUMS.find(h => h[0] === k)[1], on: () => H.hums === k && !H.crew, act: () => { H.hums = k; H.crew = false; } });
  return {
    TOP: {
      L: [{}, {}, {}, { lbl: 'LDI TEST', on: () => H.ldiT && now() - H.ldiT < 3000,
        act: () => { H.ldiT = now(); try { if (typeof s92c !== 'undefined') { s92c.lampTestT = Date.now() + 3000; if (typeof s92ConRenderAll === 'function') s92ConRenderAll(true); } } catch (e) { _swallow(e); } } }, {}, {}],
      R: [{}, {}, Object.assign({ lbl: 'HIST' }, view('HIST')), { lbl: 'LINE UP', act: () => { H.line = Math.max(0, H.line - 1); } }, { lbl: 'LINE DOWN', act: () => { H.line++; } }, {}],
      B: [{ lbl: 'SUB STAT', go: 'SUB' }, Object.assign({ lbl: 'CURR FAULT' }, view('CURR')), {}, {}, exbit, { lbl: 'HUMS', go: 'HUMS' }, {}],
    },
    SUB: {
      L: [], R: [{}, {}, { lbl: 'IBIT', on: () => H.ibitT && now() - H.ibitT < 4000, act: () => { H.ibitT = now(); } }, {}, { lbl: 'PAGE DOWN', act: () => { H.ssPg = (H.ssPg + 1) % 2; } }, {}],
      B: [{}, {}, { lbl: 'RTN', back: true }, {}, {}, { lbl: 'HUMS', go: 'HUMS' }, {}],
    },
    HUMS: {
      L: [{}, humsK('ENG'), humsK('VIB'), humsK('TB'), humsK('EXC'), humsK('ADMIN')], R: [],
      B: [{ lbl: 'MAINT', on: () => H.hums === 'MAINT' && !H.crew, act: () => { H.hums = 'MAINT'; H.crew = false; } },
        { lbl: 'CREW CHANGE', on: () => !!H.crew, act: () => { H.crewT = Date.now(); H.crew = true; _s92mSave(); } }, {}, {}, exbit, { lbl: 'HUMS', on: () => true, back: true }, {}],
    },
  };
}
function s92HlthDraw(g, d) {
  const H = s92m.hl, now = performance.now(), menu = d ? d.menu : 'TOP';
  g.fillStyle = '#000'; g.fillRect(0, 0, 600, 800);
  // LDI TEST — 화면 시험 무늬(색 띠) 3초
  if (H.ldiT && now - H.ldiT < 3000) {
    ['#ffffff', S92P_C.red, S92P_C.yel, S92P_C.grn, S92P_C.cyn, S92P_C.mag, '#000'].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * 600 / 7, 90, 600 / 7 + 1, 560); });
    _s92mT(g, 'LDI TEST', 300, 40, 26, S92P_C.wht, 'center'); return;
  }
  if (menu === 'HUMS') return _s92mHums(g, H, now);
  if (menu === 'SUB') {
    _s92mTitle(g, 'SUBSYSTEM STATUS', `PAGE ${H.ssPg + 1}/2`);
    const L = _s92mSubRows().slice(H.ssPg * 12, H.ssPg * 12 + 12), ib = H.ibitT && now - H.ibitT < 4000, done = H.ibitT && !ib;
    _s92mT(g, 'SYSTEM', 70, 108, 16, S92P_C.cyn); _s92mT(g, 'STATUS', 320, 108, 16, S92P_C.cyn, 'right'); _s92mT(g, 'IBIT', 440, 108, 16, S92P_C.cyn, 'right');
    L.forEach(([n, st], i) => {
      const y = 146 + i * 42;
      _s92mT(g, n, 70, y, 22); _s92mT(g, st, 320, y, 22, st === 'GO' ? S92P_C.grn : S92P_C.yel, 'right');
      if (ib || done) _s92mT(g, ib ? (i <= (now - H.ibitT) / 4000 * 12 ? 'PASS' : 'IN PROG') : 'PASS', 440, y, 18, ib && i > (now - H.ibitT) / 4000 * 12 ? S92P_C.cyn : S92P_C.grn, 'right');
    });
    return;
  }
  // MDC 계통 상태 맨 위 · HIST · CURR FAULT
  if (H.exbitT && now - H.exbitT < 6000) {
    _s92mTitle(g, 'EXTENDED BIT', 'IN PROGRESS');
    const f = (now - H.exbitT) / 6000; g.strokeStyle = S92P_C.wht; g.lineWidth = 2; g.strokeRect(100, 360, 400, 30); g.fillStyle = S92P_C.grn; g.fillRect(102, 362, 396 * f, 26);
    _s92mT(g, `${Math.round(f * 100)} %`, 300, 430, 22, S92P_C.wht, 'center'); return;
  }
  if (H.view === 'HIST') {
    _s92mTitle(g, 'FAULT HISTORY', 'THIS FLIGHT');
    const L = H.hist.slice().reverse(), n = 13, o = Math.min(H.line, Math.max(0, L.length - n)); H.line = o;
    if (!L.length) _s92mT(g, 'NO FAULTS RECORDED', 300, 300, 22, S92P_C.grn, 'center');
    L.slice(o, o + n).forEach((h, i) => { const y = 116 + i * 40; _s92mT(g, _s92mZ(h.at), 60, y, 18, S92P_C.cyn); _s92mT(g, h.t, 190, y, 20, S92P_C.yel); });
    return;
  }
  if (H.view === 'CURR') {
    _s92mTitle(g, 'CURRENT FAULTS');
    const L = typeof _s92dCasList === 'function' ? _s92dCasList([1, 2]) : [];
    if (!L.length) _s92mT(g, 'NO CURRENT FAULTS', 300, 300, 22, S92P_C.grn, 'center');
    L.slice(0, 14).forEach((m, i) => _s92mT(g, String(m.t).toUpperCase(), 80, 120 + i * 40, 21, m.lvl === 1 ? S92P_C.red : S92P_C.yel));
    return;
  }
  _s92mTitle(g, 'AIRCRAFT STATUS', H.exbitT ? `EXBIT COMPLETE ${_s92mZ(Date.now() - (now - H.exbitT - 6000))}` : 'MDC');
  const R = _s92mStatRows(); H.line = Math.min(H.line, R.length - 1);
  R.forEach(([a, b, ok], i) => {
    const y = 118 + i * 50;
    if (i === H.line) { g.strokeStyle = S92P_C.cyn; g.lineWidth = 2; g.strokeRect(126, y - 30, 348, 42); }
    g.strokeStyle = '#3a3e43'; g.lineWidth = 1; g.beginPath(); g.moveTo(130, y + 14); g.lineTo(470, y + 14); g.stroke();
    _s92mT(g, a, 136, y, 21); _s92mT(g, b, 466, y, 21, ok ? S92P_C.grn : S92P_C.yel, 'right');
  });
}
function _s92mHums(g, H, now) {
  if (H.exbitT && now - H.exbitT < 6000) { _s92mTitle(g, 'HUMS EXBIT', 'IN PROGRESS'); _s92mT(g, `${Math.round((now - H.exbitT) / 60)} %`, 300, 400, 26, S92P_C.grn, 'center'); return; }
  const E = _s92mE(), P = (E && E.P) || _s92mP(), spd = _spV(() => S.spd, 0), x = 178;
  if (H.crew) {
    _s92mTitle(g, 'HUMS', 'CREW CHANGE');
    _s92mT(g, 'CREW CHANGE RECORDED', 300, 300, 24, S92P_C.grn, 'center'); _s92mT(g, _s92mZ(H.crewT), 300, 340, 22, S92P_C.cyn, 'center');
    _s92mT(g, 'NEW FLIGHT SEGMENT STARTED', 300, 390, 18, S92P_C.wht, 'center'); return;
  }
  const row = (i, a, b, ok = true) => { const y = 120 + i * 40; _s92mT(g, a, x, y, 20); _s92mT(g, b, 570, y, 20, ok ? S92P_C.grn : S92P_C.yel, 'right'); };
  const ttl = { ENG: 'ENGINE / TRANSMISSION', VIB: 'VIBRATION DIAGNOSTICS', TB: 'ROTOR TRACK & BALANCE', EXC: 'ACTIVE EXCEEDANCES', ADMIN: 'ADMINISTRATION', MAINT: 'MAINTENANCE MESSAGES' }[H.hums] || 'HUMS';
  _s92mTitle(g, 'HUMS', ttl);
  if (H.hums === 'ENG') {
    const eop = E ? E.eop : [0, 0], eot = E ? E.eot : [0, 0], mgb = E ? E.mgb : [0, 0];
    [[`ENG 1 NG / TGT`, `${(P.e1.ng || 0).toFixed(1)} / ${Math.round(P.e1.tgt || 0)}`, (P.e1.tgt || 0) <= 903], [`ENG 2 NG / TGT`, `${(P.e2.ng || 0).toFixed(1)} / ${Math.round(P.e2.tgt || 0)}`, (P.e2.tgt || 0) <= 903],
      ['ENG 1 OIL P / T', `${Math.round(eop[0])} / ${Math.round(eot[0])}`], ['ENG 2 OIL P / T', `${Math.round(eop[1])} / ${Math.round(eot[1])}`],
      ['MGB OIL P / T', `${Math.round(mgb[1])} / ${Math.round(mgb[0])}`], ['TQ 1 / 2', `${Math.round(P.e1.tq || 0)} / ${Math.round(P.e2.tq || 0)} %`],
      ['ENG 1 CHIP', 'NORMAL'], ['ENG 2 CHIP', 'NORMAL'], ['MGB CHIP', 'NORMAL'], ['IGB / TGB CHIP', 'NORMAL'], ['SHAFT INDICATORS', 'NORMAL']].forEach((r, i) => row(i, ...r));
  } else if (H.hums === 'VIB') {
    const k = clamp(spd / 165, 0, 1), v = (b, s) => (b + s * k).toFixed(2);
    [['MR 1/REV VERT', `${v(0.04, 0.10)} IPS`], ['MR 1/REV LAT', `${v(0.03, 0.06)} IPS`], ['MR 4/REV CABIN', `${v(0.06, 0.18)} IPS`], ['TR 1/REV', `${v(0.05, 0.05)} IPS`],
      ['MGB INPUT 1', `${v(0.12, 0.05)} G`], ['MGB INPUT 2', `${v(0.12, 0.05)} G`], ['TAIL SHAFT', `${v(0.08, 0.04)} IPS`], ['OIL COOLER FAN', `${v(0.10, 0.02)} IPS`],
      ['ACQUISITION', spd > 100 ? 'AUTO · CRUISE' : spd < 20 ? 'AUTO · HOVER' : 'WAITING']].forEach((r, i) => row(i, ...r));
  } else if (H.hums === 'TB') {
    [['BLADE  RED', '+1.2 MM'], ['BLADE  YEL', '−0.8 MM'], ['BLADE  BLU', '+0.3 MM'], ['BLADE  BLK', '−0.7 MM'], ['BALANCE 1/REV', '0.07 IPS'],
      ['PHASE', '2:30'], ['TR BALANCE', '0.09 IPS'], ['STATUS', 'WITHIN LIMITS']].forEach((r, i) => row(i, ...r));
  } else if (H.hums === 'EXC') {
    const L = s92m.exc.slice().reverse();
    if (!L.length) _s92mT(g, 'NO ACTIVE EXCEEDANCES', 360, 300, 22, S92P_C.grn, 'center');
    L.slice(0, 12).forEach((r, i) => { const y = 120 + i * 44; _s92mT(g, r.n, x, y, 19, S92P_C.yel); _s92mT(g, `MAX ${r.max.toFixed(r.u === '%' ? 1 : 0)}${r.u}  ${Math.max(1, Math.round((r.t1 - r.t0) / 1000))} S`, 570, y, 18, S92P_C.wht, 'right');
      _s92mT(g, _s92mZ(r.t0), x, y + 18, 14, S92P_C.cyn); });
  } else if (H.hums === 'ADMIN') {
    const up = (performance.now() / 3600000);
    [['DATE (UTC)', new Date().toISOString().slice(0, 10)], ['TIME (UTC)', _s92mZ(Date.now())], ['AIRCRAFT', 'S-92A  SIM'], ['FLIGHT TIME', `${up.toFixed(1)} HR`],
      ['LAST CREW CHANGE', H.crewT ? _s92mZ(H.crewT) : '----'], ['DTU', 'INSTALLED · 12 % USED'], ['HUMS SW', 'SIM'], ['DATA DOWNLOAD', 'NOT REQUIRED']].forEach((r, i) => row(i, ...r));
  } else {
    const L = s92m.exc.map(r => `${r.n} EXCEEDANCE — INSPECT`);
    if (!L.length) _s92mT(g, 'NO MAINTENANCE MESSAGES', 360, 300, 22, S92P_C.grn, 'center');
    L.slice(-12).forEach((t, i) => _s92mT(g, t, x, 120 + i * 40, 19, S92P_C.yel));
  }
}

// ══ UTIL ══
const S92M_BASIC = 16800;                                         // 기본 무게(빈 무게 + 고정 장비 · 수색구조 형상) — 연습용 근사(lb)
const S92M_FLD = [['CREW', 'crew', 1, 200, 4], ['PAX', 'pax', 1, 200, 19], ['CARGO', 'cargo', 50, 1, 6000], ['HOIST', 'hoist', 50, 1, 600]];   // 이름 · 칸 · 한 걸음 · lb/단위 · 최대
const S92M_CFG = [['altGw', 'ALT GW 27,700 LB'], ['hoist', 'RESCUE HOIST'], ['floats', 'EMER FLOATS'], ['aux', 'AUX FUEL TANK'], ['srch', 'SEARCHLIGHT'], ['flir', 'FLIR / EO']];
function s92Agw() {
  const A = s92m.ag, E = _s92mE(), fuel = E ? +E.qty.tot || 0 : 0, lb = k => { const f = S92M_FLD.find(r => r[1] === k); return A[k] * f[3]; };
  const gw = S92M_BASIC + lb('crew') + lb('pax') + lb('cargo') + lb('hoist') + fuel, max = s92m.cfg.altGw ? 27700 : 26500;
  return { gw, fuel, max, margin: max - gw };
}
function s92UtilMenus() {
  const A = s92m.ag, EP = s92m.ep, uf = () => (typeof s92du !== 'undefined' ? s92du.uf : 'AGW');
  const fmtK = (l, v) => ({ lbl: l, on: () => uf() === v, act: () => { s92du.uf = v; A.pend = null; } });
  const step = s => () => { const f = S92M_FLD.find(r => r[0] === A.sel); if (!f) return; const cur = A.pend != null ? A.pend : A[f[1]]; A.pend = clamp(cur + s * f[2], 0, f[4]); };
  const SYS = [['FUEL', 'asys_fuel'], ['ELEC', 'asys_elec'], ['AFCS', 'asys_afcs'], ['ENGINE', 'asys_eng'], ['STATUS', 'asys_status'], ['TCAS', 'tcas']];
  const cfgSel = () => (s92m.cfgP || (s92m.cfgP = Object.assign({}, s92m.cfg)));
  // UTIL ▸ AFCS — AFCS 고장 넣기 · 풀기(63g-s92afcs.js S92A_FAIL · 고장은 잠긴다 — 지워도 AP PWR RESET · RESET 까지)
  const fk = ([k, l]) => ({ lbl: l, on: () => !!s92f[k], act: () => s92FailSet(k, !s92f[k]) });
  const cfgP = () => s92m.cfgP || s92m.cfg;
  return {
    TOP: {
      L: () => uf() === 'AGW' ? S92M_FLD.map(([n]) => ({ lbl: n, on: () => A.sel === n, act: () => { A.sel = n; A.pend = null; } })).concat([{}, {}])
        : uf() === 'EPAC' ? [1, 2].map(n => ({ lbl: `ENG ${n}`, on: () => EP.eng === n, act: () => { EP.eng = n; EP.t0 = 0; EP.res = null; } })).concat([{}, {}, {}, {}])
        : uf() === 'SYS' ? SYS.map(([l, p]) => ({ lbl: l, on: () => s92du.util === p, act: () => { s92du.util = p; if (typeof _s92dSave === 'function') _s92dSave(); } }))
        : uf() === 'FAIL' ? S92M_FAIL.map(([k, l]) => ({ lbl: l, on: () => typeof s92f === 'object' && s92f[k], act: () => { if (typeof s92FailSet === 'function') s92FailSet(k, !s92f[k]); } }))
        : uf() === 'AFAIL' ? S92A_FAIL.map(fk)
        : [],
      R: () => uf() === 'AGW' ? [{ lbl: '+', act: step(1), rep: true }, { lbl: '−', act: step(-1), rep: true }, {}, {},
        { lbl: 'CLEAR', dim: () => A.pend == null, act: () => { A.pend = null; } },
        { lbl: 'ENTER', dim: () => A.pend == null, act: () => { const f = S92M_FLD.find(r => r[0] === A.sel); if (f && A.pend != null) { A[f[1]] = A.pend; A.pend = null; _s92mSave(); } } }]
        : uf() === 'EPAC' ? [{}, {}, {}, {}, { lbl: 'CLEAR', act: () => { EP.t0 = 0; EP.res = null; } }, { lbl: 'ENTER', on: () => EP.t0 && !EP.res, act: () => { EP.t0 = performance.now(); EP.res = null; EP.acc = []; } }]
        : uf() === 'FAIL' ? [{}, {}, {}, {}, {}, { lbl: 'CLEAR ALL', dim: () => typeof s92FailAny !== 'function' || !s92FailAny(), act: () => { if (typeof s92FailSet === 'function') s92FailSet('clear'); } }]
        : uf() === 'AFAIL' ? S92A_FAIL_R.map(fk).concat([{}, {}, {}, { lbl: 'CLEAR ALL', act: () => s92AfcsFailClear() }])
        : [],
      B: [fmtK('AGW', 'AGW'), fmtK('EPAC', 'EPAC'), { lbl: 'CONFIG', go: 'CONFIG' }, fmtK('SYS', 'SYS'), fmtK('FAIL', 'FAIL'), fmtK('AFCS', 'AFAIL'), {}],
    },
    CONFIG: {
      L: () => (s92du.cf === 'ACFT' ? S92M_CFG.map(([k, l]) => ({ lbl: l.split(' ')[0] === 'ALT' ? 'ALT GW' : l.split(' ')[0], on: () => (s92m.cfgP || s92m.cfg)[k], act: () => { cfgSel()[k] = !cfgSel()[k]; } }))
        // AMS — 소프트웨어 판(3.2 · 4.1 · 5.1) · FCC −111(APP 가 항법 소스대로 ILS · VAP 쪽으로 곧장)
        : S92M_AMS.map(v => ({ lbl: 'AMS ' + v, on: () => cfgP().ams === v, act: () => { cfgSel().ams = v; } }))
          .concat([{ lbl: 'FCC -111', on: () => cfgP().fcc111 !== false, act: () => { cfgSel().fcc111 = cfgP().fcc111 === false; } }, {}, {}])),
      R: [{ lbl: 'ACCEPT CONFIG', dim: () => !s92m.cfgP, act: () => { if (s92m.cfgP) { Object.assign(s92m.cfg, s92m.cfgP); s92m.cfgP = null; _s92mSave(); } } },
        { lbl: 'REJECT CONFIG', dim: () => !s92m.cfgP, act: () => { s92m.cfgP = null; } }, {}, {}, {}, {}],
      B: [{ lbl: 'AMS', on: () => s92du.cf === 'AMS', act: () => { s92du.cf = 'AMS'; } }, { lbl: 'ACFT', on: () => s92du.cf === 'ACFT', act: () => { s92du.cf = 'ACFT'; } }, {}, {}, {}, {}, { lbl: 'RTN', back: true }],
    },
  };
}
let _s92mUc = null;
function s92UtilDraw(g, d) {
  g.fillStyle = '#000'; g.fillRect(0, 0, 600, 800);
  if (d && d.menu === 'CONFIG') return _s92mCfg(g);
  const uf = typeof s92du !== 'undefined' ? s92du.uf : 'AGW';
  if (uf === 'SYS') {
    _s92mTitle(g, 'UTILITY', 'SYSTEM');
    if (!_s92mUc) { _s92mUc = document.createElement('canvas'); _s92mUc.width = 1000; _s92mUc.height = 630; }
    try { sysDrawTo(_s92mUc, s92du.util); } catch (e) { _swallow(e); }
    g.drawImage(_s92mUc, 224, 32, 772, 594, 112, 140, 482, 371);   // 오른쪽 큰 칸만 · 왼쪽 키 이름을 피해 오른쪽으로
    return;
  }
  if (uf === 'EPAC') return _s92mEpac(g);
  if (uf === 'FAIL') return _s92mFail(g);
  if (uf === 'AFAIL') return s92AfcsFailDraw(g);
  // AGW — 총중량
  const A = s92m.ag, W = s92Agw(), x0 = 130, x1 = 500;
  _s92mTitle(g, 'AIRCRAFT GROSS WEIGHT', 'AGW');
  const row = (y, a, b, col = S92P_C.wht, box) => {
    if (box) { g.strokeStyle = S92P_C.cyn; g.lineWidth = 2; g.strokeRect(x0 - 10, y - 30, x1 - x0 + 20, 42); }
    _s92mT(g, a, x0, y, 21); _s92mT(g, b, x1, y, 22, col, 'right');
  };
  row(126, 'BASIC WEIGHT', `${S92M_BASIC.toLocaleString('en-US')} LB`);
  S92M_FLD.forEach(([n, k, , per], i) => {
    const pend = A.sel === n && A.pend != null, v = pend ? A.pend : A[k];
    row(180 + i * 54, n === 'CREW' || n === 'PAX' ? `${n}  (${per} LB EA)` : `${n}`, n === 'CREW' || n === 'PAX' ? `${v}  ·  ${(v * per).toLocaleString('en-US')} LB` : `${v.toLocaleString('en-US')} LB`, pend ? S92P_C.cyn : S92P_C.wht, A.sel === n);
  });
  row(400, 'FUEL', `${Math.round(W.fuel).toLocaleString('en-US')} LB`, S92P_C.grn);
  g.strokeStyle = S92P_C.wht; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, 426); g.lineTo(x1, 426); g.stroke();
  const col = W.margin < 0 ? S92P_C.red : W.margin < 500 ? S92P_C.yel : S92P_C.grn;
  row(468, 'GROSS WEIGHT', `${Math.round(W.gw).toLocaleString('en-US')} LB`, col);
  row(510, '', `${Math.round(W.gw * 0.45359).toLocaleString('en-US')} KG`, col);
  row(560, 'MAX GROSS WEIGHT', `${W.max.toLocaleString('en-US')} LB`);
  row(606, 'MARGIN', `${W.margin < 0 ? '−' : ''}${Math.abs(Math.round(W.margin)).toLocaleString('en-US')} LB`, col);
  if (A.pend != null) _s92mT(g, 'ENTER TO ACCEPT · CLEAR TO CANCEL', 300, 660, 16, S92P_C.cyn, 'center');
}
// 14 UTIL ▸ FAIL — 연습용 계통 고장 넣기 · 풀기(63-s92.js s92FailSet) · 지금 값
const S92M_FAIL = [['hyd1', 'HYD 1'], ['hyd2', 'HYD 2'], ['hyd3', 'HYD 3'], ['gen1', 'GEN 1'], ['gen2', 'GEN 2'], ['mgb', 'MGB OIL']];
function _s92mFail(g) {
  _s92mTitle(g, 'SYSTEM FAILURES (TRAINING)', 'FAIL');
  const F = typeof s92f === 'object' ? s92f : {}, E = _s92mE() || {};
  const hp = (() => { try { return hydPsi(); } catch (e) { return null; } })();
  const val = { hyd1: hp ? `${Math.round(hp[1] || 0)} PSI` : '', hyd2: hp ? `${Math.round(hp[2] || 0)} PSI` : '', hyd3: E.hyd3 != null ? `${Math.round(E.hyd3)} PSI` : '',
    gen1: _spV(() => (gcuTripped(1) ? 'OFF LINE' : 'ON LINE'), ''), gen2: _spV(() => (gcuTripped(2) ? 'OFF LINE' : 'ON LINE'), ''),
    mgb: E.mgb ? `${E.mgb[1]} PSI · ${E.mgb[0]} °C` : '' };
  S92M_FAIL.forEach(([k, l], i) => {
    const y = 140 + i * 66, on = !!F[k];
    _s92mT(g, l, 130, y, 22); _s92mT(g, on ? 'FAILED' : 'NORMAL', 330, y, 22, on ? S92P_C.yel : S92P_C.grn, 'center');
    _s92mT(g, val[k] || '', 560, y, 19, S92P_C.wht, 'right');
  });
  _s92mT(g, 'LEFT KEYS — FAIL / RESTORE · CLEAR ALL — RESTORE ALL', 300, 560, 16, S92P_C.cyn, 'center');
  if (F.mgb) _s92mT(g, 'MGB OIL BYP (OVHD) — BYP STOPS THE LEAK', 300, 600, 16, S92P_C.yel, 'center');
}
function _s92mEpac(g) {
  const EP = s92m.ep, P = _s92mP(), e = EP.eng === 2 ? P.e2 : P.e1, now = performance.now(), dur = 30000;
  _s92mTitle(g, 'ENGINE POWER ASSURANCE CHECK', `EPAC — ENG ${EP.eng}`);
  const oat = _spV(() => oatNowC(), 15), pa = _spV(() => S.alt, 0);
  const row = (i, a, b, col = S92P_C.wht) => { const y = 130 + i * 44; _s92mT(g, a, 150, y, 21); _s92mT(g, b, 560, y, 22, col, 'right'); };
  row(0, 'PRESS ALT', `${Math.round(pa)} FT`); row(1, 'OAT', `${Math.round(oat)} °C`);
  row(2, 'TQ', `${Math.round(e.tq || 0)} %`, S92P_C.grn); row(3, 'NG', `${(e.ng || 0).toFixed(1)} %`, S92P_C.grn); row(4, 'TGT', `${Math.round(e.tgt || 0)} °C`, S92P_C.grn);
  // 30초 동안 값을 모아 평균 — 기준 TGT(조건 보정)와 견준 여유(margin)
  if (EP.t0 && !EP.res) {
    (EP.acc = EP.acc || []).push([e.tgt || 0, e.ng || 0, e.tq || 0]);
    const f = Math.min(1, (now - EP.t0) / dur);
    _s92mT(g, `ACQUIRING  ${Math.ceil((dur - (now - EP.t0)) / 1000)} S — HOLD STEADY`, 300, 400, 20, S92P_C.cyn, 'center');
    g.strokeStyle = S92P_C.wht; g.lineWidth = 2; g.strokeRect(100, 420, 400, 24); g.fillStyle = S92P_C.cyn; g.fillRect(102, 422, 396 * f, 20);
    if (f >= 1) {
      const n = EP.acc.length || 1, av = i => EP.acc.reduce((s, r) => s + r[i], 0) / n, tgt = av(0), ng = av(1), tq = av(2);
      const ref = 903 - 0.9 * Math.max(0, 100 - tq) + 1.2 * (oat - 15) + pa / 1000 * 6;   // 그 조건에서 허용 TGT(연습용 근사)
      EP.res = { tgtM: ref - tgt, ngM: 104.5 - ng - 0.03 * Math.max(0, 100 - tq), tq };
    }
  } else if (!EP.res) _s92mT(g, 'STABILIZE · PRESS ENTER TO START', 300, 400, 20, S92P_C.wht, 'center');
  if (EP.res) {
    const ok = EP.res.tgtM >= 0;
    _s92mT(g, 'RESULT', 300, 410, 20, S92P_C.cyn, 'center');
    row(7, 'TGT MARGIN', `${EP.res.tgtM >= 0 ? '+' : '−'}${Math.abs(EP.res.tgtM).toFixed(0)} °C`, ok ? S92P_C.grn : S92P_C.red);
    row(8, 'NG MARGIN', `${EP.res.ngM >= 0 ? '+' : '−'}${Math.abs(EP.res.ngM).toFixed(1)} %`, EP.res.ngM >= 0 ? S92P_C.grn : S92P_C.red);
    _s92mT(g, ok ? 'EPAC PASS' : 'EPAC FAIL — REFER TO MAINTENANCE', 300, 560, 24, ok ? S92P_C.grn : S92P_C.red, 'center');
  }
}
function _s92mCfg(g) {
  const cf = typeof s92du !== 'undefined' ? s92du.cf : 'ACFT';
  _s92mTitle(g, 'CONFIGURATION', cf === 'AMS' ? 'AMS' : 'AIRCRAFT');
  if (cf === 'AMS') {
    const P = s92m.cfgP || s92m.cfg, ch = k => (s92m.cfgP && s92m.cfgP[k] !== s92m.cfg[k] ? ' *' : '');
    [['AMS 1 OFP', 'AMS ' + P.ams + ch('ams')], ['AMS 2 OFP', 'AMS ' + P.ams + ch('ams')], ['FCC P/N', (P.fcc111 !== false ? '-111' : 'PRE -111') + ch('fcc111')], ['DU 1-5 OFP', 'SIM 3.2'], ['DCU 1 / 2', 'SIM 2.4'], ['FMS NAV DB', 'AIRAC ' + _spV(() => airacAt().id, '----')], ['TAWS DB', 'SIM'], ['HUMS', 'SIM 1.0'], ['CONFIG STATUS', s92m.cfgP ? 'PENDING' : 'VALID']]
      .forEach(([a, b], i) => { const y = 130 + i * 46; _s92mT(g, a, 150, y, 21); _s92mT(g, String(b), 560, y, 21, String(b).endsWith('*') ? S92P_C.cyn : S92P_C.grn, 'right'); });
    _s92mT(g, P.ams === '3.2' ? 'AMS 3.2 — ONLY FD SELECT SIDE MSP ACTIVE · ALTP 500 FPM' : `AMS ${P.ams} — BOTH MSP ACTIVE · ALTP MAX(500, VS)`, 300, 560, 15, S92P_C.wht, 'center');
    _s92mT(g, P.fcc111 !== false ? 'FCC -111 — APP OPENS ILS / VAP PAGE BY NAV SOURCE' : 'PRE -111 FCC — ILS ARMS LOC · GS (· DCL 3-CUE)', 300, 588, 15, S92P_C.wht, 'center');
    if (s92m.cfgP) _s92mT(g, '* PENDING — ACCEPT CONFIG OR REJECT CONFIG', 300, 630, 17, S92P_C.cyn, 'center');
    return;
  }
  const P = s92m.cfgP || s92m.cfg;
  _s92mT(g, 'OPTION', 150, 108, 16, S92P_C.cyn); _s92mT(g, 'INSTALLED', 440, 108, 16, S92P_C.cyn, 'right');
  S92M_CFG.forEach(([k, l], i) => {
    const y = 150 + i * 50, ch = s92m.cfgP && s92m.cfgP[k] !== s92m.cfg[k];
    _s92mT(g, l, 150, y, 21); _s92mT(g, (P[k] ? 'YES' : 'NO') + (ch ? ' *' : ''), 440, y, 22, ch ? S92P_C.cyn : P[k] ? S92P_C.grn : S92P_C.wht, 'right');
  });
  if (s92m.cfgP) _s92mT(g, '* PENDING — ACCEPT CONFIG OR REJECT CONFIG', 300, 500, 17, S92P_C.cyn, 'center');
}
