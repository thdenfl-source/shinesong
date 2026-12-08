// 팬더 PFD — HSI 12시 선택 헤딩 창 · 속도계 12시 선택 속도 창(하부 콘솔 무전기처럼 주황 일곱 조각 숫자) ·
//   A/S 커플러를 걸 때의 속도가 기준 · 사이클릭 전후 BEEP 트림으로 1kt · HDG 노브 1° · 누르고 있으면 빨라진다
export const name = '팬더 선택 속도 · 헤딩 창';
export const ac = 'as565';   // 처음부터 이 기종으로 연다(tests/run.mjs — 다시 불러오지 않는다)
import { pngOf } from './map3d.mjs';
import { appStarted } from '../lib/env.mjs';

export async function run(page, t) {
  await page.waitForFunction(() => typeof S === 'object' && typeof pantherDraw === 'function' && typeof plcCdv === 'function', null, { timeout: 30000 });
  await appStarted(page);
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms));
    const o = {};
    const seen = () => { const got = []; const o0 = _pan7; _pan7 = function (g, x, y, h, txt) { got.push(String(txt)); return o0.apply(this, arguments); };
      try { const c = document.createElement('canvas'); c.width = 1200; c.height = 744; pantherDrawTo(c); } finally { _pan7 = o0; } return got; };
    S.running = false; S.alt = 1500; S.spd = 70.4; S.lat = 35.1; S.lon = 129.0;
    if (iasModeOn()) fcpSync('ias');
    selHdg = toTrue(123); o.win0 = seen();   // selHdg 는 진방위 — 창은 자북(123)
    // HDG 노브 — 한 번 1° · 누르고 있으면 빨라진다
    const hA = selHdg; panKnobHold('hdg', 1); _panKnobStop(); o.hdg1 = selHdg - hA;
    panKnobHold('hdg', 1); const h0 = selHdg; await w(900); const h1 = selHdg; await w(900); const h2 = selHdg; _panKnobStop(); await w(300);
    o.hdgHold = [h1 - h0, h2 - h1, selHdg - h2];
    panKnobHold('hdg', -1); _panKnobStop(); o.hdgDn = h2 - selHdg;
    // A/S 커플러 — 노브로 미리 고른 값(60)이 있어도 걸 때의 속도(95)가 기준
    plc.cpl.cycl = true; selSpd = 60; fcpPre.ias = true;
    plcCdv('as'); o.as = iasModeOn(); o.spd0 = selSpd; o.win1 = seen();
    // 사이클릭 BEEP 전후 — 1kt · 누르고 있으면 빨라진다 · 뒤로 하면 줄어든다
    startTrimHold('F'); stopTrimHold(); o.spd1 = selSpd;
    startTrimHold('F'); const s0 = selSpd; await w(900); const s1 = selSpd; await w(900); const s2 = selSpd; stopTrimHold(); await w(300);
    o.spdHold = [s1 - s0, s2 - s1, selSpd - s2];
    // 그리기가 무거워도(한 번에 0.12초 — 느린 태블릿) 누르고 있으면 같은 빠르기 — 걸음 시각은 누른 때부터(밀린 걸음은 따라잡는다)
    //   예전(박자 수로 빨라짐)은 1.8초에 7걸음에 머물렀다(가벼울 때 30)
    const rdw = _panRedraw; _panRedraw = function () { const e = performance.now() + 120; while (performance.now() < e); return rdw.apply(this, arguments); };
    try {
      startTrimHold('F'); const hv0 = selSpd, ta = performance.now(); await w(1800); const hv1 = selSpd, el = performance.now() - ta; stopTrimHold();
      let due = PAN_ACC.first, n = 0; while (due <= el) { n++; due += Math.max(PAN_ACC.gapMin, PAN_ACC.gap0 * Math.pow(PAN_ACC.k, n)); }   // 그동안 와야 할 걸음
      o.heavy = { got: hv1 - hv0, want: n, ms: Math.round(el) };
      await w(300); o.heavy.after = selSpd - hv1;
    } finally { _panRedraw = rdw; }
    selSpd = s2;
    startTrimHold('A'); stopTrimHold(); o.spdA = s2 - selSpd;
    o.win2 = seen().includes(String(Math.round(selSpd)).padStart(3, ' '));
    // A/S 를 풀면 창은 ---, BEEP 은 평소 트림(선택 속도를 옮기지 않는다 · 이 경로가 맡지 않는다)
    fcpSync('ias'); o.off = iasModeOn(); o.win3 = seen(); o.beepOff = panBeepSpd('F');
    return o;
  });
  t.ok(r.win0.includes('123') && r.win0.includes('   '), `HSI 12시 창에 선택 헤딩(123) · 속도계 창은 A/S 전 비어 있다 (${r.win0.join(' · ')})`);
  t.eq(r.hdg1, 1, 'HDG 노브 — 한 번 누르면 1°');
  t.ok(r.hdgHold[0] >= 2 && r.hdgHold[1] > r.hdgHold[0] * 2 && r.hdgHold[2] === 0, `HDG 노브 — 누르고 있으면 빨라지고(0.9초씩 ${r.hdgHold[0]}° → ${r.hdgHold[1]}°) 떼면 멎는다`);
  t.eq(r.hdgDn, 1, 'HDG 노브 반대쪽 — 1° 줄인다');
  t.ok(r.as && r.spd0 === 70 && r.win1.includes(' 70'), `A/S 를 걸 때의 속도(70kt)가 기준 — 미리 고른 60kt 는 쓰지 않는다 (${r.spd0} · 창 ${r.win1.join(' · ')})`);
  t.eq(r.spd1, 71, '사이클릭 BEEP 앞 — 한 번 누르면 1kt');
  t.ok(r.spdHold[0] >= 2 && r.spdHold[1] > r.spdHold[0] * 2 && r.spdHold[2] === 0, `BEEP 을 누르고 있으면 빨라지고(${r.spdHold[0]} → ${r.spdHold[1]}kt) 떼면 멎는다`);
  t.ok(r.heavy.got >= r.heavy.want * 0.6 && r.heavy.got <= r.heavy.want + 1 && r.heavy.after === 0,
    `그리기가 무거워도(0.12초) BEEP 을 누르고 있으면 같은 빠르기 — ${r.heavy.ms}ms 에 ${r.heavy.got}kt(와야 할 걸음 ${r.heavy.want}) · 떼면 멎는다(${r.heavy.after})`);
  t.ok(r.spdA === 1 && r.win2, `BEEP 뒤 — 1kt 줄이고 속도계 창이 따라간다`);
  t.ok(!r.off && r.win3.includes('   ') && r.beepOff === false, 'A/S 를 풀면 속도 창은 빈다 · BEEP 은 평소 트림으로');

  // 2026-12 둘째 묶음 — 떨림 · CR.HT/H.HT 10ft · 전파고도 창 · 크로노 시계 · 연료 두 바늘 · 불러오는 중 표 · 시작 덮개
  const q = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms));
    const o = {};
    const seen = () => { const got = []; const o0 = _pan7; _pan7 = function (g, x, y, h, txt) { got.push(String(txt)); return o0.apply(this, arguments); };
      try { const c = document.createElement('canvas'); c.width = 1200; c.height = 744; pantherDrawTo(c); } finally { _pan7 = o0; } return got; };
    // 떨림 — 팬더 조종석 진동은 흰수리 AVCS 만큼(공중 · 90kt)
    const ow = fuelWow; fuelWow = () => false; const sp = S.spd; S.spd = 90;
    try { o.vib = ckVibAmp(); } finally { fuelWow = ow; S.spd = sp; }
    // CR.HT · H.HT 노브 — 10ft(10 단위로 맞춰)
    selCrht = 1237; plcDo('crhtK', 1); o.cr1 = selCrht; plcDo('crhtK', -1); plcDo('crhtK', -1); o.cr2 = selCrht;
    selHht = 50; plcDo('hhtK', 1); o.hh1 = selHht; plcDo('hhtK', -1); plcDo('hhtK', -1); o.hh2 = selHht;
    // 전파고도 창 — 주황 일곱 조각
    const ra0 = radarAltFt; radarAltFt = () => 1234; try { o.ra = seen().includes('1234'); } finally { radarAltFt = ra0; }
    // 크로노 — 누르면 감 · 또 누르면 멈춤 · 또 누르면 처음으로(12시)
    o.c1 = panClockPress('L'); await w(1200); const e1 = panClockElapsed('L');
    o.c2 = panClockPress('L'); await w(400); const e2 = panClockElapsed('L');
    o.c3 = panClockPress('L'); o.e = [e1, e2, panClockElapsed('L')];
    o.hit = ['clk:L', 'clk:R'].every(k => Array.isArray(PAN_HIT[k])) && !PAN_HIT['clk:C'];   // 가운데 시계는 배치도에 없다
    // 연료 — 1 · 2 묶음을 두 바늘로
    const seenTwin = () => { const got = []; const o0 = _panTwin; _panTwin = function (g, x, y, R, op, vals) { if ((op.title || []).includes('FUEL QUANTITY')) got.push(vals.map(v => +v.toFixed(2))); return o0.apply(this, arguments); };
      try { const c = document.createElement('canvas'); c.width = 1200; c.height = 744; pantherDrawTo(c); } finally { _panTwin = o0; } return got[0]; };
    const f0 = Object.assign({}, pans.fuel); pans.fuel.fwd = 300; pans.fuel.aft = 150;
    try { o.fuel = seenTwin(); } finally { Object.assign(pans.fuel, f0); }
    // 불러오는 중 — 위성 사진 칸이 다 왔으면 지형을 더 받는 중이어도 띄우지 않는다
    const fake = (sat, all) => ({ style: { _loaded: true, tileManagers: { satellite: { areTilesLoaded: () => sat }, terrain: { areTilesLoaded: () => all } } }, loaded: () => all, areTilesLoaded: () => all });
    o.busy = [dzMapBusy(fake(true, false)), dzMapBusy(fake(false, false))];
    // 시작 덮개
    bootCover(true); o.cov1 = !!document.getElementById('boot-cover'); bootCover(false); o.cov2 = !!document.getElementById('boot-cover');
    o.first = document.querySelector('.gate-mode-btn') ? document.querySelector('.gate-mode-btn').dataset.mode : null;
    return o;
  });
  t.ok(q.vib > 0 && q.vib < 0.01, `팬더 조종석 떨림 — 흰수리 AVCS 만큼만(세기 ${q.vib.toFixed(4)} · 전에는 약 0.06)`);
  t.ok(q.cr1 === 1240 && q.cr2 === 1220 && q.hh1 === 60 && q.hh2 === 40, `CR.HT · H.HT 노브 10ft (1237 → ${q.cr1} → ${q.cr2} · 50 → ${q.hh1} → ${q.hh2})`);
  t.ok(q.ra, '전파고도 — 위 숫자 창이 주황 일곱 조각(1234)');
  t.ok(q.c1 === 'run' && q.c2 === 'stop' && q.c3 === 'reset' && q.e[0] > 1 && Math.abs(q.e[1] - q.e[0]) < 0.6 && q.e[2] === 0 && q.hit,
    `시계 5시 노브 — 감(${q.e[0].toFixed(1)}초) → 멈춤 → 처음으로(${q.e[2]}) · 시계 셋 모두`);
  t.ok(q.fuel && Math.abs(q.fuel[0] - 6.61) < 0.05 && Math.abs(q.fuel[1] - 3.31) < 0.05, `연료 — 1번 바늘 앞+왼쪽 묶음 · 2번 바늘 뒤+오른쪽 묶음 (${q.fuel && q.fuel.join(' · ')} ×100lb)`);
  t.ok(!q.busy[0] && q.busy[1], '불러오는 중 — 위성 사진이 다 왔으면(지형만 더 받는 중) 띄우지 않는다');
  t.ok(q.cov1 && !q.cov2 && q.first === 'cockpit', `시작 — 고른 화면으로 넘어가는 동안 덮개 · 화면 고르기 맨 앞은 Cockpit Mode (${q.first})`);

  // 칵핏 '계기 ON'(겹친 6-pack) — HSI 12시 선택 헤딩 창 · HDG 노브(누르기는 3D 화면으로 흘려보내는 칸이라 문서에서 잡는다)
  const ov = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms));
    try { cockpitStart(); } catch (e) { /* 그만 */ } await w(1500);
    if (!pfdOvOn) togglePfdOverlay(); await w(300); pfdOverlayDraw(true); await w(100);
    const c = document.getElementById('pfd-ov-cvs'), o = { shown: c && c.getClientRects().length > 0, map: !!(c && c._panOv) };
    if (!o.map) return o;
    const seenOv = () => { const got = []; const o0 = _pan7; _pan7 = function (g, x, y, h, txt) { got.push(String(txt)); return o0.apply(this, arguments); }; try { pfdOverlayDraw(true); } finally { _pan7 = o0; } return got; };
    selHdg = toTrue(200); o.win = seenOv().includes('200'); const b0 = selHdg;   // 창은 자북
    const at = (k, side) => { const { cx, cy, R } = PAN_OV_HSI, s = k === 'hdg' ? -1 : 1, r = c.getBoundingClientRect(), T = c._panOv;
      const x = cx + s * R * 0.86 + side * R * 0.08, y = cy + R * 0.86;
      return { clientX: r.left + (x * T.a + T.e) * r.width / c.width, clientY: r.top + (y * T.a + T.f) * r.height / c.height }; };
    const press = p => { document.elementFromPoint(p.clientX, p.clientY).dispatchEvent(new PointerEvent('pointerdown', Object.assign({ bubbles: true, cancelable: true }, p)));
      document.dispatchEvent(new PointerEvent('pointerup', Object.assign({ bubbles: true }, p))); };
    press(at('hdg', 1)); o.up = 200 + selHdg - b0; press(at('hdg', -1)); press(at('hdg', -1)); o.dn = 200 + selHdg - b0;
    togglePfdOverlay();
    return o;
  });
  t.ok(ov.shown && ov.map && ov.win, '칵핏 계기 ON(6-pack) — HSI 12시에 선택 헤딩 창(200)');
  t.ok(ov.up === 201 && ov.dn === 199, `칵핏 계기 ON — HDG 노브 오른쪽 +1° · 왼쪽 −1° (200 → ${ov.up} → ${ov.dn})`);

  // FCP 없앰 · 가운데 화면 = 지도 · 조종석 판을 칸에 가득 · 상단 콘솔 칸
  const w2 = await page.evaluate(() => {
    const o = {};
    const bar = document.querySelector('#pfd-wrap > .ctrl-bar'); o.fcp = !bar || getComputedStyle(bar).display === 'none'; o.fcp3d = fcp3dAvail();
    let map = 0; const m0 = ckMapDraw; ckMapDraw = function () { map++; return m0.apply(this, arguments); };
    try { const c = document.createElement('canvas'); c.width = 1200; c.height = 744; pantherDrawTo(c); } finally { ckMapDraw = m0; } o.map = map;
    // 조종석 칸(760×312 꼴) — 배치도처럼 판 한 장을 이어서(좌 · 가운데 · 우가 붙어 있다 · 칸 너비에 가득)
    { const c1 = document.createElement('canvas'); c1.width = 1520; c1.height = 624; pantherDrawWide(c1); o.one = c1._panWide === null && !!c1._pan && Math.abs(c1._pan.a - Math.min(1520 / PAN_W, 624 / PAN_H)) < 0.01 && c1._pan.e < 8; }
    // 아주 넓은 칸이면 묶음을 펼친다
    const c = document.createElement('canvas'); c.width = 2600; c.height = 624; pantherDrawWide(c);
    const B = (c._panWide || []).map(b => b.box); o.n = B.length;
    o.span = B.length ? [Math.min(...B.map(b => b[0])), c.width - Math.max(...B.map(b => b[0] + b[2]))] : null;
    o.sideK = B.length ? B[0][3] / PAN_SH : 0; o.oneK = Math.min(2600 / PAN_W, 624 / PAN_H);
    o.parts = (c._panWide || []).map(b => panWidePartAt(c, b.box[0] + b.box[2] / 2, b.box[1] + b.box[3] / 2)).join(',');
    o.over = B.length === 4 && B[0][0] + B[0][2] <= B[1][0] + 0.5 && B[1][0] + B[1][2] <= B[2][0] + 0.5;
    o.povh = CKPIT_CON.povhd ? CKPIT_CON.povhd.h : null;
    o.wmap = c._panWideMap ? c._panWideMap.slice() : null; o.cmap = B.length ? PAN_MAP.w * (B[1][3] / PAN_SH) : 0; o.gapL = B.length ? B[0][0] + B[0][2] : 0;
    o.lg = [PAN_HIT.gear[0], PAN_HIT.gear[1], PAN_HIT.hydAux[0]]; o.mapR = PAN_MAP.x + PAN_MAP.w;
    const svg = _ckpitSvg(); o.frame = { face: svg.includes('M168 556'), knobs: svg.includes('cy="772"'), wing: svg.includes('차양 날개'), ok: new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror') === null };
    // 지도 고리 — 좁고 긴 창에서도 창 안(반지름 ≤ 창 너비의 절반 · 아래 남은 높이)
    const arcs = []; const g0 = CanvasRenderingContext2D.prototype.arc;
    CanvasRenderingContext2D.prototype.arc = function (x, y, r, a0, a1) { arcs.push(r); return g0.apply(this, arguments); };
    try { const cc = document.createElement('canvas'); cc.width = 400; cc.height = 800; ckMapDraw(cc.getContext('2d'), 100, 50, 160, 600); } finally { CanvasRenderingContext2D.prototype.arc = g0; }
    o.ring = Math.max(...arcs);
    o.lay = PAN_HIT.harpoon[0] > 858 && PAN_HIT.gear[0] > PAN_MAP.x + PAN_MAP.w && PAN_HIT.z9a[0] > PAN_HIT.gear[0] + PAN_HIT.gear[2] && PAN_CAP_BOX.x + PAN_CAP_BOX.cw * 9 < 754;
    o.rpmIn = PAN_RPM.x - PAN_RPM.r >= 344 && PAN_RPM.x + PAN_RPM.r < PAN_CAP_BOX.x - 4 && !!c._panWideRpm && c._panWideRpm[0] - c._panWideRpm[2] >= B[1][0] && c._panWideRpm[0] + c._panWideRpm[2] <= B[1][0] + B[1][2];
    return o;
  });
  t.ok(w2.fcp && w2.fcp3d === false, '팬더 — 흰수리 FCP 판(PFD 아래 · 3D FCP)이 없다');
  t.ok(w2.map >= 1, `가운데 왼쪽 화면 — 흰수리 MAP 창과 같은 지도(ckMapDraw ${w2.map}번)`);
  t.ok(w2.one, '조종석 판 — 배치도처럼 좌 · 가운데 · 우를 붙인 판 한 장(칸 너비에 가득)');
  t.ok(w2.n === 4 && w2.over && w2.span && w2.span[0] < 30 && w2.span[1] < 30 && w2.sideK > w2.oneK * 1.1,
    `조종석 판 — 좌 · 가운데 · 우 · 전기판을 칸에 가득 펼친다(양끝 여백 ${w2.span && w2.span.map(v => Math.round(v)).join(' · ')}px · 좌우 계기 ${(w2.sideK / w2.oneK).toFixed(2)}배)`);
  t.eq(w2.parts, 'panfl,panmid,panfr,panel', '조종석 판 — 누른 묶음을 그 부분으로 크게 띄운다');
  t.ok(w2.wmap && w2.wmap[2] > w2.cmap * 1.5 && w2.wmap[0] < w2.gapL + 20, `조종석 판 — 가운데 지도를 왼쪽 빈 곳까지 넓힌다(지도 너비 ${w2.wmap && Math.round(w2.wmap[2])}px · 전에는 ${Math.round(w2.cmap)}px)`);
  t.ok(w2.lg[0] > w2.mapR && w2.lg[0] < 600 && w2.lg[2] > w2.mapR && w2.lg[2] < 600, `배치도 — HYD AUX · L.G. PUMP · 바퀴 레버를 지도 오른쪽 좁은 칸에 (${w2.lg.join(' · ')})`);
  t.ok(!w2.frame.face && !w2.frame.knobs && w2.frame.wing && w2.frame.ok, '팬더 조종석 틀 — 양옆 · 아래 판 · 노브 줄 없음(투명) · 차양 날개 · 기둥이 날개에 닿는다');
  t.ok(w2.ring <= 160 * 0.46 + 0.5, `지도 고리가 좁은 창 밖으로 나가지 않는다(반지름 ${w2.ring && w2.ring.toFixed(1)} ≤ ${160 * 0.46})`);
  t.ok(w2.rpmIn && w2.lay, '배치도 — NR TACHY ROTOR · 7α · 예비 자세계 위 줄 / 지도 · HYD AUX · L.G. PUMP · 바퀴 · 9α · NG · 연료 · 토크 · DME 42 / HRPN 은 기장 판 왼쪽 위');
  t.eq(w2.povh, 103, '조종석 상단 콘솔 칸 — 그림 비율(1400×720)대로(검게 남던 아래를 없앴다)');

  // 승강계 5시 노브 · 흰 VS 버그 — 좌 · 우 따로 · AFCS MASTER(COP 왼쪽 · PIL 오른쪽) 쪽 값이 커플러(selVS · selHdg)로
  const ms = await page.evaluate(() => {
    const o = {}, k0 = { m: plc.master, vs: selVS, hdg: selHdg };
    try {
      plc.master = 'PIL'; panSelSync(); selVS = 0; panSelSync(); panSel.L.vs = 0; panSel.L.hdg = 90;
      panSelStep('R', 'vs', 5); o.r = selVS;                                   // 기장(MASTER) 노브 → 커플러 +500
      panSelStep('L', 'vs', -3); o.l = [selVS, panSel.L.vs].join();             // 부조종사 노브 → 제 값만(-300)
      plc.master = 'COP'; panSelSync(); o.sw = [selVS, Math.round(selHdg)].join();   // MASTER → COP — 왼쪽 값(-300 · 090)이 커플러로
      o.hit = ['vsi:vs:L', 'vsi:vs:R'].every(k => Array.isArray(PAN_HIT[k]));
      let n = 0; const b0 = _panVsBug; _panVsBug = function () { n++; return b0.apply(this, arguments); };
      try { const c = document.createElement('canvas'); c.width = PAN_W; c.height = PAN_H; pantherDrawTo(c); const c2 = document.createElement('canvas'); c2.width = 600; c2.height = 420; pantherOverlayDraw(c2.getContext('2d'), 0, 0, 600, 420); } finally { _panVsBug = b0; }
      o.bugs = n;
    } finally { plc.master = k0.m; panSelSync(); selVS = k0.vs; selHdg = k0.hdg; panSelSync(); }
    return o;
  });
  t.ok(ms.r === 500 && ms.l === '500,-300' && ms.sw === '-300,90' && ms.hit && ms.bugs === 3, `승강계 5시 노브 · 흰 VS 버그(좌 · 우 · 칵핏 ${ms.bugs}) · AFCS MASTER 쪽 값이 커플러로 (${ms.r} · ${ms.l} · COP → ${ms.sw})`);

  // 3D 단독(보기)과 Cockpit Mode(조종) — 팬더도 Cockpit Mode 에서 화면 조종간이 나온다(흰수리 FCP 가 없어도)
  const ck = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)), o = {}, tab = () => document.querySelector('.ck-mode-tab').textContent;
    panelSolo('m3d'); for (let i = 0; i < 40 && !m3dSoloShown(); i++) await w(150);
    o.view = m3dSoloShown() && !cockpitModeOn() && !vStickAvail() && /Cockpit/.test(tab());
    cockpitToggle(); await w(500); o.ck = cockpitModeOn() && vStickAvail() && /분할/.test(tab());
    cockpitToggle(); await w(400); o.out = !window._cockpitOn && !_soloActive;
    try { if (simModeOn) toggleSimMode(false); } catch (e) {}
    return o;
  });
  t.ok(ck.view && ck.ck && ck.out, `팬더 — 3D 단독은 보기만(조종간 없음) · 거기서 Cockpit 을 누르면 Cockpit Mode(조종간) · 한 번 더 누르면 분할 (${JSON.stringify(ck)})`);

  // HSI HDG 노브로 고른 헤딩으로 HDG 모드가 실제로 돈다(MASTER 쪽) · MASTER 가 아닌 쪽은 그 버그만 — 왜 안 도는지 알린다 ·
  //   칵핏 겹친 HSI 는 노브가 돌리는 MASTER 쪽 버그를 그린다(Cockpit Mode 를 끈 뒤 — 검사 창의 3D 조종석은 한 박자가 0.5초를 넘어 비행이 멎는다)
  const hd = await page.evaluate(() => {
    const o = {}, k0 = { m: plc.master, run: S.running, spd: S.spd, alt: S.alt, hdg: S.hdg, sel: selHdg };
    plc.master = 'PIL'; panSelSync(); S.spd = 90; S.alt = 1500; S.hdg = 100; S.running = true;
    if (hdgSelOn) hdgRelease(); fcpPre.hdg = false; plcCdv('hdg'); o.on = hdgSelOn;   // 지금 헤딩으로 걸고
    o.want = String(((Math.round(toMag(hdgInd())) + 30 + 359) % 360) + 1).padStart(3, '0');   // 창은 자북
    panSelStep('R', 'hdg', 30); o.sel = panSelHdgTxt();                              // 기장 HSI HDG 노브 +30°
    o.k0 = k0;
    return o;
  });
  // 시뮬 시간으로 기다린다 — 바쁜 CI 에서는 0.5초 넘는 박자에 시뮬 시간이 흐르지 않아(07-sim.js) 8초(실시간)에 뱅크 5° · 헤딩 100° 에 머문 적이 있다(flaky.md) · 맞으면 곧바로 끝난다
  const turned = await page.waitForFunction(() => S.bnk > 3 && S.hdg > 101, null, { timeout: 25000 }).then(() => true).catch(() => false);
  const hd2 = await page.evaluate(k0 => {
    const o = { hdg: Math.round(S.hdg), bnk: Math.round(S.bnk) }, toasts = () => [...document.querySelectorAll('.ui-toast-wrap > *')].map(e => e.textContent).join(' | ');
    try {
      _panSideHintT = -1e9; const s0 = selHdg; panSelStep('L', 'hdg', -40); o.coupler = selHdg === s0; o.hint = /부조종사\(왼쪽\) HSI HDG — AFCS MASTER 가 PIL/.test(toasts());
      let sd = null; const d0 = _panHsi; _panHsi = function (g, cx, cy, R, v, win, s) { sd = s; return d0.apply(this, arguments); };
      try { plc.master = 'COP'; panSelSync(); const c = document.createElement('canvas'); c.width = 600; c.height = 420; pantherOverlayDraw(c.getContext('2d'), 0, 0, 600, 420); o.ovSd = sd; } finally { _panHsi = d0; }
    } finally {
      if (hdgSelOn) hdgRelease(); plc.master = k0.m; panSelSync();
      S.running = k0.run; S.spd = k0.spd; S.alt = k0.alt; S.hdg = k0.hdg; S.bnk = 0; bankTarget = 0; selHdg = k0.sel; panSelSync();
    }
    return o;
  }, hd.k0);
  t.ok(hd.on && hd.sel === hd.want && turned, `HSI HDG 노브(기장 · AFCS MASTER PIL) — HDG 모드가 고른 헤딩(${hd.sel})으로 선회한다 (HDG ${hd2.hdg}° · 뱅크 ${hd2.bnk}°)`);
  t.ok(hd2.coupler && hd2.hint && hd2.ovSd === 'L', `MASTER 가 아닌 쪽(부조종사) HSI 노브 — 커플러는 그대로 · 까닭을 알린다(${hd2.hint}) · 칵핏 겹친 HSI 는 MASTER 쪽 버그(COP → ${hd2.ovSd})`);

  // 진북 · 자북 — selHdg 는 진방위로 지니고(HDG SEL 이 hdgInd 와 견준다) 계기에는 자북으로 보인다:
  //   지금 헤딩에 HDG 를 맞추면 HSI 버그가 카드의 기수선(자북 헤딩)에 오고 12시 창도 그 숫자 · B206 계열 · CN-235 버그도 같다
  const mv = await page.evaluate(() => {
    const o = {}, k0 = { hdg: S.hdg, sel: selHdg, m: plc.master };
    try {
      plc.master = 'PIL'; S.hdg = 135; selHdg = ((Math.round(hdgInd()) + 359) % 360) + 1; panSelSync();
      const card = toMag(hdgInd());
      let got = null; const d0 = b206Dg; b206Dg = function (g, cx, cy, R, hdg, bug) { if (got === null) got = [hdg, bug]; return d0.apply(this, arguments); };
      try { const c = document.createElement('canvas'); c.width = 600; c.height = 420; pantherOverlayDraw(c.getContext('2d'), 0, 0, 600, 420); } finally { b206Dg = d0; }
      o.card = Math.round(got[0]); o.bugOff = Math.round(normAS(got[1] - got[0])); o.win = panSelHdgTxt('R'); o.want = String(Math.round(card)).padStart(3, '0');
      const v = gaugeVals(); o.b206 = Math.round(normAS(v.hdgBug - v.hdgI));   // 비행 계기 값(02b-gauges.js — 팬더 · B206 계열이 같이 읽는다)
    } finally { S.hdg = k0.hdg; selHdg = k0.sel; plc.master = k0.m; panSelSync(); }
    return o;
  });
  t.ok(mv.bugOff === 0 && mv.win === mv.want && mv.card === +mv.want && mv.b206 === 0, `진북 · 자북 — 지금 헤딩에 맞춘 HDG 버그가 HSI 기수선에(차이 ${mv.bugOff}°) · 12시 창 ${mv.win} = 카드 ${mv.card}(자북) · B206 계열 버그 차이 ${mv.b206}°`);

  // 지도 타일을 얹어도 판 캔버스가 오염되지 않는다(진짜 타일 서버처럼 CORS 헤더 · 받은 뒤 그 판의 픽셀을 읽는다 — CI 에서 깨졌던 것)
  const tile = pngOf(256, 256, () => [10, 200, 40]);
  const hdr = { 'access-control-allow-origin': '*', 'content-type': 'image/png' };
  await page.route('**/server.arcgisonline.com/**', r => r.fulfill({ status: 200, headers: hdr, body: tile }));
  await page.route('**/tile.openstreetmap.org/**', r => r.fulfill({ status: 200, headers: hdr, body: tile }));
  const tnt = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms));
    for (const k of [..._ckTiles.keys()]) if (k[0] === 'c') _ckTiles.delete(k);   // 앞에서 받아 둔 진짜 타일(CI 는 인터넷이 된다) 대신 검사 타일로
    // 브라우저는 같은 주소의 그림을 기억해 두고(그물에 묻지 않고) 꺼내 쓴다 — 아무도 받지 않은 자리(태평양 한가운데)로 잠깐 옮겨 새 주소로 받는다
    const pos0 = [S.lat, S.lon]; S.lat = 5.123; S.lon = 160.456;
    const c = document.createElement('canvas'); c.width = PAN_W; c.height = PAN_H;
    // 타일이 다 올 때까지(바쁜 CI 는 늦다 — 최대 15초) 그리고 읽는다
    let px = null;
    for (let i = 0; i < 100; i++) {
      pantherDrawTo(c);
      try { const d = c.getContext('2d').getImageData(PAN_MAP.x + Math.round(PAN_MAP.w / 2), PAN_MAP.y + 40, 1, 1).data; px = [d[0], d[1], d[2]]; } catch (e) { return { ok: false, err: e.name }; }
      if (px[1] > 100 && px[0] < 60) break;
      await w(150);
    }
    S.lat = pos0[0]; S.lon = pos0[1];
    return { ok: true, px };
  });
  await page.unroute('**/server.arcgisonline.com/**'); await page.unroute('**/tile.openstreetmap.org/**');
  t.ok(tnt.ok && tnt.px && tnt.px[1] > 100 && tnt.px[0] < 60, `가운데 지도에 타일을 얹어도 판의 픽셀을 읽을 수 있다(오염 없음 · 지도 빛 ${tnt.px ? tnt.px.join(',') : tnt.err})`);

  // 조종간(사진) — 컬렉티브 SHEAR 덮개 · BEAM · HARPOON 렌즈 단추 · 사이클릭 TRIM / TRIM REL / CPL REL 이름표 · 분홍 단추
  const grip = await page.evaluate(() => {
    const c = panCollSvg('t'), y = panCyclicSvg('t'), h0 = pans.harp;
    panGripPress('harp'); const h1 = pans.harp; panGripPress('harp'); const h2 = pans.harp;
    return { coll: ['SHEAR', 'BEAM', 'RTRCT', 'HARPOON', 'data-kg="harp"', 'data-kg="spareC1"', 'data-kg="spareC2"', 'data-kg="collUp"'].every(k => c.includes(k)),
             cyc: ['TRIM REL', 'CPL REL', 'kg-pink', 'data-kg="jett"', 'data-kg="apCut"', 'data-kg="ftr"', 'data-kg="beepF"', 'data-kg="ptt"'].every(k => y.includes(k)), h: [h0, h1, h2].join('>') };
  });
  t.ok(grip.coll && grip.cyc && grip.h === 'OFF>ARMED>OFF', `조종간 — 컬렉티브 SHEAR · BEAM · HARPOON(누르면 ARMED ⇄ 풀림 ${grip.h}) · 사이클릭 TRIM REL · CPL REL · 분홍 단추`);

  // 하부 콘솔 맨 아래 — DIRECT GYRO 1(기장 HSI MG/DG · LH/RH) · 2 · PARKING(주기 브레이크)
  const lc = await page.evaluate(async () => {
    selectPanel('right', 'lcon', true); await new Promise(r => setTimeout(r, 800)); plcMount(); plcRender();
    const o = { have: ['dg1', 'dg2', 'dgL1', 'dgR1', 'dgL2', 'dgR2', 'park'].every(k => document.querySelector(`#panrad [data-lc="${k}"]`)) };
    const r0 = hdgRef; if (hdgRef !== 'MG') toggleHdgRef();
    plcDo('dg1', -1); o.dg = hdgRef; const e0 = dgErr; plcDo('dgR1', 1); o.slew = dgErr !== e0; plcDo('dg1', 1); o.mg = hdgRef;
    plcDo('dg2', -1); plcRender(); o.lamp2 = document.querySelector('#panrad [data-ll="dg2l"]').classList.contains('on'); plcDo('dg2', 1);
    const p0 = simParkBrake; plcDo('park', 1); o.park = simParkBrake !== p0; plcDo('park', 1); o.park2 = simParkBrake === p0;
    if (hdgRef !== r0) toggleHdgRef(); selectPanel('right', 'map', true);
    return o;
  });
  t.ok(lc.have && lc.dg === 'DG' && lc.slew && lc.mg === 'MG' && lc.lamp2 && lc.park && lc.park2, `하부 콘솔 — DIRECT GYRO 1 이 기장 HSI MG ⇄ DG · RH 로 1° · GYRO 2 DG 등 · PARKING 이 주기 브레이크를 걸고 푼다`);

  // LEFT LIGHT SELECT — CO-PILOT 이면 기장 컬렉티브의 착륙등이 듣지 않는다 · PILOT 이면 듣는다
  const ll = await page.evaluate(() => {
    const l0 = pano.ldgLt, o = { have: !!document.querySelector('#panrad [data-lc="leftLt"]') };
    plcDo('leftLt', -1); o.cop = plc.leftLt; panGripPress(l0 === 'ON' ? 'ldgOffP' : 'ldgOnP'); o.blocked = pano.ldgLt === l0;
    plcDo('leftLt', 1); o.pil = plc.leftLt; panGripPress(l0 === 'ON' ? 'ldgOffP' : 'ldgOnP'); o.works = pano.ldgLt !== l0;
    panGripPress({ ON: 'ldgOnP', OFF: 'ldgOffP', RET: 'ldgRetP' }[l0] || 'ldgOffP');
    return o;
  });
  t.ok(ll.have && ll.cop === 'COP' && ll.blocked && ll.pil === 'PIL' && ll.works, 'LEFT LIGHT SELECT — CO-PILOT 이면 기장 컬렉티브 착륙등이 듣지 않고 PILOT 이면 듣는다');

  // UPPER(사진) — 객실 판 배치 · 이름(CAR.FAN · HOT.MIKE · DEMISTING · LIGHTING) · 화재 SHOT 1 · 2 · FIRE TEST · JTSN PERM
  const up = await page.evaluate(() => {
    const v = ocSvg(), o = { txt: ['CAR.FAN', 'HOT.MIKE', 'DEMISTING', 'SAND FILT', 'SHOT', 'JTSN PERM', 'PNL.CPLT', 'O.HEAD.CONSOLE', 'data-lc="sw:ltg"', 'data-lc="fireTest"', 'data-ll="shut:1"', 'data-ll="fail:2"', 'data-lc="sw:vg2"', 'data-lc="sw:wsIceR"'].filter(k => !v.includes(k)) };
    const l0 = pano.sw.ltg; ocDo('sw:ltg', -1); o.off = pano.sw.ltg; ocDo('sw:ltg', 1); o.on = pano.sw.ltg; pano.sw.ltg = l0;
    return o;
  });
  t.ok(up.txt.length === 0 && up.off === 'OFF' && up.on === 'ON', `UPPER — 사진의 객실 판 배치 · 이름 · 화재 SHOT 1 · 2 · FIRE TEST · JTSN PERM · VG 1 · 2 · W/S L · R${up.txt.length ? ' (없음: ' + up.txt.join(', ') + ')' : ''}`);
  // 제어 사분면(사진) — 환기 HOT/COLD AIR 섞음 레버 · FUEL SHUT OFF PULL · 흰 띠 빨간 글씨 · 컬렉티브 명판
  const qd = await page.evaluate(() => {
    const v = ocSvg(), o = { txt: ['HOT AIR', 'COLD AIR', 'SHUT OFF', 'ENGINE THROTTLE', 'ROTOR BRAKE', 'data-lc="vent"', 'data-lc="cock:1"', 'data-thr="vent"'].filter(k => !v.includes(k)) };
    const v0 = pano.vent; pano.vent = 2; ocDo('vent', 1); o.cold = pano.vent; ocDo('vent', -1); ocDo('vent', -1); o.hot = pano.vent; pano.vent = v0;
    o.coll = panCollSvg('t').includes('S.N.I.R.G.E.') && panCyclicSvg('t').includes('(ICS ALT)');
    return o;
  });
  t.ok(qd.txt.length === 0 && qd.cold === 3 && qd.hot === 1 && qd.coll, `제어 사분면 — 환기 레버(HOT · COLD AIR) · FUEL SHUT OFF · 노치 스로틀 · 조종간 사진 세부${qd.txt.length ? ' (없음: ' + qd.txt.join(', ') + ')' : ''}`);
  // 하부 콘솔 NOSE WHEEL — 90° 돌리면 고정(지상 선회 제한) · 세로면 자유
  const nw = await page.evaluate(() => {
    const n0 = plc.nwLock, o = { svg: plcSvg().includes('NOSE WHEEL') };
    plc.nwLock = false; plcDo('hook', 1); o.lock = simNoseLocked(); plcDo('hook', 1); o.free = !simNoseLocked();
    plc.nwLock = n0; return o;
  });
  t.ok(nw.svg && nw.lock && nw.free, `하부 콘솔 NOSE WHEEL — 레버를 돌리면 고정 · 다시 돌리면 자유`);
  // B/C(백코스) — 전방 코스 090 의 LOC 동쪽 10NM · 코스 북쪽 0.1NM 에서 기수 270 으로 들어온다:
  //   LOC 는 거꾸로(180° 틀어지게) 잡으려 하고 · B/C 는 왼쪽(남쪽)으로 조금 틀어 코스에 붙는다
  const bc = await page.evaluate(() => {
    const keep = { lat: S.lat, lon: S.lon, hdg: S.hdg, spd: S.spd, alt: S.alt, src: navSrc, nl: navLat, nn: navLon, obs: vorObsCrs, ws: windSpd, loc: navRadios.NAV1.loc };
    const st = [37.5, 127.0], p = destPoint(...destPoint(st[0], st[1], 90, 10), 0, 0.1);
    S.lat = p[0]; S.lon = p[1]; S.hdg = 270; S.spd = 100; S.alt = 2000; windSpd = 0;
    navLat = st[0]; navLon = st[1]; vorObsCrs = 90; navRadios.NAV1.loc = true;
    if (navSrc !== 'NAV1') setNavSrc('NAV1'); navLat = st[0]; navLon = st[1];
    const o = {};
    o.locBank = navApBankTarget();
    navBcOn = true; o.bcBank = navApBankTarget();
    S.lat = destPoint(st[0], st[1], 90, 10)[0]; S.lon = destPoint(st[0], st[1], 90, 10)[1]; o.onCrs = Math.round(navApBankTarget());
    navBcOn = false;
    // 콘솔 B/C 단추 — LOC 주파수일 때 걸리고 · 램프(plcCdvOn) · 다시 누르면 NAV AP 와 함께 풀린다
    plc.cpl.cycl = true; plc.cpl.coll = true; if (navApOn) toggleNavAp();
    plcCdv('bc'); o.on = navApOn && navBcOn && plcCdvOn().bc && !plcCdvOn().loc;
    plcCdv('bc'); o.off = !navApOn && !navBcOn && !plcCdvOn().bc;
    navRadios.NAV1.loc = false; plcCdv('bc'); o.noLoc = !navApOn && !navBcOn;
    Object.assign(S, { lat: keep.lat, lon: keep.lon, hdg: keep.hdg, spd: keep.spd, alt: keep.alt }); windSpd = keep.ws; navRadios.NAV1.loc = keep.loc;
    if (navSrc !== keep.src) setNavSrc(keep.src); navLat = keep.nl; navLon = keep.nn; vorObsCrs = keep.obs;
    return o;
  });
  t.ok(Math.abs(bc.locBank) === 25 && bc.bcBank < 0 && bc.bcBank > -25 && bc.onCrs === 0,
    `B/C — 백코스(270)로 들어오면 LOC 는 거꾸로 돌려 하고(${bc.locBank}) · B/C 는 코스 쪽(왼쪽)으로 조금(${bc.bcBank.toFixed(1)}°) · 코스 위에서는 0(${bc.onCrs})`);
  t.ok(bc.on && bc.off && bc.noLoc, `B/C 단추 — LOC 주파수면 NAV AP 와 함께 걸리고 B/C 램프 · 다시 누르면 풀린다 · LOC 가 아니면 걸리지 않는다 (${JSON.stringify(bc)})`);
}
