// 무전 · 항법 · 교관 보완 — ARC-210 8.33kHz · SCAN(22~25) · 반이중 HDX(26~30) · GPS 2101(WPT → FPL · CLR · CALC 3쪽) ·
// VOR/LOC 수신 범위(가시선 · 사용 범위 — HSI NAV 깃발) · 교관 창: 팬더 UPPER 페이지 · 조작 전달 · CDU 비행계획 전달 · 연결 끊김 띠
export const name = '무전 · 항법 · 교관 보완';

export async function run(page, t) {
  const u = new URL(page.url()); u.searchParams.set('ac', 'as565');
  await page.evaluate(() => { localStorage.removeItem('arc210'); localStorage.removeItem('panrad'); });
  await page.goto(u.toString());
  await page.waitForFunction(() => typeof S === 'object' && typeof arcFreq === 'function' && typeof navInRange === 'function' && typeof leafMap === 'object', null, { timeout: 20000 });
  await page.getByText('시작하기').click().catch(() => {});
  await page.waitForTimeout(300);
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms));
    const o = {}, a = arc.u1;
    // 8.33 — MAN 118.000 에서 LOAD/OFST → 118.005 · 마지막 자리 한 칸씩 118.010 · 118.015 · 118.030
    a.op = 'TR'; a.frq = 'MAN'; a.man = 118.0; a.s833 = false; a.cur = 4;
    arcAct('u1', 'load'); o.s833 = a.s833; const names = [arcDisplay('u1').l1];
    for (let i = 0; i < 3; i++) { arcKnob('u1', 'crs', 1); names.push(arcDisplay('u1').l1); }
    o.names = names.join(','); o.f833 = arcFreq('u1'); o.tag833 = /8\.33/.test(arcDisplay('u1').l2);
    a.man = 243.0; arcAct('u1', 'load'); o.uhfNo833 = !_arc833On(a);   // ICAO 대역 밖에서는 켜지지 않는다
    a.s833 = false;
    // SCAN — 22~25 를 돌아가며 듣는다
    a.frq = 'PRST'; a.ch = 22; a.pre[21] = 251.0; a.pre[22] = 252.0; a.pre[23] = 253.0; a.pre[24] = 254.0;
    const seen = new Set(); for (let i = 0; i < 16; i++) { seen.add(arcDisplay('u1').ch); await w(250); }
    o.scan = seen.size; o.scanTag = /SCAN/.test(arcDisplay('u1').l2);
    // HDX — 27번 수신 161.000 → 송신은 저절로 156.400(해상 육상국 −4.6) · CHNG PRST 에서 LOAD 두 번(RX → TX)
    a.ch = 27; a.pre[26] = 161.0; a.htx[1] = null;
    o.hdxTx = (arcTxTarget('U/VHF') || {}).f; o.hdxRx = arcFreq('u1');
    a.op = 'CHNG PRST'; a.edit = 162.0; arcAct('u1', 'load'); o.hstep = a.hstep; a.edit = 157.0; arcAct('u1', 'load');
    a.op = 'TR'; o.hdx2 = [a.pre[26], (arcTxTarget('U/VHF') || {}).f].join(',');
    // GPS 2101 — WPT 쪽 ENT = FPL 끝에 · FPL 쪽 CLR = 지움 · CALC 3쪽
    clearFP(); panr.gps.on = true;
    panrAct('gps:WPT'); panrAct('gps:ent'); o.wptAdd = S.wps.length;
    panrAct('gps:FPL'); panrAct('gps:clr'); o.fplClr = S.wps.length;
    pushWP({ ident: 'A1', lat: S.lat + 0.3, lon: S.lon }); pushWP({ ident: 'A2', lat: S.lat + 0.6, lon: S.lon }); S.spd = 120;
    panrAct('gps:CALC'); o.c1 = panrGpsText()[0]; panrAct('gps:up'); o.c2 = panrGpsText()[0]; panrAct('gps:up'); o.c3 = panrGpsText()[0];
    clearFP();
    // 수신 범위 — 60NM 떨어진 VOR: 500ft 에서는 가시선 아래 · 10000ft 에서는 받는다 / LOC: 코스 위 20NM 받음 · 40° 옆 20NM 안 받음
    const alt0 = S.alt, vor = { lat: S.lat + 1.0, lon: S.lon, elev: 0 };
    S.alt = 500; o.vorLo = navInRange(vor); S.alt = 10000; o.vorHi = navInRange(vor); o.los10k = Math.round(navLosNm(0));
    const loc = { lat: S.lat, lon: S.lon, elev: 0, loc: true, crs: 360 };   // 북쪽으로 내리는 LOC — 남쪽에서 다가간다
    S.alt = 3000;
    const save = [S.lat, S.lon];
    const put = (b, nm) => { const R = nm / 60; S.lat = loc.lat + R * Math.cos(b * Math.PI / 180); S.lon = loc.lon + R * Math.sin(b * Math.PI / 180) / Math.cos(loc.lat * Math.PI / 180); };
    put(180, 20); o.locOn = navInRange(loc); put(180 + 40, 20); o.locOff = navInRange(loc); put(180, 30); o.locFar = navInRange(loc);
    [S.lat, S.lon] = save; S.alt = alt0;
    return o;
  });
  t.ok(r.s833 && r.names === '118.005,118.010,118.015,118.030' && Math.abs(r.f833 - 118.025) < 1e-4 && r.tag833 && r.uhfNo833,
    `ARC-210 8.33kHz — MAN 에서 LOAD/OFST · 채널 이름 ${r.names} · 실제 ${r.f833} · UHF 에서는 안 켜짐`);
  t.ok(r.scan >= 2 && r.scanTag, `SCAN 22~25 — 돌아가며 듣는다(${r.scan}개 채널)`);
  t.ok(r.hdxRx === 161 && r.hdxTx === 156.4 && r.hstep === 'tx' && r.hdx2 === '162,157', `반이중 HDX — 수신 ${r.hdxRx} · 송신 ${r.hdxTx} · LOAD 두 번으로 RX/TX(${r.hdx2})`);
  t.ok(r.wptAdd === 1 && r.fplClr === 0, `GPS 2101 — WPT ENT 로 FPL 끝에(${r.wptAdd}) · FPL CLR 로 지움(${r.fplClr})`);
  t.ok(/CALC 1\/3 DEST/.test(r.c1) && /ETA/.test(r.c2) && /FUEL/.test(r.c3), `GPS 2101 CALC 3쪽 — ${r.c1.trim()} / ${r.c2.trim()} / ${r.c3.trim()}`);
  t.ok(!r.vorLo && r.vorHi && r.los10k > 120, `VOR 60NM — 500ft 못 받음 · 10000ft 받음(가시선 ${r.los10k}NM)`);
  t.ok(r.locOn && !r.locOff && !r.locFar, 'LOC — 코스 위 20NM 받음 · 40° 옆 · 30NM 밖은 못 받음');

  // ── 교관 창 ──
  const [ios] = await Promise.all([page.waitForEvent('popup'), page.evaluate(() => document.getElementById('map-ios-btn').click())]);
  await ios.waitForFunction(() => !!document.getElementById('ios-root') && typeof iosFwd === 'function', null, { timeout: 20000 });
  await page.evaluate(() => iosSend());
  await ios.waitForFunction(() => iosMirrorN > 3, null, { timeout: 10000 }).catch(() => {});
  const P = await ios.evaluate(() => ({ ac: AC_TYPE, pages: [...document.querySelectorAll('#ios-pages [data-iosp]')].map(b => b.dataset.iosp).join(',') }));
  t.ok(/povhd/.test(P.pages) && !/arc/.test(P.pages), `교관 창(팬더) — UPPER 페이지 · ARC-210 은 하부 콘솔에서(따로 페이지 없음)(${P.pages})`);
  // ARC-210 · 오버헤드 조작 → 교육생 창
  const v0 = await page.evaluate(() => arc.u1.vol);
  await ios.evaluate(() => { arcKnob('u1', 'vol', -1); panoAct('nr365:ON'); });
  await page.waitForFunction(v => arc.u1.vol === v - 5, v0, { timeout: 5000 }).catch(() => {});
  const fw = await page.evaluate(() => ({ vol: arc.u1.vol, nr: pano.nr365 }));
  await ios.waitForFunction(v => arc.u1.vol === v, fw.vol, { timeout: 5000 }).catch(() => {});
  const back = await ios.evaluate(() => arc.u1.vol);
  t.ok(fw.vol === v0 - 5 && back === fw.vol, `교관 창 ARC-210 음량 − → 교육생 창 ${v0}→${fw.vol} · 미러로 돌아온다(${back})`);
  // CDU 비행계획 — 교관 창에서 지점을 넣으면 교육생 창에
  await ios.evaluate(() => { pushWP({ ident: 'IOSX', lat: S.lat + 0.2, lon: S.lon + 0.1 }); });
  await page.waitForFunction(() => S.wps.some(w => w.ident === 'IOSX'), null, { timeout: 5000 }).catch(() => {});
  const fpl = await page.evaluate(() => { const ok = S.wps.some(w => w.ident === 'IOSX'); clearFP(); return ok; });
  t.ok(fpl, '교관 창 CDU 에서 넣은 지점(IOSX)이 교육생 비행계획에 들어간다');
  // 연결 끊김 띠 · 다시 잇기
  const B = await ios.evaluate(() => { iosLinkBanner('lost'); const b = document.getElementById('ios-link-banner'); const o = { on: !!b && /끊김/.test(b.textContent), btn: !!(b && b.querySelector('button')) };
    try { iosReconnect(true); o.re = true; } catch (e) { o.re = e.message; } iosLinkBanner('ok'); o.off = !document.getElementById('ios-link-banner'); return o; });
  t.ok(B.on && B.btn && B.re === true && B.off, '교관 창 — 연결이 끊기면 붉은 띠(다시 잇기 단추) · 이어지면 사라진다');
  await ios.close();
  await page.evaluate(() => { arc.u1.vol = 70; pano.nr365 = 'OFF'; try { panoApply(); } catch (e) {} });

  // HSI NAV 깃발 — 흰수리(유리 PFD)
  const u2 = new URL(page.url()); u2.searchParams.set('ac', 'aw189'); u2.searchParams.delete('ios');
  await page.goto(u2.toString());
  await page.waitForFunction(() => typeof S === 'object' && typeof navInRange === 'function' && typeof leafMap === 'object', null, { timeout: 20000 });
  await page.getByText('시작하기').click().catch(() => {});
  const fl2 = await page.evaluate(() => {
    const keep = { src: navSrc, alt: S.alt, r: Object.assign({}, navRadios.NAV1) };
    const run = (alt) => {
      Object.assign(navRadios.NAV1, { lat: S.lat + 1.5, lon: S.lon, id: 'FARX', elev: 0, loc: false, ship: false });
      navSrc = 'NAV1'; applyNavRadioToPfd(); S.alt = alt;
      const txt = []; const oF = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (s, ...x) { txt.push(String(s)); return oF.call(this, s, ...x); };
      try { drawPFD(); } finally { CanvasRenderingContext2D.prototype.fillText = oF; }
      return { nav: txt.includes('NAV'), tofrom: txt.includes('TO') || txt.includes('FROM') };
    };
    const lo = run(300), hi = run(15000);
    Object.assign(navRadios.NAV1, keep.r); navSrc = keep.src; applyNavRadioToPfd(); S.alt = keep.alt;
    return { lo, hi };
  });
  t.ok(fl2.lo.nav && !fl2.lo.tofrom && fl2.hi.tofrom, `HSI — 90NM VOR: 300ft 는 NAV 깃발 · 15000ft 는 TO/FROM(${JSON.stringify(fl2)})`);
  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
