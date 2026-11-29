// Garmin GNS 430 페이지 체계(js/47-gns430.js) — Bell 206 하부 콘솔 항공전자 스택
//   페이지 그룹(NAV · WPT · AUX · NRST) · 무빙맵 · NRST → D→ · DIRECT TO 식별부호 · FPL 메뉴 · PROC · OBS · MSG · CDI 감도 · 121.5
export const name = 'GNS 430 페이지';

export async function run(page, t) {
  const u = new URL(page.url()); u.searchParams.set('ac', 'b206');
  await page.goto(u.toString());
  await page.waitForFunction(() => typeof S === 'object' && typeof gnsKey === 'function' && typeof leafMap === 'object', null, { timeout: 20000 });
  await page.getByText('시작하기').click().catch(() => {});
  await page.waitForTimeout(300);
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms));
    const o = {};
    localStorage.removeItem('b206rad'); localStorage.removeItem('gns430');
    selectPanel('right', 'lcon', true); await w(600);
    const host = document.getElementById('b206rad'), scr = () => host.querySelector('[data-b2r="gns"]');
    const txt = () => scr().textContent;
    const ap = AIRPORTS.find(a => a.ident === 'RKSS'); S.lat = ap.lat + 0.2; S.lon = ap.lon; S.hdg = 180; S.spd = 100;
    clearFP();
    b206rAct('gns:ent');                                                   // 데이터베이스 화면 → NAV
    o.def = /DIS/.test(txt()) && /XTK/.test(txt()) && /NAV/.test(host.querySelector('.g4-pg').textContent);
    // 오른쪽 노브 — 안 = 페이지 · 바깥 = 그룹
    b206rKnob('gns2', 'inner', 1); o.map = !!scr().querySelector('canvas[data-gmap]'); await w(300);
    { const c = scr().querySelector('canvas[data-gmap]'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let lit = 0; for (let i = 0; i < d.length; i += 4 * 53) if (d[i] + d[i + 1] + d[i + 2] > 200) lit++; o.mapLit = lit; }
    const r0 = gns4.rng; b206rAct('gns:rngup'); o.rng = gns4.rng === r0 + 1; b206rAct('gns:rngdn');
    b206rKnob('gns2', 'outer', 1); o.wpt = gnsView() === 'WPT:AIRPORT' && /AIRPORT/.test(txt());
    b206rKnob('gns2', 'outer', 1); o.aux = gnsView() === 'AUX:TRIP PLANNING';
    b206rKnob('gns2', 'outer', 1); o.nrst = gnsView() === 'NRST:NEAREST AIRPORT' && /RKSS/.test(txt());
    // NRST 커서 → 첫 줄(가장 가까운 비행장) → D→ → ENT
    b206rAct('gns:crsr'); const near = gnsNearest('APT')[0];
    b206rAct('gns:dto'); o.dtoPre = gns4.ovl === 'DTO' && /DIRECT TO/.test(txt()) && txt().includes(near.id);
    b206rAct('gns:ent'); o.dto = S.wps[S.awp] && S.wps[S.awp].ident === near.id && S.fwp === -1 && gns4.ovl === null;
    o.msgNew = gns4.msgNew && /DIRECT TO/.test(gns4.msgs[0].t);
    // D→ 식별부호 — 작은 노브로 글자, 큰 노브로 자리(앞글자로 찾아 채운다)
    b206rAct('gns:dto'); b206rKnob('gns2', 'inner', 1); b206rKnob('gns2', 'inner', -1);   // 첫 돌림에 칸이 비워진다
    for (const ch of 'RKPK') { b206rKnob('gns2', 'inner', GNS_CHARS.indexOf(ch)); b206rKnob('gns2', 'outer', 1); }
    o.cand = (_gnsDtoCand() || {}).id; b206rAct('gns:ent'); o.dto2 = S.wps[S.awp].ident === 'RKPK';
    // 자판으로도 — RKSI
    b206rAct('gns:dto'); for (const k of ['R', 'K', 'S', 'I']) window.dispatchEvent(new KeyboardEvent('keydown', { key: k })); o.kb = (_gnsDtoCand() || {}).id;
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); o.kbDto = S.wps[S.awp].ident === 'RKSI';
    // FPL — 목록 · MENU 의 Delete Flight Plan
    b206rAct('gns:fpl'); o.fpl = /ACTIVE FLIGHT PLAN/.test(txt()) && /RKPK/.test(txt());
    b206rAct('gns:menu'); o.menu = /Delete Flight Plan/.test(txt()); gns4.mrow = 2; b206rAct('gns:ent'); o.del = S.wps.length === 0 && gns4.ovl === 'FPL';
    b206rAct('gns:fpl');
    // PROC — 김해 접근 절차를 불러오고 Vector-To-Final
    const pk = AIRPORTS.find(a => a.ident === 'RKPK'); S.lat = pk.lat + 0.3; S.lon = pk.lon;
    pushWP({ ident: 'RKPK', lat: pk.lat, lon: pk.lon });
    b206rAct('gns:proc'); o.proc = /Select Approach/.test(txt()); gns4.mrow = 2; b206rAct('gns:ent');
    o.sub = gns4.sub && gns4.sub.apt === 'RKPK' && gns4.sub.items.length > 0 && !!gns4.sub.items[0].f;
    b206rAct('gns:ent'); o.app = _gnsAppIdx().length >= 2 && gns4.ovl === null;
    b206rAct('gns:proc'); gns4.mrow = 0; b206rAct('gns:ent');
    { const a = _gnsAppIdx(), faf = a[a.length - 2]; o.vtf = S.awp === faf && (S.fwp === faf - 1 || Number.isFinite(S.wps[faf].inCrs)); }
    // OBS — 자동 ⇄ OBS · 상태 줄
    const ob0 = obsOn; b206rAct('gns:obs'); o.obs = obsOn !== ob0 && (obsOn ? /OBS/.test(host.querySelector('.g4-st').textContent) : true); if (obsOn !== ob0) b206rAct('gns:obs');
    // MSG — 보면 깜박임이 멎는다
    b206rAct('gns:msg'); o.msg = gns4.ovl === 'MSG' && !gns4.msgNew && /LOADED|VECTORS/.test(txt()); b206rAct('gns:msg');
    // AUX SETUP — CDI 감도 1.0 을 고르면 ENR 에서도 1.0
    gns4.g = 2; gns4.p = 2; gns4.crsr = false; b206rAct('gns:crsr'); b206rKnob('gns2', 'inner', 2); o.sel = gns4.cdiSel;
    clearFP(); S.wps = [{ ident: 'A', lat: S.lat + 1, lon: S.lon }]; S.awp = 0; o.capped = gnsCdiScale().fs; gns4.cdiSel = 'AUTO'; o.auto = gnsCdiScale().fs;
    clearFP(); b206rAct('gns:crsr');
    // NAV/COM — 목적지 비행장 주파수를 COM 예비로
    gns4.g = 0; gns4.p = 2; pushWP({ ident: 'RKPK', lat: pk.lat, lon: pk.lon }); b206rRender();
    const nc = _gnsNavCom(); o.ncRows = nc.rows.length;
    if (nc.rows.length) { b206rAct('gns:crsr'); const row = nc.rows.findIndex(x => x.com); gns4.row = Math.max(0, row); b206rAct('gns:ent'); o.ncSet = Math.abs(b206r.gns.com[1] - nc.rows[gns4.row].f) < 0.001; b206rAct('gns:crsr'); }
    // C↔ 2초 누르기 = 121.500 · CLR 1초 누르기 = DEFAULT NAV
    _gnsDown = { a: 'gns:cflip', t: performance.now() - 2100 }; b206rAct('gns:cflip'); o.emg = b206r.gns.com[0] === 121.5;
    gns4.g = 3; gns4.p = 1; _gnsDown = { a: 'gns:clr', t: performance.now() - 1200 }; b206rAct('gns:clr'); o.clrHold = gnsView() === 'NAV:DEFAULT NAV';
    _gnsDown = null; clearFP(); gns4.msgs = []; gns4.msgNew = false;
    selectPanel('right', 'map', true);
    return o;
  });
  t.ok(r.def, 'DEFAULT NAV — DIS · XTK · 아래 줄 페이지 표시(NAV ■□□)');
  t.ok(r.map && r.mapLit > 8 && r.rng, `작은 노브 → MAP 무빙맵(${r.mapLit}) · RNG ▲▼ 축척`);
  t.ok(r.wpt && r.aux && r.nrst, '큰 노브 → WPT · AUX · NRST 그룹 · 가까운 비행장 목록');
  t.ok(r.dtoPre && r.dto && r.msgNew, 'NRST 커서 줄 → D→ 가 미리 채운다 → ENT 로 곧장(현 위치에서 · 알림 MSG)');
  t.ok(r.cand === 'RKPK' && r.dto2 && r.kb === 'RKSI' && r.kbDto, `DIRECT TO 식별부호 — 노브로 RKPK · 자판으로 RKSI (${r.cand} · ${r.kb})`);
  t.ok(r.fpl && r.menu && r.del, 'FPL — 비행계획 목록 · MENU Delete Flight Plan');
  t.ok(r.proc && r.sub && r.app && r.vtf, 'PROC — Select Approach(김해) 불러오기 · Activate Vector-To-Final 은 FAF 를 최종 코스로');
  t.ok(r.obs && r.msg, 'OBS 자동 ⇄ OBS · MSG 목록을 보면 깜박임이 멎는다');
  t.ok(r.sel === '1.0' && r.capped === 1 && r.auto === 5, `AUX SETUP CDI 감도 — 1.0 고르면 ENR 에서도 ${r.capped} · AUTO 는 ENR ${r.auto}NM`);
  t.ok(r.ncRows > 0 && r.ncSet, `NAV/COM — 김해 주파수 ${r.ncRows}개 · ENT 로 COM 예비에`);
  t.ok(r.emg && r.clrHold, 'C↔ 2초 = 121.500 · CLR 1초 = DEFAULT NAV');
  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
