// 항공역학 보완 아홉 가지(js/14d-simaero.js) — ⑧ 무게 · 무게중심 · 기종 자세 표 ⑨ AFCS 없이 장주기 피치 진동 ⑩ 사이클릭 여유
//   ⑪ 하중배수 · 후퇴익 실속 · G ⑫ 옆미끄럼 ⑬ 로터 관성 · NR 회복 판정 ⑭ NR 처짐 → 꼬리로터 ⑮ 자동회전 속도 ⑰ 지형풍
//   (값은 모두 지어낸 연습 값 · 기준과 비교해 방향 · 크기만 본다)
import { SIM_SETUP_SRC, SIM_FLY_SRC } from './simmode.mjs';
import { reopenApp, appStarted } from '../lib/env.mjs';
export const name = '항공역학 보완';

// 시뮬 준비 + 세워 두는 레버(토크 % 를 그대로)
const PREP = `(${SIM_SETUP_SRC})(); const fly = ${SIM_FLY_SRC};
  joyAxes.coll = { i: 3, inv: false, abs: true };
  const lever = tq => _ax(3, Math.max(-1, Math.min(1, tq / SIM_LEVER_TOP * 2 - 1)));
  const hold = kt => { S.spd = kt; simLat = 0; S.pit = pitchFromSpd(kt); simTrimHoldSpeed(); S.tq = tqRequired(); lever(S.tq); };
  aero.slowT = 9; aero.ph = 0; aero.phv = 0; aero.beta = 0; aero.n = 1; aero.vs0 = null; aero.eng = null; aero.res = null; aero.w = 0; aero.wTgt = 0; aero.turb = 0;`;

export async function run(page, t) {
  const errs = [];
  page.on('pageerror', e => errs.push(String(e && e.message || e)));
  await appStarted(page);

  // ── ⑧ 자세 ↔ 속도 — 기준(검사 무게 · 기본 무게중심)이면 그대로 · 무거우면 기수가 들고 · 뒤 무게중심이면 기수가 든다 ──
  const W = await page.evaluate(`(() => { ${PREP}
    const o = {}, step = () => { aero.slowT = 9; aeroPre(0.05, false); };
    step(); o.base = { cg: pitchAero.cg, kw: pitchAero.kw, p100: pitchFromSpd(100), hov: pitchFromSpd(0), v0: spdFromPitch(PITCH_HOV) };
    const w0 = CDU_PERF.perfData.weight, ref = aeroP('wtRef');
    CDU_PERF.perfData.weight = String(Math.round(ref * 1.2)); _gwRef = null; step(); o.heavy = { kw: pitchAero.kw, p100: pitchFromSpd(100), hov: pitchFromSpd(0), back: spdFromPitch(pitchFromSpd(100)) };
    CDU_PERF.perfData.weight = String(Math.round(ref * 0.8)); _gwRef = null; step(); o.light = { kw: pitchAero.kw, p100: pitchFromSpd(100) };
    CDU_PERF.perfData.weight = w0; _gwRef = null;
    const wb = window.kuhWbCalc;
    window.kuhWbCalc = () => ({ long: 10, fwd: 0, aft: 10 }); step(); o.aft = { n: aero.cgN, cg: pitchAero.cg, hov: pitchFromSpd(0), vF: aeroCycFwdKt(), vne: simVne() };
    window.kuhWbCalc = () => ({ long: 0, fwd: 0, aft: 10 }); step(); o.fwd = { cg: pitchAero.cg, hov: pitchFromSpd(0), vB: aeroCycBackKt() };
    window.kuhWbCalc = () => ({ long: 5.5, fwd: 0, aft: 10 }); step(); o.mid = { cg: pitchAero.cg };
    window.kuhWbCalc = wb; step();
    o.deg = aeroP('cgDeg');
    return o; })()`);
  t.ok(W.base.cg === 0 && W.base.kw === 1 && Math.abs(W.base.v0) < 1e-9,
    `기준 무게 · 기본 무게중심 — 자세 ↔ 속도 그대로(cg ${W.base.cg} · kw ${W.base.kw} · 호버 자세 ${W.base.hov.toFixed(2)}°)`);
  t.ok(W.heavy.kw < 1 && W.heavy.p100 > W.base.p100 + 0.1 && Math.abs(W.heavy.hov - W.base.hov) < 1e-9 && Math.abs(W.heavy.back - 100) < 1e-6,
    `무거우면(기준 ×1.2) 같은 100kt 에 기수가 든다 — ${W.base.p100.toFixed(2)}° → ${W.heavy.p100.toFixed(2)}°(kw ${W.heavy.kw.toFixed(3)}) · 호버 자세는 그대로 · 역함수 맞음`);
  t.ok(W.light.kw > 1 && W.light.p100 < W.base.p100 - 0.1, `가벼우면(×0.8) 기수가 숙는다 — ${W.light.p100.toFixed(2)}°`);
  t.ok(Math.abs(W.aft.n - 1) < 1e-9 && Math.abs(W.aft.cg - W.deg) < 1e-9 && Math.abs(W.aft.hov - W.base.hov - W.deg) < 1e-9 && W.fwd.cg === -W.deg && W.mid.cg === 0,
    `무게중심 — 뒤 한계 +${W.aft.cg}° · 앞 한계 ${W.fwd.cg}° · 가운데 60% 안 0(호버 ${W.base.hov.toFixed(2)} → ${W.aft.hov.toFixed(2)}°)`);

  // ⑩ 사이클릭 여유 — 숫자
  t.ok(W.aft.vF < W.aft.vne && W.fwd.vB > -40,
    `사이클릭 여유 — 뒤 한계면 전방이 ${Math.round(W.aft.vF)}kt(VNE ${Math.round(W.aft.vne)}) 에서 끝 · 앞 한계면 후진 ${Math.round(-W.fwd.vB)}kt 에서 끝`);

  // ⑩ 비행 — 뒤 한계 무게중심에서 조종간을 끝까지 밀어도 그 속도를 넘지 못한다 · PFD 알림 · 앞 한계 · 후진도
  const C = await page.evaluate(`(() => { ${PREP}
    const o = {}, wb = window.kuhWbCalc;
    window.kuhWbCalc = () => ({ long: 10, fwd: 0, aft: 10 }); aero.slowT = 9;
    hold(120); S.alt = 4000; lever(mtaNow()); _ax(1, 1); fly(40);
    o.fwd = { spd: S.spd, lim: aeroCycFwdKt(), cyc: aero.cyc, warn: aeroWarns().map(w => w[0]).join(','), pit: S.pit, pF: pitchFromSpd(aeroCycFwdKt()) };
    _ax(1, 0);
    window.kuhWbCalc = () => ({ long: 0, fwd: 0, aft: 10 }); aero.slowT = 9;
    hold(0); S.alt = 3000; S.vs = 0; simVsAcc = 0; lever(tqRequired()); _ax(1, -1); fly(30);
    o.back = { spd: S.spd, lim: aeroCycBackKt(), cyc: aero.cyc, warn: aeroWarns().map(w => w[0]).join(',') };
    _ax(1, 0); window.kuhWbCalc = wb; aero.slowT = 9; fly(1);
    return o; })()`);
  t.ok(C.fwd.cyc === 'FWD' && C.fwd.spd <= C.fwd.lim + 1 && !/CYCLIC/.test(C.fwd.warn),   // 사이클릭 한계 경고문은 띄우지 않는다(2026-12) — 속도만 막힌다
    `뒤 한계 무게중심 · 조종간 끝까지 앞 — ${C.fwd.spd.toFixed(1)}kt(한계 ${C.fwd.lim.toFixed(0)}) · 자세는 조종간대로 ${C.fwd.pit.toFixed(1)}° · PFD 경고문 없음(${C.fwd.warn || '—'})`);
  t.ok(C.back.cyc === 'AFT' && C.back.spd >= C.back.lim - 1 && !/CYCLIC/.test(C.back.warn),
    `앞 한계 무게중심 · 조종간 끝까지 뒤 — 후진 ${C.back.spd.toFixed(1)}kt 에서 멈춘다(한계 ${C.back.lim.toFixed(0)}) · PFD 경고문 없음(${C.back.warn || '—'})`);

  // ── ⑨ AFCS 없이(AP 둘 다 OFF) 장주기 피치 진동 — 펄스 뒤 출렁이다 가라앉는다 · AP 면 없다 ──
  const P = await page.evaluate(`(() => { ${PREP}
    const o = {}, A = TUNE.aeroAc[AC_TYPE] || {}, un0 = [A.unP, A.unR];
    const unOff = off => { if (off) { A.unP = 0; A.unR = 0; } else { A.unP = un0[0]; A.unR = un0[1]; } };
    const pulse = apOff => {
      (${SIM_SETUP_SRC})(); joyAxes.coll = { i: 3, inv: false, abs: true };
      if (apOff) { ovhdSet('ap1', 'IN'); ovhdSet('ap2', 'IN'); }
      aero.slowT = 9; aero.ph = 0; aero.phv = 0; unOff(true);   // 장주기 진동만 잰다 — AP OFF 무안정(자세가 벗어나 커짐)은 'AP OFF 무안정' 검사가 본다
      hold(100); S.alt = 3000; _ax(1, 0); fly(4);
      const aug = aero.aug, stick = k => Math.sign(k) * (Math.abs(k) * 0.92 + 0.08);   // 조종간 죽은 구간 8% 의 역
      _ax(1, stick(-3 / SIM_PITCH_MAX)); fly(2); _ax(1, 0);                              // 트림 자세에서 기수 3° 들기 2초
      const ph = [], alt = [];
      for (let i = 0; i < 80; i++) { fly(1); ph.push(aero.ph); alt.push(S.alt); }
      _ax(1, 0); unOff(false); if (apOff) { ovhdSet('ap1', 'OUT'); ovhdSet('ap2', 'OUT'); }
      const m = ph.slice(40).reduce((a, b) => a + b, 0) / 40;
      let flips = 0; for (let i = 1; i < ph.length; i++) if (Math.sign(ph[i] - m) !== Math.sign(ph[i - 1] - m)) flips++;
      const amp = a => Math.max(...a.map(x => Math.abs(x - m)));
      return { aug, flips, a1: amp(ph.slice(0, 25)), a3: amp(ph.slice(55)), altSwing: Math.max(...alt) - Math.min(...alt) };
    };
    o.off = pulse(true); o.on = pulse(false);
    return o; })()`);
  t.ok(P.off.aug === 0 && P.off.flips >= 3 && P.off.a1 > 0.3 && P.off.a3 < P.off.a1 * 0.6,
    `AP OFF — 조종간 펄스 뒤 기수가 출렁인다(오르내림 ${P.off.flips}번 · 첫 진폭 ${P.off.a1.toFixed(2)}° → 끝 ${P.off.a3.toFixed(2)}° · 고도 출렁 ${P.off.altSwing.toFixed(0)}ft)`);
  t.ok(P.on.aug === 1 && P.on.a1 < 0.01, `AP ON(자세 유지) — 장주기 진동 없음(${P.on.a1.toFixed(3)}°)`);

  // ── ⑪ 하중배수 — 경사 45° 선회 · 끌어올림 · 후퇴익 실속 속도 · G 표시 ──
  const N = await page.evaluate(`(() => { ${PREP}
    const o = {};
    S.spd = 100; S.vs = 0; S.bnk = 45; aero.vs0 = null; for (let i = 0; i < 40; i++) aeroLoadStep(0.05, false);
    o.n45 = aero.n; o.warn = aeroWarns().map(w => w[0]).join(','); o.vne = simVne(); o.rbs = aeroRbsIas(o.vne);
    S.bnk = 0; aero.vs0 = null; for (let i = 0; i < 40; i++) aeroLoadStep(0.05, false); o.n0 = aero.n; o.rbs0 = aeroRbsIas(o.vne);
    S.vs = 0; aero.vs0 = 0; for (let i = 0; i < 10; i++) { S.vs += 1932 * 0.05 * 0.5; aeroLoadStep(0.05, false); } o.pull = aero.n;   // 0.5g 로 오름이 붙는다
    S.vs = 0; S.bnk = 0; aero.n = 1; aero.vs0 = null;
    return o; })()`);
  t.ok(Math.abs(N.n45 - Math.SQRT2) < 0.03 && N.warn.includes('1.4 G') && Math.abs(N.n0 - 1) < 0.01,
    `하중배수 — 경사 45° ${N.n45.toFixed(2)}g(1/cos) · PFD ${N.warn} · 수평 ${N.n0.toFixed(2)}g`);
  t.ok(N.rbs < N.vne - 5 && N.rbs0 === N.vne && N.pull > 1.35,
    `후퇴익 실속 속도 — 45° 경사에서 ${N.rbs.toFixed(0)}kt(VNE ${N.vne.toFixed(0)}) · 끌어올림 0.5g → ${N.pull.toFixed(2)}g`);

  // ── ⑫ 옆미끄럼 — 100kt 에서 오른 페달 → β · 볼 왼쪽 · 오른쪽으로 구름 · 속도 · 높이가 준다 · 놓으면 선다 ──
  const Y = await page.evaluate(`(() => { ${PREP}
    const o = {}, run = ped => { (${SIM_SETUP_SRC})(); joyAxes.coll = { i: 3, inv: false, abs: true }; aero.beta = 0;
      hold(100); S.alt = 3000; fly(3); _ax(2, ped); fly(6);
      const r = { beta: aero.beta, ball: slipBall, bnk: S.bnk, spd: S.spd, alt: S.alt, tq: aeroSlipTq() };
      _ax(2, 0); fly(5); r.after = aero.beta; return r; };
    o.slip = run(0.5); o.base = run(0);
    return o; })()`);
  t.ok(Y.slip.beta > 3 && Y.slip.ball < 0 && Y.slip.bnk > 0.5 && Math.abs(Y.base.beta) < 0.01,
    `오른 페달 — β ${Y.slip.beta.toFixed(1)}° · 볼 ${Y.slip.ball.toFixed(2)}(왼쪽) · 상반각 효과로 경사 ${Y.slip.bnk.toFixed(1)}°`);
  t.ok(Y.slip.spd < Y.base.spd - 3 && Y.slip.alt < Y.base.alt + 5 && Y.slip.tq > 0 && Math.abs(Y.slip.after) < 1,
    `옆미끄럼 항력 — 레버 그대로 속도 ${Y.base.spd.toFixed(1)} → ${Y.slip.spd.toFixed(1)}kt · 높이 ${(Y.slip.alt - Y.base.alt).toFixed(0)}ft · 토크 +${Y.slip.tq.toFixed(2)}% · 페달을 놓으면 β ${Y.slip.after.toFixed(2)}°`);

  // ── ⑬ 로터 관성 · NR 회복 판정 — 쌍발 정지 · 레버 그대로(실패) · 1초 안에 내림(성공) · 관성이 작으면 더 빨리 처진다 ──
  const R = await page.evaluate(`(() => { ${PREP}
    const o = {};
    const fail = (react, inertia) => {
      (${SIM_SETUP_SRC})(); joyAxes.coll = { i: 3, inv: false, abs: true };
      const A = TUNE.aeroAc[AC_TYPE] || (TUNE.aeroAc[AC_TYPE] = {}), i0 = A.inertia; if (inertia) A.inertia = inertia;
      aero.eng = null; aero.res = null; aero.availOk = true;
      hold(90); S.alt = 5000; fly(2);
      simEng = 0; let t90 = null; const d0 = S.tq;
      for (let i = 0; i < 300; i++) { fly(0.05); if (t90 == null && simNr < 90) t90 = i * 0.05; if (react != null && Math.abs(i * 0.05 - react) < 1e-6) lever(AUTO_LREF); if (aero.res) break; }
      if (!aero.res) fly(12);
      const r = { res: aero.res, t90, nr: simNr };
      simEng = 2; lever(tqRequired()); fly(3); A.inertia = i0; if (i0 == null) delete A.inertia;
      return r; };
    o.held = fail(null); o.quick = fail(0.8); o.light = fail(null, 0.55); o.heavy = fail(null, 1.25);
    o.rec = aeroP('nrRec'); o.lim = aeroP('react');
    return o; })()`);
  t.ok(R.held.res && !R.held.res.ok && R.held.res.nrMin < R.rec,
    `쌍발 정지 · 레버 그대로 — NR 회복 실패(가장 낮은 NR ${R.held.res && R.held.res.nrMin.toFixed(0)}% < ${R.rec}%)`);
  t.ok(R.quick.res && R.quick.res.ok && R.quick.res.react <= 1 && R.quick.res.nrMin >= R.rec,
    `0.8초 만에 레버를 내림 — NR 회복(반응 ${R.quick.res && R.quick.res.react.toFixed(1)}초 · 가장 낮은 NR ${R.quick.res && R.quick.res.nrMin.toFixed(0)}% · 기준 ${R.lim}초)`);
  t.ok(R.light.t90 != null && R.held.t90 != null && R.heavy.t90 != null && R.light.t90 < R.held.t90 && R.held.t90 < R.heavy.t90,
    `로터 관성 — NR 90% 까지 관성 0.55 ${R.light.t90.toFixed(2)}초 < 1 ${R.held.t90.toFixed(2)}초 < 1.25 ${R.heavy.t90.toFixed(2)}초`);

  // ── ⑭ NR 이 처지면 꼬리로터가 약해진다 — 페달 효율 NR² · 토크 반작용 요(로터 반대쪽) ──
  const T = await page.evaluate(`(() => { ${PREP}
    const o = {}, nr0 = simNr, g0 = _simNrGov, tq0 = S.tq;
    simNr = 100; _simNrGov = 0; S.tq = 90; o.k100 = aeroTrK(false); o.y100 = aeroTrYaw(false);
    o.k92 = (simNr = 92, aeroTrK(false)); o.y92 = aeroTrYaw(false);
    simNr = 81; o.k90 = aeroTrK(false); o.y90 = aeroTrYaw(false); o.sign = rotorSign(); o.gnd = aeroTrYaw(true);
    simNr = nr0; _simNrGov = g0; S.tq = tq0;
    return o; })()`);
  t.ok(T.k100 === 1 && T.y100 === 0 && T.k92 === 1 && T.y92 === 0 && Math.abs(T.k90 - 0.81) < 1e-9 && Math.sign(T.y90) === -T.sign && Math.abs(T.y90) > 3 && T.gnd === 0,
    `꼬리로터 — NR 92% 까지는 그대로(페달 ${T.k92}) · NR 81%(90% 의 90%) 페달 ${T.k90.toFixed(2)} · 토크 90% 에서 로터 반대쪽으로 ${T.y90.toFixed(1)}°/s`);

  // ── ⑮ 자동회전 속도 — 최소 강하 < 최대 활공 · 맞바람이면 최대 활공 속도가 오르고 활공비가 준다 · 하중으로 NR 이 오른다 · PFD ──
  const A = await page.evaluate(`(() => { ${PREP}
    const o = {}; o.calm = aeroAutoSpd(0); o.head = aeroAutoSpd(25);
    const n0 = aero.n; aero.n = 1.3; o.nrLoad = aeroNrLoad(1); o.nrLoad0 = aeroNrLoad(0); aero.n = n0;
    hold(80); S.alt = 5000; fly(1); simEng = 0; lever(AUTO_LREF); fly(4); o.warn = aeroWarns().map(w => w[0]).join(','); o.auto = !!aero.auto;
    simEng = 2; lever(tqRequired()); fly(3); o.after = aero.auto;
    return o; })()`);
  t.ok(A.calm.vMin < A.calm.vGlide && A.head.vGlide > A.calm.vGlide && A.head.ratio < A.calm.ratio,
    `자동회전 — 최소 강하 ${A.calm.vMin}kt(${A.calm.rodMin}fpm) · 최대 활공 ${A.calm.vGlide}kt(${A.calm.ratio.toFixed(1)}:1) · 맞바람 25kt 면 ${A.head.vGlide}kt(${A.head.ratio.toFixed(1)}:1)`);
  t.ok(A.nrLoad > 0 && A.nrLoad0 === 0, `하중 1.3g · 자동회전 — NR +${A.nrLoad.toFixed(1)}%(하중 없으면 ${A.nrLoad0})`);
  t.ok(A.auto && A.warn.includes('MIN ROD') && A.after === null, `PFD — 자동회전 중 ${A.warn} · 출력이 돌아오면 지운다`);

  // ── ⑰ 지형풍 — 바람 30kt · 바람 오는 쪽 0.5NM 에 2,000ft 능선 · 1,200ft 로 나는 중 ──
  const L = await page.evaluate(`(() => { ${PREP}
    const o = {}, tf = window.terrainFtAt;
    windSpd = 30; windDir = 270; S.hdg = 90; S.alt = 1200;
    const ridge = side => (lat, lon) => { const [n, e] = llNEm(S.lat, S.lon, lat, lon); return (side * e) > 0.3 * NM2M && (side * e) < 0.8 * NM2M ? 2000 : 0; };
    window.terrainFtAt = ridge(-1); aero.terrT = 9; aeroTerrStep(0.05, false); o.lee = { w: aero.wTgt, turb: aero.turb };
    window.terrainFtAt = ridge(1); aero.terrT = 9; aeroTerrStep(0.05, false); o.up = { w: aero.wTgt };
    window.terrainFtAt = () => 0; aero.terrT = 9; aeroTerrStep(0.05, false); o.flat = aero.wTgt;
    const sink = lee => { (${SIM_SETUP_SRC})(); joyAxes.coll = { i: 3, inv: false, abs: true }; windSpd = 30; windDir = 270; S.hdg = 90;
      window.terrainFtAt = lee ? ridge(-1) : () => 0; hold(80); S.alt = 1200; const a0 = S.alt; fly(20); return S.alt - a0; };
    o.sinkLee = sink(true); o.sinkFlat = sink(false);
    window.terrainFtAt = tf; windSpd = 0; aero.w = 0; aero.wTgt = 0; aero.turb = 0;
    return o; })()`);
  t.ok(L.lee.w < -300 && L.lee.turb > 5 && L.up.w > 100 && L.flat === 0,
    `지형풍 — 풍하측 하강 ${L.lee.w.toFixed(0)}fpm · 난류 ${L.lee.turb.toFixed(1)}kt · 풍상측 상승 +${L.up.w.toFixed(0)}fpm · 평지 0`);
  t.ok(L.sinkLee < L.sinkFlat - 100, `풍하측에서 20초 — 높이 ${L.sinkLee.toFixed(0)}ft(평지 ${L.sinkFlat.toFixed(0)}ft)`);

  t.eq(errs.join(' | '), '', '페이지 오류 없음');

  // ── ⑧ 기종 자세 표 — Bell · R22 · 팬더는 기종 표(TUNE.pitchAc) · S-92 는 공통 표 · 자동회전 · 꼬리로터 기종 값 ──
  page = await reopenApp(page, { ac: 's92' });
  await appStarted(page);
  const S92 = await page.evaluate(() => ({ lvl: spdFromPitch(0), tbl: !!TUNE.pitchAc.s92, inertia: aeroInertia(), wantI: TUNE.aeroAc.s92.inertia }));
  t.ok(S92.lvl === 120 && !S92.tbl && S92.inertia === S92.wantI, `S-92 — 수평 자세 ${S92.lvl}kt(공통 표 — 4축 AFCS 를 이 표에 맞췄다) · 로터 관성 ${S92.inertia}`);
  page = await reopenApp(page, { ac: 'r22' });
  await appStarted(page);
  const R22 = await page.evaluate(`(() => { ${PREP} const o = { lvl: spdFromPitch(0), want: TUNE.pitchAc.r22.find(r => r[0] === 0)[1], aug: (aero.slowT = 9, aeroPre(0.05, false), aero.aug), inertia: aeroInertia() };
    S.spd = 80; S.bnk = 40; aero.vs0 = null; for (let i = 0; i < 40; i++) aeroLoadStep(0.05, false); o.rbs = simRbsIas(); o.vne = simVne(); S.bnk = 0; aero.n = 1;
    return o; })()`);
  t.ok(R22.lvl === R22.want && R22.aug === 0 && R22.inertia < 1 && R22.rbs < R22.vne,
    `R22 — 수평 자세 ${R22.lvl}kt · SAS 없음 · 로터 관성 ${R22.inertia} · 경사 40° 후퇴익 실속 ${R22.rbs.toFixed(0)}kt(VNE ${R22.vne.toFixed(0)})`);

  // ── Bell 206 · R22 — 자세에 따른 속도 출렁임 없음(팬더 조종감) — 조종간 펄스 뒤 장주기 진동 없이 그 속도로 돌아온다 ──
  const swing = () => page.evaluate(`(() => { ${PREP}
    const A = TUNE.aeroAc[AC_TYPE], un = { unP: A.unP, unR: A.unR, unNz: A.unNz, unYaw: A.unYaw };
    Object.assign(A, { unP: 0, unR: 0, unNz: 0, unYaw: 0 });   // 장주기 진동만 잰다 — Bell · R22 늘 무안정(자세가 벗어남)은 'AP OFF 무안정' 검사가 본다
    (${SIM_SETUP_SRC})(); joyAxes.coll = { i: 3, inv: false, abs: true };
    aero.slowT = 9; aero.ph = 0; aero.phv = 0; hold(90); S.alt = 3000; _ax(1, 0); fly(4);
    const s0 = S.spd; _ax(1, 0.1); fly(3); _ax(1, 0);
    let ph = 0, lo = 1e9; for (let i = 0; i < 30; i++) { fly(1); ph = Math.max(ph, Math.abs(aero.ph)); if (i > 5) lo = Math.min(lo, S.spd); }
    Object.assign(A, un);
    return { ph, under: s0 - lo, end: Math.abs(S.spd - s0), k: aeroP('phK') + aeroP('phHiK') }; })()`);
  const SR = await swing();
  page = await reopenApp(page, { ac: 'b206' });
  await appStarted(page);
  const SB = await swing();
  for (const [n, o] of [['R22', SR], ['Bell 206', SB]])
    t.ok(o.k === 0 && o.ph < 0.01 && o.under < 2 && o.end < 1,
      `${n} — 조종간 펄스 뒤 장주기 진동 없음(${o.ph.toFixed(3)}°) · 원래 속도 아래로 ${o.under.toFixed(1)}kt · 30초 뒤 차이 ${o.end.toFixed(1)}kt`);
}
