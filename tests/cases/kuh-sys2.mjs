// 흰수리 계통 2(36g-kuhsys2.js) — 사용자가 올린 '20대 주제 1페이지 기술 요약서'의 3 · 5 · 6 · 7 · 8 과 맞춰 본다
//   바람(로터 시동 · 정지 · 강풍 A 영역 피토 오감지 · ADC 2) · 유압(E-PUMP AUTO · 저장조 누출 · 두 계통 상실 · 경사 30°) ·
//   전기 버스(배터리 단독) · FADEC(연소 정지 재점화 · 중단 · 지상 · PMA · 구동축 절단 · NG 과속 반복) · MGB 오일 상실 · 🛠 창
export const name = '흰수리 계통 2';

export async function run(page, t) {
  const r = await page.evaluate(() => {
    const o = {}, said = [], _ut = uiToast;
    const so = simModeOn; if (!simModeOn) toggleSimMode(true);
    frameOff('kuhSys2');                                                  // 박자가 끼어들지 않게 — 아래에서 kuhSys2Tick 으로 시간을 넣는다
    const OV = ['adcSel', 'emergPump', 'gen1', 'gen2', 'pcd1'], ov0 = {};
    OV.forEach(k => { ov0[k] = ovhdState[k]; });
    const keep = { hdg: S.hdg, spd: S.spd, alt: S.alt, bnk: S.bnk, lat: simLat, gnd: _simOnGnd, wd: windDir, ws: windSpd, sel: selHdg };
    let T = 1; kuhSys2Tick(T);
    const step = s => { for (let i = 0; i < Math.round(s * 10); i++) kuhSys2Tick(T += 100); };
    const run = n => { const e = fadec.e[n]; Object.assign(e, { ph: 'RUN', why: null, fault: null }); };
    const toast = re => said.some(m => re.test(m));
    try {
      uiToast = m => { said.push(String(m)); };
      o.kuh = !!KUH_HUMS;
      o.db = [kuhLimV('windStartHead'), kuhLimV('windStartCross'), kuhLimV('windStartTail'), kuhLimV('windHover'), kuhLimV('hydEpumpOn'), kuhLimV('mgbEmP'), kuhLimV('npOs'), kuhLimV('ngOs'), kuhLimV('relightNg')];
      o.grp = ['바람', '유압', '전기', '엔진', '동력전달'].every(g => Object.values(KUH_LIM).some(x => x.grp === g));
      // ── ③ 바람 ──
      _simOnGnd = false; S.alt = 300; S.bnk = 0; S.spd = 80; simLat = 0; run(1); run(2);
      const wind = (rel, kt) => { windDir = normA(S.hdg + rel); windSpd = kt; return kuhRotorWindOver(); };
      o.wHead = (wind(0, 46) || [])[0]; o.wHeadOk = wind(0, 44);
      o.wCross = (wind(90, 31) || [])[0]; o.wTail = (wind(180, 26) || [])[0]; o.wTailOk = wind(180, 24);
      // A 영역 — 상대풍 275° · 25 kt 에서 땅에 대해 멈춰 있다(대기속도 = 바람)
      wind(275, 25);
      const w = simWindRel(true); S.spd = w.fwd; simLat = w.lat;
      const Z = kuhZoneA(); o.zone = { inZone: Z.inZone, hover: Z.hover, on: Z.on };
      const ias0 = kuhIasShown(S.spd);
      const h0 = S.hdg; step(3);
      o.zoneIas = [+ias0.toFixed(1), +kuhIasShown(S.spd).toFixed(1)];
      o.zoneYaw = normA(S.hdg - h0 + 180) - 180;                          // 왼쪽이면 음수
      o.zoneSaid = toast(/A 영역/);
      ovhdState.adcSel = '2'; step(0.5);
      o.zoneAdc2 = { on: kuhZoneA().on, ias: +kuhIasShown(S.spd).toFixed(1) };
      ovhdState.adcSel = ov0.adcSel;
      windSpd = 0; S.spd = 80; simLat = 0; step(0.2);
      // 땅 위 로터 시동 바람 → 한계 감시
      const nr0 = simNr; _simOnGnd = true; simNr = 60; wind(90, 35);       // 로터가 오르는 중(NR 60%)
      o.wrot = kuhLimChecks().find(c => c[0] === 'WROT') || null;
      windSpd = 0; _simOnGnd = false; simNr = nr0;
      // ── ⑤ 유압 ──
      ovhdState.emergPump = 'AUTO';
      o.hydN = hydPsi(); o.epN = hydEmerPump();
      kuhCasFltSet('1 HYD PUMP', true); step(0.2);
      o.epAuto = { ep: hydEmerPump(), h1: hydPsi()[1], said: toast(/E-PUMP 저절로/) };
      ovhdState.emergPump = 'OFF'; o.epOff = { ep: hydEmerPump(), h1: hydPsi()[1] };
      ovhdState.emergPump = 'AUTO';
      kuhCasFltSet('2 RSVR LOW', true); step(0.2);
      o.epOnly = { why: kuhHydWhy(), h2: hydPsi()[2] };
      kuhCasFltSet('1 HYD PUMP', false); kuhCasFltSet('1 RSVR LOW', true); step(0.2);
      o.both = { why: kuhHydWhy(), h: hydPsi(), k: simHydK(), off: TUNE.hydOffK, said: toast(/두 유압 계통 상실/), rsvr: toast(/1 RSVR LOW/) };
      S.bnk = 35; o.bnk35 = kuhLimChecks().find(c => c[0] === 'BNKH') || null;
      S.bnk = 25; o.bnk25 = kuhLimChecks().find(c => c[0] === 'BNKH') || null;
      S.bnk = 0;
      _simOnGnd = true; o.bothGnd = kuhHydWhy(); _simOnGnd = false;
      ['1 RSVR LOW', '2 RSVR LOW'].forEach(x => kuhCasFltSet(x, false)); step(0.2);
      o.hydBack = { why: kuhHydWhy(), k: simHydK() };
      // ── ⑥ 전기 버스 ──
      o.busN = KUH_BUS.map(b => kuhBusOn(b[0]) ? 1 : 0).join('');
      ovhdState.gen1 = 'OFF'; ovhdState.gen2 = 'OFF';
      const E = elecState();
      o.busBatt = { battOnly: E.battOnly, acEss1: kuhBusOn('acEss1'), acEss2: kuhBusOn('acEss2'), acNess: kuhBusOn('acNess'), dcDir1: kuhBusOn('dcDir1'), dcEss1: kuhBusOn('dcEss1'), dcEss2: kuhBusOn('dcEss2'), dcSec: kuhBusOn('dcSec'), dcNess: kuhBusOn('dcNess'), util: kuhBusOn('battUtil'), epump: kuhEquipOn('HYD EPUMP'), egpws: kuhEquipOn('EGPWS') };
      ovhdState.gen1 = ov0.gen1; ovhdState.gen2 = ov0.gen2;
      // ── ⑦ FADEC ──
      // 연소 정지 — 높은 출력(NG 95)이면 3초 안에 다시 붙는다
      kuhEngFault(1, 'FLAMEOUT', true); fadec.e[1].ng = 95;
      o.fo = { ph: fadec.e[1].ph, tq: engParams().e1.tq, run: fadecRun(1) };
      step(2); o.fo.ph2 = fadec.e[1].ph;
      step(1.2); o.fo.ph3 = fadec.e[1].ph; o.fo.on = kuhEngFltOn(1, 'FLAMEOUT'); o.fo.said = toast(/자동 재점화 — NG/);
      // 낮은 출력(NG 60) — 50% 아래로 먼저 내려가 중단 · 수동 재시동 안내
      kuhEngFault(1, 'FLAMEOUT', true); fadec.e[1].ng = 60; step(2);
      o.foLow = { ph: fadec.e[1].ph, why: fadec.e[1].why || '' };
      run(1); kuhSys2Clear(); step(0.1);
      // 땅 위 — NG 63% 아래면 엔진 정지
      _simOnGnd = true; kuhEngFault(2, 'FLAMEOUT', true); fadec.e[2].ng = 70; step(1.5);
      o.foGnd = { ph: fadec.e[2].ph, why: fadec.e[2].why || '' };
      _simOnGnd = false; run(2); kuhSys2Clear(); step(0.1);
      // PMA 고장 — 자동 재점화 없음
      kuhEngFault(1, 'FLAMEOUT_PMA', true); fadec.e[1].ng = 95; step(3.5);
      o.pma = { ph35: fadec.e[1].ph }; step(4);
      o.pma.ph = fadec.e[1].ph; o.pma.why = fadec.e[1].why || '';
      run(1); kuhSys2Clear(); step(0.1);
      // 구동축 절단 — TQ 0 · NP 119 OS S-DOWN · 재시동 금지
      kuhEngFault(2, 'SHAFT', true);
      o.sh = { ph: fadec.e[2].ph, tq: engParams().e2.tq };
      o.sh.np = 0; for (let i = 0; i < 15; i++) { step(0.1); o.sh.np = Math.max(o.sh.np, fadec.e[2].np); }   // 정지 뒤에는 NP 가 다시 내려간다 — 가장 높았던 값
      o.sh.ph2 = fadec.e[2].ph; o.sh.why = fadec.e[2].why || '';
      o.sh.cas = fadecCas().map(m => m.t); o.sh.pfl = kuhSysMsgs();
      fadec.e[2].ph = 'CRANK'; step(0.1);
      o.sh.restart = { ph: fadec.e[2].ph, why: fadec.e[2].why || '' };
      run(2); kuhSys2Clear(); step(0.1);
      o.sh.cleared = kuhEngFltOn(2, 'SHAFT');
      // NG 과속 — 108.5% 넘으면 연료 차단 · 100% 아래로 오면 다시 점화 · 되풀이 · PCD OFF 로 끝
      kuhEngFault(1, 'NG_OS', true); engX[1].ng = 107.5;
      step(0.2); o.os = { ngShown: +engParams().e1.ng.toFixed(1), ph0: fadec.e[1].ph };
      step(0.4); o.os.ph1 = fadec.e[1].ph; o.os.cyc1 = engX[1].cyc; o.os.cas = fadecCas().map(m => m.t);
      step(1.6); o.os.ph2 = fadec.e[1].ph;
      step(4.5); o.os.cyc2 = engX[1].cyc;
      ovhdState.pcd1 = 'OFF'; step(0.1); o.os.off = kuhEngFltOn(1, 'NG_OS');
      ovhdState.pcd1 = ov0.pcd1; run(1); kuhSys2Clear(); step(0.1);
      // ── ⑧ MGB 오일 ──
      o.mgbN = { p: kuhMgbP(), cas: kuhMgbCas() };
      kuhMgbLoss(true); step(20);
      o.mgb20 = { cas: kuhMgbCas(), msgs: kuhCasMsgs().map(m => m.t).filter(x => /MGB/.test(x)) };
      step(60);
      o.mgb80 = { cas: kuhMgbCas(), eis: eisData().mgb[1], said: toast(/MGB TOT P —/) };
      S.spd = 100; o.mgbV = kuhLimChecks().find(c => c[0] === 'MGBV') || null; S.spd = 80;
      kuhMgbLoss(false); step(0.2); o.mgbBack = kuhMgbCas();
      // 꼬리로터 — 흰수리 점검표 안내
      said.length = 0; S.spd = 80; simTrFailSet('drive'); o.trDrive = said.some(m => /점검표 — 꼬리로터 추력 상실 — 기수 좌로/.test(m));
      said.length = 0; simTrFailSet('fixed'); o.trFixed = said.some(m => /점검표 — 페달 고정/.test(m));
      simTrFailSet(null);
      // ── 🛠 창 ──
      kuhSys2Open('flt');
      const wr = document.getElementById('kuhsys2-wrap');
      o.win = { open: wr.style.display === 'flex', flt: /ENG1/.test(wr.textContent) && /MGB 오일/.test(wr.textContent) };
      wr.querySelector('[data-k2="eng:2:FAIL_FIX"]').click(); o.win.ff = fadec.e[2].fault;
      wr.querySelector('[data-k2="eng:2:FAIL_FIX"]').click(); o.win.ff2 = fadec.e[2].fault;
      wr.querySelector('[data-k2="tab:bus"]').click(); o.win.bus = /AC-ESSENTIAL BUS 2/.test(wr.textContent) && /HYD EPUMP/.test(wr.textContent);
      wr.querySelector('[data-k2="tab:wind"]').click(); o.win.wind = /A 영역/.test(wr.textContent) && /SHOL/.test(wr.textContent);
      wr.querySelector('[data-k2="x"]').click(); o.win.closed = wr.style.display !== 'flex';
      o.menu = SCN_EMG.some(x => x[1] === 'kuhSys2Open') && FIND_ITEMS.some(x => x[1] === 'kuhSys2Open');
    } finally {
      kuhSys2Clear(); kuhCasFltClear();
      OV.forEach(k => { if (ov0[k] === undefined) delete ovhdState[k]; else ovhdState[k] = ov0[k]; });
      [1, 2].forEach(run);
      Object.assign(S, { hdg: keep.hdg, spd: keep.spd, alt: keep.alt, bnk: keep.bnk });
      simLat = keep.lat; _simOnGnd = keep.gnd; windDir = keep.wd; windSpd = keep.ws; selHdg = keep.sel;
      uiToast = _ut;
      frameOn('kuhSys2', kuhSys2Tick, 10);
      if (!so) toggleSimMode(false);
    }
    return o;
  });
  t.ok(r.kuh, '흰수리(aw189)');
  t.eq(JSON.stringify(r.db), JSON.stringify([45, 30, 25, 35, 2335, 32, 119, 108.5, 50]), '한계 DB — 바람 45/30/25 · 제자리 35 · E-PUMP 2,335 · MGB EM P 32 · NP 119 · NG 108.5 · 재점화 50');
  t.ok(r.grp, '한계 DB 에 바람 · 유압 · 전기 · 엔진 · 동력전달 묶음');
  t.ok(r.wHead === 'windStartHead' && !r.wHeadOk && r.wCross === 'windStartCross' && r.wTail === 'windStartTail' && !r.wTailOk,
    `로터 시동 · 정지 바람 — 정풍 45 · 측풍 30 · 배풍 25 (${r.wHead} ${r.wHeadOk} ${r.wCross} ${r.wTail} ${r.wTailOk})`);
  t.ok(r.wrot && r.wrot[4] && r.wrot[4].z === 'red' && r.wrot[4].id === 'windStartCross', `땅 위 로터 시동 측풍 35 kt → 한계 감시 빨강 (${JSON.stringify(r.wrot)})`);
  t.ok(r.zone.inZone && r.zone.hover && r.zone.on, `A 영역 — 상대풍 275° · 25 kt 제자리비행 (${JSON.stringify(r.zone)})`);
  t.ok(r.zoneIas[1] >= 40, `A 영역 — 좌측 피토가 40 kt 넘게 읽는다 (${r.zoneIas.join(' → ')})`);
  t.ok(r.zoneYaw < -3 && r.zoneSaid, `A 영역 — APM 이 걸려 있으면 기수가 좌로 돈다 (${r.zoneYaw.toFixed(1)}° · 알림 ${r.zoneSaid})`);
  t.ok(!r.zoneAdc2.on && r.zoneAdc2.ias < 40, `AHRS 패널 ADC 2 를 고르면 오감지가 사라진다 (${JSON.stringify(r.zoneAdc2)})`);
  t.ok(r.hydN[1] >= 2700 && r.hydN[2] >= 2700 && !r.epN, `유압 정상 — 두 계통 · E-PUMP 꺼짐 (${JSON.stringify(r.hydN)} · ${r.epN})`);
  t.ok(r.epAuto.ep && r.epAuto.h1 >= 2335 && r.epAuto.said, `1번 주 펌프 고장 → AUTO 에서 E-PUMP 저절로 · 압력 유지 (${JSON.stringify(r.epAuto)})`);
  t.ok(!r.epOff.ep && r.epOff.h1 < 2335, `E-PUMP 스위치 OFF 면 안 켜진다 (${JSON.stringify(r.epOff)})`);
  t.ok(r.epOnly.why === '비상 펌프만' && r.epOnly.h2 === 0, `2번 저장조 누출 + 1번 E-PUMP — 비상 펌프만 (${JSON.stringify(r.epOnly)})`);
  t.ok(r.both.why === '두 유압 계통 상실' && r.both.h[1] === 0 && r.both.h[2] === 0 && r.both.k <= r.both.off && r.both.said && r.both.rsvr,
    `두 저장조 누출 — 두 계통 상실 · 유압 보조 없음 (${JSON.stringify(r.both)})`);
  t.ok(r.bnk35 && r.bnk35[4] && r.bnk35[4].z === 'red' && r.bnk25 && !r.bnk25[4], `유압 고장 중 경사 30° — 35° 빨강 · 25° 괜찮음`);
  t.eq(r.bothGnd, '', '땅 위에서는 경사 제한 까닭을 내지 않는다');
  t.ok(r.hydBack.why === '' && r.hydBack.k === 1, `고장을 풀면 되돌아온다 (${JSON.stringify(r.hydBack)})`);
  t.ok(/^1+$/.test(r.busN), `전기 버스 — 정상이면 모두 켜짐 (${r.busN})`);
  const B = r.busBatt;
  t.ok(B.battOnly && !B.acEss1 && !B.acEss2 && !B.acNess && B.dcDir1 && B.util && !B.epump && B.egpws,
    `배터리 단독 — AC 버스 꺼짐(E-PUMP 없음) · DC-DIRECT · BATT UTILITY 살아 있음 (${JSON.stringify(B)})`);
  t.ok(!B.dcEss1 && !B.dcEss2 && !B.dcSec && !B.dcNess, `배터리 단독 — DC-ESS · DC-SEC · DC-NON ESS 차단(교범 보완 ⑩) (${JSON.stringify(B)})`);
  t.ok(r.fo.ph === 'FLAME' && r.fo.tq === 0 && !r.fo.run && r.fo.ph2 === 'FLAME' && r.fo.ph3 === 'RUN' && !r.fo.on && r.fo.said,
    `연소 정지 — TQ 0 · 3초 뒤 자동 재점화 (${JSON.stringify(r.fo)})`);
  t.ok(r.foLow.ph === 'ABORT' && /NG 50% 아래/.test(r.foLow.why) && /EMER APU START/.test(r.foLow.why), `낮은 출력 — NG 50% 아래로 먼저 내려가 재점화 중단 · 수동 재시동 (${r.foLow.why})`);
  t.ok(r.foGnd.ph === 'ABORT' && /지상 연소 정지/.test(r.foGnd.why), `땅 위 — NG 63% 아래면 엔진 정지 (${r.foGnd.why})`);
  t.ok(r.pma.ph35 === 'FLAME' && r.pma.ph === 'ABORT' && /PMA/.test(r.pma.why), `PMA 고장 — 자동 재점화 없음 (${JSON.stringify(r.pma)})`);
  t.ok(r.sh.ph === 'SHAFT' && r.sh.tq === 0 && r.sh.ph2 === 'ABORT' && /OS S-DOWN/.test(r.sh.why) && r.sh.np >= 119,
    `구동축 절단 — TQ 0 · NP 119% 과속 정지 (${r.sh.ph} → ${r.sh.ph2} · NP ${r.sh.np})`);
  t.ok(r.sh.cas.includes('2 ENG FAULT') && r.sh.pfl.includes('ENG2 OS S-DOWN'), `구동축 절단 — CAS 2 ENG FAULT · PFL ENG2 OS S-DOWN (${r.sh.cas} · ${r.sh.pfl})`);
  t.ok(r.sh.restart.ph === 'ABORT' && /재시동 금지/.test(r.sh.restart.why) && !r.sh.cleared, `구동축 절단 — 재시동을 막는다 (${JSON.stringify(r.sh.restart)})`);
  t.ok(r.os.ngShown >= 107 && r.os.ph0 === 'RUN', `NG 과속 — 화면 NG 가 오른다 (${JSON.stringify(r.os)})`);
  t.ok(r.os.ph1 === 'FLAME' && r.os.cyc1 === 1 && r.os.cas.includes('1 ENG FAULT'), `NG 108.5% 넘음 — 연료 차단 · 1 ENG FAULT`);
  t.ok(r.os.ph2 === 'RUN' && r.os.cyc2 >= 2 && !r.os.off, `100% 아래로 오면 다시 점화 · 되풀이 · PCD OFF 로 끝 (cyc ${r.os.cyc2} · ${r.os.off})`);
  t.ok(r.mgbN.p.main === 65 && r.mgbN.cas.length === 0, `MGB 오일 정상 — 메인 65 psi · CAS 없음`);
  t.ok(r.mgb20.cas.join() === 'MGB MAIN P' && r.mgb20.msgs.includes('MGB MAIN P'), `오일 상실 20초 — MGB MAIN P (${r.mgb20.cas} · CAS ${r.mgb20.msgs})`);
  t.ok(r.mgb80.cas.includes('MGB EM P') && r.mgb80.cas.includes('MGB TOT P') && r.mgb80.eis < 6 && r.mgb80.said, `오일 상실 80초 — EM P · TOT P · EIS MGB P ${r.mgb80.eis}`);
  t.ok(r.mgbV && r.mgbV[4] && r.mgbV[4].z === 'yel' && r.mgbV[4].allow === 30, `MGB TOT P — 75 KIAS 로 줄이지 않으면 기록 (${JSON.stringify(r.mgbV)})`);
  t.eq(r.mgbBack.length, 0, '오일 상실을 풀면 CAS 가 사라진다');
  t.ok(r.trDrive && r.trFixed, `꼬리로터 고장 — 흰수리 점검표 안내 (구동 ${r.trDrive} · 페달 고정 ${r.trFixed})`);
  t.ok(r.win.open && r.win.flt && r.win.ff === 'FAIL_FIX' && r.win.ff2 === null && r.win.bus && r.win.wind && r.win.closed, `🛠 창 — 고장 넣기 · 전기 버스 · 바람 (${JSON.stringify(r.win)})`);
  t.ok(r.menu, '🎬 시나리오 🚨 비상절차 · 🔍 기능 찾기에 있다');
}
