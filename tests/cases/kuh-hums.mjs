// 흰수리 비행 모델 — 실제 HUMS 기록(한 비행 · 약 14,400lb · 800ft 언저리)에서 역설계한 관계(00-params.js TUNE.kuhHums)
// 실제 HUMS 자료(정부 항공기 운항 기록)는 저장소에 넣지 않는다 — 여기서는 그 기록에서 뽑은 평균 숫자만 맞춰 본다.
//   수평 비행 토크: 제자리 66.7% · 62~67kt 바닥 47% · 92kt 53.9% · 112kt 65.7% · 127kt 75.4%
//   상승: 100fpm 당 토크 1.42% · 자세 ↔ 속도: 호버 5.1° · 72kt 3.55° · 82kt 2.9° · 92kt 1.8° · 102kt 0.9° · 112kt 0° · 120kt −0.45°
import { reopenApp } from '../lib/env.mjs';
export const name = '흰수리 HUMS 비행 모델';

export async function run(page, t) {
  const r = await page.evaluate(() => {
    if (!simModeOn) toggleSimMode(true);
    const keepH = hoverTqRef, keepW = window.perfWeightLb, keepAlt = S.alt;
    S.alt = 4000; _simGndFt = 0;                // 지면효과 밖(제자리 토크 기준이 OGE)
    // HUMS 비행 그대로 — 제자리 토크 66.7%(PERF 호버표로 약 14,400lb)
    hoverTqRef = () => 66.7; window.perfWeightLb = () => 14400;
    const lvl = {}; for (const v of [0, 65, 92, 112, 127]) lvl[v] = tqRequiredAt(v, 0);
    let minV = 0, minT = 999;
    for (let v = 30; v <= 110; v++) { const q = tqRequiredAt(v, 0); if (q < minT) { minT = q; minV = v; } }
    const up100 = simTqForVs(100);            // 100fpm 오르는 데 드는 남는 토크
    hoverTqRef = keepH;
    // 강하 — 16,000lb 기준: 처음에는 상승과 같은 기울기 · 12% 넘게 모자라면 눕는다(오토로테이션 약 1,850fpm)
    window.perfWeightLb = () => 16000;
    const auto = { def: tqRequiredAt(perfVy(), 0) };
    auto.vs = simVsForTq(-auto.def); auto.lin = simVsForTq(-5); auto.inv = simTqForVs(simVsForTq(-30));
    window.perfWeightLb = keepW; S.alt = keepAlt;
    const pit = [0, 72, 82, 92, 102, 112, 120].map(v => +pitchFromSpd(v).toFixed(3));
    toggleSimMode(false);
    return { kuh: !!KUH_HUMS, lvl, minV, minT, up100, auto, pit, fpm: climbFpmUp() };
  });
  t.ok(r.kuh, '흰수리(aw189)는 HUMS 로 맞춘 비행 모델을 쓴다');
  const near = (a, b, d) => Math.abs(a - b) <= d;
  t.ok(near(r.lvl[0], 66.7, 0.05) && near(r.lvl[92], 53.9, 2) && near(r.lvl[112], 65.7, 2) && near(r.lvl[127], 75.4, 2.5),
    `수평 비행 토크가 HUMS 와 맞는다 (제자리 ${r.lvl[0].toFixed(1)} · 92kt ${r.lvl[92].toFixed(1)} · 112kt ${r.lvl[112].toFixed(1)} · 127kt ${r.lvl[127].toFixed(1)}% — HUMS 66.7 · 53.9 · 65.7 · 75.4)`);
  t.ok(near(r.minT, 47, 2) && r.minV >= 55 && r.minV <= 75 && near(r.lvl[65], 47, 2),
    `필요 동력 바닥은 HUMS 처럼 60kt 언저리 47% (${r.minV}kt ${r.minT.toFixed(1)}% · 65kt ${r.lvl[65].toFixed(1)}%)`);
  t.ok(r.fpm === 63 && near(r.up100, 1.42, 0.05),
    `100fpm 오르는 데 토크 ${r.up100.toFixed(2)}% 가 든다(HUMS 1.42% · 16,000lb 기준 1% 당 ${r.fpm}fpm)`);
  t.ok(near(r.auto.lin, -315, 1) && near(r.auto.inv, -30, 0.01),
    `강하도 처음에는 같은 기울기다 (−5% → ${r.auto.lin.toFixed(0)}fpm · 되짚기 ${r.auto.inv.toFixed(1)}%)`);
  t.ok(near(r.auto.vs, -1850, 100),
    `레버를 다 내리면(Vy 수평 토크 ${r.auto.def.toFixed(0)}% 모자람) 오토로테이션 강하율은 종전대로 약 1,850fpm (${r.auto.vs.toFixed(0)}fpm)`);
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
