// ATC 관제석(41-atc.js) — ASR · PAR(활공로 · 중심선 · GCA 문구) · 관제 지시 · 👥 TEAM WORK 기체 관제(다른 기기의 기체는 TEAM 하나에서)
export const name = 'ATC 관제석';

export async function run(page, t) {
  const A = await page.evaluate(async () => {
    const o = {}, keep = { lat: S.lat, lon: S.lon, alt: S.alt, hdg: S.hdg, spd: S.spd, vs: S.vs }, w = ms => new Promise(r => setTimeout(r, ms));
    selectPanel('right', 'atc'); await w(300);
    const wrap = document.getElementById('atc-wrap');
    o.shown = !wrap.classList.contains('page-hidden') && !!wrap.querySelector('#atc-root') && atc.shown;
    o.apts = atcAirports().length; atc.apt = 'RKPK'; atc.rwy = '36L'; atc.own = true; atcPanelSync(true);
    const E = atcRwy(); o.rwy = E && E.id; o.hdg = E && Math.round(E.hdg);
    // 접지점 뒤 5NM · 3° 활공로 · 중심선 위
    const back = (E.hdg + 180) % 360; const [la, lo] = destPoint(E.td.lat, E.td.lon, back, 5);
    S.lat = la; S.lon = lo; S.alt = E.elev + 5 * 6076 * Math.tan(3 * Math.PI / 180); S.hdg = E.hdg; S.spd = 90; S.vs = -480;
    const own = atcTarget('OWN'); let P = atcPar(own);
    o.on = { R: P.R, inCov: P.inCov, el: P.elevTxt, az: P.azTxt, corr: P.corr };
    o.talkOn = atcTalk(own);
    // 왼쪽으로 0.1NM · 높이 +150ft → slightly 가 아니라 left · above, 오른쪽으로 돌라고
    const [l2, o2] = destPoint(S.lat, S.lon, (E.hdg + 270) % 360, 0.1); S.lat = l2; S.lon = o2; S.alt += 150;
    P = atcPar(atcTarget('OWN')); o.off = { el: P.elevTxt, az: P.azTxt, corr: P.corr }; o.talkOff = atcTalk(atcTarget('OWN'));
    // 너무 낮게 · 가까이
    const [l3, o3] = destPoint(E.td.lat, E.td.lon, back, 1.5); S.lat = l3; S.lon = o3; S.alt = E.elev + 100;
    o.low = atcTalk(atcTarget('OWN'));
    // 시단 기준 3° — 시단에서 4NM · 표고 + 4NM × tan3° 면 활공로 위 / 45° NAV — 0.6NM 벗어나면 45° · 0.1NM 이면 10°
    o.thrRef = Math.abs(E.td.lat - E.thr.lat) < 1e-9 && Math.abs(E.td.lon - E.thr.lon) < 1e-9;
    { const [a, b] = destPoint(E.thr.lat, E.thr.lon, back, 4); S.lat = a; S.lon = b; S.alt = E.elev + 4 * 6076.1 * Math.tan(3 * Math.PI / 180); o.thr4 = atcPar(atcTarget('OWN')).elevTxt; }
    { const [a, b] = destPoint(E.thr.lat, E.thr.lon, back, 6); const [c, d] = destPoint(a, b, (E.hdg + 270) % 360, 0.6); S.lat = c; S.lon = d; S.alt = E.elev + 6 * 6076.1 * Math.tan(3 * Math.PI / 180); const q = atcPar(atcTarget('OWN')); o.int45 = q.corr; }
    { const [a, b] = destPoint(E.thr.lat, E.thr.lon, back, 6); const [c, d] = destPoint(a, b, (E.hdg + 90) % 360, 0.1); S.lat = c; S.lon = d; const q = atcPar(atcTarget('OWN')); o.int10 = q.corr; }
    // 범위 밖(활주로 반대쪽)
    const [l4, o4] = destPoint(E.td.lat, E.td.lon, E.hdg, 4); S.lat = l4; S.lon = o4; S.alt = 2000; o.out = atcPar(atcTarget('OWN')).inCov === false && atcTalk(atcTarget('OWN')) === null;
    // 지시 — 내 기체면 이 기기에서 읽는다
    const said = [], sp = window.speak; window.speak = x => { said.push(x); return true; };
    atc.sel = 'OWN'; atcPanelSync(true);
    const R = document.getElementById('atc-root');
    R.querySelector('[data-atcv="ihdg"]').value = '270'; R.querySelector('[data-at="say:hdg"]').click();
    R.querySelector('[data-atcv="ialt"]').value = '3000'; R.querySelector('[data-at="say:alt"]').click();
    R.querySelector('[data-at="say:contact"]').click();
    o.said = said.slice(); o.log = atc.log.length >= 3;
    o.autoS = ATC_AUTO_S;
    atc.auto = false; atcPanelSync(true); R.querySelector('.atc-auto').click(); o.autoOn = atc.auto === true && /자동 유도 끄기/.test(R.querySelector('.atc-auto').textContent);
    R.querySelector('.atc-auto').click(); o.autoOff = atc.auto === false;
    window.speak = sp;
    // 그리기 — ASR · PAR 둘 다
    atc.view = 'both'; _atcDraw(); const cv = R.querySelector('.atc-asr'), cp = R.querySelector('.atc-par');
    const lit = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 1; i < d.length; i += 16) if (d[i] > 120) n++; return n; };
    o.asr = cv.width > 50 && lit(cv) > 20; o.par = cp.width > 50 && lit(cp) > 20;
    o.tabs = document.querySelectorAll('.page-tab.atc-tab').length >= 3 && TOOLS.some(([, f]) => f === 'openAtc');
    // 박자(단순화 8) — 그리기는 창이 보일 때만 frameOn('atcDraw') · 지난 자리 · 자동 유도는 0.5초 박자 하나
    const fr = () => frameStats().list.some(x => x.name === 'atcDraw' && x.hz === 4);
    const dn = () => (_frame.list.get('atcDraw') || { n: -1 }).n, n0 = dn(), t0 = performance.now();
    while (dn() < n0 + 2 && performance.now() - t0 < 5000) await new Promise(r => requestAnimationFrame(r));   // 그림 박자가 두 번 돌 때까지
    o.drawOn = fr() && dn() >= n0 + 2;
    const st = schedStats().list; o.sched = st.filter(x => x.name === 'atcTick').map(x => x.ms).join(',') + '|' + st.filter(x => /atc\.shown|_atcDraw/.test(x.name)).length;
    Object.assign(S, keep); selectPanel('right', 'map');
    o.drawOff = !atc.shown && !fr();
    return o;
  });
  t.ok(A.shown && A.apts >= 5, `창 위 ATC 탭 — 관제석이 뜬다(활주로 자료가 있는 공항 ${A.apts}곳)`);
  t.ok(A.rwy === '36L' && Math.abs(((A.hdg - 360 + 540) % 360) - 180) < 10, `RKPK RWY 36L — 접근 방향 ${A.hdg}°(진방위)`);
  t.ok(Math.abs(A.on.R - 5) < 0.05 && A.on.inCov && A.on.el === 'on glidepath' && A.on.az === 'on course' && A.on.corr === 0 && /5 miles from touchdown, on course, on glidepath/.test(A.talkOn),
    `PAR — 5NM 활공로 · 중심선 위: “${A.talkOn}”`);
  t.ok(/left of course/.test(A.off.az) && /above glidepath/.test(A.off.el) && A.off.corr > 0 && /turn right heading/.test(A.talkOff), `벗어나면 — “${A.talkOff}”`);
  t.ok(A.thrRef && A.thr4 === 'on glidepath' && A.int45 === 45 && A.int10 === -10, `활공로는 활주로 표고 · 시단에서 3° (4NM ${A.thr4}) · 45° NAV — 왼쪽 0.6NM 이면 오른쪽 ${A.int45}° · 오른쪽 0.1NM 이면 ${A.int10}°`);
  t.ok(/below glidepath/.test(A.low) && /missed approach/.test(A.low) && A.out, `너무 낮으면 복행 권고 · 범위 밖은 문구 없음 (“${A.low}”)`);
  t.ok(A.said.some(x => /turn left heading 2 7 0|turn right heading 2 7 0/.test(x)) && A.said.some(x => /and maintain 3000 feet/.test(x)) && A.said.some(x => /radar contact/.test(x)) && A.log,
    `관제 지시 — 내 기체면 읽어 준다(${A.said.length}개) · 교신 기록`);
  t.ok(A.autoOn && A.autoOff && A.autoS === 15, `자동 PAR 유도 — 단추로 켜고 끈다 · ${A.autoS}초마다`);
  t.ok(A.drawOn && A.drawOff && A.sched === '500|0', `관제 박자 — 그리기는 창이 보일 때만(초당 4번 · 닫으면 멈춤) · 나머지는 0.5초 박자 하나 (${A.sched})`);
  t.ok(A.asr && A.par && A.tabs, 'ASR · PAR 화면을 그린다 · 탭 · 🧰 도구');

  // ── 멀티 관제 — 다른 기기의 기체는 👥 TEAM WORK 하나에서 온다(단순화 4 — 예전 ✈ 협동 비행 방의 따로 된 분기는 없다) ──
  //   ATC 창 위 👥 TEAM 단추 → TEAM 창(관제사로 골라 둔 채 · 🌐 같은 하늘 칸) · 관제사로 방에 들면 제 기체는 빼고 ·
  //   🌐 같은 하늘의 다른 팀 기체가 표적 · 지도(콜사인 · 수색 항로) · 지시는 같은 하늘로 가고 WILCO 가 돌아온다
  //   (두 창이 실제로 주고받는 것은 'TEAM WORK' · 'TEAM WORK · 같은 하늘' 묶음 — 여기서는 받은 글을 바로 넣는다)
  const M = await page.evaluate(async () => {
    const o = {}, role0 = team.role;
    window.__pubs = []; window._teamLinkFactory = () => ({ ready: true, pub(tp, x) { window.__pubs.push({ tp, x }); }, sub() {}, unsub() {}, close() {} });
    selectPanel('right', 'atc'); atc.apt = 'RKPK'; atc.rwy = '36L'; atc.own = true; atcPanelSync(true);
    const btn = document.querySelector('#atc-root [data-at="team:1"]'); o.btn = btn ? btn.textContent : '';
    btn.click();
    const w = document.getElementById('team-wrap');
    o.open = w.style.display === 'flex' && team.role === 'atc' && !!w.querySelector('.set-row.tm-focus [data-tmv="rsky"]:checked') && !!w.querySelector('[data-tm="role:atc"].on');
    toggleTeam(false);
    await teamCreate('ATC 검사', '', { sky: true });
    o.noOwn = !atcTargets().some(x => x.kind === 'own');   // 관제사 기기는 제 기체를 표적으로 두지 않는다
    const E = atcRwy(), [la, lo] = destPoint(E.td.lat, E.td.lon, (E.hdg + 180) % 360, 6);
    _tmSkyRx(JSON.stringify({ v: 1, id: 'peer0001', k: 'pos', rid: 'rpeerroom1', rn: '다른 팀', cs: 'Shine two', ac: 's92', lat: la, lon: lo, alt: 2500, hdg: E.hdg, spd: 90, vs: 0, bnk: 0, pit: 0, run: true,
      wps: [[la, lo], [E.td.lat, E.td.lon]] }));
    const tg = atcTargets().find(x => x.cs === 'Shine two') || {};
    o.tg = { kind: tg.kind, sky: tg.sky, peer: tg.peer };
    atcPanelSync(true);
    o.side = /🌐 다른 팀/.test(document.querySelector('#atc-root .atc-list').textContent) && /관제사 · 조종사 0명 · 🌐 다른 팀 1대/.test(document.querySelector('#atc-root .atc-h').textContent);
    o.top = document.querySelector('#atc-root [data-at="team:1"]').textContent;
    trafficMapSync();
    const mk = [..._tfcMk.values()].find(m => /Shine two/.test(m._h || ''));
    o.map = !!mk && !!mk._rt && mk._rt.getLatLngs().length === 2;
    atc.sel = tg.id; atcSend(tg, atcPhrase('alt', tg, { alt: 3000 }));
    const sent = window.__pubs.map(p => p.tp === 'shinesong/teamwork/v1/sky' ? JSON.parse(p.x) : null).find(m => m && m.k === 'atc');
    o.sent = !!sent && sent.to === 'peer0001' && /maintain 3000 feet/.test(sent.text) && sent.from === 'RKPK APP';
    _tmSkyRx(JSON.stringify({ v: 1, id: 'peer0001', k: 'atcr', rid: 'rpeerroom1', to: team.id, cs: 'Shine two', text: 'WILCO' }));
    o.back = atc.log.some(l => l.dir === '◀' && l.txt === 'Shine two: WILCO');
    teamLeave();
    o.left = !traffic.some(x => x.mode === 'sky') && !atcTargets().some(x => x.cs === 'Shine two');
    team.role = role0; delete window._teamLinkFactory; selectPanel('right', 'map');
    return o;
  });
  t.ok(/TEAM/.test(M.btn) && M.open, `ATC 창 위 '${M.btn}' → 👥 TEAM 창 — 관제사로 골라 둔 채 · 🌐 같은 하늘 칸`);
  t.ok(M.noOwn && M.tg.kind === 'team' && M.tg.sky && M.side && /관제 중/.test(M.top), `관제사로 방에 — 제 기체는 빼고 같은 하늘의 다른 팀 기체가 표적(${M.tg.kind} · 🌐) · 머리글 · 단추 '${M.top}'`);
  t.ok(M.map, '그 기체가 2D 지도에 콜사인 · 수색 항로(점선)로 보인다');
  t.ok(M.sent && M.back && M.left, `지시는 TEAM(같은 하늘)으로 그 기체에 가고 · WILCO 가 교신 기록에 돌아온다 · 방을 나오면 표적도 빠진다 (${M.sent} ${M.back} ${M.left})`);
  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.eq(errs.length, 0, `페이지 오류 없음${errs.length ? ' — ' + errs[0] : ''}`);
}
