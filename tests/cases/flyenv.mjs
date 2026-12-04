// 묶음 4 — 비행 · 환경
//   16 함정 상하 운동(heave) — 바다 상태만큼 · 갑판 높이 · 3D 모형이 함께 오르내린다 · 롤 · 피칭 세기가 느리게 바뀐다
//   17 하강풍 물보라 — 바람이 세면 쓸려 간다 · 아래가 짙다 · 시정(m)
//   18 블랙홀 — 달 없는 밤바다(NVG 없이)는 수평선이 하늘과 같은 빛 · 달 · NVG 면 보인다
//   19 기종별 난류 — 가벼울수록 크게(팬더 > 흰수리 > S-92) · 20 기종별 OEI — 남은 엔진 몫(S-92 · KA-32 > 흰수리 > 팬더)
export const name = '비행 · 환경 묶음 4';

export async function run(page, t) {
  await page.waitForFunction(() => typeof shipMotion === 'function' && typeof envSky === 'function' && typeof simTurbStep === 'function', null, { timeout: 30000 });

  // ── 16 ──
  const H = await page.evaluate(() => {
    const keep = { r: shipRollAmp, p: shipPitchAmp, h: shipHeaveAmp, t: shipMotT, sea: env.sea };
    envSet({ sea: 5 });
    const o = { amp: shipHeaveAmp, roll: shipRollAmp, saved: JSON.parse(localStorage.getItem('shipMotion') || '{}').h };
    let hmax = 0, rmax = 0, rmin = 1e9, same = true;
    for (let i = 0; i < 1200; i++) {
      shipMotT = i * 0.1; const m = shipMotion();
      hmax = Math.max(hmax, Math.abs(m.heave)); rmax = Math.max(rmax, Math.abs(m.roll));
      if (Math.abs(shipHeaveAt(0, 0, SHIP3D_DECK) - m.heave) > 1e-9) same = false;
    }
    // 롤 봉우리(9초 주기)마다의 세기 — 느린 물결로 달라진다
    for (let k = 0; k < 12; k++) { shipMotT = 9 * k + 2.25; rmin = Math.min(rmin, Math.abs(shipMotion().roll)); }
    o.hmax = hmax; o.rmax = rmax; o.rmin = rmin; o.same = same;
    envSet({ sea: 0 }); o.calm = shipHeaveAmp === 0 && !shipMotionOn();
    envSet({ sea: keep.sea }); shipRollAmp = keep.r; shipPitchAmp = keep.p; shipHeaveAmp = keep.h; shipMotT = keep.t; shipMotionSave();
    return o;
  });
  t.ok(H.amp === 1.6 && H.saved === 1.6, `16 바다 상태 5 — 함정 상하 ±${H.amp}m(저장 ${H.saved})`);
  t.ok(H.hmax > 1.2 && H.hmax <= 1.6 + 1e-9 && H.same, `16 상하 — 갑판 가운데가 그만큼 오르내린다(최대 ${H.hmax.toFixed(2)}m · 착함 바닥과 같다 ${H.same})`);
  t.ok(H.rmax > H.roll && H.rmin < H.roll * 0.95, `16 롤 세기가 느리게 바뀐다(봉우리 ${H.rmin.toFixed(1)} ~ ${H.rmax.toFixed(1)}° · 설정 ${H.roll}°)`);
  t.ok(H.calm, '16 바다 상태 0 — 흔들림 없음');

  // ── 17 ──
  const D = await page.evaluate(async () => {
    const keep = { dk: window.downwashK, os: window.downwashOverSea, hs: window.heli3dShown, w: windSpd, sea: env.sea };
    window.downwashK = () => 1; window.downwashOverSea = () => true; window.heli3dShown = () => false;
    const run = n => { for (let i = 0; i < n; i++) envDustStep(); return envDustOp; };
    env.sea = 3;
    windSpd = 0; envDustOp = 0; const calm = run(80);
    windSpd = 35; const windy = run(80);
    const el = document.querySelector('#map3d .env-dust');
    const mask = el ? (getComputedStyle(el).maskImage || getComputedStyle(el).webkitMaskImage || '') : '';
    envDustOp = 0.9; const v9 = envDustVisM(); envDustOp = 0; const v0 = envDustVisM();
    Object.assign(window, { downwashK: keep.dk, downwashOverSea: keep.os, heli3dShown: keep.hs }); windSpd = keep.w; env.sea = keep.sea; run(80);
    return { calm, windy, kind: el && el.className, mask, v9, v0: v0 === Infinity };
  });
  t.ok(D.calm > 0.7 && D.windy < D.calm * 0.45, `17 물보라 — 바람 없음 ${D.calm.toFixed(2)} · 35kt 면 쓸려 간다 ${D.windy.toFixed(2)}`);
  t.ok(/spray/.test(D.kind) && /gradient/.test(D.mask), `17 물보라 — 아래(수면 쪽)가 짙다(${D.mask.slice(0, 40)}…)`);
  t.ok(D.v9 >= 15 && D.v9 <= 40 && D.v0, `17 물보라 속 시정 약 ${D.v9}m · 없으면 무한`);

  // ── 18 ──
  const B = await page.evaluate(() => {
    const keep = { tod: env.tod, nvg: env.nvg, moon: env.moon, sa: window._envSeaAt };
    window._envSeaAt = () => true;
    const st = () => { envBhStep(); return { on: envBhOn, cls: document.documentElement.classList.contains('env-bh'), hz: envSky()['horizon-color'], sky: envSky()['sky-color'], fog: envSky()['fog-color'] }; };
    envSet({ tod: 'NIGHT', nvg: false, moon: 0 }); const dark = st();
    envSet({ moon: 2 }); const moon = st();
    envSet({ moon: 0, nvg: true }); const nvg = st();
    envSet({ nvg: false, tod: 'DAY' }); const day = st();
    window._envSeaAt = () => false; envSet({ tod: 'NIGHT' }); const land = st();
    window._envSeaAt = keep.sa; envSet({ tod: keep.tod, nvg: keep.nvg, moon: keep.moon || 0 }); envBhStep();
    return { dark, moon, nvg, day, land };
  });
  t.ok(B.dark.on && B.dark.cls && B.dark.hz === B.dark.sky && B.dark.fog === B.dark.sky, `18 달 없는 밤바다 — 블랙홀(수평선 ${B.dark.hz} = 하늘 ${B.dark.sky})`);
  t.ok(!B.moon.on && B.moon.hz !== B.moon.sky && !B.nvg.on && !B.day.on && !B.land.on, `18 보름달(수평선 ${B.moon.hz}) · NVG · 낮 · 땅 위에서는 블랙홀이 아니다`);

  // ── 19 · 20 ──
  const K = await page.evaluate(() => {
    const keep = { g: window.envGustKt, ak: window.simTurbAcK, ok: window.simOeiAcK, eng: simEng, ph: simTurb.ph };
    window.envGustKt = () => 20;
    const amp = k => { window.simTurbAcK = () => k; simTurb.ph = 0; let m = 0; for (let i = 0; i < 600; i++) { simTurbStep(0.05, false); m = Math.max(m, Math.abs(simTurb.r)); } return m; };
    const a = { as565: amp(TURB_AC.as565), aw189: amp(TURB_AC.aw189), s92: amp(TURB_AC.s92) };
    window.simTurbAcK = keep.ak; window.envGustKt = keep.g; simTurb.ph = keep.ph;
    const own = simTurbAcK();
    simEng = 1;
    const lim = k => { window.simOeiAcK = () => k; return { lim: simOeiTqLim(), av: simEngAvail() }; };
    const o = { s92: lim(OEI_AC.s92), ka32: lim(OEI_AC.ka32), aw189: lim(OEI_AC.aw189), as565: lim(OEI_AC.as565) };
    window.simOeiAcK = keep.ok; simEng = keep.eng;
    return { a, own, o, ac: AC_TYPE, tbl: OEI_AC };
  });
  t.ok(K.a.as565 > K.a.aw189 * 1.2 && K.a.aw189 > K.a.s92 * 1.15 && K.own === 1,
    `19 같은 돌풍(20kt) — 롤 흔들림 팬더 ${K.a.as565.toFixed(1)}° > 흰수리 ${K.a.aw189.toFixed(1)}° > S-92 ${K.a.s92.toFixed(1)}°`);
  const r = (x, y) => x / y;
  t.ok(Math.abs(r(K.o.s92.av, K.o.aw189.av) - 1.12) < 0.01 && Math.abs(r(K.o.as565.av, K.o.aw189.av) - 0.88) < 0.01 && K.o.ka32.av > K.o.aw189.av,
    `20 OEI — 남은 엔진 몫(흰수리 ${K.o.aw189.av.toFixed(1)}%) S-92 ${K.o.s92.av.toFixed(1)} · KA-32 ${K.o.ka32.av.toFixed(1)} · 팬더 ${K.o.as565.av.toFixed(1)}`);
  t.ok(K.o.s92.lim > K.o.aw189.lim && K.o.as565.lim < K.o.aw189.lim, `20 OEI 토크 한계도 기종대로(${K.o.as565.lim.toFixed(0)} · ${K.o.aw189.lim.toFixed(0)} · ${K.o.s92.lim.toFixed(0)}%)`);

  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile|WebGL|webgl/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
