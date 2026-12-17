// 안정 1 — 비행 상태 감시(07-sim.js simGuardStep · 14c-simrotor.js 걸이)
//   운동식 값이 NaN · 무한 · 터무니없는 값이 되면 직전 정상 상태로 되돌린다(계기 · 지도가 굳지 않게) · 🩺 진단에 횟수
export const name = '비행 상태 감시';

export async function run(page, t) {
  const r = await page.evaluate(async () => {
    const o = {};
    const until = (f, ms = 8000) => new Promise(res => { const t0 = performance.now(); const go = () => { if (f()) return res(true); if (performance.now() - t0 > ms) return res(false); requestAnimationFrame(go); }; go(); });
    if (!simModeOn) toggleSimMode(true, { ground: false });
    S.alt = 1500; S.spd = 60; S.vs = 0; S.hdg = 90; S.running = true;
    // 정상 상태가 한 번 남을 때까지(0.5초마다)
    await until(() => _simGuard.snap && _simGuard.snap.alt > 1000);
    const n0 = simGuardStat().n, alt0 = S.alt;
    // ① 위치가 NaN — 직전 정상 상태(0.5초 안)로 되돌린다(박자와 겹치지 않게 바로 부른다 · 물리 박자는 프레임 앞 · 걸음 끝마다 부른다)
    const lat0 = _simGuard.snap.lat;
    S.lat = NaN; o.ret1 = simGuardStep(performance.now());
    o.spd = o.ret1 === false && simGuardStat().n > n0 && S.lat === lat0;
    o.last1 = simGuardStat().last;
    o.altNear = Math.abs(S.alt - alt0) < 300;
    // ② SIM 상태(가감속)가 무한 — 걸이로 함께 되돌린다(박자와 겹치지 않게 바로 부른다)
    const n1 = simGuardStat().n;
    simAcc = Infinity; o.ret2 = simGuardStep(performance.now());
    o.acc = o.ret2 === false && simGuardStat().n > n1 && Number.isFinite(simAcc);
    o.last2 = simGuardStat().last;
    // ③ 발산(터무니없는 고도) — 되돌린다
    const n2 = simGuardStat().n;
    S.alt = 1e7; simGuardStep(performance.now());
    o.alt = simGuardStat().n > n2 && S.alt < 60000;
    // ④ 그 뒤로도 계속 난다(값이 다시 깨지지 않는다) · 진단 기록에 남는다
    const n3 = simGuardStat().n;
    await new Promise(res => setTimeout(res, 600));
    o.stable = simGuardStat().n === n3 && ['lat', 'lon', 'alt', 'spd', 'hdg', 'pit', 'bnk', 'vs', 'tq'].every(k => Number.isFinite(S[k]));
    o.diag = (diagReport().simGuard || {}).n >= 3;
    S.running = false; toggleSimMode(false);
    return o;
  });
  t.ok(r.spd && r.last1 === 'lat' && r.altNear, `위치가 NaN 이면 직전 정상 상태로 되돌린다(${r.last1})`);
  t.ok(r.acc && r.last2 === 'simAcc', `SIM 가감속이 무한이어도 되돌린다(${r.last2})`);
  t.ok(r.alt, '고도가 터무니없이 튀면(발산) 되돌린다');
  t.ok(r.stable && r.diag, '되돌린 뒤에는 그대로 날고 🩺 진단 기록에 횟수가 남는다');
}
