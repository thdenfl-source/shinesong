// 흰수리 교범 보완 16 주제 C부(11~16) — 사용자가 올린 '16대 핵심 주제 1페이지 기술 요약서'와 맞춰 본다
//   11 OEI 상승률(FLM 4.4.3 그림 1 — ΔTQ 28% 당 1,000 fpm · 무게 반비례) · 이륙 370 · 착륙 440 m 프로파일
//   12 시동 한계(모터링 1분 미만도 60초 · 무점화 PCD OFF → BP ON → VAPOR VENT ON) · APU ESU(배터리 전압 · 8초/40초 · EGT · 오일 · 2분 대기)
//   13 HIT(T45 Margin 기준선 ±20 · 3회 → 정비 · 밸브 점검) · EPAC(공중 시작 조건 · 고도 300 ft · 최대 동력 점검 → ETF)
//   14 EGPWS 모드 1 · 3 · 5 · 6(감도별 호창) · TAWS INHIBIT · MINS(RA · BARO TEMP COMP)
//   15 NVG(탐조등 VIS — NVG 벗음 확인 · WICS · CONS LT 5 V) · 16 객실 문(60 · 140 KIAS · CAS) · 호이스트 횡 팔 56.4 in
//   값은 모두 만든 숫자(합성) — 실제 비행 기록은 쓰지 않는다
export const name = '흰수리 교범 보완 C';

export async function run(page, t) {
  const r = await page.evaluate(() => {
    const o = {}, _ut = uiToast;
    const so = simModeOn; if (simModeOn) toggleSimMode(false);   // 지상 · 공중은 전파고도로(SIM 땅 판정을 쓰지 않는다)
    const OV = ['pcd1', 'pcd2', 'bp1', 'vapor1', 'mtr1', 'apuContr', 'airSour', 'ecsMode', 'engAi1', 'engAi2', 'display', 'consLower'], ov0 = {};
    OV.forEach(k => { ov0[k] = ovhdState[k]; });
    const ovBack = () => OV.forEach(k => { if (ovhdState[k] !== ov0[k]) ovhdSet(k, ov0[k]); });
    const keep = { spd: S.spd, gs: S.gs, vs: S.vs, alt: S.alt, lat: S.lat, lon: S.lon, run: S.running, qnh: window._qnhHpa };
    const fn0 = { ra: window.radarAltFt, ep: window.engParams, gsd: window.gsDeviation, oat: window.oatNowC };
    const eg0 = { sens: kpEg.sens, mins: kpEg.mins, minsType: kpEg.minsType, tcomp: kpEg.tcomp, co: kpEg.co, mute: kpEg.mute, inh: kpEg.inh };
    const soc0 = elecBatt.soc, apu0 = _apuOnT, pfl0 = raSt.pfl.slice(), trng0 = [simEngTrng, simEngFail], gnd0 = _simOnGnd, wics0 = kuhNvg.wics;
    let ra = 0; window.radarAltFt = () => ra;
    const step = (s, d = 0.2) => { for (let i = 0; i < Math.round(s / d); i++) kuhSys4Step(d); };
    try {
      uiToast = () => {};
      o.kuh = !!KUH_HUMS;
      // ── ⑪ OEI 상승률 · 프로파일 ──
      o.roc = [kuhOeiRoc(28, 18000), kuhOeiRoc(56, 18000), kuhOeiRoc(-14, 18000), kuhOeiRoc(28, 15000)];
      o.perfRoc = Number.isFinite(perfExt().rocOei);
      kuhProf.run = null; S.running = true;
      const lat0 = 36, lon0 = 127;
      // 이륙 — 10 ft 호버(0 kt) → 5 kt 넘으면 시작 → 370 m 앞에서 55 KIAS · 60 ft
      S.lat = lat0; S.lon = lon0; ra = 10; S.spd = 0; S.vs = 0; step(0.4);
      S.spd = 10; step(0.2); o.toStart = kuhProf.run && kuhProf.run.k;
      S.lat = lat0 + 370 / M_PER_DEG; ra = 60; S.spd = 55; S.vs = 500; step(0.2);
      o.to = kuhProf.last.to && { m: kuhProf.last.to.m, good: kuhProf.last.to.good };
      // 착륙 — 50 ft 를 60 KIAS 로 내려 지나면 시작 → 500 m 앞에서 멈춤(김)
      ra = 100; S.spd = 60; S.vs = -500; step(0.2); ra = 40; step(0.2); o.ldStart = kuhProf.run && kuhProf.run.k;
      S.lat = lat0 + (370 + 500) / M_PER_DEG; ra = 3; S.spd = 0; S.gs = 0; S.vs = 0; step(0.2);
      o.ld = kuhProf.last.ld && { m: kuhProf.last.ld.m, good: kuhProf.last.ld.good };
      // ── ⑫ 시동 한계 ──
      ra = 0;   // 지상
      fadecSync(); ovhdSet('pcd1', 'OFF'); fadecStep(0.1); Object.assign(fadec.e[1], { stCool: 0, motorCool: 0, consec: 0, post5: 0, lock: 0, ng: 0, tgt: 20 });
      ovhdSet('mtr1', 'ON'); for (let i = 0; i < 100; i++) fadecStep(0.1);       // 10초 모터링
      ovhdSet('mtr1', 'OFF'); fadecStep(0.1); o.motorCool = [Math.round(fadec.e[1].motorCool), Math.round(fadec.e[1].stCool)];
      Object.assign(fadec.e[1], { stCool: 0, motorCool: 0 });
      kuhEngFault(1, 'NOLIGHT', true); o.nolight = fadec.e[1].fault;
      ovhdSet('bp1', 'BP1'); ovhdSet('vapor1', 'ON'); for (let i = 0; i < 35; i++) fadecStep(0.1); o.vent = fadec.e[1].fault;
      ovhdSet('vapor1', 'OFF');
      // APU — 정상 17초 · 배터리 낮으면 ×1.4 · 23 V 아래면 걸림 → 40초 FAIL → 2분 대기
      ovhdSet('apuContr', 'ON'); const now = performance.now();
      elecBatt.soc = 100; _apuOnT = now - 17001; o.apuRun = [kuhApuState().st, apuRunning()];
      _apuOnT = now - 8000; const A8 = kuhApuState(); o.apuMid = [A8.st, Math.round(A8.pct), Math.round(A8.egt)];
      elecBatt.soc = 50; _apuOnT = now - 17001; o.apuSlow = [kuhApuState().st, apuRunning(), kuhApuState().v.toFixed(1)];
      _apuOnT = now - 24000; o.apuSlowRun = kuhApuState().st;
      elecBatt.soc = 10; _apuOnT = now - 41000; const AH = kuhApuState(); o.apuHung = [AH.st, kuhApu.fail, Math.round(AH.pct), apuRunning()];
      o.apuCas = kuhCasMsgs().some(m => m.t === 'APU FAIL');
      ovhdSet('apuContr', 'OFF'); kuhApuState(); ovhdSet('apuContr', 'ON'); o.apuWait = kuhApuState().st;
      ovhdSet('apuContr', 'OFF'); kuhApuState(); kuhApu.failT -= 3 * 60000; elecBatt.soc = 100;
      ovhdSet('apuContr', 'ON'); _apuOnT = performance.now() - 17001; o.apuAgain = [kuhApuState().st, kuhApu.fail];
      kuhApuFault('OILP', true); kuhApu.fltT.OILP -= 10000; o.apuOil = [kuhApuState().st, kuhApu.fail];
      kuhSys4Clear(); _apuOnT = performance.now() - 10000; kuhApuFault('NOLIGHT', true); o.apuNoLight = [kuhApuState().st, kuhApu.fail];
      kuhSys4Clear(); kuhApuFault('HOT', true); _apuOnT = performance.now() - 9000; o.apuHot = [kuhApuState().st, kuhApu.fail];
      kuhSys4Clear(); ovhdSet('apuContr', 'OFF'); kuhApuState();
      // ── ⑬ HIT(지상) ──
      let E = { e1: { ng: 92, tgt: 700, tq: 60 }, e2: { ng: 70, tgt: 500, tq: 0 }, nr: 100 };
      window.engParams = () => E;
      ovhdSet('airSour', 'OFF'); ovhdSet('ecsMode', 'OFF'); ovhdSet('engAi1', 'OFF'); ovhdSet('engAi2', 'OFF'); ovhdSet('pcd2', 'IDLE');
      kuhHit.base[1] = null; kuhHit.log[1] = []; kuhHit.tries[1] = 0; kuhHit.hold[1] = 0;
      o.hitWhy = kuhHitWhy(1); ovhdSet('airSour', 'ENG'); o.hitWhyAir = kuhHitWhy(1); ovhdSet('airSour', 'OFF');
      step(10); sysTestRun('Engine 1'); sysTestStep(20.1); o.hitShort = [sysTst.st['Engine 1'], kuhHit.last[1] && kuhHit.last[1].ok, /미충족/.test(kuhHit.last[1] && kuhHit.last[1].verdict)];
      step(50); sysTestRun('Engine 1'); sysTestStep(20.1); o.hit1 = [kuhHit.last[1].m, kuhHit.last[1].verdict, kuhHit.base[1]];
      kuhHit.deg[1] = 25;
      const hits = []; for (let i = 0; i < 3; i++) { sysTestRun('Engine 1'); sysTestStep(20.1); hits.push(kuhHit.last[1].verdict.split(' — ')[0]); }
      o.hitRe = hits; kuhHit.deg[1] = 0;
      // 밸브 점검 — AIR SOUR ENG · ENG A/I ON 이 TGT 를 올린 만큼 T45 Margin 이 준다 · 새는 밸브
      const t0 = kuhT45(1); ovhdSet('airSour', 'ENG'); const tB = kuhT45(1); ovhdSet('airSour', 'OFF'); ovhdSet('engAi1', 'ON'); const tA = kuhT45(1); ovhdSet('engAi1', 'OFF');
      o.valve = [t0 - tB, t0 - tA]; o.t45Hook = appHookPipe('t45', 50, 1);
      // ── ⑬ EPAC(공중) ──
      ra = 1500; S.alt = 3000; S.spd = 100; S.vs = 0; window._qnhHpa = 1013.25; ovhdSet('pcd2', 'FLY');
      ovhdSet('airSour', 'ENG'); o.epacWhyAir = kuhEpacWhy(); sysTestRun('Engine 1'); o.epacAbortAir = sysTst.st['Engine 1'];
      ovhdSet('airSour', 'OFF'); window._qnhHpa = 1000; o.epacWhyQnh = kuhEpacWhy(); window._qnhHpa = 1013.25;
      S.spd = 70; o.epacWhySpd = kuhEpacWhy(); S.spd = 100;
      o.epacWhy = kuhEpacWhy();
      sysTestRun('Engine 1'); o.epacRun = sysTst.st['Engine 1']; step(0.4); S.alt = 3400; step(0.2); o.epacAlt = sysTst.st['Engine 1']; S.alt = 3000;
      // 최대 동력 점검 — 다른 엔진 TRNG · TGT 946 이상에서 끝 → ETF → PIP EPAC
      kuhEpacArm(1); simEngTrng = true; simEngFail = 2; step(0.2); o.maxSt = kuhEpac.max.st;
      E = { e1: { ng: 96, tgt: 930, tq: 100 }, e2: E.e2, nr: 100 }; step(1);
      E = { e1: { ng: 97.5, tgt: 948, tq: 105 }, e2: E.e2, nr: 99.5 }; step(0.2);
      o.maxEnd = kuhEpac.max.st + ':' + kuhEpac.max.res.tgt + ':' + /TGT/.test(kuhEpac.max.res.why);
      o.etf = [+kuhEpac.max.res.etf.toFixed(2), pip.epac[1] && +pip.epac[1].etf.toFixed(2)];
      simEngTrng = false; kuhEpacArm(1); step(0.4); o.maxNoTrng = kuhEpac.max.st;
      kuhEpacArm(0); simEngTrng = trng0[0]; simEngFail = trng0[1]; window.engParams = fn0.ep;
      // ── ⑭ EGPWS ──
      Object.assign(kpEg, { sens: 'NORM', mute: '', inh: false }); raSt.pfl = []; speakLog.length = 0;
      ra = 0; step(0.2);
      ra = 1000; S.vs = -2000; step(1); o.m1a = kuhGpws.alert; step(2.4); o.m1b = kuhGpws.alert; o.m1Shown = kpEgpwsAlert();
      kpEg.mute = 'PULL UP'; const nSay = speakLog.length; step(4.4); o.muteQuiet = speakLog.length === nSay;
      S.vs = 0; step(0.2); o.muteClr = kpEg.mute === '' && kuhGpws.alert === '';
      o.m1Said = speakLog.filter(s => /Sink rate|Pull up/.test(s)).join('|');
      raSt.pfl = ['GRA1 SERVICE']; S.vs = -2000; step(0.4); o.raFail = kuhGpws.alert; raSt.pfl = []; S.vs = 0; step(0.2);
      // 모드 3 — 이륙 뒤 150 ft 에서 80 ft 로(40% 넘게 잃음)
      ra = 0; step(0.2); ra = 150; S.vs = 500; step(0.2); ra = 80; S.vs = -300; step(0.2); o.m3 = kuhGpws.alert;
      kpEg.sens = 'TAC'; ra = 0; step(0.2); ra = 150; S.vs = 500; step(0.2); ra = 80; S.vs = -300; step(0.2); o.m3Tac = kuhGpws.alert;
      // 모드 5 — GS 아래 2 dot
      window.gsDeviation = () => ({ dots: -2 });
      kpEg.sens = 'NORM'; ra = 0; step(0.2); ra = 350; S.vs = 600; step(0.2); ra = 300; S.vs = -500; step(0.2); o.m5 = kuhGpws.alert;
      kpEg.sens = 'LOW'; step(0.2); o.m5Low300 = kuhGpws.alert; ra = 150; step(0.2); o.m5Low150 = kuhGpws.alert;
      kpEgInhibit(true); step(0.2); o.inh = kuhGpws.alert; kpEgInhibit(false);
      window.gsDeviation = fn0.gsd; S.vs = 0;
      // 모드 6 — 감도별 호창
      kpEg.co = '100,50,20,10';
      o.m6 = ['NORM', 'LOW', 'TAC', 'OBST'].map(k => kuhRaCalls(k).join(','));
      kpEg.sens = 'NORM'; o.m6Hook = appHookPipe('raCalls', RA_CALLS).join(',');
      kuhCoToggle(40); o.m6Co = kuhRaCalls('NORM').join(','); kuhCoToggle(40); o.m6Back = kpEg.co;
      // MINS — RA 200 · 350 ft 위에서 걸려 200 아래로 내려가면 'Minimums, minimums'
      Object.assign(kpEg, { mins: 200, minsType: 'RA', tcomp: false }); speakLog.length = 0;
      ra = 400; step(0.2); ra = 250; step(0.2); o.minsNear = kpEg.minsSt; ra = 190; step(0.2); o.minsHit = kpEg.minsSt;
      o.minsSaid = speakLog.filter(s => /Minimums/.test(s)).length; ra = 150; step(0.2); o.minsOnce = speakLog.filter(s => /Minimums/.test(s)).length;
      ra = 0; step(0.2); o.minsGnd = kpEg.minsSt + ':' + kpEg.minsArm;
      Object.assign(kpEg, { mins: 1000, minsType: 'BARO', tcomp: true }); window.oatNowC = () => -17; o.tcomp = kuhMinsEff();
      kpEg.tcomp = false; o.tcompOff = kuhMinsEff(); window.oatNowC = fn0.oat;
      // ── ⑮ NVG ──
      kuhNvg.nvgOff = false; o.visWarn = /NVG/.test(appHookPipe('hslVisWhy', 'x')); kuhNvg.nvgOff = true; o.visOk = appHookPipe('hslVisWhy', 'x'); kuhNvg.nvgOff = false;
      ovhdSet('display', 'NVG'); kuhNvg.wics = 'NORMAL'; o.wics = !!kuhWicsWhy(); kuhNvg.wics = 'NVG'; o.wicsOk = kuhWicsWhy();
      ovhdSet('consLower', 10); o.consV = litOut().consV;
      // ── ⑯ 객실 문 · 호이스트 ──
      ra = 0; S.spd = 0; o.doorGnd = kuhDoorSet('L', 'OPEN'); o.doorCas = kuhCasMsgs().filter(m => /CABIN DOOR/.test(m.t)).map(m => m.t).join('|');
      ra = 500; S.spd = 100; o.doorFast = kuhDoorSet('R', 'OPEN'); _simOnGnd = false;   // 36f 초과 판정은 SIM 땅 판정으로
      const lc = kuhLimChecks().find(x => x[0] === 'DOORL'); o.doorLim = lc && lc[4] && lc[4].z;
      kuhDoor.L = 'LOCKED'; const lc2 = kuhLimChecks().find(x => x[0] === 'DOORL'); o.doorLock = lc2 ? String(lc2[4]) : 'none';
      kuhDoorFault('R'); o.doorFlt = kuhDoor.R + ':' + kuhCasMsgs().some(m => m.t === 'CABIN DOOR OPEN RH');
      _simOnGnd = gnd0; kuhSys4Clear(); o.doorClr = kuhDoor.L + kuhDoor.R + ':' + kuhSys4Count();
      o.hoistArm = KUH_WB.arm.hoist[1]; o.auxP = kuhAuxPCg(400);
      o.lim = ['oeiRocTq', 'apuEgtLim', 'apuOilP', 'apuOilT', 'hitBase', 'epacAlt', 'gpM1Vs', 'gpM3Arm', 'gpM5Ra', 'srchIr', 'consLt', 'hoistBl'].map(k => kuhLimV(k)).join(',');
      o.scn = SCN_EMG.some(x => x[1] === 'kuhSys4Open');
    } finally {
      uiToast = _ut; ovBack(); kuhSys4Clear(); kuhEpacArm(0);
      window.radarAltFt = fn0.ra; window.engParams = fn0.ep; window.gsDeviation = fn0.gsd; window.oatNowC = fn0.oat;
      Object.assign(kpEg, eg0); raSt.pfl = pfl0; elecBatt.soc = soc0; _apuOnT = apu0; simEngTrng = trng0[0]; simEngFail = trng0[1];
      S.spd = keep.spd; S.gs = keep.gs; S.vs = keep.vs; S.alt = keep.alt; S.lat = keep.lat; S.lon = keep.lon; S.running = keep.run; window._qnhHpa = keep.qnh;
      kuhProf.run = null; _simOnGnd = gnd0; kuhNvg.wics = wics0; if (so) toggleSimMode(true);
    }
    return o;
  });
  t.ok(r.kuh, '흰수리(aw189) 갈래');
  // ⑪
  t.eq(r.roc.join(','), '1000,1500,-500,1200', 'OEI 상승률 — ΔTQ 28% = 1,000 fpm(18,000 lb) · 위 끝 1,500 · 모자라면 음수 · 15,000 lb 면 1,200');
  t.ok(r.perfRoc, 'PERF — OEI 상승률이 숫자로 나온다');
  t.ok(r.toStart === 'to' && r.to && r.to.good && Math.abs(r.to.m - 370) <= 5, `이륙 프로파일 — 5 kt 에서 재기 시작 · 50 ft · 50 KIAS 에서 ${r.to && r.to.m} m(370±50 맞음)`);
  t.ok(r.ldStart === 'ld' && r.ld && !r.ld.good && Math.abs(r.ld.m - 500) <= 5, `착륙 프로파일 — 50 ft 를 40 KIAS 넘게 지나 재기 시작 · 멈출 때 ${r.ld && r.ld.m} m(440±50 보다 김)`);
  // ⑫
  t.eq(r.motorCool.join(','), '60,60', '모터링 1분 미만으로 놓아도 시동기 60초 식힘');
  t.ok(r.nolight === 'NOLIGHT' && r.vent === null, `무점화 — PCD OFF · BP ON · VAPOR VENT ON 3초면 풀림 (${r.nolight} → ${r.vent})`);
  t.eq(r.apuRun.join(','), 'RUN,true', 'APU — 배터리 정상이면 17초에 작동');
  t.ok(r.apuMid[0] === 'START' && r.apuMid[1] > 5 && r.apuMid[1] < 60 && r.apuMid[2] > 600, `APU 8초 — 시동 중 · ESU ${r.apuMid[1]}% · EGT ${r.apuMid[2]}°C(정상 최고 675 쪽)`);
  t.ok(r.apuSlow[0] === 'START' && r.apuSlow[1] === false && r.apuSlow[2] === '24.0' && r.apuSlowRun === 'RUN', `배터리 24 V(25 V 아래) — 느리게(17초엔 아직 · 24초 작동) (${r.apuSlow.join(' ')} → ${r.apuSlowRun})`);
  t.ok(r.apuHung[0] === 'FAIL' && r.apuHung[1] === 'HUNG' && r.apuHung[2] <= 25 && !r.apuHung[3] && r.apuCas, `배터리 23 V 아래 — 걸림 · 40초 FAIL · CAS APU FAIL (${r.apuHung.join(' ')})`);
  t.eq(r.apuWait, 'WAIT', 'APU 실패 뒤 2분 안 CONTR 다시 ON — 대기');
  t.eq(r.apuAgain.join(','), 'RUN,', '2분 지나 CONTR OFF → ON — 다시 작동');
  t.eq(r.apuOil.join(','), 'FAIL,OILP', 'APU 오일 압력 30 psi 이하 — 자동 정지');
  t.eq(r.apuNoLight.join(','), 'FAIL,NOLIGHT', 'APU 5% 뒤 8초 안 EGT +70°C 미달 — 실패');
  t.eq(r.apuHot.join(','), 'FAIL,HOT', 'APU EGT 987°C 넘음 — 실패');
  // ⑬
  t.ok(r.hitWhy === '' && /AIR SOUR/.test(r.hitWhyAir), `HIT 조건 — ECS · A/I · AIR SOUR OFF · NR 100 · 다른 엔진 IDLE · TQ 60 (${r.hitWhy || '갖춤'} / ${r.hitWhyAir})`);
  t.ok(r.hitShort[0] === 'Done' && r.hitShort[1] === false && r.hitShort[2], 'HIT — 조건 30초 안정 전에 시험하면 기록 안 함(조건 미충족)');
  t.ok(r.hit1[0] === 50 && r.hit1[1] === '정상' && r.hit1[2] === 50, `HIT — T45 Margin ${r.hit1[0]}°C 기록 · 기준선 (${r.hit1.join(' · ')})`);
  t.eq(r.hitRe.join(','), '재수행 1/3,재수행 2/3,정비', 'T45 Margin 기준선 ±20 넘음 — 재수행 2번 뒤 정비');
  t.ok(r.valve[0] > 0 && r.valve[0] < 5 && r.valve[1] >= 30 && r.t45Hook === 50, `밸브 점검 — AIR SOUR ENG +${r.valve[0]}°C(5 아래 정상) · ENG A/I ON +${r.valve[1]}°C(30 이상 정상)`);
  t.ok(/AIR SOUR/.test(r.epacWhyAir) && r.epacAbortAir === 'Abort', `EPAC — AIR SOUR ON 이면 공중 시험 곧바로 Abort (${r.epacWhyAir})`);
  t.ok(/29\.92/.test(r.epacWhyQnh) && /80~160/.test(r.epacWhySpd) && r.epacWhy === '', `EPAC 조건 — 29.92 · 80~160 KIAS (${r.epacWhyQnh} / ${r.epacWhySpd} / ${r.epacWhy || '갖춤'})`);
  t.ok(r.epacRun === 'In Progress' && r.epacAlt === 'Abort', `EPAC 도는 중 고도 400 ft 바뀜 — Abort (${r.epacRun} → ${r.epacAlt})`);
  t.ok(r.maxSt === 'RUN' && r.maxEnd === 'DONE:948:true' && r.etf[0] === r.etf[1] && r.etf[0] > 99 && r.etf[0] < 101, `최대 동력 점검 — 다른 엔진 TRNG · TGT 946 이상에서 끝 · ETF ${r.etf[0]} → PIP (${r.maxSt} · ${r.maxEnd})`);
  t.eq(r.maxNoTrng, 'ARM', '다른 엔진 TRNG 가 아니면 시작하지 않는다');
  // ⑭
  t.ok(r.m1a === 'SINK RATE' && r.m1b === 'PULL UP' && r.m1Shown === 'PULL UP', `모드 1 — 1,500 ft 아래 2,000 fpm 강하 → SINK RATE · 3초 → PULL UP (${r.m1a} → ${r.m1b} · EGPWS 창 ${r.m1Shown})`);
  t.ok(r.muteQuiet && r.muteClr, 'MUTE — 끈 경보는 다시 말하지 않고 · 경보가 끝나면 풀린다');
  t.ok(/^Sink rate\|Pull up/.test(r.m1Said), `모드 1 음성 (${r.m1Said})`);
  t.eq(r.raFail, '', 'RALT 고장(PFL) — 모드 1 · 3 · 5 없음');
  t.ok(r.m3 === "DON'T SINK" && r.m3Tac === '', `모드 3 — 이륙 뒤 150 → 80 ft DON'T SINK · TACTICAL 은 없음 (${r.m3} / ${r.m3Tac || '없음'})`);
  t.ok(r.m5 === 'GLIDE SLOPE' && r.m5Low300 === '' && r.m5Low150 === 'GLIDE SLOPE', `모드 5 — NORM 400 · LOW-SENS 200 ft 아래 GS 아래면 GLIDE SLOPE (${r.m5} / ${r.m5Low300 || '없음'} / ${r.m5Low150})`);
  t.eq(r.inh, '', 'TAWS INHIBIT — GPWS 경보도 멈춘다');
  t.eq(r.m6.join(' / '), '300,100,50,20,10 / 100,50,20,10 / 50,20,10 / 50,20,10', '모드 6 — NORM 300 필수 · LOW-SENS 100 필수(300/200 억제) · TACTICAL 20 필수(100 억제) · OBST-ONLY');
  t.eq(r.m6Hook, '300,100,50,20,10', 'RA 콜아웃(32-callout)이 모드 6 표를 쓴다');
  t.ok(r.m6Co === '300,100,50,40,20,10' && r.m6Back === '100,50,20,10', `모드 6 — 고를 높이(40 ft) 더하고 빼기 (${r.m6Co})`);
  t.ok(r.minsNear === 'near' && r.minsHit === 'hit' && r.minsSaid === 1 && r.minsOnce === 1 && r.minsGnd === ':false', `MINS — 100 ft 안 흰색 · 도달 황색 · 'Minimums, minimums' 한 번 · 지상 해제 (${r.minsNear} · ${r.minsHit} · ${r.minsSaid} · ${r.minsGnd})`);
  t.ok(r.tcomp === 1120 && r.tcompOff === 1000, `BARO MINS TEMP COMP — ISA −30°C 면 1,000 → ${r.tcomp} ft`);
  // ⑮
  t.ok(r.visWarn && r.visOk === '', '탐조등 VIS — NVG 벗음 확인 전 경고 · 확인 뒤 조용');
  t.ok(r.wics && r.wicsOk === '', 'DISPLAY NVG 인데 WICS LED NORMAL — 알림');
  t.eq(r.consV, 5, 'CONS LT — 5 V NVIS');
  // ⑯
  t.ok(r.doorGnd && r.doorCas === 'CABIN DOOR OPEN LH', `객실 문 — 지상에서 열면 CAS (${r.doorCas})`);
  t.eq(r.doorFast, false, '객실 문 — 60 KIAS 넘으면 여닫지 못한다');
  t.eq(r.doorLim, 'red', '열린 문으로 60 KIAS 넘음 — 초과');
  t.eq(r.doorLock, 'null', '활짝 잠금(LOCKED) — 140 KIAS 까지 괜찮다');
  t.eq(r.doorFlt, 'OPEN:true', '교관 고장 — 비행 중 문 열림 · CABIN DOOR OPEN RH');
  t.eq(r.doorClr, 'CLOSEDCLOSED:0', '모두 풀기 — 문 닫힘 · 고장 0');
  t.ok(r.hoistArm === 56.4 && r.auxP === 8, `호이스트 횡 팔 +56.4 in · AUX-P 400 lb 소모 → 종 CG ${r.auxP} mm 뒤로`);
  t.eq(r.lim, '28,987,30,163,20,300,1200,95,400,250,5,56.4', '📖 교범 한계 표 — 묶음 7 값');
  t.ok(r.scn, '🎬 시나리오 → 🚨 비상절차에 🧭 흰수리 계통 4 줄');

  // 🧭 창 — 탭 여섯 · 단추
  const w = await page.evaluate(async () => {
    const ra0 = window.radarAltFt, spd0 = S.spd; window.radarAltFt = () => 0; S.spd = 0;   // 지상 — 문을 여닫을 수 있게
    kuhSys4Open('prof'); const el = document.getElementById('kuhsys4-wrap'), o = { open: el.style.display === 'flex' };
    const tabs = [...el.querySelectorAll('[data-k7^="tab:"]')].map(b => b.dataset.k7.slice(4)); o.tabs = tabs.join(',');
    o.body = [];
    for (const k of tabs) { el.querySelector(`[data-k7="tab:${k}"]`).click(); o.body.push(el.querySelectorAll('.kl-tbl tr').length); }
    el.querySelector('[data-k7="tab:door"]').click(); el.querySelector('[data-k7="door:L:OPEN"]').click(); o.door = kuhDoor.L;
    el.querySelector('[data-k7="clear"]').click(); o.clr = kuhDoor.L;
    el.querySelector('[data-k7="x"]').click(); o.closed = el.style.display !== 'flex';
    window.radarAltFt = ra0; S.spd = spd0;
    return o;
  });
  t.ok(w.open && w.tabs === 'prof,start,hit,egpws,nvg,door' && w.body.every(n => n >= 3), `🧭 흰수리 계통 4 창 — 탭 여섯(${w.tabs}) · 줄 ${w.body.join('/')}`);
  t.ok(w.door === 'OPEN' && w.clr === 'CLOSED' && w.closed, '창 — 문 단추 · 모두 풀기 · ✕ 닫기');
}
