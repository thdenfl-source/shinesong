// 기능 10 · 11 — 공역 · 항로 자료끼리 대조 · 차트에 ILS 절차 없는 LOC 표지소(apch:false)
export const name = '공역 · 항로 대조 · LOC 절차 없음';

export async function run(page, t) {
  await page.waitForFunction(() => typeof airdataCheck === 'function' && typeof appTuneTargets === 'function' && typeof LOC_STATIONS !== 'undefined' && typeof toggleAdminInfo === 'function', null, { timeout: 30000 });

  // ── 10 — 자료끼리 대조 · 📚 창 줄 ──
  const r = await page.evaluate(() => {
    const a = airdataCheck();
    // 일부러 망가뜨려 잡는지 — 항로에 없는 경유점 · 공역 다각형 점 하나
    const rt = ENR_ROUTES[0], z = AIRSPACE_DB.find(s => Array.isArray(s.poly) && s.poly.length >= 3);
    const keepW = rt.wps; rt.wps = typeof keepW === 'string' ? keepW.replace(' ', ' ZZZZZ9 ') : [keepW[0], { ...keepW[0], n: 'ZZZZZ9' }, ...keepW.slice(1)];
    const keepP = z ? z.poly : null; if (z) z.poly = z.poly.slice(0, 2);
    const b = airdataCheck();
    rt.wps = keepW; if (z) z.poly = keepP;
    toggleAdminInfo(); const w = document.getElementById('adm-wrap');
    const row = [...w.querySelectorAll('.set-row')].find(x => /공역 · 항로 대조/.test(x.textContent));
    const txt = row ? row.textContent : ''; w.style.display = 'none';
    return { routes: a.routes, wps: a.wps, zones: a.zones, bad: a.bad.length, bad2: b.bad.length, unk: b.bad.some(s => /ZZZZZ9/.test(s)), poly: !!z, txt };
  });
  t.ok(r.routes > 0 && r.wps > 0 && r.zones > 0 && r.bad === 0, `자료끼리 대조 — 항로 ${r.routes} · 경유점 ${r.wps} · 공역 ${r.zones} · 어긋남 ${r.bad}`);
  t.ok(r.unk && r.bad2 >= (r.poly ? 2 : 1), `망가뜨리면 잡는다 — 모르는 경유점 · 다각형 점 부족 (${r.bad2}건)`);
  t.ok(/어긋남 없음/.test(r.txt) && /원문/.test(r.txt), `📚 창에 대조 줄 — "${r.txt.slice(0, 60)}"`);

  // ── 11 — 차트에 ILS · LOC 절차가 없는 표지소 ──
  const l = await page.evaluate(() => {
    const off = LOC_STATIONS.filter(L => L.apch === false);
    const mu = appTuneTargets('RKJB', { name: 'RNP RWY 01', wps: [] });
    const pk = appTuneTargets('RKPK', { name: 'RNP RWY 36R', wps: [] });
    const pkL = appTuneTargets('RKPK', { name: 'ILS X RWY 36L', wps: [] });
    const sel = off.find(L => L.apt === 'RKPK');
    const v = sel ? _resolveVor(null, sel.id) : null;
    return { n: off.length, notes: off.every(L => L.apchNote), apts: [...new Set(off.map(L => L.apt))].sort().join(','),
      mu: mu.loc ? mu.loc.id : null, pk: pk.loc ? pk.loc.apch : 'none', pkId: pk.loc && pk.loc.id, pkL: pkL.loc ? pkL.loc.rwy : null, offPk: sel && sel.id, vname: v ? v.name : '' };
  });
  t.ok(l.n >= 5 && l.notes, `apch:false ${l.n}곳 · 모두 까닭(apchNote) — ${l.apts}`);
  t.ok(l.mu === null, `무안(ILS 철회) RNP 01 접근 — LOC 자동 튜닝 없음 (${l.mu})`);
  t.ok(l.pk !== false && l.pkId !== l.offPk && l.pkL === '36L', `김해 36R — 절차 없는 ${l.offPk} 대신 ${l.pkId} · ILS 36L 은 36L`);
  t.ok(/접근 절차 없음/.test(l.vname), `NAV 이름에 '접근 절차 없음' — ${l.vname}`);
}
