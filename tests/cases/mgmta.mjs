// 관리 A — 1 바뀐 파일만 받기(파일마다 내용 지문 · tools/stamp-cache.mjs · sw.js HASH) · 3 쓸 때 읽는 라이브러리는 설치 때 받지 않기(sw.js LAZY ·
//   🩺 오프라인 준비) · 4 배포본에서 작업 문서 빼기(tools/build-dist.mjs) — 2 소리 압축은 '소리' 묶음이 본다
//   배포본을 만들어(줄이지 않고 · DIST_NOMIN) 지문을 찍고 작은 http 서버로 띄운 뒤(file:// 에서는 서비스 워커가 없다)
//   ① 처음 설치 → ② 파일 하나만 바꾼 새 판 → ③ 바뀐 것 없는 새 판 을 차례로 내놓으며 서버가 받은 요청을 센다.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readHash as readHashText } from '../../tools/content-hash.mjs';
export const name = '관리 A — 업데이트 · 오프라인 가볍게';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.pdf': 'application/pdf' };
const tool = (...a) => execFileSync(process.execPath, a, { cwd: ROOT, encoding: 'utf8', env: { ...process.env, DIST_NOMIN: '1' } });
const readHashFile = f => readHashText(fs.readFileSync(f, 'utf8'));
const swList = (sw, k) => [...((sw.match(new RegExp(`const ${k}\\s*=\\s*\\[([\\s\\S]*?)\\n\\];`)) || [, ''])[1]).matchAll(/'(\.\/[^']+)'/g)].map(m => m[1]);

export async function run(page, t) {
  const D = fs.mkdtempSync(path.join(os.tmpdir(), 'vfr-mgmta-'));
  const has = f => fs.existsSync(path.join(D, f));
  let srv = null, ctx = null;
  try {
    // ── 4 배포본 정리 ──
    tool('tools/build-dist.mjs', D);
    t.ok(!has('CLAUDE.md') && !has('package.json') && !has('package-lock.json') && !has('docs/OPERATIONS.md') && !has('docs/manual-check.md') && !has('docs/fcp_panel')
      && !has('vendor/vendor.json') && !has('vendor/README.md') && !has('tools') && !has('tests') && fs.readdirSync(path.join(D, 'sounds')).every(f => f.endsWith('.mp3')),
      '배포본에서 작업 지침 · npm · 운영 문서 · 라이브러리 목록 · 아두이노 원본 · 만드는 스크립트를 뺀다(소리는 MP3 만)');
    t.ok(has('NOTICE.md') && has('vendor/licenses') && has('docs/instructor-manual.html') && has('points/index.json') && has('GarminCDU/index.html'),
      '고지 · 라이선스 · 교관 교범 · 공용 포인트 · GarminCDU 는 남긴다');

    // ── 1 지문 — 저장소(지금 쓰는 'Deploy from a branch' 배포가 그대로 내놓는 파일)에도 적혀 있다 ──
    const num = (fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/vfr-flight-v(\d+)/) || [])[1];
    {
      const RH = readHashFile(path.join(ROOT, 'sw.js')), rix = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
      const rt = [...rix.matchAll(/<script src="(js\/[^"?]+\.js)\?v=([^"]+)"/g)];
      t.ok(RH && rt.length > 100 && rt.every(m => m[2] === RH['./' + m[1]] && RH['./' + m[1]] === crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, m[1]))).digest('hex').slice(0, 12))
        && new RegExp(`<meta name="app-ver" content="${num}(\\.s\\d+)?">`).test(rix),   // Flightsimulator 복사본은 자동 복사가 꼬리 .sN 을 붙인다(sync-fs.yml)
        `저장소 index.html 스크립트 ${rt.length}개 꼬리표 = sw.js HASH = 지금 파일 지문(gen-core · bump-cache 가 적는다) · 판 ${num}`);
    }
    // ── 배포본 지문 찍기(줄인 파일로 다시 셈한다) ──
    tool('tools/stamp-cache.mjs', D, 'a1');
    const readHash = () => JSON.parse(fs.readFileSync(path.join(D, 'sw.js'), 'utf8').match(/const HASH = (\{[\s\S]*?\n\});/)[1]);
    const sw1 = fs.readFileSync(path.join(D, 'sw.js'), 'utf8'), H1 = readHash();
    const LAZY = swList(sw1, 'LAZY'), CORE = swList(sw1, 'CORE'), LATER = swList(sw1, 'LATER');
    const hex12 = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(D, f.slice(2)))).digest('hex').slice(0, 12);
    const ix = fs.readFileSync(path.join(D, 'index.html'), 'utf8');
    const tags = [...ix.matchAll(/<script src="(js\/[^"?]+\.js)\?v=([^"]+)"/g)];
    t.ok(Object.keys(H1).length >= CORE.length + LATER.length + LAZY.length - 2 && !H1['./index.html'] && !H1['./remote.html']
      && ['./js/00-ui.js', './sounds/heli-flight.mp3', './vendor/pdf.min.js'].every(u => H1[u] === hex12(u)),
      `sw.js HASH — 파일 ${Object.keys(H1).length}개의 내용 지문(SHA-256 앞 12자 · 페이지 둘은 빼고)`);
    t.ok(tags.length > 100 && tags.every(m => m[2] === H1['./' + m[1]]) && ix.includes(`<meta name="app-ver" content="${num}.a1">`),
      `index.html 스크립트 ${tags.length}개 꼬리표 = 그 파일 지문 · 판 번호는 <meta name="app-ver" content="${num}.a1">`);
    t.ok(LAZY.includes('./vendor/pdf.min.js') && LAZY.includes('./vendor/pdf.worker.min.js') && LAZY.includes('./vendor/qrcode.js') && !CORE.some(u => LAZY.includes(u)),
      `쓸 때 읽는 라이브러리 ${LAZY.length}개(pdf.js · 일꾼 · QR 등)는 CORE 가 아니라 LAZY`);

    // ── 서버 — 받은 요청을 적는다 ──
    let log = [];
    srv = http.createServer((req, res) => {
      const u = decodeURIComponent(new URL(req.url, 'http://x').pathname); log.push(u);
      const f = path.join(D, u === '/' ? 'index.html' : u);
      if (!f.startsWith(D) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
    });
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    const base = `http://127.0.0.1:${srv.address().port}/`;
    ctx = await page.context().browser().newContext({ viewport: { width: 1400, height: 900 } });
    await ctx.addInitScript(() => { try { sessionStorage.setItem('vfrUnlocked', '1'); sessionStorage.setItem('vfrStartApt', '1'); } catch (e) { /* 그만 */ } });
    await ctx.route(u => !u.href.startsWith(base), r => r.abort());
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    const up = () => p.waitForFunction(() => typeof S === 'object' && typeof leafMap === 'object' && typeof keysOpen === 'function', null, { timeout: 30000 });
    // 그 판(캐시 이름)이 다 담겨 '확인됨'까지 적힐 때까지
    const ready = name => p.evaluate(async nm => {
      for (let i = 0; i < 300; i++) {
        if (await caches.has(nm)) { const c = await caches.open(nm), h = await c.match('./__hash.json'); if (h) return { keys: (await c.keys()).map(r => './' + new URL(r.url).pathname.slice(1)), ok: await h.json() }; }
        await new Promise(r => setTimeout(r, 200));
      }
      return null;
    }, name);

    // 새 판 일꾼이 옛 판을 넘겨받을 때까지 — 설치 · 대기 중인 일꾼이 없고 활성 일꾼이 'activated' 이며 옛 판 캐시가 지워졌다
    //   (바쁘면 '확인됨'이 적힌 뒤에도 활성화가 늦다 — 그 사이 다시 불러오면 옛 일꾼과 새 일꾼이 엇갈려 'load' 를 30초 넘게 기다렸다 · tests/flaky.md)
    const settled = nm => p.waitForFunction(async n => {
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg || reg.installing || reg.waiting || !reg.active || reg.active.state !== 'activated' || !navigator.serviceWorker.controller) return false;
      return (await caches.keys()).filter(k => k.startsWith('vfr-flight-')).every(k => k === n);
    }, nm, { timeout: 60000, polling: 200 });
    // 이 판이 옛 캐시에서 옮긴 것 · 새로 받은 것 — 설치가 '확인됨'보다 먼저 캐시에 적는다(sw.js GOT_KEY)
    const gotOf = nm => p.evaluate(async n => { const r = await (await caches.open(n)).match('./__got.json'); return r ? r.json() : null; }, nm);
    // 다시 열기 — 'load'(타일 · 그림까지) 대신 문서가 뜬 뒤 앱이 준비될 때까지
    const reopen = async () => { await p.reload({ waitUntil: 'domcontentloaded', timeout: 60000 }); await up(); };
    const hashedHits = () => log.map(u => '.' + u).filter(u => H1[u] || readHash()[u]);

    // ① 처음 설치 — CORE 는 받고 지문을 맞춰 본다 · 쓸 때 읽는 라이브러리 · 소리는 받지 않는다(개선 20)
    await p.goto(base + 'index.html'); await up();
    const r1 = await ready(`vfr-flight-v${num}.a1`);
    const pre1 = CORE.filter(u => H1[u]);
    t.ok(r1 && pre1.every(u => r1.ok[u] === H1[u]), `처음 설치 — 앱 파일 ${pre1.length}개를 받아 지문이 맞는 것을 '확인됨'에 적는다 (${r1 ? Object.keys(r1.ok).length : 0}개)`);
    t.ok(r1 && LAZY.every(u => !r1.keys.includes(u)) && !log.some(u => LAZY.includes('.' + u)), `쓸 때 읽는 라이브러리(${LAZY.length}개 · 약 2MB)는 설치 때 받지 않는다`);
    t.ok(r1 && LATER.length > 4 && LATER.every(u => !r1.keys.includes(u)) && !log.some(u => LATER.includes('.' + u)), `소리 ${LATER.length}개(기종 여덟 것)는 설치 때 받지 않는다`);
    // 소리 미리 받기 — 지금 기종 소리 둘 · APU · PA 만 받아 지문을 맞춰 담는다(16-sound.js sndWarm — 자동 검사에서는 저절로 하지 않아 여기서 부른다)
    await settled(`vfr-flight-v${num}.a1`);
    const warm = await p.evaluate(async () => ({ list: sndWarmList().map(u => './' + u), got: (await sndWarm()).length }));
    const okW = await p.evaluate(async n => { const r = await (await caches.open(n)).match('./__hash.json'); return r ? r.json() : {}; }, `vfr-flight-v${num}.a1`);
    t.ok(warm.got === warm.list.length && warm.list.length >= 3 && warm.list.length < LATER.length && warm.list.every(u => LATER.includes(u) && okW[u] === H1[u]),
      `소리 미리 받기 — 지금 기종 것 ${warm.list.length}개만 받아 담는다(소리 전체 ${LATER.length}개 · ${warm.list.map(u => u.slice(9)).join(' · ')})`);
    t.eq(await p.evaluate(() => _diagVer()), `v${num}.a1`, '🩺 진단 · 💡 건의사항의 판 번호는 <meta name="app-ver"> 에서(꼬리표는 이제 지문)');

    // ② 파일 하나만 바뀐 새 판 — 그 파일만 받고 나머지는 옛 캐시에서 옮긴다
    fs.appendFileSync(path.join(D, 'js/76-keys.js'), '\n// 관리 A 검사 — 바뀐 파일\n');
    tool('tools/stamp-cache.mjs', D, 'a2');
    const H2 = readHash();
    log = [];
    await p.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()));
    const r2 = await ready(`vfr-flight-v${num}.a2`);
    const got2 = await gotOf(`vfr-flight-v${num}.a2`);
    const hit2 = [...new Set(hashedHits())];
    t.ok(r2 && H2['./js/76-keys.js'] !== H1['./js/76-keys.js'] && hit2.length === 1 && hit2[0] === './js/76-keys.js' && r2.ok['./js/76-keys.js'] === H2['./js/76-keys.js'],
      `새 판(파일 하나만 바뀜) — 서버에서 받은 앱 파일은 바뀐 것 하나뿐 (${hit2.join(' · ') || '없음'} · 그 밖에 ${log.filter(u => !hit2.includes('.' + u)).join(' · ')})`);
    t.ok(got2 && got2.got <= 4 && got2.moved >= pre1.length - 1, `나머지는 옛 캐시에서 옮긴다 (옮김 ${got2 && got2.moved} · 받음 ${got2 && got2.got} — 페이지 둘 · 교범 등)`);

    // 새 판으로 다시 열면 앱 스크립트는 모두 캐시에서 — 바뀐 파일도 지문 주소(?v=)로 이미 담겼다
    await settled(`vfr-flight-v${num}.a2`);
    log = [];
    await reopen();
    const js2 = log.filter(u => u.startsWith('/js/'));
    t.ok(js2.length === 0 && (await p.evaluate(() => [...document.scripts].filter(s => /js\/76-keys\.js\?v=/.test(s.src)).map(s => s.src.split('?v=')[1])))[0] === H2['./js/76-keys.js'],
      `다시 열면 앱 스크립트를 서버에서 받지 않는다(캐시에서 · 서버 요청 ${log.length}개 — ${log.slice(0, 4).join(' · ')})`);

    // ③ 쓸 때 읽는 라이브러리 — 처음 쓸 때 받아 담기고 다음 판으로 옮겨진다
    log = [];
    const qr = await p.evaluate(async () => { await libNeed('qr'); return typeof qrcode === 'function'; });
    await p.waitForFunction(async n => { const h = await (await caches.open(n)).match('./__hash.json'); return !!h && !!(await h.json())['./vendor/qrcode.js']; }, `vfr-flight-v${num}.a2`, { timeout: 10000 }).catch(() => {});
    t.ok(qr && log.filter(u => u === '/vendor/qrcode.js').length === 1, 'QR 라이브러리는 처음 쓸 때 한 번 받는다');
    tool('tools/stamp-cache.mjs', D, 'a3');
    log = [];
    await p.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()));
    const r3 = await ready(`vfr-flight-v${num}.a3`);
    t.ok(r3 && hashedHits().length === 0 && r3.keys.includes('./vendor/qrcode.js') && r3.ok['./vendor/qrcode.js'],
      `바뀐 것 없는 새 판 — 앱 파일을 하나도 받지 않고, 한 번 쓴 QR 라이브러리도 옮겨 둔다 (서버 요청 ${log.join(' · ')})`);

    // 🩺 오프라인 준비 — 아직 없는 라이브러리만 받는다 → 끊긴 채 PDF 라이브러리까지 연다
    await settled(`vfr-flight-v${num}.a3`);
    await reopen();
    const oc = await p.evaluate(() => offlineCheck());
    log = [];
    const op = await p.evaluate(() => offlinePrepare());
    const oc2 = await p.evaluate(() => offlineCheck());
    t.ok(oc.cache && oc.lazy.length === LAZY.length - 1 && op.missing.length === 0 && oc2.missing.length === 0 && log.filter(u => u.startsWith('/js/')).length === 0,
      `🩺 오프라인 준비 — 아직 없던 라이브러리 ${oc.lazy.length}개만 받는다(앱 파일은 다시 받지 않음) → 모두 ${oc2.total}개 준비됨`);
    await ctx.setOffline(true);
    await reopen();
    const off = await p.evaluate(async () => { try { await libNeed('pdf'); } catch (e) { return 'err ' + e.message; } return typeof pdfjsLib === 'object' && navigator.onLine === false; });
    t.ok(off === true, `끊긴 채 다시 열어도 앱 · PDF 라이브러리가 캐시에서 뜬다 (${off})`);
    const bad = errs.filter(e => !/Failed to fetch|NetworkError|tile|net::|Load failed|ERR_INTERNET/i.test(e));
    t.ok(bad.length === 0, '오류 없음' + (bad.length ? ' — ' + bad.slice(0, 2).join(' / ') : ''));
  } finally {
    if (ctx) await ctx.close().catch(() => {});
    if (srv) await new Promise(r => srv.close(r));
    fs.rmSync(D, { recursive: true, force: true });
  }
}
