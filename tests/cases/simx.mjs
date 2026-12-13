// 시뮬레이터 보완 열일곱 가지 — ① 엔진 과도 응답 ② 연료 좌우 불균형 ⑥ 물리 고정 박자 ⑧ HIFR ⑪ 병원 헬기장 ⑫ 풍력 · 다리 · 크레인
//   ⑬ 윈드시어 · 마이크로버스트 ⑭ METAR 구름층 ⑮ 달 · 별 · 도시 불빛 · NVG ⑯ 눈부심 · 바다 반짝임 ⑰ 후류 ⑱ BVI · 3D 소리 · 도플러
//   ⑲ PFD SVS ⑳ 공항 이착륙 교통 ㉖ 게임패드 진동 ㉗ 바깥 창 여러 모니터 ㉚ 로터 처짐 · 코닝 · 날개 끝 불빛
//   (자리 · 값은 모두 지어낸 연습 값 — 바다 한가운데 · 가짜 지형)
import { SIM_SETUP_SRC } from './simmode.mjs';
import { appStarted } from '../lib/env.mjs';
export const name = '시뮬레이터 보완';

// 바다 위 연습 자리(실제 운항 자리와 무관)
const SEA = `S.lat = 35.5; S.lon = 130.2; S.hdg = 0; S.alt = 800; S.spd = 60; S.vs = 0; S.pit = 0; S.bnk = 0; S.running = true;`;

export async function run(page, t) {
  const errs = [];
  page.on('pageerror', e => errs.push(String(e && e.message || e)));
  await appStarted(page);

  // ── ① 엔진 — FADEC 가속 한계 · NG 지연 · TGT 넘침 ──
  const E = await page.evaluate(`(() => { (${SIM_SETUP_SRC})(); ${SEA}
    const o = {};
    o.tqUp = engP('tqUp'); o.tqDn = engP('tqDn');
    o.up = engTqStep(50, 0.1); o.dn = engTqStep(-50, 0.1); o.small = engTqStep(0.5, 0.1);
    engReset(); S.tq = 40; engStep(0.02, false);
    for (let i = 0; i < 50; i++) { S.tq += 1; engStep(0.02, false); }          // 50 %/s 로 올린다
    o.ngLag = engXt.ngLag; o.tgtOv = engXt.tgtOv;
    const P = engXient({ e1: { tq: 60, ng: 90, tgt: 700 }, e2: { tq: 0, ng: 0, tgt: 20 } });
    o.ng = P.e1.ng; o.tgt = P.e1.tgt; o.off = P.e2.tgt;
    for (let i = 0; i < 400; i++) engStep(0.02, false);                          // 8초 그대로
    o.ngLag2 = engXt.ngLag; o.tgtOv2 = engXt.tgtOv;
    engReset();
    return o; })()`);
  t.ok(Math.abs(E.up - E.tqUp * 0.1) < 1e-9 && Math.abs(E.dn + E.tqDn * 0.1) < 1e-9 && E.small === 0.5,
    `FADEC 가속 한계 — 0.1초에 +${E.up.toFixed(1)} · ${E.dn.toFixed(1)}% · 작은 변화는 그대로(${E.small})`);
  t.ok(E.ngLag < -1 && E.tgtOv > 5 && E.ng < 90 && E.tgt > 700 && E.off === 20,
    `토크를 빨리 올리면 NG 가 늦고(${E.ngLag.toFixed(1)}%) TGT 가 넘친다(+${E.tgtOv.toFixed(0)}°C) · 꺼진 엔진은 그대로`);
  t.ok(Math.abs(E.ngLag2) < 0.2 && E.tgtOv2 < 1, `가만히 두면 가라앉는다 — NG ${E.ngLag2.toFixed(2)} · TGT +${E.tgtOv2.toFixed(2)}`);

  // ── ② 연료 좌우 불균형 → 옆 무게중심 → 기운다 · 자세 유지가 메운다 · 알림 ──
  const F = await page.evaluate(`(() => { (${SIM_SETUP_SRC})(); ${SEA}
    const o = {}, y0 = TUNE.eng.fuelY, fl = window.fuelLeft, fr = window.fuelRight, aug0 = aero.aug;
    TUNE.eng.fuelY = 50;
    const run = (L, R, aug) => { window.fuelLeft = () => L; window.fuelRight = () => R; aero.aug = aug; engReset();
      for (let i = 0; i < 300; i++) engStep(0.05, false); return { lat: engXt.latIn, roll: engFuelRoll(), warn: engWarns().map(w => w[0]).join() }; };
    try {
      o.L = run(2000, 600, 0); o.R = run(600, 2000, 0); o.eq = run(1300, 1300, 0); o.ap = run(2000, 600, 1);
      o.gnd = (() => { engReset(); for (let i = 0; i < 100; i++) engStep(0.05, true); return engFuelRoll(); })();
    } finally { window.fuelLeft = fl; window.fuelRight = fr; TUNE.eng.fuelY = y0; aero.aug = aug0; engReset(); engXt.latIn = 0; }
    return o; })()`);
  t.ok(F.L.lat < 0 && F.R.lat > 0 && F.eq.lat === 0, `옆 무게중심 — 왼쪽 무거우면 ${F.L.lat.toFixed(2)}in · 오른쪽 +${F.R.lat.toFixed(2)}in · 같으면 0`);
  t.ok(F.L.roll < -0.3 && F.R.roll > 0.3 && Math.abs(F.L.roll + F.R.roll) < 1e-6, `무거운 쪽으로 기운다 — ${F.L.roll.toFixed(2)}° · +${F.R.roll.toFixed(2)}°`);
  t.ok(Math.abs(F.ap.roll) < Math.abs(F.L.roll) * 0.3, `자세 유지(AP)가 거의 메운다 — ${F.ap.roll.toFixed(2)}°`);
  t.ok(/LAT CG L/.test(F.L.warn) && /LAT CG R/.test(F.R.warn) && !F.eq.warn, `PFD 알림 — '${F.L.warn}' · '${F.R.warn}'`);

  // ── ⑥ 물리 고정 박자 — SIM 모드는 한 프레임(100ms)을 1/60초 걸음으로 쪼갠다 ──
  const K = await page.evaluate(`(() => { (${SIM_SETUP_SRC})(); ${SEA}
    const sf = window.simFly, dts = [], sp = simSpeed;
    window.simFly = dt => { dts.push(dt); };
    try { simSpeed = 1; const ts = performance.now(); S.lastT = ts - 100; simStep(ts, true);
      const a = dts.slice(); dts.length = 0; simSpeed = 8; S.lastT = ts - 100 + 200; simStep(ts + 200, true);
      return { n: a.length, dt: a[0], n8: dts.length, step: SIM_STEP_S }; }
    finally { window.simFly = sf; simSpeed = sp; } })()`);
  t.ok(K.n === 6 && Math.abs(K.dt - 1 / 60) < 1e-6, `100ms 프레임 → ${K.n} 걸음 × ${(K.dt * 1000).toFixed(2)}ms`);
  t.ok(K.n8 <= 40 && K.n8 >= 30, `8배속이면 걸음 수에 한계(${K.n8} ≤ 40)`);

  // ── ⑬ 윈드시어 — 앞에 마이크로버스트 · 들어가면 하강기류 · WINDSHEAR ──
  const W = await page.evaluate(`(() => { (${SIM_SETUP_SRC})(); ${SEA}
    const o = {}, ra = window.radarAltFt; window.radarAltFt = () => 500;
    try {
      wsClear(); const m = wsSpawnAhead(1.5);
      o.mid = mbAt(m, m.lat, m.lon, 500); const e = destPoint(m.lat, m.lon, 90, 0.5); o.edge = mbAt(m, e[0], e[1], 500);
      o.far = (() => { const f = destPoint(m.lat, m.lon, 90, 5); return mbAt(m, f[0], f[1], 500); })();
      // 가운데 쪽으로 들어간다(기수 북 · 셀은 앞에)
      const s0 = S.spd; o.ws = []; let spMax = s0;
      for (let i = 0; i < 40; i++) { const p = destPoint(m.lat, m.lon, 180, 0.9 - i * 0.03); S.lat = p[0]; S.lon = p[1]; envSimStep(0.25, false); spMax = Math.max(spMax, S.spd); o.ws.push(wxSim.wsOn); }
      o.w = envWsFpm(); o.on = o.ws.some(Boolean); o.warn = envSimWarns().map(w => w[0]).join(); o.turb = envSimTurbKt(); o.spMax = spMax; o.s0 = s0;
      o.gnd = (envSimStep(0.25, true), envWsFpm());
    } finally { wsClear(); window.radarAltFt = ra; wxSim.wsOn = false; wxSim.wsT = 0; }
    o.cleared = wxSim.mb.length;
    return o; })()`);
  t.ok(W.mid.w < -1000 && Math.abs(W.mid.u) < 1 && W.edge.u > 10 && Math.abs(W.far.w) < 50,
    `마이크로버스트 — 가운데 하강 ${Math.round(W.mid.w)}fpm · 가장자리 퍼지는 바람 ${Math.round(W.edge.u)}kt · 멀면 ${Math.round(W.far.w)}fpm`);
  t.ok(W.on && W.w < -500 && /WINDSHEAR/.test(W.warn) && W.turb >= 8, `들어가면 WINDSHEAR(${W.warn}) · 하강기류 ${Math.round(W.w)}fpm · 난류 ${W.turb.toFixed(0)}kt`);
  t.ok(W.spMax > W.s0 + 3, `들어가는 길 — 맞바람이 늘어 대기속도가 오른다(${W.s0} → 가장 ${W.spMax.toFixed(1)}kt)`);
  t.ok(W.gnd === 0 && W.cleared === 0, `땅 위 · 지우기 — 하강기류 0 · 남은 셀 ${W.cleared}`);

  // ── ⑰ 후류 — 큰 기체 바로 뒤 · 조금 아래 ──
  const WK = await page.evaluate(`(() => { (${SIM_SETUP_SRC})(); ${SEA}
    const o = {}, id = 98765;
    const big = { id, ac: 's92', lat: S.lat, lon: S.lon, alt: S.alt + 30, hdg: 0, spd: 60, vs: 0 };
    traffic.push(big);
    try {
      wxSim.wk.clear(); wxSim.wkT = 0; wxSim.wkRoll = 0; wxSim.wkK = 0;
      for (let i = 0; i < 10; i++) envSimStep(0.25, false);
      o.k = wxSim.wkK; o.roll = envSimRoll(); o.turb = envSimTurbKt();
      const p = (wxSim.wk.get('t' + id) || [])[0]; o.sink = p ? (S.alt + 30 - p.alt) : null; o.age = p ? p.age : null;
      // 옆으로 200m 비키면 없다
      const q = llOffM(S.lat, S.lon, 0, 200); S.lat = q[0]; S.lon = q[1];
      for (let i = 0; i < 4; i++) envSimStep(0.25, false); o.kFar = wxSim.wkK;
    } finally { const i = traffic.indexOf(big); if (i >= 0) traffic.splice(i, 1); wxSim.wk.clear(); wxSim.wkK = 0; wxSim.wkRoll = 0; }
    o.wt = { b206: ENV_AC_WT.b206, s92: ENV_AC_WT.s92, kuh: ENV_AC_WT.kuh };
    return o; })()`);
  t.ok(WK.k > 0.5 && Math.abs(WK.roll) > 3 && WK.turb > 10, `후류 조우 — 세기 ${WK.k.toFixed(2)} · 구름 ${WK.roll.toFixed(1)}° · 난류 ${WK.turb.toFixed(0)}kt`);
  t.ok(WK.sink != null && WK.sink > 0 && WK.sink < 30, `후류는 400fpm 쯤 가라앉는다 — ${WK.age}초에 ${WK.sink && WK.sink.toFixed(1)}ft`);
  t.ok(WK.kFar === 0, `옆으로 비키면 없다(${WK.kFar})`);
  t.ok(WK.wt.s92 > WK.wt.kuh && WK.wt.kuh > WK.wt.b206, `기종 무게 — 대형기일수록 세다`);

  // ── ⑧ HIFR — 함정 옆에 머물면 호스 연결 · 급유 · 벗어나면 BREAKAWAY ──
  const H = await page.evaluate(`(() => { (${SIM_SETUP_SRC})(); ${SEA}
    const o = {}, f0 = fuelLeft() + fuelRight();
    try {
      hifrToggle(true); o.st0 = hifr.st; o.vis = !!shipVisible;
      const hd = shipHdg * D2R, fwd = (typeof SHIP3D_TD !== 'undefined' ? SHIP3D_TD.fwd : -30);
      const cLat = shipLat + fwd * Math.cos(hd) / M_PER_DEG, cLon = shipLon + fwd * Math.sin(hd) / mPerDegLon(shipLat);
      let deck = 7; try { const d = shipDeckTopM(cLat, cLon); if (Number.isFinite(d)) deck = d; } catch (e) {}
      const put = (dx, dy, h) => { const n = dy * Math.cos(hd) - dx * Math.sin(hd), e = dy * Math.sin(hd) + dx * Math.cos(hd); const q = llOffM(cLat, cLon, n, e); S.lat = q[0]; S.lon = q[1]; S.alt = deck * 3.281 + h; };
      fuelSetTotal(FUEL_MAX - 600);
      put(20, 0, 30); o.pos = hifrPos(); o.in = hifrInStation(o.pos);
      for (let i = 0; i < 50; i++) { put(20, 0, 30); envSimStep(0.2, false); }   // 10초 — 아직 HOOKUP
      o.st1 = hifr.st; o.warn1 = envSimWarns().map(w => w[0]).join();
      for (let i = 0; i < 100; i++) { put(20, 0, 30); envSimStep(0.2, false); }  // 20초 더 — 연결 · 급유
      o.st2 = hifr.st; o.lb = hifr.lb; o.fuelUp = fuelLeft() + fuelRight() - (FUEL_MAX - 600);
      for (let i = 0; i < 60; i++) { put(80, 0, 30); envSimStep(0.2, false); }   // 옆으로 벗어난다
      o.st3 = hifr.st; o.out = hifrInStation(hifrPos());
    } finally { hifrToggle(false); fuelSetTotal(f0); }
    o.st4 = hifr.st;
    return o; })()`);
  t.ok(H.st0 === 'APPROACH' && H.vis && H.in && Math.abs(H.pos.dx - 20) < 1 && Math.abs(H.pos.dy) < 1 && Math.abs(H.pos.h - 30) < 1,
    `HIFR 켬 — 함정이 나오고 자리 셈(오른쪽 ${H.pos.dx.toFixed(1)}m · 앞 ${H.pos.dy.toFixed(1)}m · 갑판 위 ${H.pos.h.toFixed(0)}ft)`);
  t.ok(H.st1 === 'HOOKUP' && /HIFR HOOKUP/.test(H.warn1), `머무는 동안 HOOKUP — '${H.warn1}'`);
  t.ok(H.st2 === 'FUELING' && H.lb > 10 && Math.abs(H.fuelUp - H.lb) < 1, `25초 뒤 호스 연결 · 급유 ${Math.round(H.lb)}lb(연료에 더해짐)`);
  t.ok(H.st3 === 'BREAKAWAY' && !H.out && H.st4 === 'OFF', `자리를 벗어나면 BREAKAWAY · 끄면 OFF`);

  // ── ⑪ ⑫ 병원 헬기장 · 장애물 — 자료 수 · 경고 · Nearest ──
  const O = await page.evaluate(`(() => { (${SIM_SETUP_SRC})(); ${SEA}
    const o = {};
    o.want = OBSTACLES.reduce((n, x) => n + (Array.isArray(x.pts) ? x.pts.length : (x.rows || 1) * (x.cols || 1)), 0);
    o.n = obstList().length; o.pads = HELIPADS.length; o.nr = appHookPipe('nrObst', []).length;
    o.padsOk = HELIPADS.every(h => Number.isFinite(h.lat) && Number.isFinite(h.lon) && h.name);
    const w = obstList()[0], on0 = obst.on, ut = window.uiToast, toasts = [];
    window.uiToast = (m) => toasts.push(String(m));
    try {
      obstToggle(true);
      S.lat = w.lat; S.lon = w.lon; S.alt = Math.round(w.h / FT2M) - 50;
      o.hit = !!obstCheck(200); o.warn = obstWarns().map(x => x[0]).join(); o.toast = toasts.some(s => /OBSTACLE/.test(s));
      S.alt = Math.round(w.h / FT2M) + 800; o.hi = !!obstCheck(200);
      S.alt = 50; o.raHi = !!obstCheck(3000);
      obstToggle(false); S.alt = 50; o.off = !!obstCheck(200); o.warnOff = obstWarns().length;
    } finally { window.uiToast = ut; obstToggle(on0); obst.warn = null; }
    o.nearSorted = (() => { const L = obstNear(w.lat, w.lon, 20000); return L.length > 0 && L.every((x, i) => !i || L[i - 1].m <= x.m); })();
    return o; })()`);
  t.ok(O.n === O.want && O.nr === O.n && O.n > 0, `장애물 ${O.n}개(자료에서 센 ${O.want}) · Nearest OBST ${O.nr}`);
  t.ok(O.pads > 0 && O.padsOk, `병원 헬기장 ${O.pads}곳 — 자리 · 이름`);
  t.ok(O.hit && O.warn === 'OBSTACLE' && O.toast, `꼭대기보다 낮게 곁에 가면 OBSTACLE 알림`);
  t.ok(!O.hi && !O.raHi && !O.off && O.warnOff === 0 && O.nearSorted, `넉넉히 높거나 · 전파고도 높거나 · 끄면 조용 · 가까운 차례`);

  // CDU Nearest — HELI · OBST 탭이 있다
  const NR = await page.evaluate(`(() => { const rows = () => document.querySelectorAll('#mainContentArea .gt-row').length;
    CDU_ACT.gtNearestOpen('HELI'); const heli = rows(), hNote = /병원 헬기장/.test(document.getElementById('mainContentArea').textContent);
    CDU_ACT.gtNrCat('OBST'); const ob = rows(); CDU_ACT.gtNrCat('APT'); switchMode('HOME');
    return { heli, ob, hNote }; })()`);
  t.ok(NR.heli > 0 && NR.ob > 0 && NR.hNote, `CDU Nearest — Helipad ${NR.heli}줄 · Obstacle ${NR.ob}줄 · 대략 자리 안내`);

  // ── ⑭ METAR 구름층 — 여러 층 · 덩이 · 덮음 ──
  const C = await page.evaluate(`(() => { (${SIM_SETUP_SRC})(); ${SEA}
    const o = {}, keep = { layers: env.layers, layersCeil: env.layersCeil, ceil: env.ceil };
    try {
      const r = envFromMetar('RKXX 010000Z 27010KT 9999 FEW010 SCT025 BKN040 15/10 Q1013', 0).env;
      o.layers = (r.layers || []).map(l => l.cov + l.base);
      Object.assign(env, { layers: r.layers, layersCeil: r.ceil, ceil: r.ceil });
      o.sky = skyLayers().map(l => l.cov); o.ceil = env.ceil;
      // 덩이 몫 — 많이 덮을수록 큰 몫이 구름 속(격자 400칸)
      const frac = L => { let n = 0; for (let i = 0; i < 400; i++) { const la = 35 + (i % 20) * 0.02, lo = 130 + Math.floor(i / 20) * 0.025; if (skyInPatch(la, lo, 0, L) > 0.5) n++; } return n / 400; };
      o.few = frac({ cov: 'FEW' }); o.bkn = frac({ cov: 'BKN' }); o.ovc = frac({ cov: 'OVC' });
      o.coverLow = skyCoverAbove(500); o.coverHigh = skyCoverAbove(5000);
      o.same = skyInPatch(35.1, 130.1, 1, { cov: 'SCT' }) === skyInPatch(35.1, 130.1, 1, { cov: 'SCT' });
      // 층 속 — envCloudCo 걸이가 하얗게
      const L = skyLayers()[2]; let hit = null;
      for (let i = 0; i < 400 && !hit; i++) { const la = 35 + (i % 20) * 0.02, lo = 130 + Math.floor(i / 20) * 0.025; if (skyInPatch(la, lo, 2, L) > 0.9) hit = [la, lo]; }
      if (hit) { S.lat = hit[0]; S.lon = hit[1]; o.coIn = appHookPipe('envCloudCo', 0, (L.base + L.top) / 2); o.coBelow = appHookPipe('envCloudCo', 0, L.base - 500); }
      const r2 = envFromMetar('RKXX 010000Z 27010KT CAVOK 15/10 Q1013', 0).env; o.cavok = r2.layers.length;
    } finally { Object.assign(env, keep); }
    return o; })()`);
  t.ok(C.layers.join() === 'FEW1000,SCT2500,BKN4000' && C.sky.join() === 'FEW,SCT,BKN' && C.ceil === 4000 && C.cavok === 0,
    `METAR 층 ${C.layers.join(' · ')} → 3D 층 ${C.sky.join(' · ')} · 실링 ${C.ceil} · CAVOK 0층`);
  t.ok(C.few < C.bkn && C.bkn < C.ovc && C.ovc === 1 && C.same, `덮는 정도대로 덩이 — FEW ${(C.few * 100).toFixed(0)}% · BKN ${(C.bkn * 100).toFixed(0)}% · OVC ${(C.ovc * 100).toFixed(0)}%`);
  t.ok(C.coverLow === 0.75 && C.coverHigh === 0, `내 위 덮음 — 500ft ${C.coverLow} · 5,000ft ${C.coverHigh}`);
  t.ok(C.coIn > 0.5 && C.coBelow === 0, `층 속 덩이에 들면 하얗다(${C.coIn && C.coIn.toFixed(2)}) · 밑은 맑다`);

  // ── ⑮ ⑯ 해 · 달 · 하늘 방향 → 화면 · NVG ──
  const A = await page.evaluate(`(() => {
    const o = {};
    const noon = new Date(Date.UTC(2026, 5, 21, 3, 30)); o.sunNoon = astroSun(noon, 37, 127);
    o.sunNight = astroSun(new Date(Date.UTC(2026, 5, 21, 15, 30)), 37, 127);
    const mn = astroMoon(new Date(Date.UTC(2026, 0, 3, 12)), 37, 127); o.moonAge = mn.age; o.moonOk = Number.isFinite(mn.az) && Number.isFinite(mn.el);
    const M = { getBearing: () => 0, getPitch: () => 90, getRoll: () => 0, getVerticalFieldOfView: () => 40 };
    o.c = skyDirToScreen(M, 0, 0, 800, 600); o.r = skyDirToScreen(M, 10, 0, 800, 600); o.u = skyDirToScreen(M, 0, 10, 800, 600);
    o.back = skyDirToScreen(M, 180, 0, 800, 600);
    const M2 = { getBearing: () => 90, getPitch: () => 90, getRoll: () => 0, getVerticalFieldOfView: () => 40 };
    o.e = skyDirToScreen(M2, 90, 0, 800, 600);
    const keep = { tod: env.tod, moon: env.moon };
    try {
      env.tod = 'NIGHT'; env.moon = 2; o.moon2 = skyMoon(); o.sunN = skySun();
      env.tod = 'DAY'; o.sunD = skySun(); o.moonD = skyMoon();
      o.illum = [0, 1, 2].map(m => { env.moon = m; return envMoonIllum(); });
    } finally { Object.assign(env, keep); }
    o.cities = SKY_CITIES.length;
    return o; })()`);
  t.ok(A.sunNoon.el > 70 && A.sunNoon.el < 82 && A.sunNight.el < -20, `해 — 하지 정오 고도 ${A.sunNoon.el.toFixed(1)}° · 한밤 ${A.sunNight.el.toFixed(1)}°`);
  t.ok(A.moonOk && A.moonAge >= 0 && A.moonAge < 29.6, `달 — 자리 · 월령 ${A.moonAge.toFixed(1)}일`);
  t.ok(Math.abs(A.c.x - 400) < 0.5 && Math.abs(A.c.y - 300) < 0.5 && A.r.x > 450 && Math.abs(A.r.y - 300) < 1 && A.u.y < 250 && A.back === null && Math.abs(A.e.x - 400) < 0.5,
    `하늘 방향 → 화면 — 앞 가운데 · 오른쪽 10° x ${A.r.x.toFixed(0)} · 위 10° y ${A.u.y.toFixed(0)} · 뒤는 안 그림`);
  t.ok(A.moon2 && A.moon2.f === 0.5 && A.sunN === null && A.sunD && A.sunD.el > 8 && A.moonD === null, `밤엔 달(보름) · 낮엔 해`);
  t.ok(A.illum[0] < A.illum[1] && A.illum[1] < A.illum[2] && A.cities > 10, `달빛 세기 — 없음 ${A.illum[0]} < 반달 ${A.illum[1]} < 보름 ${A.illum[2]} · 해안 도시 ${A.cities}곳`);

  // ── ⑱ BVI · 3D 소리 · 도플러 · ㉖ 진동 ──
  const B = await page.evaluate(`(() => { (${SIM_SETUP_SRC})(); ${SEA}
    const o = {};
    o.bvi = sndBviK(60, -600, 1, false); o.fast = sndBviK(130, -600, 1, false); o.lvl = sndBviK(60, 0, 1, false);
    o.gnd = sndBviK(60, -600, 1, true); o.man = sndBviK(110, 0, 1.6, false);
    o.panR = sndPan(90); o.panL = sndPan(-90); o.panF = sndPan(0);
    o.dIn = sndDoppler(30); o.dOut = sndDoppler(-30); o.dCap = sndDoppler(1000);
    o.att = [sndAtten(100), sndAtten(1000), sndAtten(5000)];
    const nr0 = simNr; try { simNr = 80; o.rNr = fxRumbleLevels(); simNr = 100; o.rOk = fxRumbleLevels(); S.spd = simVne(); o.rVne = fxRumbleLevels(); } finally { simNr = nr0; S.spd = 60; }
    o.blades = FX_BLADES.aw189;
    return o; })()`);
  t.ok(B.bvi > 0.8 && B.fast === 0 && B.lvl === 0 && B.gnd === 0 && B.man > 0.5,
    `BVI — 60kt 600fpm 강하 ${B.bvi.toFixed(2)} · 130kt 0 · 수평 0 · 땅 0 · 급선회 ${B.man.toFixed(2)}`);
  t.ok(B.panR === 1 && B.panL === -1 && B.panF === 0 && B.dIn > 1.05 && B.dOut < 0.95 && B.dCap < 2 && B.att[0] === 1 && B.att[1] > B.att[2],
    `좌우 자리 · 도플러(다가옴 ×${B.dIn.toFixed(3)} · 멀어짐 ×${B.dOut.toFixed(3)}) · 거리 감쇠`);
  t.ok(B.rNr.s > 0.5 && B.rOk.s < 0.05 && B.rVne.w > 0.5 && B.blades === 4, `진동 — NR 80% 큰 떨림 ${B.rNr.s.toFixed(2)} · VNE 잔떨림 ${B.rVne.w.toFixed(2)} · 흰수리 날개 4`);

  // ── ⑲ SVS — 가짜 산(북쪽 5km 3,000ft) · 앞 띠 그림 ──
  const V = await page.evaluate(`(() => { (${SIM_SETUP_SRC})(); ${SEA}
    const o = {}, tf = window.terrainFtAt;
    window.terrainFtAt = (la, lo) => { const [n, e] = llNEm(S.lat, S.lon, la, lo); return n > 4000 && n < 6000 && Math.abs(e) < 3000 ? 3000 : 0; };
    try {
      S.alt = 1000; o.n = svsRay(S.lat, S.lon, 1000, 0); o.s = svsRay(S.lat, S.lon, 1000, 180);
      o.prof = svsProfile(true).length; o.active = svsActive(); o.colN = svsCol({ land: true, t: 3000 }, 1000); o.colA = svsCol({ land: true, t: 800 }, 1000); o.colOk = svsCol({ land: true, t: 100 }, 1000); o.colSea = svsCol({ land: false }, 1000);
      const cv = document.createElement('canvas'); cv.width = 400; cv.height = 300; const ctx = cv.getContext('2d');
      appHookRun('aiTerrain', ctx, 150, 8, 400, 300);
      const d = ctx.getImageData(0, 0, 400, 300).data; let red = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 150 && d[i + 1] < 80 && d[i + 3] > 0) red++;
      o.red = red;
      svsToggle(false); o.offActive = svsActive(); svsToggle(true);
    } finally { window.terrainFtAt = tf; svs.prof = null; }
    return o; })()`);
  t.ok(V.n.e > 5 && V.n.land && V.n.t === 3000 && V.s.e < 0 && !V.s.land && V.n.ok, `SVS 광선 — 북 산 올려본 각 ${V.n.e.toFixed(1)}° · 남 바다 ${V.s.e.toFixed(2)}°`);
  t.ok(V.prof === 33 && V.colN === '#c0281e' && V.colA === '#c98a12' && V.colOk === null && V.colSea === '#1f3d66', `±48° 33방향 · 내 고도보다 높으면 빨강 · 500ft 안 주황 · 바다 파랑`);
  t.ok(V.active && V.red > 50 && !V.offActive, `흰수리 PFD 자세계에 빨간 산 그림(${V.red}화소) · 끄면 쉰다`);

  // ── ⑳ 공항 이착륙 교통 — 도착 3° 길 · 출발 상승 · TCAS ──
  const T = await page.evaluate(`(() => { (${SIM_SETUP_SRC})();
    const o = {}, ap = RUNWAYS.find(a => a.rwys && a.rwys.length), r = ap.rwys[0], ws = windSpd;
    windSpd = 0;
    S.lat = (r.a[0] + r.b[0]) / 2 + 0.05; S.lon = (r.a[1] + r.b[1]) / 2; S.alt = 3000; S.hdg = 0;
    const keep = traffic.slice(), tk = { on: tfa.on, a: tfa.arrT, d: tfa.depT };
    tfa.on = true; tfa.arrT = tfa.depT = 1e9;          // 저절로 띄우지 않게 — 손으로 띄운 둘만 본다
    try {
      const R = tfaRunway(); o.R = R && { apt: R.ap.apt, id: R.id, len: R.len };
      const a = tfaSpawn('arr', R), d = tfaSpawn('dep', R);
      o.a0 = { alt: a.alt - R.el, spd: a.spd };
      const dist = () => { const [n, e] = llNEm(a.lat, a.lon, R.a[0], R.a[1]); return Math.hypot(n, e) / NM2M; };
      let gs = [];
      for (let i = 0; i < 1600 && !a.gone; i++) { trafficStep(0.25); if (!a.land && dist() > 1 && i % 40 === 0) gs.push((a.alt - R.el - 50) / dist()); }
      o.gs = gs; o.aGone = !!a.gone && !traffic.includes(a); o.aLand = !!a.land;
      o.dAlt = d.alt - R.el; o.dTurned = !!d.turned; o.dSpd = d.spd;
      o.st = ['OT', 'PA', 'TA', 'RA'].includes(d.st);
    } finally { traffic.length = 0; keep.forEach(x => traffic.push(x)); windSpd = ws; Object.assign(tfa, { on: tk.on, arrT: tk.a, depT: tk.d }); }
    return o; })()`);
  t.ok(T.R && T.R.len >= 1200, `가까운 활주로 — ${T.R && T.R.apt} ${T.R && T.R.id} (${T.R && Math.round(T.R.len)}m)`);
  t.ok(Math.abs(T.a0.alt - 3230) < 5 && T.a0.spd === 140, `도착 — 10NM · ${Math.round(T.a0.alt)}ft AGL · 140kt 에서 시작`);
  t.ok(T.gs.length >= 3 && T.gs.every(g => Math.abs(g - 318) < 60), `3° 길(NM 마다 약 318ft) — ${T.gs.map(g => Math.round(g)).join(' · ')}`);
  t.ok(T.aGone && T.aLand && T.dAlt > 2500 && T.dTurned && T.dSpd >= 125 && T.st, `착륙하면 사라짐 · 출발은 ${Math.round(T.dAlt)}ft 까지 올라 돌아 나감`);

  // ── ㉗ 바깥 창 — 카메라 방향 ──
  const OV = await page.evaluate(`(() => { const k = { h: S.hdg, p: S.pit, b: S.bnk };
    try { S.hdg = 100; S.pit = 0; S.bnk = 0;
      return { L: outViewCam('left'), R: outViewCam('right'), C: outViewCam('chin'), dirs: Object.keys(OUTVIEW_DIRS).length, open: outViewList().length };
    } finally { S.hdg = k.h; S.pit = k.p; S.bnk = k.b; } })()`);
  t.ok(Math.abs(OV.L.yaw - 20) < 1 && Math.abs(OV.R.yaw - 180) < 1 && OV.L.pitch < -5 && Math.abs(OV.C.yaw - 100) < 1 && OV.C.pitch < -50 && OV.dirs === 3 && OV.open === 0,
    `바깥 창 — 기수 100° 에서 왼쪽 ${OV.L.yaw.toFixed(0)}° · 오른쪽 ${OV.R.yaw.toFixed(0)}° · 발밑 아래 ${OV.C.pitch.toFixed(0)}°`);

  // ── ㉚ 로터 — 시동 전 처짐 · 무거우면 코닝 · 밤엔 날개 끝 불빛 ──
  const RT = await page.evaluate(`(() => { (${SIM_SETUP_SRC})(); const o = {}, k = { nr: simNr, tq: S.tq, tod: env.tod, nvg: env.nvg };
    try {
      simNr = 0; o.stop = h3ConeNow(); simNr = 100; S.tq = 0; o.idle = h3ConeNow(); S.tq = hoverPowerTq(); o.hov = h3ConeNow(); S.tq = hoverPowerTq() * 2; o.max = h3ConeNow();
      env.tod = 'DAY'; o.dayTip = h3TipLight(true); env.tod = 'NIGHT'; env.nvg = false; o.nightTip = h3TipLight(true); o.stopTip = h3TipLight(false); env.nvg = true; o.nvgTip = h3TipLight(true);
    } finally { simNr = k.nr; S.tq = k.tq; env.tod = k.tod; env.nvg = k.nvg; }
    return o; })()`);
  t.ok(RT.stop === -1 && RT.idle === 0 && Math.abs(RT.hov - 1) < 1e-6 && RT.max === 1.2, `로터 — 멈춤 처짐 ${RT.stop} · 무부하 ${RT.idle} · 호버 ${RT.hov} · 한계 ${RT.max}`);
  t.ok(RT.dayTip === 0 && RT.nightTip > 0 && RT.stopTip === 0 && RT.nvgTip > RT.nightTip, `날개 끝 불빛 — 낮 0 · 밤 ${RT.nightTip} · NVG ${RT.nvgTip}`);

  // ── 설정 줄 · 시나리오 줄 · 단추 ──
  const U = await page.evaluate(`(() => ({
    rows: ['rumble', 'svs', 'tfcApt', 'outView', 'obst'].filter(id => SET_ROWS.some(r => r.id === id)),
    scn: SCN_EMG.map(r => r[1]).filter(f => ['tfaToggle', 'obstToggle', 'wsSpawnAhead'].some(k => String(f).includes(k))).length,
    hifrBtn: !!document.getElementById('ship-menu-hifr'),
  }))()`);
  t.ok(U.rows.length >= 4 && U.scn >= 2 && U.hifrBtn, `⚙ 설정 줄 ${U.rows.join(' · ')} · 🎬 시나리오 ${U.scn}줄 · ⛵ HIFR 단추`);

  t.ok(errs.length === 0, `페이지 오류 없음${errs.length ? ' — ' + errs.slice(0, 3).join(' / ') : ''}`);
}
