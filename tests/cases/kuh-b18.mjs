// 흰수리 교범 보완 Part B(9~13) — 사용자가 올린 FLM 5장(5.1 ~ 5.33) · 1.11 · 6.5 · 7.2.4 · SDS 25-72-01 · 52 요약과 맞춰 본다
//   ① 환자이송 · 객실 — 바닥 하중 200 lb/sq.ft · 탁자 6.3 lb · 구급낭 2 · 호이스트 팔 STA 164.6 · BL +56.4(FLM 5.23)
//   ② 패스트로프 FAD — 557 lb · 한 줄 2명 · 장비 41.9 lb(L 167.2/−60.8 · R 162.9/+60.8) · 한쪽 운용 횡 CG · 비상 분리 3단계 차례
//   ③ PA(A790) — DC NON-ESS · CB · VOL 전원 · SIREN/TRILL/PLAY 한 번 켜고 다시 끄기(하나만) · AUX-REC 4초 · MIC RADIO/PA/REC
//   ④ 탈출 — 부주 팽창이면 조종실 문 사출 어려움 → 창 · 승객실 창 띠 → PUSH HERE · 구명보트 5단계(팽창 5~10초 · 결박 생략) · 10/15명
//   ⑤ AD-ELT 충격 · 침수 3 ft 자동 전개 · 수동 DEPLOY · S-ELT 개수(기체 A 1 · B 2)  ⑥ HEELS 침수(하나만) · 4G · −15°C 난방 5분 · 배터리
//   ⑦ 5장 목차 33절 · 기체 A/B 적용 · 지난 착수(simDitchLast)에서 탈출 시작 · 창 · 시나리오 줄
//   값은 모두 만든 숫자(합성) — 실제 비행 기록은 쓰지 않는다
export const name = '흰수리 교범 보완 Part B';

export async function run(page, t) {
  const r = await page.evaluate(() => {
    const o = {}, _ut = uiToast;
    const OV = ['paVol', 'paMic', 'paSiren', 'paTrill', 'paPlay', 'paRec', 'paPa', 'heels', 'cpiArmed', 'cpiTransmit'], ov0 = {};
    OV.forEach(k => { ov0[k] = ovhdState[k]; });
    const ovBack = () => OV.forEach(k => { if (ovhdState[k] !== ov0[k]) ovhdSet(k, ov0[k]); });
    const fn0 = { el: window.elecState, eq: window.kuhEquipOn, oat: window.oatNowC, mic: window.cduMic, ep: window.engParams };
    const wb0 = Object.assign({}, kuhWb), fr0 = kuhFrame.s, cab0 = Object.assign({}, kuhCab), dl0 = simDitchLast, inf0 = kuhEfs.infl;
    let eqOn = true, oat = 15;
    const step = (s, d = 0.2) => { for (let i = 0; i < Math.round(s / d); i++) kuhSys6Step(d); };
    try {
      uiToast = () => {};
      window.kuhEquipOn = () => eqOn; window.oatNowC = () => oat;
      const e0 = { tq: 50, ng: 90, tgt: 600, np: 100 }; window.engParams = () => ({ e1: e0, e2: e0, nr: 100 });   // NR 100 — 발전기 정상(이 묶음은 evaluate 한 번 안에서만 바꾼다)
      window.elecState = () => ({ ac: true, dc: true, batt: true, gen1: true, gen2: true, dcNess: true });
      o.kuh = !!KUH_HUMS;
      kuhSys6Clear();
      // ── 한계 DB · 호이스트 팔 ──
      o.lim = ['floorLoad', 'tableWt', 'firstAid', 'fadLoad', 'fadPers', 'fadWt', 'paWt', 'paRecArm', 'raftCap', 'raftMax', 'raftLine', 'raftPull', 'raftInflLo', 'raftInfl', 'eltWater', 'heelsG', 'heelsMin', 'heelsCold', 'heelsHeat'].map(k => kuhLimV(k));
      o.hoistArm = KUH_WB.arm.hoist.slice();
      // ── ② FAD — W&B · 한계 · 분리 차례 ──
      Object.assign(kuhWb, { fob: 2000 });
      const W0 = kuhWbCalc();
      kuhFadSet('R', 'inst'); const W1 = kuhWbCalc();
      kuhFadSet('R', 'n', 2); const W2 = kuhWbCalc();
      o.fadWb = [+(W1.gw - W0.gw).toFixed(1), +(W2.gw - W1.gw).toFixed(1), W2.lat > W1.lat, W1.lat > W0.lat];
      o.fadOne = kuhFadStat().one;
      kuhFadSet('L', 'inst'); kuhFadSet('L', 'n', 2); const W3 = kuhWbCalc();
      o.fadBoth = [Math.abs(W3.lat - W0.lat) < Math.abs(W2.lat - W0.lat), kuhFadStat().one];
      kuhFadSet('R', 'n', 1); o.fadPers = kuhFadStat().R.pers;                 // 3명 — 한 줄 2명 넘음
      kuhFadSet('R', 'n', -1); kuhFadSet('R', 'pw', 50); o.fadOver = [kuhFadLoad('R'), kuhFadStat().R.over];   // 2명 × 300 lb = 600 > 557
      kuhFadSet('R', 'pw', -50);
      o.relOrder = [kuhFadRel('R', 2), kuhFadRel('R', 1), kuhFadRel('R', 2), kuhFad.rope.R, kuhFad.n.R, kuhFadRel('R', 3), kuhFad.rel.R];
      kuhFadSet('L', 'inst'); kuhFadSet('R', 'inst');
      o.fadOff = Math.abs(kuhWbCalc().gw - W0.gw) < 0.01;
      // 탁자
      kuhCabSet('table'); o.table = +(kuhWbCalc().gw - W0.gw).toFixed(1); kuhCabSet('table');
      // ── ① 바닥 하중 ──
      kuhCab.wt = 300; kuhCab.area = 1; kuhCab.zone = 'cE';
      const C1 = kuhCabCalc(); o.floorBad = [Math.round(C1.psf), C1.ok, +C1.needArea.toFixed(1), kuhCabAdd()];
      kuhCabSet('area', 1); const cE0 = kuhWb.cE;
      const C2 = kuhCabCalc(); o.floorOk = [Math.round(C2.psf), C2.ok, kuhCabAdd(), kuhWb.cE - cE0];
      // ── ③ PA ──
      ovhdSet('paVol', 5);
      eqOn = false; o.paOff = [kuhPaPower().ok, /NON-ESS/.test(kuhPaPower().why)];
      ovhdSet('paSiren', 1); o.paBlocked = !_paSnd; ovhdSet('paSiren', 0);
      eqOn = true; kuhPa.cb.AMP = false; o.paCb = /PA AMP/.test(kuhPaPower().why); kuhPa.cb.AMP = true;
      o.paOn = kuhPaPower().ok;
      o.latch = ['paSiren', 'paTrill', 'paPlay'].map(k => !!_ovhdDefs[k].latch);
      ovhdSet('paSiren', 1); const s1 = !!_paSnd && _paSnd.id === 'paSiren';
      ovhdSet('paTrill', 1); o.paOne = [s1, ovhdState.paSiren, !!_paSnd && _paSnd.id === 'paTrill'];
      ovhdSet('paTrill', 0); o.paStop = !_paSnd;
      // MIC — CDU PA(녹색 바) · A790 MIC RADIO → 송신 안 됨 · PA → 됨
      window.cduMic = () => 'PA';
      ovhdSet('paMic', 'RADIO'); const T1 = kuhTxTarget(); o.micRadio = [T1.ok, /RADIO/.test(T1.why || '')];
      ovhdSet('paMic', 'REC'); const T2 = kuhTxTarget(); o.micRec = [T2.ok, T2.mode];
      appHookRun('radioTx', true, T2); step(3); appHookRun('radioTx', false, T2); o.recMsg = kuhPa.msg;
      o.steps = kuhPaSteps().length;
      // AUX-REC — 한 번 누르고 4초 넘으면 풀림 · 4초 안에 다시면 녹음 · 녹음 중 누르면 멈춤
      kuhPa.msg = 0;
      ovhdSet('paRec', 'IN'); const a1 = kuhPa.rec; step(5); o.auxTimeout = [a1, kuhPa.rec, ovhdState.paRec];
      ovhdSet('paRec', 'IN'); step(2); ovhdSet('paRec', 'OUT'); const a2 = [kuhPa.rec, ovhdState.paRec];
      step(3); ovhdSet('paRec', 'OUT'); o.auxRec = [...a2, kuhPa.rec, kuhPa.msg];
      ovBack();
      // ── ④ 탈출 ──
      kuhFrameSet('A');
      kuhEfs.infl = true; kuhEgressStart('float');
      o.egStart = [kuhEg.on, kuhEg.sink, +kuhEg.g.toFixed(1)];
      o.doorBlocked = kuhEgDoor('L', 'door');
      kuhEgDoor('L', 'win'); const dw = kuhEg.door.L; kuhEgDoor('L', 'win'); o.doorWin = [dw, kuhEg.door.L];
      o.winSeq = [kuhEgWin('R1'), kuhEg.win.R1, kuhEgWin('R1'), kuhEg.win.R1, kuhEgWin('R1')];
      o.raftEarly = kuhRaftStep(0, 4);
      o.raftSeq = [1, 2, 3, 4].map(n => kuhRaftStep(0, n));
      const inf = kuhEg.raft[0].infl; o.raftInfl = [inf >= 5 && inf <= 10, kuhRaftStep(0, 5)];
      step(10.4); o.raftBoard = [kuhEg.raft[0].infl, kuhRaftStep(0, 5), kuhEg.raft[0].board, kuhEgStat().done, kuhEg.sElt.taken];
      o.sElt = [kuhSEltOn(), kuhEg.sElt.on];
      o.log = kuhEg.log.length;
      // 인원 많을 때 · 결박 생략
      kuhEg.pob = 12; kuhEfs.infl = false; kuhEgressStart('float');
      o.pob = kuhEg.pob;
      o.door = kuhEgDoor('R', 'door');
      kuhRaftStep(1, 1); kuhRaftStep(1, 2); o.skip = [kuhRaftStep(1, 4, true), kuhEg.raft[1].tied];
      step(10.4); kuhRaftStep(1, 5); o.over = [kuhEg.raft[1].board, kuhEg.raft[1].board > kuhLimV('raftCap')];
      kuhFrameSet('B'); o.seltN = [kuhFrame.s, kuhEg.sElt.taken <= 2];
      kuhEg.pob = 6; kuhEgressEnd(); o.end = kuhEg.on;
      // ── ⑤ AD-ELT ──
      kuhSys6Clear(); kuhEgressStart('float'); step(10); o.eltFloat = kuhElt.dep;
      kuhSys6Clear(); kuhEgressStart('sink'); step(2); const e1 = kuhElt.dep; step(5); o.eltSink = [e1, kuhElt.dep, /침수/.test(kuhElt.how)];
      kuhSys6Clear(); kuhEgressStart('crash'); step(0.4); o.eltCrash = [kuhElt.dep, /충격/.test(kuhElt.how)];
      kuhSys6Clear(); ovhdSet('cpiArmed', 'ARM'); o.eltManual = [kuhElt.dep, kuhElt.how]; ovhdSet('cpiArmed', 'NORM');
      kuhSys6Clear(); ovhdSet('cpiTransmit', 'XMIT'); const x1 = [kuhElt.tx, kuhElt.dep]; ovhdSet('cpiTransmit', 'NORM'); o.eltXmit = [...x1, kuhElt.tx];
      // ── ⑥ HEELS ──
      kuhSys6Clear(); ovhdSet('heels', 'ARM');
      o.heelsQuiet = heelsLit();
      kuhEgressStart('sink'); step(3); o.heelsImm = [kuhHeels.latch, heelsLit()];
      kuhSys6Clear(); ovhdSet('heels', 'ARM'); kuhHeels.immFail = true; kuhEgressStart('sink'); step(3); o.heelsOne = [kuhHeels.latch, heelsLit()];
      kuhSys6Clear(); ovhdSet('heels', 'ARM'); kuhEgressStart('crash'); step(0.2); o.heelsG = [kuhHeels.latch, heelsLit()];
      kuhSys6Clear(); ovhdSet('heels', 'OFF'); kuhEgressStart('crash'); step(0.2); o.heelsOff = [kuhHeels.latch, heelsLit()];
      // 저온 — 난방 5분 뒤
      oat = -20; kuhSys6Clear(); ovhdSet('heels', 'ARM'); kuhEgressStart('crash');
      step(0.2); const h1 = heelsLit(); step(290, 1); const h2 = heelsLit(); step(12, 1); o.heelsCold = [h1, h2, heelsLit()];
      oat = 15;
      // 전용 배터리 — 10분 이상 켜진 뒤 꺼진다
      step(9 * 60, 1); const b1 = heelsLit(); step(5 * 60, 1); o.heelsBatt = [b1, heelsLit(), kuhHeels.out];
      // 전원 상실(ARM) — 예전 그대로
      kuhSys6Clear(); ovhdSet('heels', 'ARM');
      window.elecState = () => ({ ac: false, dc: true, batt: true, gen1: false, gen2: false });
      o.heelsPwr = heelsLit();
      window.elecState = () => ({ ac: true, dc: true, batt: true, gen1: true, gen2: true, dcNess: true });
      ovhdSet('heels', 'OFF');
      // ── ⑦ 지난 착수에서 탈출 시작 ──
      kuhSys6Clear();
      simDitchLast = { vs: 900, spd: 10, armed: false, grade: '전복 · 침수 — 플로트 미전개' }; step(0.2);
      o.ditch = [kuhEg.on, kuhEg.sink, +kuhEg.g.toFixed(1)];
      kuhEgressEnd(); step(0.2); o.ditchOnce = kuhEg.on;            // 같은 착수로 다시 시작하지 않는다
      simDitchLast = { vs: 200, spd: 10, armed: true, grade: '대기 — 입수 감지' }; step(0.2); o.ditchWait = kuhEg.on;
      // ── ⑦ 5장 목차 · 기체 ──
      kuhFrameSet('A'); o.frameA = [kuhFrameHas('5.20'), kuhFrameHas('5.32'), kuhFrameHas('5.5'), kuhFrameHas('5.33'), kuhSEltN()];
      kuhFrameSet('B'); o.frameB = [kuhFrameHas('5.20'), kuhFrameHas('5.32'), kuhFrameHas('5.5'), kuhFrameHas('5.33'), kuhSEltN()];
      o.toc = [K5_TOC.length, K5_TOC[0][0], K5_TOC[K5_TOC.length - 1][0], K5_TOC.filter(x => x[2] && x[3]).length];
      // ── 창 ──
      kuhSys6Open('toc');
      const w = document.getElementById('kuhsys6-wrap');
      o.open = w.style.display === 'flex';
      o.tocRows = w.querySelectorAll('tr').length;
      o.tabs = ['eg', 'elt', 'fad', 'pa', 'cab', 'toc'].map(k => { w.querySelector(`[data-k9="tab:${k}"]`).click(); return w.querySelector('.set-box') ? w.querySelector('.set-box').textContent.length > 200 : false; });
      w.querySelector('[data-k9="tab:eg"]').click(); w.querySelector('[data-k9="eg:sink"]').click(); o.winEg = kuhEg.on && !!w.querySelector('[data-k9="raft:0:1"]');
      w.querySelector('[data-k9="x"]').click(); o.closed = w.style.display !== 'flex';
      o.scn = SCN_EMG.some(x => x[1] === 'kuhSys6Open');
      kuhSys6Clear(); o.cleared = [kuhEg.on, kuhElt.dep, kuhHeels.latch, kuhSys6Count()];
    } finally {
      uiToast = _ut; window.engParams = fn0.ep; window.elecState = fn0.el; window.kuhEquipOn = fn0.eq; window.oatNowC = fn0.oat; window.cduMic = fn0.mic;
      Object.keys(kuhWb).forEach(k => { kuhWb[k] = wb0[k]; }); Object.assign(kuhCab, cab0); kuhFrameSet(fr0); kuhEfs.infl = inf0;
      ['L', 'R'].forEach(s => { kuhFad.inst[s] = false; }); kuhFad.pw = 250;
      kuhSys6Clear(); simDitchLast = dl0; ovBack(); _kuhFlmSave();
    }
    return o;
  });
  t.ok(r.kuh, '흰수리 판에서 돈다');
  t.ok(JSON.stringify(r.lim) === JSON.stringify([200, 6.3, 2, 557, 2, 41.9, 33.5, 4, 10, 15, 22.86, 60, 5, 10, 3, 4, 10, -15, 5]),
    `한계 DB — 바닥 200 · 탁자 6.3 · 구급낭 2 · FAD 557 lb · 2명 · 41.9 · PA 33.5 · AUX-REC 4초 · 보트 10/15 · 22.86 m · 60 cm · 5~10초 · ELT 3 ft · HEELS 4G · 10분 · −15°C · 5분 (${r.lim})`);
  t.ok(r.hoistArm[0] === 164.6 && r.hoistArm[1] === 56.4, `호이스트 인양 팔 STA 164.6 · BL +56.4 in(FLM 5.23) (${r.hoistArm})`);
  t.ok(r.fadWb[0] === 41.9 && r.fadWb[1] === 500 && r.fadWb[2] && r.fadWb[3], `FAD R 장착 41.9 lb · 줄에 2명(500 lb) — 무게 · 횡 CG 오른쪽으로 (${r.fadWb})`);
  t.ok(r.fadOne === true && r.fadBoth[0] && r.fadBoth[1] === false, `한쪽만 운용이면 횡 CG 확인 · 양쪽이면 균형 (${r.fadOne} · ${r.fadBoth})`);
  t.ok(r.fadPers === true, '한 줄 3명 — 동시 2명 넘음');
  t.ok(r.fadOver[0] === 600 && r.fadOver[1] === true, `2명 × 300 lb = 600 — 최대 557 lb 넘음 (${r.fadOver})`);
  t.ok(JSON.stringify(r.relOrder) === JSON.stringify([false, true, true, false, 0, true, 3]), `비상 분리 — 안전핀 먼저 · 손잡이 당기면 줄 분리 · 확인 3/3 (${r.relOrder})`);
  t.ok(r.fadOff, 'FAD 떼면 W&B 그대로');
  t.ok(r.table === 6.3, `탁자 W&B 6.3 lb (${r.table})`);
  t.ok(r.floorBad[0] === 300 && r.floorBad[1] === false && r.floorBad[2] === 1.5 && r.floorBad[3] === false, `300 lb · 1 sq.ft = 300 lb/sq.ft — 넘음 · 받침 1.5 sq.ft 이상 · W&B 에 안 넣음 (${r.floorBad})`);
  t.ok(r.floorOk[0] === 150 && r.floorOk[1] && r.floorOk[2] && r.floorOk[3] === 300, `2 sq.ft 면 150 — W&B 화물 E 에 300 lb 더함 (${r.floorOk})`);
  t.ok(r.paOff[0] === false && r.paOff[1] && r.paBlocked, `PA — DC NON-ESS 없으면 전원 없음 · SIREN 소리 안 남 (${r.paOff} · ${r.paBlocked})`);
  t.ok(r.paCb && r.paOn, 'CB PA AMP 나오면 꺼짐 · 들어가면 켜짐');
  t.ok(r.latch.every(Boolean), 'SIREN · TRILL · PLAY — 누르면 켜지고 다시 누르면 꺼진다(latch)');
  t.ok(r.paOne[0] && r.paOne[1] === 0 && r.paOne[2] && r.paStop, `톤은 하나만 — TRILL 을 켜면 SIREN 이 꺼진다 · 다시 누르면 멈춤 (${r.paOne} · ${r.paStop})`);
  t.ok(r.micRadio[0] === false && r.micRadio[1], 'A790 MIC RADIO — PA 송신 안 됨(미사용)');
  t.ok(r.micRec[0] === true && r.micRec[1] === 'REC' && r.recMsg === 3, `MIC REC — PTT 누르는 동안 녹음(3초) (${r.micRec} · ${r.recMsg})`);
  t.ok(r.steps >= 5, `PA 정상 운용 차례 (${r.steps})`);
  t.ok(r.auxTimeout[0] === 'ARM' && r.auxTimeout[1] === '' && r.auxTimeout[2] === 'OUT', `AUX-REC — 한 번 누르면 준비(점멸) · 4초 넘으면 풀림 (${r.auxTimeout})`);
  t.ok(r.auxRec[0] === 'REC' && r.auxRec[1] === 'IN' && r.auxRec[2] === '' && r.auxRec[3] === 3, `AUX-REC — 4초 안에 다시 → 녹음 · 또 누르면 멈춤(3초) (${r.auxRec})`);
  t.ok(r.egStart[0] && !r.egStart[1] && r.egStart[2] > 1, `착수(부주 전개) 탈출 시작 (${r.egStart})`);
  t.ok(r.doorBlocked === false && r.doorWin[0] === 'WINH' && r.doorWin[1] === 'WIN', `부주 팽창 — 조종실 문 사출 어려움 → 창 사출 손잡이 → 창 위를 민다 (${r.doorBlocked} · ${r.doorWin})`);
  t.ok(JSON.stringify(r.winSeq) === JSON.stringify([true, 1, true, 2, false]), `승객실 창 — 투하 띠 → PUSH HERE (${r.winSeq})`);
  t.ok(r.raftEarly === false && r.raftSeq.every(Boolean), `구명보트 — 차례대로 1 → 4 (${r.raftEarly} · ${r.raftSeq})`);
  t.ok(r.raftInfl[0] && r.raftInfl[1] === false, '팽창 5~10초 — 팽창 중에는 탑승 안 됨');
  t.ok(r.raftBoard[0] === 0 && r.raftBoard[1] && r.raftBoard[2] === 6 && r.raftBoard[3] && r.raftBoard[4] === 1, `팽창 뒤 탑승 6명 · 모두 탑승 · S-ELT 1개 휴대(기체 A) (${r.raftBoard})`);
  t.ok(r.sElt[0] && r.sElt[1], 'S-ELT/PLB 발신');
  t.ok(r.log >= 4, `걸린 시간 기록 (${r.log})`);
  t.ok(r.pob === 12 && r.door === true, '부주 안 폈으면 조종실 문 사출');
  t.ok(r.skip[0] && r.skip[1] === false, '긴급 — 고정줄 결박 생략하고 투척');
  t.ok(r.over[0] === 12 && r.over[1], `한 척에 12명 — 인가 10 넘음(최대 15 안) (${r.over})`);
  t.ok(r.seltN[0] === 'B' && r.seltN[1] && r.end === false, '기체 B · 탈출 끝');
  t.ok(r.eltFloat === false, 'AD-ELT — 부주로 떠 있으면(충격 작고 침수 없음) 그대로');
  t.ok(r.eltSink[0] === false && r.eltSink[1] && r.eltSink[2], `AD-ELT — 침수 3 ft 에서 자동 전개 (${r.eltSink})`);
  t.ok(r.eltCrash[0] && r.eltCrash[1], 'AD-ELT — 충격(G 센서) 자동 전개');
  t.ok(r.eltManual[0] && r.eltManual[1] === '수동 DEPLOY', 'CPI ARMED — 수동 DEPLOY');
  t.ok(r.eltXmit[0] && !r.eltXmit[1] && !r.eltXmit[2], `CPI TRANSMIT — 붙은 채 발신 · NORM 이면 멈춤 (${r.eltXmit})`);
  t.ok(r.heelsQuiet === false, 'HEELS ARM — 전원 있으면 꺼짐');
  t.ok(r.heelsImm[0] === 'IMM' && r.heelsImm[1], `HEELS — 침수 감지 켜짐 (${r.heelsImm})`);
  t.ok(r.heelsOne[0] === 'IMM' && r.heelsOne[1], 'HEELS — 감지기 하나가 고장이어도 다른 하나로');
  t.ok(r.heelsG[0] === 'G' && r.heelsG[1], `HEELS — 충격 4G 이상 (${r.heelsG})`);
  t.ok(r.heelsOff[0] === '' && r.heelsOff[1] === false, 'HEELS OFF — 켜지지 않음');
  t.ok(r.heelsCold[0] === false && r.heelsCold[1] === false && r.heelsCold[2] === true, `HEELS −15°C 아래 — 난방 5분 뒤 켜짐 (${r.heelsCold})`);
  t.ok(r.heelsBatt[0] === true && r.heelsBatt[1] === false && r.heelsBatt[2], `HEELS 전용 배터리 — 10분 넘게 켜진 뒤 꺼짐 (${r.heelsBatt})`);
  t.ok(r.heelsPwr === true, 'HEELS ARM — 발전기 둘 다 끊기면 켜짐(예전 그대로)');
  t.ok(r.ditch[0] && r.ditch[1] && r.ditch[2] === 4.6, `지난 착수(900 fpm 전복) → 탈출 시작 · 충격 4.6 G (${r.ditch})`);
  t.ok(r.ditchOnce === false && r.ditchWait === false, '같은 착수 · 대기(FLOAT 수동 5초)로는 시작하지 않는다');
  t.ok(JSON.stringify(r.frameA) === JSON.stringify([true, false, true, false, 1]), `기체 A — Seaspray · AIS O · Osprey · PS-LTE X · S-ELT 1 (${r.frameA})`);
  t.ok(JSON.stringify(r.frameB) === JSON.stringify([false, true, false, true, 2]), `기체 B — Seaspray · AIS X · Osprey · PS-LTE O · S-ELT 2 (${r.frameB})`);
  t.ok(r.toc[1] === '5.1' && r.toc[2] === '5.33' && r.toc[0] === Number(r.toc[2].split('.')[1]) && r.toc[3] === r.toc[0] - 4, `5장 목차 5.1 ~ 5.33 · 두 기체 공통 ${r.toc[3]} (${r.toc})`);
  t.ok(r.open && r.tocRows > r.toc[0], `🚪 계통 6 창 — 5장 목차 표 (${r.tocRows})`);
  t.ok(r.tabs.every(Boolean), `탭 ${r.tabs.length}개 (${r.tabs})`);
  t.ok(r.winEg, '창에서 전복 · 침수 시작 — 구명보트 단추');
  t.ok(r.closed, '✕ 로 닫힌다');
  t.ok(r.scn, '🎬 시나리오 🚨 비상절차 줄');
  t.ok(r.cleared[0] === false && r.cleared[1] === false && r.cleared[2] === '' && r.cleared[3] === 0, `모두 풀기 (${r.cleared})`);
}
