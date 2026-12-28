// FCP 노브 · 버튼(01-state.js · 07-sim.js) — IAS · HDG · CR.HT 는 돌리면 기준만 · 누르면 켜고 끔 · UPLIM · DH 고도 경고(RA/BARO) ·
// NAVD CPL(±50° · RNP 안 결합 / 밖 무장) · BARO STD ⇄ QNH · CRS(FMS 는 OBS 때만) · ALT.A 중 VS 누르면 VS 로
export const name = 'FCP 노브 · 경고';

export async function run(page, t) {
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms)), o = {};
    try { if (typeof simModeOn !== 'undefined' && simModeOn) toggleSimMode(false); } catch (e) { /* 절차 훈련판 */ }
    const push = k => document.querySelector(`#fcp-simple [data-k="${k}"] .fks-push`).click();
    const fma = () => { const seen = [], f = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (x, ...a) { seen.push(String(x)); return f.call(this, x, ...a); };
      try { drawPFD(); } finally { CanvasRenderingContext2D.prototype.fillText = f; } return seen; };
    // ① HDG — 돌리면 버그만 · 누르면 그 버그로 걸고 · 다시 누르면 푼다
    if (navApOn) toggleNavAp(); if (hdgSelOn) hdgRelease(); fcpPre.hdg = false;
    S.spd = 100; S.hdg = 90; selHdg = 90; for (let i = 0; i < 30; i++) applyDelta('hdg', 1);   // HDG 는 45kt 이상에서 건다
    o.hdg = { sel: selHdg, on: hdgSelOn }; push('hdg'); o.hdg2 = { sel: selHdg, on: hdgSelOn }; push('hdg'); o.hdgOff = !hdgSelOn;
    // ② IAS — 돌리면 기준만 · 누르면 건다(절차 훈련: 그 속도로)
    if (iasModeOn()) fcpSync('ias'); fcpPre.ias = false; S.spd = 100;
    for (let i = 0; i < 20; i++) applyDelta('spd', 1);
    o.ias = { sel: selSpd, spd: S.spd, on: iasModeOn() }; push('ias'); o.ias2 = { spd: S.spd, on: iasModeOn() }; push('ias'); o.iasOff = !iasModeOn();
    // ③ CR.HT — 돌리면 기준만 · 누르면 그 높이로 걸고 · 다시 누르면 푼다
    if (crhtOn) toggleCrht(); fcpPre.crht = false;
    for (let i = 0; i < 5; i++) applyDelta('crht', 10);
    o.crht = { on: crhtOn, sel: selCrht }; push('crht'); o.crht2 = { on: crhtOn, sel: selCrht }; push('crht'); o.crhtOff = !crhtOn;
    // ④ UPLIM · DH — 경계 고도 · 누르면 RA ⇄ BARO · 넘으면 경고(UPLIM · LOW ALTITUDE)
    altLim.up.v = 0; altLim.dh.v = 0; altLim.up.src = 'BARO'; altLim.dh.src = 'RA';
    S.alt = 1000; applyDelta('uplim', 1); o.up0 = altLim.up.v; for (let i = 0; i < 4; i++) applyDelta('uplim', 1); o.up1 = altLim.up.v;
    push('uplim'); o.upSrc = altLim.up.src; push('uplim'); o.upSrc2 = altLim.up.src;
    const n0 = altLimAlertCount; S.alt = altLim.up.v + 50; altLimTick(); altLimTick(); o.upAlert = altLimAlertCount - n0; o.upMsg = pfdMsgs().some(m => m.t === 'UPLIM');
    S.alt = altLim.up.v - 100; altLimTick(); o.upClr = !altLim.up.over;
    altLim.dh.v = 0; altLim.dh.src = 'BARO'; altLim.dh.v = 500; S.alt = 400; altLimTick(); o.dhMsg = pfdMsgs().some(m => m.t === 'LOW ALTITUDE' && m.c === '#ff3030'); S.alt = 1000; altLimTick();
    altLim.up.v = 0; altLim.dh.v = 0; fcpsSync(); o.offTxt = document.getElementById('fks-uplim').textContent;
    // ⑤ BARO — 누르면 STD, 다시 누르면 앞의 QNH
    window._qnhHpa = 1005; fcpsBaroStd(); o.baro1 = window._qnhHpa; fcpsBaroStd(); o.baro2 = window._qnhHpa;
    window._qnhHpa = window._qnhAct; baroManual = false;   // 고도계를 실제 기압으로 되돌린다(아래 ALT.A 는 계기 고도로 잰다)
    // ⑥ ALT.A 가는 중 VS 누르면 — ALT 무장만 거두고 VS 로
    S.alt = 1000; altHoldOn = false; vsModeOn = false; altaSel = 3000; selVS = 800; altaPush();
    o.arm = altArmed && vsModeOn; vsPush(); o.vsOnly = vsModeOn && !altArmed && selVS === 800; vsPush();
    // ⑦ NAVD CPL — 코스에서 50° 넘게 벗어나 다가가면 무장(흰) · 들어오면 결합
    if (navApOn) toggleNavAp(); navArmed = false;
    try { clearFP(); } catch (e) { /* */ }
    navSrc = 'FMS'; obsOn = false; rnp = 1.0;
    pushWP({ ident: 'NAVT', lat: S.lat + 0.3, lon: S.lon }); selectWP(S.wps.length - 1); updateNav();
    const crs = activeCrs();
    //   코스 0.5NM 오른쪽(RNP 안)에서 — 90° 는 코스에서 멀어지는 쪽이라 무장만(코스 쪽으로 90° 면 RNP 안에서 결합한다 — 검사 'NAV 무장 → 결합')
    const side = (on) => { if (on) { side.p = [S.lat, S.lon]; const q = destPoint(S.lat, S.lon, normA(crs + 90), 0.5); S.lat = q[0]; S.lon = q[1]; } else { [S.lat, S.lon] = side.p; } updateNav(); };
    side(true);
    S.hdg = normA(crs + 90); document.getElementById('fks-navd').click();
    o.nav1 = { armed: navArmed, on: navApOn, fmaArm: fma().includes('NAV') };
    S.hdg = normA(crs + 20); navArmStep();
    o.nav2 = { armed: navArmed, on: navApOn };
    side(false);
    document.getElementById('fks-navd').click(); o.navOff = !navApOn;
    // 코스선에서 RNP 보다 멀면(기수는 맞아도) 무장
    rnp = 0.1; const [la, lo] = destPoint(S.lat, S.lon, normA(crs + 90), 2); const sl = S.lat, so = S.lon; S.lat = la; S.lon = lo; updateNav();
    S.hdg = crs; document.getElementById('fks-navd').click(); o.navFar = navArmed && !navApOn; navArmed = false; S.lat = sl; S.lon = so; rnp = 1.0;
    // ⑧ NAV · HDG 는 같은 롤 축 — 함께 켜지지 않는다
    //   HDG 를 건 채 NAVD 를 무장(코스에서 멀어지는 90°)하면 HDG(녹) + NAV 무장(흰) · 코스를 잡으면 HDG 가 꺼지고 NAVD 만
    const lit = k => { fcpsSync(); const c = document.querySelector(`#fcp-simple [data-k="${k}"]`) || document.getElementById('fks-' + k); return !!(c && c.classList.contains('on')); };
    if (!hdgSelOn) fcpSync('hdg');
    side(true);
    S.hdg = normA(crs + 90); document.getElementById('fks-navd').click();
    o.ex1 = { hdg: hdgSelOn, arm: navArmed, nav: navApOn, litH: lit('hdg'), litN: lit('navd') };
    S.hdg = normA(crs + 20); navArmStep();
    o.ex2 = { hdg: hdgSelOn, nav: navApOn, litH: lit('hdg'), litN: lit('navd'), fmaNav: fma().includes('NAV') };
    side(false);
    // NAV 중에 다른 길로 HDG 를 켜도(시뮬 한 박자 지나면) 둘이 함께 남지 않는다
    { const run = S.running, lt = S.lastT; S.running = true; S.lastT = null; hdgSelOn = true; let T = performance.now(); simStep(T, true); T += 50; simStep(T, true);
      o.ex3 = { hdg: hdgSelOn, nav: navApOn, litH: lit('hdg') }; S.running = run; S.lastT = lt; }
    // NAV 중 HDG 노브로 버그를 옮기고 HDG 를 누르면 — NAV 가 풀리고 그 버그로 HDG
    const bug = ((Math.round(selHdg) + 40 + 359) % 360) + 1;
    for (let i = 0; i < 40; i++) applyDelta('hdg', 1);
    push('hdg'); o.ex4 = { hdg: hdgSelOn, nav: navApOn, sel: Math.round(selHdg), bug, litH: lit('hdg'), litN: lit('navd') };
    // 다시 NAVD 를 걸면 HDG 가 꺼진다 · 그 상태에서 HDG 를 누르면 NAV 가 풀리고 지금 헤딩 유지
    S.hdg = normA(crs + 10); document.getElementById('fks-navd').click(); o.ex5 = { hdg: hdgSelOn, nav: navApOn };
    const h0 = ((Math.round(hdgInd()) + 359) % 360) + 1; push('hdg'); o.ex6 = { hdg: hdgSelOn, nav: navApOn, sel: Math.round(selHdg), h0 };
    if (hdgSelOn) hdgRelease(); navArmed = false;
    // CRS 누름 — FMS 에서 OBS 가 꺼져 있으면 코스 그대로
    const c0 = S.crs; S.lat += 0.05; fcpSync('crs'); o.crsKeep = S.crs === c0; S.lat -= 0.05;
    try { clearFP(); } catch (e) { /* */ }
    return o;
  });
  t.ok(r.hdg.sel === 120 && !r.hdg.on && r.hdg2.on && r.hdg2.sel === 120 && r.hdgOff, `HDG — 돌리면 버그만(120°, 꺼진 채) · 누르면 그 버그로 걸고 · 다시 누르면 푼다`);
  t.ok(r.ias.sel === 120 && r.ias.spd === 100 && !r.ias.on && r.ias2.on && r.ias2.spd === 120 && r.iasOff, `IAS — 돌리면 기준만(120kt, 속도 그대로) · 누르면 건다 · 다시 누르면 푼다 (${JSON.stringify(r.ias)})`);
  t.ok(!r.crht.on && r.crht2.on && r.crht2.sel === r.crht.sel && r.crhtOff, `CR.HT — 돌리면 기준만(${r.crht.sel}ft) · 누르면 그 높이로 걸고 · 다시 누르면 푼다`);
  t.ok(r.up0 === 1000 && r.up1 === 1400 && r.upSrc === 'RA' && r.upSrc2 === 'BARO', `UPLIM — 처음 돌리면 지금 고도 언저리(${r.up0}) · 100ft 씩(${r.up1}) · 누르면 RA ⇄ BARO`);
  t.ok(r.upAlert === 1 && r.upMsg && r.upClr && r.dhMsg, 'UPLIM 위로 올라서면 한 번 경고 + PFD UPLIM · 돌아오면 풀림 · DH 아래면 CAS LOW ALTITUDE(적)');
  t.ok(/^OFF/.test(r.offTxt), `0 까지 돌리면 OFF (${r.offTxt})`);
  t.ok(r.baro1 === 1013.25 && r.baro2 === 1005, `BARO 누름 — STD(${r.baro1}) ⇄ 앞의 QNH(${r.baro2})`);
  t.ok(r.arm && r.vsOnly, 'ALT.A 가는 중 VS 를 누르면 ALT 무장만 거두고 VS 로(승강률 그대로)');
  t.ok(r.nav1.armed && !r.nav1.on && r.nav1.fmaArm && !r.nav2.armed && r.nav2.on && r.navOff, `NAVD CPL — 코스에서 멀어지는 90° 면 무장(흰 NAV) · 20° 로 들어오면 결합 · 누르면 해제 (${JSON.stringify(r.nav1)} → ${JSON.stringify(r.nav2)})`);
  t.ok(r.navFar, 'NAVD CPL — 기수는 맞아도 코스선에서 RNP 밖이면 무장만');
  t.ok(r.crsKeep, 'CRS 누름 — FMS 에서 OBS 가 꺼져 있으면 비행계획 코스 그대로');
  t.ok(r.ex1.hdg && r.ex1.arm && !r.ex1.nav && r.ex1.litH && !r.ex1.litN, `HDG 중 NAVD 무장 — HDG 는 그대로 몰고(녹) NAV 는 무장만 (${JSON.stringify(r.ex1)})`);
  t.ok(!r.ex2.hdg && r.ex2.nav && !r.ex2.litH && r.ex2.litN && r.ex2.fmaNav, `코스를 잡으면 NAV 만 — HDG 는 꺼진다(같은 롤 축 · FCP HDG 불 꺼짐 · FMA NAV) (${JSON.stringify(r.ex2)})`);
  t.ok(!r.ex3.hdg && r.ex3.nav && !r.ex3.litH, `NAV 중 다른 길로 HDG 를 켜도 함께 남지 않는다 (${JSON.stringify(r.ex3)})`);
  t.ok(r.ex4.hdg && !r.ex4.nav && r.ex4.sel === r.ex4.bug && r.ex4.litH && !r.ex4.litN, `NAV 중 노브로 버그를 옮기고 HDG 를 누르면 NAV 가 풀리고 그 버그로 HDG (${JSON.stringify(r.ex4)})`);
  t.ok(!r.ex5.hdg && r.ex5.nav && r.ex6.hdg && !r.ex6.nav && r.ex6.sel === r.ex6.h0, `NAVD 를 다시 걸면 HDG 꺼짐 · HDG 를 누르면 NAV 가 풀리고 지금 헤딩 유지 (${JSON.stringify(r.ex5)} → ${JSON.stringify(r.ex6)})`);
}
