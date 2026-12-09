// CDU 비행계획 확장(KUH-1CG FLM 7.16) — 지도 포인터 · 사용자 지점(USR) · SAR 패턴(EXPAND · SECTOR · LADDER · HOLD · PARALLEL) ·
//   VNAV 고도 제약(AT · ABOVE · BELOW · NONE) · VSD(AUTO · FPL · TRK) · OPTIONS(Invert · Standby · Delete Patterns) · 칵핏 MFD 지도
//   (55b-fplx.js · 55c-vsd.js · 55-sar-pattern.js sarPatVerts 'SEC' · 01b-state-nav.js navPtk · 18-system.js knobPtr)
export const name = 'FPL 지도 포인터 · SAR 패턴 · VSD';

export async function run(page, t) {
  const setup = () => page.evaluate(() => {
    if (knobPtr.on) knobPtrToggle();
    if (mapHdgUp) toggleMapOrient();
    if (!document.getElementById('map-wrap').classList.contains('tcut-off')) toggleTcut();
    navPtk.on = false; obsOn = false; holdExit(); fpx.usr = []; fpx.seq = 1; fpx.stby = [];
    Object.assign(fpx.sar, { type: 'EXPAND', R: 5, S: 1.5, W: 5, L: 3, dir: 'R', A: 60, slip: 0, drD: 0, drB: 360, hDir: 'R', hCrs: 316, hLeg: 1.8, pDir: 'R', pNm: 3 });
    S.lat = 35.0; S.lon = 129.0; S.hdg = 45; S.alt = 1500;
    S.wps = []; S.awp = -1; S.fwp = -1;
    pushWP({ ident: 'AA', lat: 35.0, lon: 129.0 });
    pushWP({ ident: 'BB', lat: 35.2, lon: 129.2 });
    pushWP({ ident: 'CC', lat: 35.4, lon: 129.4 });
    selectWP(1);
    leafMap.setView([35.1, 129.1], 10, { animate: false });
    fpGo('LIST');
  });
  await setup();

  // ── 1 SECTOR 꼭짓점(sarPatVerts 'SEC') — 세 번 · R 나가 A° 돌고 가운데로 ──
  const sec = await page.evaluate(() => {
    const c = { lat: 35, lon: 129 }, v = sarPatVerts('SEC', c, 30, { R: 2, A: 60 });
    return { n: v.length, d: v.slice(1).map(p => +distance(c.lat, c.lon, p.lat, p.lon).toFixed(2)),
             b1: bearing(c.lat, c.lon, v[1].lat, v[1].lon), b2: bearing(c.lat, c.lon, v[2].lat, v[2].lon), b4: bearing(c.lat, c.lon, v[4].lat, v[4].lon) };
  });
  t.eq(sec.n, 10, 'SECTOR 꼭짓점은 기준점 + 3 × (나감 · 호 끝 · 가운데) = 10');
  t.ok(sec.d.every((d, i) => (i % 3 === 2 ? d < 0.01 : Math.abs(d - 2) < 0.01)), `나가는 점은 R(2NM) · 셋째마다 가운데 (${sec.d.join(',')})`);
  t.ok(Math.abs(sec.b1 - 30) < 0.5 && Math.abs(sec.b2 - 90) < 0.5 && Math.abs(sec.b4 - 150) < 0.5, `첫 침로 30° · 호 60° · 다음 섹터 +120° (${sec.b1.toFixed(1)} · ${sec.b2.toFixed(1)} · ${sec.b4.toFixed(1)})`);

  // ── 2 지도 포인터 — 켜면 지도 가운데 · 누른 자리로 · T-CUT(VSD)을 켜도 그림이 가리키는 자리에 ──
  const ptr = await page.evaluate(async () => {
    knobPtrToggle();
    const box = _knobMapBox(), c = leafMap.getCenter(), ll0 = fpxPtrLL();
    knobPtrSetLL(35.12, 129.08);
    const ll1 = fpxPtrLL();
    toggleTcut();
    await new Promise(r => setTimeout(r, 150));
    knobPtrSetLL(35.12, 129.08);
    const b2 = _knobMapBox(), el = document.getElementById('knob-ptr'), m = document.getElementById('map');
    const er = el.getBoundingClientRect(), mr = m.getBoundingClientRect(), pt = leafMap.latLngToContainerPoint([35.12, 129.08]);
    const ll2 = fpxPtrLL();
    toggleTcut();
    await new Promise(r => setTimeout(r, 150));
    return { box: !!box, d0: distance(c.lat, c.lng, ll0.lat, ll0.lon), d1: distance(35.12, 129.08, ll1.lat, ll1.lon), d2: distance(35.12, 129.08, ll2.lat, ll2.lon),
             tc: b2.h < box.h, gap: Math.hypot(er.left - (mr.left + pt.x), er.top - (mr.top + pt.y)) };
  });
  t.ok(ptr.box, '지도(#map)가 보인다 — 포인터는 지도 화면 위에 그린다');
  t.ok(ptr.d0 < 0.05, `켜면 지도 가운데 (${ptr.d0.toFixed(3)} NM)`);
  t.ok(ptr.d1 < 0.05, `knobPtrSetLL 로 그 자리 (${ptr.d1.toFixed(3)} NM)`);
  t.ok(ptr.tc && ptr.d2 < 0.05, `T-CUT 을 켜 지도가 낮아져도 같은 자리를 가리킨다 (${ptr.d2.toFixed(3)} NM)`);
  t.ok(ptr.gap < 3, `T-CUT 이 켜져도 포인터 그림이 가리키는 자리에 있다 (어긋남 ${ptr.gap.toFixed(1)}px — 예전에는 감싸개 가운데 기준이라 어긋났다)`);

  // ── 3 사용자 지점 — Create WPT · Insert in FPL(목적지 앞) · 0.2NM 안이면 다시 쓴다 ──
  const usr = await page.evaluate(() => {
    knobPtrSetLL(35.3, 129.1);
    const a = fpxUsrCreate();
    const i1 = fpxUsrInsert(false);
    const r1 = { i1, ids: S.wps.map(w => w.ident), act: S.wps[S.awp].ident, usr: S.wps[i1].usr, n: fpx.usr.length };
    knobPtrSetLL(35.301, 129.101);                    // 0.1NM 옆 — 같은 지점
    const i2 = fpxUsrInsert(false);
    const r2 = { i2, len: S.wps.length, n: fpx.usr.length };
    knobPtrSetLL(35.35, 129.0);
    const b = fpxUsrCreate();
    return { a: a.ident, b: b.ident, r1, r2, seq: fpx.seq, save: (lsJson('fplX', {}).usr || []).length };
  });
  t.eq(usr.a, 'USR01', 'Create WPT — 첫 사용자 지점은 USR01');
  t.eq(usr.r1.i1, 2, 'Insert in FPL — 목적지(마지막 지점) 바로 앞에 넣는다');
  t.eq(usr.r1.ids.join(','), 'AA,BB,USR01,CC', `비행계획 ${usr.r1.ids.join(' · ')}`);
  t.ok(usr.r1.usr && usr.r1.act === 'BB' && usr.r1.n === 1, '활성 지점(BB)은 그대로 · 마지막 USR 을 다시 썼다(새로 만들지 않음)');
  t.ok(usr.r2.i2 === 2 && usr.r2.len === 4 && usr.r2.n === 1, '0.2NM 안 같은 자리 — 같은 USR 을 다시 고른다(겹쳐 넣지 않음)');
  t.ok(usr.b === 'USR02' && usr.save === 2, `다음 사용자 지점 USR02 · 저장(fplX) ${usr.save}개`);

  // ── 4 Set SAR Ref → SAR 화면 · 기본 FIX COURSE = 기준점으로 들어오는 레그 DTK(°M) ──
  const ref = await page.evaluate(() => {
    fpxUsrToFpl(fpx.usr[0], true);
    const r = S.wps[fpx.ref], p = S.wps[fpx.ref - 1];
    return { mode: fpMode, ref: r.ident, crs: fpx.sar.crs, dtk: Math.round(toMag(bearing(p.lat, p.lon, r.lat, r.lon))),
             body: document.getElementById('fp-content-area').textContent };
  });
  t.eq(ref.mode, 'FSAR', 'Set SAR Ref — SAR PATTERN SETUP 화면이 열린다');
  t.ok(ref.ref === 'USR01' && /REF WPT: USR01/.test(ref.body), '기준 지점은 넣은 USR01');
  t.eq(ref.crs, ref.dtk || 360, `FIX COURSE 기본값은 앞 지점에서 들어오는 DTK (${ref.crs}°M)`);

  // ── 5 EXPAND — S · S · 2S · 2S … 2R 까지 · 오른쪽 90° · 기준점 뒤에 끼운다 · 다시 만들면 바꾼다 ──
  const exp = await page.evaluate(() => {
    fpx.sar.type = 'EXPAND'; fpx.sar.crs = 90; fpx.sar.dir = 'R';
    const n = fpxSarGen(), ri = fpx.ref, r = S.wps[ri], g = S.wps.filter(w => w.sarGen);
    const L = (a, b) => ({ d: +distance(a.lat, a.lon, b.lat, b.lon).toFixed(2), b: Math.round(toMag(bearing(a.lat, a.lon, b.lat, b.lon))) });
    const l1 = L(r, g[0]), l2 = L(g[0], g[1]), l3 = L(g[1], g[2]);
    fpx.sar.dir = 'L'; fpxSarGen();
    const g2 = S.wps.filter(w => w.sarGen), lL = L(g2[0], g2[1]);
    return { n, cnt: g.length, cnt2: g2.length, ids: g.map(w => w.ident), next: S.wps[ri + 1].ident, last: g[g.length - 1].ident, phase: g[0].phase, l1, l2, l3, lL, total: S.wps.length };
  });
  t.eq(exp.n, 12, 'EXPAND R 5 · S 1.5 — 다리 12개(1.5 · 1.5 · 3 · 3 … 9 · 9)');
  t.ok(exp.ids[0] === 'EXP01' && exp.last === 'EXP12' && exp.next === 'EXP01' && exp.phase === 'SAR', `EXP01~EXP12 · 기준점 바로 뒤 · SAR 표시`);
  t.ok(Math.abs(exp.l1.d - 1.5) < 0.02 && Math.abs(exp.l1.b - 90) <= 1, `첫 다리 FIX COURSE 090°M 로 1.5NM (${exp.l1.b}° ${exp.l1.d})`);
  t.ok(Math.abs(exp.l2.b - 180) <= 1 && Math.abs(exp.l3.d - 3) < 0.03 && Math.abs(exp.l3.b - 270) <= 1, `오른쪽으로 90°씩 · 셋째 다리 2S (${exp.l2.b}° · ${exp.l3.b}° ${exp.l3.d})`);
  t.ok(exp.cnt2 === 12 && (exp.lL.b <= 1 || exp.lL.b >= 359), `LEFT — 왼쪽으로 돈다 · 다시 만들면 옛 패턴을 바꾼다(${exp.cnt2}개 · 둘째 다리 ${exp.lL.b}°)`);

  // ── 6 LADDER · SECTOR · 표류 ──
  const lad = await page.evaluate(() => {
    const ri = fpx.ref, r = S.wps[ri];
    Object.assign(fpx.sar, { type: 'LADDER', crs: 360, dir: 'R', W: 5, S: 1.5, L: 3 });
    fpxSarGen();
    const g = S.wps.filter(w => w.sarGen), L = (a, b) => ({ d: +distance(a.lat, a.lon, b.lat, b.lon).toFixed(2), b: Math.round(toMag(bearing(a.lat, a.lon, b.lat, b.lon))) });
    const lad = { n: g.length, id: g[0].ident, a: L(r, g[0]), b: L(g[0], g[1]), c: L(g[1], g[2]) };
    Object.assign(fpx.sar, { type: 'SECTOR', crs: 360, dir: 'R', R: 3, A: 60, slip: 0 });
    fpxSarGen();
    const s = S.wps.filter(w => w.sarGen);
    const secr = { n: s.length, id: s[0].ident, d1: L(r, s[0]), back: L(r, s[2]).d };
    Object.assign(fpx.sar, { drD: 1, drB: 180 });
    fpxSarGen();
    const dr = S.wps.filter(w => w.sarGen), drift = { n: dr.length, id: dr[0].ident, d: L(r, dr[0]) };
    fpx.sar.drD = 0;
    return { lad, secr, drift };
  });
  t.ok(lad.lad.n === 5 && lad.lad.id === 'LAD01', `LADDER LENGTH 3 · 간격 1.5 — 3줄 · 지점 5개 (${lad.lad.n})`);
  t.ok(Math.abs(lad.lad.a.d - 5) < 0.03 && Math.abs(lad.lad.a.b - 90) <= 1, `첫 줄은 FIX COURSE 오른쪽(090°M)으로 WIDTH 5NM (${lad.lad.a.b}° ${lad.lad.a.d})`);
  t.ok(Math.abs(lad.lad.b.d - 1.5) < 0.03 && (lad.lad.b.b <= 1 || lad.lad.b.b >= 359) && Math.abs(lad.lad.c.b - 270) <= 1, `간격만큼 FIX COURSE(360°M)로 · 다음 줄은 반대로 (${lad.lad.b.b}° · ${lad.lad.c.b}°)`);
  t.ok(lad.secr.n === 9 && lad.secr.id === 'SEC01' && Math.abs(lad.secr.d1.d - 3) < 0.03 && lad.secr.back < 0.02, `SECTOR — 9 지점 · R 3NM 나가 · 셋째마다 기준점 (${lad.secr.d1.d} · ${lad.secr.back})`);
  t.ok(lad.drift.id === 'SEC00' && Math.abs(lad.drift.d.d - 1) < 0.02 && Math.abs(lad.drift.d.b - 180) <= 1, `표류 1NM@180°M — 옮긴 가운데(SEC00)부터 (${lad.drift.d.b}° ${lad.drift.d.d})`);

  // ── 7 100 지점 상한 · Delete Patterns · HOLD ──
  const lim = await page.evaluate(() => {
    fpxPatDel();
    const before = S.wps.length;
    while (S.wps.length < 95) S.wps.splice(S.wps.length - 1, 0, { ident: 'F' + S.wps.length, lat: 35.45, lon: 129.45 });
    Object.assign(fpx.sar, { type: 'EXPAND', R: 5, S: 1.5 });
    const n = fpxSarGen(), full = S.wps.length;
    S.wps = S.wps.filter(w => !/^F\d+$/.test(w.ident)); selectWP(1);
    fpx.ref = S.wps.findIndex(w => w.ident === 'USR01');
    Object.assign(fpx.sar, { type: 'HOLD', hDir: 'L', hCrs: 316, hLeg: 1.8 });
    fpxSarGen();
    const h = S.wps[fpx.ref].hold;
    fpxPatDel();
    return { before, n, full, h, hc: h ? Math.round(toMag(h.crs)) : -1, after: S.wps[fpx.ref].hold || null, sar: S.wps.some(w => w.sarGen) };
  });
  t.eq(lim.before, 4, 'Delete Patterns — SAR 지점을 지운다(AA · BB · USR01 · CC)');
  t.ok(lim.n === 0 && lim.full === 95, `100 지점을 넘으면 만들지 않는다 ('Flight plan is full')`);
  t.ok(lim.h && lim.h.dir === 'L' && lim.h.legType === 'DIST' && lim.h.legVal === 1.8 && lim.hc === 316, 'HOLD — 기준 지점에 홀딩(INBD 316°M · LEFT · 1.8NM)');
  t.ok(!lim.after && !lim.sar, 'Delete Patterns — SAR 홀딩도 지운다');

  // ── 8 PARALLEL — 활성 레그를 옮겨 난다(CDI · 시퀀싱이 그 선) ──
  const ptk = await page.evaluate(() => {
    S.lat = 35.1; S.lon = 129.1; S.fwp = 0; S.awp = 1; S.dtoLive = false;   // AA→BB 레그 위
    Object.assign(fpx.sar, { type: 'PARALLEL', pDir: 'R', pNm: 2 });
    fpxSarGen(); updateNav();
    const L = activeCourseLine(), x = S.xtk, dtw = S.dtw, dEnd = distance(S.lat, S.lon, L.to[0], L.to[1]);
    fpxPtkSet(false); updateNav();
    return { ptk: !!L.ptk, x, dtw, dEnd, off: S.xtk };
  });
  t.ok(ptk.ptk && Math.abs(ptk.x + 2) < 0.05, `오른쪽 2NM 평행 — 원래 레그 위면 코스 왼쪽 2NM (XTK ${ptk.x.toFixed(2)})`);
  t.ok(Math.abs(ptk.dtw - ptk.dEnd) < 0.01, '목표 거리(S.dtw)는 옮긴 끝점까지 — 시퀀싱이 그 점에서');
  t.ok(Math.abs(ptk.off) < 0.05, `끄면 원래 레그 (XTK ${ptk.off.toFixed(2)})`);

  // ── 9 VNAV 고도 제약 ──
  const vn = await page.evaluate(() => {
    S.fwp = 0; S.awp = 1; S.dtoLive = false; updateNav();
    const wp = S.wps[S.awp]; vnavActive = true; vnavAngle = -3; S.alt = 800;
    wp.vnavAlt = 1000; wp.vnavCon = 'BELOW'; const below = vnavCalc();
    wp.vnavCon = 'ABOVE'; const above = vnavCalc();
    delete wp.vnavCon; S.alt = 3000; const at = vnavCalc();
    wp.vnavCon = 'NONE'; vnavTgtAlt = 500; const none = vnavCalc();
    fpxVnavOpen(S.awp); fpxVnavSet('con', 1);
    const c1 = wp.vnavCon || 'AT';
    delete wp.vnavCon; delete wp.vnavAlt; vnavActive = false;
    return { below: !!below.sat, above: !!above.sat, at: !at.sat && at.todDist > 0 && at.tgtAlt === 1000, none: none.tgtAlt, c1, ro: /SELECTED WPT/.test(document.getElementById('fp-content-area').textContent) };
  });
  t.ok(vn.below, 'BELOW 1000 · 지금 800ft — 제약을 채웠다(강하 없음)');
  t.ok(!vn.above, 'ABOVE 1000 · 지금 800ft — 아직 못 채웠다');
  t.ok(vn.at, 'AT(기본) — 지점 고도로 강하선 · TOD');
  t.eq(vn.none, 500, 'NONE — 지점 고도를 쓰지 않는다(전역 VNAV 고도)');
  t.ok(vn.c1 === 'AT' && vn.ro, `VNAV 화면 — 제약 고르기 AT → ABOVE → BELOW → NONE → AT (NONE 다음 ${vn.c1})`);

  // ── 10 VSD — T-CUT 칸에 그린다 · AUTO/FPL/TRK ──
  const vsd = await page.evaluate(async () => {
    fpx.vsdMode = 'AUTO'; S.lat = 35.1; S.lon = 129.1; S.fwp = 0; S.awp = 1; S.dtoLive = false; updateNav();
    toggleTcut();
    await new Promise(r => setTimeout(r, 150));
    updateTerrainCut();
    const cv = document.getElementById('tcut-canvas'), g = cv.getContext('2d');
    const d = g.getImageData(0, 0, cv.width, cv.height).data; let lit = 0;
    for (let i = 0; i < d.length; i += 16) if (d[i] + d[i + 1] + d[i + 2] > 120) lit++;
    const m0 = vsdModeNow().lbl; vsdModeCycle(); const m1 = vsdModeNow().lbl; vsdModeCycle(); const m2 = vsdModeNow().lbl; vsdModeCycle();
    const P = vsdProfile(20);
    toggleTcut();
    await new Promise(r => setTimeout(r, 150));
    return { lit, m0, m1, m2, back: fpx.vsdMode, wps: P.wps.map(o => o.wp.ident).join(',') };
  });
  t.ok(vsd.lit > 50, `T-CUT 칸에 VSD 를 그린다 (밝은 점 ${vsd.lit})`);
  t.ok(vsd.m0 === 'AUTO FPL' && vsd.m1 === 'FPL' && vsd.m2 === 'TRK' && vsd.back === 'AUTO', `모드 AUTO FPL → FPL → TRK → AUTO (${vsd.m0} · ${vsd.m1} · ${vsd.m2})`);
  t.ok(/^BB/.test(vsd.wps), `FPL 단면은 활성 지점부터 (${vsd.wps})`);

  // ── 11 OPTIONS — Invert · Standby ──
  const opt = await page.evaluate(() => {
    const act = S.wps[S.awp];
    fpxInvert();
    const inv = { ids: S.wps.map(w => w.ident).join(','), same: S.wps[S.awp] === act, dto: S.fwp === -1 };
    fpxStbyCopy(); const stN = fpx.stby.length;
    clearFP(); pushWP({ ident: 'ZZ', lat: 35.0, lon: 129.3 });
    fpxStbyActivate();
    return { inv, stN, after: S.wps.map(w => w.ident).join(','), stby: fpx.stby.map(w => w.ident).join(','), awp: S.awp };
  });
  t.ok(opt.inv.ids === 'CC,USR02,USR01,BB,AA' || /^CC,.*,BB,AA$/.test(opt.inv.ids), `Invert — 거꾸로 (${opt.inv.ids})`);
  t.ok(opt.inv.same && opt.inv.dto, '활성 지점은 그대로 · 지금 자리에서 그리로(D→)');
  t.ok(opt.stN >= 4 && /^CC/.test(opt.after) && opt.stby === 'ZZ' && opt.awp === 1, `Activate Standby — 활성 ↔ 대기 (${opt.after} / ${opt.stby} · 활성 ${opt.awp})`);

  // ── 12 화면 — 단추가 모두 이어져 있다 · 목록 Opt 단추 · ADD 에 MAP PTR ──
  const ui = await page.evaluate(() => {
    const miss = [];
    const scan = m => {
      fpGo(m);
      document.querySelectorAll('#fp-content-area [data-act], #fp-footer-nav [data-act]').forEach(el => {
        const a = el.dataset.act; if (typeof _actLookup(a, APP_ACT, CDU_ACT) !== 'function') miss.push(m + ':' + a);
      });
      return document.getElementById('fp-mode-title').textContent;
    };
    const titles = ['LIST', 'ADD', 'PTR', 'OPT', 'FSAR', 'VNAV'].map(scan);
    fpGo('LIST');
    const opt = !!document.querySelector('#fp-footer-nav [data-act="fpGo"][data-arg=\'["OPT"]\']');
    fpGo('ADD'); const add = /MAP PTR/.test(document.getElementById('fp-content-area').textContent);
    fpGo('OPT');
    const btn = [...document.querySelectorAll('#fp-content-area [data-act]')].find(e => /Map Pointer/.test(e.textContent));
    btn.click(); const ptrPage = fpMode;
    if (!knobPtr.on) knobPtrToggle();
    const n0 = fpx.usr.length;
    [...document.querySelectorAll('#fp-content-area [data-act="fpxUsrCreate"]')][0].click();
    fpGo('LIST');
    return { miss, titles, opt, add, ptrPage, made: fpx.usr.length - n0 };
  });
  t.eq(ui.miss.length, 0, `FPL 화면의 단추가 모두 이어져 있다 ${ui.miss.join(' ')}`);
  t.ok(ui.titles.slice(2).join('|') === 'MAP POINTER|FPL OPTIONS|SAR PATTERN SETUP|VNAV / VSD', `화면 제목 (${ui.titles.slice(2).join(' · ')})`);
  t.ok(ui.opt && ui.add, '목록 아래 ⚙ Opt · ADD 에 MAP PTR');
  t.ok(ui.ptrPage === 'PTR' && ui.made === 1, 'OPTIONS → Map Pointer → Create WPT 단추로 USR 을 만든다');

  // ── 13 조이스틱 동작 · 칵핏 MFD 지도(지도가 숨어도 포인터 · VSD 인셋) ──
  const ck = await page.evaluate(() => {
    const ids = ['ptr', 'ptrU', 'ptrD', 'ptrL', 'ptrR', 'ptrMk', 'ptrIns', 'ptrSar', 'ptrDto', 'vsd', 'vsdMode'];
    const have = ids.filter(k => JOY_ACT_BY_ID[k] && JOY_ACT_BY_ID[k].grp === '지도 포인터 · FPL').length;
    if (knobPtr.on) knobPtrToggle();
    JOY_ACT_BY_ID.ptr.run(); const on = knobPtr.on;
    const a = fpxPtrLL(); JOY_ACT_BY_ID.ptrU.run(); const b = fpxPtrLL();
    // 지도가 숨은 경우(칵핏) — 기체 자리에서 · 화면 위 = 기수
    const m = document.getElementById('map'), keep = m.style.display;
    m.style.display = 'none'; knobPtrToggle(); knobPtrToggle(); S.hdg = 90;
    const c0 = fpxPtrLL(); fpxPtrSlew(0, -1); const c1 = fpxPtrLL();
    let calls = 0; appHook('ckMap', () => { calls++; });
    toggleTcut();
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 320;
    let err = ''; try { ckMapDraw(cv.getContext('2d'), 0, 0, 320, 320); } catch (e) { err = String(e); }
    toggleTcut();
    m.style.display = keep; knobPtrToggle();
    return { have, n: ids.length, on, moved: distance(a.lat, a.lon, b.lat, b.lon), up: bearing(a.lat, a.lon, b.lat, b.lon),
             hid0: distance(S.lat, S.lon, c0.lat, c0.lon), hidB: bearing(c0.lat, c0.lon, c1.lat, c1.lon), calls, err, vsdT: _vsdC.t > 0 };
  });
  t.eq(ck.have, ck.n, `조이스틱 · 글쇠 동작 '지도 포인터 · FPL' ${ck.have}개`);
  t.ok(ck.on && ck.moved > 0 && (ck.up < 2 || ck.up > 358), `포인터 켜기 · ▲ 는 북쪽(N↑ 지도) (${ck.up.toFixed(1)}°)`);
  t.ok(ck.hid0 < 0.01 && Math.abs(ck.hidB - 90) < 2, `지도가 숨으면 기체 자리에서 시작 · ▲ 는 기수 방향(090°) (${ck.hidB.toFixed(1)}°)`);
  t.ok(!ck.err && ck.calls >= 1 && ck.vsdT, `칵핏 MFD 지도 — 포인터 · VSD 인셋을 그린다 ${ck.err}`);
}
