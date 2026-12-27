'use strict';
// ══════════════════════════════════════════════════════
// 63g-s92afcs.js — S-92A AFCS 조종 패널(AFCS CONTROL PANEL) · 모드 선택 패널(MSP) 논리
//   63b(콘솔 상태 · 그림 조각) 다음 · 63f(페디스털 그림) 앞에 읽힌다(index.html data-ac="s92") — 63f 가 판을 그릴 때 이 파일의 함수를 쓴다.
//   AFCS CONTROL PANEL
//     FD COUPLE   축이 하나라도 결합이면 초록 ON(기본 결합) · 누르면 풀린다(모드는 PFD 명령 막대로만 남는다) · 다시 누르면 결합
//     FD SELECT   CFD 를 돌리는 FCC(1 · 2) — 다른 쪽은 대기 · PFD FMA 는 고른 쪽을 따른다
//     AP 1 · 2    ON(초록) · OFF(흰) — 하나면 Single AP · 둘이면 Dual AP · ATT · 협조선회 · 결합 비행은 AP 하나 이상
//                 AP 등은 고르고 전원이 있을 때만 켜진다 · TRIM · SAS · PRI/SEC 등은 전원 없이도 스위치 자리를 보인다
//     ATT/SAS     지시등(누르는 단추가 아니다) — ATT = AP ≥1 · SAS 1 · 2 ON · PRI ≥1 · TRIM CYCLIC · YAW
//     SAS 1 · 2   켜는 밸브 ON/OFF · 권한 ±10%(FCC 하나 고장 ±5%) · PRI = PSAS(레이트 자이로) · SEC = SSAS(AP 컴퓨터 · AHRS) — SSAS 로 이륙하지 않는다
//     TRIM        YAW · CYCLIC(ATT 에 필요) · COLL(컬렉티브 유지 · 비퍼) — 빠르기 SAS(피치 4 · 롤 5 %/s) · ATT(피치 1.5 · 롤 4 · 헤딩 3 °/s)
//     RESET       1초 — AFCS DGRD(풀린 때) · FD DGRD(결합 때) 지움 · 5초 — 웜 리부트(FCC 잠김 코드 지움 · 전원 그대로 · MDC 기록은 남음)
//     AP PWR RESET 1 · 2(오버헤드 · 63b) — 콜드 리부트 · AUTOPILOT n FAIL 지움 · BIT 뒤 끊긴(sever) FCC 를 되살린다
//   MSP — 하드키 IAS · ALT · HDG · SBY / CRUS · APP · TEST · BRT · DIM · 소프트키 위 4 · 아래 4 · 쪽 이름은 화면 왼쪽 세로
//     ARM(흰 — 아직 몰지 않음) · CAP · ON(초록 — CFD 가 몬다)
//     CRUS  ALTP · RALT · VS · GA / NAV · VNAV · — · SAR       SAR  ALTP · RALT · ATPT · GA / SRCH · APP1 · APP2 · MOT
//     APP   ALTP · RA · VS · GA / ILS · BC · VAP · —           ILS  LOC · GS · DCL · RTN · BC  BC · — · — · RTN · VAP  VAP · — · — · RTN
//     TEST(땅 · WOW — 비행 모드 막힘) ACCL NULL · — · PFLT BIT(0.5~2초 누름) · MAIN BIT
//     BIT   END BIT · — · PFLT BIT · MAIN BIT / CONT TEST · — · — · RPT TEST(가운데 두 줄 안내)
//   AMS 3.2 — 고른 쪽(FD SELECT) MSP 만 · 4.1 · 5.1 — 둘 다 · ALTP — AMS ≥4.1 은 max(500, 지금 VS) · 3.2 는 500fpm
//   FCC −111 이후 — APP 가 항법 소스대로 ILS · VAP 쪽으로 곧장(모드는 손으로 무장) · 그 전 — ILS 가 LOC · GS · DCL 을 저절로 무장
//   Vmin 50 KIAS — 그 아래에서는 RALT 만(SAR 제외 · SIM 에서는 내려가면 풀린다) · AFCS Vne — AP 0 · PSAS 하나 이하 → 120 KIAS
//   고장(MFD UTIL ▸ AFCS — 63e) — s92f.ap1f · ap2f · psas1 · psas2 · fcc1 · fcc2 · msp1 · msp2(63-s92.js S92F_NAME)
// ══════════════════════════════════════════════════════
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  const S92A_VMIN = 50;
  const S92A_TQ_VY = 86;                                 // Vy 이상 토크 한계(%) — 컬렉티브 결합(4축)이면 AFCS 가 이 위로 올리지 않는다
  const S92A_BOOT = { warm: 2000, cold: 3000 };          // 다시 켜지는 데 걸리는 시간(ms)
  const S92A_BIT_T = { auto: 3000, resp: 10000 };        // 자동 칸 · 조종사 응답(10초 안이면 저절로 넘어간다)
  // 트림 빠르기(°/s) — SAS 는 행정의 %/s(피치 ±20° · 롤 ±30° 기준) · SIM 기본은 5°/s(14c SIM_TRIM_STEP · SIM_TRIM_REP_MS)
  const S92A_TRIM = { att: { L: 4, R: 4, F: 1.5, A: 1.5, hdg: 3 }, sas: { L: 3, R: 3, F: 1.6, A: 1.6 }, base: 5 };
  const S92A_PG = {
    CRUS: { t: ['ALTP', 'RALT', 'VS', 'GA'], b: ['NAV', 'VNAV', '', 'SAR'] },
    // SAR 쪽 셋(63h-s92sar.js s92SarPage 가 걸린 모드대로 고른다 · 옆 이름 SAR APP1 · SAR APP2 · SAR HOV)
    SAR: { t: ['ALTP', 'RALT', 'ATPT', 'GAS'], b: ['SRCH', 'APP1', 'APP2', 'MOT'] },
    SAR2: { t: ['ALTP', 'RALT', 'ATPT', 'DPT'], b: ['SRCH', 'VHLD', 'APP2', 'MOT'] },
    SARH: { t: ['PHLD', 'RALT', 'ATPT', 'DPT'], b: ['CHOV', 'VHLD', 'APP2', 'MOT'] },
    APP: { t: ['ALTP', 'RA', 'VS', 'GA'], b: ['ILS', 'BC', 'VAP', ''] },
    ILS: { t: ['ALTP', 'RA', 'VS', 'GA'], b: ['LOC', 'GS', 'DCL', 'RTN'], up: 'APP' },
    BC: { t: ['ALTP', 'RA', 'VS', 'GA'], b: ['BCM', '', '', 'RTN'], up: 'APP' },
    VAP: { t: ['ALTP', 'RA', 'VS', 'GA'], b: ['VAPM', '', '', 'RTN'], up: 'APP' },
    TEST: { t: ['ACCL', '', 'PFLT', 'MAIN'], b: ['', '', '', ''] },
    BIT: { t: ['END', '', 'PFLT', 'MAIN'], b: ['CONT', '', '', 'RPT'] },
  };
  // PFLT BIT 차례 — [안내 두 줄, 마친 조건(null 이면 자동 3초)]
  const S92A_PFLT = [
    [['SET SAS 1', 'OFF'], () => !s92AfcsSasOn(1)], [['SET SAS 1', 'ON'], () => s92AfcsSasOn(1)],
    [['SET SAS 2', 'OFF'], () => !s92AfcsSasOn(2)], [['SET SAS 2', 'ON'], () => s92AfcsSasOn(2)],
    [['SET AP 1', 'OFF'], () => !s92AfcsApSel(1)], [['SET AP 1', 'ON'], () => s92AfcsApSel(1)],
    [['SET AP 2', 'OFF'], () => !s92AfcsApSel(2)], [['SET AP 2', 'ON'], () => s92AfcsApSel(2)],
    [['SERVO / ACTUATOR', 'CHECK — HANDS OFF'], null],
  ];
  const S92A_MAIN = [[['ACTUATOR', 'FULL TRAVEL'], null], [['SEVER', 'CHECK'], null], [['FCC CROSS', 'CHECK'], null]];
  const s92a = {
    cpl: true, keep: null,                      // FD COUPLE · 풀 때 담아 둔 모드(명령 막대 · 다시 결합)
    sever: { 1: false, 2: false },              // BIT 뒤 끊긴 FCC(AP PWR RESET 까지)
    boot: { 1: 0, 2: 0 },                       // 다시 켜지는 중(이 시각까지)
    fcc: { 1: false, 2: false }, ap: { 1: false, 2: false }, psas: { 1: false, 2: false }, msp: { 1: false, 2: false },   // 잠긴 고장
    mspFail: false, dgrd: '', mdc: [],          // BIT 실패 · 'AFCS' | 'FD' DGRD · 정비 기록(MDC — 리부트해도 남는다)
    accl: null, bit: null, bitRes: '',          // ACCL NULL · BIT 진행 · 지난 결과
    pg: { 1: 'CRUS', 2: 'CRUS' }, brt: { 1: 1, 2: 1 }, kDown: null, rstT: 0,
    vnav: false, vnavPh: '', vnavT: 0, srch: false, dcl: null, vap: false, _vminT: 0, tqLim: false,
  };

  // ── 스위치 읽기 ──
  const _s9aSw = (k, d) => { const v = s92c[k]; return v == null ? d : v; };
  function s92AfcsSasOn(n) { return _s9aSw('sas' + n, 'ON') === 'ON'; }
  function s92AfcsPri(n) { const v = _s9aSw('sas' + n + 'p', 'PRI'); return v !== 'SEC' && v !== 'OFF'; }   // 예전 값 ON/OFF — ON 이 PRI
  function s92AfcsTrim(k) { return _s9aSw(k, 'ON') === 'ON'; }     // trY · trC · trK
  function s92AfcsApSel(n) { return _s9cT(() => ovhdGet('ap' + n), 'OUT') !== 'IN'; }
  function s92AfcsAms() { return _s9cT(() => s92m.cfg.ams, '5.1') || '5.1'; }
  function s92AfcsFcc111() { return _s9cT(() => s92m.cfg.fcc111 !== false, true); }
  // ── 쓸 수 있나 ──
  function s92AfcsFccUp(n) { return pwrDc() && !s92a.fcc[n] && !s92a.sever[n] && !(s92a.boot[n] > Date.now()); }
  function s92AfcsFccLost() { return !s92AfcsFccUp(1) || !s92AfcsFccUp(2); }
  const _s9aPsasOk = n => s92AfcsFccUp(n) && !s92a.psas[n];
  const _s9aMainOk = n => s92AfcsFccUp(n) && !s92a.ap[n];
  // SAS 한 쪽이 돈다 — PRI 는 PSAS(FCC 하나 고장에도 남는다) · SEC 는 SSAS(FCC 하나만 빠져도 못 쓴다)
  function s92AfcsSasUp(n) { return s92AfcsSasOn(n) && (s92AfcsPri(n) ? _s9aPsasOk(n) : _s9aMainOk(n) && !s92AfcsFccLost()); }
  function s92AfcsApUp(n) { return s92AfcsApSel(n) && _s9aMainOk(n) && !s92AfcsFccLost(); }
  const _s9aPsasN = () => [1, 2].filter(n => s92AfcsSasOn(n) && s92AfcsPri(n) && _s9aPsasOk(n)).length;
  const _s9aApN = () => [1, 2].filter(s92AfcsApUp).length;
  function s92AfcsAttWhy() {
    if (!pwrDc()) return 'AFCS 전원(DC) 없음';
    if (!_s9aApN()) return s92AfcsFccLost() ? `FCC ${s92AfcsFccUp(1) ? 2 : 1} 을(를) 쓸 수 없음 — AP 없음(AP PWR RESET)` : 'AP 1 · 2 가 모두 OFF';
    if (!s92AfcsSasOn(1) || !s92AfcsSasOn(2)) return 'SAS 1 · 2 를 모두 ON 으로';
    if (!_s9aPsasN()) return 'PSAS(PRI) 가 하나는 있어야 합니다';
    if (!s92AfcsTrim('trC') || !s92AfcsTrim('trY')) return 'TRIM CYCLIC · YAW 를 ON 으로';
    return '';
  }
  function s92AfcsAtt() { return !s92AfcsAttWhy(); }
  function s92AfcsFdWhy() {
    if (s92a.bit) return 'AFCS BIT 중 — 비행 모드를 쓸 수 없습니다';
    const w = s92AfcsAttWhy(); if (w) return `FD — ATT 가 아닙니다(${w})`;
    const sel = +s92FdSel();
    if (!_s9aMainOk(sel)) return `FD ${sel} — FCC ${sel} 주 처리기 고장 · FD SELECT 를 바꾸십시오`;
    return '';
  }
  function s92AfcsSarOn() { return _s9cT(() => !!(s92sar.rtn || tdOn || gaOn || gspdOn || hhtOn || s92SarOn()), false); }
  const _s9aModesOn = () => _s9cT(() => !!(iasModeOn() && simModeOn || altHoldOn || vsModeOn || hdgSelOn || navApOn || crhtOn || gsOn || gaOn || tdOn || gspdOn), false);
  function s92AfcsCplLit() { return pwrDc() && s92a.cpl && _s9aModesOn(); }
  // AFCS Vne — 이륙 최소: PSAS1 + AP1 또는 PSAS2 + AP2 + CYCLIC TRIM · AP 0 · PSAS 하나 이하 → 120 · PSAS 2 + AP ≥1 → 제한 없음(165)
  function s92AfcsVne() { return (_s9aApN() === 0 || _s9aPsasN() < 2) ? 120 : null; }
  function s92AfcsToOk() {
    const one = n => s92AfcsSasOn(n) && s92AfcsPri(n) && _s9aPsasOk(n) && s92AfcsApUp(n);
    return (one(1) || one(2)) && s92AfcsTrim('trC');
  }

  // ── 고장 잠금 · DGRD · MDC ──
  function _s9aMdc(t) {
    s92a.mdc.push({ t, at: Date.now() }); if (s92a.mdc.length > 40) s92a.mdc.shift();
    try { fdrNote(`S-92 AFCS — ${t}`, 'warn'); } catch (e) { _swallow(e); }
  }
  function _s9aDgrd(why) { s92a.dgrd = s92AfcsCplLit() || s92a.keep ? 'FD' : 'AFCS'; _s9aMdc(why); }
  const _s9aFlagsOff = () => { s92a.vnav = false; s92a.srch = false; s92a.dcl = null; s92a.vap = false; try { s92sar.rtn = false; s92SarOff(true); } catch (e) { _swallow(e); } };

  // ── 걸이 — 23-afcs.js afcsAxes · afcsCas · 01-state.js afcsEngageWhy · 트림 ──
  appHook('afcsAxes', A => {
    if (!A || !acIs('s92')) return A;
    const att = s92AfcsAtt(), sasN = [1, 2].filter(s92AfcsSasUp).length, up1 = s92AfcsApUp(1), up2 = s92AfcsApUp(2);
    A.ap1 = up1; A.ap2 = up2; A.apOff = !up1 && !up2;
    A.fail = !A.dc || sasN === 0;
    A.sas = att ? [!s92AfcsTrim('trK'), false, false] : [true, true, true];   // ATT 가 아니면 상위모드 없음 · COLL TRIM OFF 면 컬렉티브 축만
    A.ase = !A.fail && att;                                                     // 자세 유지(ATT) — 컬렉티브 트림만 꺼져도 자세는 지킨다
    A.degraded = !A.fail && (sasN < 2 || s92AfcsFccLost() || !!s92a.dgrd);
    A.lost = [false, false, false]; A.vne130 = false;
    A.upLost = !!s92AfcsFdWhy() || !s92a.cpl;
    A.vneLim = s92AfcsVne();
    A.s92 = { att, sasN, apN: _s9aApN(), psasN: _s9aPsasN() };
    return A;
  });
  appHook('afcsEngageWhy', (why, k) => {
    if (why || !acIs('s92')) return why;
    if (s92a.pg[1] === 'TEST' || s92a.pg[1] === 'BIT' || s92a.pg[2] === 'TEST' || s92a.pg[2] === 'BIT') return 'MSP TEST 쪽 — 비행 모드를 쓸 수 없습니다(CRUS 로)';
    const w = s92AfcsFdWhy(); if (w) return w;
    if (afcsIasNow() < S92A_VMIN && !s92AfcsSarOn()) return `${String(k).toUpperCase()} — ${S92A_VMIN} KIAS 이상에서 겁니다(Vmin · 그 아래에서는 RALT 만)`;
    return '';
  });
  appHook('afcsCas', out => (acIs('s92') ? s92AfcsCas() : out));
  // 토크 한계 — 컬렉티브 결합(ALT · VS · RALT · GS …)일 때 IAS ≥ Vy 이면 AFCS 가 거는 토크(꼬리로터 몫 포함 · 계기 토크)를 86% 에서 멈춘다
  //   (14b simFly — 손 레버는 막지 않는다 · 한 엔진(OEI)이면 엔진 한계가 따로 막는다) · 모자라면 상승이 느려지거나 고도가 조금 빠진다
  appHook('afcsTqLim', d => {
    if (!acIs('s92')) return d;
    const on = simEng !== 1 && afcsIasNow() >= simVyKt();
    s92a.tqLim = on && d > S92A_TQ_VY;
    return on ? Math.min(d, S92A_TQ_VY) : d;
  });
  // 트림 — 사이클릭 · 컬렉티브 트림이 꺼져 있으면 비퍼가 듣지 않는다 · 빠르기는 ATT · SAS 에 따라
  appHook('trimBlock', (why, dir) => {
    if (why || !acIs('s92')) return why;
    if (dir === 'coll') return s92AfcsTrim('trK') ? '' : 'TRIM COLL OFF — 컬렉티브 비퍼가 듣지 않습니다(AFCS 판 TRIM COLL)';
    return s92AfcsTrim('trC') ? '' : 'TRIM CYCLIC OFF — 사이클릭 트림이 듣지 않습니다(AFCS 판 TRIM CYCLIC)';
  });
  appHook('simTrimK', (k, dir) => {
    if (!acIs('s92')) return k;
    const T = s92AfcsAtt() ? S92A_TRIM.att : S92A_TRIM.sas;
    return (T[dir] || S92A_TRIM.base) / S92A_TRIM.base;
  });
  appHook('hdgTrimMs', ms => (acIs('s92') && s92AfcsAtt() ? Math.round(1000 / S92A_TRIM.att.hdg) : ms));

  // CAS — S-92 AFCS 메시지(23-afcs.js 의 흰수리 메시지 대신) · BIT 중에는 감춘다
  function s92AfcsCas() {
    if (s92a.bit || !pwrDc()) return [];
    const AMB = '#ffb000', out = [];
    [1, 2].forEach(n => { if (s92a.ap[n] || s92a.fcc[n] || s92a.sever[n]) out.push({ t: `AUTOPILOT ${n} FAIL`, c: AMB }); });
    [1, 2].forEach(n => { if (s92a.psas[n]) out.push({ t: `PSAS ${n} FAULT`, c: AMB }); });
    if (s92a.dgrd) out.push({ t: `${s92a.dgrd} DGRD`, c: AMB });
    const wow = _s9cT(() => fuelWow(), false);
    if (wow && (!s92AfcsToOk() || [1, 2].some(n => s92AfcsSasOn(n) && !s92AfcsPri(n)))) out.push({ t: 'CHECK AFCS MODE', c: AMB });
    return out;
  }

  // ── 박자(250ms) — 고장 잠금 · 다시 켜짐 · BIT · Vmin · SAR · VNAV ──
  function s92AfcsTick() {
    if (!acIs('s92')) return;
    const now = Date.now(), F = typeof s92f === 'object' ? s92f : {};
    [1, 2].forEach(n => {
      const lat = (k, fk, name) => { if (F[fk] && !s92a[k][n]) { _s9aDgrd(name); s92a[k][n] = true; _s9cToast(`${name} — AFCS 기능 저하`, 'warn', 2500); } };
      lat('fcc', 'fcc' + n, `FCC ${n} FAIL`); lat('ap', 'ap' + n + 'f', `AUTOPILOT ${n} FAIL`); lat('psas', 'psas' + n, `PSAS ${n} FAULT`); lat('msp', 'msp' + n, `MSP ${n} COMM`);
      if (s92a.boot[n] && s92a.boot[n] <= now) { s92a.boot[n] = 0; _s9cToast(`FCC ${n} 다시 켜짐`); }
    });
    if (s92a.bit) _s9aBitStep(now);
    if (s92a.accl && !s92a.accl.res && now - s92a.accl.t0 >= S92A_BIT_T.auto) {
      const still = _s9cT(() => fuelWow() && Math.abs(S.spd || 0) < 1 && Math.abs(S.vs || 0) < 50, false);
      s92a.accl.res = still ? 'GOOD' : 'BAD';
      _s9aMdc(`ACCL NULL ${s92a.accl.res}`);
      if (!still) s92a.dgrd = 'AFCS';
    }
    if (!_s9cT(() => fuelWow(), true) && ['TEST', 'BIT'].includes(s92a.pg[1] + '')) s92a.pg[1] = 'CRUS';
    if (!_s9cT(() => fuelWow(), true) && ['TEST', 'BIT'].includes(s92a.pg[2] + '')) s92a.pg[2] = 'CRUS';
    _s9aVmin(now);
    _s9aVnavStep(now); _s9aSarStep(); _s9aDclStep();
  }
  setInterval(() => { try { s92AfcsTick(); } catch (e) { _swallow(e); } }, 250);

  // Vmin — SIM 에서 50 KIAS 아래로 내려가면 RALT 말고는 푼다(SAR 모드는 그대로)
  function _s9aVmin(now) {
    if (!_s9cT(() => simModeOn, false) || s92AfcsSarOn() || afcsIasNow() >= S92A_VMIN) return;
    let did = false;
    const rel = (c, f) => { try { if (c()) { f(); did = true; } } catch (e) { _swallow(e); } };
    rel(() => navApOn, toggleNavAp); rel(() => navArmed, () => { navArmed = false; });
    rel(() => hdgSelOn, hdgRelease);
    rel(() => simIasOn, simIasRelease);
    rel(() => altArmed, () => { altArmed = false; });
    rel(() => altHoldOn, toggleAltHold); rel(() => vsModeOn, vsPush);
    rel(() => gsOn || gsArmed, toggleGs);
    if (!did) return;
    s92a.vnav = false; s92a.srch = false; s92a.vap = false;
    try { updateHoverBtns(); updateApInhibit(); } catch (e) { _swallow(e); }
    if (now - s92a._vminT > 4000) { s92a._vminT = now; _s9cToast(`${S92A_VMIN} KIAS 아래(Vmin) — RALT 말고는 FD 모드가 풀렸습니다`, 'warn', 2500); }
  }

  // ── AFCS 판 단추 ──
  function s92AfcsCplPush() {
    afcsCmd();
    if (s92AfcsCplLit()) {
      s92a.keep = _s9aSnap(); _s9aFlagsOff(); afcsReleaseAll(); s92a.cpl = false;
      _s9cToast('FD COUPLE 풀림 — 모드는 PFD 명령 막대로만(다시 누르면 결합)');
      try { appSpeak('Decouple'); } catch (e) { _swallow(e); }
    } else if (s92a.keep) {
      const w = s92AfcsFdWhy(); if (w) { _s9cToast(w, 'warn', 2500); return; }
      const K = s92a.keep; s92a.cpl = true; s92a.keep = null; _s9aRestore(K);
      _s9cToast('FD COUPLE — 다시 결합');
    } else { s92a.cpl = true; _s9cToast('FD COUPLE — 걸린 모드가 없습니다(MSP 로 모드를 고르면 결합)'); }
    _s9aSync();
  }
  function _s9aSnap() {
    return _s9cT(() => ({ ias: simModeOn ? simIasOn : false, alt: altHoldOn, vs: vsModeOn && !gaOn, altA: altArmed, hdg: hdgSelOn, nav: navApOn, navArm: navArmed, bc: navBcOn,
      gs: gsOn || gsArmed, crht: crhtOn && !hhtOn, selAlt, selVS, selHdg, selSpd, selCrht }), null);
  }
  function _s9aRestore(K) {
    if (!K) return;
    const T = f => { try { f(); } catch (e) { _swallow(e); } };
    if (K.ias) T(() => { if (!simIasOn) simIasToggle(); selSpd = K.selSpd; });
    if (K.nav) T(() => { navBcOn = !!K.bc; if (!navApOn) toggleNavAp(); });
    else if (K.navArm) T(() => { navArmed = true; });
    if (K.hdg && !K.nav) T(() => { selHdg = K.selHdg; hdgSelOn = true; rollApOn = true; bankTarget = 0; });
    if (K.alt) T(() => { if (!altHoldOn) toggleAltHold(); selAlt = K.selAlt; });
    if (K.vs) T(() => { if (!vsModeOn) vsPush(); selVS = K.selVS; if (K.altA) altArmed = true; });
    if (K.crht) T(() => { if (!crhtOn) toggleCrht(); selCrht = K.selCrht; });
    if (K.gs) T(() => { if (!gsOn && !gsArmed) toggleGs(); });
  }
  const _s9aSync = () => { try { updateHoverBtns(); updateApInhibit(); updateGaBtn(); } catch (e) { _swallow(e); } try { fcpsSync(); drawPFD(); } catch (e) { _swallow(e); } };
  function s92AfcsFdSelPush() {
    s92c.fdSel = s92FdSel() === '1' ? '2' : '1'; _s9cSave();
    const ok = _s9aMainOk(+s92c.fdSel);
    _s9cToast(`FD SELECT ${s92c.fdSel} — CFD 는 FCC ${s92c.fdSel} · 다른 쪽은 대기` + (ok ? '' : ` · FCC ${s92c.fdSel} 를 쓸 수 없음`), ok ? '' : 'warn', 2200);
  }
  function s92AfcsSasPush(n) { s92c['sas' + n] = s92AfcsSasOn(n) ? 'OFF' : 'ON'; _s9cSave(); _s9cToast(`SAS ${n} ${s92c['sas' + n]}` + (s92c['sas' + n] === 'ON' ? ` — 권한 ±${s92AfcsFccLost() ? 5 : 10}%` : '')); }
  function s92AfcsPriPush(n) {
    s92c['sas' + n + 'p'] = s92AfcsPri(n) ? 'SEC' : 'PRI'; _s9cSave();
    _s9cToast(s92AfcsPri(n) ? `SAS ${n} PRI — PSAS(레이트 자이로)` : `SAS ${n} SEC — SSAS(AP 컴퓨터 · AHRS) · SSAS 로는 이륙하지 않습니다`, s92AfcsPri(n) ? '' : 'warn', 2200);
  }
  function s92AfcsTrimPush(k) {
    s92c[k] = s92AfcsTrim(k) ? 'OFF' : 'ON'; _s9cSave();
    const nm = { trY: 'YAW', trC: 'CYCLIC', trK: 'COLL' }[k];
    _s9cToast(`TRIM ${nm} ${s92c[k]}` + (s92c[k] === 'OFF' ? (k === 'trK' ? ' — 컬렉티브 유지 · 비퍼 없음' : ' — ATT 가 풀립니다') : ''), s92c[k] === 'OFF' ? 'warn' : '');
  }
  function s92AfcsAttInfo() { const w = s92AfcsAttWhy(); _s9cToast(w ? `SAS — ${w}` : 'ATT — 자세 유지 · 협조선회 · 결합 비행 가능', w ? 'warn' : '', 2500); }
  // RESET — 누른 시간(ms) · 1초 DGRD 지움 · 5초 웜 리부트
  function s92AfcsReset(ms) {
    if (ms >= 5000) {
      const now = Date.now();
      [1, 2].forEach(n => {
        s92a.boot[n] = Math.max(s92a.boot[n], now + S92A_BOOT.warm);
        if (!s92f['psas' + n]) s92a.psas[n] = false;
        if (!s92f['msp' + n]) s92a.msp[n] = false;
      });
      s92a.dgrd = ''; s92a.mspFail = false; s92a.accl = null;
      _s9aMdc('WARM REBOOT (RESET 5 S)');
      _s9cToast('AFCS 웜 리부트 — FCC 잠김 코드 지움 · 전원 그대로 · MDC 기록은 남습니다', '', 2600);
      return 'WARM';
    }
    if (ms >= 1000) {
      if (!s92a.dgrd) { _s9cToast('AFCS RESET — 지울 DGRD 가 없습니다'); return 'NONE'; }
      const d = s92a.dgrd; s92a.dgrd = ''; _s9cToast(`${d} DGRD 지움`); return d;
    }
    _s9cToast('AFCS RESET — 1초 누르면 DGRD 지움 · 5초면 웜 리부트');
    return '';
  }
  // AP PWR RESET(오버헤드) — 콜드 리부트 · AUTOPILOT n FAIL · BIT 뒤 끊긴 FCC
  function s92AfcsApPwrReset(n) {
    s92a.boot[n] = Date.now() + S92A_BOOT.cold; s92a.sever[n] = false;
    s92a.ap[n] = false; s92f['ap' + n + 'f'] = false;
    if (!s92f['fcc' + n]) s92a.fcc[n] = false;
    if (!s92f['psas' + n]) s92a.psas[n] = false;
    if (!s92a.sever[1] && !s92a.sever[2] && s92a.bitRes !== 'FAIL') s92a.mspFail = false;
    _s9aMdc(`AP ${n} PWR RESET (COLD)`);
    _s9cToast(`AP ${n} POWER RESET — FCC ${n} 다시 켜는 중(${S92A_BOOT.cold / 1000}초)` + (s92f['fcc' + n] ? ' · FCC 고장은 그대로' : ''), s92f['fcc' + n] ? 'warn' : '', 2400);
  }

  // ── MSP ──
  function s92MspWhy(n) {
    if (!pwrDc()) return 'OFF';
    if (s92a.msp[n] || (!s92AfcsFccUp(1) && !s92AfcsFccUp(2) && !s92a.sever[1] && !s92a.sever[2])) return 'MODE SELECT PANEL INOP';
    if (s92a.mspFail) return 'MODE SELECT PANEL FAILED';
    if (s92AfcsAms() === '3.2' && String(n) !== s92FdSel()) return 'INACTIVE';
    return '';
  }
  const _s9aGs = () => _s9cT(() => s92GsKt(), 0);
  // 소프트키 — l 이름 · st() 상태('' · ARM · CAP · ON) · go(n) 누름 · vmin 50kt 아래면 걸지 않음 · fd FD 가 있어야
  const S92A_SK = {
    ALTP: { l: 'ALTP', st: () => (_s9cT(() => altArmed, false) ? 'ARM' : ''), go: () => s92AfcsAltp(), vmin: 1, fd: 1 },
    RALT: { l: 'RALT', st: () => (_s9aSarM(S92R_APP) && s92r.cch ? 'ARM' : _s9cT(() => crhtOn && !hhtOn, false) ? 'ON' : ''), go: () => crhtPush(), fd: 1 },
    RA: { l: 'RA', st: () => S92A_SK.RALT.st(), go: () => crhtPush(), fd: 1 },
    VS: { l: 'VS', st: () => (_s9cT(() => vsModeOn && !gaOn, false) ? 'ON' : ''), go: () => vsPush(), vmin: 1, fd: 1 },
    GA: { l: 'GA', st: () => (_s9cT(() => gaOn, false) ? 'ON' : ''), go: () => s92TransUp(), fd: 1 },
    NAV: { l: 'NAV', st: () => _s9aNavSt(() => navSrc === 'FMS'), go: () => { s92a.vap = false; navBcOn = false; navCplPush(); }, vmin: 1, fd: 1 },
    VNAV: { l: 'VNAV', st: () => (s92a.vnav ? (s92a.vnavPh === 'CAP' ? 'CAP' : 'ARM') : ''), go: () => s92AfcsVnav(), vmin: 1, fd: 1 },
    SAR: { l: 'SAR', st: () => (s92AfcsSarOn() || s92a.srch ? 'ON' : ''), pg: 'SAR' },
    // SAR 모드(63h-s92sar.js — RFM Supplement 04 Part 2) — 거는 조건은 그쪽이 따진다
    ATPT: { l: 'ATPT', st: () => (_s9aSarM(['ATPT']) ? 'ON' : ''), go: () => s92SarAtpt(), fd: 1 },
    SRCH: { l: 'SRCH', st: () => (s92a.srch ? 'ON' : ''), go: () => s92AfcsSrch(), vmin: 1, fd: 1 },
    APP1: { l: 'APP1', st: () => (_s9aSarM(['APP1', 'MOT']) ? 'ON' : ''), go: () => s92SarApp1(), fd: 1 },
    APP2: { l: 'APP2', st: () => (_s9aSarM(['APP2', 'ATPT']) ? 'ON' : ''), go: () => s92SarApp2(), fd: 1 },
    MOT: { l: 'MOT', st: () => (_s9aSarM(['MOT']) ? 'ON' : ''), go: () => s92SarMot(), fd: 1 },
    GAS: { l: 'GA', st: () => (_s9aSarM(['GA']) || _s9cT(() => gaOn, false) ? 'ON' : ''), go: () => s92SarGa(), fd: 1 },
    DPT: { l: 'DPT', st: () => (_s9aSarM(['DPT']) ? 'ON' : ''), go: () => s92SarDpt(), fd: 1 },
    VHLD: { l: 'VHLD', st: () => (_s9aSarM(S92R_HVR) ? 'ON' : ''), go: () => s92SarVhld(), fd: 1 },
    PHLD: { l: 'PHLD', st: () => (_s9aSarM(['PHLD']) ? 'ON' : s92r.phArm ? 'ARM' : ''), go: () => s92SarPhld(), fd: 1 },
    CHOV: { l: 'CHOV', st: () => (_s9aSarM(['CHOV']) ? 'ON' : ''), go: () => s92SarChov(), fd: 1 },
    ILS: { l: 'ILS', st: () => _s9aNavSt(() => navSrc !== 'FMS' && !navBcOn && !s92a.vap), pg: 'ILS', go: () => { if (!s92AfcsFcc111()) _s9aIlsAuto(); } },
    BC: { l: 'BC', st: () => _s9aNavSt(() => navBcOn), pg: 'BC' },
    VAP: { l: 'VAP', st: () => _s9aNavSt(() => s92a.vap), pg: 'VAP' },
    LOC: { l: 'LOC', st: () => S92A_SK.ILS.st(), go: () => s92AfcsLoc(), vmin: 1, fd: 1 },
    GS: { l: 'GS', st: () => (_s9cT(() => gsOn, false) ? 'CAP' : _s9cT(() => gsArmed, false) ? 'ARM' : ''), go: () => toggleGs(), vmin: 1, fd: 1 },
    DCL: { l: 'DCL', st: () => (s92a.dcl === 'CAP' ? 'CAP' : s92a.dcl ? 'ARM' : ''), go: () => s92AfcsDcl(), fd: 1 },
    BCM: { l: 'BC', st: () => S92A_SK.BC.st(), go: () => s92AfcsBc(), vmin: 1, fd: 1 },
    VAPM: { l: 'VAP', st: () => S92A_SK.VAP.st(), go: () => s92AfcsVap(), vmin: 1, fd: 1 },
    RTN: { l: 'RTN', st: () => '', back: 1 },
    ACCL: { l: 'ACCL\nNULL', st: () => (s92a.accl && !s92a.accl.res ? 'ON' : ''), go: () => s92AfcsAccl() },
    PFLT: { l: 'PFLT\nBIT', st: () => (s92a.bit && s92a.bit.kind === 'PFLT' ? 'ON' : ''), hold: 1 },
    MAIN: { l: 'MAIN\nBIT', st: () => (s92a.bit && s92a.bit.kind === 'MAIN' ? 'ON' : ''), go: () => s92AfcsBitStart('MAIN') },
    END: { l: 'END\nBIT', st: () => '', go: () => _s9aBitEnd('ABORT') },
    CONT: { l: 'CONT\nTEST', st: () => '', go: () => _s9aBitCont() },
    RPT: { l: 'RPT\nTEST', st: () => '', go: () => { if (s92a.bit) { s92a.bit.t0 = Date.now(); s92a.bit.late = false; } } },
  };
  const _s9aSarM = L => _s9cT(() => L.includes(s92r.m), false);
  function _s9aNavSt(f) {
    if (!_s9cT(f, false)) return '';
    return _s9cT(() => navApOn, false) ? 'CAP' : _s9cT(() => navArmed, false) ? 'ARM' : '';
  }
  // 소프트키 누름 · 놓음(n MSP 1 · 2 · row 'T' · 'B' · i 0~3) — PFLT BIT 는 0.5~2초 눌렀다 놓을 때
  function s92MspPress(n, row, i, t = Date.now()) {
    s92a.kDown = { n, row, i, t };
    const k = _s9aKeyAt(n, row, i); if (!k) return;
    const K = S92A_SK[k]; if (K.hold) return;   // 놓을 때 본다
    _s9aSoft(n, k);
  }
  function s92MspRelease(n, row, i, t = Date.now()) {
    const d = s92a.kDown; s92a.kDown = null;
    const k = _s9aKeyAt(n, row, i); if (!k || !S92A_SK[k].hold || !d || d.n !== n || d.row !== row || d.i !== i) return;
    const ms = t - d.t;
    if (ms < 500 || ms > 2000) { _s9cToast(`PFLT BIT — 0.5~2초 눌렀다 놓으십시오(${(ms / 1000).toFixed(1)}초)`, 'warn', 2200); return; }
    if (_s9aMspOk(n)) s92AfcsBitStart('PFLT');
  }
  const _s9aKeyAt = (n, row, i) => { const P = S92A_PG[s92a.pg[n]] || S92A_PG.CRUS; return (row === 'T' ? P.t : P.b)[i] || ''; };
  function _s9aMspOk(n) {
    const w = s92MspWhy(n);
    if (!w) return true;
    _s9cToast(w === 'OFF' ? 'MSP — 전원 없음' : w === 'INACTIVE' ? `MSP ${n} INACTIVE — AMS 3.2 는 FD SELECT 쪽(${s92FdSel()}) MSP 만 씁니다` : `MSP ${n} — ${w}`, 'warn', 2400);
    return false;
  }
  function _s9aSoft(n, k) {
    if (!_s9aMspOk(n)) return;
    const K = S92A_SK[k], on = !!K.st();
    if (K.back) { s92a.pg[n] = (S92A_PG[s92a.pg[n]] || {}).up || 'CRUS'; return; }
    if (K.pg && !K.go) { s92a.pg[n] = K.pg === 'SAR' ? _s9cT(() => s92SarPage(), 'SAR') : K.pg; return; }
    if (K.pg) s92a.pg[n] = K.pg;
    if (!on && K.fd) {   // 거는 쪽만 따진다(풀기는 언제나)
      const w = s92AfcsFdWhy(); if (w) { _s9cToast(w, 'warn', 2500); return; }
      if (K.vmin && afcsIasNow() < S92A_VMIN && !s92AfcsSarOn()) { _s9cToast(`${K.l} — ${S92A_VMIN} KIAS 이상에서 겁니다(Vmin · 그 아래에서는 RALT 만)`, 'warn', 2500); return; }
    }
    if (K.fd) { s92a.cpl = true; s92a.keep = null; afcsCmd(); }
    try { K.go(n); } catch (e) { _swallow(e); }
    _s9aSync();
  }
  // 하드키 — IAS · ALT · HDG · SBY · CRUS · APP · TEST · BRT · DIM
  function s92MspHard(n, k) {
    if (k === 'BRT' || k === 'DIM') { s92a.brt[n] = clamp(s92a.brt[n] + (k === 'BRT' ? 0.15 : -0.15), 0.3, 1); return; }
    if (!_s9aMspOk(n)) return;
    const test = s92a.pg[n] === 'TEST' || s92a.pg[n] === 'BIT';
    if (k === 'CRUS') { if (s92a.bit) _s9aBitEnd('ABORT'); s92a.pg[n] = 'CRUS'; return; }
    if (k === 'APP') {
      if (s92a.bit) { _s9cToast('BIT 중 — CRUS 로 끝내십시오', 'warn'); return; }
      if (!s92AfcsFcc111()) { s92a.pg[n] = 'APP'; return; }
      const src = _s9cT(() => navSrc, 'FMS'), R = _s9cT(() => navRadios[src], null);
      s92a.pg[n] = src !== 'FMS' && R && !R.loc ? 'VAP' : src !== 'FMS' ? 'ILS' : 'APP';   // −111 — 항법 소스대로 곧장(LOC → ILS · VOR → VAP)
      return;
    }
    if (k === 'TEST') {
      if (!_s9cT(() => fuelWow(), false)) { _s9cToast('AFCS TEST — 땅(WOW)에서만', 'warn'); return; }
      s92a.pg[n] = s92a.bit ? 'BIT' : 'TEST'; return;
    }
    if (k === 'SBY') {
      _s9aFlagsOff(); afcsReleaseAll(); s92a.cpl = true; s92a.keep = null;
      _s9cToast('SBY — FD 모드 모두 풀림 · DECOUPLE');
      try { appSpeak('Decouple'); } catch (e) { _swallow(e); }
      _s9aSync(); return;
    }
    if (test) { _s9cToast('MSP TEST 쪽 — 비행 모드를 쓸 수 없습니다(CRUS 로)', 'warn'); return; }
    const on = k === 'IAS' ? _s9cT(() => iasModeOn(), false) : k === 'ALT' ? _s9cT(() => altHoldOn, false) : _s9cT(() => hdgSelOn, false);
    if (!on) { s92a.cpl = true; s92a.keep = null; }
    if (k === 'IAS') fcpSync('ias');
    else if (k === 'ALT') { s92a.vnav = false; toggleAltHold(); }
    else if (k === 'HDG') fcpSync('hdg');
    _s9aSync();
  }
  // 하드키 등(초록 ON) — 그 모드가 결합해 몰 때
  function s92MspHardLit(k) {
    if (!s92AfcsCplLit()) return false;
    return k === 'IAS' ? _s9cT(() => iasModeOn() && simModeOn, false) : k === 'ALT' ? _s9cT(() => altHoldOn, false) : k === 'HDG' ? _s9cT(() => hdgSelOn, false) : false;
  }

  // ── 모드 ──
  function s92AfcsAltp() {
    if (_s9cT(() => altArmed, false)) { altArmed = false; _s9cToast('ALTP 무장 풀림'); return; }
    const d = altaSelGet() - altInd(), vs = _s9cT(() => S.vs, 0) || 0, same = Math.sign(vs) === Math.sign(d);
    const r = s92AfcsAms() === '3.2' || !same ? 500 : clamp(Math.round(Math.max(500, Math.abs(vs)) / 50) * 50, 500, 3000);
    selVS = Math.sign(d || 1) * r; s92a.vnav = false;
    altaPush();
    if (_s9cT(() => altArmed, false)) _s9cToast(`ALTP ${altaSelGet()}ft 무장 — VS ${selVS > 0 ? '+' : ''}${selVS}fpm(AMS ${s92AfcsAms()})`);
  }
  function s92AfcsVnav() {
    if (s92a.vnav) { s92a.vnav = false; _s9cToast('VNAV 풀림'); return; }
    if (_s9cT(() => S.awp < 0 || !S.wps[S.awp], true)) { _s9cToast('VNAV — FMS 활성 지점이 없습니다', 'warn'); return; }
    vnavActive = true; s92a.vnav = true; s92a.vnavPh = 'ARM'; s92a.vnavT = Date.now();
    if (!altHoldOn && !vsModeOn) toggleAltHold();
    _s9cToast('VNAV — FMS 수직 경로(강하점까지는 지금 고도)');
  }
  function _s9aVnavStep(now) {
    if (!s92a.vnav) return;
    const off = why => { s92a.vnav = false; s92a.vnavPh = ''; if (why) _s9cToast(`VNAV 풀림 — ${why}`, 'warn'); };
    if (now - s92a.vnavT > 1500 && !_s9cT(() => altHoldOn || vsModeOn, false)) return off('');
    const v = _s9cT(() => vnavCalc(), null);
    if (!v || v.err) return off((v && v.err) || 'FMS 경로 없음');
    try {
      if (v.sat || v.todDist > 0 || Math.abs(S.alt - v.tgtAlt) < 100) {    // 강하점 전 · 목표 고도 — 수평
        if (!altHoldOn) { toggleAltHold(); if (Math.abs(S.alt - v.tgtAlt) < 100) selAlt = Math.round(v.tgtAlt); }
        s92a.vnavPh = v.todDist > 0 && !v.sat ? 'ARM' : 'CAP';
        return;
      }
      s92a.vnavPh = 'CAP';
      selVS = clamp(Math.round((v.vs - v.dev * 3) / 50) * 50, -2000, 2000);
      if (!vsModeOn) vsPush();
    } catch (e) { _swallow(e); }
  }
  function s92AfcsLoc() {
    if (_s9cT(() => (navApOn || navArmed) && navSrc !== 'FMS' && !navBcOn && !s92a.vap, false)) { if (navApOn) toggleNavAp(); else navArmed = false; return; }
    s92a.vap = false; navBcOn = false;
    if (navSrc === 'FMS') setNavSrc('NAV1');
    if (!navApOn && !navArmed) navCplPush();
  }
  function _s9aIlsAuto() {   // −111 전 FCC — ILS 를 누르면 LOC · GS(· 3-cue 면 DCL)를 저절로 무장
    const w = s92AfcsFdWhy(); if (w) return;
    s92a.cpl = true; s92a.keep = null;
    s92AfcsLoc();
    if (!gsOn && !gsArmed) toggleGs();
    if (_s9aCue3()) s92a.dcl = s92a.dcl || 'ARM';
  }
  function s92AfcsBc() {
    if (navBcOn) { navBcOn = false; if (navApOn) toggleNavAp(); else navArmed = false; return; }
    // 백코스는 LOC 에만 있다 — VOR 은 CRS 를 가려는 방향으로 맞추면 되므로 BC 를 받지 않는다(팬더 · CN-235 와 같게)
    const R = _s9cT(() => navRadios[navSrc === 'FMS' ? 'NAV1' : navSrc], null);
    if (!(R && R.loc)) { _s9cToast('BC — LOC 주파수일 때만 겁니다(VOR 은 CRS 를 가려는 방향으로 맞추고 VAP)', 'warn', 2500); return; }
    s92a.vap = false; if (navSrc === 'FMS') setNavSrc('NAV1');
    if (gsOn || gsArmed) toggleGs();
    if (!navApOn && !navArmed) navCplPush();
    navBcOn = true;
  }
  function s92AfcsVap() {
    if (s92a.vap) { s92a.vap = false; if (navApOn) toggleNavAp(); else navArmed = false; return; }
    navBcOn = false; if (navSrc === 'FMS') setNavSrc('NAV1');
    if (!navApOn && !navArmed) navCplPush();
    s92a.vap = true;
  }
  // 3-cue — 수직 모드가 컬렉티브에(SIM 의 simAfcsVert · IAS 가 피치를 잡는다)
  const _s9aCue3 = () => _s9cT(() => (simModeOn ? simIasOn : iasModeOn()), false);
  function s92AfcsDcl() {
    if (s92a.dcl) { s92a.dcl = null; _s9cToast('DCL 풀림'); return; }
    if (!_s9aCue3()) { _s9cToast('DCL — 3-CUE(IAS 결합 · 수직 모드가 컬렉티브)에서만 겁니다', 'warn', 2500); return; }
    s92a.dcl = 'ARM'; _s9cToast('DCL 무장 — 강하선 끝에서 60 KIAS 로 줄이고 50ft AGL 을 잡습니다');
  }
  function _s9aDclStep() {
    const D = s92a.dcl; if (!D) return;
    try {
      if (D === 'CAP') { if (!crhtOn) s92a.dcl = null; return; }
      if (!gsOn && !gsArmed && D === 'ARM') { s92a.dcl = null; return; }
      if (gsOn && radarAltFt() < 400) { s92a.dcl = 'DEC'; if (simIasOn) selSpd = Math.min(selSpd, 60); }
      if (s92a.dcl === 'DEC' && radarAltFt() <= 60) {
        gsOn = false; gsArmed = false; gsAutoLatch(); updateGsBtn();
        if (!crhtOn) toggleCrht();
        selCrht = 50; s92a.dcl = 'CAP';
        _s9cToast('DCL — 50ft AGL 잡음');
      }
    } catch (e) { _swallow(e); }
  }
  // SAR — SRCH(FMS 경로 + RALT) · ATPT(FMS · 표시 지점으로 가서 호버) · MOT(표시 · 바람 따라 · 돌아와 바람 안고 호버)
  function s92AfcsSrch() {
    if (s92a.srch) { s92a.srch = false; if (navApOn) toggleNavAp(); else navArmed = false; _s9cToast('SRCH 풀림'); return; }
    if (navSrc !== 'FMS') setNavSrc('FMS');
    if (!navApOn && !navArmed) navCplPush();
    if (!crhtOn) crhtPush();
    s92a.srch = true; _s9cToast(`SRCH — FMS 수색 경로 · RALT ${_s9cT(() => selCrht, 0)}ft`);
  }
  function _s9aSarStep() {
    if (s92a.srch && !_s9cT(() => navApOn || navArmed, false)) s92a.srch = false;
  }
  // ── TEST — ACCL NULL · PFLT BIT · MAIN BIT ──
  function s92AfcsAccl() {
    if (!_s9cT(() => fuelWow(), false)) { _s9cToast('ACCL NULL — 땅(WOW)에서만', 'warn'); return; }
    s92a.accl = { t0: Date.now(), res: null };
    _s9cToast('ACCL NULL — 가속도계 영점(3초 · 움직이지 마십시오)');
  }
  function s92AfcsBitWhy() {
    if (!_s9cT(() => fuelWow(), false)) return 'WOW(땅)에서만';
    if (_s9aSw('gndPump', 'OFF') !== 'ON') return '유압 GND PUMP 를 ON 으로';
    if (!_s9cT(() => elecState().ac, false)) return 'AC 전원이 있어야 합니다';
    if (_s9aSw('rotBrk', 'OFF') !== 'ON') return 'ROTOR BRAKE 를 ON 으로';
    if (s92AfcsFccLost()) return 'FCC 1 · 2 가 모두 켜져 있어야 합니다(AP PWR RESET)';
    return '';
  }
  function s92AfcsBitStart(kind) {
    if (s92a.bit) { _s9cToast('BIT 중 — END BIT 로 끝냅니다', 'warn'); return false; }
    const w = s92AfcsBitWhy(); if (w) { _s9cToast(`${kind} BIT — ${w}`, 'warn', 2600); return false; }
    _s9aFlagsOff(); afcsReleaseAll();
    s92a.bit = { kind, i: 0, t0: Date.now(), late: false, fail: 0 }; s92a.bitRes = '';
    s92a.pg[1] = s92a.pg[1] === 'TEST' ? 'BIT' : s92a.pg[1]; s92a.pg[2] = s92a.pg[2] === 'TEST' ? 'BIT' : s92a.pg[2];
    _s9cToast(`${kind} BIT 시작 — 손을 떼고 MSP 안내를 따르십시오(주의 메시지는 감춥니다)`, '', 2600);
    return true;
  }
  const _s9aBitList = B => (B.kind === 'MAIN' ? S92A_MAIN : S92A_PFLT);
  function _s9aBitNext(ok = true) { const B = s92a.bit; if (!B) return; if (!ok) B.fail++; B.i++; B.t0 = Date.now(); B.late = false; }
  function _s9aBitStep(now) {
    const B = s92a.bit, st = _s9aBitList(B)[B.i];
    if (!st) return _s9aBitEnd(B.fail ? 'FAIL' : 'PASS');
    if (!_s9cT(() => fuelWow(), true)) return _s9aBitEnd('ABORT');
    if (st[1] === null) { if (now - B.t0 >= S92A_BIT_T.auto) _s9aBitNext(); return; }
    if (!B.late && st[1]()) { _s9aBitNext(); return; }       // 10초 안에 시킨 대로 — 저절로 다음
    if (now - B.t0 > S92A_BIT_T.resp) B.late = true;          // 넘으면 CONT TEST 를 기다린다
  }
  function _s9aBitCont() {
    const B = s92a.bit; if (!B) return;
    const st = _s9aBitList(B)[B.i];
    _s9aBitNext(!st || st[1] === null || st[1]());
  }
  function _s9aBitEnd(res) {
    const B = s92a.bit; if (!B) return;
    s92a.bit = null; s92a.bitRes = res;
    s92a.sever[1] = true; s92a.sever[2] = true;              // BIT 뒤에는 두 FCC 가 끊긴다(AP PWR RESET 까지)
    if (res === 'FAIL') s92a.mspFail = true; else if (res === 'PASS') s92a.mspFail = false;
    [1, 2].forEach(n => { if (s92a.pg[n] === 'BIT') s92a.pg[n] = 'TEST'; });
    _s9aMdc(`${B.kind} BIT ${res}`);
    _s9cToast(`${B.kind} BIT ${res === 'PASS' ? '통과' : res === 'FAIL' ? '실패 — MODE SELECT PANEL FAILED' : '끝냄'} · FCC 1 · 2 끊김 — AP PWR RESET 1 · 2 로 다시 켜십시오`, res === 'PASS' ? '' : 'warn', 3200);
  }

  // ── MSP 화면 — 보이는 것(값이 바뀔 때만 다시 그린다 · 63f _s9Disp html) ──
  function s92MspView(n) {
    const why = s92MspWhy(n);
    if (why === 'OFF') return { off: 1 };
    const pg = S92A_PG[s92a.pg[n]] ? s92a.pg[n] : 'CRUS', P = S92A_PG[pg];
    const v = { pg, lbl: _s9cT(() => s92SarPgLbl(pg), pg), brt: s92a.brt[n], t: [], b: [], msg: [] };
    if (why) {
      v.msg.push([why === 'INACTIVE' ? `#${n} MSP INACTIVE` : why, why === 'INACTIVE' ? 'amb' : 'red']);
      if (why === 'INACTIVE') v.msg.push([`AMS 3.2 · FD SEL ${s92FdSel()}`, 'wht']);
      return v;
    }
    const sk = k => (k ? [S92A_SK[k].l, _s9cT(S92A_SK[k].st, '') || ''] : null);
    v.t = P.t.map(sk); v.b = P.b.map(sk);
    const o = 3 - n; if (s92a.msp[o]) v.msg.push([`#${o} MSP INACTIVE`, 'amb']);
    if (pg === 'BIT' && s92a.bit) {
      const B = s92a.bit, st = _s9aBitList(B)[B.i];
      if (st) { v.msg.push([st[0][0], 'wht'], [st[0][1], B.late ? 'amb' : 'cyn']); if (B.late) v.msg.push(['NO RESPONSE — CONT TEST', 'amb']); }
    } else if (pg === 'TEST') {
      if (s92a.accl) v.msg.push([`ACCL NULL ${s92a.accl.res || 'IN PROG'}`, s92a.accl.res === 'GOOD' ? 'grn' : s92a.accl.res === 'BAD' ? 'amb' : 'wht']);
      if (s92a.bitRes) v.msg.push([`BIT ${s92a.bitRes}`, s92a.bitRes === 'PASS' ? 'grn' : 'amb']);
    }
    if (!s92a.bit && (s92a.sever[1] || s92a.sever[2])) v.msg.push(['FCC SEVERED', 'amb'], ['AP PWR RESET', 'wht']);
    else if (s92a.dgrd && v.msg.length < 2) v.msg.push([`${s92a.dgrd} DGRD`, 'amb']);
    const sm = _s9cT(() => s92SarMsg(), []);
    if (sm.length) sm.slice(0, Math.max(0, 3 - v.msg.length)).forEach(q => v.msg.push(q));
    else if (_s9cT(() => s92HovOn(), false) && v.msg.length < 2) v.msg.push([_s9aGs() < 2 ? 'PHLD' : 'VHLD', 'grn']);
    return v;
  }
  const S92A_COL = { wht: '#eef1f3', grn: '#4dff7a', amb: '#ffb21e', red: '#ff3b30', cyn: '#43d8ff' };
  // 화면 그림 — x, y, w, h 는 표시창(63f _s9Afcs — 336 + ox, 116, 104, 57) · 소프트키 가운데는 [364, 385, 405, 426] + ox
  function s92MspSvg(v, x, y, w, h) {
    if (!v || v.off) return '';
    const ox = x - 336, X = [364, 385, 405, 426].map(q => q + ox), C = S92A_COL, T = _s9Txt, o = [];
    o.push(_s9Vert(342 + ox, y + h / 2, v.lbl || v.pg, { fs: (v.lbl || v.pg).length > 5 ? 3.2 : 4, lh: (v.lbl || v.pg).length > 5 ? 3.4 : 4.2, col: C.wht }));
    const cell = (q, i, top) => {
      if (!q) return;
      const [l, st] = q, on = st === 'CAP' || st === 'ON', lines = l.split('\n');
      lines.forEach((s, j) => o.push(T(X[i], top ? y + 7.5 + j * 4.6 : y + h - 3.2 - (lines.length - 1 - j) * 4.6, s, { fs: lines.length > 1 ? 3.9 : 4.8, col: on ? C.grn : C.wht })));
      if (st) o.push(T(X[i], top ? y + 8.6 + lines.length * 4.6 : y + h - 4.2 - lines.length * 4.6, st, { fs: 3.4, col: on ? C.grn : C.wht }));
    };
    v.t.forEach((q, i) => cell(q, i, true)); v.b.forEach((q, i) => cell(q, i, false));
    const my = y + h / 2 - (v.msg.length - 1) * 2.6;
    v.msg.slice(0, 3).forEach(([s, c], i) => o.push(T(x + w / 2 + 4, my + 1.4 + i * 5.2, s, { fs: 3.7, col: C[c] || C.wht })));
    return `<g opacity="${v.brt}">${o.join('')}</g>`;
  }

  // ── PFD FMA(63c _s92pFma) · 명령 막대 ──
  function s92AfcsFma() {
    if (!pwrDc()) return null;
    const K = s92a.cpl ? null : s92a.keep, sel = s92FdSel(), cpl = s92AfcsCplLit(), V = _s9cT;
    const ias = K ? K.ias : V(() => (simModeOn ? simIasOn : iasNsOn), false);
    const nav = K ? K.nav : V(() => navApOn, false), hdg = K ? K.hdg : V(() => hdgSelOn, false);
    const src = V(() => navSrc, 'FMS'), bc = K ? K.bc : V(() => navBcOn, false);
    const lat = nm => (nm ? (src === 'FMS' ? 'NAV' : bc ? 'BC' : s92a.vap ? 'VAP' : 'LOC') : '');
    const ga = !K && V(() => gaOn, false), td = !K && V(() => tdOn, false), hov = !K && V(() => s92HovOn(), false);
    const alt = K ? K.alt : V(() => altHoldOn, false), vs = K ? K.vs : V(() => vsModeOn && !gaOn, false), crht = K ? K.crht : V(() => crhtOn && !hhtOn, false);
    const gs = K ? K.gs : V(() => gsOn, false);
    const vert = ga ? (V(() => S.spd, 0) < 65 ? 'DPT' : 'GA') : td ? 'APP2' : hov ? (_s9aGs() < 2 ? 'PHLD' : 'VHLD') : gs ? 'GS' : s92a.vnav && s92a.vnavPh === 'CAP' ? 'VNAV' : alt ? 'ALT' : vs ? 'VS' : crht ? 'RALT' : '';
    const cue3 = vert && (V(() => simModeOn, false) ? V(() => simAfcsVert(), false) : ias);
    const sar = s92a.srch ? 'SRCH' : V(() => s92sar.rtn, false) ? 'RTN' : '';
    return {
      fd: cpl ? `FD${sel} CPL` : `FD ${sel}`, cpl, white: !!K,
      P: cue3 || !vert ? (ias && !ga && !hov ? 'IAS' : '') : vert,
      R: sar && (hdg || nav) ? sar : nav ? lat(true) : hdg ? 'HDG' : hov ? 'HOVR' : '',
      Ra: !nav && V(() => navArmed, false) ? lat(true) : '',
      C: cue3 ? vert : '', Ca: V(() => altArmed, false) ? 'ALTP' : V(() => gsArmed, false) ? 'GS' : s92a.dcl && s92a.dcl !== 'CAP' ? 'DCL' : s92a.vnav && s92a.vnavPh === 'ARM' ? 'VNAV' : '',
      cue: vert ? (cue3 ? '3 CUE' : '2 CUE') : '',
      att: s92AfcsAtt() ? 'ATT' : 'SAS', S: '',
      ...(K ? null : V(() => s92SarFma(), null)),   // SAR 모드(63h) — P · R · C · S 를 덮는다
    };
  }
  // 비행지시 명령 막대(°) — 롤 · 피치 명령과 지금 자세의 차(결합이면 AP 가 몰아 가운데 · 풀렸으면 조종사가 따른다)
  function s92AfcsFdCmd() {
    if (!pwrDc()) return null;
    const K = s92a.cpl ? null : s92a.keep, V = _s9cT;
    const hdg = K ? K.hdg : V(() => hdgSelOn, false), nav = K ? K.nav : V(() => navApOn, false);
    const ias = K ? K.ias : V(() => simModeOn && simIasOn, false), alt = K ? K.alt : V(() => altHoldOn, false), vs = K ? K.vs : V(() => vsModeOn, false);
    if (!hdg && !nav && !ias && !alt && !vs) return null;
    const bnk = V(() => S.bnk, 0);
    const sh = K ? K.selHdg : V(() => selHdg, 0);
    const r = hdg && !nav ? clamp(clamp(normAS(sh - V(() => S.hdg, 0)), -20, 20) - bnk, -25, 25) : nav ? clamp(-bnk * 0.5, -25, 25) : 0;
    const p = ias ? clamp((V(() => S.spd, 0) - (K ? K.selSpd : V(() => selSpd, 0))) * 0.4, -8, 8)
      : alt ? clamp(((K ? K.selAlt : V(() => selAlt, 0)) - V(() => altInd(), 0)) / 60, -8, 8)
      : vs ? clamp(((K ? K.selVS : V(() => selVS, 0)) - V(() => S.vs, 0)) / 250, -8, 8) : 0;
    return { r, p };
  }

  // ── MFD UTIL ▸ AFCS(63e) — 고장 넣기 · 지금 상태 ──
  const S92A_FAIL = [['ap1f', 'AP 1'], ['ap2f', 'AP 2'], ['psas1', 'PSAS 1'], ['psas2', 'PSAS 2'], ['fcc1', 'FCC 1'], ['fcc2', 'FCC 2']];
  const S92A_FAIL_R = [['msp1', 'MSP 1'], ['msp2', 'MSP 2']];
  function s92AfcsFailClear() { [...S92A_FAIL, ...S92A_FAIL_R].forEach(([k]) => s92FailSet(k, false)); }
  function s92AfcsFailDraw(g) {
    _s92mTitle(g, 'AFCS FAILURES (TRAINING)', 'AFCS');
    const F = typeof s92f === 'object' ? s92f : {}, Y = S92P_C.yel, G = S92P_C.grn, W = S92P_C.wht;
    const st = k => { const n = +k.replace(/\D/g, ''); return k.startsWith('fcc') ? s92AfcsFccUp(n) : k.startsWith('psas') ? !s92a.psas[n] : k.startsWith('ap') ? !s92a.ap[n] && !s92a.sever[n] : !s92a.msp[n]; };
    [...S92A_FAIL, ...S92A_FAIL_R].forEach(([k, l], i) => {
      const y = 124 + i * 44;
      _s92mT(g, l, 130, y, 21); _s92mT(g, F[k] ? 'FAILED' : 'NORMAL', 330, y, 21, F[k] ? Y : G, 'center');
      _s92mT(g, st(k) ? 'UP' : 'LATCHED', 540, y, 18, st(k) ? G : Y, 'right');
    });
    const L = (a, b, y, c = W) => { _s92mT(g, a, 130, y, 18); _s92mT(g, b, 540, y, 18, c, 'right'); };
    L('ATT / SAS', s92AfcsAtt() ? 'ATT' : 'SAS', 500, s92AfcsAtt() ? G : Y);
    L('AP / PSAS', `${_s9aApN()} AP · ${_s9aPsasN()} PSAS`, 530);
    L('AFCS VNE', s92AfcsVne() ? `${s92AfcsVne()} KIAS` : '—', 560, s92AfcsVne() ? Y : G);
    L('SAS AUTHORITY', `±${s92AfcsFccLost() ? 5 : 10}%`, 590);
    _s92mT(g, 'LATCHED — AP PWR RESET(COLD) · RESET 5 S(WARM)', 300, 640, 15, S92P_C.cyn, 'center');
    const m = s92a.mdc.slice(-2).map(r => r.t).join(' · ');
    if (m) _s92mT(g, 'MDC ' + m, 300, 670, 14, W, 'center');
  }
  try { appRegister({ s92AfcsCplPush, s92AfcsReset, s92AfcsApPwrReset }); } catch (e) { _swallow(e); }
  Object.assign(self, { S92A_PFLT, s92a, s92AfcsSasOn, s92AfcsPri, s92AfcsTrim, s92AfcsAms, s92AfcsFcc111, s92AfcsFccUp, s92AfcsFccLost, s92AfcsSasUp, s92AfcsApUp, s92AfcsAttWhy, s92AfcsAtt, s92AfcsFdWhy, s92AfcsCplLit, s92AfcsVne, s92AfcsToOk, s92AfcsTick, s92AfcsCplPush, _s9aSync, s92AfcsFdSelPush, s92AfcsSasPush, s92AfcsPriPush, s92AfcsTrimPush, s92AfcsAttInfo, s92AfcsReset, s92AfcsApPwrReset, s92MspWhy, s92MspPress, s92MspRelease, s92MspHard, s92MspHardLit, s92AfcsAltp, s92AfcsBitWhy, s92MspView, s92MspSvg, s92AfcsFma, s92AfcsFdCmd, S92A_FAIL, S92A_FAIL_R, s92AfcsFailClear, s92AfcsFailDraw });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
