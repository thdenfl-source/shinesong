// 흰수리 교범 보완 Part C(14~18) — 사용자가 올린 FLM 1 · 2 · 4장 · AWL · AMM 12-20-06 요약과 맞춰 본다
//   ① 시운전 — 아이들 NG 약 68%(두 엔진 3% 안) · TRNG 엔진 NP 약 95% · ENG TRAIN HI · NORM 복귀 약 15초 · AFCS PBIT · LOW ROTOR RPM 점멸 뒤 소등
//   ② 저속 속도계 — 이륙 40 · 상승 50 KIAS 아래 요동 · PFD 20 KIAS 아래 지움 · APM1 LOCAL FAIL · ISI 20/18 히스테리시스
//   ③ 4장 목차 4.1 ~ 4.10  ④ 저온 첫 시동 EOP(201 psi 2분 허용 · 5분 안 정상) · 배터리 · SATCOM 예열 · 환기구 커버 · 해상 요건
//   ⑤ 세척 · 건조 단계  ⑥ 로터 브레이크(정상 · 긴급 → 비행 불가 · 70% 이상 금지 · 간격 5/15분 · CAS RTR BRK ON) · 후진 활주 · 등 · 전륜 잠금 · 결박고리
//   값은 모두 만든 숫자(합성) — 실제 비행 기록은 쓰지 않는다
import { SIM_SETUP_SRC } from './simmode.mjs';
export const name = '흰수리 교범 보완 Part C';

export async function run(page, t) {
  const r = await page.evaluate(`(() => {
    (${SIM_SETUP_SRC})();
    const o = {}, _ut = uiToast;
    const OV = ['pcd1', 'pcd2', 'trng1', 'trng2', 'noseLock', 'engAi1'], ov0 = {};
    OV.forEach(k => { ov0[k] = ovhdGet(k); });
    const ovBack = () => OV.forEach(k => { if (ov0[k] !== undefined && ovhdGet(k) !== ov0[k]) ovhdSet(k, ov0[k]); });
    const fn0 = { el: window.elecState, eq: window.kuhEquipOn, oat: window.oatNowC, ep: window.engParams };
    const ldg0 = kgLt.ldgE, gnd0 = _simOnGnd, nr0 = simNr;
    const step = (s, d = 0.5) => { for (let i = 0; i < Math.round(s / d); i++) kuhSys7Step(d); };
    let fake = null;
    const E = (ng, tgt = 600) => ({ tq: ng > 80 ? 40 : 0, ng, tgt, np: ng > 50 ? 100 : 0 });
    const useFake = (ng1, ng2, nr, tgt) => { fake = { e1: E(ng1, tgt), e2: E(ng2, tgt), nr }; window.engParams = () => fake; };
    const useReal = () => { window.engParams = fn0.ep; };
    try {
      uiToast = () => {};
      o.kuh = !!KUH_HUMS;
      kuhSys7Clear();
      // ── 한계 DB ──
      o.lim = ['ruNgIdle', 'ruNgSplit', 'ruEopLo', 'ruEopHi', 'ruMgbP', 'ruHydLo', 'ruHydHi', 'ruNrLo', 'ruNrHi', 'ruTqSplit', 'ruTrngNp', 'ruTrngNorm',
        'iasNoisy', 'iasNoisyClb', 'iasBlank', 'isiUp', 'isiDn', 'battAwl1', 'battAwl2', 'eopCold', 'eopColdMin', 'eopNormMin', 'satcomCold',
        'ventCover1', 'ventCover2', 'ngrGnd', 'seaRafts', 'washTgt', 'washNg', 'washAts', 'washPsi', 'dryHr', 'dryMotor', 'dryNg', 'dryTq', 'dryAi', 'dryOff', 'dryCool',
        'rbPsiMin', 'rbPsiMax', 'rbNrNorm', 'rbNrEmer', 'rbGap1', 'rbGap2', 'rbPark', 'ltClr', 'tieCeil', 'tieFloorH', 'tieFloor45', 'tieFloorV'].map(k => kuhLimV(k));

      // ── ① 엔진 값(실제 engParams 걸이) — 아이들 · TRNG · NORM 복귀 ──
      useReal();
      const ig = [kuhIdleNg(1), kuhIdleNg(2)];
      const ng = () => { const p = engParams(); return [p.e1.ng, p.e2.ng, p.e1.np, p.e2.np, p.nr]; };
      o.fly = ng();
      ovhdSet('pcd1', 'IDLE'); ovhdSet('pcd2', 'IDLE'); o.idle = ng(); o.idleRows = kuhRunupRows().find(s => s.k === 'idle').rows.map(x => x[3]);
      ovhdSet('pcd1', 'FLY'); ovhdSet('pcd2', 'FLY');
      ovhdSet('trng1', 'TRNG'); o.trng = ng(); o.trngMode = kuhEngMode(); o.trngRows = kuhRunupRows().find(s => s.k === 'trng').rows.map(x => x[3]);
      ovhdSet('trng1', 'NORM'); const n0 = ng(); step(kuhLimV('ruTrngNorm') / 2); const n1 = ng(); step(kuhLimV('ruTrngNorm') / 2 + 1); const n2 = ng();
      o.norm = [n0[2], n1[2], n2[2], n0[0], n2[0]];
      o.ig = ig;
      o.sections = kuhRunupRows().map(s => [s.k, s.rows.length, s.rows.every(x => x.length === 4)]);
      // PBIT · LOW ROTOR RPM — 지상(WOW)
      kuhSys7Clear(); S.spd = 0; _simOnGnd = true;
      simNr = 80; step(1); const lrr1 = [kuhRu.lrr.seen, kuhRu.lrr.clr];
      simNr = 100; step(1); o.lrr = [...lrr1, kuhRu.lrr.clr];
      const pb1 = kuhRu.pbit.st; step(21); o.pbit = [pb1, kuhRu.pbit.st];

      // ── ② 저속 속도계 ──
      const up = kuhLimV('isiUp'), dn = kuhLimV('isiDn');
      let on = false; o.isi = [0, up - 1, up, up - 1, dn + 0.5, dn - 0.1, up - 1, up + 1].map(v => { const q = kuhIsiShown(v, on); on = q[1]; return on; });
      o.blank = [appHookPipe('iasBlank', false, kuhLimV('iasBlank') - 1), appHookPipe('iasBlank', false, kuhLimV('iasBlank') + 1)];
      o.low = [kuhIasLow(30, 1, ''), [0.3, 0.9, 1.7, 2.4].map(tt => kuhIasLow(30, tt, 'to'))];
      _simOnGnd = false; S.alt = 100; S.vs = 0;
      o.zone = [kuhIasZone(kuhLimV('iasNoisy') - 10), kuhIasZone(kuhLimV('iasNoisy') + 2)];
      S.vs = 800; S.tq = 90; o.zone.push(kuhIasZone(kuhLimV('iasNoisyClb') - 5));
      S.vs = 0; S.tq = 60; S.alt = 1000; o.zone.push(kuhIasZone(kuhLimV('iasNoisy') - 10));
      S.alt = 100; S.spd = kuhLimV('iasNoisy') - 15; step(4); o.pfl = [kuhIasLo.zone, kuhSysMsgs().includes('APM1 LOCAL FAIL')];
      S.spd = 60; step(1); o.pfl.push(kuhSysMsgs().includes('APM1 LOCAL FAIL'));
      S.alt = 2000; S.spd = 100; _simOnGnd = gnd0;

      // ── ③ 4장 목차 ──
      o.toc = [K4_TOC.length, K4_TOC.every((x, i) => x[0] === '4.' + (i + 1) && x.length === 4)];

      // ── ④ 저온 첫 시동 EOP · 환경 ──
      o.eopFn = [kuhEopCold(5, 0), kuhEopCold(-10, 0), kuhEopCold(-30, 0), kuhEopCold(-10, 300) < kuhEopCold(-10, 0) * 0.1];
      let oat = -25; window.oatNowC = () => oat;
      kuhSys7Clear(); useFake(0, 0, 0); step(1);
      useFake(90, 0, 100); step(1);
      const D1 = eisData(), R1 = kuhLimChecks().find(x => x[0] === 'EOP1');
      o.eop = [kuhEop[1].cold, D1.eop[0] > kuhLimV('eopRedHi'), R1 && R1[4] && R1[4].z, R1 && R1[4] && R1[4].id];
      kuhEop[1].t = kuhLimV('eopColdMin') * 60 + 10; kuhEop[1].over0 = 1000;   // 2분 지나도 200 넘으면 빨강(합성 값)
      const R2 = kuhLimChecks().find(x => x[0] === 'EOP1'); o.eop.push(R2 && R2[4] && R2[4].z, R2 && R2[4] && R2[4].id);
      kuhEop[1].t = 0; kuhEop[1].over0 = kuhEopCold(oat, 0); step(kuhLimV('eopNormMin') * 60 + 2, 2); o.eop.push(kuhEop[1].cold);
      useFake(0, 0, 0); step(60, 5); useFake(90, 0, 100); step(1); o.eop.push(kuhEop[1].cold);   // 1분만 멎었다 — 첫 시동 아님
      // 배터리 · SATCOM · 환기구 · 해상
      let bv = 23.5, eq = true;
      window.elecState = () => { const E0 = fn0.el(); return Object.assign({}, E0, { bat: Object.assign({}, E0.bat, { v: bv }) }); };
      window.kuhEquipOn = () => eq;
      const envOk = k => { const x = kuhEnvRows().find(y => y[0] === k); return x ? x[3] : 'none'; };
      o.batt = [envOk('배터리')]; bv = 24.5; o.batt.push(envOk('배터리')); oat = 5; o.batt.push(envOk('배터리')); oat = -25;
      kuhEnv.sat = 0; const s1 = envOk('SATCOM 예열'); step(11 * 60, 10); o.sat = [s1, envOk('SATCOM 예열')];
      o.vent = [kuhVentNeed(kuhLimV('ventCover2')), kuhVentNeed(kuhLimV('ventCover1')), kuhVentNeed(kuhLimV('ventCover1') - 1)];
      kuhEnv.sea.vest = false; const sc1 = kuhSeaCheck(); kuhEnv.sea.vest = true; const sc2 = kuhSeaCheck();
      o.sea = [sc1.ok, sc1.miss.some(m => /구명조끼/.test(m)), sc2.ok];
      oat = 15;

      // ── ⑤ 세척 · 건조 ──
      kuhSys7Clear(); useFake(0, 0, 0, 100);
      ovhdSet('engAi1', 'ON'); kuhWashStart('wash', 1); step(1); o.wash = [kuhWash.mode, kuhWash.step];
      step(kuhLimV('washAts') * 60 + 10, 5); o.wash.push(kuhWash.atsSaid === true);
      kuhWashNext(); step(1); o.wash.push(kuhWash.mode, kuhWash.due !== null);   // 분사 → 끝(저절로) → 건조 기한
      step(kuhLimV('dryHr') * 3600 + 60, 60); o.wash.push(kuhWash.dueSaid === true);
      kuhWashStart('dry', 1); const d0 = kuhWash.step; step(kuhLimV('dryMotor') + 1); const d1 = kuhWash.step;
      useFake(70, 0, 100); step(1); const d2 = kuhWash.step;
      useFake(kuhLimV('dryNg') + 1, 0, 100); step(1); const d3 = kuhWash.step;
      step(kuhLimV('dryAi') * 60 + 2, 2); const d4 = kuhWash.step;
      ovhdSet('engAi1', 'OFF'); step(kuhLimV('dryOff') * 60 + 2, 2); const d5 = kuhWash.step;
      useFake(kuhLimV('dryNg') - 5, 0, 100); step(kuhLimV('dryCool') * 60 + 2, 2); const d6 = kuhWash.step;
      useFake(0, 0, 0); step(1);
      o.dry = [d0, d1, d2, d3, d4, d5, d6, kuhWash.mode, kuhWash.log.length];

      // ── ⑥ 로터 브레이크 ──
      _simOnGnd = true; S.spd = 0; S.alt = 0;
      const rb = (ng1, nr) => { kuhRbSet(false); useFake(ng1, ng1, nr); return kuhRbSet(true); };
      kuhSys7Clear(); o.rbRun = rb(90, 100);
      kuhSys7Clear(); o.rbHi = rb(0, kuhLimV('rbNrEmer') + 5);
      kuhSys7Clear(); o.rbEmer = [rb(0, kuhLimV('rbNrNorm') + 5), kuhRb.noFly, kuhCasMsgs().some(m => m.t === 'RTR BRK ON')];
      const cap0 = kuhRb.cap; step(2); o.rbEmer.push(cap0 - kuhRb.cap > 0);
      kuhRbSet(false); o.rbEmer.push(kuhCasMsgs().some(m => m.t === 'RTR BRK ON'));
      _simOnGnd = false; S.alt = 2000; step(1); o.rbNoFly = kuhGnd.log.some(x => /긴급 제동/.test(x[1])); _simOnGnd = true; S.alt = 0;
      // 간격 — 1차 → 2차 5분 · 그 뒤 15분
      kuhSys7Clear();
      const g = [rb(0, 40)]; kuhRbSet(false); step((kuhLimV('rbGap1') + 1) * 60, 5);
      g.push(rb(0, 40)); kuhRbSet(false); step((kuhLimV('rbGap1') + 1) * 60, 5);
      g.push(rb(0, 40)); kuhRbSet(false); step((kuhLimV('rbGap2') + 1) * 60, 5);
      g.push(rb(0, 40)); kuhRbSet(false); o.rbGap = g;
      // 제동 하 시동 — IDLE 까지 · PCD FLY 면 기록
      kuhSys7Clear(); o.rbPark = rb(0, 0); useFake(70, 70, 0); step(1); o.rbPark = [o.rbPark, kuhGnd.log.some(x => /PCD FLY/.test(x[1]))];
      kuhRbSet(false);
      // 전륜 잠금 — 풀린 채 PCD FLY → IDLE 이면 기록 · 기체가 돈다
      kuhSys7Clear(); useFake(90, 90, 100); S.hdg = 90;
      ovhdSet('noseLock', 'UNLOCK'); ovhdSet('pcd1', 'IDLE'); o.nwl = [kuhGnd.log.some(x => /NOSE WHEEL LOCK/.test(x[1])), Math.round(S.hdg)];
      ovhdSet('pcd1', 'FLY'); ovhdSet('noseLock', 'LOCK'); const nl = kuhGnd.log.length; ovhdSet('pcd1', 'IDLE'); ovhdSet('pcd1', 'FLY'); o.nwl.push(kuhGnd.log.length === nl);
      // 후진 활주 · 등이 나온 채 활주
      kuhSys7Clear(); S.spd = -3; step(0.5); o.taxi = [kuhGnd.log.some(x => /후진/.test(x[1]))];
      S.spd = 5; kgLt.ldgE = 30; step(0.5); o.taxi.push(kuhGnd.log.some(x => /착륙등/.test(x[1])));
      kgLt.ldgE = ldg0; S.spd = 0;
      // 결박고리
      o.tie = [kuhTieCheck(kuhLimV('tieFloorH') + 50, 'floorH').ok, kuhTieCheck(kuhLimV('tieFloorH') + 50, 'floor45').ok, kuhTieCheck(kuhLimV('tieCeil'), 'ceil').ok];

      // ── 창 · 시나리오 줄 ──
      useReal();
      kuhSys7Clear();
      o.tabs = ['ru', 'ias', 'toc', 'env', 'wash', 'gnd'].map(k => { kuhSys7Open(k); const w = document.getElementById('kuhsys7-wrap'); return [k, w && w.style.display === 'flex' && w.querySelectorAll('[data-k10]').length > 2]; });
      kuhSys7Open('gnd'); document.querySelector('#kuhsys7-wrap [data-k10="rb"]').click(); o.win = [kuhRb.on];
      document.querySelector('#kuhsys7-wrap [data-k10="rb"]').click(); o.win.push(kuhRb.on);
      document.querySelector('#kuhsys7-wrap [data-k10="x"]').click(); o.win.push(document.getElementById('kuhsys7-wrap').style.display);
      o.scn = SCN_EMG.some(x => x[1] === 'kuhSys7Open');
    } finally {
      uiToast = _ut; window.elecState = fn0.el; window.kuhEquipOn = fn0.eq; window.oatNowC = fn0.oat; window.engParams = fn0.ep;
      kgLt.ldgE = ldg0; _simOnGnd = gnd0; simNr = nr0;
      ovBack(); kuhSys7Clear();
      toggleSimMode(false);
    }
    return o;
  })()`);

  t.ok(r.kuh, '흰수리(KUH-1CG) 기본 기종');
  const L = r.lim;
  t.ok(L.every(v => Number.isFinite(v)) && L[0] === 68 && L[1] === 3 && L[2] === 23 && L[3] === 100 && L[4] === 6 && L[5] === 2700 && L[6] === 3200,
    `한계 DB — 아이들 NG ${L[0]}% · 차 ${L[1]}% · EOP ${L[2]}~${L[3]} · MGB P ${L[4]} · HYD ${L[5]}~${L[6]}(FLM 2.3.3)`);
  t.ok(L[7] === 96 && L[8] === 104 && L[9] === 5 && L[10] === 95 && L[11] === 15, `Runup NR/NP ${L[7]}~${L[8]} · TQ 차 ${L[9]} · TRNG NP ${L[10]} · NORM ${L[11]}초(FLM 2.3.4)`);
  t.ok(L[12] === 40 && L[13] === 50 && L[14] === 20 && L[15] === 20 && L[16] === 18, `저속 속도계 ${L[12]} · ${L[13]} · 미시현 ${L[14]} · ISI ${L[15]}/${L[16]}(FLM 4.6.1 · 7.15)`);
  t.ok(L[17] === 23 && L[18] === 24 && L[19] === 201 && L[20] === 2 && L[21] === 5 && L[22] === -20 && L[23] === 15 && L[24] === 40 && L[25] === 87 && L[26] === 2,
    '저온 · 고온 · 해상 — AWL 23/24 V · EOP 201 psi 2분 · 5분 · SATCOM −20°C · 커버 15/40°C · NGR 87% · 보트 2척');
  t.ok(L[27] === 125 && L[28] === 16 && L[29] === 2 && L[30] === 40 && L[31] === 2 && L[32] === 30 && L[33] === 90 && L[34] === 60 && L[35] === 2 && L[36] === 2 && L[37] === 2,
    '세척 · 건조(AMM 12-20-06) — TGT 125 · NG 16 · ATS 2분 · 40 psi · 2시간 · 30초 · NG 90/TQ 60 · A/I 2분 · 2분 · 냉각 2분');
  t.ok(L[38] === 2176 && L[39] === 2465 && L[40] === 50 && L[41] === 70 && L[42] === 5 && L[43] === 15 && L[44] === 24 && L[45] === 31 && L[46] === 3500 && L[47] === 1333 && L[48] === 2000 && L[49] === 2666,
    '지상 — 로터 브레이크 2,176~2,465 psi · 50/70% · 5/15분 · 24시간 · 31 cm · 결박고리 3,500/1,333/2,000/2,666 lb');

  // ① 엔진 값
  const [ig1, ig2] = r.ig;
  t.ok(Math.abs(r.idle[0] - ig1) < 0.05 && Math.abs(r.idle[1] - ig2) < 0.05 && Math.abs(ig1 - ig2) <= L[1] && Math.abs(ig1 - L[0]) < 0.01,
    `PCD IDLE — NG ${r.idle[0].toFixed(1)} · ${r.idle[1].toFixed(1)}%(약 ${L[0]}% · 두 엔진 ${L[1]}% 안)`);
  t.ok(r.fly[0] > ig1 && r.fly[1] > ig2, `PCD FLY 의 NG(${r.fly[0].toFixed(1)} · ${r.fly[1].toFixed(1)})는 아이들보다 높다`);
  t.ok(r.idleRows[0] === true && r.idleRows[1] === true && r.idleRows[2] === true, `시운전 점검 — 아이들 NG · 차 · EOP 칸이 맞음(${r.idleRows.join(' · ')})`);
  t.ok(Math.abs(r.trng[2] - Math.min(r.trng[4], L[10])) < 0.05 && Math.abs(r.trng[0] - ig1) < 0.05 && r.trngMode === 'TRN_HI',
    `TRAINING 1 — 미점검 엔진 NP ${r.trng[2].toFixed(1)}%(약 ${L[10]}) · NG 아이들 · ENG TRAIN HI(${r.trngMode})`);
  t.ok(r.trngRows[0] === true && r.trngRows[1] === true && r.trngRows[2] === true, `시운전 점검 — TRAINING 칸(${r.trngRows.join(' · ')})`);
  t.ok(r.norm[0] < r.norm[1] && r.norm[1] < r.norm[2] && Math.abs(r.norm[2] - r.fly[2]) < 0.5 && r.norm[3] < r.norm[4],
    `NORM 복귀 — NP ${r.norm.slice(0, 3).map(v => v.toFixed(1)).join(' → ')}%(약 ${L[11]}초) · NG 도 아이들에서 오른다`);
  t.ok(['idle', 'fly', 'trng', 'pbit', 'hover', 'maxpwr'].every(k => r.sections.some(s => s[0] === k && s[1] > 0 && s[2])), '시운전 점검표 — 아이들 · Runup · TRAINING · PBIT · 제자리비행 · 최대 동력 점검');
  t.ok(r.lrr[0] && !r.lrr[1] && r.lrr[2], 'LOW ROTOR RPM — Runup 중 시현 → NR 97% 넘으면 소등(점멸 뒤 소등)');
  t.ok(r.pbit[0] === 'RUN' && r.pbit[1] === 'PASS', `AFCS PBIT — 지상(WOW) NR 이 오르면 저절로(${r.pbit.join(' → ')})`);

  // ② 저속 속도계
  t.ok(r.isi.join() === 'false,false,true,true,true,false,false,true', `ISI — 오를 때 ${L[15]} kt 에서 0 → 20 · 내릴 때 ${L[16]} kt 에서 20 → 0(${r.isi.join(' ')})`);
  t.ok(r.blank[0] === true && r.blank[1] === false, `PFD — ${L[14]} KIAS 아래는 숫자를 지운다`);
  t.ok(r.low[0] === 30 && r.low[1].some(v => Math.abs(v - 30) > 0.5) && r.low[1].every(v => v >= 0 && Math.abs(v - 30) < 10),
    `요동 — 구간 밖은 그대로 · 이륙 구간은 흔들린다(${r.low[1].map(v => v.toFixed(1)).join(' · ')})`);
  t.ok(r.zone.join() === 'to,,clb,', `구간 — 이륙(전파고도 낮고 ${L[12]} 아래) · 그 위는 아님 · 높은 동력 상승(${L[13]} 아래) · 높이 올라가면 아님 (${r.zone.join(' | ')})`);
  t.ok(r.pfl[0] === 'to' && r.pfl[1] === true && r.pfl[2] === false, 'APM1 LOCAL FAIL(PFL) — 저속 구간에 머물면 잠깐 · 벗어나면 저절로 사라진다');

  // ③ 4장 목차
  t.ok(r.toc[0] >= 10 && r.toc[1], `FLM 4장 목차 ${r.toc[0]}절(4.1 ~ 4.10)`);

  // ④ 저온 · 환경
  const ef = r.eopFn;
  t.ok(ef[0] === 0 && ef[2] > ef[1] && ef[1] > 0 && ef[3], `저온 첫 시동 EOP 더하기 — 0°C 위 0 · 추울수록 크다 · 시간이 지나면 준다(${ef[1].toFixed(0)} · ${ef[2].toFixed(0)} psi)`);
  t.ok(r.eop[0] && r.eop[1] && r.eop[2] === 'yel' && r.eop[3] === 'eopColdMin', `0°C 이하 첫 시동 — EOP ${L[19]} psi 이상은 ${L[20]}분까지 황색 허용(${r.eop[2]} · ${r.eop[3]})`);
  t.ok(r.eop[4] === 'red' && r.eop[5] === 'eopRedHi', `${L[20]}분이 지나도 200 psi 넘으면 빨강(${r.eop[4]})`);
  t.ok(r.eop[6] === false && r.eop[7] === false, `${L[21]}분 안에 정상 범위로 돌아온다 · 잠깐 멎었다 다시 켠 엔진은 첫 시동이 아니다`);
  t.ok(r.batt[0] === false && r.batt[1] === true && r.batt[2] === null, '배터리 — 저온에서 24 V 아래는 모자람 · 넉넉하면 맞음 · 0°C 위는 해당 없음');
  t.ok(r.sat[0] === false && r.sat[1] === true, `SATCOM — ${L[22]}°C 아래는 예열 뒤 사용`);
  t.ok(r.vent.join() === 'NONE,RT,ALL', `환기구 커버 — ${L[24]}°C 이상 모두 제거 · ${L[23]}°C 이상 우측 최상단만 · 그 아래 모두(${r.vent.join(' · ')})`);
  t.ok(!r.sea[0] && r.sea[1] && r.sea[2], '해상 비행 요건 — 구명조끼 · 구명보트 2척(수용 인원) · ELT');

  // ⑤ 세척 · 건조
  t.ok(r.wash[0] === 'wash' && r.wash[1] === 1 && r.wash[2] && r.wash[3] === '' && r.wash[4] && r.wash[5],
    `세척 — TGT ${L[27]}°C 아래 · A/I ON 이면 분사 단계 · 시동기 ${L[29]}분 넘으면 알림 · 끝나면 ${L[31]}시간 안 건조 · 넘으면 알림`);
  t.ok(r.dry.slice(0, 7).join() === '0,1,2,3,4,5,6' && r.dry[7] === '' && r.dry[8] >= 7,
    `건조 가동 — 모터링 → 시동 → NG ${L[33]}% → A/I ON ${L[35]}분 → OFF ${L[36]}분 → 냉각 ${L[37]}분 → 정지(${r.dry.slice(0, 7).join(' → ')})`);

  // ⑥ 지상 운용
  t.ok(r.rbRun === 'VIOL' && r.rbHi === 'VIOL', '로터 브레이크 — 엔진 작동 · 로터 회전 중 · NR 70% 이상은 금지');
  t.ok(r.rbEmer[0] === 'EMER' && r.rbEmer[1] && r.rbEmer[2] && r.rbEmer[3] && !r.rbEmer[4], 'NR 50~70% 긴급 제동 — 비행 불가 · CAS RTR BRK ON · NR 이 준다 · 풀면 CAS 꺼짐');
  t.ok(r.rbNoFly, '긴급 제동 뒤 떠오르면 기록');
  t.ok(r.rbGap.join() === 'NORM,NORM,VIOL,NORM', `제동 간격 — 1차 → 2차 ${L[42]}분 · 그 뒤 ${L[43]}분(${r.rbGap.join(' · ')})`);
  t.ok(r.rbPark[0] === 'PARK' && r.rbPark[1], '제동 하 시동 — 주기 제동 · PCD FLY 로 IDLE 을 넘으면 기록');
  t.ok(r.nwl[0] && r.nwl[1] !== 90 && r.nwl[2], `전륜 잠금 — 풀린 채 PCD FLY → IDLE 이면 기록 · 기체가 돈다(${r.nwl[1]}°) · LOCK 이면 조용`);
  t.ok(r.taxi[0] && r.taxi[1], `후진 지상 활주 금지 · 등이 나온 채 활주(${L[45]} cm) 알림`);
  t.ok(r.tie[0] === false && r.tie[1] === true && r.tie[2] === true, '화물실 결박고리 — 방향마다 한계');

  // 창
  t.ok(r.tabs.every(x => x[1]), `🛫 흰수리 계통 7 창 탭(${r.tabs.map(x => x[0] + (x[1] ? '✓' : '✗')).join(' ')})`);
  t.ok(r.win[0] === true && r.win[1] === false && r.win[2] !== 'flex', '창에서 로터 브레이크 걸기 · 풀기 · 닫기');
  t.ok(r.scn, '🎬 시나리오 → 🚨 비상절차에 줄이 있다');
}
