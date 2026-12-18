#!/usr/bin/env node
// 배포 뒤 실제 사이트 점검(.github/workflows/live.yml) — 머지한 판이 정말 사이트에 올라왔는지 · 파일이 다 받아지는지 · 앱이 뜨는지
//   node tools/check-live.mjs <사이트 주소> <기다릴 캐시 이름> [--wait 초]
//     예) node tools/check-live.mjs https://thdenfl-source.github.io/shinesong/ vfr-flight-v907.212 --wait 900
//   ① sw.js 의 CACHE 가 기다릴 이름이 될 때까지 기다린다(Pages 가 새 판을 내놓기까지 — 'Deploy from a branch' 는 1~3분 · CDN 10분)
//   ② index.html · remote.html 의 스크립트 꼬리표(?v=)가 파일마다 그 내용 지문(sw.js HASH — 관리 1)인지 · 판 번호(<meta name="app-ver">) ·
//      sw.js CORE · LAZY · LATER 파일이 모두 받아지고(200) 내용이 지문과 같은지
//   ③ 크롬으로 열어 오류 없이 뜨는지(시작 잠금은 검사와 같이 sessionStorage 로 열어 둔다 — 비밀번호는 쓰지 않는다)
//      · 잠금 화면이 그대로 있는지(열어 두지 않은 창) · 오프라인 캐시(서비스 워커)가 그 이름으로 다 받는지 · 📱 기기 화면(remote.html)이 뜨는지
//   결과는 GITHUB_STEP_SUMMARY(있으면)에 적는다 · 하나라도 틀리면 1 로 끝난다
import fs from 'node:fs';
import crypto from 'node:crypto';
import { readHash } from './content-hash.mjs';

const args = process.argv.slice(2);
const site = (args[0] || '').replace(/\/?$/, '/');
const want = args[1] || '';
const wi = args.indexOf('--wait'), waitS = wi >= 0 ? +args[wi + 1] || 600 : 600;
if (!/^https?:\/\//.test(site) || !/^vfr-flight-v[\w.*-]+$/.test(want)) {
  console.error('쓰는 법: node tools/check-live.mjs <사이트 주소> <기다릴 캐시 이름(vfr-flight-vNNN[.꼬리] — 되돌리기는 vfr-flight-v*.꼬리)> [--wait 초]');
  process.exit(2);
}
// '*' — 번호를 모를 때(되돌리기: 옛 태그를 다시 배포 — 꼬리(배포 번호)만 안다)
const wantRe = new RegExp('^' + want.replace(/[.]/g, '\\.').replace(/\*/g, '\\d+') + '$');
let ver = '';
const rows = [];
const say = (ok, msg) => { rows.push([ok, msg]); console.log(`${ok ? '✓' : '✗'} ${msg}`); };
const bust = u => u + (u.includes('?') ? '&' : '?') + 'live=' + Date.now();   // CDN 이 옛 것을 주지 않게
const get = async (u, method = 'GET') => {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 30000);
  try { return await fetch(bust(new URL(u, site).href), { method, redirect: 'follow', signal: ac.signal, headers: { 'cache-control': 'no-cache' } }); }
  finally { clearTimeout(t); }
};
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ① 새 판이 올라올 때까지
let sw = '', t0 = Date.now(), seen = '';
for (;;) {
  try { const r = await get('sw.js'); sw = r.ok ? await r.text() : ''; } catch (e) { sw = ''; }
  seen = (sw.match(/const CACHE\s*=\s*'([^']+)'/) || [])[1] || '';
  if (wantRe.test(seen)) break;
  if (Date.now() - t0 > waitS * 1000) break;
  await sleep(15000);
}
const same = wantRe.test(seen);
say(same, `사이트 판 ${seen || '(sw.js 없음)'}${same ? '' : ` — ${want} 을(를) ${waitS}초 기다렸지만 오지 않았습니다`} (${Math.round((Date.now() - t0) / 1000)}초)`);
if (!same) finish();
ver = seen.replace(/^vfr-flight-v/, '');

// ② 꼬리표 · 파일 — 꼬리표는 파일마다 내용 지문(sw.js HASH · tools/stamp-cache.mjs) · 지문이 없는 판(예전 배포)은 판 번호
const HASH = readHash(sw);
const want1 = src => (HASH && HASH['./' + src]) || ver;
for (const page of ['index.html', 'remote.html']) {
  let html = ''; try { const r = await get(page); html = r.ok ? await r.text() : ''; } catch (e) { html = ''; }
  const tags = [...html.matchAll(/<script src="(js\/[^"?]+\.js)\?v=([^"]+)"/g)];
  const bad = tags.filter(m => m[2] !== want1(m[1])).map(m => m[1]);
  const meta = (html.match(/<meta name="app-ver" content="([^"]*)">/) || [])[1];
  say(tags.length > 0 && !bad.length && (!HASH || meta === ver), `${page} 스크립트 ${tags.length}개 꼬리표 ${HASH ? '= 파일마다 내용 지문' : '?v=' + ver}${HASH ? ` · 판 ${meta || '(없음)'}` : ''}${bad.length ? ` — 다른 것 ${bad.length}개(${bad.slice(0, 3).join(' · ')})` : ''}`);
}
const listOf = name => { const b = sw.match(new RegExp(`const ${name}\\s*=\\s*\\[([\\s\\S]*?)\\n\\];`)); return b ? [...b[1].matchAll(/'\.\/([^']+)'/g)].map(m => m[1]) : []; };
const pre = [...new Set(listOf('CORE'))];                                 // 설치 때 담는 것
const files = [...new Set([...pre, ...listOf('LATER'), ...listOf('LAZY')])];   // + 쓸 때 담는 소리 · 라이브러리(설치 때 받지 않는다 — sw.js LATER 설명)
const miss = [], wrong = [];
for (let i = 0; i < files.length; i += 8) {
  await Promise.all(files.slice(i, i + 8).map(async f => {
    let ok = false, buf = null;
    for (let k = 0; k < 2 && !ok; k++) { try { const r = await get(f); ok = r.ok; buf = ok ? Buffer.from(await r.arrayBuffer()) : null; } catch (e) { ok = false; } }
    if (!ok) miss.push(f);
    else if (HASH && HASH['./' + f] && crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12) !== HASH['./' + f]) wrong.push(f);
  }));
}
say(files.length > 20 && !miss.length, `오프라인 파일(sw.js CORE · LAZY · LATER) ${files.length}개 받아짐${miss.length ? ` — 못 받은 것 ${miss.length}개: ${miss.slice(0, 5).join(' · ')}` : ''}`);
if (HASH) say(!wrong.length, `파일 내용 = sw.js 지문 ${Object.keys(HASH).length}개${wrong.length ? ` — 다른 것 ${wrong.length}개: ${wrong.slice(0, 5).join(' · ')}` : ''}`);

// ③ 크롬으로 열어 본다
let chromium = null;
try { ({ chromium } = await import('playwright')); } catch (e) { say(false, `playwright 가 없습니다 — npm ci 뒤 npx playwright install chromium (${e.message})`); }
if (chromium) {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  try {
    // 잠금 화면 — 열어 두지 않은 창에서는 시작 잠금이 그대로 떠야 한다
    {
      const ctx = await browser.newContext(), page = await ctx.newPage();
      await page.goto(bust(site), { waitUntil: 'domcontentloaded', timeout: 60000 });
      const lock = await page.waitForFunction(() => { const i = document.querySelector('input[type=password]'); return !!i && !!i.offsetParent; }, null, { timeout: 30000 }).then(() => true).catch(() => false);
      say(lock, `시작 잠금 화면이 뜬다(비밀번호 칸)`);
      await ctx.close();
    }
    const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
    await ctx.addInitScript(() => { try { sessionStorage.setItem('vfrUnlocked', '1'); sessionStorage.setItem('vfrStartApt', '1'); } catch (e) { /* 그만 */ } });
    const page = await ctx.newPage(), errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(site, { waitUntil: 'domcontentloaded', timeout: 60000 });
    const up = await page.waitForFunction(() => typeof switchMode === 'function' && typeof S === 'object' && S !== null && !!document.getElementById('cdu-wrap'), null, { timeout: 90000 }).then(() => true).catch(() => false);
    const got = await page.evaluate(() => [...document.querySelectorAll('script[src*="?v="]')].map(s => s.getAttribute('src').split('?v='))).catch(() => []);
    say(up && got.length > 0 && got.every(([src, v]) => v === want1(src)), `앱이 뜬다(스크립트 ${got.length}개 · 꼬리표 ${HASH ? '파일마다 지문' : '?v=' + ver})`);
    // 오프라인 캐시 — 서비스 워커가 새 이름으로 파일을 다 받는다(인터넷 없이 여는 길)
    let cache = 0, okN = 0;
    for (let k = 0; k < 80; k++) {   // 4분까지(3초마다) — 큰 파일(지도 자료)은 뒤에 받는다
      [cache, okN] = await page.evaluate(async name => {
        if (!navigator.serviceWorker || !window.caches) return [-1, 0];
        if (!(await caches.has(name))) return [0, 0];
        const c = await caches.open(name), h = await c.match('./__hash.json');
        return [(await c.keys()).length, h ? Object.keys(await h.json()).length : 0];
      }, seen).catch(() => [0, 0]);
      if (cache < 0 || (cache >= Math.floor(pre.length * 0.95) && (!HASH || okN))) break;
      await sleep(3000);
    }
    say(cache >= Math.floor(pre.length * 0.95), `오프라인 캐시 ${seen} — 받은 파일 ${Math.max(0, cache)}/${pre.length}(쓸 때 받는 소리 · 라이브러리 ${files.length - pre.length}개 빼고)${cache < 0 ? ' (서비스 워커 없음)' : ''}`);
    // 관리 1 — 서비스 워커가 받은 파일의 지문을 맞춰 보고 '확인됨'에 적었는지(다음 배포에서는 이것들을 받지 않고 옮긴다)
    if (HASH) { const want = pre.filter(f => HASH['./' + f]).length; say(okN >= Math.floor(want * 0.95), `오프라인 캐시 지문 확인 ${okN}/${want}`); }
    // 📱 기기 화면
    const vw = await ctx.newPage(), verr = [];
    vw.on('pageerror', e => verr.push(e.message));
    await vw.goto(new URL('remote.html', site).href, { waitUntil: 'domcontentloaded', timeout: 60000 });
    const rvOk = await vw.waitForFunction(() => /QR/.test((document.getElementById('rv-cover-msg') || {}).textContent || '') && typeof rdBus === 'function', null, { timeout: 30000 }).then(() => true).catch(() => false);
    say(rvOk && !verr.length, `📱 기기 화면(remote.html)이 뜬다${verr.length ? ' — 오류 ' + verr.slice(0, 2).join(' | ') : ''}`);
    await new Promise(r => setTimeout(r, 3000));   // 늦게 나는 오류(타일 · 늦게 읽는 파일)
    say(!errs.length, `앱 오류 없음${errs.length ? ` — ${errs.length}건: ${errs.slice(0, 3).join(' | ')}` : ''}`);
  } catch (e) {
    say(false, `크롬 점검이 멈췄습니다 — ${e.message}`);
  } finally { await browser.close(); }
}
finish();

function finish() {
  const bad = rows.filter(r => !r[0]).length;
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### 실제 사이트 점검 — ${bad ? `✗ ${bad}건 실패` : '✓ 모두 통과'}\n\n${site} · \`${want}\`\n\n`
      + rows.map(([ok, m]) => `- ${ok ? '✓' : '✗'} ${m}`).join('\n') + '\n');
  }
  console.log(bad ? `\n✗ ${bad}건 실패` : '\n✓ 실제 사이트 점검 통과');
  process.exit(bad ? 1 : 0);
}
