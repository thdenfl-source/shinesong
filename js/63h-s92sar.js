'use strict';
// ══════════════════════════════════════════════════════
// 63h-s92sar.js — S-92A SAR AFCS(RFM Supplement 04 Part 2 — Search and Rescue Automatic Flight Control System)
//   MSP SAR 쪽의 여덟 모드 — 접근 넷(APP1 · APP2 · MOT · ATPT) · 호버 셋(VHLD · PHLD · CHOV) · 떠나기 하나(DPT → GA)
//   'The Line' — 감속 · 강하 일정: 높이 = 목표 높이 + 2.77ft/kt × (속도 − 끝 속도)  (APP2 호버 50ft 면 175kt 에서 535ft)
//     선 위(ABOVE)   속도를 지키며 500fpm 으로 내려와 선을 잡는다
//     선 아래(BELOW) 높이를 지키며 감속해 선을 잡는다
//     선 위에(ON)    1.2kt/s 로 줄이며 함께 내려간다(2.77 × 1.2 × 60 ≈ 200fpm)
//   APP1  80 KIAS · 200ft AGL 로(50~80 KIAS 에서 걸면 그 속도) — 다 오면 IAS · RALT
//   APP2  호버로(지상속도 0 · HVR RA 50~150ft) — 끝에 VHLD(플런지로 걸었으면 PHLD)
//   VHLD  지상속도 앞뒤 · 좌우 기준(비퍼 3.5kt/s · 앞 50 · 뒤 25 · 옆 25) · RALT
//   PHLD  2kt 아래로 멈추면 그 자리(MOT · ATPT 는 표적 위)를 지킨다 · 비퍼나 트림을 쓰면 VHLD
//   CHOV  승무원 호버 그립 ±15kt(VHLD 기준 위에 · 앞 60 · 뒤 · 옆 25) · 객실 HOVER 등
//   DPT   65kt 까지 2.5kt/s 가속 · 200fpm 상승 · 옆걸음 0 → GA(80 KIAS · 750fpm)
//   MOT   바람 아래로 돌아 80kt · 200ft → 표준 선회 → 바람 안고 최종 진입(APP2 선 아래 일정) → 표적 50m 뒤 · 50m 왼쪽에서 PHLD
//   ATPT  다음 FMS 지점이나 HOOK(MRK) 으로 곧장 — 1.8kt/s 감속 · 너무 가깝거나 높으면 중단 · 끝에 표적 위 PHLD
//   축 — 피치는 SIM IAS(지상속도 기준이면 맞바람을 더한 IAS) · 컬렉티브는 RALT(걸이 'afcsVsCmd' 로 강하율을 직접) · 호버는 GSPD
//   조종사 몫 — 사이클릭 TRIM REL(걸이 sarTrimRel) · 컬렉티브 TRIM REL(손잡이 cTrim) · 사이클릭 비퍼(sarBeep) · 컬렉티브 비퍼(sarColl) ·
//               플런지(햇 가운데) · 승무원 호버 그립(CHOV) · VOICE CNCL
//   화면 — MSP SAR APP1 · SAR APP2 · SAR HOV 쪽 · FMA P/R/C/S · PFD HOV(별 표적 · 거리 고리 자동 · VREF · 표적 방위/거리) · NAV 소스 MOT/ATPT/HOOK
//   HOVER ALTITUDE — 호버 모드 30ft 아래 · 접근 모드 목표의 50% 아래에서 되풀이(VOICE CNCL · 35ft / 95% 위로 오르면 다시 무장)
// ══════════════════════════════════════════════════════
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  const S92R = {
    k: 485 / 175, dec: 1.2, decMax: 2.2, decAtpt: 1.8, vsAbove: 500, vsHi: 750, app1: { v: 80, h: 200 },
    hvr: [50, 150], raMax: 2400, raMot: 2000, raMin1: 250, iasMin: 50, vhIas: 50, vhGs: 30, hovGs: 50, latRelGs: 25,
    vh: { f: 50, a: 25, l: 25, rate: 3.5 }, chov: { d: 15, f: 60, a: 25, l: 25, rate: 7.5 },
    ph: { cap: 2, k: 0.12, max: 10 }, dpt: { v: 65, acc: 2.5, accMin: 1, accMax: 3.5, vs: 200, vsMax: 750, gsIas: 40, lat: 10 },
    ga: { v: 80, vs: 750, acc: 2.5 }, mot: { off: 50, turnNm: 0.85, pad: 0.25, xtM: 20 },
    aural: { hvr: 30, rearm: 35, frac: 0.5, quiet: 0.95, gap: 2500 },
  };
  const S92R_HVR = ['VHLD', 'PHLD', 'CHOV'], S92R_APP = ['APP1', 'APP2', 'MOT', 'ATPT'], S92R_PGS = ['SAR', 'SAR2', 'SARH'];
  const s92r = {
    m: null, pch: true, cch: true, gsM: false, decel: false, v: 0, vF: 0, H: 200, dec: 1.2, decAdd: 0, st: '', hold: null, vs: 0, hvr: 50, latRel: false,
    plunge: false, phArm: false, ph: null, phErr: 0, chB: { f: 0, l: 0 }, ch: { f: 0, l: 0, hat: null }, beep: null, beepT: 0, plT: 0,
    dpt: { acc: 2.5, vs: 200, lat: 0, ias: false }, tgt: null, atCrs: null, gsp: false, hook: false, dist: 0, mot: null, hovAuto: false,
    au: { on: false, cncl: false, t: 0, n: 0 }, acc: { f: 0, l: 0, pf: null, pl: null },
  };

  // ── 작은 도우미 ──
  const _srV = (f, d) => _s9cT(f, d);
  const _srSay = (t, c = '', ms = 2600) => _s9cToast(t, c, ms);
  const _srRa = () => _srV(() => radarAltFt(), 0);
  const _srIas = () => _srV(() => afcsIasNow(), 0);
  const _srHdgOf = h => ((Math.round(normA(h)) + 359) % 360) + 1;
  const _srGsF = () => _srV(() => (gspdOn ? gspdActFwd : tdGsFwd()), 0);
  function s92SarGs() { return _srV(() => (gspdOn ? Math.hypot(gspdActFwd, gspdActLat) : groundSpdKt()), 0); }
  function s92SarOn() { return !!s92r.m; }
  function _srSim(n) {   // SIM 에서 몰 때 · FD 를 쓸 수 있을 때(ATT · FCC — 63g s92AfcsFdWhy)만
    if (!_srV(() => simModeOn, false)) { _srSay(`${n} — SIM 모드에서 기체를 몰 때 씁니다`); return false; }
    const w = _srV(() => s92AfcsFdWhy(), ''); if (w) { _srSay(`${n} — ${w}`, 'warn'); return false; }
    return true;
  }
  const _srSync = () => { try { updateHoverBtns(); updateApInhibit(); updateGaBtn(); } catch (e) { _swallow(e); } };
  function _srHdgHold() { try { if (navApOn) toggleNavAp(); selHdg = _srHdgOf(S.hdg); hdgSelOn = true; rollApOn = true; bankTarget = 0; } catch (e) { _swallow(e); } }

  // MSP — SAR 쪽은 걸린 모드에 맞는 쪽으로(SAR APP1 · SAR APP2 · SAR HOV)
  function s92SarPage() { const m = s92r.m; return S92R_HVR.includes(m) ? 'SARH' : m === 'APP2' || m === 'DPT' ? 'SAR2' : 'SAR'; }
  function s92SarPgLbl(pg) { return pg === 'SARH' ? 'SAR HOV' : pg === 'SAR2' || (pg === 'SAR' && s92r.m === 'ATPT') ? 'SAR APP2' : pg === 'SAR' ? 'SAR APP1' : pg; }
  function _srPage(force) { [1, 2].forEach(n => { const p = s92a.pg[n]; if (S92R_PGS.includes(p) || (force && !['TEST', 'BIT'].includes(p))) s92a.pg[n] = s92SarPage(); }); }
  function _srSet(m) {
    const was = s92r.m; s92r.m = m;
    if (was !== m) { try { fdrNote(`S-92 SAR ${m || 'OFF'}${was ? ` (${was} →)` : ''}`); } catch (e) { _swallow(e); } }
    if (m) { s92a.cpl = true; s92a.keep = null; }
    _srPage(!!m); _srSync();
  }
  // 다른 위 모드를 걷는다(SAR 모드끼리는 바로 넘어간다)
  function _srClr() {
    try {
      if (tdOn) tdownRelease();
      if (gaOn) gaRelease();
      if (gsOn || gsArmed) toggleGs();
      altArmed = false; altHoldOn = false; vsModeOn = false;
      s92sar.rtn = false; s92a.srch = false;
    } catch (e) { _swallow(e); }
    Object.assign(s92r, { phArm: false, plunge: false, hold: null, st: '', decAdd: 0, latRel: false, atCrs: null, gsp: false, beep: null });
    s92r.ch.f = 0; s92r.ch.l = 0; s92r.ch.hat = null;
  }
  // SBY · DECOUPLE · 축을 모두 잃음 — 모드만 거둔다(축은 부른 쪽이 다룬다)
  function s92SarOff(quiet) {
    const m = s92r.m; if (!m && !s92r.phArm) return;
    Object.assign(s92r, { m: null, phArm: false, mot: null, beep: null });
    s92r.ch.f = 0; s92r.ch.l = 0; s92r.ch.hat = null;
    if (!quiet && m) _srSay(`${m} 풀림`);
    _srPage(); _srSync();
  }
  // IAS · RALT 를 지금 값으로 남기고 모드를 거둔다
  function _srIasRalt(why) {
    try {
      if (gspdOn) toggleGspd();
      simIasOn = true; selSpd = simIasClamp(S.spd);
      selCrht = Math.round(radarAltFt()); crhtOn = true; hhtOn = false; vsModeOn = false; altHoldOn = false;
    } catch (e) { _swallow(e); }
    _srSet(null);
    if (why) _srSay(`${why} — IAS ${_srV(() => selSpd, 0)} · RALT ${_srV(() => selCrht, 0)}ft`);
  }
  // VHLD — 지상속도 기준(없으면 지금 속도) · RALT(걸려 있지 않으면 지금 전파고도)
  function _srVhGo(fwd = null, lat = null) {
    _srClr();
    try {
      if (!gspdOn) toggleGspd();
      const V = S92R.vh;
      gspdRefFwd = clamp(Math.round(fwd ?? gspdActFwd), -V.a, V.f);
      gspdRefLat = clamp(Math.round(lat ?? gspdActLat), -V.l, V.l);
      if (!crhtOn || hhtOn) { selCrht = Math.round(radarAltFt()); crhtOn = true; hhtOn = false; }
    } catch (e) { _swallow(e); }
    _srSet('VHLD');
  }

  // ══ 접근 — APP1 · APP2 · MOT · ATPT ══
  function _srAppGo(m, H, vF, dec) {
    _srClr();
    try { if (gspdOn) toggleGspd(); } catch (e) { _swallow(e); }
    const gsM = m === 'APP2' || m === 'ATPT';
    Object.assign(s92r, { pch: true, cch: true, gsM, H, vF, dec, vs: 0, v: Math.max(0, gsM ? _srGsF() : _srV(() => S.spd, 0)) });
    try {
      simIasOn = true; selSpd = simIasClamp(S.spd);
      selCrht = Math.round(H); crhtOn = true; hhtOn = false;
      if (!hdgSelOn && !navApOn) _srHdgHold();
    } catch (e) { _swallow(e); }
    _srSet(m);
  }
  function _srAppWhy(m) {
    const ias = _srIas(), ra = _srRa();
    if ((m === 'APP1' || m === 'MOT' || m === 'ATPT') && !(ias > S92R.iasMin)) return `${m} — ${S92R.iasMin} KIAS 넘어서 겁니다`;
    if (m === 'APP1' && ra < S92R.raMin1) return `APP1 — 전파고도 ${S92R.raMin1}ft 넘어서 겁니다`;
    const top = m === 'MOT' ? S92R.raMot : S92R.raMax;
    if (ra > top) return `${m} — 전파고도 ${top}ft 아래에서 겁니다`;
    return '';
  }
  function s92SarApp1() {
    if (s92r.m === 'APP1') { _srIasRalt('APP1 풀림'); return; }
    if (!_srSim('APP1')) return;
    const w = _srAppWhy('APP1'); if (w) { _srSay(w, 'warn'); return; }
    _srAppGo('APP1', S92R.app1.h, Math.min(S92R.app1.v, Math.round(_srV(() => S.spd, 80))), S92R.dec);
    _srSay(`APP1 — ${s92r.vF} KIAS · 200ft AGL 로(선 위 500fpm · 선 위에서 200fpm · 1.2kt/s)`);
  }
  function s92SarApp2(plunge) {
    if (s92r.m === 'APP2' && !plunge) {   // 다시 누름 — 50kt 위면 IAS · RALT · 아래면 VHLD · RALT
      if (s92SarGs() < S92R.hovGs) { _srVhGo(); _srSay('APP2 풀림 — VHLD · RALT'); } else _srIasRalt('APP2 풀림');
      return;
    }
    if (!_srSim('APP2')) return;
    const w = _srAppWhy('APP2'); if (w) { _srSay(w, 'warn'); return; }
    if (_srRa() <= s92r.hvr + 5) { _srSay(`APP2 — 호버 높이(${s92r.hvr}ft)보다 높은 곳에서 겁니다`, 'warn'); return; }
    _srAppGo('APP2', s92r.hvr, 0, S92R.dec); s92r.plunge = !!plunge;
    _srSay(`APP2 — 호버로(지상속도 0 · ${s92r.hvr}ft) · 끝에 ${plunge ? 'PHLD' : 'VHLD'}`);
  }
  function s92SarAtpt() {
    if (s92r.m === 'ATPT') { _srIasRalt('ATPT 풀림'); return; }
    if (!_srSim('ATPT')) return;
    const w = _srAppWhy('ATPT'); if (w) { _srSay(w, 'warn'); return; }
    const hk = _srV(() => s92sar.mk, null), fw = _srV(() => (S.awp >= 0 ? S.wps[S.awp] : null), null);
    const T = hk ? { lat: hk.lat, lon: hk.lon } : fw ? { lat: fw.lat, lon: fw.lon } : null;
    if (!T) { _srSay('ATPT — FMS 다음 지점이나 HOOK(MRK) 표적이 없습니다', 'warn'); return; }
    s92r.tgt = T; s92r.hook = !!hk;
    _srAppGo('ATPT', s92r.hvr, 0, S92R.decAtpt);
    const d = _srAtptSteer();
    const need = s92r.v * s92r.v / (2 * S92R.decAtpt) / 3600;
    if (d < need) {   // 너무 가깝다 — ATPT 는 풀리고 IAS · RALT 로 표적 쪽으로 간다
      s92r.m = null; _srPage(); _srSync();
      _srSay(`ATPT — 표적이 너무 가깝습니다(${d.toFixed(2)} NM · 감속에 ${need.toFixed(2)} NM) · IAS · RALT 로 표적 쪽`, 'warn', 3200);
      return;
    }
    _srSay(`ATPT${s92r.hook ? ' (HOOK)' : ''} — 표적까지 ${d.toFixed(2)} NM · 1.8kt/s 감속 · 끝에 표적 위 PHLD`);
  }
  function s92SarMot() {
    if (s92r.m === 'MOT') { _srIasRalt('MOT 풀림'); return; }
    if (!_srSim('MOT')) return;
    const w = _srAppWhy('MOT'); if (w) { _srSay(w, 'warn'); return; }
    const crs = normA(_srV(() => windDir, 0)), c = crs * D2R, o = S92R.mot.off;   // 바람 안고(바람이 오는 쪽으로) 최종 진입
    const T = { lat: S.lat, lon: S.lon };
    const [la, lo] = llOffM(T.lat, T.lon, -o * Math.cos(c) + o * Math.sin(c), -o * Math.sin(c) - o * Math.cos(c));   // 50m 뒤(바람 아래) · 50m 왼쪽
    try { s92Mark(); } catch (e) { _swallow(e); }
    _srAppGo('MOT', S92R.app1.h, S92R.app1.v, S92R.dec);
    s92r.mot = { T, HP: { lat: la, lon: lo }, crs, ph: 'DW', d: 0 }; s92r.tgt = T; s92r.hook = false;
    _srSay(`MOT — 표시 · 바람(${Math.round(crs)}°) 아래로 돌아 80kt · 200ft → 바람 안고 ${s92r.hvr}ft 호버(표적 50m 뒤 · 왼쪽)`, '', 3200);
  }
  // ATPT 방향 — 표적으로 곧장(10kt 위에서만 돌린다) · 남은 거리(NM)
  function _srAtptSteer() {
    const T = s92r.tgt; if (!T) return 0;
    const d = distance(S.lat, S.lon, T.lat, T.lon), b = bearing(S.lat, S.lon, T.lat, T.lon);
    const ahead = s92r.atCrs == null || Math.abs(normAS(b - s92r.atCrs)) < 60;   // 표적이 옆 · 뒤로 가면(지나침) 돌아서지 않는다
    if (s92r.v > 10 && !s92r.latRel && ahead && d > 0.03) { s92r.atCrs = b; try { if (navApOn) toggleNavAp(); selHdg = _srHdgOf(b); hdgSelOn = true; rollApOn = true; } catch (e) { _swallow(e); } }
    s92r.dist = d;
    // 남은 거리는 진입선(마지막으로 돌린 방향) 위로 잰다 — 표적을 지나치면 0 → 멈춘다(뒤로 돌아 날지 않는다)
    return s92r.atCrs == null ? d : Math.max(0, d * Math.cos(normAS(b - s92r.atCrs) * D2R));
  }
  // MOT 길 — DW(바람 아래로) → TURN(왼쪽 표준 선회) → FIN(최종 진입선 잡기 · 45° 까지)
  function _srMotStep() {
    const R = s92r, M = R.mot, c = M.crs * D2R;
    const [n, e] = llNEm(M.HP.lat, M.HP.lon, S.lat, S.lon);
    const along = n * Math.cos(c) + e * Math.sin(c), xt = -n * Math.sin(c) + e * Math.cos(c);
    M.d = Math.max(0, -along) / NM2M; R.dist = M.d;
    const setH = h => { try { if (navApOn) toggleNavAp(); selHdg = _srHdgOf(h); hdgSelOn = true; rollApOn = true; } catch (e) { _swallow(e); } };
    const intercept = () => M.crs - clamp(xt / S92R.mot.xtM, -45, 45);
    if (M.ph === 'DW') {
      setH(M.crs + 180);
      const need = S92R.app1.v ** 2 / (2 * S92R.dec) / 3600 + S92R.mot.pad + S92R.mot.turnNm;
      if (-along / NM2M >= need) M.ph = 'TURN';
    } else if (M.ph === 'TURN') {
      const off = normAS(_srV(() => S.hdg, 0) - M.crs);
      if (Math.abs(off) < 100) { M.ph = 'FIN'; Object.assign(R, { gsM: true, H: R.hvr, vF: 0, v: Math.max(0, _srGsF()), st: '', hold: null }); try { selCrht = R.hvr; } catch (e) { _swallow(e); } setH(intercept()); }
      else setH(_srV(() => S.hdg, 0) - 30);
    } else if (R.v > 10 && !R.latRel) setH(intercept());
    return M.ph === 'FIN' ? M.d : null;
  }
  // 선(The Line) 한 걸음 — dNm 은 표적까지 거리(MOT 최종 · ATPT — 거기서 멈추게 감속을 시작한다)
  function _srLine(dt, dNm) {
    const R = s92r, m = R.m, h = _srRa(), k = S92R.k;
    if (!R.pch) R.v = Math.max(0, R.gsM ? _srGsF() : _srV(() => S.spd, 0));   // 속도는 조종사(IAS) — 선은 지금 속도로 본다
    const vD = dNm == null ? Infinity : Math.sqrt(2 * R.dec * Math.max(0, dNm) * 3600);
    const hL = R.H + k * (R.v - R.vF), dh = h - hL, thr = R.st === 'ON' ? 60 : 20;
    R.st = dh > thr ? 'ABOVE' : dh < -thr ? 'BELOW' : 'ON';
    // ATPT — 선 위인데 감속할 때가 됐다(내려오기 전에 감속해야 한다) · 선 위에서 너무 높다 → 중단
    if (m === 'ATPT' && R.pch && R.cch && R.st === 'ABOVE' && R.v >= vD - 0.5) {
      if (_srIas() < S92R.iasMin) { _srVhGo(); _srSay('ATPT 중단 — 너무 가깝거나 높습니다 · VHLD · RALT', 'warn', 3000); } else _srIasRalt('ATPT 중단 — 너무 가깝거나 높습니다');
      return false;
    }
    let decel = false;
    if (R.pch) {
      const dec = Math.min(S92R.decMax + (m === 'ATPT' ? 0.6 : 0), R.dec + R.decAdd);
      decel = dNm == null ? (R.st !== 'ABOVE' || !R.cch) : R.v >= vD - 0.5;
      if (R.v < R.vF) R.v = Math.min(R.vF, R.v + S92R.dec * dt);   // MOT 바람 아래 — 80kt 로 가속
      else if (decel) R.v = Math.max(R.vF, Math.min(R.v - dec * dt, vD), R.v - (dec + 1.5) * dt);   // 늦었으면 조금 세게(한 번에 0 으로 꺾지 않는다)
      // 지상속도 30kt 아래 — 피치를 GSPD 로 넘긴다(IAS 는 0 아래로 못 가 뒷바람이면 멈추지 못한다)
      if (R.gsM && !R.gsp && R.v < S92R.vhGs) { try { if (!gspdOn) toggleGspd(); } catch (e) { _swallow(e); } R.gsp = true; }
      try { if (R.gsp) { gspdRefFwd = R.v; gspdRefLat = 0; } else selSpd = R.gsM ? Math.max(0, tdIasForGs(R.v)) : R.v; } catch (e) { _swallow(e); }
    }
    R.decel = decel;
    if (R.cch) {
      let vs;
      if (!R.pch) vs = clamp((R.H - h) * 10, -S92R.vsAbove, S92R.vsAbove);   // 감속은 조종사 — 목표 높이까지 내려가 RALT
      else if (R.st === 'ABOVE') {
        const hi = (m === 'MOT' && h > 750) || (m === 'ATPT' && h > 500);
        vs = -(hi ? S92R.vsHi : S92R.vsAbove);
      } else if (R.st === 'BELOW') { if (R.hold == null) R.hold = h; vs = clamp((R.hold - h) * 10, -300, 300); }
      else {
        vs = -k * (decel ? R.dec + R.decAdd : 0) * 60 + clamp((hL - h) * 3, -150, 150);
        if (m === 'ATPT') vs = Math.max(vs, h > 100 ? -400 : -200);
      }
      if (R.st !== 'BELOW') R.hold = null;
      R.vs = Math.max(vs, Math.min(500, (R.H - h) * 10));   // 목표 높이 아래로는 내려가지 않는다
    }
    return true;
  }
  function _srAppStep(dt) {
    const R = s92r, m = R.m;
    if (R.pch && !_srV(() => (R.gsp ? gspdOn : simIasOn && !gspdOn), false)) R.pch = false;
    if (R.cch && !_srV(() => crhtOn && !hhtOn && !altHoldOn && !vsModeOn, false)) R.cch = false;
    if (!R.pch && !R.cch) { s92SarOff(true); _srSay(`${m} 풀림 — 조종사가 축을 가져갔습니다`); return; }
    let dNm = null;
    if (m === 'MOT') dNm = _srMotStep();
    else if (m === 'ATPT') dNm = _srAtptSteer();
    if (!_srLine(dt, dNm)) return;
    const h = _srRa();
    if (m === 'APP1' || (m === 'MOT' && R.mot.ph !== 'FIN')) {
      if (m === 'APP1' && (R.v <= R.vF + 0.5 || !R.pch) && (Math.abs(h - R.H) < 15 || !R.cch)) {
        try { selSpd = Math.round(R.pch ? R.vF : selSpd); selCrht = R.H; } catch (e) { _swallow(e); }
        _srSet(null); _srSay(`APP1 끝 — IAS ${Math.round(R.vF)} · RALT ${R.H}ft`);
      }
      return;
    }
    // 호버로 가는 접근 — 50kt 아래면 PFD HOV 쪽 · 롤 모드를 거두고 기수를 지킨다 · 25kt 아래면 날개 수평
    const gs = s92SarGs();
    if (gs < S92R.hovGs && R.pch) { R.hovAuto = true; if (_srV(() => navApOn, false)) _srHdgHold(); }
    if (gs < S92R.latRelGs && !R.latRel) { R.latRel = true; try { simAfcsLatRelease(); } catch (e) { _swallow(e); } }
    if (R.v <= 0.5 && Math.abs(_srGsF()) < 3) {
      const pt = m === 'MOT' ? R.mot.HP : m === 'ATPT' ? R.tgt : null, pl = R.plunge;
      _srVhGo(0, 0);
      if (pt || pl) _srPhArm(pt);
      _srSay(`${m} 끝 — ${pt || pl ? 'PHLD' : 'VHLD'} · RALT ${_srV(() => selCrht, 0)}ft`);
    }
  }

  // ══ 호버 — VHLD · PHLD · CHOV ══
  function s92SarVhld() {
    if (!_srSim('VHLD')) return;
    if (s92r.m === 'VHLD' && !s92r.phArm) { _srSay('VHLD 걸려 있음 — 풀려면 SBY · DPT 로 떠나기'); return; }
    if (S92R_HVR.includes(s92r.m)) { _srVhGo(); _srSay('VHLD'); return; }
    if (!(_srIas() < S92R.vhIas || s92SarGs() < S92R.vhGs)) { _srSay(`VHLD — ${S92R.vhIas} KIAS 아래나 지상속도 ${S92R.vhGs}kt 아래에서 겁니다`, 'warn'); return; }
    _srVhGo();
    _srSay(`VHLD — 지상속도 앞 ${_srV(() => gspdRefFwd, 0)} · 옆 ${_srV(() => gspdRefLat, 0)}kt 지킴 · RALT ${_srV(() => selCrht, 0)}ft`);
  }
  function s92SarPhld() {
    if (!S92R_HVR.includes(s92r.m)) { _srSay('PHLD — VHLD 가 걸려 있어야 합니다', 'warn'); return; }
    if (s92r.m === 'PHLD' || s92r.phArm) { _srVhGo(); _srSay('PHLD 풀림 — VHLD'); return; }
    _srPhArm(null);
  }
  function _srPhArm(pt) {   // pt — 잡을 자리(MOT · ATPT 표적) · 없으면 멈춘 자리
    if (s92r.m !== 'VHLD') _srVhGo();
    try { gspdRefFwd = 0; gspdRefLat = 0; } catch (e) { _swallow(e); }
    s92r.ch.f = 0; s92r.ch.l = 0;
    s92r.phArm = true; s92r.ph = pt ? { lat: pt.lat, lon: pt.lon } : null;
    if (!pt) _srSay('PHLD ARM — 기준 0 · 멈추면(2kt 아래) 그 자리를 지킵니다');
  }
  function _srPhStep() {
    const P = s92r.ph; if (!P) return;
    const [n, e] = llNEm(S.lat, S.lon, P.lat, P.lon), h = S.hdg * D2R, K = S92R.ph;
    const fw = n * Math.cos(h) + e * Math.sin(h), rt = -n * Math.sin(h) + e * Math.cos(h);
    gspdRefFwd = clamp(fw * K.k, -K.max, K.max); gspdRefLat = clamp(rt * K.k, -K.max, K.max);
    s92r.phErr = Math.hypot(fw, rt);
  }
  function s92SarChov() {
    if (s92r.m === 'CHOV') { _srVhGo(); _srSay('CHOV 풀림 — VHLD'); return; }
    if (!S92R_HVR.includes(s92r.m)) { _srSay('CHOV — VHLD 가 걸려 있어야 합니다', 'warn'); return; }
    if (s92r.m !== 'VHLD' || s92r.phArm) _srVhGo();
    s92r.chB = { f: _srV(() => gspdRefFwd, 0) || 0, l: _srV(() => gspdRefLat, 0) || 0 };
    s92r.ch.f = 0; s92r.ch.l = 0;
    _srSet('CHOV'); _srSay('CHOV — 객실 HOVER 등 · 승무원 호버 그립 ±15kt(고도 · 기수는 조종사)');
  }
  function _srChStep(dt) {
    const C = S92R.chov, ch = s92r.ch, r = C.rate * dt;
    const tf = ch.hat === 'F' ? C.d : ch.hat === 'A' ? -C.d : 0, tl = ch.hat === 'R' ? C.d : ch.hat === 'L' ? -C.d : 0;
    ch.f += clamp(tf - ch.f, -r, r); ch.l += clamp(tl - ch.l, -r, r);
    gspdRefFwd = clamp(s92r.chB.f + ch.f, -C.a, C.f); gspdRefLat = clamp(s92r.chB.l + ch.l, -C.l, C.l);
  }
  function _srHovStep(dt) {
    if (!_srV(() => gspdOn, false)) { const m = s92r.m; s92SarOff(true); _srSay(`${m} 풀림 — 지상속도 유지가 풀렸습니다`); return; }
    if (s92r.m === 'VHLD' && s92r.phArm) {
      if (s92r.ph) { s92r.phArm = false; _srSet('PHLD'); }
      else if (Math.abs(gspdActFwd) < S92R.ph.cap && Math.abs(gspdActLat) < S92R.ph.cap) {
        s92r.phArm = false; s92r.ph = { lat: S.lat, lon: S.lon }; _srSet('PHLD'); _srSay('PHLD — 이 자리를 지킵니다');
      }
    }
    if (s92r.m === 'PHLD') _srPhStep();
    else if (s92r.m === 'CHOV') _srChStep(dt);
  }

  // ══ 떠나기 — DPT → GA ══
  function s92SarDpt() {
    if (s92r.m === 'DPT') { _srSay('DPT 걸려 있음 — 트림 단추로 VHLD · IAS 로'); return; }
    if (!_srSim('DPT')) return;
    if (!(_srIas() < S92R.iasMin)) { _srSay(`DPT — ${S92R.iasMin} KIAS 아래에서 겁니다(넘으면 GA)`, 'warn'); return; }
    _srClr();
    try {
      if (!gspdOn) toggleGspd();
      gspdRefFwd = Math.max(0, Math.round(gspdActFwd)); gspdRefLat = 0;
      crhtOn = false; hhtOn = false; altHoldOn = false; selVS = S92R.dpt.vs; vsModeOn = true;
      if (navApOn) toggleNavAp();
      hdgSelOn = false; rollApOn = false;   // DPT 는 FD 모드를 막는다(기수는 조종사)
    } catch (e) { _swallow(e); }
    Object.assign(s92r.dpt, { acc: S92R.dpt.acc, vs: S92R.dpt.vs, lat: 0, ias: false });
    _srSet('DPT');
    _srSay(`DPT — ${S92R.dpt.v}kt 까지 ${S92R.dpt.acc}kt/s · ${S92R.dpt.vs}fpm · 옆걸음 0 → ${S92R.dpt.v}kt 에서 GA(80 KIAS · 750fpm) — 컬렉티브가 한 번 크게 올라갑니다`, '', 3400);
  }
  function _srDptStep(dt) {
    const D = s92r.dpt, P = S92R.dpt;
    if (!_srV(() => vsModeOn && !altHoldOn && !crhtOn, false)) { s92SarOff(true); _srSay('DPT 풀림 — 조종사가 컬렉티브 축을 가져갔습니다'); return; }
    try { selVS = D.vs; } catch (e) { _swallow(e); }
    if (!D.ias) {
      if (!_srV(() => gspdOn, false)) { s92SarOff(true); return; }
      gspdRefFwd = Math.min(P.gsIas + 5, (gspdRefFwd || 0) + D.acc * dt); gspdRefLat = D.lat;
      if (gspdActFwd >= P.gsIas) { try { toggleGspd(); simIasOn = true; selSpd = S.spd; } catch (e) { _swallow(e); } D.ias = true; _srSync(); }
    } else {
      if (!_srV(() => simIasOn, false)) { s92SarOff(true); return; }
      selSpd = Math.min(P.v, selSpd + D.acc * dt);
      if (_srV(() => S.spd, 0) >= P.v - 1) { s92r.hovAuto = false; _srGaGo(); _srSay(`DPT → GA — ${S92R.ga.v} KIAS · ${S92R.ga.vs}fpm`); }
    }
  }
  function _srGaGo() {
    try {
      if (gspdOn) toggleGspd();
      simIasOn = true; selSpd = Math.max(simIasClamp(S.spd), 0); crhtOn = false; hhtOn = false; altHoldOn = false;
      selVS = S92R.ga.vs; vsModeOn = true;
    } catch (e) { _swallow(e); }
    _srSet('GA');
  }
  function s92SarGa() {
    if (s92r.m === 'GA') { _srSet(null); _srSay('GA 풀림 — IAS · VS 그대로'); return; }
    if (!_srSim('GA')) return;
    if (_srIas() < S92R.iasMin) { s92SarDpt(); return; }
    _srClr(); _srGaGo(); _srSay(`GA — ${S92R.ga.v} KIAS · ${S92R.ga.vs}fpm 상승`);
  }
  // 사이클릭 DPT/GA 단추 — 50 KIAS 아래면 DPT · 위면 GA
  function s92SarDptGa() { if (_srIas() < S92R.iasMin) s92SarDpt(); else s92SarGa(); }
  function _srGaStep(dt) {
    if (!_srV(() => simIasOn && vsModeOn && !altHoldOn && !crhtOn, false)) { _srSet(null); return; }
    try { selSpd += clamp(S92R.ga.v - selSpd, -S92R.ga.acc * dt, S92R.ga.acc * dt); selVS = S92R.ga.vs; } catch (e) { _swallow(e); }
  }

  // ══ 조종사 몫 — 사이클릭 트림 · 컬렉티브 트림 · 비퍼 · 플런지 · 승무원 그립 ══
  // 사이클릭 TRIM REL(forceTrim) — 처리했으면 true(01-state.js forceTrim 이 그만 둔다)
  function _srTrimRel() {
    const R = s92r, m = R.m; if (!m) return false;
    const lo = _srIas() < S92R.iasMin, gsLo = s92SarGs() < S92R.hovGs;
    if (m === 'APP1' || (m === 'APP2' && !gsLo)) {
      R.pch = false; try { selSpd = simIasClamp(S.spd); } catch (e) { _swallow(e); }
      _srSay(`${m} — 사이클릭 트림: IAS ${_srV(() => selSpd, 0)}kt · 감속 멈춤(${m === 'APP1' ? '강하는' : '호버 높이까지 강하는'} 계속)`); return true;
    }
    if (m === 'APP2') { _srVhGo(); _srSay('APP2 — 사이클릭 트림: VHLD · RALT'); return true; }
    if (m === 'MOT' || m === 'ATPT') {
      if (lo || R.gsp || (m === 'ATPT' && R.decel)) { if (lo || R.gsp) { _srVhGo(); _srSay(`${m} 풀림 — 사이클릭 트림: VHLD · RALT`); } else _srIasRalt(`${m} 풀림 — 사이클릭 트림`); return true; }
      R.v = Math.max(0, R.gsM ? _srGsF() : _srV(() => S.spd, 0)); if (!R.gsM) R.vF = Math.round(R.v);
      try { selSpd = simIasClamp(S.spd); } catch (e) { _swallow(e); }
      _srSay(`${m} — 손으로 몰기(모드는 그대로 · 지금 속도가 기준)`); return true;
    }
    if (m === 'VHLD') {
      const V = S92R.vh;
      try { gspdRefFwd = clamp(Math.round(gspdActFwd), -V.a, V.f); gspdRefLat = clamp(Math.round(gspdActLat), -V.l, V.l); } catch (e) { _swallow(e); }
      s92r.phArm = false; return true;
    }
    if (m === 'PHLD' || m === 'CHOV') { _srVhGo(); _srSay(`${m} → VHLD(사이클릭 트림)`); return true; }
    if (m === 'DPT') { if (lo) { _srVhGo(); _srSay('DPT — 트림: VHLD · RALT'); } else _srIasRalt('DPT — 트림'); return true; }
    return false;
  }
  // 컬렉티브 TRIM REL(손잡이 cTrim)
  function s92SarCollRel() {
    const R = s92r, m = R.m, lo = _srIas() < S92R.iasMin;
    if (!m) { _srSay('COLL TRIM REL — 컬렉티브 트림 풀림(SAR 모드 없음)'); return; }
    if (m === 'APP1' || m === 'APP2') {
      R.cch = false; try { selCrht = Math.round(radarAltFt()); crhtOn = true; hhtOn = false; } catch (e) { _swallow(e); }
      _srSay(`${m} — 컬렉티브 트림: RALT ${_srV(() => selCrht, 0)}ft · 강하 멈춤(감속은 계속)`); return;
    }
    if (m === 'MOT' || m === 'ATPT') {
      if (lo || R.gsp || (m === 'ATPT' && R.decel)) { if (lo || R.gsp) { _srVhGo(); _srSay(`${m} 풀림 — 컬렉티브 트림: VHLD · RALT`); } else _srIasRalt(`${m} 풀림 — 컬렉티브 트림`); }
      else { R.hold = _srRa(); _srSay(`${m} — 손으로 몰기(모드는 그대로)`); }
      return;
    }
    if (m === 'DPT') { if (lo) { _srVhGo(); _srSay('DPT — 컬렉티브 트림: VHLD · RALT'); } else _srIasRalt('DPT — 컬렉티브 트림'); return; }
    if (S92R_HVR.includes(m)) { try { selCrht = Math.round(radarAltFt()); crhtOn = true; hhtOn = false; } catch (e) { _swallow(e); } _srSay(`${m} — RALT ${_srV(() => selCrht, 0)}ft(지금 전파고도)`); return; }
    _srSay('COLL TRIM REL');
  }
  // 사이클릭 비퍼(startTrimHold) — 처리했으면 true
  function _srBeep(dir) {
    const m = s92r.m; if (!m) return false;
    if (appHookPipe('trimBlock', '', dir)) return false;   // 사이클릭 트림 스위치가 꺼져 있다 — 01-state 가 알린다
    const fa = dir === 'F' || dir === 'A';
    if (m === 'PHLD' || m === 'CHOV') { _srVhGo(); _srSay(`${m} → VHLD(비퍼)`); }
    const M = s92r.m;
    if (!(M === 'VHLD' || M === 'DPT' || (fa && (M === 'APP1' || M === 'APP2' || M === 'MOT' || M === 'ATPT')))) return false;   // 접근 중 좌우 비퍼는 기수(HDG)
    s92r.beep = dir; s92r.beepT = performance.now(); _srBeepClick(dir, 1);
    return true;
  }
  function _srBeepClick(dir, n) {   // n — 한 번(1) · 누르고 있으면 흐른 만큼
    const R = s92r, m = R.m, sg = dir === 'F' || dir === 'R' ? 1 : -1, fa = dir === 'F' || dir === 'A';
    if (m === 'VHLD') {
      const V = S92R.vh;
      if (fa) gspdRefFwd = clamp((gspdRefFwd || 0) + sg * n, -V.a, V.f); else gspdRefLat = clamp((gspdRefLat || 0) + sg * n, -V.l, V.l);
    } else if (m === 'DPT') {
      const P = S92R.dpt;
      if (fa) R.dpt.acc = clamp(R.dpt.acc + sg * 0.5 * n, P.accMin, P.accMax); else R.dpt.lat = clamp(R.dpt.lat + sg * n, -P.lat, P.lat);
    } else if (m === 'MOT' && R.mot && R.mot.ph !== 'FIN') {
      R.vF = clamp(R.vF + sg * n, 60, 120);   // 바람 아래 — IAS 기준을 옮긴다
    } else if (fa) R.decAdd = clamp(R.decAdd - sg * 0.2 * n, 0, S92R.decMax - S92R.dec);   // 뒤로 — 더 빨리 감속(2.2kt/s 까지)
  }
  function _srBeepStep(dt) {
    const d = s92r.beep; if (!d || performance.now() - s92r.beepT < 500) return;
    const m = s92r.m, fa = d === 'F' || d === 'A', rate = m === 'VHLD' || (m === 'DPT' && !fa) ? S92R.vh.rate : m === 'DPT' ? 1 : 2;   // kt/s · (kt/s)/s
    _srBeepClick(d, rate * dt);
  }
  // 컬렉티브 비퍼(collTrimStep) — 처리했으면 true
  function _srColl(dir) {
    const R = s92r, m = R.m; if (!m) return false;
    if (m === 'DPT') { R.dpt.vs = clamp(R.dpt.vs + 50 * dir, S92R.dpt.vs, S92R.dpt.vsMax); try { selVS = R.dpt.vs; } catch (e) { _swallow(e); } return true; }
    if (m === 'APP1' && R.cch) { R.H = clamp(R.H + 10 * dir, 100, S92R.raMax); try { selCrht = R.H; } catch (e) { _swallow(e); } return true; }
    if (S92R_APP.includes(m) && R.cch && (m !== 'MOT' || R.mot.ph === 'FIN')) {
      R.hvr = clamp(R.hvr + dir, S92R.hvr[0], S92R.hvr[1]); R.H = R.hvr; try { selCrht = R.H; } catch (e) { _swallow(e); } return true;
    }
    if (m === 'MOT' && R.cch) { R.hvr = clamp(R.hvr + dir, S92R.hvr[0], S92R.hvr[1]); return true; }   // 바람 아래 — 끝 호버 높이를 미리 고른다
    return false;   // 호버 — RA 기준 ±10ft(01-state.js CRHT)
  }
  // 플런지(사이클릭 햇을 곧게 누름) — down 누름 · false 놓음
  function s92SarPlunge(down) {
    const m = s92r.m;
    if (!down) { if (s92r.plT && performance.now() - s92r.plT >= 1000 && s92r.m === 'VHLD') _srPhArm(null); s92r.plT = 0; return; }
    if (!_srSim('PLUNGE')) return;
    if (!m) { if (s92SarGs() < S92R.hovGs) s92SarApp2(true); else _srSay(`PLUNGE — 지상속도 ${S92R.hovGs}kt 아래에서 APP2(끝에 PHLD)`, 'warn'); return; }
    if (m === 'VHLD') { _srPhArm(null); return; }
    if (m === 'CHOV') { _srVhGo(); s92r.plT = performance.now(); _srSay('CHOV → VHLD(1초 넘게 누르면 PHLD)'); return; }
    if (m === 'APP2' || m === 'MOT' || m === 'ATPT') { s92r.plunge = true; _srSay(`${m} — 끝에 PHLD`); return; }
    _srSay(`PLUNGE — ${m} 에서는 쓰지 않습니다`);
  }
  function s92SarCrewHat(d) {
    if (d && s92r.m !== 'CHOV') { _srSay('CREW HOVER — CHOV 가 아닙니다(HOVER 등 꺼짐)', 'warn', 1800); s92r.ch.hat = null; return; }
    s92r.ch.hat = d || null;
  }
  function s92SarVoiceCncl() { s92r.au.cncl = true; try { speechSynthesis.cancel(); } catch (e) { _swallow(e); } _srSay('VOICE CNCL — HOVER ALTITUDE 끔'); }

  // ── 걸이 ──
  appHook('afcsVsCmd', v => (v === null && acIs('s92') && S92R_APP.includes(s92r.m) && s92r.cch ? s92r.vs : v));
  appHook('sarBeep', (used, dir) => used || (acIs('s92') && _srBeep(dir)));
  appHook('sarBeepEnd', () => { s92r.beep = null; });
  appHook('sarTrimRel', used => used || (acIs('s92') && _srTrimRel()));
  appHook('sarColl', (used, dir) => used || (acIs('s92') && _srColl(dir)));

  // ══ HOVER ALTITUDE 경고 ══
  function _srAural(now) {
    const A = s92r.au, m = s92r.m, h = _srRa(), C = S92R.aural, hvr = S92R_HVR.includes(m);
    const appH = (m === 'APP2' || m === 'ATPT' || (m === 'MOT' && s92r.mot && s92r.mot.ph === 'FIN')) ? s92r.H : 0;
    let cond = false;
    if (hvr) { if (h > C.rearm) A.cncl = false; cond = h < C.hvr; }
    else if (appH) { if (h > appH * C.quiet) A.cncl = false; cond = h < appH * C.frac; }
    else A.cncl = false;
    A.on = cond && !A.cncl && _srV(() => simModeOn && !fuelWow(), false);
    if (A.on && now - A.t > C.gap) { A.t = now; A.n++; try { appSpeak('Hover altitude'); } catch (e) { _swallow(e); } }
  }

  // ══ 박자 — 시뮬 한 걸음마다(14b simFly 걸이 'simFlyStep' — 배속 · 쪼갠 dt 그대로) ══
  // (예전에는 따로 도는 100ms 타이머였다 — 화면 박자가 0.5초를 넘어 시뮬이 그 박자를 건너뛰어도 SAR 셈만 흘러 둘이 어긋났다)
  appHook('simFlyStep', dt => { if (acIs('s92')) s92SarStep(dt); });
  function s92SarStep(dt) {
    const m = s92r.m; if (!m) return;
    if (!_srV(() => simModeOn, false)) { s92SarOff(true); return; }
    if (!(dt > 0)) return;
    _srBeepStep(dt);
    if (S92R_APP.includes(m)) _srAppStep(dt);
    else if (S92R_HVR.includes(m)) _srHovStep(dt);
    else if (m === 'DPT') _srDptStep(dt);
    else if (m === 'GA') _srGaStep(dt);
    _srAccStep(dt);
  }
  function _srAccStep(dt) {   // PFD HOV 가속도 원 — 지상속도 변화(kt/s · 걸러서)
    const A = s92r.acc, f = _srV(() => (gspdOn ? gspdActFwd : tdGsFwd()), 0), l = _srV(() => (gspdOn ? gspdActLat : 0), 0);
    if (A.pf != null && dt > 0) { const k = Math.min(1, dt / 1.5); A.f += ((f - A.pf) / dt - A.f) * k; A.l += ((l - A.pl) / dt - A.l) * k; }
    A.pf = f; A.pl = l;
  }
  function s92SarTick() {
    if (!acIs('s92')) return;
    _srAural(performance.now());   // 소리 · SIM 을 끄면 모드를 놓는 것은 시뮬이 멈춰 있어도 본다
    s92SarStep(0);
  }
  setInterval(() => { try { s92SarTick(); } catch (e) { _swallow(e); } }, 100);

  // ══ 화면 ══
  // FMA — P(피치) · R(롤) · C(컬렉티브) · S(SAR) · 무장은 아래 줄(흰)
  function s92SarFma() {
    const R = s92r, m = R.m; if (!m) return null;
    const lat = _srV(() => (navApOn ? 'NAV' : hdgSelOn && rollApOn ? 'HDG' : ''), '');
    const vert = _srV(() => (crhtOn && !hhtOn ? 'RALT' : altHoldOn ? 'ALT' : ''), '');
    if (S92R_APP.includes(m)) {
      const pre = m === 'MOT' && R.mot && R.mot.ph !== 'FIN';
      return { P: R.pch ? 'APP' : 'IAS', R: m === 'MOT' || m === 'ATPT' ? (R.v > 10 && !R.latRel ? 'APP' : '') : lat, Ra: '',
        C: R.cch ? 'APP' : 'RALT', Ca: R.cch ? 'RALT' : '', S: m, Sa: pre ? R.mot.ph : '', cue: '3 CUE' };
    }
    if (S92R_HVR.includes(m)) return { P: 'HOV', R: 'HOV', Ra: R.phArm ? 'PHLD' : '', C: vert, Ca: '', S: m, cue: '3 CUE' };
    if (m === 'DPT') return { P: 'DPT', R: '—', Ra: '', C: 'DPT', Ca: '', S: 'DPT', cue: '3 CUE' };
    if (m === 'GA') return { P: 'GA', R: lat, Ra: '', C: 'GA', Ca: '', S: '', cue: '3 CUE' };
    return null;
  }
  // MSP 화면 두 줄 — 걸린 SAR 모드 · 선(The Line) 상태 · HVR RA
  function s92SarMsg() {
    const R = s92r, m = R.m; if (!m) return [];
    const st = S92R_APP.includes(m) && R.pch && R.cch && R.st && !(m === 'MOT' && R.mot && R.mot.ph !== 'FIN' && R.st === 'ON') ? ` ${R.st}` : '';
    const ph = m === 'MOT' && R.mot ? ` ${R.mot.ph}` : '';
    return [[`${m}${ph}${st}`, 'grn'], [m === 'DPT' ? `ACC ${R.dpt.acc.toFixed(1)} · ${R.dpt.vs} FPM` : `HVR RA ${R.hvr}`, 'wht']];
  }
  // NAV 소스(PFD 오른쪽 아래) — SAR 모드가 표적으로 몰면 MOT · ATPT · HOOK · 거리
  function s92SarNavSrc() {
    const R = s92r, m = R.m; if ((m !== 'MOT' && m !== 'ATPT') || !R.tgt) return null;
    return { src: m, hook: m === 'ATPT' && R.hook, nm: _srV(() => distance(S.lat, S.lon, R.tgt.lat, R.tgt.lon), 0) };
  }
  // PFD 아래 쪽 — 호버로 가는 결합 접근이 50kt 아래로 오면 HOVER 로 · DPT 가 65 KIAS 를 넘으면 되돌린다(손으로 HOVER 를 골랐으면 그대로)
  function s92SarPfdFmt(fm) { return s92r.hovAuto && (fm === 'FULL' || fm === 'ARC') ? 'HOVER' : fm; }
  function s92SarHovClr() { s92r.hovAuto = false; }
  // HOV 쪽(63c _s92pHover 가 먼저 묻는다) — SAR 모드가 있으면 이 그림 · 그렸으면 true
  //   거리 고리 0.2 · 1.0 · 3.0 NM(지상속도 9 · 34kt 경계) · 속도 벡터(흰 · 반지름의 84% 까지) · 가속도 원(초록 · 3.0 은 없음) ·
  //   옆 속도 막대(초록 · 0.2 에서만 · 2배) · 별 표적(자홍 · 고리 밖이면 가장자리에 반쯤) · RA · HOV · RALT · VREF · 표적 방위/거리(yd) · CHOV(노랑)
  function s92SarHovDraw(g, cx, cy, r) {
    const R = s92r, m = R.m; if (!m) return false;
    const C = S92P_C, hdg = _srV(() => S.hdg, 0), h = hdg * D2R, F = n => _spF(n);
    let fw = 0, rt = 0;
    try {
      if (gspdOn) { fw = gspdActFwd; rt = gspdActLat; }
      else { const w = effectiveWindSpd(), vT = tasKt(S.spd), wt = (windDir + 180) * D2R, gN = vT * Math.cos(h) + w * Math.cos(wt), gE = vT * Math.sin(h) + w * Math.sin(wt); fw = gN * Math.cos(h) + gE * Math.sin(h); rt = -gN * Math.sin(h) + gE * Math.cos(h); }
    } catch (e) { _swallow(e); }
    const gs = Math.hypot(fw, rt), sc = gs < 9 ? { nm: 0.2, kt: 10 } : gs <= 34 ? { nm: 1.0, kt: 40 } : { nm: 3.0, kt: 60 };
    g.save(); g.translate(cx, cy);
    g.strokeStyle = C.wht; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
    g.setLineDash([6, 6]); g.beginPath(); g.arc(0, 0, r / 2, 0, Math.PI * 2); g.moveTo(-r, 0); g.lineTo(r, 0); g.moveTo(0, -r); g.lineTo(0, r); g.stroke(); g.setLineDash([]);
    g.fillStyle = C.wht; g.font = F(14); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(`${sc.nm.toFixed(1)} NM`, r * 0.72 + 4, r * 0.72 + 14);
    // 별 표적 — PHLD 자리 · MOT · ATPT 표적
    const T = m === 'PHLD' && R.ph ? R.ph : R.tgt;
    if (T && (m === 'PHLD' || m === 'MOT' || m === 'ATPT' || (R.phArm && R.ph))) {
      const [n, e] = llNEm(S.lat, S.lon, T.lat, T.lon), tf = n * Math.cos(h) + e * Math.sin(h), tr = -n * Math.sin(h) + e * Math.cos(h);
      const q = r / (sc.nm * NM2M), px = tr * q, py = -tf * q, L = Math.hypot(px, py), out = L > r, k = out ? r / L : 1;
      const sx = px * k, sy = py * k;
      g.save(); g.beginPath(); g.arc(0, 0, r + 2, 0, Math.PI * 2); g.clip();
      g.fillStyle = C.mag; g.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 5 : 12; g.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); }
      g.closePath(); g.fill(); g.restore();
      const brg = _srV(() => toMag(normA(Math.atan2(e, n) * R2D)), 0), yd = Math.hypot(n, e) / 0.9144;
      g.font = F(15); g.fillStyle = C.mag; g.textAlign = 'right';
      g.fillText(`TGT ${String(Math.round(brg) % 360 || 360).padStart(3, '0')}° ${yd < 10000 ? Math.round(yd) + ' YD' : (Math.hypot(n, e) / NM2M).toFixed(1) + ' NM'}`, r + 12, r + 26);
    }
    // 속도 벡터 · 가속도 원 · 옆 속도 막대
    const kv = r / sc.kt, vx = rt * kv, vy = -fw * kv, L = Math.hypot(vx, vy), cl = L > r * 0.84 ? r * 0.84 / L : 1, ex = vx * cl, ey = vy * cl;
    g.strokeStyle = C.wht; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(ex, ey); g.stroke();
    if (sc.nm < 3) { const A = R.acc, ax = ex + A.l * 5 * kv, ay = ey - A.f * 5 * kv; g.strokeStyle = C.grn; g.lineWidth = 2.5; g.beginPath(); g.arc(clamp(ax, -r, r), clamp(ay, -r, r), 7, 0, Math.PI * 2); g.stroke(); }
    if (sc.nm === 0.2) { g.fillStyle = C.grn; const bx = clamp(rt * kv * 2, -r, r); g.fillRect(Math.min(0, bx), r * 0.9, Math.abs(bx), 7); }
    g.strokeStyle = C.wht; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -16); g.lineTo(0, 16); g.moveTo(-14, 0); g.lineTo(14, 0); g.stroke();
    // 기수 · 읽음
    const H = _srV(() => toMag(hdg), hdg);
    g.fillStyle = '#000'; g.fillRect(-30, -r - 46, 60, 30); g.strokeStyle = C.wht; g.lineWidth = 2; g.strokeRect(-30, -r - 46, 60, 30);
    g.fillStyle = C.wht; g.font = F(24); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(Math.round(H) % 360 || 360).padStart(3, '0'), 0, -r - 30);
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    const ra = Math.round(_srRa()), rl = _srV(() => (crhtOn && !hhtOn ? Math.round(selCrht) : null), null);
    g.font = F(17); g.fillStyle = C.grn; g.fillText(`${ra} RA`, -r - 10, -r - 8);
    g.fillStyle = C.wht; g.fillText(`${R.hvr} HOV`, -r - 10, -r + 12);
    if (rl != null) { g.fillStyle = C.mag; g.fillText(`${rl} RALT`, -r - 10, -r + 32); }
    if (_srV(() => gspdOn && gspdRefFwd != null, false)) {
      g.fillStyle = C.mag; g.textAlign = 'right'; g.font = F(15);
      g.fillText(`VREF F ${Math.round(gspdRefFwd)}  L ${Math.round(gspdRefLat)}`, r + 12, -r - 8);
    }
    if (m === 'CHOV') { g.fillStyle = C.yel; g.textAlign = 'right'; g.font = F(15); const tx = `CHOV F ${Math.round(gspdRefFwd)} L ${Math.round(gspdRefLat)}`; g.strokeStyle = C.yel; g.lineWidth = 1.5; g.strokeRect(r + 12 - g.measureText(tx).width - 4, -r + 0, g.measureText(tx).width + 8, 20); g.fillText(tx, r + 12, -r + 15); }
    g.font = F(17); g.fillStyle = C.cyn; g.textAlign = 'left'; g.fillText(`HOV ${m}`, -r - 10, r + 6);
    g.fillStyle = C.wht; g.textAlign = 'right'; g.fillText(`GS ${Math.round(gs)} KT`, r + 10, r + 6);
    if (R.au.on) { g.fillStyle = C.red; g.textAlign = 'center'; g.font = F(18); g.fillText('HOVER ALTITUDE', 0, r * 0.55); }
    g.restore();
    return true;
  }
  // 승무원 호버 그립(객실 · 호이스트 운용자) — 4방향 햇 · HOVER 등(CHOV 면 켜짐)
  function s92SarChovSvg(id = '') {
    const on = s92r.m === 'CHOV', c = s92r.ch;
    return `<svg viewBox="0 0 150 380" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block;overflow:visible">${_s9Defs(id)}
  <rect x="18" y="20" width="114" height="210" rx="16" fill="url(#kg-boxm${id})" stroke="#000" stroke-width="2"/>
  ${_s9L(75, 44, 'CREW HOVER', 7)}
  <g><circle cx="75" cy="72" r="11" fill="${on ? '#ffcf3a' : '#3a3528'}" stroke="#000"/>${_s9L(75, 75, 'HOVER', 4.6, 'middle', on ? '#1a1200' : '#8d8670')}</g>
  ${_s9Hat(75, 130, 28, ['chF', 'chA', 'chL', 'chR'], id)}
  ${_s9L(75, 180, on ? `F ${Math.round(c.f)}  L ${Math.round(c.l)} KT` : 'CHOV OFF', 6, 'middle', on ? '#ffcf3a' : '#7d858c')}
  ${_s9L(75, 214, 'CABIN · HOIST OP', 5.4, 'middle', '#9aa0a6')}
  <path d="M60 230 H90 L86 380 H64 Z" fill="url(#kg-gloss${id})" stroke="#000" stroke-width="1.4"/>
</svg>`;
  }
  try { appRegister({ s92SarApp1, s92SarApp2, s92SarMot, s92SarAtpt, s92SarVhld, s92SarPhld, s92SarChov, s92SarDpt, s92SarGa, s92SarDptGa, s92SarVoiceCncl }); } catch (e) { _swallow(e); }
  Object.assign(self, { S92R_HVR, S92R_APP, s92r, s92SarGs, s92SarOn, s92SarPage, s92SarPgLbl, s92SarOff, s92SarApp1, s92SarApp2, s92SarAtpt, s92SarMot, _srAtptSteer, s92SarVhld, s92SarPhld, _srPhArm, s92SarChov, s92SarDpt, s92SarGa, s92SarDptGa, s92SarCollRel, s92SarPlunge, s92SarCrewHat, s92SarVoiceCncl, _srAural, s92SarStep, s92SarFma, s92SarMsg, s92SarNavSrc, s92SarPfdFmt, s92SarHovClr, s92SarHovDraw, s92SarChovSvg });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
