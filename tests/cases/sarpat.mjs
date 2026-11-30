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
  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
