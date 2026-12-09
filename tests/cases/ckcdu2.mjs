// 조종석 CDU 둘(흰수리) — 하부 콘솔 왼쪽 · 오른쪽 CDU 가 저마다 제 MFD(MFD1 · MFD2) 화면을 고른다 ·
// 쪽마다 제 CDU 화면 · 창 모드로 나가면 기장석(오른쪽 CDU · MFD2) 것을 SYSTEM 창 · CDU 가 보인다
export const name = '조종석 CDU 둘';

export async function run(page, t) {
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms));
    const until = async (fn, ms = 5000) => { const t0 = performance.now(); while (performance.now() - t0 < ms) { if (fn()) return true; await w(50); } return false; };
    const $ = id => document.getElementById(id);
    const par = id => ($(id) && $(id).parentElement || {}).id;
    const o = {};
    localStorage.removeItem('mfdL');
    sysSideSt.L = { page: 'map', layout: 'FULL', half: { L: 'asys_hocas', R: 'tcas' }, sel: 'L' };
    const r0 = sysStateGet();
    enterSolo('m3d'); window._cockpitOn = true; updateSoloBtn(); await w(300);
    S.alt = 1000; S.spd = 80; toggleSimMode(true); S.alt = 1000; await w(200);
    if (!ckpitOn) toggleCockpitView();
    o.shown = await until(() => !!$('ck-mini-cduL') && par('cdu-ov') === 'ck-mini-cdu');
    o.kinds = CKPIT_SCR.map(x => x.k).join(',');
    const lc = $('ck-mini-lcon').getBoundingClientRect(), cl = $('ck-mini-cduL').getBoundingClientRect(), cr = $('ck-mini-cdu').getBoundingClientRect();
    o.place = cl.right < lc.left + lc.width / 2 && cr.left > lc.left + lc.width / 2 && Math.abs(cl.top - cr.top) < 2 && Math.abs(cl.width - cr.width) < 2;
    o.snapL = !!document.querySelector('#ck-mini-cduL .ck-cdu-snap .cdu-frame') && !document.querySelector('#ck-mini-cduL .ck-cdu-snap [id]');
    o.side0 = [ckCduCur, sysSide];
    // MFD 그리기 — MFD1 은 왼쪽 상태(Map) · MFD2 는 오른쪽 상태(SYSTEM 창과 같은 것)
    const drawn = () => { const pg = [], f = sysDrawTo; sysDrawTo = (c, p) => { pg.push(p); return f(c, p); }; try { ckpitDraw(); } finally { sysDrawTo = f; } return pg; };
    o.pg0 = drawn();
    // 오른쪽 CDU 에서 Audio & Radios 를 연 채 왼쪽 칸을 누르면 — 왼쪽 CDU 로 바꿔 크게 띄운다
    switchMode('AUDIO'); await w(50);
    $('ck-mini-cduL').click(); await w(300);
    o.toL = { cur: ckCduCur, side: sysSide, page: sysPage, mode: cduMode(), pop: ckConPop, par: par('cdu-ov'),
              title: $('ck-pop-title').textContent, snapR: !!document.querySelector('#ck-mini-cdu .ck-cdu-snap .cdu-frame') };
    // 왼쪽에서 고른 화면은 왼쪽 MFD 에만 · 저장('mfdL')
    switchMode('ACSYS'); sysPageSet('asys_fuel'); await w(30);
    o.pgL = drawn();
    o.saved = (JSON.parse(localStorage.getItem('mfdL') || '{}')).page;
    applyPanels(); await w(30);   // 창 배치가 다시 돌아도 오른쪽 칸에 살아 있는 CDU 의 거울(38-mirror.js)을 얹지 않는다
    o.noMirror = !document.querySelector('#ck-mini-cdu .mirror-box') && !!document.querySelector('#ck-mini-cdu .ck-cdu-snap');
    // MFD2 를 누르면 오른쪽 CDU 로 · SYSTEM 팝아웃
    document.querySelector('#sim-ckpit canvas.ck-scr[data-i="2"]').click(); await w(300);
    o.toR = { cur: ckCduCur, page: sysPage, layout: sysLayout, mode: cduMode(), pop: ckConPop, title: $('ck-pop-title').textContent, keepL: sysSideSt.L.page };
    o.sameR = JSON.stringify(sysStateGet()) === JSON.stringify(r0);
    // MFD1 을 누르면 다시 왼쪽 — 떠날 때의 CDU 화면(Aircraft Systems)
    document.querySelector('#sim-ckpit canvas.ck-scr[data-i="1"]').click(); await w(300);
    o.backL = { cur: ckCduCur, mode: cduMode(), page: sysPage, pop: ckConPop };
    // 남긴 그림의 CNS 막대는 살아 있는 주파수를 따른다
    const x0 = cduXpdrCode();
    cduXpdrCode('4321'); await w(20); ckpitDraw();
    o.hdr = (document.querySelector('#ck-mini-cdu .ck-cdu-snap .header-grid') || {}).textContent || '';
    cduXpdrCode(x0);
    // 조종석을 끄면(창 모드) 기장석 — 오른쪽 CDU · MFD2 상태
    toggleConsolePop(null); toggleCockpitView(); await until(() => ckCduCur === 'R', 3000);
    o.exit = { cur: ckCduCur, side: sysSide, mode: cduMode(), same: JSON.stringify(sysStateGet()) === JSON.stringify(r0) };
    // MFD2(오른쪽)는 엔진 띠가 오른쪽 · MFD1 은 왼쪽 · 지도는 반쪽(HALF)에도 · 조종석 SYSTEM 창 FULL 지도도 캔버스에
    o.mir = [sysSideUse('L', () => sysMirrored()), sysSideUse('R', () => sysMirrored())];
    const maps = fn => { const n = [], f = ckMapDraw; ckMapDraw = (g, x, y, w, h, op) => { n.push(Math.round(w)); return f(g, x, y, w, h, op); }; try { fn(); } finally { ckMapDraw = f; } return n; };
    const st0 = sysStateGet();
    sysLayout = 'HALF'; sysSel = 'L'; sysPageSet('map');
    o.halfMap = maps(() => sysDrawTo(document.createElement('canvas'), sysPage));
    sysLayout = 'FULL'; sysPageSet('map'); toggleConsolePop('sysp'); await w(200);
    o.fullPop = maps(() => sysDraw());
    toggleConsolePop(null); _sysStPut(st0); sysDraw();
    // CDU 홈의 MAP — 그 CDU 의 MFD 에 Map(조종석 패널 MAP 겹창을 띄우지 않는다)
    toggleCockpitView(); await until(() => ckpitWanted(), 3000);
    sysPageSet('asys_fuel'); const ov0 = typeof mapOvOn !== 'undefined' && mapOvOn;
    switchMode('HOME'); await w(50); (document.querySelector('[data-act="cduOpenMap"]') || { click: cduOpenMap }).click(); await w(100);
    o.cduMap = { ckw: ckpitWanted(), page: sysPage, side: sysSide, ov: typeof mapOvOn !== 'undefined' && mapOvOn, ov0 };
    _sysStPut(st0); sysDraw(); toggleConsolePop(null); toggleCockpitView(); await until(() => !ckpitOn, 3000);
    // 3D 화면을 떠나 창 배치로 돌아가도(exitSolo — 조종석 패널이 사라진다) 기장석으로 돌아간다
    toggleCockpitView(); await until(() => ckpitOn && !!$('ck-mini-cduL'), 3000);
    $('ck-mini-cduL').click(); await until(() => ckCduCur === 'L', 3000);
    o.exit2a = ckCduCur;
    toggleConsolePop(null); exitSolo(); await until(() => ckCduCur === 'R', 3000);
    o.exit2 = { from: o.exit2a, cur: ckCduCur, side: sysSide, ck: ckpitWanted() };
    toggleSimMode(false); exitSolo(); window._cockpitOn = false; updateSoloBtn();
    S.alt = 0; S.spd = 0; S.running = false;
    localStorage.removeItem('mfdL');
    sysSideSt.L = { page: 'map', layout: 'FULL', half: { L: 'asys_hocas', R: 'tcas' }, sel: 'L' };
    switchMode('HOME');
    return o;
  });
  t.ok(r.shown && r.kinds === 'pfd,sysL,sys,pfd', `MFD 넷(왼쪽부터) — PFD · MFD1(왼쪽 CDU) · MFD2(오른쪽 CDU) · PFD (${r.kinds})`);
  t.ok(r.place && r.snapL, '하부 콘솔 왼쪽 · 오른쪽에 같은 크기 CDU — 쓰지 않는 왼쪽 칸은 화면 그림(id · 누름 없음)');
  t.ok(r.side0.join() === 'R,R' && r.pg0[0] === 'map' && r.pg0[1] !== 'map', `처음은 오른쪽(기장석) CDU · MFD1 은 Map · MFD2 는 SYSTEM 창 화면 (${r.pg0})`);
  t.ok(r.toL.cur === 'L' && r.toL.side === 'L' && r.toL.page === 'map' && r.toL.mode === 'HOME' && r.toL.pop === 'cdu' && r.toL.par === 'ck-pop-host' && /왼쪽/.test(r.toL.title) && r.toL.snapR,
    `왼쪽 칸을 누르면 왼쪽 CDU(제 화면 HOME · MFD1 상태)를 크게 · 오른쪽 칸은 그 화면 그림 (${JSON.stringify(r.toL)})`);
  t.ok(r.pgL[0] === 'asys_fuel' && r.pgL[1] === r.pg0[1] && r.saved === 'asys_fuel', `왼쪽 CDU 가 고른 화면은 MFD1 에만 · 적어 둔다 (${r.pgL})`);
  t.ok(r.noMirror, '왼쪽을 쓰는 동안 오른쪽 칸은 떠날 때의 그림 그대로(살아 있는 CDU 거울을 얹지 않는다)');
  t.ok(r.toR.cur === 'R' && r.toR.mode === 'AUDIO' && r.toR.pop === 'sysp' && /오른쪽/.test(r.toR.title) && r.toR.keepL === 'asys_fuel' && r.sameR,
    `MFD2 를 누르면 오른쪽 CDU(떠날 때의 Audio & Radios) · SYSTEM 은 MFD2 상태 그대로 (${JSON.stringify(r.toR)})`);
  t.ok(r.backL.cur === 'L' && r.backL.mode === 'ACSYS' && r.backL.page === 'asys_fuel' && r.backL.pop === 'sysp',
    `MFD1 을 누르면 다시 왼쪽 CDU — 떠날 때의 화면 · MFD1 화면 (${JSON.stringify(r.backL)})`);
  t.ok(/4321/.test(r.hdr), '쓰지 않는 CDU 그림의 CNS 막대도 살아 있는 값(XPDR 코드 · 주파수)을 따른다');
  t.ok(r.exit.cur === 'R' && r.exit.side === 'R' && r.exit.mode === 'AUDIO' && r.exit.same,
    `조종석을 끄면(창 모드) SYSTEM 창 · CDU 는 기장석 — 오른쪽 CDU · MFD2 (${JSON.stringify(r.exit)})`);
  t.ok(r.exit2.from === 'L' && r.exit2.cur === 'R' && r.exit2.side === 'R', `3D 화면을 떠나 창 배치로 가도(조종석 패널이 사라지면) 기장석 CDU · MFD2 로 (${JSON.stringify(r.exit2)})`);
  t.ok(r.mir[0] === false && r.mir[1] === true, `엔진 띠 — MFD1(왼쪽 CDU)은 왼쪽 · MFD2(오른쪽 · 기장석)는 오른쪽 (${r.mir})`);
  t.ok(r.halfMap.length === 1 && r.halfMap[0] > 300 && r.halfMap[0] < 400, `Map 을 반쪽(HALF)에 고르면 그 반쪽에 움직이는 지도 (${r.halfMap})`);
  t.ok(r.fullPop.length === 1 && r.fullPop[0] > 700, `조종석에서 SYSTEM 창 FULL Map — 큰 칸에 지도가 보인다 (${r.fullPop})`);
  t.ok(r.cduMap.page === 'map' && r.cduMap.ov === r.cduMap.ov0, `조종석에서 CDU 홈의 MAP — 그 CDU 의 MFD 에 Map · 조종석 패널 MAP 겹창은 뜨지 않는다 (${JSON.stringify(r.cduMap)})`);
}
