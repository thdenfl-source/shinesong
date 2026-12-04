// 묶음 5 — 무전 · 항법
//   21 NPX 해상 VHF 채널표(22-npx138.js) — 해상 채널 번호 → 주파수 · 해경 채널표 · 표에서 고치기
//   22 AIS 찾기(37b-msnview.js) — 이름 · MMSI · 고르면 지도 · 레이더 추적
//   23 함정 TACAN(01b-state-nav.js) — 움직이고 도는 함정을 방위 · DME 가 따라간다 · 돛대 안테나 가시선 · 함정을 거두면 신호 없음
//   24 GPS 끊김 · RAIM(66-gnss.js) — CAS · 접근이면 APPR UNAVAIL · 추측항법 오차가 FMS 편위에
export const name = '무전 · 항법 묶음 5';

export async function run(page, t) {
  await page.waitForFunction(() => typeof npxMarine === 'function' && typeof aisFind === 'function' && typeof gnssSet === 'function' && typeof shipTacanSync === 'function', null, { timeout: 30000 });

  // ── 21 ──
  const N = await page.evaluate(() => {
    const keep = JSON.parse(JSON.stringify(npx.chans)), ch0 = npx.ch;
    const o = { m16: npxMarine('16'), m26: npxMarine('M26'), m70: npxMarine(70), m22a: npxMarine('22A'), bad: npxMarine(40) };
    npxLoadKcg(); o.n = npx.chans.length; o.setN = NPX_KCG_SET.length; o.names = npx.chans.map(c => c.name).join(',');
    o.set = npxTableSet(20, 'rx', 'M72'); o.c20 = Object.assign({}, npxChan(20));
    o.badF = npxTableSet(20, 'tx', '100');
    npxTableSet(20, 'name', 'my ch-1!'); o.nm = npxChan(20).name;
    o.saved = JSON.parse(localStorage.getItem('npx138')).chans.some(c => c.n === 20);
    toggleNpxTable(); const w = document.getElementById('npxtab-wrap'); o.rows = w ? w.querySelectorAll('tr').length - 1 : 0; o.open = w && w.style.display === 'flex' && getComputedStyle(w).position === 'fixed';
    // 표에서 칸을 고친다(change)
    const inp = w.querySelector('[data-nti="tx:20"]'); inp.value = 'M16'; inp.dispatchEvent(new Event('change', { bubbles: true }));
    o.viaUi = npxChan(20).tx;
    toggleNpxTable();
    npx.chans = keep; npx.ch = ch0; _npxSave(); npxRender();
    return o;
  });
  t.ok(N.m16.rx === 156.8 && N.m16.simplex && N.m26.tx === 157.3 && N.m26.rx === 161.9 && !N.m26.simplex && N.m70 === null && N.bad === null && N.m22a.tx === 157.1,
    `21 해상 채널 → 주파수(16 ${N.m16.rx} · 26 송신 ${N.m26.tx}/수신 ${N.m26.rx} · 22A ${N.m22a.tx} · 70 DSC 없음)`);
  t.ok(N.n === N.setN && N.n >= 10 && /MARINE 16/.test(N.names) && /KCG SAR/.test(N.names) && /MARINE 22A/.test(N.names), `21 해경 채널표 — ${N.n}개(${N.names})`);
  t.ok(N.set && N.c20.rx === 156.625 && N.c20.tx === 156.625 && N.c20.name === 'MARINE 72' && N.badF === false && N.nm === 'MY CH-1' && N.saved,
    `21 표에서 고치기 — M72 → ${N.c20.rx} · 이름 ${N.nm} · 범위 밖 주파수는 받지 않는다 · 저장`);
  t.ok(N.open && N.rows >= 14 && N.viaUi === 156.8, `21 채널표 창(화면 위에 뜬다) — ${N.rows}줄 · 칸에 M16 → ${N.viaUi}`);

  // ── 22 ──
  const A = await page.evaluate(() => {
    msnVslClear();
    S.lat = 35.0; S.lon = 129.3;
    msnSpawn(1, { anywhere: true, nm: 3, brg: 90, spd: 0, ais: { mmsi: '440123456', name: 'TESTSHIP 7' } });
    msnSpawn(1, { anywhere: true, nm: 6, brg: 180, spd: 0, ais: { mmsi: '440999001', name: 'HANRA 12' } });
    msnSpawn(1, { anywhere: true, nm: 4, brg: 0, spd: 0, ais: null });
    const o = { byName: aisFind('testship').map(c => c.ais.name).join(','), byMmsi: aisFind('440999').map(c => c.ais.name).join(','),
      all: aisFind('').length, none: aisFind('zzz').length };
    const hit = aisFind('TESTSHIP')[0]; o.brg = Math.round(hit.brg); o.nm = +hit.nm.toFixed(1);
    o.go = aisFindGo(hit.id); o.tgt = rdr.tgt === hit.id; o.map = ais.map;
    toggleAisFind(); const w = document.getElementById('aisf-wrap'); o.fix = getComputedStyle(w).position === 'fixed'; const q = w.querySelector('[data-afq]');
    q.value = 'hanra'; q.dispatchEvent(new Event('input', { bubbles: true })); o.ui = w.querySelectorAll('[data-af]:not([data-af="x"])').length;
    toggleAisFind();
    ais.map = false; aisMapSync(); rdr.tgt = null; msnVslClear();
    return o;
  });
  t.ok(A.byName === 'TESTSHIP 7' && A.byMmsi === 'HANRA 12' && A.all >= 2 && A.none === 0, `22 AIS 찾기 — 이름(${A.byName}) · MMSI 앞자리(${A.byMmsi}) · AIS 없는 배는 나오지 않는다(${A.all})`);
  t.ok(A.go && A.tgt && A.map && Math.abs(A.brg - 90) <= 1 && Math.abs(A.nm - 3) < 0.15 && A.ui === 1 && A.fix, `22 고르면 — 지도 AIS 겹침 · 레이더 추적 표적(${A.brg}° ${A.nm}NM) · 창에서 걸러 보기`);

  // ── 23 ──
  const T = await page.evaluate(() => {
    if (simModeOn) toggleSimMode(false);
    if (!shipVisible) shipToggleOn();
    shipLat = 35.0; shipLon = 129.0; shipHdg = 0; shipSpd = 20; updateShipMarker();
    S.lat = 34.9; S.lon = 128.9; S.alt = 1500;
    setNavRadio('NAV1', '110X', null); setNavSrc('NAV1'); shipTacanSync();
    let maxB = 0, maxD = 0, maxL = 0; const turns = [0, 45, 135, 270];
    for (let i = 0; i < 600; i++) {                     // 10분 · 20kt · 2분 반마다 침로를 바꾼다
      shipHdg = turns[Math.floor(i / 150)];
      [shipLat, shipLon] = destPoint(shipLat, shipLon, shipHdg, 20 / 3600);
      shipTacanSync();
      const r = navRadios.NAV1, slant = Math.hypot(distance(S.lat, S.lon, shipLat, shipLon), (S.alt - 100) / 6076.115);
      maxL = Math.max(maxL, Math.abs(navLat - shipLat) + Math.abs(navLon - shipLon));
      maxB = Math.max(maxB, Math.abs(normAS(bearing(S.lat, S.lon, navLat, navLon) - bearing(S.lat, S.lon, shipLat, shipLon))));
      maxD = Math.max(maxD, Math.abs(dmeDist(navLat, navLon, r.elev) - slant));
    }
    const o = { maxL, maxB, maxD, elev: navRadios.NAV1.elev, crs: Math.round(normA(vorObsCrs)), hdg: shipHdg };
    // 가시선 — 500ft 에서 √500 + √(100+15) → 약 40.7NM
    S.alt = 500; o.los = +navLosNm(navRadios.NAV1.elev).toFixed(1);
    const at = nm => { [S.lat, S.lon] = destPoint(shipLat, shipLon, 200, nm); return navInRange(navRadios.NAV1, true); };
    o.in35 = at(35); o.out45 = at(45);
    shipToggleOn(); shipTacanSync(); o.hidden = navRadios.NAV1.lat == null && !navInRange(navRadios.NAV1, true);
    if (!shipVisible) shipToggleOn();
    setNavSrc('FMS'); setNavRadio('NAV1', '115.50', 'SEL'); shipSpd = 0; S.alt = 1500;
    return o;
  });
  t.ok(T.maxL < 1e-9 && T.maxB < 0.01 && T.maxD < 1e-6 && T.crs === T.hdg, `23 함정 TACAN — 20kt · 침로 네 번 바꿔도 국 자리 · 방위(${T.maxB.toFixed(4)}°) · DME(${T.maxD.toExponential(1)}NM) · 코스 ${T.crs}° 가 따라간다`);
  t.ok(T.elev === 100 && T.los > 40 && T.los < 41.5 && T.in35 && !T.out45, `23 돛대 안테나 100ft — 500ft 가시선 ${T.los}NM(35NM 받음 · 45NM 못 받음)`);
  t.ok(T.hidden, '23 함정을 거두면 신호 없음(NAV 깃발)');

  // ── 24 ──
  const G = await page.evaluate(() => {
    const keep = { wps: S.wps, awp: S.awp, src: navSrc, run: S.running };
    const cas = () => pfdMsgs().map(m => m.t).filter(x => /GPS|FMS DR|RNP|APPR/.test(x)).join('|');
    S.lat = 35.0; S.lon = 129.0; S.hdg = 0; S.running = true;
    // 북쪽으로 IAF → FAF → 활주로(FAF 에서 5NM)
    const p = nm => destPoint(35.0, 129.0, 0, nm);
    S.wps = [{ ident: 'IAF', lat: p(10)[0], lon: p(10)[1] }, { ident: 'FAF', role: 'FAF', lat: p(20)[0], lon: p(20)[1] }, { ident: 'RW', lat: p(25)[0], lon: p(25)[1] }];
    gnssSet('OK'); const o = { ok: cas(), ph0: gnssPhase() };
    gnssSet('RAIM'); o.raim = cas();
    [S.lat, S.lon] = p(19); o.ph1 = gnssPhase(); o.raimAppr = cas();
    [S.lat, S.lon] = p(0);
    gnssSet('LOSS'); S.hdg = 0;
    const L = { from: p(0), to: p(20) };
    navSrc = 'FMS';
    const x0 = courseXtk(L);
    for (let i = 0; i < 600; i++) gnssStep(1);       // 10분
    o.err = gnss.err; o.x1 = courseXtk(L) - x0; o.loss = cas();
    [S.lat, S.lon] = p(19); o.lossAppr = cas();
    navSrc = 'NAV1'; o.vor = courseXtk(L) === courseXtk(L) && Math.abs(courseXtk(L) - crossTrack(L.from[0], L.from[1], L.to[0], L.to[1], S.lat, S.lon)) < 1e-12;
    gnssSet('OK'); o.clr = cas();
    toggleGnss(); const w = document.getElementById('gnss-wrap'); o.ui = !!w && /RAIM/.test(w.textContent) && getComputedStyle(w).position === 'fixed'; toggleGnss();
    S.wps = keep.wps; S.awp = keep.awp; navSrc = keep.src; S.running = keep.run;
    return o;
  });
  t.ok(G.ok === '' && G.ph0 === 'TERM' && G.raim === 'GPS LOI' && G.ph1 === 'APPR' && /APPR UNAVAIL/.test(G.raimAppr),
    `24 RAIM 불가 — GPS LOI(${G.raim}) · 접근(FAF 앞)이면 APPR UNAVAIL(${G.raimAppr})`);
  t.ok(Math.abs(G.err - 0.8) < 0.01 && Math.abs(G.x1 - G.err) < 0.05 && /GPS FAIL/.test(G.loss) && /FMS DR/.test(G.loss) && !/UNABLE RNP/.test(G.loss) && /UNABLE RNP/.test(G.lossAppr),
    `24 GPS 끊김 10분 — DR 오차 ${G.err.toFixed(2)}NM 가 FMS 편위로(${G.x1.toFixed(2)}NM) · 터미널(RNP 1)은 아직 · 접근(RNP 0.3)은 UNABLE RNP`);
  t.ok(G.vor && G.clr === '' && G.ui, '24 VOR · LOC 편위는 그대로 · 정상으로 돌리면 사라진다 · 🛰 창');

  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile|WebGL|webgl/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
