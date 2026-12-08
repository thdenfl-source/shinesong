// AS565MB 팬더 계통(js/48c-panther-sys.js) — 9α 실제 값 · 연료 두 묶음 · W&B · 무게에 따른 성능 · 경사/고온 경고 · 바퀴 ·
// HYD AUX · L.G. PUMP · 차단기 · HF 9100 · FDC 155 · 소리 · HARPOON · 7α/9α 확대 · 조종석 UPPER · 조명 노브
export const name = '팬더 계통';
export const ac = 'as565';   // 처음부터 이 기종으로 연다(tests/run.mjs — 다시 불러오지 않는다)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { appStarted } from '../lib/env.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export async function run(page, t) {
  await page.waitForFunction(() => typeof S === 'object' && typeof panSysTick === 'function' && typeof leafMap === 'object', null, { timeout: 20000 });
  await appStarted(page);
  await page.waitForTimeout(500);
  const r = await page.evaluate(async () => {
    const o = {};
    const run0 = S.running;
    // ① 9α — 천천히 따라가는 기름 온도 · 연료 압력은 묶음과 펌프에서
    panSt.oilT = [97, 51]; panSt.mgbT = 88;
    { const v = pantherVals(); o.oil = v.oilT.map(Math.round).join(','); o.mgb = Math.round(v.mgbT); }
    const F0 = Object.assign({}, pans.fuel), xf0 = pano.fuel.xfer;
    pans.fuel.fwd = 0; pano.fuel.xfer = 'OFF'; o.fpEmpty = pantherVals().fuelP[0];
    pano.fuel.xfer = 'R'; o.fpWrong = pantherVals().fuelP[0];
    pano.fuel.xfer = 'L'; o.fpXfer = pantherVals().fuelP[0];
    Object.assign(pans.fuel, F0); pano.fuel.xfer = xf0;
    // ② 연료 — 36초 태우면 흐름(kg/h) × 0.01 만큼 준다 · TRANSFER 가 고르게
    S.running = true;
    { const v = pantherVals(), ff = e => e.ng > 0 ? 60 + e.tq * 1.1 : 0, need = (ff(v.e1) + ff(v.e2)) * 36 / 3600, k0 = panFuelKg();
      pano.fuel.xfer = 'OFF'; panSysTick(36); o.burn = +(k0 - panFuelKg()).toFixed(2); o.burnWant = +need.toFixed(2); o.eng = v.e1.ng > 50 && v.e2.ng > 50; }
    // TRANSFER — 오른쪽(⇒) = 앞 → 뒤 · 왼쪽(⇐) = 뒤 → 앞 · 300kg/h · 받는 쪽이 차면 멈춘다 · 화살표는 흐르는 쪽만
    {   // 옮기는 양만(엔진이 태우는 몫 없이)
      pans.fuel.fwd = 300; pans.fuel.aft = 100; pano.fuel.xfer = 'R'; o.flR = panXferFlow(); panXferStep(600); o.xR = [Math.round(pans.fuel.fwd), Math.round(pans.fuel.aft)].join(',');
      pano.fuel.xfer = 'L'; o.flL = panXferFlow(); panXferStep(1200); o.xL = [Math.round(pans.fuel.fwd), Math.round(pans.fuel.aft)].join(',');
      pans.fuel.fwd = 440; pans.fuel.aft = 300; panXferStep(600); o.xFull = [Math.round(pans.fuel.fwd), Math.round(pans.fuel.aft)].join(','); o.flFull = panXferFlow();
      pano.fuel.xfer = 'OFF'; o.flOff = panXferFlow(); }
    // 앞 묶음이 비고 TRANSFER 닫힘 → 엔진 1 멎음(연료 코크 CLOSE)
    pans.fuel.fwd = 0; pano.fuel.xfer = 'OFF'; panSysTick(0.25); o.flame = ovhdGet('fuel1');
    ovhdSet('fuel1', 'OPEN'); pans.fuel.fwd = 454; pans.fuel.aft = 454; pano.fuel.xfer = 'OFF';
    // ③ W&B
    const W0 = Object.assign({}, pans.wb), g0 = panWb().gw;
    pansAct('wb:pax+'); pansAct('wb:pax+'); pansAct('wb:pax+'); o.wbPax = Math.round(panWb().gw - g0);
    pans.wb.pax = 10; pans.wb.cargo = 1000; o.over = panWb().over;
    // 단순화 19 — 셈은 S-92 · KA-32 와 같은 하나(09a wbCalc) · 값은 예전 팬더 사본(48c panWb)으로 셈한 것과 똑같다
    //   [승무원, 승객, 화물 kg, 앞 연료, 뒤 연료] → [총중량 kg, 무게중심 m, MTOW 넘음, 무게중심 허용 안]
    { const F0 = Object.assign({}, pans.fuel), W1 = Object.assign({}, pans.wb), wc = wbCalc; let calls = 0;
      wbCalc = (...a) => { calls++; return wc(...a); };
      try {
        o.wbSame = [[[2, 0, 0, 454, 454], [3928, 3.9242107942973523, false, true]], [[2, 3, 150, 300, 120.5], [3845.5, 3.897620595501235, false, true]],
          [[3, 7, 850, 200.25, 333.75], [5084, 3.9240558615263574, true, true]], [[3, 10, 0, 0, 0], [3955, 3.76314791403287, false, false]],
          [[1, 0, 8000, 454, 454], [11843, 4.29283543021194, true, false]]].map(([[crew, pax, cargo, fwd, aft], want]) => {
          Object.assign(pans.wb, { crew, pax, cargo }); pans.fuel.fwd = fwd; pans.fuel.aft = aft;
          const R = panWb(), got = [R.gw, R.cg, R.over, R.cgOk];
          return got.every((v, i) => v === want[i]) ? 'ok' : JSON.stringify(got);
        }).join(',');
        o.wbCalls = calls;
      } finally { wbCalc = wc; Object.assign(pans.fuel, F0); Object.assign(pans.wb, W1); }
    }
    // ㉓ 성능 — 무거우면 호버 토크 · 무게(lb 몫)가 는다
    const hovHeavy = perfHoverTq().oge, wtHeavy = perfWeightLb();
    Object.assign(pans.wb, W0); const hovLight = perfHoverTq().oge, wtLight = perfWeightLb();
    o.perf = hovHeavy > hovLight * 1.2 && wtHeavy > wtLight; o.wtLb = Math.round(wtLight); o.wtWant = Math.round(16000 * panWb().gw / 3900);
    // ⑤ 경사 — 발밑이 12° 로 기운 땅
    const tf0 = terrainFtAt; terrainFtAt = (la, lo) => (la - S.lat) * 111320 * Math.tan(12 * Math.PI / 180) / 0.3048;
    o.slope = +panSlopeDeg().toFixed(1); terrainFtAt = tf0;
    // 고온 제자리비행 — T4 최대 연속 넘김 10초
    const pv0 = pantherVals; const spd0 = S.spd; S.spd = 0;
    pantherVals = () => Object.assign(pv0(), { air: true, e1: { tq: 90, ng: 98, tgt: 820, np: 100 }, e2: { tq: 90, ng: 98, tgt: 820, np: 100 } });
    delete panSt.warn.t4; panSysTick(6); panSysTick(6); o.hot = !!panSt.warn.t4;
    pantherVals = pv0; S.spd = spd0;
    // ⑥ 바퀴 — 땅에서는 올라가지 않는다 · 공중에서는 오르내림 · 끌림
    const a0 = S.alt; S.alt = 0; S.spd = 0; pano.gear = 'DN'; panGearLever(); o.wow = pano.gear;
    S.alt = 1500; S.spd = 100; panGearLever(); o.up = pano.gear; o.kUp = panGearTqK(140); o.gd = panGearDown();
    panGearLever(); o.kDn = +panGearTqK(140).toFixed(3); S.alt = a0;
    o.gearMesh = typeof _h3BuildGearAS565 === 'function' && _h3BuildGearAS565().length > 100;
    // ⑦ HYD AUX · L.G. PUMP · 차단기
    pano.hydAux = 'BYPASS'; pano.lgPump = 'EMERG'; { const c = pantherCaution(); o.cauHyd = c.has('AUX.HYD') && c.has('LG PUMP'); } pano.hydAux = 'NORM'; pano.lgPump = 'NORM';
    selectPanel('right', 'lcon', true); await new Promise(res => setTimeout(res, 800)); panrBuild(); panSysMount(); panr.gps.on = true;
    o.cbN = document.querySelectorAll('#panrad [data-lc^="brk:"]').length;
    pansAct('brk:GPS'); panrRender(); o.gpsOff = document.querySelector('#panrad [data-ld="gps1"]').textContent === '';
    pansAct('brk:GPS'); panrRender(); o.gpsOn = document.querySelector('#panrad [data-ld="gps1"]').textContent !== '';
    arc.u1.op = 'TR'; arc.u1.frq = 'MAN'; arc.u1.man = 251.0; pansAct('brk:ARC 210'); o.arcOff = arcFreq('u1') === null; pansAct('brk:ARC 210'); o.arcOn = arcFreq('u1') === 251;
    // ⑧ HF — CH 로 2182kHz · 2초 정합 중 송신 안 됨 · FDC — HDG 로 HDG 모드 · FD 막대
    panr.hf.on = true; pans.hf.ch = -1; pansAct('hfch'); o.hfF = panr.hf.f; o.hfTune = panHfTxTarget().ok; pans.hf.tune = 0; o.hfOk = panHfTxTarget().ok;
    const hs0 = hdgSelOn; pansAct('fdm:HDG'); o.fdHdg = hdgSelOn && pans.fd.on;
    { let n = 0; const c = document.createElement('canvas').getContext('2d'); const st = c.stroke; c.stroke = function () { n++; return st.call(this); };
      bankTarget = S.bnk + 15; panFdDraw(c, 100, 100, 50); o.fdBars = n; }
    if (hdgSelOn && !hs0) hdgRelease(); pans.fd.on = false;
    // ⑩ 소리
    o.snd = sndFiles().gnd + ' ' + sndFiles().air;
    // ㉖ HARPOON — ARMED 로 갑판에 닿으면 LOCKED · 갑판을 떠나면 풀림
    panSysHit('harpoon'); o.harpArm = pans.harp;
    const dk0 = _simOnDeck; _simOnDeck = true; panSysTick(0.25); o.harpLock = pans.harp; o.harpFn = panHarpoonLocked();
    _simOnDeck = false; panSysTick(0.25); o.harpOff = pans.harp; _simOnDeck = dk0;
    // ㉗ 확대 · ㉚ 조명
    const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 640;
    const lum = (x0, x1) => { const d = cv.getContext('2d').getImageData(x0, 100, x1 - x0, 300).data; let s = 0; for (let i = 0; i < d.length; i += 4 * 17) s += d[i] + d[i + 1] + d[i + 2]; return s; };
    panSysHit('z9a'); o.zoom = panZoom; pantherDrawTo(cv); o.zoomDark = lum(0, 300); panSysHit('zoomClose'); o.zoomOff = panZoom === null;
    pantherDrawTo(cv); o.plain = lum(0, 300);
    const tod0 = env.tod; env.tod = 'NIGHT';
    pano.lt.plt = 10; pantherDrawTo(cv); const hi = lum(860, 1190); pano.lt.plt = 0; pantherDrawTo(cv); const lo = lum(860, 1190);
    o.light = [hi, lo]; pano.lt.plt = 6; env.tod = tod0;
    // ㉘ 조종석 — Upper console 단추가 팬더 오버헤드를 띄운다
    o.ck = !!(CKPIT_CON.povhd && CKPIT_POP.povhd) && /povhd/.test(document.getElementById('upperc-btn').dataset.arg);
    selectPanel('right', 'map', true); S.running = run0;
    return o;
  });
  t.ok(r.oil === '97,51' && r.mgb === 88, `9α — 기름 온도 · MGB 온도는 계통 값(${r.oil} · ${r.mgb})`);
  t.ok(r.fpEmpty === 0 && r.fpWrong === 0 && r.fpXfer > 0.2, `9α 연료 압력 — 앞 묶음이 비면 0 · TRANSFER ⇒(반대쪽) 0 · ⇐(앞 묶음으로) ${r.fpXfer}`);
  t.ok(r.eng && Math.abs(r.burn - r.burnWant) < 0.05, `연료 — 36초에 ${r.burn}kg 탐(흐름 셈 ${r.burnWant}kg)`);
  t.ok(r.flR === 2 && r.xR === '250,150' && r.flL === 1 && r.xL === '350,50' && r.xFull === '454,286' && r.flFull === 0 && r.flOff === 0,
    `TRANSFER 방향 — ⇒ 10분 앞 300 · 뒤 100 → ${r.xR} · ⇐ 20분 → ${r.xL} · 앞이 차면 멈춤 ${r.xFull} · 흐름 ${r.flR}/${r.flL}/${r.flFull}/${r.flOff}`);
  t.eq(r.flame, 'CLOSE', '앞 묶음이 비고 TRANSFER OFF → 엔진 1 연료 끊김');
  t.ok(r.wbPax === 255 && r.over, `W&B — 승객 3명 +${r.wbPax}kg · 승객 10 · 화물 1000kg 이면 MTOW 넘음`);
  t.ok(r.wbSame === 'ok,ok,ok,ok,ok' && r.wbCalls === 5, `W&B — 공용 셈(wbCalc · 단순화 19)으로 총중량 · 무게중심 · 한계가 예전 팬더 값과 같다 (${r.wbSame} · ${r.wbCalls}번)`);
  t.ok(r.perf && Math.abs(r.wtLb - r.wtWant) <= 1, `성능 — 무거우면 호버 토크가 커진다 · 무게 몫 ${r.wtLb}lb`);
  t.ok(r.slope > 11 && r.slope < 13, `경사 — 발밑 12° 땅을 ${r.slope}° 로 잰다(10° 넘으면 경고)`);
  t.ok(r.hot, '고온 제자리비행 — T4 820°C 로 10초 넘게 호버하면 경고');
  t.ok(r.wow === 'DN' && r.up === 'UP' && r.kUp === 1 && !r.gd && r.kDn === 1.04 && r.gearMesh, `바퀴 — 땅에서 안 올라감 · 공중 UP(3D 바퀴 감춤) · 내리면 140kt 끌림 ×${r.kDn}`);
  t.ok(r.cauHyd, '7α — HYD AUX BY PASS → AUX.HYD · L.G. PUMP EMERG → LG PUMP');
  t.ok(r.cbN === 14 && r.gpsOff && r.gpsOn && r.arcOff && r.arcOn, `BREAKER PANEL 5α — ${r.cbN}개 · GPS · ARC 210 을 당기면 꺼지고 밀면 켜진다`);
  t.ok(r.hfF === 2.182 && r.hfTune === false && r.hfOk === true, `HF 9100 — CH ${r.hfF}MHz · 정합(TUNE) 중 송신 안 됨 → 끝나면 송신`);
  t.ok(r.fdHdg && r.fdBars >= 1, 'FDC 155 — HDG 단추로 HDG 모드 · 비행지시 막대');
  r.sndOk = ['as565-ground', 'as565-flight'].every(n => { try { return fs.statSync(path.join(ROOT, 'sounds', n + '.wav')).size > 100000; } catch (e) { return false; } });
  t.ok(/as565-ground\.wav sounds\/as565-flight\.wav/.test(r.snd) && r.sndOk === true, `소리 — 팬더 녹음(${r.snd} · ${r.sndOk})`);
  t.ok(r.harpArm === 'ARMED' && r.harpLock === 'LOCKED' && r.harpFn && r.harpOff === 'OFF', 'HARPOON — ARMED → 갑판에 닿으면 LOCKED(뜨지 않음) → 떠나면 풀림');
  t.ok(r.zoom === '9a' && r.zoomOff && r.zoomDark < r.plain, '9α 를 누르면 크게(나머지는 어둡게) · 누르면 닫힘');
  t.ok(r.light[1] < r.light[0] * 0.6, `조명 노브 — 밤에 PNL PLT 0 이면 기장 쪽 판이 어둡다(${r.light.join(' → ')})`);
  t.ok(r.ck, '3D 조종석 Upper console — 팬더 오버헤드(povhd)를 띄운다');
  // ── 교범 반영(7.8 전기 관리 · 3.3 MEM · 7.6 조종간 · 9.x 플로트 · 연료 배출) ──
  const M = await page.evaluate(async () => {
    const o = {}, w = ms => new Promise(r => setTimeout(r, ms));
    // 전기 관리 패널 — GEN 1 OFF → GEN.1 · BUS CPL / BAT RLY 1 OFF → BAT.SW1 / INV 2 OFF → INV / SHED BUS(덮개 · 두 번) / EMERGENCY CUT OFF → DC 꺼짐
    panoAct('el:gen1'); panoApply(); { const c = pantherCaution(); o.gen = [pano.el.gen1, ovhdGet('gen1'), c.has('GEN.1'), c.has('BUS CPL')].join(); }
    panoAct('el:gen1'); panoAct('el:bat1'); o.bat = pantherCaution().has('BAT.SW1'); panoAct('el:bat1');
    panoAct('el:inv2'); o.inv = pantherCaution().has('INV'); panoAct('el:inv2'); panoAct('el:inv2'); o.invBack = pano.el.inv2;
    panoAct('el:shed'); o.shed1 = pano.el.shed; panoAct('el:shed'); o.shed2 = [pano.el.shed, pantherCaution().has('SHED BUS')].join(); panoAct('el:shed');
    panoAct('el:cut'); o.cut1 = pano.el.cut; panoAct('el:cut'); panoApply(); await w(300); o.cut2 = [pano.el.cut, ovhdGet('batt'), ovhdGet('gen1'), pwrDc()].join();
    panoAct('el:cut'); panoApply(); await w(300); o.cut3 = [pano.el.cut, pwrDc()].join();
    pano.el.meter = 'BAT'; o.meter = panElMeter();
    // MEM — 셀렉터가 MEM 이 되고 · ▶ 로 넘긴다
    pano.sel = 'PRMTR'; panoAct('mem:1'); o.mem0 = [pano.sel, panoReadout(1)].join('|'); panoAct('mem:1'); panoAct('mem:1'); o.mem1 = panoReadout(1); pano.memI = 0; pano.sel = 'PRMTR';
    // 조종간 — GO AROUND · 착륙등(LAND LT 등) · 호이스트 케이블 절단(덮개 두 번) · 와이퍼
    { const g0 = gaEngage; let n = 0; gaEngage = () => { n++; }; gaOn = false; panGripPress('ga'); gaEngage = g0; o.ga = n === 1; }   // G/A 는 SIM 모드에서 걸린다 — 부르는지만
    { const r0 = gaRelease; let n = 0; gaRelease = () => { n++; }; gaOn = true; panGripPress('ga'); gaRelease = r0; gaOn = false; o.gaOff = n === 1; }
    panGripPress('ldgLt'); o.ldg = pano.ldgLt; panGripPress('ldgLt');
    panGripPress('hcut'); o.hc1 = ovhdState.cableCut; panGripPress('hcut'); o.hc2 = ovhdState.cableCut; panGripPress('hcut'); o.hc3 = ovhdState.cableCut;
    const wp0 = pano.sw.wipers; panGripPress('wiper'); o.wiper = pano.sw.wipers !== wp0; panGripPress('wiper');
    // FUEL JET 1 — 앞 묶음 연료를 버린다(분당 30kg)
    const f0 = pans.fuel.fwd; pano.fuel.jet1 = 'ON'; const sr = S.running; S.running = true; panSysTick(60); S.running = sr; pano.fuel.jet1 = 'OFF'; o.jet = Math.round(f0 - pans.fuel.fwd); pans.fuel.fwd = f0;
    // EMERG FLOAT — AUT: 90kt 아래 무장 · 넘으면 해제 · MAN: 늘 · 계기판 FLOAT 등
    const sp = S.spd, ra0 = radarAltFt; let agl = 0; radarAltFt = () => agl;
    plc.fltMode = 'AUTO'; S.spd = 0; plcFloatTick(); o.fG = panr.float;                                  // 땅 위 — 무장 안 됨
    S.spd = 85; agl = 150; plcFloatTick(); o.fL = panr.float;                                             // 200ft 아래 — 아직
    agl = 300; plcFloatTick(); o.fA = [panr.float, pantherCaution().has('FLOAT')].join();                // 80kt · 200ft 넘음 — 무장
    S.spd = 50; agl = 40; plcFloatTick(); o.fB = panr.float;                                              // 내려와도 유지(착수 대비)
    S.spd = 0; agl = 0; plcFloatTick(); o.fGnd = panr.float; radarAltFt = ra0;                            // 내려앉으면 해제
    plc.fltMode = 'MAN'; plcFloatTick(); o.fM = panr.float; plc.fltMode = 'OFF'; plcFloatTick(); o.fO = panr.float; S.spd = sp;
    return o;
  });
  t.ok(M.gen === 'OFF,OFF,true,true' && M.bat && M.inv && M.invBack === 'ON', `전기 관리 패널 — GEN 1 OFF → GEN.1 · BUS CPL (${M.gen}) · BAT RLY 1 → BAT.SW1 · INV 2 → INV`);
  t.ok(M.shed1 === 'NORM' && M.shed2 === 'SHED,true' && M.cut1 === false && M.cut2 === 'true,OFF,OFF,false' && M.cut3 === 'false,true' && /^BAT\s+2\d\.\dV$/.test(M.meter),
    `SHED BUS · EMERGENCY CUT OFF(덮개 · 두 번) — DC 꺼짐 ${M.cut2} → 해제 ${M.cut3} · 측정 ${M.meter}`);
  t.ok(/^MEM\|A 0\d$/.test(M.mem0) && /^C \d+\.\d$/.test(M.mem1), `FADEC MEM — ${M.mem0} → ${M.mem1}`);
  t.ok(M.ga && M.gaOff && M.ldg === 'ON' && M.hc1 !== 'CUT' && M.hc2 === 'CUT' && M.hc3 === 'NORM' && M.wiper, `조종간 — GO AROUND(${M.ga}/${M.gaOff}) · 착륙등(${M.ldg}) · 호이스트 케이블 절단(덮개) ${M.hc1}/${M.hc2}/${M.hc3} · 와이퍼(${M.wiper})`);
  t.ok(M.jet >= 29 && M.jet <= 36, `FUEL JET 1 — 1분에 앞 묶음 ${M.jet}kg 배출(배출 30 + 엔진 1 소모)`);
  t.ok(M.fG === 'OFF' && M.fL === 'OFF' && M.fA === 'ARMED,true' && M.fB === 'ARMED' && M.fGnd === 'OFF' && M.fM === 'ARMED' && M.fO === 'OFF',
    `EMERG FLOAT — AUTO 땅 ${M.fG} · 85kt 150ft ${M.fL} · 85kt 300ft ${M.fA} · 내려와도 ${M.fB} · 착지 ${M.fGnd} · MAN ${M.fM} · OFF ${M.fO}`);
  // ── UPPER 그림 한 장(48e) · AP 주의등(1.3.6) ──
  const U = await page.evaluate(async () => {
    const o = {}, w = ms => new Promise(r => setTimeout(r, ms));
    selectPanel('right', 'povhd', true); await w(900);
    const svg = document.querySelector('#panovhd .oc-svg'), host = document.getElementById('panovhd');
    o.n = document.querySelectorAll('#panovhd [data-lc]').length;
    if (svg) { const r = svg.getBoundingClientRect(), h = host.getBoundingClientRect(), vb = svg.viewBox.baseVal, k = Math.min(r.width / vb.width, r.height / vb.height); o.fit = vb.width * k <= h.width + 1 && vb.height * k <= h.height + 1 && k > 0; }
    o.ar = CKPIT_POP_AR.povhd;
    ocDo('sw:hydIso', 1); o.hyd1 = pano.sw.hydIso; ocDo('sw:hydIso', 1); o.hyd2 = pano.sw.hydIso; ocDo('sw:hydIso', -1); ocDo('sw:hydIso', -1);
    ocDo('gov:1', 1); o.gov0 = pano.gov[1]; ocDo('gov:1', 1); o.gov1 = pano.gov[1]; ocDo('gov:1', -1); o.gov2 = pano.gov[1];
    const s0 = pano.start[1]; ocDo('start:1', -1); o.st = pano.start[1]; pano.start[1] = s0;
    ocDo('el:cut', 1); o.cut0 = pano.el.cut; ocDo('el:cut', 1); o.cut1 = pano.el.cut; ocDo('el:cut', 1); o.cut2 = pano.el.cut;
    ocDo('fireTest', 1); ocRender(); o.ft = document.querySelector('#panovhd [data-ll="shut:1"]').classList.contains('on'); ocUp('fireTest'); ocRender(); o.ftOff = !pano.fireTest;
    ocDo('lt:plt', -1); o.lt = pano.lt.plt; ocDo('lt:plt', 1);
    ocDo('winch', 1); o.winch = pano.sw.winch; ocDo('winch', -1);
    // 큰 판(엔진 전기 제어반)은 누른 자리 둘레를 2.4배로
    { const pl = document.querySelector('#panovhd [data-lc="sel"]').closest('.lc-pl'), r = document.querySelector('#panovhd [data-lc="sel"]').getBoundingClientRect(); ocZoom(pl, 0, r.left + r.width / 2, r.top + r.height / 2); o.zw = Math.round(OC_ZM.vb[2]); ocZoom(null, 0); }
    // 스로틀(제어 사분면) — 내리면 OFF(연료 차단) · 올리면 다시 연다
    for (let i = 0; i < 11; i++) ocDo('thr:1', -1); o.thr = [pano.cock[1], pano.thr[1]].join(); ocDo('thr:1', 1); o.thr2 = [pano.cock[1], pano.thr[1]].join(); for (let i = 0; i < 10; i++) ocDo('thr:1', 1);
    // 조종간 그림(교범 7.6) — 컬렉티브 HOIST CABLE CUTTER · LANDING LIGHT · 사이클릭 GSTC/SAS · ICS ALT · 착륙등 ON/OFF/RETRACT
    { const c = panCollSvg('t'), y = panCyclicSvg('t'); panGripPress('ldgOnP'); const on = pano.ldgLt; panGripPress('ldgRetP'); const ret = pano.ldgLt; panGripPress('ldgOffP');
      o.grip = /HOIST CABLE/.test(c) && /WINDSHIELD WIPER/.test(c) && /GO AROUND/.test(c) && /GSTC\/SAS/.test(y) && /ICS ALT/.test(y) && /CARGO SLING/.test(y) && on === 'ON' && ret === 'RET'; }
    // 모든 컨트롤을 한 번씩 — 예외 없이
    const n0 = _swallowByFile().filter(f => /48e/.test(f.file)).reduce((a, f) => a + f.n, 0);
    document.querySelectorAll('#panovhd [data-lc]').forEach(e => { const id = e.dataset.lc; if (id === 'fireTest') return; ocDo(id, 1); ocDo(id, -1); }); ocRender();
    o.sw = _swallowByFile().filter(f => /48e/.test(f.file)).reduce((a, f) => a + f.n, 0) - n0;
    pano.el.cut = false; pano.el.shed = 'NORM'; panoApply();
    // AP 주의등 — ALT 걸면 V/S·ALT 아래 칸 · C(컬렉티브 채널)
    S.spd = 90; if (!altHoldOn) toggleAltHold(); const a = panApState(); o.ann = [a.VA[1], a.C[0]].join(); if (altHoldOn) toggleAltHold();
    selectPanel('right', 'map', true);
    return o;
  });
  t.ok(U.n > 35 && U.fit && Math.abs(U.ar - 1400 / 720) < 0.01 && U.thr === 'SHUT,0' && U.thr2 === 'OPEN,10' && U.grip && U.zw <= 1400 / 2.4 + 3, `UPPER — 그림 한 장(컨트롤 ${U.n}개)이 창에 다 들어간다(${U.fit}) · 조종석 팝아웃 비율 ${U.ar.toFixed(2)} · 스로틀 ${U.thr} → ${U.thr2} · 조종간 그림 ${U.grip} · 큰 판 확대 폭 ${U.zw}`);
  t.ok(U.hyd1 === 'OFF' && U.hyd2 === 'CUT' && U.gov0 === 'AUTO' && U.gov1 === 'MANU' && U.gov2 === 'AUTO' && U.st === 'IDLE' && U.cut0 === false && U.cut1 === true && U.cut2 === false && U.ft && U.ftOff && U.lt === 5 && U.winch === 'ON',
    `UPPER 조작 — HYD ISOLATE ${U.hyd1}/${U.hyd2} · GOV 덮개 ${U.gov0}→${U.gov1}→${U.gov2} · 시동 ${U.st} · CUT OFF 덮개 · FIRE TEST · 조명 · WINCH`);
  t.ok(U.sw === 0, `UPPER — 모든 컨트롤 조작에 삼킨 예외 없음(${U.sw})`);
  t.ok(U.ann === 'true,true', `AP 주의등 — ALT 걸면 ALT · C 켜짐(${U.ann})`);
  // 전기 관리는 하부 콘솔 아래(가로) · ALT(MGB 교류 발전기)
  const EL = await page.evaluate(async () => {
    const o = {}, w = ms => new Promise(r => setTimeout(r, ms));
    selectPanel('right', 'lcon', true); await w(900);
    o.inLower = !!PAN_HIT['el:alt'] && !document.querySelector('#panrad [data-lc^="el:"]') && !document.querySelector('#panovhd [data-lc^="el:"]');   // 계기판(센터 콘솔) 아래
    ocDo('el:alt', -1); o.alt = [pano.el.alt, pantherCaution().has('ALT')].join(); ocDo('el:alt', 1); ocDo('el:alt', 1); o.altBack = pano.el.alt;
    // 계기판 부분 팝아웃 — 누른 자리로 부분을 고른다 · 전기 패널 부분 그림을 누르면 그 스위치
    o.parts = [panPartAt(100, 300), panPartAt(1000, 300), panPartAt(600, 300), panPartAt(600, 700)].join() + '|' + ['panfl', 'panfr', 'panmid', 'panel'].every(k => !!document.getElementById(k + '-wrap') && !!CKPIT_POP[k]);
    { const c = document.createElement('canvas'); c.className = 'pan-part-cv'; c.style.cssText = 'position:fixed;left:0;top:0;width:620px;height:110px;z-index:99999'; c.width = 620; c.height = 110; document.body.appendChild(c);
      _panPartDraw(c, 'panel'); const [bx, by, bw, bh] = PAN_HIT['el:bat1'], x = bx + bw / 2, y = by + bh * 0.8, r = c.getBoundingClientRect();
      const cx = r.left + (c._pan.e + x * c._pan.a) * r.width / c.width, cy = r.top + (c._pan.f + y * c._pan.a) * r.height / c.height;
      const b0 = pano.el.bat1; c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: cx, clientY: cy, button: 0 })); o.tap = [b0, pano.el.bat1].join(); pano.el.bat1 = 'ON'; c.remove(); }
    pano.el.meter = '~A'; o.m = panElMeter(); pano.el.meter = 'BAT';
    selectPanel('right', 'map', true);
    return o;
  });
  t.ok(EL.inLower && EL.alt === 'OFF,true' && EL.altBack === 'ON' && /^~A /.test(EL.m) && EL.parts === 'panfl,panfr,panmid,panel|true' && EL.tap === 'ON,OFF',
    `전기 관리 — 계기판 아래 · ALT OFF → ALT 등(${EL.alt}) · RST → ${EL.altBack} · 측정 ${EL.m} · 부분 팝아웃 ${EL.parts} · 부분 그림에서 BAT RLY1 아래로 ${EL.tap}`);
  // 부조종사석 사진 — HSI 아래 방위 지침 · 코스 소스 셀렉터 · HSI HDG/CRS 노브
  const NV = await page.evaluate(() => {
    const o = {}; const ns0 = navSrc;
    panNavSel('L', 'b1'); o.b1 = pano.nav.L.b1; panNavSel('L', 'b1');
    panNavSel('L', 'b2'); o.b2 = pano.nav.L.b2; panNavSel('L', 'b2');
    pano.nav.L.crs = 'NAV'; panNavSel('L', 'crs'); o.crs = [pano.nav.L.crs, navSrc].join(); panNavSel('L', 'crs'); o.crs2 = [pano.nav.L.crs, navSrc].join();
    o.hits = ['nav:b1:L', 'nav:crs:R', 'hsi:hdg:L', 'hsi:crs:R'].every(k => !!PAN_HIT[k]);
    const h0 = selHdg; applyDelta('hdg', 5); o.hdg = ((selHdg - h0 + 360) % 360); applyDelta('hdg', -5);
    o.ptr = JSON.stringify(Object.keys(panBrgPtrs('L')));
    try { setNavSrc(ns0); } catch (e) { /* 그만 */ }
    return o;
  });
  t.ok(NV.b1 === 'TK' && NV.b2 === 'BRG' && NV.crs === 'VOR,NAV1' && NV.crs2 === 'NAV,FMS' && NV.hits && NV.hdg === 5 && NV.ptr === '["p1","p2"]',
    `HSI 셀렉터 — ◆ ${NV.b1} · ▲ ${NV.b2} · CRS ${NV.crs} → ${NV.crs2} · HDG 노브 +${NV.hdg}° · 방위 지침 ${NV.ptr}`);
  // 경고등(단순화 17) — 공통 그리기(00-console.js lampDraw)가 예전 _panLamp 와 같은 화소(글이 길면 줄여 맞춤 · 어둡게)
  const LP = await page.evaluate(() => lampDiffAll(_panLamp, lampOldPan, [[40, 13, 'BATT', true, '#ffb000'], [40, 13, 'BATT', false, '#ffb000'], [30, 12, 'XMSN OIL P', true, '#ff3b30'],
    [36, 13, 'LAND LT', true, '#3cff6a', true], [14, 13, '', true, '#ffb000', true], [14, 13, '', false, '#ffb000']]));
  t.ok(LP === 0, `경고등 그리기 — 공통 lampDraw 가 예전 팬더 등과 같은 화소(다른 화소 ${LP})`);
  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
