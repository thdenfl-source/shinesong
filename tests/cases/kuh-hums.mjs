// 흰수리 비행 모델 — 실제 HUMS 기록(한 비행 · 약 16,600lb · 800ft 언저리)에서 역설계한 관계(00-params.js TUNE.kuhHums)
// 실제 HUMS 자료(정부 항공기 운항 기록)는 저장소에 넣지 않는다 — 여기서는 그 기록에서 뽑은 평균 숫자만 맞춰 본다.
//   토크는 엔진 토크 TQ1 · TQ2 평균(예전에 토크로 읽은 0x46 388 번 비트는 컬렉티브 위치였다)
//   수평 비행 토크: 제자리 80.4% · 60~80kt 바닥 47% · 92kt 50.0% · 112kt 68.3% · 125kt 80.3%
//   상승: 남는 토크 1% 당 41.5fpm(100fpm 에 2.41%) · 오토 RPM 점검(70kt · TQ 1%) 강하 2,850fpm 남짓 · 자세 ↔ 속도: 호버 5.1° · 72kt 3.55° · 82kt 2.9° · 92kt 1.8° · 102kt 0.9° · 112kt 0° · 120kt −0.45°
import { reopenApp } from '../lib/env.mjs';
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
