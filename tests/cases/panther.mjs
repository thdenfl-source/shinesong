// AS565MB 팬더(00-aircraft.js 'as565' · js/48-panther.js) — 기종 · 아날로그 계기판 · CAUTION ADVISORY PANEL 7 Alpha ·
// 하부 콘솔(VHF 22 · TDR) · 3D 모형(해경 도색) · AN/ARC-210(js/49-arc210.js — 팬더 · CN-235 공통)
import { reopenApp, appStarted } from '../lib/env.mjs';
export const name = 'AS565MB 팬더 · ARC-210';

export async function run(page, t) {
  const go = async ac => {
    if (new URL(page.url()).searchParams.get('ac') !== ac) page = await reopenApp(page, { ac });   // 새 탭으로(다시 불러오지 않는다)
    await page.waitForFunction(() => typeof S === 'object' && typeof arcFreq === 'function' && typeof leafMap === 'object', null, { timeout: 20000 });
    await appStarted(page);
  };
  await page.evaluate(() => { localStorage.removeItem('arc210'); localStorage.removeItem('panrad'); });
  await go('as565');
  const A = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const o = { ac: AC_TYPE, eng: acInfo().engines, cls: document.documentElement.classList.contains('ac-as565'),
      gate: [...document.querySelectorAll('.gate-ac-btn')].map(b => b.dataset.ac).join(','),
      scr: [acScrOk('ovhd'), acScrOk('sysp'), acScrOk('lcon'), acScrOk('cdu'), acScrOk('arc'), acScrOk('msn')].join(','),
      vne: simVne(0), own: H3_OWN, icon: acIconSvg() === AC_ICON_AS565 };
    // PFD 창 — 유리 PFD 대신 팬더 판(pantherDraw)
    let n = 0, nAI = 0; const o0 = pantherDraw, oAI = drawAI;
    pantherDraw = function (...a) { n++; return o0.apply(this, a); }; drawAI = function (...a) { nAI++; return oAI.apply(this, a); };
    try { drawPFD(); } finally { pantherDraw = o0; drawAI = oAI; }
    o.nPan = n; o.nAI = nAI;
    const c = document.createElement('canvas'); c.width = 1200; c.height = 640; pantherDrawTo(c);
    { const d = c.getContext('2d').getImageData(0, 0, 1200, 640).data; let lit = 0; for (let i = 0; i < d.length; i += 4 * 211) if (d[i] + d[i + 1] + d[i + 2] > 300) lit++; o.lit = lit; }
    // 7 Alpha — 엔진이 멎으면 GEN · ENG 등 · TEST 는 모두
    const st0 = Object.assign({}, simEngSt);
    simEngSt[1] = 'OFF'; o.cau1 = [...pantherCaution()]; simEngSt[1] = st0[1];
    o.cau0 = [...pantherCaution()];
    panTest = true; pantherDrawTo(c); panTest = false;
    // 하부 콘솔 — VHF 22 = COM1 · TDR = CDU XPDR
    selectPanel('right', 'lcon', true); await w(500);
    for (let i = 0; i < 40 && !document.querySelector('#panrad .lc-pl'); i++) await w(100);   // 바쁜 CI — 그림이 얹힐 때까지
    const host = document.getElementById('panrad');
    o.units = host ? host.querySelectorAll('.lc-pl').length : 0; o.dbg = {};
    o.arcIn = !!(host && host.querySelector('[data-lc="arcOp"]'));
    panrKnob('vhf', 1, false); const sb = panr.vhf.f[1]; panrAct('vhf:flip'); o.com1 = Math.abs(+window.cduRadio('com1').act - sb) < 0.001;
    panrAct('tdr:vfr'); panrKnob('td3', 1); o.xpdr = window.cduXpdrCode() === '1201'; o.dbg = { arc: o.arcIn, com1: o.com1, x: window.cduXpdrCode() };
    selectPanel('right', 'map', true);
    // 3D 모형 — 동체 · 4날개 주로터 · 페네스트론(날개 10)
    o.m3 = { body: _h3BuildBodyAS565().length / 10, blades: H3_SPECS.as565.rotor.blades, fen: H3_SPECS.as565.tail.blades, r: H3_SPECS.as565.rotor.r };
    // ARC-210 — 프리셋 · CHAN/FREQ CRS(커서) · 대역 · 해상(SHORE/SHIP) · 121/ZRO 는 당겨야(PULL) · CHNG PRST + LOAD · TEST 결과 · 송신
    const r = {};
    r.f0 = arcFreq('u1');
    arcKnob('u1', 'crs', 1); r.ch2 = arcFreq('u1');                          // PRST 02 = 121.500
    arcKnob('u1', 'frq', 1); r.man = arc.u1.frq;                              // PRST → MAN
    arcKnob('u1', 'crs', 1); r.man1 = arcFreq('u1');                          // 커서 1MHz 자리 → 122.500
    arcAct('u1', 'crs'); arcAct('u1', 'crs'); arcKnob('u1', 'crs', 1); r.man25 = arcFreq('u1');   // PUSH 두 번 → 25kHz 자리
    arc.u1.man = 399.975; arcKnob('u1', 'crs', 1); r.wrap = arcFreq('u1');   // 대역 끝 → 30.000
    arc.u1.man = 87.975; arcKnob('u1', 'crs', 1); r.gap = arcFreq('u1');      // 88~108 빈 구간 → 108.000(VOR/LOC 수신만)
    r.rxOnly = arcTxTarget('u1').ok === false && /RX ONLY/.test(arcDisplay('u1').l2);
    arcKnob('u1', 'frq', -2); arc.u1.mar = 20; r.mar = [arc.u1.frq, arcFreq('u1')]; arcAct('u1', 'load'); r.shore = arcFreq('u1'); arcAct('u1', 'load');
    arcKnob('u1', 'frq', 3); r.f243 = arcFreq('u1');                          // MAR → 243
    arcKnob('u1', 'frq', 1); r.no121 = arc.u1.frq;                            // 당기지 않으면 121 로 가지 않는다
    arcPull('u1', 'frq'); arcKnob('u1', 'frq', 1); r.f121 = [arcFreq('u1'), /GUARD/.test(arcDisplay('u1').l2)];
    arcPull('u1', 'frq');                                                      // 놓으면 한 칸 안(243)
    arcKnob('u1', 'frq', -2); arc.u1.ch = 5; arcKnob('u1', 'op', 3); r.chng = arc.u1.op;   // PRST · TR+G → CHNG PRST
    arc.u1.cur = 2; arcKnob('u1', 'crs', 1); r.edit = arc.u1.edit; arcAct('u1', 'load'); r.saved = arc.u1.pre[4];
    arcKnob('u1', 'op', 1); r.noZro = arc.u1.op;                              // 당기지 않으면 ZRO 로 가지 않는다
    arcPull('u1', 'op'); arcKnob('u1', 'op', 1); r.zro = [arc.u1.op, arc.u1.pre.every(f => f === null)];
    arcPull('u1', 'op'); arc.u1.pre = ARC_PRE_DEF.slice();
    arc.u1.op = 'TR'; arcKnob('u1', 'op', -2); r.test = [arc.u1.op, arcFreq('u1'), arcDisplay('u1').l1];
    arc.u1.test = 0; r.testGo = arcDisplay('u1').l1; arcSetBit('u1', 'PA'); r.testPa = arcDisplay('u1').l1;
    arc.u1.op = 'TR+G'; r.txBad = arcTxTarget('u1').ok; arcSetBit('u1', 'GO');
    arcPull('u1', 'sq'); r.sq = arc.u1.sqOff && /SQ OFF/.test(arcDisplay('u1').l2); arcPull('u1', 'sq');
    // 송신은 기종이 등록한 무전(02b-radio.js)으로 — MIC U/VHF = ARC-210 · COM1 은 CDU COM1 · HF = HF 9100(48c)
    const mic0 = cduMic(), mic = m => { if (cduMic() !== m) CDU_ACT.setMic(m); };
    mic('U/VHF'); r.tx = radioTxTarget(); mic('COM1'); r.txOther = radioTxTarget().name === 'ARC-210'; mic('HF'); r.hf = radioTxTarget().name; mic(mic0);
    r.reg = !!RADIO_SETS.as565 && JSON.stringify(radioSet().arc) === '{"u1":"ARC-210"}' && arcTxTarget('u2') === null;
    arc.u1.op = 'OFF'; r.txOff = arcTxTarget('u1').ok; arc.u1.op = 'TR+G';
    // 성능 — VNE 175(해면) · 5,000ft 160 · 비상 플로트 ARMED 90 · Vy 75 · NR 100% = 350rpm
    o.perf = { vne0: simVne(0), vne5: simVne(5000), vy: perfVy(), rpm: panRpm(100) };
    panrAct('flt:ARMED'); o.perf.flt = simVne(0); panrAct('flt:OFF');
    // 오버헤드 — 엔진 전기 제어반: 시동 셀렉터 → pcd · TNG → trng · NR 365 → 거버너 NR · RPM.365 · VNE 135 · GOV MANU → GOV.1
    const ov = {};
    panoAct('start:2:OFF'); ov.pcd2 = ovhdGet('pcd2'); ov.eng2 = simEngSt[2]; panoAct('start:2:FLT'); ov.pcd2b = ovhdGet('pcd2');
    panoAct('tng:TNG1'); ov.trng = ovhdGet('trng1'); ov.tngLamp = pantherCaution().has('TNG'); panoAct('tng:FLT');
    panoAct('nr365'); ov.nr = [NR_GOV, pantherCaution().has('RPM.365'), simVne(0)]; panoAct('nr365'); ov.nrOff = NR_GOV;
    panoAct('gov:1'); ov.gov = pantherCaution().has('GOV.1') && /MANU/.test(panoReadout(1)) === (pano.sel === 'FAULT'); panoAct('gov:1');
    panoAct('sw:pitot2'); ov.pitot = pantherCaution().has('PITOT 2'); panoAct('sw:pitot2');
    panoAct('sw:antiCol:OFF'); ov.acol = [ovhdGet('acolMode')]; panoAct('sw:antiCol:ON'); ov.acol.push(ovhdGet('acolMode'));
    pano.sel = 'PRMTR'; ov.ro = panoReadout(1);
    ov.tab = acScrOk('povhd') && !!document.getElementById('povhd-wrap') && !!document.querySelector('#panovhd [data-lc="start:1"]');
    o.ov = ov;
    // 조종간 · 콘솔 — SPEED HOLD · FLOAT(ARMED 일 때만) · GPS 2101 NRST · 연료 펌프 → FUEL P
    const gr = {};
    gr.html = /CYCLIC \(AS565\)/.test(panGripHtml()) && /data-kg="spdHold"/.test(panGripHtml());
    panrAct('flt:OFF'); panGripPress('float'); gr.noFloat = !panr.floatInfl; panrAct('flt:ARMED'); panGripPress('float'); gr.float = !!panr.floatInfl; panrAct('flt:OFF');
    panrAct('gps:NRST'); gr.gps = /NRST APT 1/.test(panrGpsText()[0]); panrAct('gps:NAV');
    panrAct('fuel:p1'); panrAct('fuel:p3'); gr.fp = pantherVals().fuelP[0] < 0.5; panrAct('fuel:p1'); panrAct('fuel:p3');
    o.gr = gr;
    // ARC-210 창은 두지 않는다(하부 콘솔의 ARC-210 을 눌러 크게) · 네 분할창의 탭이 같다(PFD 도 어느 창에서나)
    r.tab = !document.getElementById('arc-wrap') && !document.querySelector('.page-tab[data-sel="arc"]');
    // CROSS TALK — 배터리 ON 뒤 10초에 서고 그 뒤 배터리 전기로 시동(공압 없음)
    { const E = pano.el, b0 = [E.bat1, E.bat2], t0 = performance.now; E.bat1 = 'OFF'; E.bat2 = 'OFF'; panXtalkTick();
      r.xtOff = !panXtalkOk() && /배터리 OFF/.test(panXtalkWhy());
      E.bat1 = 'ON'; panXtalkTick(); r.xtWait = !panXtalkOk() && /CROSS TALK/.test(panXtalkWhy()) && !_fBleed(1);
      const base = t0.call(performance); performance.now = () => base + 10500; try { r.xtOk = panXtalkOk() && _fBleed(1); } finally { performance.now = t0; }
      E.bat1 = b0[0]; E.bat2 = b0[1]; panXtalkTick(); }
    const rows = ['left-tabs', 'mid-tabs', 'page-tabs', 'bot-tabs'].map(id => [...document.querySelectorAll('#' + id + ' > .page-tab[data-sel]')].filter(b => getComputedStyle(b).display !== 'none').map(b => b.dataset.sel).join());
    // 같은 화면은 한 창에만 — 줄마다 다른 창이 띄운 화면은 없고, 제 화면 + 남은 화면은 모두 있다(CDU 는 흰수리만)
    { const sides = panelSides(), ids = { left: 'left-tabs', mid: 'mid-tabs', right: 'page-tabs', bot: 'bot-tabs' };
      r.rows = rows.join(' / '); r.same = !rows.join().includes('cdu') && sides.every(sd => { const row = rows[Object.keys(ids).indexOf(sd)].split(','); return row.includes(panelGet(sd)) && sides.filter(o => o !== sd).every(o => !row.includes(panelGet(o))); }); }
    selectPanel('right', 'pfd'); await w(300); r.pfdR = rightSel === 'pfd' && document.querySelector('#page-tabs .page-tab[data-sel="pfd"]').classList.contains('active');
    selectPanel('left', 'lcon'); await w(300); r.lconL = leftSel === 'lcon' && document.getElementById('left-panel').contains(document.getElementById('lcon-wrap')) && document.getElementById('right-panel').contains(document.getElementById('pfd-wrap'));
    selectPanel('left', 'pfd', true); selectPanel('right', 'map', true);
    o.r = r;
    return o;
  });
  t.ok(A.ac === 'as565' && A.eng === 2 && A.cls && /as565/.test(A.gate), `?ac=as565 — AS565MB 팬더(쌍발) · 시작 화면 버튼 (${A.gate})`);
  t.ok(A.scr === 'false,false,true,false,false,false' && A.vne === 150, `화면 — UPPER · SYSTEM · Vendor · ARC-210 창 없음(하부 콘솔에서 확대) · CDU(흰수리만) 없음 · LOWER 있음 (${A.scr}) · VNE ${A.vne}kt`);
  t.ok(A.nPan > 0 && A.nAI === 0 && A.lit > 30, `PFD 창 — 유리 PFD 대신 아날로그 계기판 (${A.nPan} · ${A.lit})`);
  t.ok(A.cau1.includes('GEN.1') && A.cau1.includes('ENG.1') && !A.cau0.includes('GEN.1'), `7 Alpha — 1번 엔진이 멎으면 GEN.1 · ENG.1 (${A.cau1.join(' ')})`);
  t.ok(A.units >= 8 && A.arcIn && A.com1 && A.xpdr, `하부 콘솔 — 무전 스택 ${A.units}장 · ARC-210 · VHF 22 → COM1 · TDR → XPDR ${JSON.stringify(A.dbg)}`);
  t.ok(A.own === 'as565' && A.icon && A.m3.body > 1000 && A.m3.blades === 4 && A.m3.fen === 10 && Math.abs(A.m3.r - 5.97) < 0.01, `3D — 해경 팬더 모형(주로터 4날개 · 페네스트론 10날개) · 지도 기호`);
  const r = A.r;
  t.ok(r.f0 === 243 && r.ch2 === 121.5 && r.man === 'MAN' && r.man1 === 122.5 && r.man25 === 122.525, `ARC-210 — PRST 01 243.000 · CHAN 02 121.500 · MAN CHAN/FREQ CRS 1MHz · PUSH 로 25kHz (${r.man1} · ${r.man25})`);
  t.ok(r.wrap === 30 && r.gap === 108 && r.rxOnly && r.mar[0] === 'MAR' && r.mar[1] === 157.0 && r.shore === 161.6, `대역 — 399.975 → 30.000 · 87.975 → 108.000(VOR/LOC 수신만) · MAR 20 SHIP ${r.mar[1]} / SHORE ${r.shore}`);
  t.ok(r.f243 === 243 && r.no121 === '243' && r.f121[0] === 121.5 && r.f121[1], `243 · 121 은 당겨야(PULL) — GUARD 표시 (${r.no121} → ${r.f121[0]})`);
  t.ok(r.chng === 'CHNG PRST' && r.edit === 124.45 && r.saved === 124.45 && r.noZro === 'CHNG PRST' && r.zro[0] === 'ZRO' && r.zro[1], `CHNG PRST — 고치고 LOAD 로 프리셋 05(${r.saved}) · ZRO 는 당겨야 · 프리셋을 지운다`);
  t.ok(r.test[0] === 'TEST' && r.test[1] === null && r.test[2] === 'TEST' && r.testGo === 'GO' && r.testPa === 'PA' && r.txBad === false && r.sq, `TEST — 점검 중 · GO · PA(전력 증폭기 결함 · 송신 안 됨) · SQ OFF(PULL)`);
  t.ok(A.perf.vne0 === 150 && A.perf.vne5 === 150 && A.perf.flt === 90 && A.perf.vy === 75 && A.perf.rpm === 350, `팬더 성능 — VNE 표지 150 · 5,000ft ${A.perf.vne5} · 플로트 ARMED ${A.perf.flt} · Vy ${A.perf.vy} · NR 100% = ${A.perf.rpm}rpm`);
  const ov = A.ov;
  t.ok(ov.tab && ov.pcd2 === 'OFF' && ov.eng2 === 'OFF' && ov.pcd2b === 'FLY' && ov.trng === 'TRNG' && ov.tngLamp, `오버헤드 — 시동 셀렉터 OFF/FLT → 엔진 · TNG1 → 훈련 · TNG 등 (${ov.eng2})`);
  t.ok(Math.abs(ov.nr[0] - 104.29) < 0.05 && ov.nr[1] && ov.nr[2] === 135 && ov.nrOff === 100, `NR 365 — 거버너 ${ov.nr[0].toFixed(1)}% · RPM.365 등 · VNE ${ov.nr[2]} · OFF 면 100%`);
  t.ok(ov.gov && ov.pitot && ov.acol.join() === 'OFF,BRT' && /^Y /.test(ov.ro), `GOV MANU → GOV.1 · PITOT 2 OFF → 등 · ANTI COL → 외부 등화 · 판독창 PRMTR (${ov.ro})`);
  const gr = A.gr;
  t.ok(gr.html && gr.noFloat && gr.float && gr.gps && gr.fp, '조종간(사이클릭 1~7 · FLOAT) · GPS 2101 NRST · 연료 펌프 1 · 3 끄면 FUEL P');
  t.ok(r.tx && r.tx.ok && r.tx.name === 'ARC-210' && !r.txOther && r.hf === 'HF 9100' && r.reg && r.txOff === false && r.tab, `송신(팬더가 등록한 무전) — MIC U/VHF 가 ARC-210 · COM1 은 아님 · HF 는 HF 9100(${r.hf}) · 꺼지면 송신 안 됨 · ARC-210 창(탭)은 없다`);
  t.ok(r.xtOff && r.xtWait && r.xtOk, `CROSS TALK — 배터리 OFF 면 시동 불가 · ON 뒤 10초 기다림 · 그 뒤 배터리 전기로 시동(공압 없음)`);
  t.ok(r.same && r.pfdR && r.lconL, `분할창 — 줄마다 고를 수 있는 화면만(다른 창이 띄운 화면 없음 · ${r.rows}) · 오른쪽에 PFD · 왼쪽에 LOWER`);

  // CN-235 — V/U1 · V/U2 둘 · ACU TX1/TX4 가 송신
  await go('cn235');
  const C = await page.evaluate(async () => {
    const o = { units: ARC_UNITS.join(','), ok: acScrOk('arc'), names: [ARC_NAME.u1, ARC_NAME.u2].join(',') };
    arc.u2.frq = 'MAN'; arc.u2.man = 251.0;
    cn.acu.tx = 'TX4'; const t4 = radioTxTarget(); o.t4 = t4 && t4.name === 'V/U2' && t4.f === 251;
    cn.acu.tx = 'TX3'; o.t3 = !/^V\/U/.test(radioTxTarget().name);
    o.reg = !!RADIO_SETS.cn235 && radioSet().ownPttKey === true;   // 기종 무전 등록(45-cn235fms) — V 키 PTT 는 제 키 처리
    o.tabs = !document.querySelector('.page-tab[data-sel="arc"]') && !document.getElementById('arc-wrap');
    arcPop(); const pop = document.getElementById('arc-pop'); o.pop = !!pop && pop.querySelectorAll('.arc-u').length === 2; arcPop(false); o.popOff = !document.getElementById('arc-pop');
    // PFD 를 두 창에 — 거울 창도 CN-235 고유 FCP(html 기종 클래스를 거울에도)
    { const mid = document.getElementById('mid-panel'); mirrorSync([{ host: mid, k: 'pfd', src: document.getElementById('pfd-wrap') }]); await new Promise(r => setTimeout(r, 900));
      const f = mid.querySelector('.mirror-ifr'), d = f && f.contentDocument; o.mir = !!d && d.documentElement.classList.contains('ac-cn235') && !!d.getElementById('cn-fcp') && (() => { const sk = d.getElementById('pfd-sk'); return !sk || d.defaultView.getComputedStyle(sk).display === 'none'; })();
      applyPanels(); }
    return o;
  });
  t.ok(C.units === 'u1,u2' && !C.ok && C.names === 'V/U1,V/U2' && C.t4 && C.t3 && C.reg && C.tabs && C.pop && C.popOff && C.mir, `CN-235 — PFD 거울 창도 CN-235 FCP · ARC-210 둘(V/U1 · V/U2) · ACU TX4 = V/U2 송신 · TX3 은 VHF1 · ARC 창(탭) 없이 V/UHF 칸을 누르면 띄움 창 (${C.units})`);
  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
