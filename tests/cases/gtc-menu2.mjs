// CDU 실기 메뉴 2(09l · 09m — 사용자 자료 'KUH-1CG CDU 전체 메뉴 및 계층 트리') — Map Selection(VFR · IFR Low) · Map Settings
// (Orientation TRK↑ · Track Vector · Map Detail · Map Sync → PFD · Traffic · 탭) · VNAV Time to TOD · Waypoint Options(Insert Before ·
// Along Track · Fly Over · Remove) · FPL Options(Store · Catalog → Standby · Insert Closest · TEMP COMP) · 지점 100 상한 · PROC 단추 ·
// Airport 하위 탭 · User WPT(RAD/DIS)
export const name = 'CDU 실기 메뉴 2';

export async function run(page, t) {
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms));
    const q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)];
    const txt = el => (el ? el.textContent : '').replace(/\s+/g, ' ').trim();
    const o = {};
    selectPanel('mid', 'cdu', true);
    clearFP();
    localStorage.removeItem('cduHomeLayout');
    // ① Map Selection — 실기 홈 Map 단추
    CDU_ACT.switchMode('HOME'); await w(30);
    q('#mainContentArea [data-hid="map"]').click(); await w(30);
    o.selMode = cduMode();
    CDU_ACT.gtMapChart('IFR_LO'); await w(20);
    o.ifr = [awyCat.conv, awyCat.rnav, fixLayerOn];
    CDU_ACT.gtMapDetail('DCLTR1'); await w(20);
    o.dcl1 = [awyCat.conv, fixLayerOn];
    CDU_ACT.gtMapChart('VFR'); CDU_ACT.gtMapDetail('Most'); await w(20);
    o.vfr = [awyCat.conv, awyCat.rnav, fixLayerOn];
    // ② Map Settings — Orientation · Track Vector · Map Sync · Traffic · 탭
    CDU_ACT.switchMode('GT_MAPSET'); await w(20);
    CDU_ACT.gtMapOri('TRK'); await w(20);
    o.trk = [mapHdgUp, mapTrkUp, txt(q('#orient-btn')), gtMapState().ori];
    CDU_ACT.gtMapOri('NORTH'); await w(20);
    o.north = [mapHdgUp, mapTrkUp, gtMapState().ori];
    CDU_ACT.gtMapSet('vec', 300); o.vec5 = spdVecSec;
    CDU_ACT.gtMapSet('vec', 0); updateAcOnMap(); o.vecOff = [spdVecSec, spdVecLine.getLatLngs().length];
    CDU_ACT.gtMapSet('vec', 60);
    CDU_ACT.gtMapSync(); CDU_ACT.gtMapSet('terr', 'REL'); CDU_ACT.gtMapDetail('DCLTR2'); await w(20);
    o.sync = [skState.terrain, skState.detail];
    CDU_ACT.gtMapSet('terr', 'OFF'); CDU_ACT.gtMapDetail('Most'); CDU_ACT.gtMapSync();
    CDU_ACT.gtMapSet('tfc'); o.tfcOff = appHookPipe('mapTfc', true);
    CDU_ACT.gtMapSet('tfc'); o.tfcOn = appHookPipe('mapTfc', true);
    q('#mainContentArea .cdu-tab[data-arg*="Other"]').click(); await w(30);
    o.other = /TRACK VECTOR/.test(txt(q('#mainContentArea'))) && /Fuel RNG/.test(txt(q('#mainContentArea')));
    // ③ VNAV Time to TOD
    o.tod = [vnavTodTxt(125), vnavTodTxt(null)];

    // ④ Waypoint Options — Insert Before · Along Track · Fly Over · Remove
    const P = (id, lat, lon) => ({ ident: id, lat, lon });
    clearFP();
    pushWP(P('AAA', 35.0, 127.0)); pushWP(P('BBB', 35.3, 127.0)); pushWP(P('CCC', 35.6, 127.0));
    openFlightPlan();
    CDU_ACT.gtWptIns(1, 0); await w(20);
    o.insTitle = txt(q('#fp-mode-title'));
    fpMode = 'LIST'; pushWP(P('XXX', 35.15, 127.0)); await w(20);
    o.insOrder = S.wps.map(x => x.ident).join(',');
    CDU_ACT.gtAtkOpen(2); CDU_ACT.gtAtkAdj(-3); CDU_ACT.gtAtkGo(); await w(20);   // 5 − 3 = +2 NM 뒤
    const atk = S.wps.find(x => /^BBB\+/.test(x.ident));
    o.atk = atk ? [atk.ident, S.wps.indexOf(atk), Math.round(distance(35.3, 127.0, atk.lat, atk.lon) * 10) / 10] : null;
    CDU_ACT.gtWptFlyOver(2); o.fo = !!S.wps[2].flyOver;
    const n0 = S.wps.length;
    CDU_ACT.gtRmvOpen(1); CDU_ACT.gtRmvTo(1); CDU_ACT.gtRmvGo(); await w(20);
    o.rmv = [n0 - S.wps.length, S.wps.map(x => x.ident).join(',')];
    // 지점 카드에 Waypoint Options
    fpWptOpen(1); await w(20);
    o.cards = ['gtWptIns', 'gtAtkOpen', 'gtWptFlyOver', 'gtWptAirway', 'gtRmvOpen'].every(a => !!q(`#fp-content-area [data-act="${a}"]`));

    // ⑤ FPL Options — Store · Catalog → Standby · Insert Closest · TEMP COMP
    localStorage.removeItem('gtcFplCat');
    fpGo('OPT'); await w(20);
    o.optBtns = ['gtFplRename', 'gtFplStore', 'gtCatOpen', 'gtFplClosest', 'gtTcOpen', 'gtStbyOpen'].every(a => !!q(`#fp-content-area [data-act="${a}"]`));
    gtFplStore(); await w(20);
    const cat = JSON.parse(localStorage.getItem('gtcFplCat') || '[]');
    o.cat = [cat.length, cat[0] && cat[0].wps.length === S.wps.length];
    CDU_ACT.gtCatOpen(); await w(20);
    o.catTitle = txt(q('#fp-mode-title'));
    CDU_ACT.gtCatAct(0, 'STBY'); await w(20);
    o.stby = fpx.stby.length === S.wps.length;
    const lat0 = S.lat, lon0 = S.lon;
    S.lat = 35.45; S.lon = 127.05;   // BBB+2 → CCC 레그 옆
    const n1 = S.wps.length;
    gtFplClosest(); await w(20);
    const cls = S.wps.find(x => x.ident === 'CLS01');
    o.cls = cls ? [S.wps.length - n1, Math.abs(cls.lon - 127.0) < 0.01, Math.abs(cls.lat - 35.45) < 0.01] : null;
    S.lat = lat0; S.lon = lon0;
    o.tc = [Math.round(gtTcCorr(1000, -20, 0)), gtTcCorr(1000, 20, 0)];
    // 지점 100 상한
    clearFP();
    for (let i = 0; i < 100; i++) pushWP(P('P' + i, 35 + i * 0.01, 127));
    o.cap = [S.wps.length, pushWP(P('OVER', 36, 127)), S.wps.length];
    clearFP();

    // ⑥ PROC 단추 · Airport 하위 탭
    o.proc = /gtProcChart/.test(appHookPipe('fpIfrBtns', '', 'app')) && /gtProcActivate/.test(appHookPipe('fpIfrBtns', '', 'app'));
    selectPanel('mid', 'cdu', true);
    const ai = AIRFIELD_INFO.findIndex(a => a.pub);
    openAirfield(ai); await w(30);
    o.aptTabs = qa('#mainContentArea .cdu-tab').map(e => e.textContent.trim()).join('|');
    CDU_ACT.gtAptTab('Proc'); await w(30);
    o.aptProc = /APPROACH/.test(txt(q('#mainContentArea')));
    CDU_ACT.gtAptTab('Info'); await w(20);

    // ⑦ User WPT — RAD/DIS
    const vor = NAVAID_VOR[0];
    gtUsrOpen('RD'); await w(20);
    CDU_ACT.gtUsrFld('ref1'); CDU_ACT.gtUsrKey('CLR'); String(vor.id).toUpperCase().split('').forEach(c => CDU_ACT.gtUsrKey(c));
    CDU_ACT.gtUsrFld('rad1'); ['0', '9', '0'].forEach(c => CDU_ACT.gtUsrKey(c));
    CDU_ACT.gtUsrFld('dis'); ['1', '0'].forEach(c => CDU_ACT.gtUsrKey(c));
    const before = tpFolders().flatMap(f => f.pts || []).length;
    CDU_ACT.gtUsrSave(); await w(30);
    const uf = tpFolders().find(f => f.name === 'USER WPT');
    const up = uf && uf.pts[uf.pts.length - 1];
    o.usr = up ? [tpFolders().flatMap(f => f.pts || []).length - before, /^USR\d{3}$/.test(up.name), Math.round(distance(vor.lat, vor.lon, up.lat, up.lon))] : null;
    o.usrList = /USR\d{3}/.test(txt(q('#mainContentArea')));
    if (uf) { uf.pts = uf.pts.filter(p => p !== up); localStorage.setItem('tpFolders', JSON.stringify(tpFolders().map(f => f.name === 'USER WPT' ? uf : f))); }
    // 기능 찾기(65-find) → gtFind 걸이
    gtFind('USRWPT'); await w(30); o.find = [currentMode];
    gtFind('MAPSET'); await w(30); o.find.push(currentMode);
    gtFind('FCAT'); await w(30); o.find.push(fpMode);
    gtFind('TCOMP'); await w(30); o.find.push(fpMode);
    o.findItems = ['MAPSEL', 'MAPSET', 'FPLOPT', 'FCAT', 'TCOMP', 'USRWPT'].every(k => FIND_ITEMS.some(it => it[1] === 'gtFind' && (it[3] || [])[0] === k));
    return o;
  });
  t.ok(r.selMode === 'GT_MAPSEL', `실기 홈 Map → Map Selection (${r.selMode})`);
  t.ok(r.ifr.every(Boolean) && r.dcl1[0] === true && r.dcl1[1] === false && r.vfr.every(v => v === false), `IFR Low 항로 · 픽스 / DCLTR1 픽스 끔 / VFR 모두 끔 (${JSON.stringify([r.ifr, r.dcl1, r.vfr])})`);
  t.ok(r.trk[0] && r.trk[1] && r.trk[2] === 'TRK↑' && r.trk[3] === 'TRK' && !r.north[0] && !r.north[1] && r.north[2] === 'NORTH', `Orientation Track Up ↔ North Up (${JSON.stringify([r.trk, r.north])})`);
  t.ok(r.vec5 === 300 && r.vecOff[0] === 0 && r.vecOff[1] === 0, `Track Vector 5분 · Off 면 숨김 (${JSON.stringify([r.vec5, r.vecOff])})`);
  t.ok(r.sync[0] === 'relative' && r.sync[1] === 'DCLTR2', `Map Sync → PFD 지도 설정 (${JSON.stringify(r.sync)})`);
  t.ok(r.tfcOff === false && r.tfcOn === true && r.other, `Traffic 끄기 · Other 탭 (${JSON.stringify([r.tfcOff, r.tfcOn, r.other])})`);
  t.ok(r.tod[0] === '2:05' && r.tod[1] === '__:__', `Time to TOD 글 (${JSON.stringify(r.tod)})`);
  t.ok(r.insTitle === 'INSERT BEFORE BBB' && r.insOrder === 'AAA,XXX,BBB,CCC', `Insert Before (${r.insTitle} · ${r.insOrder})`);
  t.ok(r.atk && r.atk[0] === 'BBB+2' && r.atk[1] === 3 && r.atk[2] === 2, `Along Track +2NM (${JSON.stringify(r.atk)})`);
  t.ok(r.fo && r.rmv[0] === 1 && r.rmv[1] === 'AAA,BBB,BBB+2,CCC' && r.cards, `Fly Over · Remove · 지점 카드 (${JSON.stringify([r.fo, r.rmv, r.cards])})`);
  t.ok(r.optBtns && r.cat[0] === 1 && r.cat[1] && /CATALOG 1\/99/.test(r.catTitle) && r.stby, `Store · Catalog → Standby (${JSON.stringify([r.optBtns, r.cat, r.catTitle, r.stby])})`);
  t.ok(r.cls && r.cls[0] === 1 && r.cls[1] && r.cls[2], `Insert Closest Point (${JSON.stringify(r.cls)})`);
  t.ok(r.tc[0] > 100 && r.tc[0] < 200 && r.tc[1] === 0, `TEMP COMP −20°C 1000ft (${JSON.stringify(r.tc)})`);
  t.ok(r.cap[0] === 100 && r.cap[1] === false && r.cap[2] === 100, `지점 100 상한 (${JSON.stringify(r.cap)})`);
  t.ok(r.proc && r.aptTabs === 'Info|Weather|Charts|Proc|NOTAMs' && r.aptProc, `PROC 단추 · Airport 탭 (${JSON.stringify([r.proc, r.aptTabs, r.aptProc])})`);
  t.ok(r.usr && r.usr[0] === 1 && r.usr[1] && r.usr[2] === 10 && r.usrList, `User WPT RAD/DIS 10NM (${JSON.stringify([r.usr, r.usrList])})`);
  t.ok(r.find.join() === 'GT_USRWPT,GT_MAPSET,GCAT,GTCMP' && r.findItems, `기능 찾기 → User WPT · Map Settings · Catalog · TEMP COMP (${JSON.stringify([r.find, r.findItems])})`);
}
