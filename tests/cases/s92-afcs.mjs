// S-92A AFCS 조종 패널 · 모드 선택 패널(MSP) — js/63g-s92afcs.js
//   ATT/SAS 조건 · AFCS Vne · 고장 잠금 · RESET 1초/5초 · AP PWR RESET · FD COUPLE · Vmin 50 KIAS · MSP 쪽 나무(CRUS · SAR · APP · ILS · TEST · BIT) ·
//   AMS 3.2 · FCC −111 · ALTP VS · PFLT BIT(0.5~2초 · 조건 · 차례 · 무응답 · 끊김) · ACCL NULL · 트림 빠르기 · MFD UTIL ▸ AFCS · 페디스털 MSP 화면
//   (값은 모두 지어낸 연습 값)
import { appStarted } from '../lib/env.mjs';
export const name = 'S-92 AFCS · MSP';
export const ac = 's92';

export async function run(page, t) {
  const errs = [];
  page.on('pageerror', e => errs.push(String(e && e.message || e)));
  await page.waitForFunction(() => typeof s92a === 'object' && typeof s92MspView === 'function' && typeof drawPFD === 'function', null, { timeout: 20000 });
  await appStarted(page);
  // 처음 상태 — 공중 1500ft · 120kt · 스위치 모두 ON/PRI · 고장 없음 · CRUS 쪽
  const reset = () => page.evaluate(() => {
    ['sas1', 'sas2', 'trY', 'trC', 'trK'].forEach(k => { s92c[k] = 'ON'; }); s92c.sas1p = 'PRI'; s92c.sas2p = 'PRI'; s92c.fdSel = '2';
    ovhdSet('ap1', 'OUT'); ovhdSet('ap2', 'OUT');
    Object.assign(s92a, { cpl: true, keep: null, sever: { 1: false, 2: false }, boot: { 1: 0, 2: 0 }, fcc: { 1: false, 2: false }, ap: { 1: false, 2: false },
      psas: { 1: false, 2: false }, msp: { 1: false, 2: false }, mspFail: false, dgrd: '', bit: null, bitRes: '', accl: null, pg: { 1: 'CRUS', 2: 'CRUS' } });
    s92AfcsFailClear(); afcsReleaseAll(); s92m.cfg.ams = '5.1'; s92m.cfg.fcc111 = true;
    S.alt = radarGroundFt() + 1500; S.spd = 120; S.vs = 0; S.running = true;
    s92AfcsTick();
  });

  // ── 1 ATT / SAS — AP ≥1 · SAS 1 · 2 ON · PRI ≥1 · TRIM CYCLIC · YAW ──
  await reset();
  const A = await page.evaluate(() => {
    const o = {}, st = () => [s92AfcsAtt() ? 'ATT' : 'SAS', afcsAxes().sas.join('/'), afcsAxes().ase].join(' ');
    o.dc = pwrDc(); o.base = st(); o.fma = s92AfcsFma().att;
    s92AfcsSasPush(2); o.sas2 = st() + ' · ' + s92AfcsAttWhy(); s92AfcsSasPush(2);
    s92AfcsTrimPush('trC'); o.trC = st(); s92AfcsTrimPush('trC');
    s92AfcsTrimPush('trK'); o.trK = st() + ' · ' + appHookPipe('trimBlock', '', 'coll'); s92AfcsTrimPush('trK');
    ovhdSet('ap1', 'IN'); o.ap1 = st(); ovhdSet('ap2', 'IN'); o.ap0 = st() + ' · ' + afcsAxes().apOff; ovhdSet('ap1', 'OUT'); ovhdSet('ap2', 'OUT');
    s92AfcsPriPush(1); o.sec1 = st(); s92AfcsPriPush(2); o.sec2 = st(); s92AfcsPriPush(1); s92AfcsPriPush(2);
    return o;
  });
  t.ok(A.dc && A.base === 'ATT false/false/false true' && A.fma === 'ATT', `ATT — 처음은 ATT · 세 축 결합 가능 · 자세 유지(${A.base})`);
  t.ok(A.sas2.startsWith('SAS true/true/true false') && A.sas2.includes('SAS 1 · 2'), `SAS 2 OFF → SAS(상위모드 없음 · ${A.sas2})`);
  t.ok(A.trC.startsWith('SAS') && A.trK.startsWith('ATT true/false/false true') && A.trK.includes('TRIM COLL OFF'),
    `TRIM CYCLIC OFF → SAS(${A.trC}) · COLL OFF → 컬렉티브 축만 · 비퍼 막힘(${A.trK})`);
  t.ok(A.ap1.startsWith('ATT') && A.ap0.startsWith('SAS') && A.ap0.endsWith('true'), `AP 하나면 ATT(${A.ap1}) · 둘 다 OFF 면 SAS(${A.ap0})`);
  t.ok(A.sec1.startsWith('ATT') && A.sec2.startsWith('SAS'), `PRI 하나면 ATT(${A.sec1}) · 둘 다 SEC 면 SAS(${A.sec2})`);

  // ── 2 AFCS Vne — 2 PSAS + AP ≥1 제한 없음 · AP 0 또는 PSAS 하나 → 120 ──
  await reset();
  const V = await page.evaluate(() => {
    const o = {}, v = () => s92AfcsVne() || 0;
    o.full = v(); ovhdSet('ap1', 'IN'); o.ap1 = v(); ovhdSet('ap2', 'IN'); o.ap0 = v(); o.lim = afcsAxes().vneLim; o.sim = simVneLim();
    ovhdSet('ap1', 'OUT'); ovhdSet('ap2', 'OUT'); s92AfcsPriPush(2); o.psas1 = v(); s92AfcsPriPush(2);
    o.to = s92AfcsToOk(); s92AfcsTrimPush('trC'); o.toTr = s92AfcsToOk(); s92AfcsTrimPush('trC');
    return o;
  });
  t.ok(V.full === 0 && V.ap1 === 0 && V.ap0 === 120 && V.lim === 120 && V.sim <= 120 && V.psas1 === 120,
    `AFCS Vne — 2 PSAS + 2 AP · 1 AP 제한 없음 · AP 0 → ${V.ap0}(SIM VNE ${V.sim}) · PSAS 하나 → ${V.psas1}`);
  t.ok(V.to && !V.toTr, `이륙 최소 — PSAS + AP 같은 쪽 + CYCLIC TRIM(${V.to} · 트림 OFF ${V.toTr})`);

  // ── 3 고장 잠금 · CAS · RESET 1초 · AP PWR RESET · WARM 리부트 ──
  await reset();
  const F = await page.evaluate(() => {
    const o = {}, cas = () => afcsCas().map(m => m.t).join(',');
    s92FailSet('ap1f', true); s92AfcsTick(); o.cas = cas(); o.lit = s92AfcsApUp(1);
    s92FailSet('ap1f', false); s92AfcsTick(); o.latch = s92a.ap[1] && cas().includes('AUTOPILOT 1 FAIL');
    o.r0 = s92AfcsReset(300); o.r1 = s92AfcsReset(1200); o.after1 = cas();
    s92AfcsApPwrReset(1); o.boot = !s92AfcsFccUp(1) && s92AfcsFccLost() && !s92AfcsApUp(2);
    s92a.boot[1] = Date.now() - 1; s92AfcsTick(); o.up = s92AfcsApUp(1) && !cas().includes('AUTOPILOT 1 FAIL');
    s92FailSet('psas1', true); s92AfcsTick(); o.psas = cas() + ' · ' + (s92AfcsVne() || 0);
    o.w0 = s92AfcsReset(5200); o.wLatch = s92a.psas[1];
    s92FailSet('psas1', false); s92AfcsReset(5200); o.wClr = !s92a.psas[1] && s92a.boot[1] > Date.now() && s92a.boot[2] > Date.now() && s92a.mdc.some(r => r.t.includes('WARM'));
    s92a.boot = { 1: 0, 2: 0 };
    s92FailSet('fcc2', true); s92AfcsTick(); o.fcc = [s92AfcsFccLost(), s92AfcsApUp(1), s92AfcsAtt(), s92AfcsSasUp(1), s92AfcsFdWhy() !== ''].join(',');
    s92FailSet('fcc2', false); s92AfcsApPwrReset(2); s92a.boot[2] = 0; o.fccBack = s92AfcsAtt();
    return o;
  });
  t.ok(F.cas.includes('AUTOPILOT 1 FAIL') && F.cas.includes('AFCS DGRD') && !F.lit, `AP 1 고장 — AUTOPILOT 1 FAIL · AFCS DGRD · AP 등 꺼짐(${F.cas})`);
  t.ok(F.latch && F.r0 === '' && F.r1 === 'AFCS' && !F.after1.includes('DGRD') && F.after1.includes('AUTOPILOT 1 FAIL'),
    `고장은 잠긴다 — 지워도 남음 · RESET 1초 → ${F.r1} DGRD 지움(${F.after1})`);
  t.ok(F.boot && F.up, 'AP PWR RESET 1 — 콜드 리부트 동안 FCC 1 없음(AP 둘 다 못 씀) · 다 켜지면 AUTOPILOT 1 FAIL 사라짐');
  t.ok(F.psas.includes('PSAS 1 FAULT') && F.psas.endsWith('120') && F.w0 === 'WARM' && F.wLatch && F.wClr,
    `PSAS 1 고장 → ${F.psas} · RESET 5초 웜 리부트 — 고장이 남아 있으면 그대로 · 지운 뒤 풀림 · MDC 기록`);
  t.ok(F.fcc === 'true,false,false,true,true' && F.fccBack, `FCC 2 고장 — AP · FD 없음 · PSAS 1 은 남음(${F.fcc}) · 고친 뒤 AP PWR RESET 으로 ATT`);

  // ── 4 FD COUPLE · SBY · FMA ──
  await reset();
  const C = await page.evaluate(() => {
    const o = {};
    s92MspHard(1, 'ALT'); o.on = altHoldOn && s92AfcsCplLit(); o.f1 = JSON.stringify(s92AfcsFma());
    s92AfcsCplPush(); o.dec = !altHoldOn && !!s92a.keep && !s92a.cpl; o.f2 = JSON.stringify(s92AfcsFma()); o.cmd = !!s92AfcsFdCmd();
    s92AfcsCplPush(); o.rec = altHoldOn && s92a.cpl;
    s92MspHard(1, 'HDG'); o.hdg = hdgSelOn; s92MspHard(1, 'SBY'); o.sby = !altHoldOn && !hdgSelOn && s92a.cpl;
    return o;
  });
  const f1 = JSON.parse(C.f1), f2 = JSON.parse(C.f2);
  t.ok(C.on && f1.fd === 'FD2 CPL' && f1.cpl && (f1.P === 'ALT' || f1.C === 'ALT') && !f1.white, `MSP ALT → 결합 · FMA ${f1.fd} · P ${f1.P} · C ${f1.C} · ${f1.cue}`);
  t.ok(C.dec && f2.fd === 'FD 2' && f2.white && (f2.P === 'ALT' || f2.C === 'ALT') && C.cmd, `FD COUPLE 풀기 — 모드는 흰 글씨 · 명령 막대로만(${f2.fd})`);
  t.ok(C.rec && C.hdg && C.sby, 'FD COUPLE 다시 — 담아 둔 모드로 결합 · SBY — 모두 풀고 DECOUPLE');

  // ── 5 Vmin 50 KIAS — RALT 만 ──
  await reset();
  const M = await page.evaluate(() => {
    const o = {}; S.spd = 30;
    s92MspHard(1, 'ALT'); o.alt = altHoldOn; o.why = afcsEngageWhy('alt');
    s92MspKey(1, 'T', 1); o.ralt = crhtOn; s92MspKey(1, 'T', 1); o.raltOff = !crhtOn;
    s92MspKey(1, 'T', 2); o.vs = vsModeOn;
    return o;
  });
  t.ok(!M.alt && M.why.includes('50 KIAS') && M.ralt && M.raltOff && !M.vs, `Vmin — 30kt 에서 ALT · VS 안 걸림(${M.why}) · RALT 는 걸리고 풀림`);

  // ── 6 MSP 쪽 나무 · FCC −111 · AMS 3.2 · ALTP ──
  await reset();
  const P = await page.evaluate(() => {
    const o = {}, lb = n => { const v = s92MspView(n); return v.pg + ':' + v.t.map(q => (q ? q[0] : '-')).join('/') + '|' + v.b.map(q => (q ? q[0] : '-')).join('/'); };
    o.crus = lb(1); s92MspKey(1, 'B', 3); o.sar = lb(1); s92MspHard(1, 'CRUS');
    const src0 = navSrc, R = navRadios.NAV1, loc0 = R.loc;
    navSrc = 'FMS'; s92MspHard(1, 'APP'); o.app = lb(1);
    navSrc = 'NAV1'; R.loc = true; s92MspHard(1, 'APP'); o.ils = s92a.pg[1];
    s92MspKey(1, 'B', 3); o.rtn = s92a.pg[1];
    R.loc = false; s92MspHard(1, 'APP'); o.vap = lb(1);
    s92m.cfg.fcc111 = false; s92MspHard(1, 'APP'); o.old = s92a.pg[1];
    R.loc = true; s92MspKey(1, 'B', 0); o.oldIls = s92a.pg[1] + ':' + (navApOn || navArmed) + ':' + (gsOn || gsArmed);
    afcsReleaseAll(); navSrc = src0; R.loc = loc0; s92m.cfg.fcc111 = true; s92MspHard(1, 'CRUS');
    s92m.cfg.ams = '3.2'; s92c.fdSel = '2'; o.w1 = s92MspWhy(1); o.w2 = s92MspWhy(2); o.m1 = JSON.stringify(s92MspView(1).msg);
    s92MspHard(1, 'ALT'); o.altIn = altHoldOn; s92MspHard(2, 'ALT'); o.alt2 = altHoldOn; s92MspHard(2, 'SBY');
    S.vs = 1200; altaSel = Math.round(altInd() / 100) * 100 + 3000;
    s92AfcsAltp(); o.vs32 = selVS; altArmed = false; afcsReleaseAll();
    s92m.cfg.ams = '5.1'; s92AfcsAltp(); o.vs51 = selVS + ':' + altArmed; altArmed = false; afcsReleaseAll();
    S.vs = 200; s92AfcsAltp(); o.vsMin = selVS; altArmed = false; afcsReleaseAll(); S.vs = 0;
    return o;
  });
  t.ok(P.crus === 'CRUS:ALTP/RALT/VS/GA|NAV/VNAV/-/SAR' && P.sar === 'SAR:ALTP/RALT/ATPT/GA|SRCH/APP1/APP2/MOT', `CRUS · SAR 쪽(${P.crus} · ${P.sar})`);
  t.ok(P.app === 'APP:ALTP/RA/VS/GA|ILS/BC/VAP/-' && P.ils === 'ILS' && P.rtn === 'APP' && P.vap.startsWith('VAP:') && P.vap.endsWith('|VAP/-/-/RTN'),
    `FCC −111 — APP 가 항법 소스대로(FMS ${P.app} · LOC → ${P.ils} · RTN → ${P.rtn} · VOR → ${P.vap})`);
  t.ok(P.old === 'APP' && P.oldIls === 'ILS:true:true', `−111 전 FCC — APP 쪽 그대로 · ILS 가 LOC · GS 를 저절로 무장(${P.oldIls})`);
  t.ok(P.w1 === 'INACTIVE' && P.w2 === '' && P.m1.includes('#1 MSP INACTIVE') && !P.altIn && P.alt2, `AMS 3.2 — FD SELECT 2 쪽 MSP 만(${P.w1} · ${P.m1})`);
  t.ok(P.vs32 === 500 && P.vs51 === '1200:true' && P.vsMin === 500, `ALTP — AMS 3.2 500fpm · AMS 5.1 max(500, VS) ${P.vs51} · 느리면 ${P.vsMin}`);

  // ── 6b BC — LOC 에만 백코스가 있다(VOR 은 CRS 를 돌려 VAP) · 팬더 · CN-235 와 같게 ──
  await reset();
  const BC = await page.evaluate(() => {
    const o = {}, src0 = navSrc, R = navRadios.NAV1, loc0 = R.loc;
    const bcm = () => { s92a.pg[1] = 'BC'; s92MspKey(1, 'B', 0); };
    if (navApOn) toggleNavAp(); navArmed = false; navBcOn = false;   // 앞 칸에서 남은 NAV 무장을 비운다
    navSrc = 'NAV1'; R.loc = false; bcm(); o.vor = navBcOn || navApOn || navArmed;
    R.loc = true; bcm(); o.loc = navBcOn && (navApOn || navArmed);
    R.loc = false; o.noFlip = !!navBcOn;   // 걸린 채 VOR 로 바꿔 넣으면 — 코스를 뒤집지 않는다(01b navApBankTarget)
    const L = activeCourseLine(); o.same = !L || Math.abs(navApBankTarget() - (navBcOn = false, navApBankTarget())) < 0.01;
    afcsReleaseAll(); navBcOn = false; navSrc = src0; R.loc = loc0; s92MspHard(1, 'CRUS');
    return o;
  });
  t.ok(!BC.vor && BC.loc && BC.noFlip && BC.same, `BC — VOR 에서는 안 걸림 · LOC 에서 걸림 · 걸린 채 VOR 로 바꿔도 코스를 뒤집지 않음(${JSON.stringify(BC)})`);

  // ── 7 TEST — 땅에서만 · ACCL NULL · PFLT BIT ──
  await reset();
  const B = await page.evaluate(() => {
    const o = {};
    s92MspHard(1, 'TEST'); o.air = s92a.pg[1];
    S.alt = radarGroundFt(); S.spd = 0; S.vs = 0; ovhdSet('apuGen', 'GPU');
    s92MspHard(1, 'TEST'); o.gnd = s92a.pg[1];
    s92MspKey(1, 'T', 0); s92a.accl.t0 -= 4000; s92AfcsTick(); o.accl = s92a.accl.res;
    s92c.gndPump = 'OFF'; s92c.rotBrk = 'OFF'; o.why0 = s92AfcsBitWhy();
    s92c.gndPump = 'ON'; s92c.rotBrk = 'ON'; o.why1 = s92AfcsBitWhy();
    s92MspKey(1, 'T', 2, 300); o.short = !!s92a.bit; s92MspKey(1, 'T', 2, 2600); o.long = !!s92a.bit;
    s92MspKey(1, 'T', 2, 1000); o.go = s92a.bit && s92a.bit.kind + ':' + s92a.pg[1];
    s92FailSet('ap2f', true); s92AfcsTick(); o.casHid = afcsCas().length; s92FailSet('ap2f', false); s92a.ap[2] = false;
    o.p0 = JSON.stringify(s92MspView(1).msg);
    o.modeNo = afcsEngageWhy('alt');
    const flip = () => { const st = S92A_PFLT[s92a.bit.i]; const t = st[0][0]; if (t.includes('SAS')) s92AfcsSasPush(+t.slice(-1)); else ovhdSet('ap' + t.slice(-1), st[0][1] === 'OFF' ? 'IN' : 'OUT'); s92AfcsTick(); };
    for (let i = 0; i < 8; i++) flip();
    o.step = s92a.bit.i; s92a.bit.t0 -= 3500; s92AfcsTick(); s92AfcsTick();
    o.res = s92a.bitRes + ':' + !s92a.bit + ':' + s92a.sever[1] + ':' + s92a.sever[2] + ':' + s92a.pg[1];
    o.sev = afcsCas().map(m => m.t).join(',') + ' · ' + JSON.stringify(s92MspView(1).msg);
    s92AfcsApPwrReset(1); s92AfcsApPwrReset(2); s92a.boot = { 1: 0, 2: 0 }; s92AfcsTick(); o.back = s92AfcsAtt() && !s92a.mspFail;
    // 무응답 — 10초 넘으면 CONT TEST 를 기다린다 · END BIT
    s92MspHard(1, 'TEST'); s92MspKey(1, 'T', 2, 900); s92a.bit.t0 -= 11000; s92AfcsTick(); o.late = s92a.bit.late + ':' + JSON.stringify(s92MspView(1).msg);
    s92MspKey(1, 'B', 0); o.cont = s92a.bit.i; s92MspKey(1, 'T', 0); o.end = s92a.bitRes + ':' + !s92a.bit;
    s92AfcsApPwrReset(1); s92AfcsApPwrReset(2); s92a.boot = { 1: 0, 2: 0 };
    s92MspHard(1, 'TEST'); s92MspKey(1, 'T', 3); o.main = s92a.bit && s92a.bit.kind; s92MspHard(1, 'CRUS'); o.mainEnd = s92a.bitRes + ':' + s92a.pg[1];
    s92AfcsApPwrReset(1); s92AfcsApPwrReset(2); s92a.boot = { 1: 0, 2: 0 };
    S.alt = radarGroundFt() + 1500; s92MspHard(1, 'TEST'); s92AfcsTick(); o.leave = s92a.pg[1];
    return o;
  });
  t.ok(B.air === 'CRUS' && B.gnd === 'TEST' && B.accl === 'GOOD', `TEST — 공중 막힘(${B.air}) · 땅 ${B.gnd} · ACCL NULL ${B.accl}`);
  t.ok(B.why0.includes('GND PUMP') && B.why1 === '', `PFLT BIT 조건 — 유압 GND PUMP · ROTOR BRAKE · AC(${B.why0} → '${B.why1}')`);
  t.ok(!B.short && !B.long && B.go === 'PFLT:BIT' && B.casHid === 0 && B.p0.includes('SET SAS 1') && B.modeNo.includes('TEST'),
    `PFLT BIT — 0.5~2초만(짧게 ${B.short} · 길게 ${B.long}) · ${B.go} · 주의 메시지 감춤 · ${B.p0}`);
  t.ok(B.step === 8 && B.res === 'PASS:true:true:true:TEST' && B.sev.includes('AUTOPILOT 1 FAIL') && B.sev.includes('FCC SEVERED') && B.back,
    `PFLT 차례 8칸(${B.step}) → ${B.res} · 두 FCC 끊김(${B.sev}) · AP PWR RESET 1 · 2 로 ATT`);
  t.ok(B.late.startsWith('true:') && B.late.includes('NO RESPONSE') && B.cont === 1 && B.end === 'ABORT:true', `10초 무응답 → CONT TEST(${B.cont}) · END BIT(${B.end})`);
  t.ok(B.main === 'MAIN' && B.mainEnd === 'ABORT:CRUS' && B.leave === 'CRUS', `MAIN BIT · CRUS 로 끝냄(${B.mainEnd}) · 뜨면 TEST 쪽을 떠남(${B.leave})`);

  // ── 8 트림 빠르기 · 헤딩 비퍼 ──
  await reset();
  const T = await page.evaluate(() => {
    const o = {}, k = d => +appHookPipe('simTrimK', 1, d).toFixed(2);
    o.att = [k('L'), k('F'), appHookPipe('hdgTrimMs', 100)].join(',');
    s92AfcsSasPush(1); o.sas = [k('L'), k('F'), appHookPipe('hdgTrimMs', 100)].join(','); s92AfcsSasPush(1);
    s92AfcsTrimPush('trC'); o.cyc = appHookPipe('trimBlock', '', 'L') !== ''; s92AfcsTrimPush('trC');
    return o;
  });
  t.ok(T.att === '0.8,0.3,333' && T.sas === '0.6,0.32,100' && T.cyc, `트림 — ATT 롤 4 · 피치 1.5 · 헤딩 3°/s(${T.att}) · SAS(${T.sas}) · CYCLIC OFF 막힘`);

  // ── 9 MFD UTIL ▸ AFCS · CONFIG AMS ──
  await reset();
  const U = await page.evaluate(() => {
    const o = {};
    s92DuKey('du2', 'T:UTIL'); s92DuKey('du2', 'B6'); o.uf = s92du.uf;
    s92DuKey('du2', 'L1'); s92AfcsTick(); o.f = s92f.ap1f + ':' + s92a.ap[1];
    s92DuKey('du2', 'R1'); s92AfcsTick(); o.msp = s92MspWhy(1);
    s92DuKey('du2', 'R6'); o.clr = !s92f.ap1f && !s92f.msp1;
    const cv = document.createElement('canvas'); cv.width = 600; cv.height = 800; s92UtilDraw(cv.getContext('2d'), s92du.du2); o.draw = true;
    s92DuKey('du2', 'B3'); s92DuKey('du2', 'B1'); s92DuKey('du2', 'L1'); o.pend = s92m.cfgP && s92m.cfgP.ams;
    s92DuKey('du2', 'L4'); o.p111 = s92m.cfgP.fcc111; s92DuKey('du2', 'R1'); o.acc = s92AfcsAms() + ':' + s92AfcsFcc111();
    s92m.cfg.ams = '5.1'; s92m.cfg.fcc111 = true; s92DuKey('du2', 'B7'); s92du.uf = 'AGW';
    return o;
  });
  t.ok(U.uf === 'AFAIL' && U.f === 'true:true' && U.msp === 'MODE SELECT PANEL INOP' && U.clr && U.draw, `MFD UTIL ▸ AFCS — AP 1 고장 넣기(${U.f}) · MSP 1 → ${U.msp} · CLEAR ALL`);
  t.ok(U.pend === '3.2' && U.p111 === false && U.acc === '3.2:false', `CONFIG ▸ AMS — AMS 3.2 · FCC −111 끔 → ACCEPT(${U.acc})`);

  // ── 10 페디스털 MSP 화면 · AFCS 판 등 · PFD 그리기 ──
  await reset();
  await page.evaluate(() => selectPanel('right', 'lcon', true));
  await page.waitForFunction(() => { const h = document.getElementById('S92PD'); return h && h.dataset.built; }, null, { timeout: 5000 }).catch(() => {});
  const D = await page.evaluate(() => {
    const o = {}, q = k => document.querySelector(`#S92PD [data-d="${k}"]`), tx = k => (q(k) ? q(k).textContent : '');
    s92ConRender('S92PD', true); o.d1 = tx('afd'); o.d2 = tx('afd2');
    s92MspKey(1, 'B', 3); s92ConRender('S92PD', true); o.sar = tx('afd');
    o.att = tx('att:leg'); s92AfcsSasPush(2); s92ConRender('S92PD', true); o.sas = tx('att:leg') + ':' + q('att:leg').getAttribute('fill'); s92AfcsSasPush(2);
    s92AfcsPriPush(1); s92ConRender('S92PD', true); o.sec = tx('sas1p:leg'); s92AfcsPriPush(1);
    ovhdSet('ap1', 'IN'); s92ConRender('S92PD', true); o.apOff = q('ap1:leg').getAttribute('fill'); ovhdSet('ap1', 'OUT'); s92ConRender('S92PD', true); o.apOn = q('ap1:leg').getAttribute('fill');
    s92MspHard(1, 'CRUS'); s92MspHard(1, 'ALT'); drawPFD(); o.pfd = true; s92MspHard(1, 'SBY');
    return o;
  });
  t.ok(D.d1.includes('CRUS') && D.d1.includes('ALTP') && D.d1.includes('NAV') && D.d2.includes('CRUS') && D.sar.includes('SRCH') && D.sar.includes('MOT'),
    `페디스털 MSP 화면 — 쪽 이름 · 소프트키 이름(${D.d1.slice(0, 30)}) · SAR 쪽(${D.sar.slice(0, 30)})`);
  t.ok(D.att === 'ATT' && D.sas.startsWith('SAS:#ffb21e') && D.sec === 'SEC' && D.apOff === '#3d5240' && D.apOn === '#5dff7e' && D.pfd,
    `AFCS 판 — ATT/SAS 지시(${D.sas}) · PRI/SEC(${D.sec}) · AP 등은 켰을 때만 초록(${D.apOff} → ${D.apOn})`);
  // ── 토크 한계 — 4축(컬렉티브 결합)이면 IAS ≥ Vy 에서 AFCS 가 86% 위로 올리지 않는다 · Vy 아래 · OEI 는 막지 않는다 ──
  await reset();
  const Q = await page.evaluate(() => {
    const o = {}, lim = d => appHookPipe('afcsTqLim', d);
    toggleSimMode(true, { ground: false }); setSimSpeed(1);
    const vy = simVyKt(); o.vy = vy;
    const at = spd => { S.spd = spd; return lim(95); };
    o.hi = at(vy + 20); o.lo = at(vy - 20); o.eq = at(vy);
    S.spd = vy + 20; simEng = 1; o.oei = lim(95); simEng = 2; o.small = lim(60);
    // 나는 걸음 — Vy 위에서 IAS · ALT 를 걸고 높은 고도를 고른다(ALT 가 토크를 크게 부른다)
    S.alt = radarGroundFt() + 1500; S.spd = vy + 60; S.vs = 0; S.pit = 0; S.bnk = 0; S.tq = tqRequired();
    s92MspHard(1, 'IAS'); s92MspHard(1, 'ALT'); o.axes = [simAfcsPitch(), simAfcsVert()].join('/');
    selAlt += 1000; const a0 = altInd();
    S.running = true; let ts = performance.now(); S.lastT = ts; o.maxTq = 0; o.maxCmd = 0; o.lit = false;
    for (let i = 0; i < 300; i++) { ts += 100; simStep(ts, true); o.maxTq = Math.max(o.maxTq, S.tq); o.maxCmd = Math.max(o.maxCmd, simTqCmd + simTrTq({ ped: 0 }, simAirspeed())); o.lit = o.lit || s92a.tqLim; }
    S.running = false; S.lastT = null; o.climb = Math.round(altInd() - a0); o.ias = Math.round(simAirspeed());
    afcsReleaseAll(); toggleSimMode(false);
    return o;
  });
  t.ok(Q.hi === 86 && Q.eq === 86 && Q.lo === 95 && Q.oei === 95 && Q.small === 60,
    `토크 한계 — Vy(${Q.vy}kt) 이상 86% · 아래 ${Q.lo} · OEI ${Q.oei} · 86 아래는 그대로(${Q.small})`);
  t.ok(Q.axes === 'true/true' && Q.maxCmd > 86 && Q.maxTq <= 86.05 && Q.lit && Q.climb > 50,
    `4축 상승 — AFCS 요구 ${Q.maxCmd.toFixed(1)}% 를 86% 에서 막는다(계기 최대 ${Q.maxTq.toFixed(1)}% · 오른 높이 ${Q.climb}ft · ${Q.ias}kt)`);
  // ── 4축 출렁임 — IAS 속도 되먹임 · ALT 이득 · 사이클릭 멈춤쇠(TUNE.afcsAc.s92) · 5fps 시뮬 걸음 · 지어낸 값 ──
  await reset();
  const W = await page.evaluate(() => {
    const ax0 = simModeAxes, o = {};
    const fly = (sec, dt, f) => { let ts = performance.now(); S.lastT = ts; const n = Math.round(sec * 1000 / dt); for (let i = 0; i < n; i++) { ts += dt; simStep(ts, true); if (f) f(i * dt / 1000); } };
    const pp = a => Math.max(...a) - Math.min(...a);
    const leg = (gust, ax) => {
      afcsReleaseAll(); if (simModeOn) toggleSimMode(false);
      windSpd = gust ? 20 : 0; windDir = 360; env.gust = gust;
      let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 * 2 - 1; };
      if (ax) simModeAxes = () => ax(rnd);
      toggleSimMode(true, { ground: false }); setSimSpeed(1);
      S.alt = radarGroundFt() + 2000; S.spd = 120; S.vs = 0; S.hdg = 90; selHdg = 90; S.running = true;
      fly(2, 200); simIasEngage(); toggleAltHold(); hdgSelOn = true; rollApOn = true;
      fly(30, 200);
      const sp = [], tq = [], vs = []; fly(20, 200, () => { sp.push(S.spd); tq.push(S.tq); vs.push(S.vs); });
      const r = { spd: +pp(sp).toFixed(1), tq: +pp(tq).toFixed(1), vs: Math.round(pp(vs)), err: +(sp.reduce((a, b) => a + b, 0) / sp.length - selSpd).toFixed(1) };
      simModeAxes = ax0; env.gust = 0; windSpd = 0; S.running = false; S.lastT = null;
      return r;
    };
    o.gust = leg(15);
    o.noise = leg(0, rnd => ({ roll: rnd() * 0.04, pitch: rnd() * 0.04 + 0.02, yaw: 0, coll: 0 }));
    // 멈춤쇠를 넘게 밀면(30%) 손이 들어간다 — 기수가 숙는다
    afcsReleaseAll(); toggleSimMode(true, { ground: false }); S.alt = radarGroundFt() + 2000; S.spd = 120; S.vs = 0; S.running = true;
    fly(2, 200); simIasEngage(); fly(5, 200); const p0 = S.pit;
    simModeAxes = () => ({ roll: 0, pitch: 0.3, yaw: 0, coll: 0 }); fly(2, 200); o.push = +(p0 - S.pit).toFixed(1); simModeAxes = ax0;
    o.k = [simAfcsK('altK', 10), simAfcsK('altLead', 2), simAfcsK('breakout', 0)].join('/');
    S.running = false; S.lastT = null; afcsReleaseAll(); toggleSimMode(false);
    return o;
  });
  t.ok(W.gust.spd < 4.5 && W.gust.tq < 10 && W.gust.vs < 400,
    `돌풍 15kt · 4축 — 속도 ${W.gust.spd}kt · 토크 ${W.gust.tq}% · 승강 ${W.gust.vs}fpm 흔들림(되먹임 없으면 속도 14 · 토크 25 · 788)`);
  t.ok(W.noise.spd < 0.5 && W.noise.tq < 1 && Math.abs(W.noise.err) < 0.5,
    `손 떨림(±4% · 치우침 2%) — 멈춤쇠 안이라 속도 ${W.noise.spd}kt · 토크 ${W.noise.tq}% · 속도 차 ${W.noise.err}kt`);
  t.ok(W.push > 1 && W.k === '8/2.5/0.1', `멈춤쇠를 넘게 밀면 손이 들어간다(기수 ${W.push}° 숙임) · S-92 이득 ${W.k}`);
  t.ok(errs.length === 0, `오류 없음 ${errs.slice(0, 2).join(' | ')}`);
  await reset();
}
