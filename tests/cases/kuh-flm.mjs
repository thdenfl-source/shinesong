// 흰수리 교범 도표(36e-kuhflm.js · 09h PERF · 01-state.js kuhAutoRod) — 사용자가 올린 교범 도표 정리 자료의 예제와 맞춰 본다
//   W/B CALC(종 · 횡 무게중심 · 한계) · EAFT(E-AUX — 806lb · VNE 130 · 착빙 금지) · 7-18 속도 수정 · ATF/ETF 토크 계수 · MGB 한계 · 자동회전 · 블레이드 실속
//   PERF 보완(36e ⑥) — MTA 10 · 2.5분 표 · 한 엔진 정격 · 바퀴 높이 · 최대 호버 높이 · 착빙 · 항력 ΔF · 맞바람 · 순항 훑기 · VNE 동력/무동력 · 연료 흐름 · 도표
export const name = '흰수리 교범 도표';

export async function run(page, t) {
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms)), o = {};
    o.kuh = !!KUH_HUMS;
    // ── W/B — 자료의 예(기본 12,068lb @186.5 · 조종사 둘 · 3 · 4열 200lb · 연료 FWD 500 · MAIN 1,390 · AFT 500 · E-AUX 없음 → 15,258lb · 183.3in)
    const keepE = fuelCfg.eaux;
    kuhWbReset(); fuelCfg.eaux = false;
    // 연료는 가용(지시) 값으로 센다 — 집합 탱크는 실제 = 지시 + 불가용(FT1 61 · FT2 48)
    Object.assign(fuel, { fwd: 500, ft1: 695 + 61, ft2: 695 + 48, aft: 500, f5: 0, auxL: 0, auxR: 0 });
    const A = kuhWbCalc(); o.ex = { gw: A.gw, long: +A.long.toFixed(2), lat: +A.lat.toFixed(2), st: A.latSt, ok: A.ok, fuel: A.fuel };
    // 호이스트(횡 팔 BL +56.4in — FLM 1.4 p3 그림 2) 500lb — 오른쪽(+)으로 무게중심이 옮겨 주의 · 최대 총중량은 외부 하중 19,700lb
    Object.assign(fuel, { fwd: 0, ft1: 150 + 61, ft2: 150 + 48, aft: 0, f5: 0 });
    const H = kuhWbCalc(Object.assign({}, KUH_WB_DEF, { hoist: 500, crewHoist: 300, copilot: 0, r3: 0, r4: 0 }));
    o.hoist = { lat: +H.lat.toFixed(2), st: H.latSt, max: H.maxGw };
    o.lim = [kuhCgLim(12240), kuhCgLim(14881), kuhCgLim(13263), kuhCgLim(18000)].map(x => [+x.fwd.toFixed(2), +x.aft.toFixed(2)]);
    // E-AUX 를 달면 806lb 하드웨어 + 그 연료(팔 252in)
    fuelCfg.eaux = keepE; fuelReset();
    const E1 = kuhWbCalc(); fuelEauxToggle(); const E0 = kuhWbCalc(); fuelEauxToggle();
    o.eaftWt = Math.round(E1.gw - E0.gw); o.eaftFuel = Math.round(fuelAux());
    // W/B 연료 — 가득이면 가용 2,462(기내) + 1,120(EAFT 압력식) · 실제로 실린 2,571 + 1,152 가 아니다
    o.wbFull = [Math.round(E1.fuel), Math.round(E0.fuel), Math.round(kuhWbCalc().fuel)];
    // 무동력 VNE — FLM 1.2.1 그림 1(기압고도 · 외기) · E-AUX 110 · 없으면 120 에서 자른다(SIM: 토크 10% 아래 자동회전일 때 IAS · VNE 경고)
    { const so0 = simModeOn; if (!simModeOn) toggleSimMode(true); const tq0 = S.tq;
      S.tq = 60; const pwr = simVneLim(); S.tq = 5; const off = simVneLim();
      fuelEauxToggle(); const offNo = simVneLim(), onNo = simVne(), ref = kuhVneOff(densityAltFt(S.alt || 0, oatNowC()), false); fuelEauxToggle();
      S.tq = tq0; if (!so0) toggleSimMode(false);
      o.vneSim = { pwr: Math.round(pwr), off: Math.round(off), offNo: +offNo.toFixed(1), onNo: +onNo.toFixed(1), ref: +Math.min(ref, onNo).toFixed(1) }; }
    // 그림 1 의 예 — 10,000ft · −10°C 약 117.5 · 14,000ft · 10°C 약 107 · 저고도 · 저온은 상한(120 · EAFT 110)
    o.offChart = [kuhVneOff(densityAltFt(10000, -10), false), kuhVneOff(densityAltFt(14000, 10), false), kuhVneOff(densityAltFt(0, -20), false),
                  kuhVneOff(densityAltFt(0, -20), true), kuhVneOff(densityAltFt(14000, 10), true), kuhVneOff(densityAltFt(5000, 0), false)].map(v => +v.toFixed(2));
    // ── CDU PERF 'W/B' 탭 — 단추 · PERF 총중량에 넣기 ──
    selectPanel('mid', 'cdu', true);
    CDU_ACT.switchMode('PERF'); await w(20); CDU_ACT.perfSetTab('W/B'); await w(20);
    const area = () => document.getElementById('mainContentArea');
    o.tab = /W\/B/.test(area().textContent) && !!area().querySelector('svg #kuhwb-pt') && /LAT CG/.test(area().textContent);
    const gw0 = kuhWbCalc().zfw;   // 연료를 뺀 무게로 잰다 — 바쁘면 누름 · 잼 사이에 연료가 타 총중량이 1lb 준다(tests/flaky.md)
    area().querySelector('[data-act="kuhWbSet"][data-arg=\'["r2",50]\']').click(); await w(20);
    o.add = Math.round(kuhWbCalc().zfw - gw0);
    o.gwShown = (document.getElementById('kuhwb-gw') || {}).textContent;
    const keepWt = CDU_PERF.perfData.weight;
    area().querySelector('[data-act="kuhWbApply"]').click(); await w(20);
    o.applied = { w: CDU_PERF.perfData.weight, now: Math.round(CDU_PERF.perfGwNow()), gw: Math.round(kuhWbCalc().gw) };
    CDU_ACT.kuhWbReset(); CDU_PERF.perfData.weight = keepWt;
    // ── EAFT — VNE 130 · PERF E-AUX 는 장착과 하나 · 착빙 알림 ──
    const so = simModeOn; if (!simModeOn) toggleSimMode(true);
    o.vneE = [kuhEaftOn(), simVneLim()];
    CDU_ACT.perfSetTab('Config'); await w(20); CDU_ACT.perfCfgSet('eaux'); await w(20);
    { const tq0 = S.tq; S.tq = 60;   // 동력 비행에서 잰다 — 토크 10% 아래면 무동력 VNE(그림 1 · 120 이하)가 따로 걸린다
      o.vneOff = [kuhEaftOn(), fuelCfg.eaux, perfSnap().eaft, Math.round(simVneLim())]; S.tq = tq0; }
    CDU_ACT.perfCfgSet('eaux'); await w(20);
    o.vneBack = [kuhEaftOn(), Math.round(perfSnap().vne)];
    const g0 = _simOnGnd, c0 = envIce.cond; _simOnGnd = false; envIce.cond = true; _kuhEaftIceTick();
    o.iceToast = [...document.querySelectorAll('.ui-toast')].some(e => /EAFT ICING FLIGHT PROHIBITED/.test(e.textContent));
    envIce.cond = c0; _kuhEaftIceTick(); _simOnGnd = g0;
    // ── 7-18 속도 수정 — 상승 1,000fpm · 60kt 는 +2.0(교범 예) · 자동회전은 속도계가 높게 읽는다 · 수평은 같다 ──
    o.corr = { ex: kuhIasCorr(60, 1000, 60), hi: kuhIasCorr(60, 2400, 90), lvl: kuhIasCorr(100, 0, 50), auto: kuhIasCorr(70, -2500, 1) };
    const sv = { vs: S.vs, tq: S.tq };
    S.vs = -2500; S.tq = 1; o.showAuto = kuhIasShown(70);
    S.vs = 0; o.showLvl = kuhIasShown(100);
    S.vs = 1000; S.tq = 60; o.showClimb = kuhIasShown(62);
    kuhIasToggle(); S.vs = -2500; S.tq = 1; o.showOff = kuhIasShown(70); kuhIasToggle();
    Object.assign(S, sv);
    // ── ATF/ETF — 0.96 이면 30°C 에서 0.961(교범 예) · 35°C 위는 그대로 · SIM 가용 토크도 준다 ──
    o.tr = [kuhTqRatio(30, 0.96), kuhTqRatio(40, 0.96), kuhTqRatio(-10, 0.96), kuhTqRatio(15, 1)].map(x => +x.toFixed(3));
    const m0 = mtaNow(), keepAtf = kuhFlm.atf;
    kuhFlm.atf = 0.9; const m1 = mtaNow(), P9 = perfSnap(); kuhFlm.atf = keepAtf;
    o.atf = { m0, m1, tr: P9.tr, rat: kuhTqRatioNow() };
    // ── PERF — MGB · 자동회전 · 블레이드 실속 ──
    const P = perfSnap();
    o.perf = { mta: P.mta, eng: P.eng, cap: P.mgbCap, auto: P.autoRod, glide: P.glide, stall: P.stall };
    CDU_ACT.perfCfgSet('tql', 'S2.5M'); o.s25 = { mta: perfSnap().mta, cap: perfSnap().mgbCap }; CDU_ACT.perfCfgSet('tql', 'D30M');
    o.stallEx = kuhStallIas(60, 15000, densityAltFt(5000, 20), 160);
    o.stall0 = kuhStallIas(0, 18000, 0, 140);
    // SIM 후퇴익 실속 — 경사 60° 면 VNE 보다 낮은 속도에서 시작한다(10° 아래는 VNE 그대로)
    const b0 = S.bnk; S.bnk = 5; o.rbs5 = [simRbsIas(), simVne()]; S.bnk = 60; o.rbs60 = simRbsIas(); S.bnk = b0;
    // MFD Helicopter Performance — 교범 도표 줄
    const seen = [], f = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (x, ...a) { seen.push(String(x)); return f.call(this, x, ...a); };
    try { const cv = document.createElement('canvas'); cv.width = 1000; cv.height = 630; perfMfdDraw(cv.getContext('2d'), 0, 0, 1000, 630); } finally { CanvasRenderingContext2D.prototype.fillText = f; }
    o.mfd = ['AUTO ROD 75 kt · GLIDE', 'BLADE STALL 30/45/60°', 'CG LONG · LAT'].every(k => seen.includes(k));
    if (!so) toggleSimMode(false);
    CDU_ACT.switchMode('HOME');
    return o;
  });
  const near = (a, b, d) => Math.abs(a - b) <= d;
  t.ok(r.kuh, '흰수리(aw189)');
  t.ok(r.ex.gw === 15258 && near(r.ex.long, 183.3, 0.06) && near(r.ex.lat, 0.01, 0.01) && r.ex.st === 'SAFE' && r.ex.ok,
    `W/B — 자료의 예와 같다(15,258lb · 종 183.3in · 횡 +0.01in SAFE) — ${r.ex.gw} · ${r.ex.long} · ${r.ex.lat} ${r.ex.st}`);
  t.ok(r.hoist.st === 'CAUTION' && r.hoist.lat > 3.15 && r.hoist.lat <= 3.54 && r.hoist.max === 19700,
    `호이스트 — 오른쪽으로 옮겨 CAUTION(+3.15 ~ +3.54in) · 최대 총중량 19,700lb (${r.hoist.lat} ${r.hoist.st} · ${r.hoist.max})`);
  t.eq(JSON.stringify(r.lim), JSON.stringify([[189, 189], [177.2, 195.3], [184.43, 195.3], [177.2, 195.3]]), '종 무게중심 한계 — 12,240lb 189.0 · 14,881lb 앞 177.2 · 13,263lb 뒤 195.3(앞은 그 사이 직선)');
  t.ok(r.eaftWt === 806 + r.eaftFuel && r.eaftFuel === 1120, `E-AUX — 하드웨어 806lb + 그 가용 연료(${r.eaftFuel}lb — 압력식 1기 560)만큼 무겁다 (${r.eaftWt}lb)`);
  t.eq(r.wbFull.join(), '3582,2462,3582', 'W/B 연료는 가용 연료 — 가득이면 기내 2,462 + EAFT 1,120(불가용 109 · 32 는 빼고)');
  t.ok(r.vneSim.pwr === 130 && r.vneSim.off === 110 && near(r.vneSim.offNo, r.vneSim.ref, 0.05) && r.vneSim.offNo <= 120 && r.vneSim.offNo < r.vneSim.onNo,
    `SIM VNE 경고 — E-AUX 동력 130 · 무동력(토크 10% 아래) 110 · E-AUX 없으면 무동력 = 그림 1(120 이하) (${JSON.stringify(r.vneSim)})`);
  { const c = r.offChart;
    t.ok(near(c[0], 117.5, 0.3) && near(c[1], 107, 0.3) && c[2] === 120 && c[3] === 110 && near(c[4], c[1], 0.01) && c[5] === 120,
      `무동력 VNE(FLM 1.2.1 그림 1) — 10,000ft · −10°C ${c[0]} · 14,000ft · 10°C ${c[1]} · 저고도 · 저온 ${c[2]} · EAFT ${c[3]}(높으면 그림 값 ${c[4]}) · 5,000ft · 0°C ${c[5]}`); }
  t.ok(r.tab && r.add === 50 && /,/.test(r.gwShown || ''), `CDU PERF 'W/B' 탭 — 칸 단추(2열 +50lb → +${r.add}) · 종 · 횡 도표`);
  t.ok(r.applied.w === String(r.applied.gw) && near(r.applied.now, r.applied.gw, 1), `PERF GW ← W/B 총중량(${JSON.stringify(r.applied)})`);
  t.ok(r.vneE[0] && r.vneE[1] <= 130 && !r.vneOff[0] && !r.vneOff[1] && !r.vneOff[2] && r.vneOff[3] > 130 && r.vneBack[0] && r.vneBack[1] === 130,
    `E-AUX 를 달면 VNE 130 KIAS — PERF E-AUX 단추가 장착(CDU Fuel Configuration)과 하나 (${JSON.stringify([r.vneE, r.vneOff, r.vneBack])})`);
  t.ok(r.iceToast, 'E-AUX 장착 · 착빙 조건 — EAFT ICING FLIGHT PROHIBITED 알림');
  t.ok(near(r.corr.ex, 2.0, 0.01) && near(r.corr.hi, 9.5, 0.01) && r.corr.lvl === 0 && near(r.corr.auto, -10.5, 0.01),
    `7-18 속도 수정 — 상승 60kt +2.0(교범 예) · 1,700fpm 넘는 상승 +9.5 · 수평 0 · 자동회전 70kt −10.5 (${JSON.stringify(r.corr)})`);
  t.ok(r.showAuto > 75 && r.showLvl === 100 && near(r.showClimb, 60, 0.3) && r.showOff === 70,
    `PFD 속도계 — 자동회전에서 높게(CAS 70 → ${r.showAuto.toFixed(1)}) · 수평 같다 · 상승 CAS 62 → ${r.showClimb.toFixed(1)} · 끄면 그대로`);
  t.eq(r.tr.join(' / '), '0.961 / 0.96 / 0.984 / 1', 'ATF/ETF → 토크 비 — 0.96 이면 30°C 0.961(교범 예) · 35°C 위 0.96 · 추우면 손실이 덜하다');
  t.ok(r.atf.m1 < r.atf.m0 && r.atf.tr < 1 && r.atf.rat === 1, `ATF 0.90 이면 SIM 가용 토크(MTA)도 준다 (${r.atf.m0.toFixed(1)} → ${r.atf.m1.toFixed(1)}%)`);
  t.ok(r.perf.cap && r.perf.mta === 114 && r.s25.mta > 114 && !r.s25.cap, `MGB — D30M 114% 로 묶인다(엔진 ${r.perf.eng.toFixed(1)}%) · S2.5M 은 165% 까지 (${r.s25.mta.toFixed(1)}%)`);
  t.ok(r.perf.auto >= 2150 && r.perf.auto <= 2450 && near(r.perf.glide, 0.64, 0.03),
    `PERF Cruise — 자동회전 최소 강하율 75kt ${r.perf.auto}fpm · 최대 활공 100kt ${r.perf.glide} NM/1,000ft(교범 3.2 — 2,250 · 0.64)`);
  t.ok(r.perf.stall && r.perf.stall[0] > r.perf.stall[1] && r.perf.stall[1] > r.perf.stall[2] && near(r.stallEx, 100.8, 0.5) && r.stall0 === 140,
    `블레이드 실속 시작 속도 — 경사가 클수록 낮다(${r.perf.stall.join(' · ')}kt) · 5,000ft 20°C 15,000lb 60° ${r.stallEx.toFixed(1)}kt · 경사 0 이면 VNE`);
  t.ok(r.rbs5[0] === r.rbs5[1] && r.rbs60 < r.rbs5[1] - 20, `SIM 후퇴익 실속 — 경사 5° 는 VNE(${r.rbs5[1].toFixed(0)}) · 60° 는 ${r.rbs60.toFixed(0)}kt 부터`);
  t.ok(r.mfd, 'MFD Helicopter Performance — 자동회전 · 블레이드 실속 · 무게중심 줄');
  // ── PERF 보완(36e ⑥) — 올린 자료의 셈 ──
  const q = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms)), o = {};
    const pd = CDU_PERF.perfData, PR = CDU_PERF.perfResults, keepPd = { ...pd }, keepCfg = { ...perfCfg }, keepWb = { ...kuhWb };
    pd.alt = '0'; pd.temp = '15'; pd.weight = '18300'; fuelReset();
    const P0 = perfSnap();
    o.k = [+PR.mta10 / +PR.mta30, +PR.mta25 / +PR.mta30];
    pd.temp = '-20'; perfSnap(); o.kCold = [+PR.mta10 / +PR.mta30, +PR.mta25 / +PR.mta30]; pd.temp = '15';
    // TQ-L — S2.5M · S10M 은 한 엔진(호버 요구 ×2) · OEI MAX GW 는 그 한 엔진 정격의 반
    perfCfg.tql = 'S2.5M'; const P25 = perfSnap(); perfCfg.tql = 'S10M'; const P10 = perfSnap(); perfCfg.tql = 'D30M';
    o.tql = { x: [P0.oeiX, P25.oeiX], oge: [P0.oge, P25.oge], mta25: P25.mta, mta10: P10.mta, oei: [P25.oei, P10.oei], gw: [P0.aeoOge, P25.oeiOge, P10.oeiOge], s25cap: P25.mgbCap };
    // 바퀴 높이 · 최대 호버 높이
    perfCfg.wh = 2; const W2 = perfSnap(); perfCfg.wh = 60; const W60 = perfSnap(); perfCfg.wh = 10;
    o.wh = { i2: W2.ige, i10: P0.ige, i60: W60.ige, oge: P0.oge, igeAt: [kuhIgeAt(82, 91, 2), kuhIgeAt(82, 91, 5), kuhIgeAt(82, 91, 35)] };
    o.ht = [kuhMaxHovHt(100, 82, 91), kuhMaxHovHt(70, 82, 91), kuhMaxHovHt(82, 82, 91), kuhMaxHovHt(80, 82, 91), P0.maxHovHt];
    // 착빙 — 호버 +4% · 순항 ×1.16
    perfCfg.ice = true; const PI = perfSnap(); perfCfg.ice = false;
    o.ice = { oge: [P0.oge, PI.oge], ff: [P0.ffEnd, PI.ffEnd], oei: [P0.oeiMin, P0.oeiMax, PI.oeiMin, PI.oeiMax], rng: [P0.rngNm, PI.rngNm] };
    // 외부 하중 — MAX GW 19,700
    kuhWb.ext = true; const PE = perfSnap(); kuhWb.ext = keepWb.ext;
    o.ext = [P0.gwCap, PE.gwCap, PE.aeoIge];
    // VNE · 항력 · 연료 흐름
    o.vne = [kuhVne(0, 15000, false), kuhVne(8000, 18000, false), kuhVne(0, 15000, true), kuhVne(30000, 20000, false)];
    o.simVne = [simVne(0), kuhVne(densityAltFt(0, oatNowC() + 1.98 * (S.alt || 0) / 1000), perfWeightLb(), false).on];
    o.drag = [kuhDragTq(132, 10), kuhDragDf({ eaux: true, srch: true }), kuhDragDf({ efsX: true, flirX: true, cmdsX: true })];
    o.ff = [kuhFfPph(60, 0, 10, false, false), 2 * fuelFlowAtTq(60), kuhFfPph(60, 0, 10, true, true), kuhFfPph(60, 12000, 10, false, false), kuhFfPph(60, 0, 30, false, false)];
    // 순항 — 항력 · 맞바람 · Vh · OEI · ROC
    perfCfg.srch = true; perfCfg.hoist = true; const PD = perfSnap(); perfCfg.srch = false; perfCfg.hoist = false;
    perfCfg.hw = 30; const PW = perfSnap(); perfCfg.hw = 0;
    const tqAt = (P, v) => (P.curve.find(c => c[0] === v) || [0, NaN])[1];
    o.crz = { end: P0.endSpd, rng: P0.rngSpd, vh: P0.vh, vne: P0.vne, mcp: P0.mcp, vhTq: tqAt(P0, P0.vh), df: [P0.drag, PD.drag], tq120: [tqAt(P0, 120), tqAt(PD, 120)],
              hw: [PW.rngSpd, PW.rngNm, P0.rngNm], roc: [P0.roc, P0.rocOei], oei: [P0.oeiMin, P0.oeiMax], vneOff: P0.vneOff };
    // 높고 더우면 — OEI 로 수평 비행을 못 한다 · OEI 상승률 음수
    pd.alt = '8000'; pd.temp = '30'; const PH = perfSnap();
    o.hot = { oeiMin: PH.oeiMin, rocOei: PH.rocOei, ht: PH.maxHovHt };
    // 화면 — Config(ICING · 바퀴 높이 · 맞바람 · ΔF) · Hover(도표 · 최대 호버 높이) · Cruise(도표 · 줄)
    selectPanel('mid', 'cdu', true);
    CDU_ACT.switchMode('PERF'); await w(20); CDU_ACT.perfSetTab('Config'); await w(20);
    const area = () => document.getElementById('mainContentArea');
    o.cfgUi = ['ICING', 'WHEEL HT', 'HEADWIND', 'EFS OFF', 'FLIR OFF', 'CMDS OFF'].every(k => area().textContent.includes(k));
    area().querySelector('[data-act="perfStep"][data-arg=\'["wh",2]\']').click(); await w(20);
    o.whClick = [perfCfg.wh, (document.getElementById('perf-wh') || {}).textContent];
    perfCfg.wh = 10; CDU_ACT.perfSetTab('Cruise'); await w(20);
    o.hotTxt = /NO OEI LEVEL FLT/.test(area().textContent) && /VNE ON \/ OFF/.test(area().textContent) && !!area().querySelector('#kuhcrz-cur');
    pd.alt = '0'; pd.temp = '15'; CDU_ACT.perfSetTab('Hover'); await w(20);
    o.hovUi = !!area().querySelector('svg polyline') && /MAX HOVER HT/.test(area().textContent) && (document.getElementById('perf-maxht') || {}).textContent === 'OGE';
    const seen = [], f = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (x, ...a) { seen.push(String(x)); return f.call(this, x, ...a); };
    try { const cv = document.createElement('canvas'); cv.width = 1000; cv.height = 630; perfMfdDraw(cv.getContext('2d'), 0, 0, 1000, 630); } finally { CanvasRenderingContext2D.prototype.fillText = f; }
    o.mfd = ['MAX HOVER HT (IGE 10 ft)', 'VNE ON / OFF', 'Vh · MCP', 'OEI SPD MIN – MAX', 'MAX ROC AEO / OEI', 'FUEL FLOW END / RNG', 'DRAG ΔF · ICING'].every(k => seen.includes(k));
    // SIM OEI 정격 — 교범 표의 2.5분 ÷ 30분 비
    { const m0 = simOeiMode, t0 = simOeiT; simOeiMode = 'HI'; simOeiT = 0; o.simOei = [simOeiTqLim() / mtaNow() / simOeiAcK(), kuhMtaKNow().k25, simOeiMode]; simOeiMode = m0; simOeiT = t0; }
    CDU_ACT.switchMode('HOME');
    Object.assign(pd, keepPd); Object.assign(perfCfg, keepCfg); Object.assign(kuhWb, keepWb); fuelReset();
    return o;
  });
  t.ok(near(q.k[0], 132 / 127, 0.002) && near(q.k[1], 137 / 127, 0.002) && near(q.kCold[0], 134 / 133, 0.002) && near(q.kCold[1], 135 / 133, 0.002),
    `MTA(10) · MTA(2.5) — 교범 표의 30분 대비 비(해면 15°C ${q.k.map(x => x.toFixed(3)).join(' · ')} · −20°C ${q.kCold.map(x => x.toFixed(3)).join(' · ')})`);
  t.ok(q.tql.x[0] === 1 && q.tql.x[1] === 2 && near(q.tql.oge[1], 2 * q.tql.oge[0], 0.01) && q.tql.mta25 > q.tql.mta10 && !q.tql.s25cap &&
       near(q.tql.oei[0], q.tql.mta25 / 2, 0.01) && q.tql.oei[1] < q.tql.oei[0] && q.tql.gw[1] < q.tql.gw[0] && q.tql.gw[2] < q.tql.gw[1],
    `TQ-L S2.5M · S10M — 한 엔진 정격(${q.tql.mta25.toFixed(1)} · ${q.tql.mta10.toFixed(1)}%) · 호버 요구 ×2(OGE ${q.tql.oge[0].toFixed(1)} → ${q.tql.oge[1].toFixed(1)}) · OEI MAX GW OGE ${q.tql.gw[1]} · ${q.tql.gw[2]} lb`);
  t.ok(q.wh.i2 < q.wh.i10 && q.wh.i10 < q.wh.oge && near(q.wh.i60, q.wh.oge, 0.01) && near(q.wh.igeAt[0], 82 * 0.855 / 0.918, 0.01) && near(q.wh.igeAt[1], 82 * 0.88 / 0.918, 0.01) && q.wh.igeAt[2] > 82 && q.wh.igeAt[2] < 91,
    `바퀴 높이 IGE — 2ft ${q.wh.i2.toFixed(1)} < 10ft ${q.wh.i10.toFixed(1)} < OGE ${q.wh.oge.toFixed(1)} · 60ft 면 OGE (자료 비 0.855 · 0.880 · 0.918 · 1)`);
  t.ok(q.ht[0] === 999 && q.ht[1] === 0 && near(q.ht[2], 10, 0.1) && q.ht[3] > 5 && q.ht[3] < 10 && q.ht[4] === 999,
    `최대 호버 높이 — 가용 ≥ OGE 면 OGE · 2ft 요구보다 모자라면 NO HOVER · IGE(10ft)와 같으면 10ft · 사이는 이어 붙인다 (${q.ht.join(' · ')})`);
  t.ok(near(q.ice.oge[1] - q.ice.oge[0], 4, 0.05) && q.ice.ff[1] > q.ice.ff[0] * 1.05 && q.ice.rng[1] < q.ice.rng[0] && q.ice.oei[2] > q.ice.oei[0] && q.ice.oei[3] < q.ice.oei[1],
    `ICING — 호버 +4% · 순항 ×1.16(체공 연료 ${Math.round(q.ice.ff[0])} → ${Math.round(q.ice.ff[1])}pph · OEI 속도 ${q.ice.oei[0]}–${q.ice.oei[1]} → ${q.ice.oei[2]}–${q.ice.oei[3]}kt)`);
  t.ok(q.ext[0] === 19200 && q.ext[1] === 19700 && q.ext[2] > 19200, `외부 하중(W/B EXT) — MAX GW 19,700 (${q.ext.join(' · ')})`);
  t.ok(near(q.vne[0].on, 156, 0.01) && near(q.vne[0].off, 120, 0.01) && near(q.vne[1].on, 140.5, 0.01) && near(q.vne[1].off, 119.5, 0.01) &&
       q.vne[2].on === 130 && q.vne[2].off === 110 && q.vne[3].on === 90 && q.vne[3].off === 90 && near(q.simVne[0], q.simVne[1], 0.01),
    `VNE 동력/무동력 — 해면 15,000lb 156/120 · DA 8,000 18,000lb 140.5/119.5 · E-AUX 130/110(교범 5.24 · 1.2.1 그림 1) · 바닥 90/90 · SIM VNE 도 같은 식(${q.simVne[0].toFixed(1)}kt)`);
  t.ok(near(q.drag[0], 8.2, 0.001) && near(q.drag[1], 5.99, 0.001) && near(q.drag[2], -2.55, 0.001),
    `항력 ΔF — 10 sq ft 면 132kt TAS 에서 8.2% · E-AUX+SRCH ${q.drag[1]} · EFS · FLIR · CMDS 떼면 ${q.drag[2]} sq ft`);
  t.ok(near(q.ff[0], q.ff[1], 0.01) && near(q.ff[2] - q.ff[0], 112, 0.01) && near(q.ff[3] / q.ff[0], 438 / 480, 0.002) && near(q.ff[4] / q.ff[0], 1.03 / 1.01, 0.001),
    `연료 흐름 — HUMS 식 × 기압고도 비(12,000ft ${(q.ff[3] / q.ff[0]).toFixed(3)}) · 외기 20°C 마다 2% · 방빙 +100 · 히터 +12 pph`);
  t.ok(q.crz.end < q.crz.rng && q.crz.vh <= Math.floor(q.crz.vne) && q.crz.vhTq <= q.crz.mcp + 1e-6 && q.crz.mcp <= 100 && near(q.crz.df[1] - q.crz.df[0], 4.8, 0.001) && q.crz.tq120[1] > q.crz.tq120[0] &&
       q.crz.hw[0] > q.crz.rng && q.crz.hw[1] < q.crz.hw[2] && q.crz.roc[0] > q.crz.roc[1] && q.crz.oei[0] > 0 && q.crz.oei[1] > q.crz.oei[0] && q.crz.vneOff < q.crz.vne,
    `순항 훑기 — END ${q.crz.end} < RNG ${q.crz.rng}kt · Vh ${q.crz.vh}kt(MCP ${q.crz.mcp}%) · 맞바람 30kt 면 RNG ${q.crz.hw[0]}kt · ${Math.round(q.crz.hw[1])}NM · ROC AEO/OEI ${q.crz.roc.join(' / ')} · OEI ${q.crz.oei.join('–')}kt`);
  t.ok(q.hot.oeiMin === null && q.hot.rocOei < 0 && q.hot.ht < 999, `8,000ft 30°C 18,300lb — OEI 수평 비행 불가 · OEI 상승률 ${q.hot.rocOei}fpm · 최대 호버 높이 ${q.hot.ht}`);
  t.ok(q.cfgUi && q.whClick[0] === 12 && /12 ft/.test(q.whClick[1] || '') && q.hotTxt && q.hovUi && q.mfd,
    `PERF 화면 — Config(ICING · WHEEL HT · HEADWIND · 장비 떼기) · Hover 도표 · Cruise 도표 · NO OEI LEVEL FLT · MFD 줄 (${JSON.stringify(q.whClick)})`);
  t.ok(near(q.simOei[0], q.simOei[1], 0.002) && q.simOei[2] === 'HI', `SIM OEI 2.5분 정격 — PERF 와 같은 비(${q.simOei[0].toFixed(3)})`);
}
