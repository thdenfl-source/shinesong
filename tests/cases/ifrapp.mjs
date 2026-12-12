// AIP 계기 접근 절차(js/data/ifr-approaches.js) — 자료가 IFR_DB 로 들어가고, 고르면 비행계획에 고도 제약까지 들어가는가
//   자료는 사람이(그리고 셈으로) AIP 차트에서 옮겼다. 여기서 숫자로 본다:
//   ① 공항마다 접근 절차가 IFR_DB 에 붙었다(개수는 자료에서 센다) ② 끝점이 그 활주로 시단 ③ 최종 진입이 활주로 방향
//   ④ 모든 점이 공항 가까이 ⑤ 포항경주 RNP Y RWY 10 을 고르면 IAF 고도 제약(5000 이상)이 VNAV 제약으로 들어간다
export const name = 'AIP 접근 절차';

// 차트에 최종 코스가 활주로와 비스듬하다고(offset) 적힌 것 — 그 각도까지는 맞는 것으로 본다
//   군산 RNP RWY 36(341°M 진입 · 약 14°) · 서울 RNP RWY 19(차트 주 5 'offset 6.29°' · 활주로 자료와 7.8°)
const OFFSET = { 'RKJK RNP RWY 36': 16, 'RKSM RNP RWY 19': 9 };

export async function run(page, t) {
  const r = await page.evaluate((OFFSET) => {
    const NM = (a, b, c, d) => distance(a, b, c, d);
    const out = { apts: [], bad: [], align: [], far: [], n: 0, nCalc: 0, merged: true };
    for (const [icao, L] of Object.entries(IFR_APP_AIP)) {
      const db = IFR_DB[icao], apt = AIRPORTS.find(a => a.ident === icao);
      const got = (db && db.approaches || []).filter(a => a.aip);
      out.apts.push(`${icao}:${got.length}`);
      if (got.length !== L.length) out.merged = false;
      const rw = (RUNWAYS.find(x => x.apt === icao) || {}).rwys || [];
      const thr = id => { for (const w of rw) { const [e1, e2] = w.id.split('/'); if (e1 === id) return w.a; if (e2 === id) return w.b; } return null; };
      const opp = id => { for (const w of rw) { const [e1, e2] = w.id.split('/'); if (e1 === id) return w.b; if (e2 === id) return w.a; } return null; };
      got.forEach(a => {
        out.n++;
        const w = a.wps, last = w[w.length - 1], m = /RWY (\d{2}[LRC]?)/.exec(a.name), circ = /-[A-Z]\b/.test(a.name);
        w.forEach(p => { if (!apt || NM(apt.lat, apt.lon, p.lat, p.lon) > 45) out.far.push(`${icao} ${a.name} ${p.ident}`); });
        if (circ || !m) return;
        if (last.ident !== 'RW' + m[1]) { out.bad.push(`${icao} ${a.name}: 끝 ${last.ident}`); return; }
        const T = thr(m[1]), O = opp(m[1]);
        if (!T) return;
        if (NM(T[0], T[1], last.lat, last.lon) > 0.8) out.bad.push(`${icao} ${a.name}: 시단과 ${NM(T[0], T[1], last.lat, last.lon).toFixed(2)}NM`);
        // 최종 진입 — 시단에서 1NM 넘게 떨어진 마지막 점 → 시단 vs 활주로 방향(VOR · TACAN 은 비스듬할 수 있다)
        const f = [...w].reverse().find(p => NM(p.lat, p.lon, last.lat, last.lon) > 1);
        if (!f) return;
        const d = Math.abs(((bearing(f.lat, f.lon, last.lat, last.lon) - bearing(T[0], T[1], O[0], O[1])) + 540) % 360 - 180);
        if (d > (OFFSET[`${icao} ${a.name}`] || (/^(VOR|TACAN|NDB)/.test(a.name) ? 30 : 6))) out.align.push(`${icao} ${a.name} ${d.toFixed(1)}°`);
      });
    }
    return out;
  }, OFFSET);
  t.ok(r.n > 0 && r.merged, `AIP 접근 절차가 IFR_DB 에 붙는다 — ${r.n}개 (${r.apts.join(' ')})`);
  t.eq(r.bad.length, 0, `끝점이 그 활주로 시단이다${r.bad.length ? ' — ' + r.bad.slice(0, 4).join(' / ') : ''}`);
  t.eq(r.align.length, 0, `최종 진입이 활주로 방향과 맞다${r.align.length ? ' — ' + r.align.slice(0, 4).join(' / ') : ''}`);
  t.eq(r.far.length, 0, `모든 점이 공항 45NM 안${r.far.length ? ' — ' + r.far.slice(0, 4).join(' / ') : ''}`);

  // ── 포항경주 — 고르면 비행계획에 IAF 부터 시단까지 · 고도 제약은 VNAV 제약으로(VNAV 를 켜지는 않는다) ──
  const th = await page.evaluate(() => {
    S.wps = []; vnavActive = false;
    fpIfrPhase = 'app'; fpGo('IFR');
    document.getElementById('app-icao').value = 'RKTH';
    loadApproaches();
    const sel = document.getElementById('app-proc');
    const names = [...sel.options].map(o => o.textContent);
    sel.value = String(names.indexOf('RNP Y RWY 10'));
    addAppWps();
    const w = S.wps.filter(x => x.phase === 'APP');
    return { names, ids: w.map(x => x.ident), iaf: w[0] && { alt: w[0].vnavAlt, con: w[0].vnavCon }, last: w.length && w[w.length - 1].ident,
             vnav: vnavActive, fix: !!IFR_FIXES.KADIL };
  });
  t.ok(th.names.length >= 4 && th.names.includes('RNP Y RWY 10'), `포항경주 접근 절차 목록 (${th.names.join(' · ')})`);
  t.ok(th.ids[0] === 'IGASA' && th.last === 'RW10', `RNP Y RWY 10 — IGASA 에서 RW10 까지 (${th.ids.join('→')})`);
  t.ok(th.iaf && th.iaf.alt === 5000 && th.iaf.con === 'ABOVE' && !th.vnav,
    `IAF 고도 제약 5000 이상이 VNAV 제약으로 들어간다 (${th.iaf && th.iaf.alt} ${th.iaf && th.iaf.con} · VNAV ${th.vnav ? 'ON' : 'OFF'})`);
  t.ok(th.fix, '접근 픽스(KADIL)를 이름으로 찾을 수 있다(IFR_FIXES)');

  // ── SID — 활주로 칸은 '/' 로만 나눈다(RWY 필터) · 포항경주 RNAV · 재래식 SID 를 고르면 경유점이 모두 좌표와 함께 들어간다 ──
  const sid = await page.evaluate(() => {
    const badRwy = [];
    for (const [icao, a] of Object.entries(IFR_DB))
      (a.sids || []).forEach(s => { if (!String(s.rwy || '').split('/').every(r => /^\d{2}[LRC]?$/.test(r.trim()))) badRwy.push(`${icao} ${s.name} '${s.rwy}'`); });
    const pick = name => {
      S.wps = [];
      fpIfrPhase = 'dep'; fpGo('IFR');
      document.getElementById('dep-icao').value = 'RKTH';
      loadSids();
      const L = allSids('RKTH'), i = L.findIndex(x => x.name === name);
      document.getElementById('dep-sid').value = String(i);
      addSidWps();
      const w = S.wps.filter(x => x.phase === 'DEP');
      return { n: i < 0 ? -1 : L[i].wps.length, ids: w.map(x => x.ident), ok: w.every(x => Number.isFinite(x.lat) && Number.isFinite(x.lon)), arc: w.some(x => x.arc) };
    };
    return { badRwy, rnav: pick('RNAV ELAPI 1T'), vor: pick('ELAPI 1E (VOR)'), n: IFR_DB.RKTH.sids.length };
  });
  t.eq(sid.badRwy.length, 0, `SID 활주로 칸이 '/' 로 나뉜다${sid.badRwy.length ? ' — ' + sid.badRwy.slice(0, 3).join(' / ') : ''}`);
  t.ok(sid.rnav.n > 0 && sid.rnav.ids.length === sid.rnav.n + 1 && sid.rnav.ids[0] === 'RKTH' && sid.rnav.ids.at(-1) === 'ELAPI' && sid.rnav.ok,
    `포항경주 RNAV ELAPI 1T — 공항 → ${sid.rnav.ids.slice(1).join('→')} · 모든 점 좌표 있음`);
  t.ok(sid.vor.n > 0 && sid.vor.ids.length === sid.vor.n + 1 && sid.vor.ids.at(-1) === 'ELAPI' && sid.vor.ok && sid.vor.arc,
    `포항경주 ELAPI 1E (VOR) — DME 점 · DME 호를 지나 ELAPI (${sid.vor.ids.join('→')} · SID ${sid.n}개)`);

  // ── 광주 STAR(AIP 코딩 표) · 울진 LOSTO 2S(UJN D5 → HDG 221° → R191 가로채기) ──
  const jj = await page.evaluate(() => {
    const st = IFR_DB.RKJJ.stars, by = n => st.find(x => x.name === n);
    const j502 = st.flatMap(x => x.wps).find(w => w.ident === 'JJ502');
    const los = (IFR_DB.RKTL.sids || []).find(x => x.name === 'LOSTO 2S (VOR)');
    const ujn = ENR_VORS.find(v => v.id === 'UJN'), p2 = los && los.wps[1];
    return {
      n: st.length, names: st.map(x => x.name),
      m1r: by('RNAV MANGI 1R') && by('RNAV MANGI 1R').wps.at(-1).ident,
      m1a: by('RNAV MANGI 1A') && by('RNAV MANGI 1A').wps.at(-1).ident,
      xemix: st.some(x => /XEMIX/.test(x.name) || x.wps.some(w => w.ident === 'XEMIX')),
      noAlt: st.flatMap(x => x.wps.slice(1)).filter(w => !(w.alt > 0 && w.con === 'ABOVE')).map(w => w.ident),
      j502: j502 && [j502.alt, j502.con],
      los: los && { ids: los.wps.map(w => w.ident), d: ujn && p2 ? distance(ujn.lat, ujn.lon, p2.lat, p2.lon) : 0,
                    b: ujn && p2 ? bearing(ujn.lat, ujn.lon, p2.lat, p2.lon) : 0 },
    };
  });
  t.ok(jj.n === 8 && !jj.xemix && jj.m1r === 'LUVOL' && jj.m1a === 'LAVAK',
    `광주 STAR 8개 — MANGI 1A 는 LAVAK · 1R 은 LUVOL 에서 끝나고 XEMIX 는 없다 (${jj.names.join(' · ')})`);
  t.ok(jj.noAlt.length === 0 && jj.j502 && jj.j502[0] === 10000 && jj.j502[1] === 'ABOVE',
    `광주 STAR 고도 제약 — 첫 점 뒤 모두 '이상' 제약 · JJ502 10000 이상${jj.noAlt.length ? ' (빠짐 ' + jj.noAlt.join(',') + ')' : ''}`);
  t.ok(jj.los && !jj.los.ids.includes('UJN') && jj.los.ids.at(-1) === 'LOSTO' && Math.abs(jj.los.d - 7.9) < 0.3 && Math.abs(jj.los.b - 183) < 4,
    `울진 LOSTO 2S — UJN 을 지나지 않고 R191 D7.9 를 거쳐 LOSTO (${jj.los && jj.los.ids.join('→')} · ${jj.los && jj.los.d.toFixed(1)}NM ${jj.los && jj.los.b.toFixed(0)}°T)`);
}
