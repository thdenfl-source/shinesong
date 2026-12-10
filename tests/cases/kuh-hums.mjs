// 흰수리 비행 모델 — 실제 HUMS 기록(한 비행 · 약 16,600lb · 800ft 언저리)에서 역설계한 관계(00-params.js TUNE.kuhHums)
// 실제 HUMS 자료(정부 항공기 운항 기록)는 저장소에 넣지 않는다 — 여기서는 그 기록에서 뽑은 평균 숫자만 맞춰 본다.
//   토크는 엔진 토크 TQ1 · TQ2 평균(예전에 토크로 읽은 0x46 388 번 비트는 컬렉티브 위치였다)
//   수평 비행 토크: 제자리 80.4% · 60~80kt 바닥 47% · 92kt 50.0% · 112kt 68.3% · 125kt 80.3%
//   상승: 남는 토크 1% 당 41.5fpm(100fpm 에 2.41%) · 오토 RPM 점검(70kt · TQ 1%) 강하 2,850fpm 남짓 · 자세 ↔ 속도: 호버 5.1° · 72kt 3.55° · 82kt 2.9° · 92kt 1.8° · 102kt 0.9° · 112kt 0° · 120kt −0.45°
//   가감속: 수평 자세보다 1° 숙이면 초당 약 0.12kt · 1.5° 넘게 숙이거나 들면 더 세다(HUMS 재생으로 맞춤) — 자세가 정한 속도로 몇 초 만에 가지 않는다
import { reopenApp } from '../lib/env.mjs';
import { SIM_SETUP_SRC, SIM_FLY_SRC } from './simmode.mjs';
export const name = '흰수리 HUMS 비행 모델';

export async function run(page, t) {
  const r = await page.evaluate(() => {
    if (!simModeOn) toggleSimMode(true);
    const keepH = hoverTqRef, keepW = window.perfWeightLb, keepAlt = S.alt;
    S.alt = 4000; _simGndFt = 0;                // 지면효과 밖(제자리 토크 기준이 OGE)
    // HUMS 비행 그대로 — 제자리 토크 80.4%(PERF 호버표로 약 16,600lb)
    hoverTqRef = () => 80.4; window.perfWeightLb = () => 16600;
    const lvl = {}; for (const v of [0, 65, 92, 112, 125]) lvl[v] = tqRequiredAt(v, 0);
    let minV = 0, minT = 999;
    for (let v = 30; v <= 110; v++) { const q = tqRequiredAt(v, 0); if (q < minT) { minT = q; minV = v; } }
    const up100 = simTqForVs(100);            // 100fpm 오르는 데 드는 남는 토크
    // HUMS 오토 RPM 점검 — 70kt 언저리에서 레버를 다 내려 토크 1%: 강하율 2,850fpm 남짓에 자리 잡았다
    const autoH = { def: tqRequiredAt(70, 0) }; autoH.vs = simVsForTq(-autoH.def);
    hoverTqRef = keepH;
    // 강하 — 16,000lb 기준: 모자란 토크 25% 까지 1% 당 42fpm · 그보다 더 모자라면 86fpm 으로 가팔라진다
    window.perfWeightLb = () => 16000;
    const auto = { def: tqRequiredAt(perfVy(), 0) };
    auto.vs = simVsForTq(-auto.def); auto.lin = simVsForTq(-5); auto.inv = simTqForVs(simVsForTq(-30));
    window.perfWeightLb = keepW; S.alt = keepAlt;
    const pit = [0, 72, 82, 92, 102, 112, 120].map(v => +pitchFromSpd(v).toFixed(3));
    toggleSimMode(false);
    return { kuh: !!KUH_HUMS, lvl, minV, minT, up100, auto, autoH, pit, fpm: climbFpmUp() };
  });
  t.ok(r.kuh, '흰수리(aw189)는 HUMS 로 맞춘 비행 모델을 쓴다');
  const near = (a, b, d) => Math.abs(a - b) <= d;
  t.ok(near(r.lvl[0], 80.4, 0.05) && near(r.lvl[92], 50.0, 2.5) && near(r.lvl[112], 68.3, 2.5) && near(r.lvl[125], 80.3, 2),
    `수평 비행 토크가 HUMS 와 맞는다 (제자리 ${r.lvl[0].toFixed(1)} · 92kt ${r.lvl[92].toFixed(1)} · 112kt ${r.lvl[112].toFixed(1)} · 125kt ${r.lvl[125].toFixed(1)}% — HUMS 80.4 · 50.0 · 68.3 · 80.3)`);
  t.ok(near(r.minT, 47, 1.5) && r.minV >= 55 && r.minV <= 80 && near(r.lvl[65], 47, 1.5),
    `필요 동력 바닥은 HUMS 처럼 60~80kt 47% (${r.minV}kt ${r.minT.toFixed(1)}% · 65kt ${r.lvl[65].toFixed(1)}%)`);
  t.ok(r.fpm === 43 && near(r.up100, 2.41, 0.05),
    `100fpm 오르는 데 토크 ${r.up100.toFixed(2)}% 가 든다(HUMS 2.41% — 1% 당 41.5fpm · 16,000lb 기준 ${r.fpm}fpm · 교범 41fpm)`);
  t.ok(near(r.auto.lin, -210, 1) && near(r.auto.inv, -30, 0.01),
    `정상 강하는 모자란 토크 1% 당 42fpm (−5% → ${r.auto.lin.toFixed(0)}fpm · −30% 되짚기 ${r.auto.inv.toFixed(1)}%)`);
  t.ok(near(r.autoH.vs, -2800, 100),
    `레버를 다 내리면(70kt 수평 토크 ${r.autoH.def.toFixed(0)}% 모자람) HUMS 오토 RPM 점검처럼 약 2,800fpm (${r.autoH.vs.toFixed(0)}fpm)`);
  t.ok(r.auto.vs < -2500 && r.auto.vs > -3000,
    `16,000lb 에서도 오토로테이션은 2,500~3,000fpm (Vy 수평 토크 ${r.auto.def.toFixed(0)}% 모자람 → ${r.auto.vs.toFixed(0)}fpm)`);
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

  // ── 다른 기종은 그대로 ──
  page = await reopenApp(page, { ac: 's92' });
  const o = await page.evaluate(() => {
    if (!simModeOn) toggleSimMode(true);
    const v = { kuh: KUH_HUMS, p120: pitchFromSpd(120), p0: pitchFromSpd(0), fpm: climbFpmUp() };
    toggleSimMode(false);
    return v;
  });
  t.ok(o.kuh === null && Math.abs(o.p120) < 0.01 && Math.abs(o.p0 - 6) < 0.01 && o.fpm === 44,
    `S-92 는 종전 모델 그대로 (120kt ${o.p120.toFixed(1)}° · 호버 ${o.p0.toFixed(1)}° · 1% 당 ${o.fpm}fpm)`);
}
