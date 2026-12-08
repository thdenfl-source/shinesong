// Cockpit 3D 버튼 줄 정리 · 함정 좌표 놓기 · 좌표 해석(도분 · 도분초)
//   🧰 도구 메뉴 위에 화질(버튼 줄에서는 뺌) · 🪟 패널(PFD · LowerC · UpperC · CDU · MAP · FCP 를 펼쳐 고른다) · Control(종전 STICK)
//   회전익 특성의 효과 단추는 감춘다(기능은 그대로 · 로터 회전방향 CW · CCW 는 남긴다) · SHIP 설정창의 좌표로 놓기 · SAR 과 같은 좌표 해석
export const name = 'Cockpit 버튼 정리 · 함정 좌표';

export async function run(page, t) {
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms)), o = {};
    const shown = el => !!el && el.offsetParent !== null && getComputedStyle(el).display !== 'none';
    cockpitStart(); await w(1500);
    // 화질 — 버튼 줄에서는 안 보이고 도구 메뉴 맨 위에(FPV · 큰 단추 · 첫 비행 · 협동 자산 줄은 없앴다)
    o.hidden = !shown(document.getElementById('q3d-btn')) && !document.getElementById('fpv-btn');
    document.getElementById('tools3d-btn').click(); await w(150);
    const m = document.getElementById('tools-menu'), live = [...m.querySelectorAll('[data-live]')].map(b => b.textContent);
    o.live = live.length === 1 && /화질/.test(live[0]) && !m.querySelector('[data-tool="toggleFpv"], [data-tool="gloveToggle"], [data-tool="ffOpen"], [data-tool="toggleAssets"]');
    const q0 = map3dQualityPick, qb = () => m.querySelector('[data-tool="cycleMap3dQuality"]');
    qb().click(); await w(80);
    o.q3d = map3dQualityPick !== q0 && m.style.display === 'block' && qb().textContent === '🖼 ' + document.getElementById('q3d-btn').textContent;
    setMap3dQuality(q0); m.style.display = 'none';
    // 패널 — 접혀 있다가 누르면 펼쳐 PFD · LowerC · UpperC · CDU · MAP · FCP
    togglePanelGroup(false); await w(50);
    const ids = ['pfdov-btn', 'cduov-btn', 'mapov-btn', 'fcp-l-btn'];
    o.closed = ids.every(id => !shown(document.getElementById(id))) && /패널 ▸/.test(document.getElementById('panelgrp-btn').textContent);
    document.getElementById('panelgrp-btn').click(); await w(80);
    o.open = ids.every(id => shown(document.getElementById(id))) && /패널 ▾/.test(document.getElementById('panelgrp-btn').textContent)
      && ['lconc-btn', 'upperc-btn'].every(id => document.getElementById('panel-grp-body').contains(document.getElementById(id)));
    togglePanelGroup(false);
    // Control(종전 STICK) · 회전익 특성 세부 단추는 감춤(기능 · 토글 함수는 그대로)
    o.ctl = /^Control (ON|OFF)$/.test(document.getElementById('vstick-btn').textContent);
    o.rotor = !shown(document.querySelector('#rotor-3d .rc-opts')) && getComputedStyle(document.querySelector('#rotor-3d .rotor-dir')).display !== 'none' && shown(document.querySelector('#rotor-3d .rotor-main'));   // 로터 회전방향(CW · CCW)은 남긴다
    try { exitSolo(); } catch (e) { /* */ }
    // 좌표 해석 — 십진 · 도분 · 도분초 · 붙여 쓴 꼴 · 하이픈 · 한글
    const P = s => { const c = sarParseCoord(s); return c ? [+c.lat.toFixed(4), +c.lon.toFixed(4)] : null; };
    o.parse = [P('N35 12.345 E129 07.890'), P(`35°12'20"N 129°07'53"E`), P('N3512.345 E12907.890'), P('351220N 1290753E'), P('35-12-20N 129-07-53E'), P('35 12 20 129 7 53')];
    // 함정 — 좌표로 놓기(도분 · 도분초 모두)
    document.getElementById('ship-coord-in').value = 'N34 40.500 E128 30.000'; o.shipOk1 = shipPlaceCoord();
    o.ship1 = [+shipLat.toFixed(4), +shipLon.toFixed(4)];
    o.shipOk2 = shipPlaceCoord(`34°40'30"N 128°30'00"E`); o.ship2 = [+shipLat.toFixed(4), +shipLon.toFixed(4)];
    o.bad = shipPlaceCoord('엉뚱한 글') === false;
    return o;
  });
  t.ok(r.hidden && r.live && r.q3d, `🧰 도구 — 맨 위에 화질(버튼 줄에서는 뺌 · 누르면 바뀌고 메뉴는 열린 채)`);
  t.ok(r.closed && r.open, `🪟 패널 — 접혀 있다가 누르면 PFD(계기) · LowerC · UpperC · CDU · MAP · FCP 가 펼쳐진다`);
  t.ok(r.ctl && r.rotor, `Control(종전 STICK) · 회전익 특성 — 효과 단추는 감추고 로터 회전방향(CW · CCW)은 남긴다`);
  const near = (a, b) => a && Math.abs(a[0] - b[0]) < 1e-3 && Math.abs(a[1] - b[1]) < 1e-3;
  t.ok(near(r.parse[0], [35.2058, 129.1315]) && near(r.parse[1], [35.2056, 129.1314]) && near(r.parse[2], [35.2058, 129.1315]) && near(r.parse[3], [35.2056, 129.1314]) && near(r.parse[4], [35.2056, 129.1314]) && near(r.parse[5], [35.2056, 129.1314]),
    `좌표 해석 — 도분 · 도분초 · 붙여 쓴 꼴 · 하이픈 (${JSON.stringify(r.parse)})`);
  t.ok(r.shipOk1 && near(r.ship1, [34.675, 128.5]) && r.shipOk2 && near(r.ship2, [34.675, 128.5]) && r.bad, `⛵ 함정 — 좌표로 놓기(도분 · 도분초) · 못 읽으면 그대로 (${JSON.stringify([r.ship1, r.ship2])})`);
  t.ok(page.errors.length === 0, `오류 없음${page.errors.length ? ' — ' + page.errors.join(' / ') : ''}`);
}
