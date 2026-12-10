// 흰수리 교범 도표(36e-kuhflm.js · 09h PERF · 01-state.js kuhAutoRod) — 사용자가 올린 교범 도표 정리 자료의 예제와 맞춰 본다
//   W/B CALC(종 · 횡 무게중심 · 한계) · EAFT(E-AUX — 806lb · VNE 130 · 착빙 금지) · 7-18 속도 수정 · ATF/ETF 토크 계수 · MGB 한계 · 자동회전 · 블레이드 실속
export const name = '흰수리 교범 도표';

export async function run(page, t) {
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms)), o = {};
    o.kuh = !!KUH_HUMS;
    // ── W/B — 자료의 예(기본 12,068lb @186.5 · 조종사 둘 · 3 · 4열 200lb · 연료 FWD 500 · MAIN 1,390 · AFT 500 · E-AUX 없음 → 15,258lb · 183.3in)
    const keepE = fuelCfg.eaux;
    kuhWbReset(); fuelCfg.eaux = false;
    Object.assign(fuel, { fwd: 500, ft1: 695, ft2: 695, aft: 500, f5: 0, auxL: 0, auxR: 0 });
    const A = kuhWbCalc(); o.ex = { gw: A.gw, long: +A.long.toFixed(2), lat: +A.lat.toFixed(2), st: A.latSt, ok: A.ok, fuel: A.fuel };
    // 호이스트 — 오른쪽(+)으로 무게중심이 옮겨 주의 · 최대 총중량은 외부 하중 19,700lb
    Object.assign(fuel, { fwd: 0, ft1: 150, ft2: 150, aft: 0, f5: 0 });
    const H = kuhWbCalc(Object.assign({}, KUH_WB_DEF, { hoist: 600, crewHoist: 300, copilot: 0, r3: 0, r4: 0 }));
    o.hoist = { lat: +H.lat.toFixed(2), st: H.latSt, max: H.maxGw };
    o.lim = [kuhCgLim(12240), kuhCgLim(14881), kuhCgLim(13263), kuhCgLim(18000)].map(x => [+x.fwd.toFixed(2), +x.aft.toFixed(2)]);
    // E-AUX 를 달면 806lb 하드웨어 + 그 연료(팔 252in)
    fuelCfg.eaux = keepE; fuelReset();
    const E1 = kuhWbCalc(); fuelEauxToggle(); const E0 = kuhWbCalc(); fuelEauxToggle();
    o.eaftWt = Math.round(E1.gw - E0.gw); o.eaftFuel = Math.round(fuelAux());
    // ── CDU PERF 'W/B' 탭 — 단추 · PERF 총중량에 넣기 ──
    selectPanel('mid', 'cdu', true);
    CDU_ACT.switchMode('PERF'); await w(20); CDU_ACT.perfSetTab('W/B'); await w(20);
    const area = () => document.getElementById('mainContentArea');
    o.tab = /W\/B/.test(area().textContent) && !!area().querySelector('svg #kuhwb-pt') && /LAT CG/.test(area().textContent);
    const gw0 = kuhWbCalc().gw;
    area().querySelector('[data-act="kuhWbSet"][data-arg=\'["r2",50]\']').click(); await w(20);
    o.add = Math.round(kuhWbCalc().gw - gw0);
    o.gwShown = (document.getElementById('kuhwb-gw') || {}).textContent;
    const keepWt = CDU_PERF.perfData.weight;
    area().querySelector('[data-act="kuhWbApply"]').click(); await w(20);
    o.applied = { w: CDU_PERF.perfData.weight, now: Math.round(CDU_PERF.perfGwNow()), gw: Math.round(kuhWbCalc().gw) };
    CDU_ACT.kuhWbReset(); CDU_PERF.perfData.weight = keepWt;
    // ── EAFT — VNE 130 · PERF E-AUX 는 장착과 하나 · 착빙 알림 ──
    const so = simModeOn; if (!simModeOn) toggleSimMode(true);
    o.vneE = [kuhEaftOn(), simVneLim()];
    CDU_ACT.perfSetTab('Config'); await w(20); CDU_ACT.perfCfgSet('eaux'); await w(20);
    o.vneOff = [kuhEaftOn(), fuelCfg.eaux, perfSnap().eaft, Math.round(simVneLim())];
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
  t.ok(r.eaftWt === 806 + r.eaftFuel && r.eaftFuel > 0, `E-AUX — 하드웨어 806lb + 그 연료(${r.eaftFuel}lb)만큼 무겁다 (${r.eaftWt}lb)`);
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
}
