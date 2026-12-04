// 묶음 3 — S-92 계통 · SAR(63-s92.js · 63b-s92con.js · 63d-s92du.js · 63e-s92mfd.js)
//   12 NPX — 두 FCP 사이 칸을 장착판 두 장으로 채우고 NPX 는 위 판 안에 · 13 밤 — 조명 노브대로 콘솔 · DU 가 어두워진다
//   14 계통 고장 — 유압 1 · 2 · 3 · 발전기 · MGB 오일(EICAS · CAS · UTIL ▸ FAIL) · 15 SAR 커플 모드(HOV · TDN · GA · MRK · RTN)
export const name = 'S-92 계통 · SAR';

export async function run(page, t) {
  const u = new URL(page.url()); u.searchParams.set('ac', 's92');
  await page.goto(u.toString());
  await page.waitForFunction(() => typeof S === 'object' && typeof leafMap === 'object', null, { timeout: 20000 });
  await page.getByText('시작하기').click().catch(() => {});
  await page.waitForFunction(() => typeof s92FailSet === 'function' && typeof s92ConAct === 'function' && typeof s92UtilMenus === 'function', null, { timeout: 30000 });

  // ── 12 NPX 자리 — 장착판 두 장이 칸(x 460~607 · y 86~209)을 덮고 NPX 조작부는 위 판 안 ──
  const N = await page.evaluate(() => {
    const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:1100px;height:800px;z-index:99999';
    const p0 = _s9P; _s9P = 'tq';
    d.innerHTML = `<svg viewBox="0 0 1100 800" width="1100" height="800">${_s9cDefs()}${S9_SHEETS.S92PD.svg()}</svg>`; _s9P = p0;
    document.body.appendChild(d);
    const svg = d.querySelector('svg');
    const ks = ['npxChan', 'npxMn', 'npxSq'].map(k => svg.querySelector(`[data-k="${k}"]`)).filter(Boolean);
    const bb = ks.map(e => e.getBoundingClientRect()).reduce((a, b) => ({ x0: Math.min(a.x0, b.left), y0: Math.min(a.y0, b.top), x1: Math.max(a.x1, b.right), y1: Math.max(a.y1, b.bottom) }), { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 });
    d.remove();
    return { n: ks.length, bb };
  });
  t.ok(N.n === 3 && N.bb.x0 >= 460 && N.bb.x1 <= 607 && N.bb.y0 >= 86 && N.bb.y1 <= 140,
    `12 NPX 조작부가 위 장착판(460~607 · 86~140) 안에 — ${N.n}개 · x ${N.bb.x0.toFixed(1)}~${N.bb.x1.toFixed(1)} · y ${N.bb.y0.toFixed(1)}~${N.bb.y1.toFixed(1)}`);

  // ── 13 밤 조명 — 낮 1 · 밤에는 노브대로 · 콘솔 덮개 · DU 밝기 ──
  const L = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const kn = (k, v) => { s92c[k] = v; };   // 노브(오버헤드 COCKPIT LIGHTS — 그 판을 그리기 전에도 값은 s92c)
    const day = s92LtFactor('ltSide');
    nightMode = true; applyNightMode();
    kn('ltSide', 10); kn('ltLwr', 0); s92ConRenderAll(true); await w(50);
    const f10 = s92LtFactor('ltSide'), f0 = s92LtFactor('ltLwr');
    const root = document.querySelector('#S92PD .s9-svg');
    const op = k => { const e = root && root.querySelector(`[data-dim="${k}"]`); return e ? +e.getAttribute('fill-opacity') : -1; };
    const o = { day, f10, f0, opSide: op('ltSide'), opLwr: op('ltLwr') };
    nightMode = false; applyNightMode(); kn('ltSide', 6); kn('ltLwr', 6); s92ConRenderAll(true); await w(50);
    o.opDay = op('ltLwr');
    // DU — 계기 조명 노브(ltInstr)가 DU 밝기에 곱해진다
    nightMode = true; applyNightMode(); kn('ltInstr', 0); o.du0 = s92LtFactor('ltInstr'); kn('ltInstr', 6);
    nightMode = false; applyNightMode();
    o.duFn = /s92LtFactor\('ltInstr'\)/.test(String(_s92dDim));
    return o;
  });
  t.ok(L.day === 1 && L.f10 === 1 && Math.abs(L.f0 - 0.3) < 1e-6, `13 낮엔 1 · 밤 노브 10 → ${L.f10} · 노브 0 → ${L.f0}`);
  t.ok(L.opSide === 0 && Math.abs(L.opLwr - 0.7) < 0.01 && L.opDay === 0, `13 밤 — 페디스털 가운데(LWR 0) 덮개 ${L.opLwr} · 옆(SIDE 10) ${L.opSide} · 낮 ${L.opDay}`);
  t.ok(L.duFn && Math.abs(L.du0 - 0.3) < 1e-6, `13 DU 밝기 — 계기 조명 노브(ltInstr)를 따른다(0 → ×${L.du0})`);

  // ── 14 계통 고장 ──
  const F = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const cas = () => pfdMsgs().map(m => m.t || m.text || m[0]).join('|');
    const rot = (engParams().nr || 0) > 40;
    s92FailSet('clear');
    const h0 = Object.assign({}, hydPsi()), e0 = eisData();
    s92FailSet('hyd1', true);
    const o = { rot, h0: [h0[1], h0[2]], hy3: e0.hyd3, h1: hydPsi()[1], h2: hydPsi()[2], cas1: cas() };
    s92FailSet('hyd3', true); o.cas3 = cas();
    s92FailSet('clear'); o.casC = cas(); o.h1c = hydPsi()[1];
    // MGB 새기 — 1초마다 줄어든다 · BYP 면 멎는다
    s92FailSet('mgb', true); const p0 = s92f.mgbP;
    for (let i = 0; i < 20; i++) s92FailStep(1);
    o.mgbDrop = p0 - s92f.mgbP; o.eisMgb = (eisData().mgb || [])[1];
    S9_SHEETS.S92OV.svg();   // 오버헤드 판의 스위치를 등록(화면에 띄우면 저절로)
    s92ConSet('mgbByp', 'BYP'); const p1 = s92f.mgbP; for (let i = 0; i < 20; i++) s92FailStep(1); o.bypDrop = p1 - s92f.mgbP; o.casByp = cas();
    s92ConSet('mgbByp', 'NORM'); for (let i = 0; i < 200; i++) s92FailStep(1); o.casLow = cas(); o.pLow = s92f.mgbP;
    s92FailSet('clear'); o.pClr = s92f.mgbP;
    // 발전기 1 — GCU 가 떼어 낸다(4.5초)
    s92FailSet('gen1', true); elecStep(3); o.genWait = !gcuTripped(1); elecStep(2); o.gen = cas(); o.trip = gcuTripped(1);
    s92FailSet('clear'); o.genC = gcuTripped(1);
    // UTIL ▸ FAIL 메뉴 — 아래 줄에 FAIL · 왼쪽 키로 넣고 · CLEAR ALL
    const M = s92UtilMenus().TOP; o.bFail = M.B.some(k => k.lbl === 'FAIL');
    s92du.uf = 'FAIL'; const Lk = M.L(); o.lbl = Lk.map(k => k.lbl).join(',');
    Lk[1].act(); o.viaMenu = s92f.hyd2; o.lit = !!Lk[1].on();
    M.R()[5].act(); o.menuClr = !s92f.hyd2;
    const cv = document.createElement('canvas'); cv.width = 600; cv.height = 800; s92UtilDraw(cv.getContext('2d'), {}); o.drew = true;
    s92du.uf = 'AGW';
    return o;
  });
  t.ok(F.rot && F.h0[0] > 2000 && F.h0[1] > 2000 && F.hy3 > 2000, `14 로터가 돌 때 유압 1 · 2 · 3 정상(${F.h0.join(' · ')} · ${F.hy3} PSI)`);
  t.ok(F.h1 === 0 && F.h2 > 2000 && /1 HYD PRES/.test(F.cas1) && /BACKUP PUMP ON/.test(F.cas1), `14 1번 유압 고장 — 압력 ${F.h1} · CAS 1 HYD PRES + BACKUP PUMP ON(${F.cas1})`);
  t.ok(/BACKUP HYD PRES/.test(F.cas3) && !/BACKUP PUMP ON/.test(F.cas3) && !/HYD PRES|BACKUP/.test(F.casC) && F.h1c > 2000, `14 백업까지 — BACKUP HYD PRES · 모두 풀면 사라진다(${F.casC || '없음'})`);
  t.ok(F.mgbDrop > 4 && F.eisMgb != null && F.bypDrop === 0 && /MGB BYP ON/.test(F.casByp), `14 MGB 오일 새기 — 20초 ${F.mgbDrop.toFixed(1)} PSI ↓ · EICAS ${F.eisMgb} · BYP 면 멎는다(${F.bypDrop})`);
  t.ok(/MGB OIL PRES/.test(F.casLow) && F.pLow < 25 && F.pClr === 43, `14 MGB 압력 25 아래 — MGB OIL PRES(경고 ${F.pLow.toFixed(0)} PSI) · 풀면 ${F.pClr}`);
  t.ok(F.genWait && F.trip && /1 GEN/.test(F.gen) && !F.genC, `14 1번 발전기 — GCU 가 떼어 낸다(1 GEN) · 풀면 다시 붙는다(${F.genC})`);
  t.ok(F.bFail && F.lbl === 'HYD 1,HYD 2,HYD 3,GEN 1,GEN 2,MGB OIL' && F.viaMenu && F.lit && F.menuClr && F.drew, `14 DU UTIL ▸ FAIL — ${F.lbl} · 키로 넣고(${F.viaMenu}) · CLEAR ALL(${F.menuClr})`);

  // ── 15 SAR 커플 모드 ──
  const R = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const o = {};
    // SIM 이 아니면 알림만
    if (simModeOn) toggleSimMode();
    o.offHov = s92HovHold();
    toggleSimMode(true);
    o.sim = simModeOn;
    S.lat = 35.0; S.lon = 129.0; S.alt = 300; S.spd = 5; S.hdg = 90; S.running = true;
    s92Mark(); o.mk = !!s92sar.mk && hoverPosOn;
    o.hov = s92HovHold(); o.hovOn = s92HovOn(); o.gspd = gspdOn; o.hht = hhtOn && crhtOn; o.selHht = selHht;
    s92HovHold(); o.hovOff = !s92HovOn();
    // RTN — 동쪽 1 NM 에서 표시한 자리(서쪽)로 — 기수 270 · 속도 80
    S.lon = 129.0 + 1 / (60 * Math.cos(35 * Math.PI / 180));
    s92RtnPush(); o.rtn = s92sar.rtn; o.hdg = selHdg; o.spd = selSpd; o.ias = simIasOn && hdgSelOn;
    // 다가오면 속도를 줄이고 · 잡으면 호버
    S.lon = 129.0 + 0.2 / (60 * Math.cos(35 * Math.PI / 180)); s92RtnStep(); o.spdNear = selSpd;
    S.lon = 129.0 + 0.01 / 60; S.spd = 10; s92RtnStep(); o.cap = !s92sar.rtn && s92HovOn();
    s92HovHold();
    // GA(TRANS UP) · TDN
    s92TransUp(); o.ga = gaOn; s92TransUp(); o.gaOff = !gaOn;
    S.spd = 120; S.alt = 1500; s92Tdown(); o.td = crhtOn && selCrht === TDN_AGL && selSpd === TDN_SPD;
    try { tdownRelease(); } catch (e) { _swallow(e); }
    // FCP 단추 — 같은 함수
    o.reg = ['s92HovHold', 's92Tdown', 's92TransUp', 's92Mark', 's92RtnPush'].every(n => typeof window[n] === 'function');
    toggleSimMode(false);
    await w(50);
    return o;
  });
  t.ok(R.offHov === false, `15 SIM 이 아니면 HOVER HOLD 는 알림만`);
  t.ok(R.sim && R.mk && R.hov && R.hovOn && R.gspd && R.hht && R.selHht >= 10 && R.hovOff, `15 MRK · HOV — 지상속도 0(GSPD) + HHT ${R.selHht}ft · 다시 누르면 풀림`);
  t.ok(R.rtn && Math.abs(R.hdg - 270) <= 2 && R.spd === 80 && R.ias, `15 RTN — 표시한 자리로 기수 ${R.hdg}° · ${R.spd}kt`);
  t.ok(R.spdNear < R.spd && R.cap, `15 RTN — 가까워지면 속도를 줄이고(${R.spdNear}kt) 그 위에서 호버`);
  t.ok(R.ga && R.gaOff && R.td && R.reg, `15 TRANS UP(G/A) 켜고 풀기 · TRANS DOWN 80kt/200ft`);

  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile|WebGL|webgl/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
