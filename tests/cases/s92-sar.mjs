// S-92A SAR AFCS — js/63h-s92sar.js(RFM Supplement 04 Part 2)
//   선(The Line) ABOVE · ON · BELOW · APP1 · APP2 · MOT · ATPT(너무 가까움 · 지나치면 0) · VHLD 비퍼 · 한계 · PHLD · CHOV · 플런지 ·
//   DPT → GA · 사이클릭 · 컬렉티브 트림 해제 · MSP SAR 쪽 셋 · FMA · NAV 원천 · HOV 그림 · HOVER ALTITUDE · 실제 SIM 으로 APP2 → 호버
//   (값은 모두 지어낸 연습 값)
import { appStarted } from '../lib/env.mjs';
export const name = 'S-92 SAR AFCS';
export const ac = 's92';

export async function run(page, t) {
  const errs = [];
  page.on('pageerror', e => errs.push(String(e && e.message || e)));
  await page.waitForFunction(() => typeof s92SarStep === 'function' && typeof s92a === 'object' && typeof s92MspView === 'function', null, { timeout: 20000 });
  await appStarted(page);
  // 처음 상태 — 스위치 ON/PRI · 바람 270/10 · SIM 공중 · 모드 없음 · 기체는 멈춰 둔다(S.running false — 계산만 본다)
  const reset = (spd, agl) => page.evaluate(([spd, agl]) => {
    ['sas1', 'sas2', 'trY', 'trC', 'trK'].forEach(k => { s92c[k] = 'ON'; }); s92c.sas1p = 'PRI'; s92c.sas2p = 'PRI';
    ovhdSet('ap1', 'OUT'); ovhdSet('ap2', 'OUT'); s92AfcsFailClear(); s92a.cpl = true; s92a.pg = { 1: 'CRUS', 2: 'CRUS' };
    windSpd = 10; windDir = 270; s92SarOff(true); afcsReleaseAll(); s92sar.mk = null;
    if (!simModeOn) toggleSimMode(true, { ground: false });
    Object.assign(s92r, { hvr: 50, hovAuto: false, au: { on: false, cncl: false, t: 0, n: 0 } });
    S.alt = radarGroundFt() + agl; S.spd = spd; S.vs = 0; S.hdg = 90; S.running = false; setSimSpeed(1);
  }, [spd, agl]);

  // ── 1 걸 수 있나 — SIM 밖 · FD 없음(SAS 2 OFF) ──
  await reset(100, 600);
  const G = await page.evaluate(() => {
    const o = {};
    toggleSimMode(false); s92SarApp2(); o.noSim = s92r.m; toggleSimMode(true, { ground: false });
    S.alt = radarGroundFt() + 600; S.spd = 100; S.running = false;
    s92c.sas2 = 'OFF'; s92SarApp2(); o.noFd = s92r.m; s92c.sas2 = 'ON';
    return o;
  });
  t.ok(G.noSim === null && G.noFd === null, `SAR 모드는 SIM · FD(ATT) 에서만(SIM 밖 ${G.noSim} · SAS 2 OFF ${G.noFd})`);

  // ── 2 선(The Line) — APP2: 높이 = 50 + 2.77 × 지상속도 ──
  await reset(100, 600);
  const L = await page.evaluate(() => {
    const o = {}, g0 = radarGroundFt(), at = a => { S.alt = g0 + a; s92SarStep(0.1); return s92r.st; };
    s92SarApp2(); o.m = s92r.m; o.pg = s92a.pg[1] + '/' + s92MspView(1).lbl;
    const v = s92r.v, hL = 50 + 485 / 175 * v;
    o.above = at(hL + 100) + ':' + Math.round(simAfcsVsCmd());
    o.on = at(hL) + ':' + s92r.decel; const v1 = s92r.v; s92SarStep(1); o.dv = +(v1 - s92r.v).toFixed(2); o.onVs = Math.round(s92r.vs);
    o.below = at(hL - 100) + ':' + s92r.hold;
    o.fma = JSON.stringify(s92AfcsFma()); o.msg = s92SarMsg().map(x => x[0]).join(',');
    o.gs = v;
    return o;
  });
  t.ok(L.m === 'APP2' && L.pg === 'SAR2/SAR APP2', `APP2 걸림 · MSP SAR APP2 쪽(${L.m} · ${L.pg})`);
  t.ok(L.above === 'ABOVE:-500', `선보다 높으면 속도를 지키며 500fpm 강하(${L.above})`);
  t.ok(L.on.startsWith('ON:true') && L.dv > 1.1 && L.dv < 1.3 && L.onVs < -100 && L.onVs > -300, `선 위 — 1.2kt/s 감속 · 함께 내려감(${L.on} · ${L.dv}kt/s · ${L.onVs}fpm)`);
  t.ok(L.below.startsWith('BELOW:') && !L.below.endsWith('null'), `선보다 낮으면 높이를 지킴(${L.below})`);
  t.ok(L.fma.includes('"S":"APP2"') && L.msg.includes('APP2'), `FMA 넷째 칸 · MSP 글(${L.msg})`);

  // ── 3 APP1(80kt · 200ft) · 컬렉티브 비퍼 · 트림 해제 ──
  await reset(120, 900);
  const A1 = await page.evaluate(() => {
    const o = {};
    s92SarApp1(); o.m = s92r.m; o.H = s92r.H; o.vF = s92r.vF; o.pg = s92MspView(1).lbl;
    s92SarStep(0.1); o.vs = Math.round(simAfcsVsCmd());
    collTrimStep(1); o.H2 = s92r.H;
    forceTrim(); o.pch = s92r.pch; o.m2 = s92r.m;
    s92SarCollRel(); o.cch = s92r.cch; s92SarStep(0.1); o.m3 = s92r.m;
    return o;
  });
  t.ok(A1.m === 'APP1' && A1.H === 200 && A1.vF === 80 && A1.pg === 'SAR APP1', `APP1 — 80kt · 200ft · SAR APP1 쪽(${A1.vF} · ${A1.H} · ${A1.pg})`);
  t.ok(A1.vs === -500 && A1.H2 === 210, `APP1 선 위 강하 ${A1.vs}fpm · 컬렉티브 비퍼 +10ft(${A1.H2})`);
  t.ok(A1.pch === false && A1.m2 === 'APP1' && A1.cch === false && A1.m3 === null,
    `사이클릭 트림 해제 → 피치만 조종사(모드 그대로 ${A1.m2}) · 컬렉티브 TRIM REL 까지 → 모드 풀림(${A1.m3})`);

  // ── 4 MOT — 바람 아래로 · 750ft 위 750fpm ──
  await reset(110, 1000);
  const M = await page.evaluate(() => {
    const o = {};
    s92SarMot(); s92SarStep(0.1); o.m = s92r.m; o.ph = s92r.mot.ph; o.crs = s92r.mot.crs; o.selHdg = selHdg; o.vs = Math.round(simAfcsVsCmd());
    o.nav = JSON.stringify(s92SarNavSrc()); o.fma = s92AfcsFma().S;
    return o;
  });
  t.ok(M.m === 'MOT' && M.ph === 'DW' && M.crs === 270 && M.selHdg === 90, `MOT — 표시 · 바람(270) 아래로 기수 ${M.selHdg}(${M.ph})`);
  t.ok(M.vs === -750 && M.nav.includes('"src":"MOT"'), `MOT 750ft 위 750fpm(${M.vs}) · NAV 원천 MOT(${M.nav})`);

  // ── 5 ATPT — 너무 가까우면 안 걸림 · HOOK · 지나치면 남은 거리 0 ──
  await reset(100, 700);
  const AT = await page.evaluate(() => {
    const o = {}, east = nm => ({ lat: S.lat, lon: S.lon + nm / 60 / Math.cos(S.lat * D2R) });
    s92sar.mk = east(0.05); s92SarAtpt(); o.close = s92r.m;
    s92sar.mk = east(3); s92SarAtpt(); o.m = s92r.m; o.hook = s92r.hook; s92SarStep(0.1); o.sel = selHdg;
    o.nav = s92SarNavSrc(); o.nav = o.nav.src + '/' + o.nav.hook + '/' + o.nav.nm.toFixed(1);
    s92r.latRel = true; s92r.tgt = { lat: S.lat, lon: S.lon - 0.2 / 60 / Math.cos(S.lat * D2R) };   // 표적이 뒤로
    o.past = _srAtptSteer();
    return o;
  });
  t.ok(AT.close === null && AT.m === 'ATPT' && AT.hook === true && Math.abs(AT.sel - 90) <= 1 && AT.nav === 'ATPT/true/3.0',
    `ATPT — 0.05NM 는 너무 가까움(${AT.close}) · HOOK 3NM 으로 곧장(${AT.sel}° · ${AT.nav})`);
  t.ok(AT.past === 0, `ATPT — 표적을 지나치면 남은 거리 0(${AT.past}) → 멈춰 PHLD 로 돌아감`);

  // ── 6 VHLD · 비퍼 · 한계 · PHLD · CHOV · 플런지 ──
  await reset(10, 80);
  const H = await page.evaluate(() => {
    const o = {};
    s92SarVhld(); o.m = s92r.m; o.gspd = gspdOn; o.pg = s92MspView(1).lbl;
    const f0 = gspdRefFwd; startTrimHold('F'); stopTrimHold(); o.beep = +(gspdRefFwd - f0).toFixed(1);
    for (let i = 0; i < 80; i++) { startTrimHold('F'); stopTrimHold(); } o.fMax = gspdRefFwd;
    for (let i = 0; i < 80; i++) { startTrimHold('R'); stopTrimHold(); } o.lMax = gspdRefLat;
    gspdRefFwd = 0; gspdRefLat = 0;
    s92SarChov(); o.ch = s92r.m; s92SarCrewHat('F'); for (let i = 0; i < 4; i++) s92SarStep(0.5); o.chF = Math.round(gspdRefFwd); s92SarCrewHat(null);
    o.fma = s92AfcsFma().S;
    s92SarPlunge(true); o.pl1 = s92r.m; s92SarPlunge(false);
    s92SarPlunge(true); o.arm = s92r.phArm; s92SarPlunge(false);
    _srPhArm({ lat: S.lat, lon: S.lon + 100 / mPerDegLon(S.lat) }); s92SarStep(0.1); o.ph = s92r.m; o.ref = [gspdRefFwd, gspdRefLat].map(x => +x.toFixed(1)).join('/');
    o.hatOff = (s92SarCrewHat('F'), s92r.ch.hat);
    return o;
  });
  t.ok(H.m === 'VHLD' && H.gspd && H.pg === 'SAR HOV', `VHLD — 지상속도 유지 · SAR HOV 쪽(${H.pg})`);
  t.ok(H.beep === 1 && H.fMax === 50 && H.lMax === 25, `비퍼 한 번 1kt(${H.beep}) · 앞 50 · 옆 25 한계(${H.fMax} · ${H.lMax})`);
  t.ok(H.ch === 'CHOV' && H.chF === 15 && H.fma === 'CHOV', `CHOV — 승무원 그립 +15kt(${H.chF}) · FMA ${H.fma}`);
  t.ok(H.pl1 === 'VHLD' && H.arm === true, `플런지 — CHOV → VHLD · 다시 누르면 PHLD ARM(${H.arm})`);
  t.ok(H.ph === 'PHLD' && H.ref.startsWith('10/') && H.hatOff === null, `PHLD — 100m 앞(동쪽) 표적 쪽 앞 10kt 한계(${H.ref}) · CHOV 아니면 그립 안 들음`);

  // ── 7 DPT → GA ──
  await reset(10, 80);
  const D = await page.evaluate(() => {
    const o = {};
    s92SarVhld(); s92SarDptGa(); o.m = s92r.m; o.vs = selVS; o.vsOn = vsModeOn; o.pg = s92MspView(1).lbl;
    collTrimStep(1); o.vs2 = s92r.dpt.vs;
    const r0 = gspdRefFwd; s92SarStep(1); o.ref = Math.round((gspdRefFwd - r0) * 10) / 10;
    return o;
  });
  await reset(70, 300);
  Object.assign(D, await page.evaluate(() => {
    const o = {}; s92SarDptGa(); o.ga = s92r.m; o.gaVs = selVS; s92SarStep(1); o.gaSpd = Math.round(selSpd); return o;
  }));
  t.ok(D.m === 'DPT' && D.vs === 200 && D.vsOn && D.pg === 'SAR APP2' && D.vs2 === 250, `DPT — 200fpm(컬렉티브 비퍼 +50 → ${D.vs2}) · SAR APP2 쪽`);
  t.ok(D.ref === 2.5, `DPT — 지상속도 기준 2.5kt/s 로 오름(+${D.ref})`);
  t.ok(D.ga === 'GA' && D.gaVs === 750 && D.gaSpd >= 71 && D.gaSpd <= 73, `50 KIAS 위 DPT/GA → GA 750fpm · 80 KIAS 쪽으로(${D.gaSpd})`);

  // ── 8 HOVER ALTITUDE · VOICE CNCL · HOV 그림 · PFD 자동 HOVER ──
  await reset(0, 20);
  const W = await page.evaluate(() => {
    const o = {};
    const au = () => _srAural(performance.now());
    s92SarVhld(); au(); o.on = s92r.au.on;
    s92SarVoiceCncl(); au(); o.cncl = s92r.au.on;
    S.alt = radarGroundFt() + 40; au(); S.alt = radarGroundFt() + 20; au(); o.rearm = s92r.au.on;
    const c = document.createElement('canvas'); c.width = 600; c.height = 600; const g = c.getContext('2d'), txt = [], ft = g.fillText.bind(g);
    g.fillText = (s, x, y) => { txt.push(String(s)); ft(s, x, y); };
    s92sar.mk = { lat: S.lat + 0.001, lon: S.lon }; o.draw = s92SarHovDraw(g, 300, 300, 200); o.txt = txt.join('|');
    s92r.hovAuto = true; o.fmt = s92SarPfdFmt('FULL'); s92SarHovClr(); o.fmt2 = s92SarPfdFmt('FULL');
    return o;
  });
  t.ok(W.on === true && W.cncl === false && W.rearm === true, `HOVER ALTITUDE — 30ft 아래 켜짐 · VOICE CNCL 끔 · 35ft 위로 갔다 오면 다시(${W.rearm})`);
  t.ok(W.draw === true && /RA/.test(W.txt) && /NM/.test(W.txt), `HOV 쪽 그림(${W.txt.slice(0, 80)})`);
  t.ok(W.fmt === 'HOVER' && W.fmt2 === 'FULL', `결합 접근 50kt 아래 PFD 저절로 HOVER · 손으로 고르면 그대로(${W.fmt} → ${W.fmt2})`);

  // ── 9 실제 SIM — APP2 로 내려와 호버(VHLD) ──
  await reset(60, 260);
  // 시간은 검사가 직접 흘린다(0.1초 × 8배속씩) — CI 가 바빠 한 박자가 0.5초를 넘으면 앱 고리는 그 박자를 건너뛰어
  // (07-sim.js simStep) 시뮬 시간이 거의 흐르지 않았다(main CI 에서 60초 동안 호버까지 못 감)
  const F = await page.evaluate(() => {
    s92SarApp2(); S.running = true; setSimSpeed(8);
    let ts = performance.now(); S.lastT = ts; const tr = [];
    for (let i = 0; i < 300 && s92r.m && s92r.m !== 'VHLD'; i++) {
      if (i % 25 === 0) tr.push(`${s92r.m}/${s92r.st} v=${s92r.v.toFixed(1)} gs=${s92SarGs().toFixed(1)} ra=${Math.round(radarAltFt())} pch=${s92r.pch} cch=${s92r.cch} gsp=${s92r.gsp}`);
      ts += 100; simStep(ts, true);
    }
    S.running = false; S.lastT = null;
    return { m: s92r.m, ra: Math.round(radarAltFt()), gs: +s92SarGs().toFixed(1), crht: selCrht, tr: tr.join(' | ') };
  });
  if (F.m !== 'VHLD') console.log('  APP2 흐름 —', F.tr);
  await page.evaluate(() => { setSimSpeed(1); s92SarOff(true); afcsReleaseAll(); });
  t.ok(F.m === 'VHLD' && F.crht === 50 && F.ra > 30 && F.ra < 80 && F.gs < 5, `APP2 → 호버 VHLD · RALT 50(${F.ra}ft · ${F.gs}kt)`);

  t.ok(errs.length === 0, `페이지 오류 없음${errs.length ? ' — ' + errs.slice(0, 3).join(' / ') : ''}`);
}
