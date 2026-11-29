// AS565MB 팬더(00-aircraft.js 'as565' · js/48-panther.js) — 기종 · 아날로그 계기판 · CAUTION ADVISORY PANEL 7 Alpha ·
// 하부 콘솔(VHF 22 · TDR) · 3D 모형(해경 도색) · AN/ARC-210(js/49-arc210.js — 팬더 · CN-235 공통)
export const name = 'AS565MB 팬더 · ARC-210';

export async function run(page, t) {
  const go = async ac => {
    const u = new URL(page.url()); u.searchParams.set('ac', ac);
    await page.goto(u.toString());
    await page.waitForFunction(() => typeof S === 'object' && typeof arcFreq === 'function' && typeof leafMap === 'object', null, { timeout: 20000 });
    await page.getByText('시작하기').click().catch(() => {});
    await page.waitForTimeout(300);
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
    const host = document.getElementById('panrad');
    o.units = host ? host.querySelectorAll('.pr-u').length : 0;
    o.arcIn = !!(host && host.querySelector('[data-arc="u1"]'));
    panrKnob('vhf', 1, false); const sb = panr.vhf.f[1]; panrAct('vhf:flip'); o.com1 = Math.abs(+window.cduRadio('com1').act - sb) < 0.001;
    panrAct('tdr:vfr'); panrKnob('td3', 1); o.xpdr = window.cduXpdrCode() === '1201';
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
    r.rxOnly = arcTxTarget('U/VHF').ok === false && /RX ONLY/.test(arcDisplay('u1').l2);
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
    arc.u1.op = 'TR+G'; r.txBad = arcTxTarget('U/VHF').ok; arcSetBit('u1', 'GO');
    arcPull('u1', 'sq'); r.sq = arc.u1.sqOff && /SQ OFF/.test(arcDisplay('u1').l2); arcPull('u1', 'sq');
    r.tx = arcTxTarget('U/VHF'); r.txOther = arcTxTarget('COM1');
    arc.u1.op = 'OFF'; r.txOff = arcTxTarget('U/VHF').ok; arc.u1.op = 'TR+G';
    // 성능 — VNE 175(해면) · 5,000ft 160 · 비상 플로트 ARMED 90 · Vy 75 · NR 100% = 350rpm
    o.perf = { vne0: simVne(0), vne5: simVne(5000), vy: perfVy(), rpm: panRpm(100) };
    panrAct('flt:ARMED'); o.perf.flt = simVne(0); panrAct('flt:OFF');
    selectPanel('right', 'arc', true); await w(400);
    r.tab = !document.getElementById('arc-wrap').classList.contains('page-hidden') && /AN\/ARC-210/.test(document.getElementById('arc-wrap').textContent);
    selectPanel('right', 'map', true);
    o.r = r;
    return o;
  });
  t.ok(A.ac === 'as565' && A.eng === 2 && A.cls && /as565/.test(A.gate), `?ac=as565 — AS565MB 팬더(쌍발) · 시작 화면 버튼 (${A.gate})`);
  t.ok(A.scr === 'false,false,true,true,true,false' && A.vne === 175, `화면 — UPPER · SYSTEM · Vendor 없음 · LOWER · CDU · ARC-210 있음 (${A.scr}) · VNE ${A.vne}kt`);
  t.ok(A.nPan > 0 && A.nAI === 0 && A.lit > 30, `PFD 창 — 유리 PFD 대신 아날로그 계기판 (${A.nPan} · ${A.lit})`);
  t.ok(A.cau1.includes('GEN.1') && A.cau1.includes('ENG.1') && !A.cau0.includes('GEN.1'), `7 Alpha — 1번 엔진이 멎으면 GEN.1 · ENG.1 (${A.cau1.join(' ')})`);
  t.ok(A.units >= 8 && A.arcIn && A.com1 && A.xpdr, `하부 콘솔 — 무전 스택 ${A.units}장 · ARC-210 · VHF 22 → COM1 · TDR → XPDR`);
  t.ok(A.own === 'as565' && A.icon && A.m3.body > 1000 && A.m3.blades === 4 && A.m3.fen === 10 && Math.abs(A.m3.r - 5.97) < 0.01, `3D — 해경 팬더 모형(주로터 4날개 · 페네스트론 10날개) · 지도 기호`);
  const r = A.r;
  t.ok(r.f0 === 243 && r.ch2 === 121.5 && r.man === 'MAN' && r.man1 === 122.5 && r.man25 === 122.525, `ARC-210 — PRST 01 243.000 · CHAN 02 121.500 · MAN CHAN/FREQ CRS 1MHz · PUSH 로 25kHz (${r.man1} · ${r.man25})`);
  t.ok(r.wrap === 30 && r.gap === 108 && r.rxOnly && r.mar[0] === 'MAR' && r.mar[1] === 157.0 && r.shore === 161.6, `대역 — 399.975 → 30.000 · 87.975 → 108.000(VOR/LOC 수신만) · MAR 20 SHIP ${r.mar[1]} / SHORE ${r.shore}`);
  t.ok(r.f243 === 243 && r.no121 === '243' && r.f121[0] === 121.5 && r.f121[1], `243 · 121 은 당겨야(PULL) — GUARD 표시 (${r.no121} → ${r.f121[0]})`);
  t.ok(r.chng === 'CHNG PRST' && r.edit === 124.45 && r.saved === 124.45 && r.noZro === 'CHNG PRST' && r.zro[0] === 'ZRO' && r.zro[1], `CHNG PRST — 고치고 LOAD 로 프리셋 05(${r.saved}) · ZRO 는 당겨야 · 프리셋을 지운다`);
  t.ok(r.test[0] === 'TEST' && r.test[1] === null && r.test[2] === 'TEST' && r.testGo === 'GO' && r.testPa === 'PA' && r.txBad === false && r.sq, `TEST — 점검 중 · GO · PA(전력 증폭기 결함 · 송신 안 됨) · SQ OFF(PULL)`);
  t.ok(A.perf.vne0 === 175 && A.perf.vne5 === 160 && A.perf.flt === 90 && A.perf.vy === 75 && A.perf.rpm === 350, `팬더 성능 — VNE 175 · 5,000ft ${A.perf.vne5} · 플로트 ARMED ${A.perf.flt} · Vy ${A.perf.vy} · NR 100% = ${A.perf.rpm}rpm`);
  t.ok(r.tx && r.tx.ok && r.tx.name === 'ARC-210' && !r.txOther && r.txOff === false && r.tab, `송신 — MIC U/VHF 가 ARC-210 · 꺼지면 송신 안 됨 · 위 창 탭 ARC-210`);

  // CN-235 — V/U1 · V/U2 둘 · ACU TX1/TX4 가 송신
  await go('cn235');
  const C = await page.evaluate(() => {
    const o = { units: ARC_UNITS.join(','), ok: acScrOk('arc'), names: [ARC_NAME.u1, ARC_NAME.u2].join(',') };
    arc.u2.frq = 'MAN'; arc.u2.man = 251.0;
    cn.acu.tx = 'TX4'; const t4 = arcTxTarget('COM1'); o.t4 = t4 && t4.name === 'V/U2' && t4.f === 251;
    cn.acu.tx = 'TX3'; o.t3 = arcTxTarget('COM1') === null;
    o.tabs = [...document.querySelectorAll('#page-tabs .page-tab')].some(b => b.dataset.sel === 'arc' && getComputedStyle(b).display !== 'none');
    return o;
  });
  t.ok(C.units === 'u1,u2' && C.ok && C.names === 'V/U1,V/U2' && C.t4 && C.t3 && C.tabs, `CN-235 — ARC-210 둘(V/U1 · V/U2) · ACU TX4 = V/U2 송신 · TX3 은 VHF1 (${C.units})`);
  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
