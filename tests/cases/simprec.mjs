// 단순화 3 — 비행 기록 · 재생은 강평 하나(js/28-debrief.js) · GPX/KML 읽기 · 쓰기 한 곳
//   예전: 지도 REC 항적(10-tools.js — 2초 타이머 · localStorage 'trkRecBackup' · IndexedDB 'TrackLog' 로그북) ·
//   FDR 파일 재생(10b-notam.js) · 강평 — 세 벌, GPX/KML 읽기도 세 벌(09d Track & Point · 10b 파일 겹치기 · 10b FDR)
//   이제: REC 단추 → 강평(빨강이면 적는 중 · GPS 모드도 적는다) · FDR 단추 → 강평에 GPX/KML 열기 ·
//   옛 로그북 · 끊긴 녹화는 저장 비행으로 옮기고 지운다 · gpxKmlParse/Write 하나를 강평 · CDU · NOTAM 겹치기가 함께 쓴다
export const name = '단순화 3 — 비행 기록 · 재생 · GPX/KML 하나(강평)';

export async function run(page, t) {
  // ── 기록기는 강평 하나 — 옛 이름 · 창이 없고 REC 단추는 강평을 연다(따로 타이머를 걸지 않는다) ──
  const A = await page.evaluate(() => {
    const o = {};
    o.gone = ['toggleTrackRec', '_trkCapture', 'toggleFdrPanel', 'loadFdrFile', 'fdrPlay', 'renderLogbook', 'logExport',
      '_parseFdrGpx', '_parseFdrKml', '_parseTrackFile', '_parsePointsFile', '_parseGpx2', '_parseKml'].filter(k => typeof window[k] !== 'undefined');
    o.panel = !!document.getElementById('fdr-panel') || !!document.getElementById('logbook-list');
    const si = window.setInterval; let n = 0; window.setInterval = (...a) => { n++; return si(...a); };
    try { document.getElementById('rec-btn').click(); } finally { window.setInterval = si; }
    o.open = _dbf.open && getComputedStyle(document.getElementById('dbf-wrap')).display !== 'none'; o.timers = n;
    dbfClose();
    fdrClear(); fdr.on = true;
    return o;
  });
  t.ok(A.gone.length === 0 && !A.panel, '옛 REC 항적 · FDR 재생 · 로그북 · GPX/KML 읽기 사본이 없다' + (A.gone.length ? ' — 남음: ' + A.gone.join(', ') : ''));
  t.ok(A.open && A.timers === 0, `지도 REC 단추 → 📋 강평이 열린다(새 타이머 ${A.timers}개)`);

  // ── GPS 모드(실제 비행)에서도 강평이 적는다 · REC 단추가 빨강 → 끄면 꺼진다 ──
  await page.evaluate(() => { fdrClear(); fdr.on = true; S.running = false; gpsMode = true; });
  const gpsRec = await page.waitForFunction(() => fdr.rows.length >= 2 && document.getElementById('rec-btn').classList.contains('active'), null, { timeout: 8000 }).then(() => true, () => false);
  await page.evaluate(() => { gpsMode = false; });
  const recOff = await page.waitForFunction(() => !document.getElementById('rec-btn').classList.contains('active'), null, { timeout: 5000 }).then(() => true, () => false);
  const nGps = await page.evaluate(() => { const n = fdr.rows.length; fdrClear(); fdr.on = true; return n; });
  t.ok(gpsRec && recOff, `GPS 모드도 1초마다 적는다(${nGps}줄) · REC 단추는 적는 동안만 빨강`);

  // ── GPX · KML 내보내기 → 들여오기 — 같은 점(자리 · 고도 · 시간) ──
  const RT = await page.evaluate(() => {
    fdrClear(); fdr.on = true; S.lat = 37.5; S.lon = 127.0; S.alt = 500; S.hdg = 90; S.spd = 80;
    for (let i = 0; i < 30; i++) {
      S.lat += 0.0004; S.lon += 0.0003 * Math.sin(i / 5); S.alt = 500 + i * 13.7;
      S.pit = 5 * Math.sin(i / 4); S.bnk = 20 * Math.cos(i / 6); S.vs = i * 37 - 400; S.spd = 60 + i; S.hdg = (i * 13 + 350) % 360; fdrStep(1);
    }
    const src = fdr.rows.map(r => ({ t: r.t, lat: r.lat, lon: r.lon, alt: r.alt, ias: r.ias, vs: r.vs, pit: r.pit, bnk: r.bnk, hdg: r.hdg }));
    const got = {}, dl = window.appDownload;
    window.appDownload = (n, d, type) => { got[n.split('.').pop()] = { n, d, type }; };
    try { fdrGpxKml('gpx'); fdrGpxKml('kml'); } finally { window.appDownload = dl; }
    const back = fmt => {
      dbfImportText(got[fmt].d, 'rt.' + fmt);
      const r = fdr.rows; let dPos = 0, dAlt = 0, dT = 0, dAtt = 0, dIas = 0, dVs = 0, dHdg = 0, att = 0;
      r.forEach((x, i) => { const s = src[i] || src[0]; dPos = Math.max(dPos, Math.abs(x.lat - s.lat), Math.abs(x.lon - s.lon)); dAlt = Math.max(dAlt, Math.abs(x.alt - s.alt)); dT = Math.max(dT, Math.abs((x.t - r[0].t) - (s.t - src[0].t)));
        dAtt = Math.max(dAtt, Math.abs(x.pit - s.pit), Math.abs(x.bnk - s.bnk)); dIas = Math.max(dIas, Math.abs(x.ias - s.ias)); dVs = Math.max(dVs, Math.abs(x.vs - s.vs));
        dHdg = Math.max(dHdg, Math.abs(((x.hdg - s.hdg) % 360 + 540) % 360 - 180)); att = Math.max(att, Math.abs(x.pit) + Math.abs(x.bnk)); });
      return { n: r.length, dPos, dAlt, dT, dAtt, dIas, dVs, dHdg, att, on: fdr.on, loaded: _dbf.loaded, map: !!_dbf.track, open: _dbf.open };
    };
    const o = { n: src.length, gpx: back('gpx'), kml: back('kml'), names: [got.gpx.n, got.kml.n], types: [got.gpx.type, got.kml.type],
      trk: /<trkpt [^>]*><ele>[\d.]+<\/ele><time>\d{4}-/.test(got.gpx.d), gx: /<gx:Track>/.test(got.kml.d) && /<when>\d{4}-/.test(got.kml.d),
      ext: /xmlns:fdr="urn:shinesong:fdr:1"/.test(got.gpx.d) && /<\/time><extensions><fdr:ias>[\d.]+<\/fdr:ias><fdr:vs>-?\d+<\/fdr:vs><fdr:pitch>/.test(got.gpx.d) && !/fdr:/.test(got.kml.d) };
    _dbfMap(false); dbfClose(); fdrClear(); fdr.on = true;
    return o;
  });
  const rtOk = x => x.n === RT.n && x.dPos < 1e-6 && x.dAlt < 0.05 && x.dT < 0.005 && !x.on && x.map && x.open;
  t.ok(RT.trk && RT.gx && /^flight-\d{8}-\d{4}\.gpx$/.test(RT.names[0]) && /\.kml$/.test(RT.names[1]) && /gpx/.test(RT.types[0]) && /kml/.test(RT.types[1]),
    `강평 GPX(trk · ele · time) · KML(gx:Track) 저장 — ${RT.names.join(' · ')}`);
  t.ok(rtOk(RT.gpx) && rtOk(RT.kml),
    `GPX/KML 저장 → 열기 — 같은 점 ${RT.n}개(자리 ±${Math.max(RT.gpx.dPos, RT.kml.dPos).toExponential(1)}° · 고도 ±${Math.max(RT.gpx.dAlt, RT.kml.dAlt).toFixed(3)}ft · 시간 ±${Math.max(RT.gpx.dT, RT.kml.dT).toFixed(3)}s) · 기록은 멈추고 지도에 항적`);
  t.ok(RT.ext && RT.gpx.dAtt < 0.06 && RT.gpx.dIas < 0.06 && RT.gpx.dVs <= 0.5 && RT.gpx.dHdg < 0.06 && RT.kml.att === 0,
    `GPX 는 점마다 fdr: 확장(IAS · 승강률 · 피치 · 롤 · 기수)도 — 다시 열면 그대로(자세 ±${RT.gpx.dAtt.toFixed(3)}° · IAS ±${RT.gpx.dIas.toFixed(3)}kt · 승강률 ±${RT.gpx.dVs.toFixed(1)}fpm · 기수 ±${RT.gpx.dHdg.toFixed(3)}°) · KML 은 자리 · 고도 · 시간만`);

  // ── 바깥 GPX 의 점 확장(HUMS 변환 · Garmin gpxtpx) — 자세 · IAS · 승강률을 그대로 · 제자리(5kt 아래)면 기수를 둔다 ──
  //   (가짜 자리 · 값 — 실제 비행 자료는 검사에 넣지 않는다)
  const XG = await page.evaluate(() => {
    const T0 = Date.parse('2026-05-01T03:00:00Z'), iso = s => new Date(T0 + s * 1000).toISOString();
    const P = [[0, 35.0, 125.0, 0, 200, 0, 0, 0, 2, -5], [2, 35.0, 125.0, 0, 200, 0, 0, 0, 4, -1], [4, 35.0, 125.0005, 30, 90, 58.3, 120, 300, -3, 15], [6, 35.0, 125.0012, 31, 92, 60.1, 140, 250, -1, 21]];
    const gpx = '<?xml version="1.0"?><gpx version="1.1" xmlns="http://www.topografix.com/GPX/1/1" xmlns:gpxtpx="http://www.garmin.com/xmlschemas/TrackPointExtension/v2" xmlns:fdr="urn:shinesong:fdr:1"><trk><trkseg>' +
      P.map(([s, la, lo, sp, crs, ias, alt, vs, pit, roll]) => `<trkpt lat="${la}" lon="${lo}"><ele>${alt * 0.3048}</ele><time>${iso(s)}</time><extensions><gpxtpx:TrackPointExtension><gpxtpx:speed>${sp}</gpxtpx:speed><gpxtpx:course>${crs}</gpxtpx:course></gpxtpx:TrackPointExtension>` +
        `<fdr:ias>${ias}</fdr:ias><fdr:vs>${vs}</fdr:vs><fdr:pitch>${pit}</fdr:pitch><fdr:roll>${roll}</fdr:roll></extensions></trkpt>`).join('') + '</trkseg></trk></gpx>';
    const p0 = gpxKmlTrack(gpxKmlParse(gpx))[0];
    dbfImportText(gpx, 'xHums.gpx');
    const r = fdr.rows, o = { x: p0.x, n: r.length, pit: r.map(x => x.pit), bnk: r.map(x => x.bnk), ias: r.map(x => x.ias), vs: r.map(x => x.vs), hdg: r.map(x => x.hdg), m90: toMag(90), m92: toMag(92) };
    _dbfMap(false); dbfClose(); fdrClear(); fdr.on = true;
    return o;
  });
  const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
  t.ok(XG.x && XG.x.ias === 0 && XG.x.gsMs === 0 && XG.x.crs === 200 && XG.x.pit === 2 && XG.x.bnk === -5 && XG.x.vs === 0,
    `GPX 점 확장 읽기 — fdr:ias · vs · pitch · roll · gpxtpx:speed · course (${JSON.stringify(XG.x)})`);
  t.ok(XG.n === 7 && near(XG.pit[0], 2) && near(XG.pit[1], 3) && near(XG.bnk[1], -3) && near(XG.pit[4], -3) && near(XG.bnk[5], 18) && near(XG.ias[4], 58.3) && near(XG.vs[4], 300),
    `강평 줄 — 피치 · 롤은 점 사이를 이어 채우고 IAS · 승강률은 확장 값 그대로 (피치 ${XG.pit.join(',')} · 롤 ${XG.bnk.join(',')})`);
  t.ok(XG.hdg[0] === 0 && XG.hdg[3] === 0 && near(XG.hdg[4], XG.m90) && near(XG.hdg[6], XG.m92),
    `기수 — 제자리(대지속도 0)의 진로 200° 는 버리고 앞 값을 둔다 · 움직이면 진로(자북 ${XG.hdg.map(h => h.toFixed(1)).join(',')})`);

  // ── 읽기 · 쓰기 하나를 CDU Track & Point · NOTAM 파일 겹치기도 쓴다 ──
  const G = await page.evaluate(async () => {
    const wpts = [{ name: 'A<1>', lat: 37.1, lon: 127.1 }, { name: '나', lat: 37.2, lon: 127.2 }];
    const route = [{ ident: 'RKSS', lat: 37.55, lon: 126.8 }, { ident: 'KAMIT', lat: 37.3, lon: 127.0 }, { ident: 'RKSI', lat: 37.46, lon: 126.44 }];
    const o = {};
    for (const f of ['gpx', 'kml']) {
      const g = gpxKmlParse(gpxKmlWrite(f, { name: 'T', wpts, route }));
      o[f] = { w: g.wpts.map(p => `${p.name}@${p.lat},${p.lon}`).join(' '), r: gpxKmlTrack(g).map(p => `${p.name || ''}@${p.lat}`).join(' ') };
    }
    // 바깥 KML(NOTAM 도형) — MultiGeometry · Polygon · ExtendedData
    const kml = '<?xml version="1.0"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><Placemark><name>P</name><ExtendedData><Data name="Q"><value>RTCA</value></Data></ExtendedData>' +
      '<MultiGeometry><Point><coordinates>127,37,0</coordinates></Point><Polygon><outerBoundaryIs><LinearRing><coordinates>127,37 127.1,37 127.1,37.1 127,37</coordinates></LinearRing></outerBoundaryIs></Polygon></MultiGeometry></Placemark></Document></kml>';
    const k = gpxKmlParse(kml); o.ext = { w: k.wpts.length, poly: k.polys.length, desc: k.wpts[0] ? k.wpts[0].desc : '' };
    // 시간 없는 경로(CDU 트랙 GPX)를 강평에 열면 90kt 로 날았다고 친다
    dbfImportText(gpxKmlWrite('gpx', { name: 'R', route }), 'route.gpx');
    o.route = { n: fdr.rows.length, ias: fdr.rows[1].ias, dur: fdr.rows[fdr.rows.length - 1].t };
    dbfClose(); fdrClear(); fdr.on = true;
    // 지도 파일 겹치기(GPX) — wpt 점 · trk 선
    const gpx = gpxKmlWrite('gpx', { name: 'F', wpts: [wpts[0]], track: [{ lat: 37, lon: 127, t: 0 }, { lat: 37.1, lon: 127.1, t: 1000 }] });
    loadNotamFile({ files: [new File([gpx], 'xOverlay.gpx')], value: '' });
    for (let i = 0; i < 100 && !(_notamSrc === 'file' && _notamLayers.length); i++) await new Promise(r => requestAnimationFrame(r));
    o.overlay = _notamSrc === 'file' ? _notamLayers.length : -1;
    if (_notamActive) toggleNotamLayer();
    return o;
  });
  t.ok(G.gpx.w === 'A<1>@37.1,127.1 나@37.2,127.2' && G.kml.w === G.gpx.w, `포인트(CDU Track & Point) — GPX wpt · KML Point 저장 → 읽기 (${G.gpx.w})`);
  t.ok(G.gpx.r === 'RKSS@37.55 KAMIT@37.3 RKSI@37.46' && G.kml.r === '@37.55 @37.3 @37.46', `트랙(CDU 경로) — GPX rte(이름) · KML LineString (${G.gpx.r} / ${G.kml.r})`);
  t.ok(G.ext.w === 1 && G.ext.poly === 1 && /Q: RTCA/.test(G.ext.desc), 'KML 도형 — MultiGeometry 의 점 · 다각형 · ExtendedData 설명');
  t.ok(G.route.n > 100 && Math.abs(G.route.ias - 90) < 0.5 && Math.abs(G.route.n - G.route.dur - 1) <= 2, `시간 없는 경로를 강평에 — 90kt 로 1초마다 이어 채운다(${G.route.n}줄 · ${G.route.ias.toFixed(1)}kt)`);
  t.eq(G.overlay, 2, '지도 파일 겹치기(GPX) — 같은 읽기로 점 · 선을 그린다');

  // ── FDR 단추 → 강평에 파일 열기(파일 고르기) ──
  await page.evaluate(() => {
    window.__pickKeep = HTMLInputElement.prototype.click;
    HTMLInputElement.prototype.click = function () { if (this.type === 'file' && !this.id) window.__pick = this; else window.__pickKeep.call(this); };
    window.__pick = null; document.getElementById('fdr-btn').click();
    HTMLInputElement.prototype.click = window.__pickKeep;
  });
  const KML = '<?xml version="1.0"?><kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2"><Document><Placemark><name>F</name><gx:Track>' +
    '<when>2026-05-01T03:00:00Z</when><when>2026-05-01T03:00:04Z</when><when>2026-05-01T03:00:08Z</when>' +
    '<gx:coord>127 37 100</gx:coord><gx:coord>127.001 37.001 110</gx:coord><gx:coord>127.002 37.002 120</gx:coord></gx:Track></Placemark></Document></kml>';
  const pick = await page.evaluateHandle(() => window.__pick);
  const picked = await page.evaluate(() => !!window.__pick && _dbf.open);
  if (picked) await pick.asElement().setInputFiles({ name: 'xFdr.kml', mimeType: 'application/vnd.google-earth.kml+xml', buffer: Buffer.from(KML) });
  const F = await page.waitForFunction(() => _dbf.loaded === 'xFdr.kml', null, { timeout: 5000 }).then(() => page.evaluate(() => {
    const o = { n: fdr.rows.length, dur: fdr.rows[fdr.rows.length - 1].t, alt: fdr.rows[fdr.rows.length - 1].alt, ev: fdr.ev.map(e => e.txt).join(' / '), on: fdr.on, open: _dbf.open };
    _dbfMap(false); dbfClose(); fdrClear(); fdr.on = true; return o;
  }), () => null);
  t.ok(picked && F && F.open && F.n === 9 && F.dur === 8 && Math.abs(F.alt - 120 / 0.3048) < 0.01 && !F.on && /xFdr\.kml/.test(F.ev),
    `지도 FDR 단추 → 강평 '📂 열기'(GPX/KML) — 4초 간격 3점을 1초 줄 ${F ? F.n : '?'}개로 · 기록은 멈춘다`);

  // ── 옛 저장 자료 — 로그북(IndexedDB 'TrackLog') · 끊긴 녹화(localStorage 'trkRecBackup')를 저장 비행으로 옮기고 지운다 ──
  const M = await page.evaluate(async () => {
    await fdrStoreReady;
    const keep = fdrSavedList(); fdrSavedReplace([]);
    const t0 = Date.parse('2026-05-01T03:00:00Z');
    const pts = (n, dt) => Array.from({ length: n }, (_, i) => ({ lat: 37 + i * 0.001, lon: 127, altM: 100 + i, t: t0 + dt + i * 2000 }));
    await new Promise((ok, no) => {     // 예전 10-tools.js 로그북 꼴 그대로
      const q = indexedDB.open('TrackLog', 1);
      q.onupgradeneeded = e => e.target.result.createObjectStore('tracks', { keyPath: 'id' });
      q.onsuccess = () => { const db = q.result, tx = db.transaction('tracks', 'readwrite'); tx.objectStore('tracks').put({ id: t0 + 60000, t0, t1: t0 + 58000, n: 30, distNM: 1.6, pts: pts(30, 0) }); tx.oncomplete = () => { db.close(); ok(); }; tx.onerror = no; };
      q.onerror = no;
    });
    localStorage.setItem('trkRecBackup', JSON.stringify(pts(5, 3600000).map(p => [p.lat, p.lon, p.altM, p.t])));
    const o = { n: await fdrMigrateRec() };
    const list = fdrSavedList();
    o.names = list.map(r => `${r.name}|${r.ac}`); o.key = localStorage.getItem('trkRecBackup');
    o.dbs = (await indexedDB.databases()).map(d => d.name);
    const i = list.findIndex(r => r.rows.length > 40);
    o.load = fdrLoadFlight(i); o.rows = fdr.rows.length; o.alt0 = fdr.rows[0].alt; o.dur = fdr.rows[fdr.rows.length - 1].t;
    o.again = await fdrMigrateRec();
    dbfClose(); fdrClear(); fdr.on = true;
    fdrSavedReplace(keep);
    return o;
  });
  t.ok(M.n === 2 && M.names.length === 2 && M.names.every(s => /^REC 항적 .*\|rec$/.test(s)) && M.key === null && !M.dbs.includes('TrackLog') && M.again === 0,
    `옛 REC 로그북 · 끊긴 녹화 → 저장 비행 ${M.n}개 · 옛 키 · 옛 IndexedDB 지움 (${M.names.join(' / ')} · 남은 DB ${M.dbs.join(',')})`);
  t.ok(M.load && M.rows === 59 && Math.abs(M.alt0 - 328.1) < 0.05 && M.dur === 58, `옮긴 항적을 열면 2초 간격 30점이 1초 줄 ${M.rows}개(고도 ${M.alt0}ft · ${M.dur}초)`);

  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
