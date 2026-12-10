// 흰수리 비행 모델 — 실제 HUMS 기록(한 비행 · 이륙 18,300lb · 외기 약 10°C · 800ft 언저리)에서 역설계한 관계(00-params.js TUNE.kuhHums)
// 실제 HUMS 자료(정부 항공기 운항 기록)는 저장소에 넣지 않는다 — 여기서는 그 기록에서 뽑은 평균 숫자만 맞춰 본다.
//   토크는 엔진 토크 TQ1 · TQ2 평균(예전에 토크로 읽은 0x46 388 번 비트는 컬렉티브 위치였다)
//   수평 비행 토크: 제자리 80.4% · 60~80kt 바닥 47% · 92kt 50.0% · 112kt 68.3% · 125kt 80.3%
//   상승: 남는 토크 1% 당 41.5fpm(100fpm 에 2.41% · 그 구간 평균 약 17,600lb) · 자세 ↔ 속도: 호버 5.1° · 72kt 3.55° · 82kt 2.9° · 92kt 1.8° · 102kt 0.9° · 112kt 0° · 120kt −0.45°
//   자동회전 강하율은 교범 3.2 표(18,300lb · 75kt 2,250fpm 이 가장 덜 · 105kt 3,228fpm — 사용자가 HUMS 오토 RPM 점검 대신 골랐다)
//   가감속: 수평 자세보다 1° 숙이면 초당 약 0.12kt · 1.5° 넘게 숙이거나 들면 더 세다(HUMS 재생으로 맞춤) — 자세가 정한 속도로 몇 초 만에 가지 않는다
import { reopenApp } from '../lib/env.mjs';
import { SIM_SETUP_SRC, SIM_FLY_SRC } from './simmode.mjs';
export const name = '흰수리 HUMS 비행 모델';

export async function run(page, t) {
  const r = await page.evaluate(() => {
    const wt0 = CDU_PERF.perfData.weight;      // 앱을 연 그대로의 PERF 무게(아래 SIM 검사 준비가 16,000lb 로 바꾸기 전)
    if (!simModeOn) toggleSimMode(true);
    const keepH = hoverTqRef, keepW = window.perfWeightLb, keepAlt = S.alt;
    S.alt = 4000; _simGndFt = 0;                // 지면효과 밖(제자리 토크 기준이 OGE)
    // HUMS 비행 그대로 — 제자리 토크 80.4% · 그 비행의 평균 무게 약 17,600lb(이륙 18,300lb − 탄 연료)
    hoverTqRef = () => 80.4; window.perfWeightLb = () => 17600;
    const lvl = {}; for (const v of [0, 65, 92, 112, 125]) lvl[v] = tqRequiredAt(v, 0);
    let minV = 0, minT = 999;
    for (let v = 30; v <= 110; v++) { const q = tqRequiredAt(v, 0); if (q < minT) { minT = q; minV = v; } }
    const up100 = simTqForVs(100);            // 100fpm 오르는 데 드는 남는 토크
    hoverTqRef = keepH;
    // 교범 3.2 자동회전 — 표의 무게(18,300lb) · 지면효과 밖에서 레버를 다 내리면(모자란 토크 = 그 속도의 수평 토크) 표의 강하율
    const keepWt = CDU_PERF.perfData.weight, keepSpd = S.spd; CDU_PERF.perfData.weight = '18300'; window.perfWeightLb = () => 18300;
    const autoF = {}; for (const v of [45, 60, 75, 90, 105]) { S.spd = v; autoF[v] = simVsForTq(-tqRequired()); }
    // 강하 — 16,000lb 기준: 모자란 토크 25% 까지 1% 당 44fpm · 그보다 더 모자라면 그 속도 · 무게에서 표의 강하율이 나오게 가팔라진다
    //   (PERF 무게도 16,000lb 로 — 호버 토크 · Vy 가 그 무게에서. 흰수리 기본은 이륙중량 18,300lb)
    CDU_PERF.perfData.weight = '16000'; window.perfWeightLb = () => 16000;
    S.spd = 75; const auto = { def: tqRequired() };
    auto.vs = simVsForTq(-auto.def); auto.lin = simVsForTq(-5); auto.inv = simTqForVs(simVsForTq(-30));
    window.perfWeightLb = keepW; S.alt = keepAlt; S.spd = keepSpd; CDU_PERF.perfData.weight = keepWt;
    const pit = [0, 72, 82, 92, 102, 112, 120].map(v => +pitchFromSpd(v).toFixed(3));
    toggleSimMode(false);
    return { kuh: !!KUH_HUMS, lvl, minV, minT, up100, auto, autoF, pit, fpm: climbFpmUp(), wt0 };
  });
  t.ok(r.kuh, '흰수리(aw189)는 HUMS 로 맞춘 비행 모델을 쓴다');
  const near = (a, b, d) => Math.abs(a - b) <= d;
  t.ok(near(r.lvl[0], 80.4, 0.05) && near(r.lvl[92], 50.0, 2.5) && near(r.lvl[112], 68.3, 2.5) && near(r.lvl[125], 80.3, 2),
    `수평 비행 토크가 HUMS 와 맞는다 (제자리 ${r.lvl[0].toFixed(1)} · 92kt ${r.lvl[92].toFixed(1)} · 112kt ${r.lvl[112].toFixed(1)} · 125kt ${r.lvl[125].toFixed(1)}% — HUMS 80.4 · 50.0 · 68.3 · 80.3)`);
  t.ok(near(r.minT, 47, 1.5) && r.minV >= 55 && r.minV <= 80 && near(r.lvl[65], 47, 1.5),
    `필요 동력 바닥은 HUMS 처럼 60~80kt 47% (${r.minV}kt ${r.minT.toFixed(1)}% · 65kt ${r.lvl[65].toFixed(1)}%)`);
  t.ok(r.fpm === 45 && near(r.up100, 2.41, 0.05),
    `17,600lb 에서 100fpm 오르는 데 토크 ${r.up100.toFixed(2)}% 가 든다(HUMS 2.41% — 1% 당 41.5fpm · 16,000lb 기준 ${r.fpm}fpm · 교범 41fpm)`);
  t.ok(near(r.auto.lin, -220, 1) && near(r.auto.inv, -30, 0.01),
    `정상 강하는 모자란 토크 1% 당 44fpm (−5% → ${r.auto.lin.toFixed(0)}fpm · −30% 되짚기 ${r.auto.inv.toFixed(1)}%)`);
  const F = r.autoF, fl = Object.entries(F).map(([v, x]) => `${v}kt ${x.toFixed(0)}`).join(' · ');
  t.ok(near(-F[75], 2250, 120) && near(-F[105], 3228, 160) && near(-F[60], 2400, 130) && near(-F[45], 2800, 150) && near(-F[90], 2600, 140),
    `레버를 다 내리면 교범 3.2 자동회전 강하율(18,300lb — 45kt 2,800 · 60kt 2,400 · 75kt 2,250 · 90kt 2,600 · 105kt 3,228fpm) — ${fl}`);
  t.ok(-F[75] < -F[60] && -F[75] < -F[90], `자동회전 강하율은 75kt 언저리에서 가장 작다 (${fl})`);
  t.ok(r.auto.vs > F[75] && r.auto.vs < -1900,
    `16,000lb 는 조금 덜 내려간다 (75kt 수평 토크 ${r.auto.def.toFixed(0)}% 모자람 → ${r.auto.vs.toFixed(0)}fpm · 18,300lb ${F[75].toFixed(0)})`);
  t.eq(r.pit.join(' / '), '5.1 / 3.55 / 2.9 / 1.8 / 0.9 / 0 / -0.45',
    '자세 ↔ 속도는 HUMS 안정 자세 그대로 (0 · 72 · 82 · 92 · 102 · 112 · 120kt)');

  // ── 가감속 · IAS 모드 — HUMS 실측 응답(TUNE.kuhHums.dyn) ──
  const d = await page.evaluate(`(() => {
    (${SIM_SETUP_SRC})();
    const fly = ${SIM_FLY_SRC};
    joyAxes = { coll: { i: 3, inv: false, abs: true } };
    const lev = (tq) => _ax(3, tq / SIM_LEVER_TOP * 2 - 1);
    if (altHoldOn) toggleAltHold(); if (simIasOn) simIasRelease();
    // 92kt 수평 토크 · 수평 자세에서 기수만 dp° 숙인다(레버 그대로)
    const step = (dp) => {
      S.alt = 2000; S.spd = 92; S.bnk = 0; S.vs = 0; const p0 = pitchFromSpd(92); S.pit = p0;
      simTrimReset(); simTrim.pitch = -p0; simTrimAct.pitch = -p0; simAcc = 0; simVsAcc = 0;
      const q0 = tqRequired(); S.tq = q0; lev(q0); fly(5);
      const v0 = S.spd, a0 = S.alt; simTrim.pitch = -(p0 - dp); simTrimAct.pitch = simTrim.pitch;
      fly(3); const v3 = S.spd - v0; fly(7); const v10 = S.spd - v0, h10 = S.alt - a0; fly(30);
      return { v3, v10, h10, v40: S.spd - v0 };
    };
    const o = { dn1: step(1), dn3: step(3), up1: step(-1), up3: step(-3) };
    // IAS 92 → 112kt (ALT 로 고도 유지)
    S.alt = 2000; S.spd = 92; S.vs = 0; S.pit = pitchFromSpd(92); simTrimReset(); simTrim.pitch = -S.pit; simTrimAct.pitch = simTrim.pitch; simAcc = 0;
    lev(tqRequired()); fly(3);
    joyAxes = { roll: { i: 0, inv: false }, pitch: { i: 1, inv: false }, yaw: { i: 2, inv: false }, coll: { i: 3, inv: false } }; _ax(3, 0);
    simIasEngage(); selSpd = 112; if (!altHoldOn) toggleAltHold();
    let aMax = 0; const v0 = S.spd, a0 = S.alt; let altDev = 0;
    for (let i = 0; i < 40; i++) { fly(0.5); aMax = Math.max(aMax, simAcc); altDev = Math.max(altDev, Math.abs(S.alt - a0)); if (i === 19) o.ias10 = S.spd - v0; }
    o.ias20 = S.spd; o.aMax = aMax; o.altDev = altDev;
    fly(20); o.ias40 = S.spd;
    if (altHoldOn) toggleAltHold(); if (simIasOn) simIasRelease(); simTrimReset();
    // ① 자세를 그대로 두면 결국 그 자세의 속도에 선다 — 82kt 에서 92kt 자세(1.8°) · CRHT 로 고도 유지(레버는 AFCS)
    const trimAt = (v, pit, alt = 2000) => { S.alt = alt; _simGndFt = 0; S.spd = v; S.bnk = 0; S.vs = 0; S.pit = pit; simTrimReset(); simTrim.pitch = -pit; simTrimAct.pitch = -pit; simAcc = 0; simVsAcc = 0; };
    joyAxes = { coll: { i: 3, inv: false, abs: true } };
    trimAt(82, 1.8, 1000); S.tq = tqRequired(); lev(S.tq); toggleCrht(); const c0 = selCrht; fly(240);
    o.conv = { spd: S.spd, dAlt: S.alt - c0 }; toggleCrht();
    // ② 같은 자세에서 레버만 — 내리면(−15%) 20초 · 올리면(+10%) 20초
    const lever = (dq) => { trimAt(92, 1.8); const q0 = tqRequired(); S.tq = q0; lev(q0); fly(3); const v0 = S.spd; lev(q0 + dq); fly(20); return S.spd - v0; };
    o.levDn = lever(-15); o.levUp = lever(10);
    // ③ 운동에너지 — 레버를 그 속도의 수평 비행 토크로 따라 고치며(필요 동력 곡선 몫은 빼고) 기수를 4° 들어 20초
    trimAt(110, pitchFromSpd(110)); S.tq = tqRequired(); lev(S.tq); fly(3);
    { const h0 = S.alt, v0 = S.spd; simTrim.pitch = -(pitchFromSpd(110) + 4); simTrimAct.pitch = simTrim.pitch;
      S.running = true; let ts = 1000; S.lastT = ts;
      for (let i = 0; i < 20 * 20; i++) { lev(tqRequired()); ts += 50; joyPoll(ts); simStep(ts); }
      S.running = false; const ms = k => k * 0.514444;
      o.ke = { v0, v1: S.spd, gain: S.alt - h0, ft: (ms(v0) ** 2 - ms(S.spd) ** 2) / (2 * 9.80665) / 0.3048 }; }
    // ④ 레버 +10% — 출력 몫 상승률(운동에너지 몫은 빼고)이 자리 잡는 빠르기
    trimAt(92, 1.8); { const q0 = tqRequired(); S.tq = q0; lev(q0); fly(3); lev(q0 + 10);
      const pw = () => S.vs - simKeVs(false); fly(1); const p1 = pw(); fly(1); const p2 = pw(); fly(8); o.vsLag = { p1, p2, p10: pw() }; }
    // ⑤ IAS 100kt 로 레버 +12%(약 500fpm) 를 걸고 오른다 — 그 속도를 지키는 자세
    trimAt(100, pitchFromSpd(100)); { const q0 = tqRequired(); S.tq = q0; lev(q0); fly(3);
      simIasEngage(); selSpd = 100; lev(q0 + 12); fly(40);
      o.iasClimb = { dp: S.pit - pitchFromSpd(100), vs: S.vs, spd: S.spd }; simIasRelease(); }
    simTrimReset();
    return o;
  })()`);
  t.ok(Math.abs(d.conv.spd - 92) < 3 && Math.abs(d.conv.dAlt) < 30,
    `자세를 그대로 두면 결국 그 자세의 속도에 선다 — 82kt 에서 1.8° 로 4분 뒤 ${d.conv.spd.toFixed(1)}kt(92kt) · CRHT 고도 ${d.conv.dAlt.toFixed(0)}ft`);
  t.ok(d.levDn < -0.5 && d.levUp > 0.5,
    `같은 자세에서 레버를 내리면 느려지고(${d.levDn.toFixed(1)}kt) 올리면 빨라진다(+${d.levUp.toFixed(1)}kt · 20초) — HUMS: 정상 강하 자세는 수평보다 숙이고 상승은 든다`);
  { const k = d.ke.gain / d.ke.ft;
    t.ok(k > 0.8 && k < 1.2 && d.ke.v1 < d.ke.v0 - 5,
      `줄인 운동에너지는 모두 고도로 — ${d.ke.v0.toFixed(0)} → ${d.ke.v1.toFixed(0)}kt 에 +${d.ke.gain.toFixed(0)}ft (½ΔV²/g ${d.ke.ft.toFixed(0)}ft · ${k.toFixed(2)}배 — 종전 0.1배)`); }
  { const v = d.vsLag, r2 = v.p2 / v.p10;
    t.ok(v.p10 > 300 && r2 > 0.4 && r2 < 0.8 && v.p1 < v.p2,
      `레버를 올리면 상승률이 약 2초 늦게 자리 잡는다 (1초 ${v.p1.toFixed(0)} · 2초 ${v.p2.toFixed(0)} · 10초 ${v.p10.toFixed(0)}fpm)`); }
  t.ok(d.iasClimb.dp > 0.3 && d.iasClimb.dp < 3 && Math.abs(d.iasClimb.spd - 100) < 2 && d.iasClimb.vs > 300,
    `IAS 로 오를 때는 수평 자세보다 기수를 든다 — HUMS 정상 상승(500fpm 에 약 +0.7°) (+${d.iasClimb.dp.toFixed(2)}° · ${d.iasClimb.vs.toFixed(0)}fpm · ${d.iasClimb.spd.toFixed(1)}kt)`);
  t.ok(d.dn1.v3 < 1 && d.dn1.v10 > 0.7 && d.dn1.v10 < 2.5 && d.dn1.v40 > 3 && d.dn1.v40 < 8,
    `기수 1° 숙이면 HUMS 처럼 초당 0.12kt 남짓 붙는다 (3초 +${d.dn1.v3.toFixed(1)} · 10초 +${d.dn1.v10.toFixed(1)} · 40초 +${d.dn1.v40.toFixed(1)}kt — 종전 3초 만에 +11kt)`);
  t.ok(d.dn3.v10 > 4 && d.dn3.v10 < 8.5 && d.up1.v10 < -0.4 && d.up1.v10 > -2.5 && d.up3.v10 < 4 * d.up1.v10,
    `3° 숙임 10초 +${d.dn3.v10.toFixed(1)}kt · 1° 듦 10초 ${d.up1.v10.toFixed(1)} · 3° 듦 ${d.up3.v10.toFixed(1)}kt (작은 자세 차에는 무디고 크게 들면 세다 — HUMS)`);
  t.ok(d.dn1.h10 < -5 && d.up1.h10 > 3,
    `레버 그대로 숙여 빨라지면 가라앉고(${d.dn1.h10.toFixed(0)}ft) 들어 느려지면 떠오른다(+${d.up1.h10.toFixed(0)}ft) — 운동에너지 ↔ 고도`);
  t.ok(d.ias10 > 7 && d.ias10 < 16 && d.aMax < 1.9 && Math.abs(d.ias40 - 112) < 2.5,
    `IAS 92 → 112kt: 10초 +${d.ias10.toFixed(1)}kt · 가속 많아야 ${d.aMax.toFixed(2)}kt/s · 40초 ${d.ias40.toFixed(1)}kt (ALT 고도 차 ${d.altDev.toFixed(0)}ft)`);

  // ── 연료 흐름(SYSTEM 창 Fuel F) — HUMS FF1 · FF2 에 맞춘 직선 · 이륙중량 18,300lb 에서 탄 연료만큼 가벼워진다 ──
  //   HUMS(엔진마다 · 안정 구간 평균): 토크 75% 약 549pph · 토크 0(FLY) 약 192 · 지상 IDLE 약 135pph
  const f = await page.evaluate(() => {
    if (!simModeOn) toggleSimMode(true);
    const o = {}, keepTq = S.tq, keepSt = { ...simEngSt };
    CDU_PERF.perfData.weight = String(CDU_PERF.PERF_WT0); fuelReset();   // 앞 SIM 검사 준비가 16,000lb 로 바꿔 두었다
    const ff = (tq, s1 = 'FLY', s2 = 'FLY') => { simEngSt[1] = s1; simEngSt[2] = s2; S.tq = tq; const F = fuelFlow(); return [F.f1, F.f2].map(v => Math.round(v * 10) / 10); };
    o.ff75 = ff(75); o.ff40 = ff(40); o.ff0 = ff(0); o.idle = ff(0, 'IDLE', 'IDLE'); o.off = ff(60, 'OFF', 'FLY');
    simEngSt[1] = keepSt[1]; simEngSt[2] = keepSt[2]; S.tq = keepTq;
    sysPageSet('asys_fuel'); sysDraw();
    // 무게 — 기본(PERF GROSS WT) 18,300lb · 연료를 덜면 그만큼 가볍고 호버 토크가 준다
    const P = CDU_PERF, gw = () => window.perfWeightLb(), hov = () => +hoverTqPair().oge.toFixed(1);   // SIM 의 OGE 호버(실기 비)
    o.wt0 = P.perfData.weight; o.gw0 = gw(); o.hov0 = hov(); o.vy0 = perfVy();
    fuelSetTotal(fuelLeft() + fuelRight() - 500);
    o.gw1 = gw(); o.hov1 = hov(); o.vy1 = perfVy(); o.wtK = simWtK();
    const S1 = perfSnap(); o.snap = { wt: S1.wt, tow: S1.tow, burn: S1.burn, ffEnd: S1.ffEnd, ffRng: S1.ffRng, endHr: S1.endHr };
    o.gw1b = gw();                                     // PERF 의 MAX GW 되짚기가 무게 기준을 흔들지 않는다
    CDU_ACT.switchMode('PERF'); o.now = (document.getElementById('perf-gw-now') || {}).textContent || '';
    CDU_ACT.switchMode('HOME');
    P.perfData.weight = '17000'; o.gw2 = gw();           // 새 무게를 넣으면 그때의 연료를 실은 무게
    P.perfData.weight = String(P.PERF_WT0); fuelReset(); o.gw3 = gw();
    toggleSimMode(false);
    return o;
  });
  const ffe = (tq) => 192 + 4.76 * tq;
  t.ok(f.ff75.every(v => Math.abs(v - ffe(75)) < 0.5) && f.ff40.every(v => Math.abs(v - ffe(40)) < 0.5) && f.ff0.every(v => Math.abs(v - 192) < 0.5),
    `FLY 연료 흐름 = 192 + 4.76 × 토크 (75% ${f.ff75[0]} · 40% ${f.ff40[0]} · 0% ${f.ff0[0]} pph — HUMS 549 · 382 · 187)`);
  t.ok(f.idle.every(v => Math.abs(v - 135) < 0.5) && f.off[0] === 0 && Math.abs(f.off[1] - ffe(60)) < 0.5,
    `IDLE ${f.idle[0]}pph(HUMS 132 ~ 141) · 멎은 엔진 ${f.off[0]} · 남은 엔진 ${f.off[1]}pph`);
  t.ok(r.wt0 === '18300' && f.wt0 === '18300' && Math.abs(f.gw0 - 18300) < 0.5,
    `흰수리 PERF 무게는 통상 이륙중량 18,300lb 에서 시작한다 (앱을 열면 ${r.wt0} · 연료 RESET 뒤 ${f.gw0.toFixed(0)}lb)`);
  t.ok(Math.abs(f.gw1 - 17800) < 0.5 && f.hov1 < f.hov0 - 1 && f.vy1 <= f.vy0 && f.wtK > 16000 / 18300,
    `연료 500lb 를 태우면 17,800lb — 호버 OGE ${f.hov0} → ${f.hov1}% · Vy ${f.vy0} → ${f.vy1}kt · 상승 무게 배율 ${f.wtK.toFixed(3)}`);
  t.ok(f.snap.wt === f.gw1 && f.snap.tow === 18300 && Math.abs(f.snap.burn - 500) < 0.5 && Math.abs(f.gw1b - f.gw1) < 0.01 && /NOW 17800 \(FUEL −500\)/.test(f.now),
    `PERF 는 지금 총중량으로 — 이륙 ${f.snap.tow} − 연료 ${f.snap.burn.toFixed(0)} = ${f.snap.wt.toFixed(0)}lb · 화면 "${f.now}"`);
  t.ok(f.snap.ffEnd > 700 && f.snap.ffEnd < 1050 && f.snap.ffRng > f.snap.ffEnd && f.snap.ffRng < 1250 && f.snap.endHr > 1.5 && f.snap.endHr < 4,
    `PERF 체공 · 항속도 HUMS 연료 흐름으로 (Vy ${f.snap.ffEnd.toFixed(0)}pph · 항속 속도 ${f.snap.ffRng.toFixed(0)}pph · 체공 ${f.snap.endHr.toFixed(1)}h)`);
  t.ok(Math.abs(f.gw2 - 17000) < 0.5 && Math.abs(f.gw3 - 18300) < 0.5,
    `새 무게를 넣으면 그 값에서(${f.gw2.toFixed(0)}) · 연료 RESET 이면 이륙중량으로(${f.gw3.toFixed(0)}lb)`);

  // ── 호버 토크 — 실기는 교범 PERF 호버표보다 덜 든다(TUNE.kuhHums.hovOge · hovIge) ──
  //   HUMS 바다 위 호버 여섯 번: 무게 17,440 ~ 17,750lb(이륙 18,300 − 탄 연료) · 400 ~ 1,070ft · 외기 약 10°C · TQ 평균 80.3% — 같은 조건 PERF OGE 86.9%
  //   (바람 삼각형으로 본 바람 5 ~ 6kt — SIM 은 12kt 아래 바람에 호버 토크를 덜어 주지 않으니 실측을 그대로 무풍 호버로)
  //   이륙(18,300lb · 241ft): 땅에서 뜨는 토크 약 70% · 바퀴 8ft 남짓 호버 76 ~ 78% — PERF IGE(바퀴 10ft) 81.8% 의 0.96
  const h = await page.evaluate(() => {
    if (!simModeOn) toggleSimMode(true);
    const P = CDU_PERF, D = P.perfData, keep = { ...D }, keepAlt = S.alt;
    fuelReset(); D.alt = '550'; D.temp = '10'; D.weight = '17620';
    S.alt = 4000; _simGndFt = 0;                       // 지면효과 밖
    const o = { k: KUH_HUMS.hovOge, ki: KUH_HUMS.hovIge, oge: hoverTqRef(), tbl: P.perfHovAt(17620).oge };
    P.calculatePerformance(); o.page = +P.perfResults.oge;
    D.alt = '241'; D.weight = '18300';
    const p = hoverTqPair();
    o.oge18 = p.oge; o.tbl18 = P.perfHovAt(18300).oge; o.ige18 = hoverPowerTq(); o.tblIge18 = P.perfHovAt(18300).ige;
    o.lift = igeTqAt(3, p.ige, p.oge); o.h8 = igeTqAt(8, p.ige, p.oge);
    Object.assign(D, keep); fuelReset(); S.alt = keepAlt; P.calculatePerformance();
    toggleSimMode(false);
    return o;
  });
  t.ok(Math.abs(h.oge - 80.3) < 0.3 && Math.abs(h.tbl - 86.9) < 0.1 && Math.abs(h.page - h.tbl) < 0.1,
    `HUMS 호버 조건(17,620lb · 550ft · 10°C)에서 SIM 호버 OGE ${h.oge.toFixed(1)}%(실측 80.3) · PERF 화면은 교범값 ${h.page.toFixed(1)}% 그대로 (× ${h.k})`);
  t.ok(Math.abs(h.oge18 - h.tbl18 * h.k) < 0.1 && Math.abs(h.ige18 - h.tblIge18 * h.ki) < 0.1 && h.ige18 < h.oge18 - 3
       && h.lift > 66 && h.lift < 73 && h.h8 > 75 && h.h8 < 79,
    `18,300lb 이륙(241ft · 10°C) — OGE ${h.tbl18.toFixed(1)} → ${h.oge18.toFixed(1)}% · IGE ${h.tblIge18.toFixed(1)} → ${h.ige18.toFixed(1)}% · 바퀴 3ft ${h.lift.toFixed(1)}% · 8ft ${h.h8.toFixed(1)}%(HUMS 약 70 · 76 ~ 78%)`);

  // ── 다른 기종은 그대로 ──
  page = await reopenApp(page, { ac: 's92' });
  const o = await page.evaluate(() => {
    if (!simModeOn) toggleSimMode(true);
    const v = { kuh: KUH_HUMS, p120: pitchFromSpd(120), p0: pitchFromSpd(0), fpm: climbFpmUp(), wt: CDU_PERF.perfData.weight, hov: hovOgeReal(80) };
    const keep = S.tq; S.tq = 50; v.ff = fuelFlow().f1; S.tq = keep;
    v.g0 = CDU_PERF.perfGwNow(); fuelSetTotal(fuelLeft() + fuelRight() - 300); v.g1 = CDU_PERF.perfGwNow(); fuelReset();
    toggleSimMode(false);
    return v;
  });
  t.ok(o.kuh === null && Math.abs(o.p120) < 0.01 && Math.abs(o.p0 - 6) < 0.01 && o.fpm === 44 && o.hov === 80,
    `S-92 는 종전 모델 그대로 (120kt ${o.p120.toFixed(1)}° · 호버 ${o.p0.toFixed(1)}° · 1% 당 ${o.fpm}fpm · 호버 토크 교범표 그대로)`);
  t.ok(o.wt === '16000' && o.g0 === 16000 && o.g1 === 16000 && Math.abs(o.ff - (180 + 4.5 * 50)) < 0.5,
    `S-92 는 PERF 무게 16,000lb 기준 눈금 · 연료 흐름도 종전 식 그대로(W&B 가 따로 셈한다 · ${o.ff}pph)`);
}
