// 🧤 큰 단추 모드(77-glove.js · html.glove)
//   ⚙ 설정 🖥 화면 탭의 줄로 켜기 · 단추가 손가락 크기로 · 같은 단추 두 번 닿음은 한 번으로(옆 단추 · 자판 · 간격 지난 뒤는 그대로) ·
//   간격 고르기(끔 · 0.3 · 0.6 s) · 도구 메뉴 · 기능 찾기 · 내보내기 묶음 · 새로 열어도 그대로 · 끄면 원래대로
import { reopenApp } from '../lib/env.mjs';

export const name = '큰 단추 모드';

export async function run(page, t) {
  await page.waitForFunction(() => typeof gloveSet === 'function' && typeof toggleSettings === 'function', null, { timeout: 30000 });
  await page.evaluate(() => { localStorage.removeItem('gloveMode'); gloveSet(false, 300); });
  const H = () => page.evaluate(() => {
    const b = document.createElement('button'); b.className = 'sim-btn'; b.textContent = 'X'; document.body.appendChild(b);
    const h = b.getBoundingClientRect().height, fs = parseFloat(getComputedStyle(b).fontSize); b.remove();
    return { h, fs, cls: document.documentElement.classList.contains('glove') };
  });
  const S0 = await H();

  // ── 1 ⚙ 설정 🖥 화면 탭 → 큰 단추 '켬' ──
  await page.evaluate(() => toggleSettings());
  await page.click('#set-wrap .dz-set-tabs [data-act="setRowTab"][data-cat="view"]');
  const vis = await page.evaluate(() => { const r = document.querySelector('#set-wrap [data-sid="glove"]'), g = document.querySelector('#set-wrap [data-sid="gloveGap"]'); return !!r && !!g && r.offsetParent !== null && g.offsetParent !== null; });
  await page.click(`#set-wrap [data-sid="glove"] [data-arg='["glove",true]']`);
  await page.waitForFunction(() => document.documentElement.classList.contains('glove'), null, { timeout: 5000 }).catch(() => {});
  const S1 = await H();
  const L1 = await page.evaluate(() => ({ ls: localStorage.getItem('gloveMode'), on: (document.querySelector('#set-wrap [data-sid="glove"] .sim-btn.on') || {}).textContent || '' }));
  t.ok(vis && S1.cls && S1.h >= 40 && S1.h > S0.h && S1.fs > S0.fs && /"on":true/.test(L1.ls || '') && L1.on === '켬',
    `🖥 화면 탭 → 큰 단추 켬 — 단추 높이 ${S0.h.toFixed(0)} → ${S1.h.toFixed(0)}px · 글자 ${S0.fs} → ${S1.fs}px · 저장`);

  // ── 2 같은 단추를 짧은 사이에 두 번 → 한 번 · 옆 단추는 그대로 ──
  await page.evaluate(() => {
    toggleSettings(false);
    const w = document.getElementById('set-wrap'); if (w) w.style.display = 'none';
    const d = document.createElement('div'); d.id = '__gl'; d.style.cssText = 'position:fixed;left:200px;top:200px;z-index:99999;display:flex;gap:10px;background:#000;padding:10px';
    d.innerHTML = '<button class="sim-btn" id="__ga">A</button><button class="sim-btn" id="__gb">B</button>';
    document.body.appendChild(d); window.__gn = { a: 0, b: 0 };
    d.querySelector('#__ga').addEventListener('click', () => window.__gn.a++); d.querySelector('#__gb').addEventListener('click', () => window.__gn.b++);
  });
  const ctr = async id => { const r = await page.locator(id).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  const [ax, ay] = await ctr('#__ga'), [bx, by] = await ctr('#__gb');
  const e0 = await page.evaluate(() => glove.eaten);
  await page.mouse.click(ax, ay); await page.mouse.click(ax + 2, ay + 1);
  const N1 = await page.evaluate(() => Object.assign({}, window.__gn));
  await page.mouse.click(bx, by);
  const N2 = await page.evaluate(() => Object.assign({}, window.__gn, { eaten: glove.eaten }));
  t.ok(N1.a === 1 && N2.b === 1 && N2.eaten === e0 + 1, `같은 단추 두 번 닿음 → 한 번(A ${N1.a}) · 옆 단추 B 는 바로 눌린다(B ${N2.b}) · 버린 것 ${N2.eaten - e0}`);

  // ── 3 간격(0.3 s)이 지나면 다시 눌린다 · 앱이 스스로 누른 것(click())은 막지 않는다 ──
  await page.mouse.click(ax, ay);
  await page.waitForFunction(() => performance.now() - glove.ck.t > glove.gap + 20, null, { timeout: 5000 });
  await page.mouse.click(ax, ay);
  const N3 = await page.evaluate(() => window.__gn.a);
  const N4 = await page.evaluate(() => { const a = document.getElementById('__ga'); a.click(); a.click(); return window.__gn.a; });
  t.ok(N3 === 3 && N4 === 5, `간격이 지나면 다시 눌린다(A ${N3}) · 앱이 스스로 누른 것은 막지 않는다(A ${N4})`);

  // ── 4 간격 고르기 — '끔'이면 두 번 다 · 손가락 누름(pointerdown)도 같은 규칙 ──
  await page.evaluate(() => { toggleSettings(); });
  await page.click('#set-wrap .dz-set-tabs [data-act="setRowTab"][data-cat="view"]');
  await page.click(`#set-wrap [data-sid="gloveGap"] [data-arg='["gloveGap",0]']`);
  const G0 = await page.evaluate(() => ({ gap: glove.gap, on: glove.on, lbl: (document.querySelector('#set-wrap [data-sid="gloveGap"] .sim-btn.on') || {}).textContent || '' }));
  await page.evaluate(() => { toggleSettings(false); const w = document.getElementById('set-wrap'); if (w) w.style.display = 'none'; window.__gn.a = 0; });
  await page.mouse.click(ax, ay); await page.mouse.click(ax, ay);
  const N5 = await page.evaluate(() => window.__gn.a);
  const PD = await page.evaluate(() => {
    gloveSet(null, 600);
    const a = document.getElementById('__ga'), b = document.getElementById('__gb'), ev = (el, x) => ({ target: el, clientX: x, clientY: 0 });
    glove.pd.el = null;
    return [glove.gap, _gloveDup(glove.pd, ev(a, 10)), _gloveDup(glove.pd, ev(a, 14)), _gloveDup(glove.pd, ev(a, 80)), _gloveDup(glove.pd, ev(b, 80))];
  });
  t.ok(G0.gap === 0 && G0.on && G0.lbl === '끔' && N5 === 2 && PD.join() === '600,false,true,false,false',
    `간격 '끔' → 두 번 다(A ${N5}) · 0.6 s · 누름도 같은 자리 30px 안만 막는다(${PD.slice(1).join(' ')})`);

  // ── 5 도구 메뉴 · 기능 찾기 · 내보내기 묶음 ──
  const M = await page.evaluate(() => {
    toggleTools(); const m = document.getElementById('tools-menu'), b = m && m.querySelector('[data-tool="gloveToggle"]');
    const before = b ? b.textContent : ''; if (b) b.click(); const after = b ? b.textContent : '', open = m && m.style.display === 'block';
    if (m) m.style.display = 'none';
    return { before, after, open, cls: document.documentElement.classList.contains('glove'), find: FIND_ITEMS.some(x => x[1] === 'gloveToggle'), grp: _setGroup('gloveMode') };
  });
  t.ok(/ON/.test(M.before) && /OFF/.test(M.after) && M.open && !M.cls && M.find && M.grp === '창 배치 · 화면',
    `도구 메뉴 '${M.before}' → '${M.after}'(메뉴는 열린 채) · 기능 찾기 · 내보내기 묶음 '${M.grp}'`);

  // ── 6 켜 두고 새로 열면 그대로 · 끄면 원래 크기 · 저장 지움 ──
  await page.evaluate(() => { document.getElementById('__gl').remove(); gloveSet(true, 300); });
  page = await reopenApp(page, {});
  await page.waitForFunction(() => typeof gloveSet === 'function', null, { timeout: 30000 });
  const R1 = await page.evaluate(() => ({ cls: document.documentElement.classList.contains('glove'), on: glove.on, gap: glove.gap }));
  await page.evaluate(() => gloveSet(false, 300));
  const S2 = await H(), L2 = await page.evaluate(() => localStorage.getItem('gloveMode'));
  t.ok(R1.cls && R1.on && R1.gap === 300 && !S2.cls && Math.abs(S2.h - S0.h) < 0.5 && L2 === null,
    `새로 열어도 켜진 채 · 끄면 원래 크기(${S2.h.toFixed(0)}px) · 저장 지움`);

  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile|WebGL|webgl|context lost/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
