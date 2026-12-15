// 테스트용 사본 생성
// 외부 라이브러리를 vendor/ 에 직접 들고 있으므로(vendor/README.md) index.html 을
// 손댈 필요 없이 그대로 복사해 띄운다. 종전에는 CDN 태그를 걷어내고 로컬 Leaflet 을
// 끼워 넣었는데, 그러면 검사 대상이 실제 배포본과 달라지는 데다 maplibre·pdf.js 는
// 아예 없는 상태로 돌았다. 이제 사용자가 받는 것과 같은 파일을 검사한다.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..');
// APP_ROOT=<폴더> — 줄인 배포본(tools/build-dist.mjs)으로 검사한다(효율 4). 판 · 기종 가르기는 저장소 경로(REPO)로 한다
export const ROOT = process.env.APP_ROOT ? path.resolve(REPO, process.env.APP_ROOT) : REPO;
// 판(js/00-edition.js) — Flightsimulator 저장소(경로에 'flightsimulator')면 절차 훈련판으로 띄운다. EDITION=proc|full 로 바꿀 수 있다
export const EDITION = process.env.EDITION || (/flightsimulator/i.test(REPO) ? 'proc' : 'full');
// 기종 — AC=b206|aw189 (기본 aw189: shinesong 에서 가져온 검사들이 유리 조종석을 전제로 한다)
export const AC = process.env.AC || 'aw189';

// 검사마다 앱을 임시 폴더에 복사한다 — 끝나면 지운다(남겨 두면 수천 개가 쌓여 디스크를 다 써 버렸다:
// 파일 복사가 잘려 페이지가 뜨지 않는 엉뚱한 실패가 났다)
const _tmpDirs = [];
process.on('exit', () => { for (const d of _tmpDirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch (e) { /* 그만 */ } } });
// 효율 17 — 앱 사본은 한 번만 만들고 같은 실행 안의 검사들이 함께 쓴다(검사마다 js · vendor · 소리 9MB 를 복사했다).
//   검사는 사본을 고치지 않는다(주소의 ?ac= · ?edition= 로만 바꾼다). FRESH_ENV=1 이면 예전처럼 검사마다 새로 만든다.
let _envOnce = null;
export function buildEnv() {
  if (_envOnce && !process.env.FRESH_ENV && fs.existsSync(_envOnce.file)) return _envOnce;
  return (_envOnce = _buildEnvNew());
}
function _buildEnvNew() {
  const vendor = path.join(ROOT, 'vendor');
  if (!fs.existsSync(path.join(vendor, 'leaflet.js'))) {
    throw new Error('vendor/leaflet.js 가 없습니다 — 저장소가 온전한지 확인하세요.');
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vfrsim-test-'));
  _tmpDirs.push(dir);
  for (const d of ['vendor', 'js', 'sounds']) {
    const src = path.join(ROOT, d);
    if (fs.existsSync(src)) fs.cpSync(src, path.join(dir, d), { recursive: true });
  }
  const file = path.join(dir, 'index.html');
  fs.copyFileSync(path.join(ROOT, 'index.html'), file);
  // 📱 기기 분리의 휴대 기기 화면(js/71-devscr.js 가 QR 로 주는 주소 — 검사 '기기 분리'가 같은 문맥의 둘째 탭으로 연다)
  if (fs.existsSync(path.join(ROOT, 'remote.html'))) fs.copyFileSync(path.join(ROOT, 'remote.html'), path.join(dir, 'remote.html'));
  // 기종(js/00-aircraft.js) — 기존 검사는 AW189(유리 조종석)를 본다. Bell 206 은 cases/b206.mjs 가 ?ac=b206 으로 다시 띄워 본다
  const q = [];
  if (EDITION === 'proc') q.push('edition=proc');
  q.push('ac=' + AC);
  return { dir, file, url: 'file://' + file + '?' + q.join('&') };
}

// ── 최적화 15 — 검사 손잡이(tests/lib/app-hooks.js · 검사에서만 부르는 함수)는 앱 파일에 두지 않고 검사 창마다 먼저 넣는다 ──
//   이 브라우저로 만드는 모든 문맥(browser.newContext · browser.newPage)에 '먼저 읽는 글'(addInitScript)로 붙인다 — tests/run.mjs 가 부른다
//   Playwright 는 먼저 읽는 글을 함수로 감싸 돌린다 — 그 안의 function 선언은 전역이 아니므로 이름마다 window 에 붙인다
//   (불릴 때 앱의 맨 위 let · const 를 그대로 본다 — 감싼 함수 바깥이 같은 전역 범위다)
export const APP_HOOKS_JS = path.join(HERE, 'app-hooks.js');
export function appHooksScript() {
  const src = fs.readFileSync(APP_HOOKS_JS, 'utf8');
  const names = [...src.matchAll(/^function (\w+)/gm)].map(m => m[1]);
  return `${src}\n;Object.assign(globalThis, { ${names.join(', ')} });\n//# sourceURL=app-hooks.js\n`;
}
export function withAppHooks(browser) {
  if (browser.__appHooks) return browser;
  const make = browser.newContext.bind(browser), content = appHooksScript();
  browser.newContext = async (...a) => { const c = await make(...a); await c.addInitScript({ content }); return c; };
  browser.__appHooks = true;
  return browser;
}

// ── 효율 18 — 검사는 바깥 인터넷에 매달리지 않는다 ──
//   · 지도 타일(위성 · 지형 · OSM)은 한 번 받은 것을 디스크(NET_CACHE · 기본 임시폴더/vfrsim-netcache)에 두고 다시 쓴다
//     — 다음 실행부터는 인터넷 없이 같은 그림 · 같은 높이로 돈다(CI 는 이 폴더를 actions/cache 로 이어 쓴다).
//     검사 도구가 직접 못 받으면(늦음 NET_TILE_MS · 프록시) 브라우저가 평소대로 받는다(결과가 실제와 같게).
//   · 날씨 · METAR · 프록시 같은 그 밖의 바깥 요청은 막는다(살아 있는 날씨에 따라 결과가 바뀌면 안 된다).
//   · 검사가 page.route 로 따로 잡은 주소는 그 검사의 것이 먼저다(나중에 건 route 가 이긴다).
//   NET=live 면 예전처럼 인터넷을 그대로 쓴다.
export const NET_CACHE = process.env.NET_CACHE || path.join(os.tmpdir(), 'vfrsim-netcache');
const NET_TILE_MS = +(process.env.NET_TILE_MS || 15000);
const TILE_HOST = /(^|\.)(arcgisonline\.com|tile\.openstreetmap\.org|elevation-tiles-prod\.s3\.amazonaws\.com)$|^s3\.amazonaws\.com$/;
export const netStats = { hit: 0, got: 0, miss: 0, block: 0 };
async function _netRoute(route) {
  const req = route.request(), url = req.url();
  let host = ''; try { host = new URL(url).host; } catch (e) { host = ''; }
  const tile = TILE_HOST.test(host) && (host !== 's3.amazonaws.com' || url.includes('/elevation-tiles-prod/'));
  if (!tile || req.method() !== 'GET') { netStats.block++; return route.abort('blockedbyclient').catch(() => {}); }
  const key = crypto.createHash('sha1').update(url).digest('hex'), f = path.join(NET_CACHE, key);
  try {
    const meta = JSON.parse(fs.readFileSync(f + '.json', 'utf8'));
    netStats.hit++;
    return route.fulfill({ status: meta.status, headers: meta.headers, body: meta.status === 200 ? fs.readFileSync(f) : '' }).catch(() => {});
  } catch (e) { /* 아직 없다 — 받는다 */ }
  try {
    const res = await route.fetch({ timeout: NET_TILE_MS });
    const status = res.status(), body = status === 200 ? await res.body() : Buffer.alloc(0);
    const headers = { 'content-type': res.headers()['content-type'] || 'application/octet-stream', 'access-control-allow-origin': '*' };
    if (status === 200 || status === 404) {
      try { fs.mkdirSync(NET_CACHE, { recursive: true }); fs.writeFileSync(f, body); fs.writeFileSync(f + '.json', JSON.stringify({ status, headers, url })); } catch (e) { /* 못 적으면 이번만 */ }
    }
    netStats.got++;
    return route.fulfill({ status, headers, body }).catch(() => {});
  } catch (e) {
    // 검사 도구(Node)가 직접 못 받으면(프록시 · 인증서 · 늦음) 브라우저가 평소대로 받게 둔다 — 빈 응답(404)을 주면
    // 지형이 없는 채로 돌아 3D 높이 검사가 달라졌다(이 경우 디스크에는 남지 않는다)
    netStats.miss++;
    return route.continue().catch(() => {});
  }
}
// 느린 환경(CPU 늦춤) — CPU_SLOW=4 면 검사 창 모두(같은 문맥에 새로 연 탭 · 기기 화면도)를 크롬 CPU 늦춤으로 네 배 느리게 돈다.
//   CI 일꾼(2코어 · 여럿이 함께)은 이 컴퓨터보다 4~5배 느려 여기서 통과한 검사가 CI 에서 가끔 실패했다 — 손으로 미리 보거나
//   정기 CI(.github/workflows/slow.yml)가 돌린다
export const CPU_SLOW = Math.max(0, +process.env.CPU_SLOW || 0);
export async function cpuSlow(page, rate = CPU_SLOW) {
  if (!(rate > 1) || page.__slow === rate) return;
  page.__slow = rate;
  try { const c = await page.context().newCDPSession(page); await c.send('Emulation.setCPUThrottlingRate', { rate }); } catch (e) { /* 크롬이 아니면 그만 */ }
}
function _slowCtx(ctx) {
  if (!(CPU_SLOW > 1) || ctx.__slow) return;
  ctx.__slow = true;
  ctx.on('page', p => { cpuSlow(p).catch(() => {}); });
}
export async function netGuard(page) {
  if (process.env.NET === 'live') return;
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, _netRoute);
}

// 페이지를 띄우고 도움말 오버레이를 닫은 상태로 반환
//   context — 그 브라우저 문맥(같은 localStorage)에 새 탭으로 연다 · ac — 기종(?ac=)만 바꿔 연다
//   params — 주소 꼬리를 더하거나(값) 지운다(null) · url — 이 주소로 연다(reopenApp) · viewport — 창 크기
export async function openApp(browser, { cdu = false, context = null, ac = null, params = null, url: url0 = null, viewport = null } = {}) {
  let url = url0 || buildEnv().url;
  if (ac || params) {
    const u = new URL(url); if (ac) u.searchParams.set('ac', ac);
    for (const [k, v] of Object.entries(params || {})) { if (v === null) u.searchParams.delete(k); else u.searchParams.set(k, String(v)); }
    url = u.toString();
  }
  // 문맥(context)을 먼저 만들고 그 안에 탭을 연다 — browser.newPage 의 문맥에는 탭을 더 열 수 없어서(같은 저장소의 둘째 탭)
  const vp = viewport || { width: 1400, height: 900 };
  const ctx = context || await browser.newContext({ viewport: vp });
  _slowCtx(ctx);
  const page = await ctx.newPage();
  await cpuSlow(page);
  if (context) await page.setViewportSize(vp);
  await netGuard(page);
  // 시작 잠금(js/00-gate.js)은 풀어 둔 채로 연다 — 잠금 자체는 cases/lock.mjs 가 본다
  // 출발 공항 고르기 창(09-cdu.js)도 이미 고른 것으로 둔다 — 그 창은 cases/startapt.mjs 가 본다
  await page.addInitScript(() => {
    try { sessionStorage.setItem('vfrUnlocked', '1'); sessionStorage.setItem('vfrStartApt', '1'); }
    catch (e) { /* 없으면 그만 */ }
    // CDU 홈 — 검사는 종전 배열(확장 홈 · 앱 단추가 홈에 다 있다)을 기본으로 · 실기 홈(흰수리 기본)은 cases/gtc-home.mjs 가 본다
    try { if (localStorage.getItem('cduHomeLayout') == null) localStorage.setItem('cduHomeLayout', 'ext'); } catch (e) { /* 없으면 그만 */ }
  });
  // 검사 도구 — 3D 지도(maplibre)가 다 그려질 때(idle)까지 기다린다(최대 ms). 지도 그림을 재는 검사는 고정 대기 대신 이것을 쓴다
  //   (바쁜 CI 에서는 타일 · 지형이 늦게 와 고정 대기 뒤에 재면 덜 그려진 그림을 재 가끔 실패했다)
  //   await page.evaluate(() => __mapsIdle())  또는 page.evaluate 안에서 await __mapsIdle(5000)
  await page.addInitScript(() => {
    window.__mapsIdle = async (ms = 4000) => {
      const maps = [];
      const add = f => { try { const m = f(); if (m && typeof m.loaded === 'function') maps.push(m); } catch (e) { /* 아직 없다 */ } };
      add(() => _ml3d); add(() => _eoMap); add(() => _nvMap); add(() => _sarCam.map);
      await Promise.all(maps.map(m => m.loaded() ? null : new Promise(r => { m.once('idle', r); setTimeout(r, ms); })));
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));   // 그린 것이 화면 캔버스에 오르게 두 프레임
      return maps.length;
    };
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.errors = errors;
  // 'load' 는 지도 타일(외부 주소)까지 다 받아야 오므로 CI 망에서 타일이 걸리면 30초를 넘겨 page.goto 가 실패했다 —
  //   문서가 서면 바로 넘어가고, 'load' 는 기다리되(최대 30초) 늦어도 실패로 보지 않는다
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForLoadState('load', { timeout: 30000 }).catch(() => {});
  // 최상위 let/const 는 window 프로퍼티가 아니므로 식별자로 직접 확인한다
  await page.waitForFunction(
    () => typeof S === 'object' && S !== null && typeof distance === 'function' && typeof leafMap === 'object',
    null, { timeout: 20000 });
  // 도움말(켤 때 띄운 사용 안내)이 떠 있으면 '시작하기'로 닫는다 — 띄우지 않았으면 기다리지 않는다(단순화 1 · 예전에는 늘 눌러 30초를 기다렸다)
  await appStarted(page);
  // 최적화 27 — 고정 대기 대신 조건 대기: 도움말이 닫히고 두 프레임 그린 뒤 · CDU 는 화면 글이 선 뒤
  await page.waitForFunction(() => { const h = document.getElementById('help-overlay'); return !h || getComputedStyle(h).display === 'none'; }, null, { timeout: 5000 }).catch(() => {});
  await helpForceClose(page);
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  if (cdu) {
    await page.evaluate(() => selectPanel('right', 'cdu'));
    await page.waitForFunction(() => { const e = document.getElementById('mainContentArea'); return !!(e && e.offsetParent && e.textContent.trim()); }, null, { timeout: 5000 }).catch(() => {});
  }
  return page;
}

// 시작 안내가 '시작하기' 누름으로도 닫히지 않았으면(누름 실패는 catch 로 삼킨다) 앱의 closeHelp 로 직접 닫고 알린다 —
//   2026-12-08 CI(#459 조각 2/12): 안내가 남은 채 검사가 page.evaluate 로만 이어지다 첫 page.click 에서 30초 시간 초과
//   ('help-overlay intercepts pointer events') — 어디서 막혔는지 보이지 않았다(tests/flaky.md)
async function helpForceClose(page) {
  const forced = await page.evaluate(() => {
    const h = document.getElementById('help-overlay');
    if (!h || getComputedStyle(h).display === 'none') return false;
    closeHelp(); return true;
  }).catch(() => false);
  if (forced) console.log('    (시작 안내가 「시작하기」 누름으로 닫히지 않아 closeHelp 로 직접 닫았다 — tests/flaky.md)');
  return forced;
}

// 최적화 27 — 도움말('시작하기')이 떠 있으면 닫고, 닫혀 있으면 바로 넘어간다(두 프레임 그린 뒤 돌아온다)
//   예전에는 검사마다 page.getByText('시작하기').click() 을 다시 불렀다 — openApp 이 이미 닫았으면 Playwright 가 단추가 보일 때까지
//   30초를 기다린 뒤 실패(catch)해 검사 하나에 30초씩 버렸다. 도움말(사용 안내)은 31-help.js 가 읽힐 때 띄우므로
//   helpOpen(31-help.js)이 있으면 띄울지 말지가 이미 정해졌다(단순화 1 — 예전에는 09-cdu.js init() · switchMode)
export async function appStarted(page) {
  await page.waitForFunction(() => typeof switchMode === 'function' && typeof helpOpen === 'function', null, { timeout: 30000 }).catch(() => {});
  const shown = await page.evaluate(() => { const h = document.getElementById('help-overlay'); return !!h && getComputedStyle(h).display !== 'none'; }).catch(() => false);
  if (shown) { await page.getByText('시작하기').click({ timeout: 5000 }).catch(() => {}); await helpForceClose(page); }
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))).catch(() => {});
}

// 기종 · 판을 바꿔 다시 연다 — page.goto 로 같은 탭을 다시 불러오지 않고, 같은 브라우저 문맥(같은 localStorage)의 새 탭으로 연 뒤
//   옛 탭을 닫는다. 3D 지도(WebGL)를 여럿 만든 탭을 다시 불러오면 바쁜 CI 에서 60초 넘게 멈췄다(tests/flaky.md '코드 위험').
//   params — 지금 주소 꼬리에 더할 것(값) · 지울 것(null) · 예: page = await reopenApp(page, { ac: 'b206' })
//   (검사가 처음부터 한 기종이면 reopenApp 대신 검사 파일에 export const ac = 'b206' — 처음부터 그 기종으로 연다)
//   lsWait — 검사가 방금 옛 탭에서 쓴 localStorage 키들. 바쁜 CI 에서는 그 쓰기가 새 탭(다른 렌더러)에 늦게 닿아
//     앱이 켤 때 옛 값을 읽는다(tests/flaky.md) — 같은 출처의 작은 탭에서 그 값이 보일 때까지 기다린 뒤 연다
export async function reopenApp(page, params = {}, { lsWait = null } = {}) {
  const old = page;
  await old.evaluate(() => consoleSaveFlush()).catch(() => {});   // 모아 둔 콘솔 저장(00-sched.js)을 새 탭이 읽게 — 앱은 떠날 때(pagehide) 한다
  if (lsWait && lsWait.length) await lsReach(old, lsWait);
  const p = await openApp(null, { context: old.context(), url: old.url(), params, viewport: old.viewportSize() || null });
  await old.close().catch(() => {});
  return p;
}

async function lsReach(old, keys) {
  //   같은 출처의 아무 파일(앱이 읽은 첫 스크립트 — 검사는 file:// 로도 연다)을 글로 띄워 그 탭의 저장소를 본다
  const [want, src] = await old.evaluate(ks => [Object.fromEntries(ks.map(k => [k, localStorage.getItem(k)])),
    [...document.scripts].map(x => x.src).find(Boolean) || location.href], keys);
  const probe = await old.context().newPage();
  try {
    await probe.goto(src.split('?')[0], { waitUntil: 'domcontentloaded' });
    await probe.waitForFunction(w => Object.entries(w).every(([k, v]) => localStorage.getItem(k) === v), want, { timeout: 15000 });
  } finally { await probe.close().catch(() => {}); }
}

// 고정 대기(waitForTimeout) 대신 — 4 고정 대기 줄이기(tests/check-waits.mjs)
//   frames(page, n) — 그림 n 박자(requestAnimationFrame). 창 크기를 바꾼 뒤 resize 신호 · 다음 그리기가 지나가기를 기다린다
//     (창 크기를 바꾸면 상자 크기는 바로 바뀌지만 resize 신호는 다음 박자에 온다 — 부하가 걸리면 그 박자가 늦다)
export async function frames(page, n = 2) {
  await page.evaluate(n => new Promise(r => { const f = () => (--n <= 0 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n).catch(() => {});
}
//   ticks(page, ms) — 앱 박자(00-sched setInterval · frameOn) 중 간격이 ms 이하인 작업이 모두 한 번 더 돈 뒤(+ 두 박자).
//     누름 · 상태 바꿈을 그리기 박자가 화면에 옮기기를 기다린다 — 정해진 시간이 아니라 그 박자가 실제로 돈 것을 본다(최대 timeout)
export async function ticks(page, ms = 500, timeout = 8000) {
  await page.evaluate(async ([ms, timeout]) => {
    const raf = () => new Promise(r => requestAnimationFrame(() => r()));
    const snap = () => {
      const m = new Map();
      if (typeof _sched === 'object') for (const [id, t] of _sched.tasks) if (t.ms <= ms) m.set('s' + id, t.n);
      if (typeof _frame === 'object') for (const [k, t] of _frame.list) if (!t.gap || t.gap <= ms) m.set('f' + k, t.n);
      return m;
    };
    const a = snap(), t0 = performance.now();
    while (performance.now() - t0 < timeout) {
      await raf();
      const b = snap();
      if ([...a].every(([k, n]) => !b.has(k) || b.get(k) > n)) break;   // 그새 꺼진 작업은 셈하지 않는다
    }
    await raf(); await raf();
  }, [ms, timeout]).catch(() => {});
}
