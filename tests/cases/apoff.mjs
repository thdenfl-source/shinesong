// AP OFF 무안정(14d-simaero.js aeroUnaugStep · 23-afcs.js) — 흰수리 · S-92 · 팬더
//   AP1 · AP2(팬더 LANE 1 · 2)는 주 · 예비 — 하나만 살아 있어도 상위모드 · 자세 유지를 다 쓴다
//   둘 다 끄면 SAS 도 없다 — 조종간 펄스 뒤 자세가 돌아오지 않고 벗어나 커진다 · 조종간으로 잡으면 지킨다 · FMA 는 SAS 가 아니라 OFF
//   Bell 206 · R22 — AFCS · SAS 가 없어 늘 무안정(흰수리 AP OFF 의 20%) · 기준선(무안정 끔)보다 천천히 더 벗어난다
import { SIM_SETUP_SRC, SIM_FLY_SRC } from './simmode.mjs';
import { reopenApp, appStarted } from '../lib/env.mjs';

export const name = 'AP OFF 무안정';

const PREP = `(${SIM_SETUP_SRC})(); const fly = ${SIM_FLY_SRC};
  joyAxes.coll = { i: 3, inv: false, abs: true };
  const lever = tq => _ax(3, Math.max(-1, Math.min(1, tq / SIM_LEVER_TOP * 2 - 1)));
  const hold = kt => { S.spd = kt; simLat = 0; S.pit = pitchFromSpd(kt); simTrimHoldSpeed(); S.tq = tqRequired(); lever(S.tq); };`;

// 흔들림(무작위)은 끄고 조종간 펄스로만 잰다 — 같은 입력이면 같은 결과
const PROBE = `(() => { ${PREP}
  if (acIs('s92')) { ['sas1', 'sas2', 'trY', 'trC', 'trK'].forEach(k => { s92c[k] = 'ON'; }); s92c.sas1p = 'PRI'; s92c.sas2p = 'PRI'; }
  const nz = TUNE.aero.unNz, yw = TUNE.aero.unYaw; TUNE.aero.unNz = 0; TUNE.aero.unYaw = 0;
  const run = (a1, a2, pilot) => {
    (${SIM_SETUP_SRC})(); joyAxes.coll = { i: 3, inv: false, abs: true };
    ovhdSet('ap1', a1 ? 'OUT' : 'IN'); ovhdSet('ap2', a2 ? 'OUT' : 'IN'); afcsGuard();
    aero.slowT = 9; aero.ph = 0; aero.phv = 0; hold(100); S.alt = 3000; _ax(0, 0); _ax(1, 0); fly(3);
    const A = afcsAxes(), p0 = S.pit, b0 = S.bnk;
    const o = { ap1: A.ap1, ap2: A.ap2, apOff: A.apOff, ase: aseOn, un: aero.unOn, ias: afcsEngageWhy('ias'), hdg: afcsEngageWhy('hdg') };
    _ax(1, -0.15); _ax(0, 0.15); fly(1); _ax(1, 0); _ax(0, 0);                    // 기수 듦 · 오른 경사 1초
    let e2 = 0, e30 = 0, iP = 0, iB = 0;
    for (let i = 0; i < 30; i++) {
      if (pilot) for (let j = 0; j < 10; j++) { const ep = S.pit - p0, eb = S.bnk - b0; iP += ep * 0.1; iB += eb * 0.1;   // 0.1초마다 잡는 손(남은 치우침도 마저 잡는다)
        _ax(1, clamp(0.10 * ep + 0.04 * iP, -1, 1)); _ax(0, clamp(-0.06 * eb - 0.03 * iB, -1, 1)); fly(0.1); }
      else fly(1);
      const e = Math.max(Math.abs(S.pit - p0), Math.abs(S.bnk - b0));
      if (i < 2) e2 = Math.max(e2, e); e30 = Math.max(e30, e);
    }
    o.e2 = e2; o.e30 = e30; o.end = Math.max(Math.abs(S.pit - p0), Math.abs(S.bnk - b0));
    _ax(0, 0); _ax(1, 0); ovhdSet('ap1', 'OUT'); ovhdSet('ap2', 'OUT'); afcsGuard();
    return o;
  };
  const r = { both: run(1, 1), ap1: run(1, 0), ap2: run(0, 1), off: run(0, 0), pilot: run(0, 0, 1) };
  ovhdSet('ap1', 'IN'); ovhdSet('ap2', 'IN'); afcsGuard(); r.fma = typeof afcsUnaugAc === 'function' && afcsUnaugAc();
  ovhdSet('ap1', 'OUT'); ovhdSet('ap2', 'OUT'); afcsGuard();
  TUNE.aero.unNz = nz; TUNE.aero.unYaw = yw;
  return r; })()`;

// Bell 206 · R22 — 스위치 없이 늘 무안정 · 흔들림은 끄고 펄스로 잰다 · base 는 무안정을 끈 같은 비행(R22 는 펄스 뒤 경사가 남는다)
const PROBE_B = `(() => { ${PREP}
  const A = TUNE.aeroAc[AC_TYPE], un = { unP: A.unP, unR: A.unR, unNz: A.unNz, unYaw: A.unYaw };
  const run = (pilot, zero) => {
    Object.assign(A, un, { unNz: 0, unYaw: 0 }, zero ? { unP: 0, unR: 0 } : {});
    (${SIM_SETUP_SRC})(); joyAxes.coll = { i: 3, inv: false, abs: true };
    aero.slowT = 9; aero.ph = 0; aero.phv = 0; hold(90); S.alt = 3000; _ax(0, 0); _ax(1, 0); fly(3);
    const p0 = S.pit, b0 = S.bnk, o = { un: aero.unOn };
    _ax(1, -0.15); _ax(0, 0.15); fly(1); _ax(1, 0); _ax(0, 0);
    let e2 = 0, e20 = 0, iP = 0, iB = 0;
    for (let i = 0; i < 20; i++) {
      if (pilot) for (let j = 0; j < 10; j++) { const ep = S.pit - p0, eb = S.bnk - b0; iP += ep * 0.1; iB += eb * 0.1;
        _ax(1, clamp(0.10 * ep + 0.04 * iP, -1, 1)); _ax(0, clamp(-0.06 * eb - 0.03 * iB, -1, 1)); fly(0.1); }
      else fly(1);
      const e = Math.max(Math.abs(S.pit - p0), Math.abs(S.bnk - b0));
      if (i < 2) e2 = Math.max(e2, e); e20 = Math.max(e20, e);
    }
    o.e2 = e2; o.e20 = e20; o.end = Math.max(Math.abs(S.pit - p0), Math.abs(S.bnk - b0)); _ax(0, 0); _ax(1, 0);
    return o;
  };
  const r = { base: run(0, 1), off: run(0, 0), pilot: run(1, 0), k: un.unP };
  Object.assign(A, un);
  return r; })()`;

export async function run(page, t) {
  await appStarted(page);
  let kuh = null;
  for (const [ac, nm] of [['aw189', '흰수리'], ['s92', 'S-92'], ['as565', '팬더']]) {
    if (ac !== 'aw189') { page = await reopenApp(page, { ac }); await appStarted(page); }
    const R = await page.evaluate(PROBE);
    if (ac === 'aw189') kuh = R.off;
    const f = x => x.toFixed(1);
    t.ok(R.both.ase && !R.both.un && R.both.end < 1, `${nm} AP1 · AP2 — 자세 유지(펄스 뒤 ${f(R.both.end)}° 로 돌아옴)`);
    for (const k of ['ap1', 'ap2'])
      t.ok(!R[k].apOff && R[k].ase && !R[k].un && !R[k].ias && !R[k].hdg && R[k].end < 1,
        `${nm} ${k.toUpperCase()} 하나만 — 주 · 예비라 AFCS 그대로(자세 유지 · IAS · HDG 걸 수 있음 · 펄스 뒤 ${f(R[k].end)}°)`);
    t.ok(R.off.apOff && R.off.un && !R.off.ase && R.off.e2 > 5 && R.off.e30 > 15,   // 2026-12 4배 — 2초 안에 크게 벗어난다
      `${nm} AP1 · AP2 모두 OFF — SAS 없음 · 펄스 뒤 2초 안에 크게 벗어난다(2초 ${f(R.off.e2)}° → 30초 ${f(R.off.e30)}°)`);
    t.ok(R.pilot.un && R.pilot.end < R.off.end * 0.5 && R.pilot.end < 6,
      `${nm} AP OFF — 조종간으로 잡으면 지킨다(${f(R.pilot.end)}° · 놓아 두면 ${f(R.off.end)}°)`);
    t.ok(R.fma, `${nm} — AP OFF 무안정 기종(FMA 는 SAS 가 아니라 OFF)`);
  }
  // Bell 206 · R22 — AP 스위치 없이 늘 무안정 · 흰수리 AP OFF 보다 훨씬 천천히(20%) · 그래도 기준선보다 더 벗어나 커진다 · 손으로 잡으면 지킨다
  for (const [ac, nm] of [['b206', 'Bell 206'], ['r22', 'R22']]) {
    page = await reopenApp(page, { ac }); await appStarted(page);
    const B = await page.evaluate(PROBE_B), f = x => x.toFixed(1);
    t.ok(B.off.un && B.k > 0 && B.off.e2 - B.base.e2 < 2 && B.off.e2 - B.base.e2 < kuh.e2 * 0.4 && B.off.e20 > B.base.e20 + 3,
      `${nm} — SAS 없음 · 늘 무안정(흰수리 AP OFF 의 20%): 2초 ${f(B.off.e2)}°(기준 ${f(B.base.e2)}° · 흰수리 ${f(kuh.e2)}°) → 20초 ${f(B.off.e20)}°(기준 ${f(B.base.e20)}°)`);
    t.ok(B.pilot.un && B.pilot.end < 6, `${nm} — 조종간으로 잡으면 지킨다(${f(B.pilot.end)}° · 놓아 두면 ${f(B.off.end)}°)`);
  }
  // FMA — 흰수리 PFD 세 칸이 OFF(황색)
  page = await reopenApp(page, { ac: 'aw189' }); await appStarted(page);
  const F = await page.evaluate(() => {
    ovhdSet('ap1', 'IN'); ovhdSet('ap2', 'IN'); afcsGuard();
    const A = afcsAxes(), lbl = A.apOff && afcsUnaugAc() ? 'OFF' : A.sas[0] ? 'SAS' : '';
    ovhdSet('ap1', 'OUT'); ovhdSet('ap2', 'OUT'); afcsGuard();
    return { lbl, one: (ovhdSet('ap1', 'IN'), afcsGuard(), afcsAxes().sas.some(Boolean)) };
  });
  await page.evaluate(() => { ovhdSet('ap1', 'OUT'); afcsGuard(); });
  t.ok(F.lbl === 'OFF' && !F.one, `흰수리 FMA — AP 둘 다 OFF 면 ${F.lbl} · AP 하나 OFF 면 SAS 없음`);
}
