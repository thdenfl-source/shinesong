// 보완 24 · 27 · 36 · 39 — 착빙 보강 · 해무 · 조종간 데드존/곡선 · (자동 화질은 map3d 검사) · SIM Mode 새 창의 떠 있는 창
export const name = '보완 착빙 · 해무 · 조종간 곡선 · 새 창';

export async function run(page, t) {
  await page.waitForFunction(() => typeof envIceStep === 'function' && typeof envSeaFogStep === 'function' && typeof joyAxCurve === 'function', null, { timeout: 30000 });

  // ── 24 착빙 — 세기 · 앞유리 · 로터 얼음 떨어짐 · 진동 ──
  const ice = await page.evaluate(() => {
    const o = {}, ep = engParams;
    window.engParams = () => Object.assign({}, ep(), { nr: 100, e1: Object.assign({}, ep().e1, { ng: 95 }), e2: Object.assign({}, ep().e2, { ng: 95 }) });
    const save = { alt: S.alt, run: S.running };
    try {
      envSet({ oat: -5, ceil: 500, ctop: 3000, iceSev: 1 }); S.alt = 1500;
      ovhdSet('wsPlt', 'OFF'); ovhdSet('wsCplt', 'ON'); ovhdSet('pitotHeat', 'AUTO');
      const reset = () => Object.assign(envIce, { acc: 0, eng: { 1: 0, 2: 0 }, ws: { L: 0, R: 0 }, shed: 0, shedN: 0, _shedNext: 0, pitot: false });
      reset(); for (let i = 0; i < 30; i++) envIceStep(1); o.light = envIce.acc;
      reset(); envSet({ iceSev: 3 }); for (let i = 0; i < 30; i++) envIceStep(1); o.severe = envIce.acc;
      o.cond = envIce.cond; o.wsR = envIce.ws.R; o.wsL = envIce.ws.L;
      ovhdSet('wsPlt', 'ON'); for (let i = 0; i < 40; i++) envIceStep(1); o.wsMelt = envIce.ws.R;
      // 로터 얼음 떨어짐 — 35% 넘게 쌓이면
      envIce.acc = 0.6; envIce._shedNext = 0.5; o.vib0 = iceVibAmp(); envIceStep(1);
      o.shedN = envIce.shedN; o.acc2 = envIce.acc; o.vibShed = iceVibAmp(); o.ck = typeof ckVibAmp === 'function';
      o.panel = (() => { toggleEnvPanel(); const w = document.getElementById('env-wrap'); const r = { sev: !!w.querySelector('[data-env="iceSev:3"].on'), note: w.querySelector('[data-envv="ice"]').textContent }; w.style.display = 'none'; return r; })();
      reset(); envSet({ oat: 'auto', ceil: 0, ctop: 0, iceSev: 2 }); ovhdSet('wsPlt', 'OFF'); ovhdSet('wsCplt', 'OFF');
    } finally { window.engParams = ep; S.alt = save.alt; S.running = save.run; }
    return o;
  });
  t.ok(ice.cond && ice.severe > ice.light * 3.5, `착빙 세기 — '심함' 이 '약' 보다 4배 빨리 쌓인다 (${(ice.light * 100).toFixed(0)}% → ${(ice.severe * 100).toFixed(0)}% · 30초)`);
  t.ok(ice.wsR > 0.2 && ice.wsL === 0 && ice.wsMelt === 0, `앞유리 — 방빙을 끈 쪽(PLT)만 언다(${(ice.wsR * 100).toFixed(0)}%) · 켜면 녹는다`);
  t.ok(ice.shedN === 1 && ice.acc2 < 0.4 && ice.vibShed > ice.vib0 + 0.2 && ice.ck, `로터 얼음 떨어짐 — 착빙이 줄고(${(ice.acc2 * 100).toFixed(0)}%) 진동이 커진다(${ice.vib0.toFixed(2)} → ${ice.vibShed.toFixed(2)})`);
  t.ok(ice.panel.sev && /앞유리/.test(ice.panel.note) && /떨어짐 1번/.test(ice.panel.note), `ENV 창 — 착빙 세기 · 앞유리 · 떨어짐 (${ice.panel.note.slice(0, 60)}…)`);

  // ── 27 해무 — 바다 위만 · 해안선에서 갑자기 · 윗면 위는 맑다 · IIMC 판정 ──
  const fog = await page.evaluate(() => {
    const o = {}, te = _tcElev, save = { alt: S.alt, run: S.running, vis: env.vis };
    try {
      envSet({ vis: 0, seaFog: 600, seaFogVis: 0.2, seaFogIimc: false });
      window._tcElev = () => 120;                                  // 땅 위
      S.alt = 300; envSeaFogStep(10); o.land = envSeaFog.d; o.landVis = envVisKm();
      window._tcElev = () => 0;                                    // 바다 위
      envSeaFogStep(0.5); o.edge = envSeaFog.d;                    // 2.5초에 걸쳐 짙어진다
      for (let i = 0; i < 10; i++) envSeaFogStep(1); o.sea = envSeaFog.d; o.seaVis = envVisKm(); o.blend = envSky()['fog-ground-blend'];
      o.moist = envMoisture();
      S.alt = 1200; for (let i = 0; i < 10; i++) envSeaFogStep(1); o.above = envSeaFog.d;
      // IIMC — 안개 속으로 들어가면 판정을 건다(환경은 그대로)
      envSet({ seaFogIimc: true }); S.running = true; S.alt = 400;
      for (let i = 0; i < 10; i++) envSeaFogStep(1);
      o.iimc = iimc.on; o.safe = iimc.safeAlt; o.snap = iimc.snap; o.envKept = env.vis === 0 && env.ceil === 0;
      if (iimc.on) iimcEnd('', { quiet: true });
    } finally { window._tcElev = te; S.alt = save.alt; S.running = save.run; envSet({ vis: save.vis, seaFog: 0, seaFogIimc: false }); envSeaFogStep(10); }
    o.after = envSeaFog.d;
    return o;
  });
  t.ok(fog.land === 0 && fog.landVis === 0, '해무 — 땅 위는 맑다');
  t.ok(fog.edge > 0.1 && fog.edge < 0.6 && fog.sea > 0.95 && Math.abs(fog.seaVis - 0.2) < 0.02 && fog.blend < 0.05,
    `바다로 나가면 몇 초에 짙어져 시정 ${Math.round(fog.seaVis * 1000)}m (${fog.edge.toFixed(2)} → ${fog.sea.toFixed(2)})`);
  t.ok(fog.moist > 0, '해무 속은 습기(결빙 조건이 된다)');
  t.ok(fog.above === 0, '안개 윗면(600ft) 위로 오르면 맑다');
  t.ok(fog.iimc && fog.safe === 800 && fog.snap === null && fog.envKept, `IIMC 판정 함께 — 안개에 들면 판정을 건다(안전고도 ${fog.safe}ft · 환경은 그대로)`);
  t.eq(fog.after, 0, '해무를 끄면 걷힌다');

  // ── 36 조종간 — 축마다 데드존 · 감도 곡선 · 설정 화면 ──
  const joy = await page.evaluate(() => {
    const o = {}, keep = JSON.stringify(joyAxes);
    try {
      joyAxes = { roll: { i: 0 }, coll: { i: 2, abs: true } };
      const a = joyAxes.roll;
      o.def = [joyAxCurve(a, 0.07), +joyAxCurve(a, 1).toFixed(3)];
      joyAxTune('roll', 'dz', 1); o.dz = a.dz; o.inDz = joyAxCurve(a, 0.09);
      for (let i = 0; i < 4; i++) joyAxTune('roll', 'ex', 1); o.ex = a.ex;
      const lin = (0.55 - a.dz) / (1 - a.dz); o.mid = joyAxCurve(a, 0.55); o.lin = lin; o.full = joyAxCurve(a, 1); o.neg = joyAxCurve(a, -1);
      for (let i = 0; i < 30; i++) joyAxTune('roll', 'dz', 1); o.dzMax = a.dz;
      o.lbl = joyAxLabel('roll'); o.saved = JSON.parse(localStorage.getItem('joyAxes')).roll.ex;
      selectPanel('right', 'cdu', true); switchMode('JOYSTICK');
      const tune = document.querySelectorAll('.joy-tune'); o.rows = tune.length; o.svg = !!document.querySelector('[data-joyd="roll"]');
      document.querySelector('[data-act="joyAxTuneResetAct"]').click(); o.reset = [joyAxes.roll.dz, joyAxes.roll.ex];
      document.querySelector('[data-act="joyAxTuneAct"][data-arg=\'["roll","ex",1]\']').click(); o.click = joyAxes.roll.ex;
      switchMode('HOME');
    } finally { joyAxes = JSON.parse(keep); joyAxSave(); }
    return o;
  });
  t.ok(joy.def[0] === 0 && joy.def[1] === 1, '기본 — 데드존 8% · 곧은 선(끝은 100%)');
  t.ok(joy.dz === 0.1 && joy.inDz === 0 && joy.dzMax === 0.3, `데드존 — 한 칸 2% · 30% 까지 (${joy.dz} · 최대 ${joy.dzMax})`);
  t.ok(joy.ex === 0.4 && joy.mid < joy.lin * 0.8 && joy.full === 1 && joy.neg === -1, `곡선 0.4 — 가운데가 둔하고(${joy.mid.toFixed(2)} < 곧은 선 ${joy.lin.toFixed(2)}) 끝은 그대로 ±100%`);
  t.ok(/데드존 30% · 곡선 0\.4/.test(joy.lbl) && joy.saved === 0.4, `배정 표시 · 이 기기에 저장 (${joy.lbl})`);
  t.ok(joy.rows === 1 && joy.svg, '설정 화면 — 가운데로 돌아오는 축만 데드존 · 곡선 줄(레버식 컬렉티브는 없다) · 곡선 그림에 조종간 점');
  t.ok(joy.reset[0] === undefined && joy.reset[1] === undefined && joy.click === 0.1, '기본값 단추 · + 단추가 듣는다');

  // ── SIM Mode 새 창(3D)에서 🧰 도구 · 🛟 SAR · ENV 가 그 창에 열린다 · 창을 닫으면 본 창으로 돌아온다 ──
  const [pop] = await Promise.all([page.waitForEvent('popup'), page.evaluate(() => popoutScreen('m3d'))]);
  await pop.waitForFunction(() => !!document.getElementById('tools3d-btn'), null, { timeout: 20000 });
  // 그렇게 될 때까지(부하가 걸리면 고정 대기가 모자랐다 — tests/flaky.md) — 못 되면 아래 t.ok 가 무엇이 안 됐는지 알린다
  const until = (p, fn) => p.waitForFunction(fn, null, { timeout: 10000 }).catch(() => {});
  const menuIs = v => pop.waitForFunction(v => { const m = document.getElementById('tools-menu'); return !!m && m.ownerDocument === document && m.style.display === v; }, v, { timeout: 10000 }).catch(() => {});
  await pop.waitForLoadState('load').catch(() => {});
  await pop.click('#tools3d-btn'); await menuIs('block');
  const F = {};
  F.tools = await pop.evaluate(() => { const m = document.getElementById('tools-menu'); return !!m && m.ownerDocument === document && m.style.display === 'block' && m.getBoundingClientRect().right <= innerWidth; });
  await pop.mouse.click(5, 300); await menuIs('none');
  F.closed = await pop.evaluate(() => document.getElementById('tools-menu').style.display === 'none');
  await pop.click('#sar3d-btn'); await until(pop, () => { const m = document.getElementById('sar-panel'); return !!m && m.ownerDocument === document && getComputedStyle(m).display !== 'none'; });
  F.sar = await pop.evaluate(() => { const m = document.getElementById('sar-panel'); return !!m && m.ownerDocument === document && getComputedStyle(m).display !== 'none'; });
  await pop.click('#tools3d-btn'); await menuIs('block');
  await pop.click('#tools-menu [data-tool="toggleEnvPanel"]'); await until(pop, () => { const m = document.getElementById('env-wrap'); return !!m && m.ownerDocument === document; });
  F.env = await pop.evaluate(() => { const m = document.getElementById('env-wrap'); return !!m && m.ownerDocument === document; });
  await pop.close();
  await until(page, () => ['tools-menu', 'sar-panel', 'env-wrap'].every(id => { const e = document.getElementById(id); return e && e.ownerDocument === document; }));
  F.home = await page.evaluate(() => ['tools-menu', 'sar-panel', 'env-wrap'].filter(id => { const e = document.getElementById(id); return !(e && e.ownerDocument === document); }).join(' ') || true);
  // 누르고 곧바로 닫아도(0.12초 안) — 누름 뒤의 '새로 뜬 창은 누른 창으로' 처리가 닫을 때 본 창으로 되돌린 창을
  //   닫힌 새 창의 문서로 다시 끌고 가지 않는다(2026-12-07 main CI — ENV 창이 본 창에서 사라졌다)
  await page.evaluate(() => { const e = document.getElementById('env-wrap'); if (e) e.style.display = 'none'; });
  const [pop2] = await Promise.all([page.waitForEvent('popup'), page.evaluate(() => popoutScreen('m3d'))]);
  await pop2.waitForFunction(() => !!document.getElementById('tools3d-btn'), null, { timeout: 20000 });
  await pop2.waitForLoadState('load').catch(() => {});
  await pop2.click('#tools3d-btn'); await pop2.waitForFunction(() => { const m = document.getElementById('tools-menu'); return !!m && m.ownerDocument === document && m.style.display === 'block'; }, null, { timeout: 10000 }).catch(() => {});
  await pop2.click('#tools-menu [data-tool="toggleEnvPanel"]');
  await pop2.close();
  await page.evaluate(() => new Promise(r => setTimeout(r, 300)));   // 누름 뒤 처리(0 · 0.12초)가 다 돈 뒤
  F.fast = await page.evaluate(() => { const e = document.getElementById('env-wrap'); return e ? (e.ownerDocument === document ? 'home' : 'away') : 'gone'; });
  await page.evaluate(() => { ['sar-panel', 'env-wrap'].forEach(id => { const e = document.getElementById(id); if (e) e.style.display = 'none'; }); });
  t.ok(F.tools && F.closed, 'SIM Mode 3D 새 창 — 🧰 도구 메뉴가 그 창에 열리고(창 안에 맞춰) · 바깥을 누르면 닫힌다');
  t.ok(F.sar && F.env, '🛟 SAR 창 · 도구에서 연 ENV 창도 그 창에 열린다');
  t.ok(F.home === true, `새 창을 닫으면 옮겨 간 창들은 본 창으로 돌아온다${F.home === true ? '' : '(안 돌아옴: ' + F.home + ')'}`);
  t.eq(F.fast, 'home', 'ENV 를 열고 곧바로 새 창을 닫아도 ENV 창은 본 창에 남는다');

  // ── 콘솔 덮개 — 열고 닫기(닫으면 스위치를 제자리로) ──
  const GD = await page.evaluate(() => { ovhdReset(); ovhdGuardSet('trng1', true); ovhdSet('trng1', 'TRNG'); const o = { open: ovhdGuardOpen('trng1'), up: ovhdGet('trng1') === 'TRNG' };
    ovhdGuardSet('trng1', false); o.closed = !ovhdGuardOpen('trng1') && ovhdGet('trng1') === 'NORM'; ovhdReset(); return o; });
  t.ok(GD.open && GD.up && GD.closed, '콘솔 덮개 — 열어야 스위치를 올리고 · 닫으면 스위치가 제자리로');

  // ── 로터 하강풍 — 세기 · 바다 물보라 · 브라운아웃 · 요구조자 밀어내기 ──
  const DW = await page.evaluate(() => {
    const o = {}, k = { ra: window.radarAltFt, tq: window.tqShown, sea: window._envSeaAt, spd: S.spd, lat: S.lat, lon: S.lon, h3: window.heli3dShown };
    try {
      window.tqShown = () => 70; S.spd = 3; window.heli3dShown = () => false;   // 조종석 시야
      const at = h => { window.radarAltFt = () => h; return +downwashK().toFixed(2); };
      o.k15 = at(15); o.k80 = at(80); o.k200 = at(200);
      window.radarAltFt = () => 15; S.spd = 40; o.fast = +downwashK().toFixed(2); S.spd = 3;
      window.tqShown = () => 15; o.idle = downwashK(); window.tqShown = () => 70;
      // 바다 위 — 물보라(바다 상태가 높으면 더 짙다)
      window._envSeaAt = () => true; _dwSea = false; envSet({ surface: 'normal', sea: 1 });
      for (let i = 0; i < 50; i++) envDustStep(); o.spray1 = { kind: envDustKind, op: envDustOp };
      envSet({ sea: 6 }); for (let i = 0; i < 50; i++) envDustStep(); o.spray6 = envDustOp;
      window.heli3dShown = () => true; for (let i = 0; i < 60; i++) envDustStep(); o.extView = envDustOp; window.heli3dShown = () => false;   // 밖에서 보는 시점 — 덮지 않는다
      // 땅 위 모래 — 브라운아웃 · 보통 땅은 없다
      window._envSeaAt = () => false; envSet({ surface: 'sand', sea: 0 }); for (let i = 0; i < 50; i++) envDustStep(); o.sand = { kind: envDustKind, op: envDustOp };
      envSet({ surface: 'normal' }); for (let i = 0; i < 60; i++) envDustStep(); o.plain = envDustOp;
      // 요구조자 — 1D(14.6m) 동쪽은 바깥(동쪽)으로 · 바로 아래(3m) · 멀리(40m)는 밀지 않는다
      const off = m => [S.lat, S.lon + m / (111320 * Math.cos(S.lat * Math.PI / 180))];
      const p1 = downwashPushAt(...off(14.6)); o.push = { kt: +p1.kt.toFixed(2), dir: Math.round(p1.dir) };
      o.under = downwashPushAt(...off(3)).kt; o.far = downwashPushAt(...off(40)).kt;
      // sarTick — 익수자가 실제로 밀려난다
      const sv = Object.assign({}, sar); const [la, lo] = off(14);
      Object.assign(sar, { on: true, type: 'water', lvl: 'LO', lat: la, lon: lo, state: 'wait', hold: 0 });
      const d0 = (sar.lon - S.lon) * 111320 * Math.cos(S.lat * Math.PI / 180);
      for (let i = 0; i < 20; i++) sarTick(0.5);
      o.moved = (sar.lon - S.lon) * 111320 * Math.cos(S.lat * Math.PI / 180) - d0;
      Object.assign(sar, sv);
    } finally { window.radarAltFt = k.ra; window.tqShown = k.tq; window._envSeaAt = k.sea; S.spd = k.spd; envSet({ surface: 'normal', sea: 0 }); for (let i = 0; i < 60; i++) envDustStep(); window.heli3dShown = k.h3; }
    return o;
  });
  t.ok(DW.k15 >= 0.95 && DW.k80 > 0.3 && DW.k80 < 0.9 && DW.k200 === 0 && DW.fast === 0 && DW.idle === 0,
    `하강풍 세기 — 15ft ${DW.k15} · 80ft ${DW.k80} · 200ft 0 · 30kt 넘으면 0 · 출력을 줄이면 0`);
  t.ok(DW.spray1.kind === 'spray' && DW.spray1.op > 0.5 && DW.spray6 > DW.spray1.op, `바다 위 호버 — 물보라(${DW.spray1.op.toFixed(2)}) · 바다 상태가 높으면 더 짙다(${DW.spray6.toFixed(2)})`);
  t.ok(DW.extView < 0.05, `밖에서 기체를 보는 시점에서는 물보라가 화면을 덮지 않는다(${DW.extView.toFixed(2)})`);
  t.ok(DW.sand.kind === 'sand' && DW.sand.op > 0.6 && DW.plain < 0.1, `모래 위 — 브라운아웃(${DW.sand.op.toFixed(2)}) · 보통 땅은 없다`);
  t.ok(DW.push.kt > 0.7 && Math.abs(DW.push.dir - 90) < 2 && DW.under === 0 && DW.far === 0, `요구조자 — 1D 둘레는 바깥으로 ${DW.push.kt}kt · 바로 아래 · 멀리는 밀지 않는다`);
  t.ok(DW.moved > 1.5, `익수자가 하강풍에 실제로 밀려난다(10초에 ${DW.moved.toFixed(1)}m)`);

  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
