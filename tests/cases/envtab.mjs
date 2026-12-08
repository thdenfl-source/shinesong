// 환경 창 주제별 탭(29-env.js ENV_CATS · envTab) · 🧰 도구 메뉴 굴림(33-train4.js toggleTools)
//   작은 화면(휴대폰 가로 844 × 390)에서 환경 창이 화면 안에 들고 · 탭마다 끝까지 굴러 보이고 ·
//   도구 메뉴가 화면을 넘으면 메뉴 안에서 굴려 맨 아래 항목까지 누를 수 있다.
import { frames } from '../lib/env.mjs';
export const name = '환경 탭 · 도구 메뉴 굴림';

export async function run(page, t) {
  await page.waitForFunction(() => typeof toggleEnvPanel === 'function' && typeof envTab === 'function' && typeof toggleTools === 'function', null, { timeout: 30000 });
  const vp0 = page.viewportSize();

  // ── 1 탭 — 행은 한 탭에만 · 한 탭만 보인다 ──
  const A = await page.evaluate(() => {
    try { localStorage.removeItem('envCat'); } catch (e) { /* 무시 */ }
    envCat = 'wx'; toggleEnvPanel();
    const w = document.getElementById('env-wrap'), secs = [...w.querySelectorAll('.env-sec')];
    const rows = [...w.querySelectorAll('.env-row')], keys = [...new Set([...w.querySelectorAll('[data-env]')].map(b => b.dataset.env.split(':')[0]))];
    return {
      tabs: w.querySelectorAll('[data-envtab]').length, cats: ENV_CATS.length, secs: secs.length,
      vis: secs.filter(s => getComputedStyle(s).display !== 'none').map(s => s.dataset.cat),
      orphan: rows.filter(r => !r.closest('.env-sec')).length,
      empty: secs.filter(s => !s.querySelector('.env-row')).length,
      keys: keys.length, envKeys: keys.filter(k => k in env).length,
      notes: [...w.querySelectorAll('[data-envv]')].filter(n => !n.closest('.env-sec')).length,
      on: (w.querySelector('[data-envtab].on') || {}).dataset?.envtab,
    };
  });
  t.ok(A.tabs === A.cats && A.secs === A.cats && A.empty === 0, `환경 창 — 탭 ${A.tabs}개 · 묶음 ${A.secs}개(빈 묶음 ${A.empty})`);
  t.ok(A.vis.length === 1 && A.vis[0] === 'wx' && A.on === 'wx', `한 번에 한 탭만 보인다(${A.vis.join(',')} · 켜진 탭 ${A.on})`);
  t.ok(A.orphan === 0 && A.notes === 0 && A.keys === A.envKeys && A.keys > 10, `모든 행 · 설명이 어느 한 탭에 든다(행 밖 ${A.orphan} · 설명 밖 ${A.notes} · 설정 ${A.keys}가지)`);

  // ── 2 탭 누르기 → 그 묶음 · 기억 · 안의 단추가 듣는다(탭은 그대로) ──
  await page.click('#env-wrap [data-envtab="ice"]');
  await page.click('#env-wrap [data-env="iceSev:3"]');
  const B = await page.evaluate(() => {
    const w = document.getElementById('env-wrap');
    const vis = [...w.querySelectorAll('.env-sec')].filter(s => getComputedStyle(s).display !== 'none').map(s => s.dataset.cat);
    let saved = null; try { saved = localStorage.getItem('envCat'); } catch (e) { /* 무시 */ }
    return { vis, saved, sev: env.iceSev, on: !!w.querySelector('[data-env="iceSev:3"].on'), sel: (w.querySelector('[data-envtab="ice"]') || {}).getAttribute?.('aria-selected') };
  });
  t.ok(B.vis.length === 1 && B.vis[0] === 'ice' && B.saved === 'ice' && B.sel === 'true', `❄ 착빙 탭 — 그 묶음만 · 기억(${B.saved})`);
  t.ok(B.sev === 3 && B.on, `탭 안 단추가 듣는다 — 착빙 세기 ${B.sev}`);
  await page.evaluate(() => { envSet({ iceSev: 2 }); toggleEnvPanel(); toggleEnvPanel(); });
  const C = await page.evaluate(() => { const w = document.getElementById('env-wrap'); const r = (w.querySelector('[data-envtab].on') || {}).dataset?.envtab; toggleEnvPanel(); return r; });
  t.eq(C, 'ice', '닫았다 다시 열어도 고른 탭 그대로');

  // ── 3 휴대폰 가로(844 × 390) — 환경 창이 화면 안 · 탭마다 끝까지 굴러 보인다 ──
  await page.setViewportSize({ width: 844, height: 390 });
  await frames(page, 3);   // 창 크기를 바꾼 뒤 그림 박자(27 — 고정 대기 대신)
  const D = await page.evaluate(() => {
    toggleEnvPanel();
    const w = document.getElementById('env-wrap'), box = w.querySelector('.env-box'), body = w.querySelector('.env-body');
    const rb = box.getBoundingClientRect(), out = { top: rb.top, bottom: rb.bottom, ih: innerHeight, tabs: [] };
    for (const [k] of ENV_CATS) {
      envTab(k);
      const bt = [...w.querySelectorAll(`.env-sec[data-cat="${k}"] button`)], last = bt[bt.length - 1];
      body.scrollTop = body.scrollHeight;
      const br = body.getBoundingClientRect(), lr = last.getBoundingClientRect();
      out.tabs.push({ k, ok: lr.bottom <= br.bottom + 1 && lr.top >= br.top - 1, scr: body.scrollHeight > body.clientHeight + 1 });
    }
    out.oy = getComputedStyle(body).overflowY;
    envTab('wx'); toggleEnvPanel();
    return out;
  });
  t.ok(D.top >= 0 && D.bottom <= D.ih + 1, `휴대폰 가로 — 환경 창이 화면 안(${Math.round(D.top)}~${Math.round(D.bottom)} / ${D.ih})`);
  t.ok(D.oy === 'auto' && D.tabs.every(x => x.ok), `탭마다 끝까지 굴러 맨 아래 단추가 보인다(${D.tabs.map(x => x.k + (x.ok ? '✓' : '✗') + (x.scr ? '↕' : '')).join(' ')})`);

  // ── 4 🧰 도구 메뉴 — 위에 붙은 단추(칵핏 모드처럼)에서 열면 화면 안 · 메뉴 안에서 굴려 맨 아래까지 ──
  await page.evaluate(() => {
    const b = document.createElement('button'); b.id = '__tt-btn'; b.className = 'sim-btn'; b.dataset.act = 'toggleTools'; b.textContent = '🧰';
    Object.assign(b.style, { position: 'fixed', right: '8px', top: '40px', zIndex: 30010, width: '60px', height: '30px' });
    document.body.appendChild(b);
  });
  await page.click('#__tt-btn');
  await frames(page, 2);
  const E = await page.evaluate(() => {
    const m = document.getElementById('tools-menu'), r = m.getBoundingClientRect(), all = m.querySelectorAll('[data-tool]');
    const last = all[all.length - 1];
    m.scrollTop = m.scrollHeight;
    const lr = last.getBoundingClientRect(), mr = m.getBoundingClientRect();
    // 맨 아래 항목을 눌러도 다른 창이 뜨지 않게 — 그 함수만 잠시 바꿔 낀다
    window.__ttHit = 0; window.__ttName = last.dataset.tool; window.__ttKeep = window[last.dataset.tool];
    window[last.dataset.tool] = () => { window.__ttHit++; };
    return { top: r.top, bottom: r.bottom, ih: innerHeight, n: all.length, scr: m.scrollHeight > m.clientHeight + 1, oy: getComputedStyle(m).overflowY,
      vis: lr.bottom <= mr.bottom + 1 && lr.top >= mr.top - 1, below: r.top >= 70 - 1 };
  });
  t.ok(E.top >= 0 && E.bottom <= E.ih + 1 && E.below, `휴대폰 가로 — 도구 메뉴가 단추 아래 · 화면 안(${Math.round(E.top)}~${Math.round(E.bottom)} / ${E.ih})`);
  t.ok(E.scr && E.oy === 'auto' && E.vis, `메뉴가 넘치면 안에서 굴러 맨 아래 항목(${E.n}번째)이 보인다`);
  await page.click(`#tools-menu [data-tool="${await page.evaluate(() => window.__ttName)}"]`);
  const F = await page.evaluate(() => {
    const r = { hit: window.__ttHit, shut: document.getElementById('tools-menu').style.display === 'none' };
    window[window.__ttName] = window.__ttKeep; delete window.__ttKeep;
    return r;
  });
  t.ok(F.hit === 1 && F.shut, `굴려 내린 맨 아래 항목을 누를 수 있다(눌림 ${F.hit} · 메뉴 닫힘 ${F.shut})`);

  // ── 5 큰 화면 — 메뉴가 다 들어가면 굴림 없이 예전 그대로 ──
  await page.setViewportSize(vp0 || { width: 1400, height: 900 });
  await frames(page, 3);
  await page.click('#__tt-btn');
  await frames(page, 2);
  const G = await page.evaluate(() => {
    const m = document.getElementById('tools-menu'), r = m.getBoundingClientRect();
    const o = { top: r.top, bottom: r.bottom, ih: innerHeight, mh: m.style.maxHeight, fits: m.scrollHeight <= innerHeight - 12 };
    m.style.display = 'none'; document.getElementById('__tt-btn').remove();
    return o;
  });
  t.ok(G.bottom <= G.ih + 1 && (!G.fits || G.mh === ''), `큰 화면 — 화면 안(${Math.round(G.top)}~${Math.round(G.bottom)} / ${G.ih}) · 다 들어가면 높이 제한 없음(${G.mh || '없음'})`);
}
