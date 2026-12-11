// 오프라인(비행 중 · 함정 — 인터넷 없음) — 서비스 워커(sw.js) 캐시만으로 앱이 뜨고 주요 화면이 돈다.
//   저장소를 작은 http 서버로 띄워(file:// 에서는 서비스 워커가 없다) 한 번 연 뒤 → 네트워크를 끊고 다시 연다.
//   CORE 의 파일이 모두 캐시에 들었는지 · index.html 의 스크립트가 다 읽혔는지 · PFD · 지도 · CDU · 기종 바꾸기를 본다.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { appStarted } from '../lib/env.mjs';
export const name = '오프라인(서비스 워커)';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.pdf': 'application/pdf' };

export async function run(page, t) {
  // 저장소 그대로를 내준다(바깥 지도 타일 등은 이 서버가 아니라 — 끊긴 것과 같다)
  const srv = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const f = path.join(ROOT, u === '/' ? 'index.html' : u);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const ctx = await page.context().browser().newContext({ viewport: { width: 1400, height: 900 } });
  try {
    await ctx.addInitScript(() => { try { sessionStorage.setItem('vfrUnlocked', '1'); sessionStorage.setItem('vfrStartApt', '1'); } catch (e) { /* 그만 */ } });
    // 인터넷(지도 타일 · 날씨 등)은 처음부터 막는다 — 앱 파일만 이 서버에서
    await ctx.route(u => !u.href.startsWith(base), r => r.abort());
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(base + 'index.html');
    await p.waitForFunction(() => typeof S === 'object' && typeof leafMap === 'object', null, { timeout: 30000 });
    // 서비스 워커가 깔리고 CORE 를 다 담을 때까지
    const sw = await p.evaluate(async () => {
      const reg = await Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(() => r(null), 30000))]);
      if (!reg) return { ok: false };
      for (let i = 0; i < 100; i++) { const keys = await caches.keys(); if (keys.some(k => /^vfr-flight-v/.test(k))) break; await new Promise(r => setTimeout(r, 200)); }
      const name = (await caches.keys()).find(k => /^vfr-flight-v/.test(k));
      const c = name ? await caches.open(name) : null; const n = c ? (await c.keys()).length : 0;
      return { ok: true, name, n };
    });
    const core = (fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/const CORE\s*=\s*\[([\s\S]*?)\];/) || [, ''])[1].match(/'[^']+'/g).length;
    t.ok(sw.ok && sw.name && sw.n >= core, `서비스 워커가 앱 파일을 담는다(${sw.name} · ${sw.n}/${core}개)`);
    // 끊고 다시 연다 — 컨트롤러가 붙을 때까지 한 번 새로 고친 뒤
    await p.reload(); await p.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(() => {});
    await ctx.setOffline(true);
    await p.reload();
    await p.waitForFunction(() => typeof S === 'object' && typeof leafMap === 'object' && typeof keysOpen === 'function', null, { timeout: 30000 }).catch(() => {});
    await appStarted(p);
    await p.waitForTimeout(800);
    const off = await p.evaluate(async () => {
      const o = { online: navigator.onLine, ctrl: !!navigator.serviceWorker.controller };
      // index.html 의 스크립트가 모두 읽혔나 — 마지막 파일(76-keys.js)의 함수가 있으면 그 앞도 다 돌았다
      o.scripts = [...document.scripts].filter(s => s.src).length; o.last = typeof keysOpen === 'function' && typeof arcFreq === 'function' && typeof panSysTick === 'undefined';   // 팬더 파일은 흰수리에서 읽지 않는다(00-acload.js)
      // ❓ 도움말의 사용 안내 글(31b — 처음에는 받지 않고 열 때 읽는다)도 캐시에서
      try { o.guide = /화면 구성/.test(await helpGuideLoad()); } catch (e) { o.guideErr = e.message; }
      // PFD 를 그린다
      const c = document.getElementById('pfd'); try { drawPFD(); } catch (e) { o.pfdErr = e.message; }
      if (c) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let lit = 0; for (let i = 0; i < d.length; i += 4 * 97) if (d[i] + d[i + 1] + d[i + 2] > 120) lit++; o.pfd = lit; }
      // 지도(2D) · CDU 화면 · 비행 한 걸음
      o.map = !!document.querySelector('#map .leaflet-pane');
      try { selectPanel('right', 'cdu', true); await new Promise(r => setTimeout(r, 300)); o.cdu = !!document.querySelector('#cdu-wrap, #cdu') && document.body.textContent.length > 1000; selectPanel('right', 'map', true); } catch (e) { o.cduErr = e.message; }
      const lat0 = S.lat; S.running = true; S.spd = 100; let ts = performance.now(); S.lastT = ts; for (let i = 0; i < 20; i++) { ts += 50; simStep(ts); } S.running = false; o.moved = S.lat !== lat0;
      return o;
    });
    t.ok(!off.online && off.ctrl, `네트워크를 끊어도 서비스 워커가 페이지를 맡는다(onLine ${off.online})`);
    t.ok(off.last && off.scripts > 60, `끊긴 채 스크립트 ${off.scripts}개가 모두 캐시에서 읽혔다(기종 전용 파일은 건너뜀)`);
    t.ok(off.guide, '끊긴 채 ❓ 도움말의 사용 안내 글(열 때 읽는 31b-help-guide.js)도 캐시에서 연다' + (off.guideErr ? ' — ' + off.guideErr : ''));
    t.ok(off.pfd > 20 && !off.pfdErr && off.map && off.cdu && off.moved, `끊긴 채 PFD(${off.pfd}) · 지도 · CDU · 비행이 돈다`);
    // 다른 기종도 끊긴 채 — 팬더(?ac=as565)
    await p.goto(base + 'index.html?ac=as565').catch(() => {});
    await p.waitForFunction(() => typeof S === 'object' && typeof pantherDraw === 'function' && typeof leafMap === 'object', null, { timeout: 30000 }).catch(() => {});
    const pan = await p.evaluate(() => typeof AC_TYPE !== 'undefined' && AC_TYPE).catch(() => null);
    t.eq(pan, 'as565', '끊긴 채 팬더로 바꿔 연다');
    const bad = errs.filter(e => !/Failed to fetch|NetworkError|tile|net::|Load failed|ERR_INTERNET/i.test(e));
    t.ok(bad.length === 0, '오류 없음' + (bad.length ? ' — ' + bad.slice(0, 2).join(' / ') : ''));
  } finally {
    await ctx.close().catch(() => {});
    await new Promise(r => srv.close(r));
  }
}
