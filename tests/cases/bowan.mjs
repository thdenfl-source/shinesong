// 보완 24 · 27 · 36 · 38 · 39 — 착빙 보강 · 해무 · 조종간 데드존/곡선 · 태블릿 보조 계기판 · (자동 화질은 map3d 검사)
export const name = '보완 착빙 · 해무 · 조종간 곡선 · 보조 계기판';   // + SIM Mode 새 창의 떠 있는 창(도구 · SAR)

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

  // ── 38 보조 계기판(?ios=1&panel=1) ──
  const [pn] = await Promise.all([page.waitForEvent('popup'), page.evaluate(() => { window.open(location.pathname + '?ios=1&panel=1'); })]);
  await pn.waitForFunction(() => !!document.getElementById('ios-pages'), null, { timeout: 30000 });
  const P = await pn.evaluate(() => {
    const bar = document.getElementById('ios-pages'), ks = [...bar.querySelectorAll('[data-iosp]')].map(b => b.dataset.iosp);
    const o = { ks, cls: document.documentElement.classList.contains('ios-panel'), on: (bar.querySelector('[data-iosp].on') || {}).dataset?.iosp,
      tools: ['rtc', 'fs', 'wake'].every(k => !!bar.querySelector(`[data-iospx="${k}"]`)), link: !!bar.querySelector('[data-iospv="link"]') };
    iosPageSet('ovhd'); o.saved = localStorage.getItem('iosPanelPage'); iosPageSet('ios'); o.noIos = localStorage.getItem('iosPanelPage');
    return o;
  });
  await pn.close();
  t.ok(P.cls && !P.ks.includes('ios') && !P.ks.includes('atc') && P.ks.includes('pfd') && P.ks.includes('lcon') && P.on === 'pfd',
    `보조 계기판 — 계기 화면만(${P.ks.join(' · ')}) · 교관 화면은 없다 · 처음은 PFD`);
  t.ok(P.tools && P.link && P.saved === 'ovhd' && P.noIos === 'ovhd', '위 막대 끝 — 연결 표시 · 📱 잇기 · ⛶ · 🔆 / 고른 화면을 기억한다(교관 화면으로는 못 간다)');
  // 메인 기기의 수락 창 — 보조 계기판이 청하면 그렇게 적는다
  const ask = await page.evaluate(() => {
    rtcAsk('SS1|a|u|p|f|active|1.2.3.4:5:h|PNL');
    const w = document.getElementById('rtc-ask'), o = { t: w.querySelector('.set-bar b').textContent, ans: w._ans };
    rtcAsk('SS1|a|u|p|f|active|1.2.3.4:5:h'); o.t2 = w.querySelector('.set-bar b').textContent;
    w.style.display = 'none'; w._ans = null;
    return o;
  });
  t.ok(/보조 계기판/.test(ask.t) && !/PNL/.test(ask.ans) && /교관/.test(ask.t2), `수락 창 — 보조 계기판(${ask.t}) · 교관 기기(${ask.t2})를 가른다`);
  // 로그인 화면 단추
  t.ok(await page.evaluate(() => { const b = document.getElementById('gate-mode-panel'); return !!b && b.dataset.mode === 'panel'; }), '시작 화면에 📟 보조 계기판 단추');

  // ── SIM Mode 새 창(3D)에서 🧰 도구 · 🛟 SAR · ENV 가 그 창에 열린다 · 창을 닫으면 본 창으로 돌아온다 ──
  const [pop] = await Promise.all([page.waitForEvent('popup'), page.evaluate(() => popoutScreen('m3d'))]);
  await pop.waitForFunction(() => !!document.getElementById('tools3d-btn'), null, { timeout: 20000 });
  await pop.waitForTimeout(800);
  await pop.click('#tools3d-btn'); await pop.waitForTimeout(250);
  const F = {};
  F.tools = await pop.evaluate(() => { const m = document.getElementById('tools-menu'); return !!m && m.ownerDocument === document && m.style.display === 'block' && m.getBoundingClientRect().right <= innerWidth; });
  await pop.mouse.click(5, 300); await pop.waitForTimeout(200);
  F.closed = await pop.evaluate(() => document.getElementById('tools-menu').style.display === 'none');
  await pop.click('#sar3d-btn'); await pop.waitForTimeout(300);
  F.sar = await pop.evaluate(() => { const m = document.getElementById('sar-panel'); return !!m && m.ownerDocument === document && getComputedStyle(m).display !== 'none'; });
  await pop.click('#tools3d-btn'); await pop.waitForTimeout(250);
  await pop.click('#tools-menu [data-tool="toggleEnvPanel"]'); await pop.waitForTimeout(300);
  F.env = await pop.evaluate(() => { const m = document.getElementById('env-wrap'); return !!m && m.ownerDocument === document; });
  await pop.close(); await page.waitForTimeout(800);
  F.home = await page.evaluate(() => ['tools-menu', 'sar-panel', 'env-wrap'].every(id => { const e = document.getElementById(id); return e && e.ownerDocument === document; }));
  await page.evaluate(() => { ['sar-panel', 'env-wrap'].forEach(id => { const e = document.getElementById(id); if (e) e.style.display = 'none'; }); });
  t.ok(F.tools && F.closed, 'SIM Mode 3D 새 창 — 🧰 도구 메뉴가 그 창에 열리고(창 안에 맞춰) · 바깥을 누르면 닫힌다');
  t.ok(F.sar && F.env, '🛟 SAR 창 · 도구에서 연 ENV 창도 그 창에 열린다');
  t.ok(F.home, '새 창을 닫으면 옮겨 간 창들은 본 창으로 돌아온다');

  // ── 교관 · 보조 · 확장 기기와 본 기기 — 콘솔 덮개 · SYSTEM 화면 고르기 · 덮개 남은 시간을 서로 맞춘다 ──
  const [io] = await Promise.all([page.waitForEvent('popup'), page.evaluate(() => { window.open(location.pathname + '?ios=1&panel=1'); })]);
  await io.waitForFunction(() => typeof ovhdGuardSet === 'function' && typeof iosSysApply === 'function', null, { timeout: 30000 });
  await page.evaluate(() => { ovhdReset(); sysPageSet('asys_fuel'); iosSend(); });
  await io.waitForFunction(() => iosMirrorN > 2, null, { timeout: 10000 }).catch(() => {});
  const G = {};
  // 보조 기기에서 덮개를 열면 본 기기도 열린다 · 그 스위치를 올리면 본 기기 스위치도
  await io.evaluate(() => { ovhdGuardSet('trng1', true); });
  await page.waitForFunction(() => ovhdGuardOpen('trng1'), null, { timeout: 8000 }).catch(() => {});
  G.mainOpen = await page.evaluate(() => ovhdGuardOpen('trng1') && !!document.querySelector('.ov-stage [data-ov="trng1"]')?.classList.contains('open') === !!document.querySelector('.ov-stage [data-ov="trng1"]'));
  // 본 기기에서 연 덮개도 보조 기기에 열린다
  await page.evaluate(() => ovhdGuardSet('fireExtRes', true));
  await io.waitForFunction(() => ovhdGuardOpen('fireExtRes'), null, { timeout: 8000 }).catch(() => {});
  G.auxOpen = await io.evaluate(() => ovhdGuardOpen('fireExtRes'));
  // 보조 기기에서 덮개를 닫으면 본 기기도 닫힌다
  await io.evaluate(() => ovhdGuardSet('trng1', false));
  await page.waitForFunction(() => !ovhdGuardOpen('trng1'), null, { timeout: 8000 }).catch(() => {});
  G.mainClosed = await page.evaluate(() => !ovhdGuardOpen('trng1'));
  // SYSTEM 화면 — 보조 기기 CDU(Aircraft Systems → Electrical)로 고르면 본 기기 SYSTEM 창도
  await io.evaluate(() => sysPageSet('asys_elec'));
  await page.waitForFunction(() => sysPage === 'asys_elec', null, { timeout: 8000 }).catch(() => {});
  G.mainSys = await page.evaluate(() => sysPage);
  await io.waitForTimeout(1700);
  await page.evaluate(() => sysPageSet('asys_eng'));
  await io.waitForFunction(() => sysPage === 'asys_eng', null, { timeout: 8000 }).catch(() => {});
  G.auxSys = await io.evaluate(() => sysPage);
  // 시각 묶음(팬더 덮개 같은 것) — 본 기기에서 연 남은 시간이 보조 기기에도
  await Promise.all([page, io].map(p => p.evaluate(() => { window.__tt = { a: 0 }; iosMirrorTimers('tt', () => window.__tt, ['a']); })));
  await page.evaluate(() => { window.__tt.a = performance.now() + 5000; });
  await io.waitForFunction(() => window.__tt.a > performance.now() + 2000, null, { timeout: 8000 }).catch(() => {});
  G.timer = await io.evaluate(() => window.__tt.a - performance.now());
  await page.evaluate(() => { ovhdReset(); });
  await io.close();
  t.ok(G.mainOpen && G.auxOpen && G.mainClosed, '콘솔 덮개 — 보조 기기에서 열고 닫으면 본 기기도 · 본 기기에서 연 덮개도 보조 기기에 열려 보인다');
  t.ok(G.mainSys === 'asys_elec' && G.auxSys === 'asys_eng', `SYSTEM 화면 — 보조 기기 CDU 로 고르면 본 기기 SYSTEM 도(${G.mainSys}) · 본 기기에서 고른 것도 보조 기기에(${G.auxSys})`);
  t.ok(G.timer > 2000 && G.timer < 5500, `덮개 남은 시간(팬더 FLOAT · FUEL JET · GOV 등)도 보조 기기에 (${Math.round(G.timer)}ms)`);

  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
