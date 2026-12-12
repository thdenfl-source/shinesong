// 묶음 7 — 진단 · 코드 · CDU(2026-12 추천 30가지 중)
//   2 진단 이름표 — 읽힌 파일 모두에 이름이 있다 · 6 setInterval 이 한 박자(sched)에 모인다(native 는 짧은 것만)
//   23 읽는 동안 삼킨 예외가 없다(늦게 선언한 let · 뒤 파일 함수 — 23b 느린 망에서도) · 24 검사 전용 함수는 tests/test-hooks.json 에
//   7 Waypoint Info — VRP · User Waypoint 목록(Track & Point 폴더) · 9 SYSTEM · CDU 계통 화면에 '이름만'인 것이 없다
//   8 CDU Engines · Aircraft Status — SYSTEM 창과 같은 값을 표로 · 19 09b 나누기(09e-cdu-util · Utilities 그대로)
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, openApp, ticks } from '../lib/env.mjs';
export const name = '진단 · 코드 묶음';

export async function run(page, t) {
  await page.waitForFunction(() => typeof diagLabelMissing === 'function' && typeof schedStats === 'function' && typeof switchMode === 'function', null, { timeout: 30000 });

  // ── 2 · 6 · 23 ──
  const D = await page.evaluate(async () => {
    await new Promise(r => setTimeout(r, 400));
    const s = schedStats();
    const load = _swallowed().filter(e => /before initialization|is not defined/.test(e.msg || ''));
    return { miss: diagLabelMissing(), tasks: s.tasks, native: s.native, min: SCHED_MIN, load: load.map(e => `${e.at || ''} ${e.msg}`).slice(0, 3) };
  });
  t.ok(D.miss.length === 0, `2 진단 기록 — 읽힌 파일마다 이름표가 있다` + (D.miss.length ? ` (없음: ${D.miss.join(', ')})` : ''));
  t.ok(D.tasks >= 5 && Number.isInteger(D.native) && D.native <= D.tasks, `6 주기 일 ${D.tasks}개가 한 박자(${D.min}ms 이상)에 모이고 따로 도는 것은 ${D.native}개`);
  t.ok(D.load.length === 0, '23 읽는 동안 늦게 선언한 이름 · 뒤 파일 함수를 불러 삼킨 예외가 없다' + (D.load.length ? ' — ' + D.load.join(' / ') : ''));

  // ── 23b ── 느린 망 — 파일을 index.html 순서대로 조금씩 늦게 받게 해(앞 파일의 박자 · 그리기가 파일 사이에 돈다)
  //   뒤 파일의 이름을 일찍 부르는 곳이 없는지 본다. 위 23 은 그 사이가 우연히 벌어질 때만 잡는다 —
  //   main CI 에서 18-system.js(fuelLine · eisData)가 18b-sys-cdu.js 의 _ov · elecState 를 일찍 불러 깨진 일이 있었다
  const order = [...fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/<script[^>]+src="js\/([^"?]+)/g)].map(m => m[1]);
  const ctx = page.context(), STEP = 40;
  const slow = async r => {
    const i = order.indexOf(new URL(r.request().url()).pathname.split('/').pop());
    if (i > 0) await new Promise(x => setTimeout(x, i * STEP));
    await r.continue();
  };
  await ctx.route(/\/js\/[^/]+\.js/, slow);
  let SL = null;
  try {
    const p2 = await openApp(null, { context: ctx });
    try {
      await ticks(p2, 300);   // 읽은 뒤 박자가 한 번 더 돈 것까지
      SL = await p2.evaluate(() => [...new Set(_swallowed().filter(e => /before initialization|is not defined/.test(e.msg || ''))
        .map(e => `${e.msg} ${e.at || ''}`))].slice(0, 3));
    } finally { await p2.close().catch(() => {}); }
  } finally { await ctx.unroute(/\/js\/[^/]+\.js/, slow); }
  t.ok(order.length > 50 && SL && SL.length === 0, `23b 느린 망(파일 ${order.length}개를 ${STEP}ms 씩 늦게) — 읽는 사이 앞 파일의 박자 · 그리기가 뒤 파일 이름을 부르지 않는다` +
    (SL && SL.length ? ' — ' + SL.join(' / ') : ''));

  // ── 24 · 최적화 15 ── 검사 전용 함수는 앱 파일이 아니라 tests/lib/app-hooks.js 에(검사 창마다 먼저 넣는다)
  //   앱에 남겨야 하는 것만 tests/test-hooks.json 에 까닭과 함께 적는다
  const hooks = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'test-hooks.json'), 'utf8'));
  const left = Object.keys(hooks).filter(k => !k.startsWith('_'));
  const HN = [...fs.readFileSync(path.join(ROOT, 'tests', 'lib', 'app-hooks.js'), 'utf8').matchAll(/^function (\w+)/gm)].map(m => m[1]);
  const appSrc = fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8')).join('\n');
  const inApp = HN.filter(k => new RegExp(`function ${k}\\s*\\(`).test(appSrc));
  const H = await page.evaluate(ks => ks.filter(k => typeof window[k] !== 'function'), [...HN, ...left]);
  const acOnly = k => /^(b206|s92|ka|cn|pan|tzk)/i.test(k);   // 그 기종일 때만 읽히는 파일의 손잡이(흰수리로 연 이 쪽에는 없다)
  const bad = H.filter(k => !(left.includes(k) && acOnly(k)));
  t.ok(HN.length > 5 && !inApp.length && !bad.length, `24 검사 전용 함수 ${HN.length}개는 tests/lib/app-hooks.js 에(검사 창에 있다 · 앱 파일에는 없다) · 앱에 남긴 것 ${left.length}개` +
    (bad.length ? ' — 없는 것: ' + bad.join(', ') : '') + (inApp.length ? ' — 앱에도 있는 것: ' + inApp.join(', ') : ''));

  // ── 19 ──
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const kb = f => fs.statSync(path.join(ROOT, 'js', f)).size / 1024;
  const before09b = f => html.indexOf(f) > 0 && html.indexOf(f) < html.indexOf('09b-cdu-screens.js') && sw.includes(`'./js/${f}'`);
  t.ok(kb('09b-cdu-screens.js') < 120 && before09b('09e-cdu-util.js') && before09b('09g-cdu-cl-ctl.js') && before09b('09h-cdu-home-perf.js'),
    `19 · 최적화 26 CDU 화면 ${kb('09b-cdu-screens.js').toFixed(0)}KB(120KB 아래) + Utilities ${kb('09e-cdu-util.js').toFixed(0)}KB + 점검표 · 조종장치 ${kb('09g-cdu-cl-ctl.js').toFixed(0)}KB + 홈 · 계통 · PERF ${kb('09h-cdu-home-perf.js').toFixed(0)}KB — 09b 보다 먼저 읽고 오프라인 목록에도`);
  // 최적화 26 — 09g 로 옮긴 화면(점검표 · CAS · 조종장치 · 조이스틱 · CCTV · Weather 묶음)이 그대로 그려지고 단추가 듣는다
  const G = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    selectPanel('right', 'cdu'); await w(150);
    const body = () => (document.getElementById('mainContentArea') || {}).textContent || '';
    const o = {};
    for (const m of ['CHECKLIST', 'CAS_LIST', 'CONTROLS', 'JOYSTICK', 'CCTV', 'WEATHER', 'ACSYS']) { switchMode(m); await w(60); o[m] = cduMode() === m && body().trim().length > 10; }
    switchMode('CHECKLIST'); await w(60);
    const into = document.querySelector('#mainContentArea [data-act="clInto"]');
    if (into) { into.click(); await w(80); }
    o.into = cduMode() === 'CHECKLIST' && clPath.length === 1;
    CDU_ACT.clOpen(); await w(60); o.back = clPath.length === 0;
    switchMode('HOME');
    return o;
  });
  t.ok(Object.values(G).every(Boolean), `최적화 26 — 09g 로 옮긴 CDU 화면이 그대로 그려지고 점검표 단추가 듣는다 (${Object.entries(G).filter(e => !e[1]).map(e => e[0]).join(', ') || '모두'})`);
  const U = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    selectPanel('right', 'cdu'); await w(150);
    utilOpen('MENU'); await w(80);
    const o = { menu: cduMode() === 'UTIL' && utilTab === 'MENU' };
    utilOpen('TEMP'); await w(80); utilFocus('tc'); ['1', '0', '0'].forEach(k => utilNumKey(k)); utilNumKey('ENT'); await w(80);
    const b = document.getElementById('mainContentArea'); o.txt = b ? b.textContent : '';
    o.tab = utilTab;
    switchMode('HOME');
    return o;
  });
  t.ok(U.menu && U.tab === 'TEMP' && /212/.test(U.txt), `19 떼어 낸 Utilities 가 그대로 돈다 — 100°C → 212°F`);

  // ── 7 ──
  const W = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const keep = localStorage.getItem('tpFolders');
    localStorage.setItem('tpFolders', JSON.stringify([
      { name: 'VRP 검사', pts: [{ name: 'TESTVRP', lat: S.lat + 0.1, lon: S.lon, show: true }] },
      { name: '내 지점', pts: [{ name: 'MYPT1', lat: S.lat, lon: S.lon + 0.1, show: true }, { name: 'MYPT2', lat: S.lat + 0.2, lon: S.lon, show: true }] }]));
    const body = () => (document.getElementById('mainContentArea') || {}).textContent || '';
    const o = {};
    CDU_ACT.wptOpen('wpt_vrp'); await w(80); o.vrp = { mode: cduMode(), txt: body() };
    CDU_ACT.wptOpen('wpt_user'); await w(80); o.user = { txt: body() };
    localStorage.setItem('tpFolders', '[]');
    CDU_ACT.wptOpen('wpt_vrp'); await w(80); o.empty = body();
    // User WPT 화면(CDU 실기 메뉴 2 — 09m)은 줄마다 D→ · FPL · ✕ — FPL 을 누르면 Flight Plan 끝에 넣는다
    const row = () => document.querySelector('#mainContentArea [data-act="gtUsrFpl"]');
    localStorage.setItem('tpFolders', JSON.stringify([{ name: '내 지점', pts: [{ name: 'MYPT1', lat: S.lat, lon: S.lon + 0.1 }] }]));
    CDU_ACT.wptOpen('wpt_user'); await w(80);
    const n0 = S.wps.length;
    const r = row(); if (r) r.click(); await w(150);
    const L = S.wps;
    o.added = L.length === n0 + 1 && /MYPT1/.test(JSON.stringify(L[L.length - 1] || {}));
    if (o.added) { L.pop(); try { fpRender(); updateNav(); } catch (e) { _swallow(e); } }
    if (keep === null) localStorage.removeItem('tpFolders'); else localStorage.setItem('tpFolders', keep);
    switchMode('HOME');
    return o;
  });
  t.ok(W.vrp.mode === 'NAVLIST' && /TESTVRP/.test(W.vrp.txt) && !/MYPT/.test(W.vrp.txt) && /MYPT1/.test(W.user.txt) && /MYPT2/.test(W.user.txt) && !/TESTVRP/.test(W.user.txt),
    '7 VRP(이름에 VRP 가 든 폴더) · User Waypoint(그 밖의 폴더) 목록');
  t.ok(/넣어 둔 VRP 가 없습니다/.test(W.empty) && !/준비 중/.test(W.empty), '7 넣어 둔 것이 없으면 넣는 방법을 알린다(준비 중 화면은 없앴다)');
  t.ok(W.added, '7 User Waypoint 의 FPL 을 누르면 Flight Plan 끝에 넣는다');

  // ── 8 · 9 ──
  const A = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const o = {};
    CDU_ACT.acSysOpen('asys_eng'); await w(400);
    o.eng = (document.getElementById('engc') || {}).textContent || '';
    o.engRows = engCduRows();
    CDU_ACT.acSysOpen('asys_status'); await w(400);
    o.stat = (document.getElementById('statc') || {}).textContent || '';
    o.statRows = statusCduRows();
    // 9 — SYSTEM 창의 모든 화면(FULL · HALF)과 CDU 계통 화면을 다 그려 보고 '이름만'인 것이 없는지
    const lay = sysLayout, half = Object.assign({}, sysHalf), pg = sysPage;
    for (const L of ['FULL', 'HALF']) {
      sysLayout = L;
      for (const id of Object.keys(SYS_PAGES)) { sysHalf.L = id; sysHalf.R = id === 'tcas' ? 'asys_hocas' : 'tcas'; sysPage = id; try { sysDraw(); } catch (e) { _swallow(e); } }
    }
    sysLayout = lay; Object.assign(sysHalf, half); sysPage = pg; try { sysDraw(); } catch (e) { _swallow(e); }
    for (const id of ['asys_afcs', 'asys_status', 'asys_elec', 'asys_eng', 'asys_fuel', 'asys_ratest', 'asys_hocas', 'asys_tests', 'asys_light', 'asys_video', 'asys_maint']) { CDU_ACT.acSysOpen(id); await w(30); }
    o.fbSys = sysFallbackPages(); o.fbCdu = acSysFallback();
    switchMode('HOME');
    return o;
  });
  const E = A.engRows;
  t.ok(/ENGINE 1/.test(A.eng) && /ENGINE 2/.test(A.eng) && /TQ/.test(A.eng) && /NR/.test(A.eng) && E.e.length === 2 && new RegExp(`${E.e[0].tq} %`).test(A.eng),
    `8 CDU Engines — 엔진 둘 상태 · PCD · FADEC · TQ ${E.e[0].tq}% · NG · TGT · NP · NR ${E.nr}%`);
  t.ok(/HYD 1/.test(A.stat) && new RegExp(`${A.statRows.hyd1} PSI`).test(A.stat) && new RegExp(`${A.statRows.tot} lb`).test(A.stat) && /FIRE/.test(A.stat),
    `8 CDU Aircraft Status — 유압 ${A.statRows.hyd1}/${A.statRows.hyd2} PSI · 연료 ${A.statRows.tot} lb · 화재 탐지`);
  t.ok(A.fbSys.length === 0 && A.fbCdu.length === 0, `9 SYSTEM · CDU 계통 화면 모두 제 그림이 있다` + (A.fbSys.length + A.fbCdu.length ? ` (이름만: ${A.fbSys.concat(A.fbCdu).join(', ')})` : ''));

  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile|WebGL|webgl/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
