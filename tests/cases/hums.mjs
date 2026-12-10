// 흰수리 HUMS → 강평 · GPX/KML 변환(28b-hums.js)
// 실제 HUMS 자료(정부 항공기 운항 기록)는 저장소에 넣지 않는다 — 여기서는 같은 형식의 가짜 MFLIT.HSD 를 만들어 읽힌다.
export const name = 'HUMS 변환';

export async function run(page, t) {
  // ── 가짜 HUMS 만들기(페이지 안) — 땅 20초 · 제자리 40초(100ft) · 북쪽 90kt 순항 100초(선회 · 상승 포함) · 내려 앉기 ──
  await page.evaluate(() => {
    const put = (u8, o, b, w, v) => {   // 큰 자리부터 비트 쓰기(_humsBits 의 반대)
      v = ((v % 2 ** w) + 2 ** w) % 2 ** w;
      for (let k = 0; k < w; k++) { const bit = Math.floor(v / 2 ** (w - 1 - k)) % 2, s = o * 8 + b + k; if (bit) u8[s >> 3] |= 0x80 >> (s & 7); else u8[s >> 3] &= ~(0x80 >> (s & 7)); }
    };
    const N = 200, T0 = 0x0ba6, SES = 7, chunks = [];
    const rec = (kind, t, payload) => { const h = new Uint8Array(16 + payload.length + 4), dv = new DataView(h.buffer);
      dv.setUint32(0, 0x00010000 | kind); dv.setUint32(4, SES); dv.setUint32(8, t); dv.setUint32(12, payload.length); h.set(payload, 16); chunks.push(h); };
    // 세션 시작 — 시계 09:30:00(1/100 s) · DOS 날짜 2026-12-02
    const st = new Uint8Array(8), sv = new DataView(st.buffer); sv.setUint32(0, 9.5 * 3600 * 100); sv.setUint32(4, ((2026 - 1980) << 9) | (12 << 5) | 2);
    rec(0x1fe1, T0, st);
    let lat = 34.2, lon = 128.6, alt = 0;   // 땅에서 GPS 고도가 떠돈다(0 → 95ft) · 지상 활주 토크 25% — 그래도 땅
    const prof = [];
    for (let i = 0; i < N; i++) {
      let gs = 0, ias = 0, vs = 0, pit = 0, bnk = 0, tq = i >= 5 && i < 15 ? 25 : 3, nr = 100;
      if (i < 20) alt = i * 5;
      if (i >= 20 && i < 60) { alt = 100; ias = 4; pit = 5; tq = 66; }
      else if (i >= 60 && i < 160) { gs = 90; ias = 92; pit = 2; tq = 52; alt = 100 + Math.min(400, (i - 60) * 10); vs = i < 100 ? 600 : 0; bnk = i >= 120 && i < 130 ? 20 : 0; }
      else if (i >= 160 && i < 180) { gs = 30; ias = 30; pit = 6; tq = 40; alt = Math.max(0, 500 - (i - 160) * 25); vs = -1500; }
      else if (i >= 180) { alt = 0; tq = 3; }
      prof.push({ lat, lon, alt, gs, ias, vs, pit, bnk, tq });
      const ts = 32 * i + (i >= 100 ? 128 : 0);   // i = 100 에서 헛 증가(+128) — 실제 시간은 1초만 흐른다
      const f06 = new Uint8Array(180), f66 = new Uint8Array(164), f46 = new Uint8Array(104);
      [[f06, 0x06], [f66, 0x66], [f46, 0x46]].forEach(([f, ty]) => { f[0] = ty; f[1] = ts >> 16; f[2] = (ts >> 8) & 255; f[3] = ts & 255; });
      put(f06, 4, 936, 32, Math.round(lat * 2 ** 18)); put(f06, 4, 968, 32, Math.round(lon * 2 ** 18));
      put(f06, 4, 1000, 24, Math.round(alt * 2)); put(f06, 4, 1044, 16, vs);
      put(f06, 4, 1060, 16, 0); put(f06, 4, 1076, 16, Math.round(gs * 8));
      put(f66, 4, 1032, 16, (i % 2 ? 0x8000 : 0) | Math.round(ias * 16));   // 맨 윗 비트는 표지(깜빡임) — 빼고 읽어야 한다
      put(f66, 4, 1124, 16, Math.round(pit * 2 ** 15 / 180)); put(f66, 4, 1140, 16, Math.round(bnk * 2 ** 15 / 180));
      put(f66, 4, 1080, 16, Math.round(nr * 256)); put(f46, 4, 388, 16, Math.round(tq * 256));
      const pl = new Uint8Array(180 + 164 + 104 + 1); pl.set(f06, 0); pl.set(f66, 180); pl.set(f46, 344); pl[448] = 0xff;
      rec(0x1122, T0 + 16 * i, pl);   // 기록 시각(1/16 s) = 틀 시각/2 + k
      lat += gs / 3600 / 60;
    }
    const end = new Uint8Array(16).fill(0xff); chunks.push(end);
    const tot = chunks.reduce((s, c) => s + c.length, 0), u8 = new Uint8Array(tot); let o = 0; chunks.forEach(c => { u8.set(c, o); o += c.length; });
    window.__humsFake = { u8, prof, ident: new TextEncoder().encode('ACFT KUH-1CG\nTAIL KUH 1001\n') };
  });

  // ── 읽기 — 시각 · 자리 · 값 ──
  const P = await page.evaluate(() => {
    const H = humsParse(window.__humsFake.u8), p = H.pts, pr = window.__humsFake.prof;
    const at = i => p[i];
    return { n: p.length, t0: p[0].t, t99: p[99].t, t100: p[100].t, t199: p[199].t,
      lat100: at(100).lat, latW: pr[100].lat, lon: at(100).lon, alt120: at(120).altM / FT2M,
      x80: at(80).x, x125: at(125).x, x30: at(30).x, x170: at(170).x, ias81: at(81).x.ias,
      to: H.to, ld: H.ld, hov: H.hov, session: H.session, hasClock: H.hasClock,
      bad: humsParse(new Uint8Array(4096).fill(0xff)), bad2: humsParse(new Uint8Array(100)) };
  });
  const T0 = Date.UTC(2026, 11, 2, 0, 30, 0);   // 09:30:00 KST
  t.ok(P.n === 200 && P.session === 7 && P.hasClock, `200점(1초) · 세션 ${P.session} · 시작 기록에서 시계를 읽는다`);
  t.ok(P.t0 === T0 && P.t99 === T0 + 99e3 && P.t100 === T0 + 100e3 && P.t199 === T0 + 199e3,
    `시각 — HUMS 시계 09:30:00 KST = ${new Date(P.t0).toISOString()} · 헛 증가(+128)를 빼 100번째 점도 정확히 +100초`);
  t.ok(Math.abs(P.lat100 - P.latW) < 1e-5 && Math.abs(P.lon - 128.6) < 1e-5 && Math.abs(P.alt120 - 500) < 0.6, `자리 · 고도 — ${P.lat100.toFixed(5)} · ${P.lon.toFixed(5)} · ${P.alt120.toFixed(0)}ft`);
  const x = P.x80, kt = x.gsMs * 3600 / 1852;
  t.ok(Math.abs(x.ias - 92) < 0.1 && Math.abs(P.ias81 - 92) < 0.1 && Math.abs(x.pit - 2) < 0.01 && Math.abs(x.tq - 52) < 0.01 && Math.abs(x.nr - 100) < 0.01 && x.vs === 600,
    `순항 — IAS ${x.ias}kt(표지 비트를 빼고) · 피치 ${x.pit.toFixed(2)}° · 토크 ${x.tq}% · NR ${x.nr}% · 승강률 ${x.vs}fpm`);
  t.ok(Math.abs(kt - 90) < 0.2 && (x.crs < 0.5 || x.crs > 359.5) && Math.abs(P.x125.bnk - 20) < 0.01 && P.x170.vs === -1500 && Math.abs(P.x30.tq - 66) < 0.01,
    `대지속도 ${kt.toFixed(1)}kt · 진로 ${x.crs.toFixed(0)}° · 선회 경사 ${P.x125.bnk.toFixed(1)}° · 강하 ${P.x170.vs}fpm · 제자리 토크 ${P.x30.tq}%`);
  t.ok(P.to === 20 && P.ld === 179 && P.hov.length === 1 && P.hov[0][0] === 20 && P.hov[0][1] - P.hov[0][0] === 40,
    `이륙 ${P.to}초 · 착륙 ${P.ld}초 · 제자리 ${P.hov.length}번(${P.hov[0] ? P.hov[0][1] - P.hov[0][0] : 0}초)`);
  t.ok(P.bad === null && P.bad2 === null, 'HUMS 가 아닌 자료는 읽지 않는다(null)');

  // ── 파일로 올리기(MFLIT.HSD + IDENT.HSD) → 강평 · 결과 창 ──
  const F = await page.evaluate(async () => {
    const f = window.__humsFake, files = [new File([f.u8], 'MFLIT.HSD'), new File([f.ident], 'IDENT.HSD')];
    const ok = await humsFromFiles(files);
    const w = document.getElementById('hums-wrap'), d = document.getElementById('dbf-wrap');
    const o = { ok, open: !!w && w.style.display === 'flex', dbf: !!d && d.style.display === 'flex', name: _dbf.loaded, rows: fdr.rows.length,
      ev: fdr.ev.map(e => e.txt), text: w ? w.textContent : '', gnd0: fdr.rows[0].gnd, gnd50: fdr.rows[50].gnd,
      r80: fdr.rows[80], track: !!_dbf.track, t0: fdr.t0 };
    // 시계가 UTC 였다면 — 9시간 늦춘다
    w.querySelector('[data-hm="tz:0"]').click();
    o.utcT0 = fdr.t0; o.utcOn = !!w.querySelector('[data-hm="tz:0"].on'); o.utcText = w.textContent;
    w.querySelector('[data-hm="tz:9"]').click(); o.kstT0 = fdr.t0;
    return o;
  });
  t.ok(F.ok && F.open && F.dbf && F.rows === 200 && /^KUH 1001 HUMS 2026-12-02 #7$/.test(F.name),
    `올리면 강평에 바로(${F.rows}줄) · 결과 창 — "${F.name}"(IDENT 의 기체 번호)`);
  const has = re => F.ev.some(e => re.test(e));
  t.ok(has(/이륙/) && has(/제자리 1 — 40초 · 100ft · 토크 66%/) && has(/가장 먼 곳/) && has(/착륙/), `사건 — ${F.ev.join(' / ')}`);
  t.ok(F.gnd0 === true && F.gnd50 === false && Math.abs(F.r80.ias - 92) < 0.1 && Math.abs(F.r80.tq - 52) < 0.01 && Math.abs(F.r80.pit - 2) < 0.01 && F.track,
    `강평 줄 — 땅/공중 · IAS ${F.r80.ias} · 토크 ${F.r80.tq} · 피치 ${F.r80.pit.toFixed(1)} · 지도에 항적`);
  t.ok(/09:30:00 ~ 09:33:19/.test(F.text) && /09:30:20 → 09:32:59/.test(F.text) && /토크 66%/.test(F.text) && /GPX 저장/.test(F.text),
    '결과 창 — 기록 · 이륙 → 착륙 · 최대값 · GPX/KML 저장');
  t.ok(F.t0 === T0 && F.utcT0 === T0 + 9 * 3600e3 && F.utcOn && F.kstT0 === T0, `HUMS 시계 한국 시간 ↔ UTC — UTC 로 바꾸면 9시간 뒤(${new Date(F.utcT0).toISOString()})`);

  // ── GPX(점 확장 — IAS · 승강률 · 자세 · 토크 · NR · 진로 · 대지속도) · KML → 다시 열기 ──
  const G = await page.evaluate(() => {
    const H = _hums.H, gpx = gpxKmlWrite('gpx', { name: _hums.name, track: H.pts }), kml = gpxKmlWrite('kml', { name: _hums.name, track: H.pts });
    const pts = gpxKmlTrack(gpxKmlParse(gpx)), rows = _fdrFromPts(pts), k = gpxKmlTrack(gpxKmlParse(kml));
    const dl = []; const keep = window.appDownload; window.appDownload = (n, d) => dl.push([n, String(d).length]);
    try { document.querySelector('#hums-wrap [data-hm="gpx"]').click(); document.querySelector('#hums-wrap [data-hm="kml"]').click(); } finally { window.appDownload = keep; }
    return { tags: ['tq', 'nr', 'ias', 'vs', 'pitch', 'roll', 'course', 'speed'].filter(n => gpx.includes(`<fdr:${n}>`)), n: pts.length, x80: pts[80].x,
      r125: rows[125], kn: k.length, kt: k[100].t, dl };
  });
  t.eq(G.tags.join(','), 'tq,nr,ias,vs,pitch,roll,course,speed', 'GPX 점 확장 — 토크 · NR · IAS · 승강률 · 피치 · 롤 · 진로 · 대지속도');
  t.ok(G.n === 200 && Math.abs(G.x80.tq - 52) < 0.05 && Math.abs(G.x80.gsMs * 3600 / 1852 - 90) < 0.1 && Math.abs(G.r125.bnk - 20) < 0.05,
    `GPX 를 다시 열어도 값이 그대로(토크 ${G.x80.tq} · 경사 ${G.r125.bnk})`);
  t.ok(G.kn === 200 && G.kt === T0 + 100e3, 'KML(gx:Track) — 자리 · 고도 · 시간');
  t.ok(G.dl.length === 2 && /^KUH_1001_HUMS_2026-12-02_7\.gpx$/.test(G.dl[0][0]) && /\.kml$/.test(G.dl[1][0]), `저장 단추 — ${G.dl.map(d => d[0]).join(' · ')}`);

  // ── zip(HUMS 폴더 통째) · 강평 단추 · 기능 찾기 ──
  const Z = await page.evaluate(async () => {
    document.querySelector('#hums-wrap [data-hm="x"]').click();
    await libNeed('zip');
    const z = new JSZip(), f = window.__humsFake; z.file('HUMS/DATA/MFLIT.HSD', f.u8); z.file('HUMS/IDENT.HSD', f.ident); z.file('HUMS/README.TXT', 'x');
    const blob = await z.generateAsync({ type: 'blob' });
    fdrClear(); const ok = await humsFromFiles([new File([blob], 'HUMS.zip')]);
    const o = { ok, rows: fdr.rows.length, name: _dbf.loaded };
    o.btn = !!document.querySelector('#dbf-wrap [data-dbf="hums"]') && !!document.querySelector('#dbf-wrap [data-dbf="imp"]');
    o.find = FIND_ITEMS.some(e => e[1] === 'humsPick') && typeof APP_ACT.humsPick === 'function';
    // MFLIT 가 없는 zip — 알림을 띄우고 false
    const z2 = new JSZip(); z2.file('a.txt', 'x'); const b2 = await z2.generateAsync({ type: 'blob' });
    const al = window.uiAlert; let msg = ''; window.uiAlert = m => { msg = m; };
    try { o.miss = await humsFromFiles([new File([b2], 'x.zip')]); } finally { window.uiAlert = al; }
    o.msg = msg;
    document.querySelector('#hums-wrap [data-hm="x"]').click(); dbfClose();
    return o;
  });
  t.ok(Z.ok && Z.rows === 200 && /^KUH 1001 HUMS/.test(Z.name), `zip(HUMS 폴더 통째)로 올려도 — ${Z.name}`);
  t.ok(Z.btn && Z.find, '강평 창 🛩 HUMS · 📂 열기 단추 · 기능 찾기 줄');
  t.ok(Z.miss === false && /MFLIT\.HSD/.test(Z.msg), 'MFLIT.HSD 가 없으면 알려 준다');

  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
