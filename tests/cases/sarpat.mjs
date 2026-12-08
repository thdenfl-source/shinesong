// 해상 수색 패턴(js/55-sar-pattern.js) — ES 확대 사각형 · PS 평행 탐색 · VS 섹터 · 야간 조건 · 비행계획에 깔기 · 도구 메뉴 · 지도 미리보기
export const name = '해상 수색 패턴';

export async function run(page, t) {
  const r = await page.evaluate(async () => {
    const o = {};
    clearFP(); S.lat = 35.0; S.lon = 129.5; S.hdg = 0;
    Object.assign(spat, { datum: 'ppos', trk: null, cond: 'day', S: 1, n: 8, L: 6, R: 2, spd: 90, alt: 500 });
    // ES — 1 · 1 · 2 · 2 · 3 · 3 · 4 · 4 (오른쪽 90°) → 20NM · 끝점은 기준점 남서 2√2NM
    spat.type = 'ES'; let b = spatBuild();
    const end = b.pts[b.pts.length - 1];
    o.es = { n: b.pts.length, len: +b.len.toFixed(2), min: Math.round(b.min), endD: +distance(S.lat, S.lon, end.lat, end.lon).toFixed(2), endB: Math.round(bearing(S.lat, S.lon, end.lat, end.lon)),
      leg1: Math.round(bearing(b.pts[0].lat, b.pts[0].lon, b.pts[1].lat, b.pts[1].lon)), leg2: Math.round(bearing(b.pts[1].lat, b.pts[1].lon, b.pts[2].lat, b.pts[2].lon)) };
    // PS — 다리 넷 6NM · 간격 1NM 셋 → 27NM
    Object.assign(spat, { type: 'PS', n: 4 }); b = spatBuild(); o.ps = { n: b.pts.length, len: +b.len.toFixed(2), area: +b.area.toFixed(1) };
    // VS — R 2NM · 다리 R R 2R R 2R R R → 18NM · 기준점으로 돌아온다
    spat.type = 'VS'; b = spatBuild(); const ve = b.pts[b.pts.length - 1];
    o.vs = { n: b.pts.length, len: +b.len.toFixed(2), back: +distance(S.lat, S.lon, ve.lat, ve.lon).toFixed(3),
      thru: b.pts.filter(p => distance(S.lat, S.lon, p.lat, p.lon) < 0.01).length };
    // 야간 탐조등 — 간격 0.3NM · 300ft · 60kt
    spatSet('cond', 'light'); o.light = [spat.S, spat.alt, spat.spd].join(',');
    // 첫 침로를 자북으로 넣으면 참으로 바꿔 쓴다
    spatSet('type', 'ES'); spatSet('trk', '90'); o.trkT = Math.round(_spatTrk()); o.trkWant = Math.round(toTrue(90)); spatSet('trk', '');
    // 기준점 — 요구조자
    sarPlaceAhead(); spatSet('datum', 'sar'); o.datumSar = spatDatum().name === '요구조자' && Math.abs(spatDatum().lat - sar.lat) < 1e-9; spatSet('datum', 'ppos');
    // 깔기
    spatSet('cond', 'day'); spat.n = 6; const n = spatApply();
    o.apply = { n, wps: S.wps.length, id0: S.wps[0].ident, idL: S.wps[S.wps.length - 1].ident, alt: selAlt, awp: S.awp };
    // 창 · 도구 메뉴 · 미리보기
    o.tool = TOOLS.some(x => x[1] === 'toggleSarPattern');
    toggleSarPattern(); const w = document.getElementById('spat-wrap');
    o.ui = w.style.display === 'flex' && w.querySelectorAll('[data-spatb^="type:"]').length === 3 && w.querySelectorAll('[data-spatb^="cond:"]').length === 4 && /NM/.test(w.querySelector('.spat-sum').textContent);
    o.prev = !!_spatLayer && leafMap.hasLayer(_spatLayer);
    w.querySelector('[data-spatb="type:PS"]').click(); o.uiPs = spat.type === 'PS' && w.querySelector('[data-spatb="type:PS"]').classList.contains('on');
    w.querySelector('[data-spatb="x"]').click(); o.closed = w.style.display === 'none' && !_spatLayer;
    clearFP(); if (sar.on) sarToggleOn(); spat.type = 'ES';
    return o;
  });
  t.ok(r.es.n === 9 && Math.abs(r.es.len - 20) < 0.05 && r.es.leg1 === 0 && r.es.leg2 === 90, `ES — 다리 8 · ${r.es.len}NM · 첫 다리 ${r.es.leg1}° → 오른쪽 ${r.es.leg2}°`);
  t.ok(Math.abs(r.es.endD - 2.83) < 0.05 && Math.abs(r.es.endB - 225) <= 1 && r.es.min === 13, `ES 끝점 — 기준점 ${r.es.endB}° ${r.es.endD}NM · 90kt 로 ${r.es.min}분`);
  t.ok(r.ps.n === 8 && Math.abs(r.ps.len - 27) < 0.05 && Math.abs(r.ps.area - 27) < 0.1, `PS — 지점 ${r.ps.n} · ${r.ps.len}NM · 면적 ${r.ps.area}NM²`);
  t.ok(r.vs.n === 8 && Math.abs(r.vs.len - 18) < 0.05 && r.vs.back < 0.01 && r.vs.thru >= 2, `VS — ${r.vs.len}NM · 기준점으로 돌아온다(${r.vs.back}NM · 지나는 횟수 ${r.vs.thru})`);
  t.eq(r.light, '0.3,300,60', '야간 탐조등 조건 — 간격 0.3NM · 300ft · 60kt');
  t.ok(r.trkT === r.trkWant, `첫 침로 자북 090 → 참 ${r.trkT}°`);
  t.ok(r.datumSar, '기준점을 요구조자 자리로');
  t.ok(r.apply.n === 7 && r.apply.wps === 7 && r.apply.id0 === 'ES00' && r.apply.idL === 'ES06' && r.apply.alt === 500 && r.apply.awp === 0, `비행계획에 깔기 — ${r.apply.id0}…${r.apply.idL} · 고도 ${r.apply.alt}ft`);
  t.ok(r.tool && r.ui && r.prev && r.uiPs && r.closed, '도구 메뉴 🔎 수색 패턴 — 창 · 지도 미리보기 · 패턴 고르기 · 닫으면 미리보기도 지운다');

  // ── 단순화 10 — 꼭짓점 셈은 sarPatVerts 하나(CN-235 FMS 수색 패턴과 함께 · cn235 검사) · 예전 셈과 같은 값 ──
  //   그리고 흰수리에서는 CN-235 투하 파일(57-cn-drop.js · 11KB)을 읽지 않는다 — 그 100ms 박자 · 꾸밈 · 도구 메뉴도 없다
  const V = await page.evaluate(() => {
    const o = {}, keep = { ...spat }, s0 = { lat: S.lat, lon: S.lon, hdg: S.hdg };
    S.lat = 35.1; S.lon = 129.4; S.hdg = 37;
    // 예전 셈(단순화 10 앞의 spatBuild 그대로)
    const at = (p, b, nm) => { const [la, lo] = destPoint(p.lat, p.lon, normA(b), nm); return { lat: la, lon: lo }; };
    const old = (type, T, Sp, n, L, R) => {
      const pts = [{ lat: S.lat, lon: S.lon }]; let p = pts[0];
      if (type === 'ES') { for (let i = 0; i < n; i++) { p = at(p, T + 90 * i, Sp * (Math.floor(i / 2) + 1)); pts.push(p); } }
      else if (type === 'PS') { for (let i = 0; i < n; i++) { p = at(p, i % 2 ? T + 180 : T, L); pts.push(p); if (i < n - 1) { p = at(p, T + 90, Sp); pts.push(p); } } }
      else [1, 1, 2, 1, 2, 1, 1].forEach((k, i) => { p = at(p, T + 120 * i, R * k); pts.push(p); });
      return pts;
    };
    const calls = [], v0 = window.sarPatVerts; window.sarPatVerts = (...a) => { calls.push(a[0]); return v0(...a); };
    const same = (a, b) => a.length === b.length && a.every((p, i) => p.lat === b[i].lat && p.lon === b[i].lon);
    o.eq = [['ES', 1, 8], ['ES', 0.3, 13], ['PS', 1, 6], ['PS', 0.6, 3], ['VS', 1, 8]].map(([type, Sp, n]) => {
      Object.assign(spat, { type, datum: 'ppos', trk: null, S: Sp, n, L: 5.5, R: 1.7 });
      return same(spatBuild().pts, old(type, 37, Sp, n, 5.5, 1.7));
    }).join(',');
    window.sarPatVerts = v0; o.calls = calls.join(',');
    Object.assign(spat, keep); Object.assign(S, s0);
    const ld = acLoadInfo().find(x => /57-cn-drop/.test(x.src));
    o.noDrop = !!ld && ld.ac === 'cn235' && ld.st === 'skip' && typeof dropTick === 'undefined' && typeof dropStep === 'undefined' && !TOOLS.some(x => x[1] === 'toggleDrop')
      && !schedStats().list.some(x => x.name === 'dropTick') && !/drop-cue/.test(document.getElementById('app-style').textContent);
    return o;
  });
  t.eq(V.eq, 'true,true,true,true,true', '수색 패턴 꼭짓점 — 하나로 모은 셈(sarPatVerts)이 예전 ES · PS · VS 와 똑같은 점을 낸다');
  t.eq(V.calls, 'ES,ES,PS,PS,VS', '헬기 수색 패턴 창은 sarPatVerts 로 셈한다(CN-235 FMS 도 같은 함수 — cn235 검사)');
  t.ok(V.noDrop, '흰수리 — CN-235 투하 파일을 읽지 않는다(100ms 박자 · 꾸밈 · 도구 메뉴 없음)');
  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
