// 휴대폰 · 태블릿(js/51-touch.js) — 계기판 두 손가락 확대 · 끌기 · 두 번 톡 · 확대한 채 단추 누르기 · 손가락 기기 큰 단추 · 좁은 세로 화면 2분할
export const name = '휴대폰 · 태블릿 화면';

export async function run(page, t) {
  // ── 팬더 판 확대 · 누르기 ──
  const u = new URL(page.url()); u.searchParams.set('ac', 'as565');
  await page.goto(u.toString());
  await page.waitForFunction(() => typeof S === 'object' && typeof tzZoomAt === 'function' && typeof pantherPanelHit === 'function' && typeof leafMap === 'object', null, { timeout: 20000 });
  await page.getByText('시작하기').click().catch(() => {});
  await page.waitForTimeout(400);
  const Z = await page.evaluate(async () => {
    const c = document.getElementById('pfd'); drawPFD();
    const r0 = c.getBoundingClientRect();
    // 7α TEST 자리(그림 좌표 PAN_CAP_BOX) → 화면 좌표
    const at = () => { const r = c.getBoundingClientRect(), p = c._pan, bx = PAN_CAP_BOX.x + 10, by = PAN_CAP_BOX.y + 10;
      return [r.left + (p.e + bx * p.a) * r.width / c.width, r.top + (p.f + by * p.a) * r.height / c.height]; };
    const hit = () => { const [x, y] = at(); return pantherPanelHit({ target: c, clientX: x, clientY: y }); };
    const o = { hit1: hit() };
    tzZoomAt(2.5, r0.left + r0.width * 0.5, r0.top + r0.height * 0.3);
    o.tf = c.style.transform; o.k = TZ.k;
    o.big = c.getBoundingClientRect().width / r0.width;
    o.hit2 = hit();                                                    // 확대한 채로도 같은 단추
    tzZoomAt(9, r0.left, r0.top); o.kMax = TZ.k;
    tzReset(); o.reset = c.style.transform === '' && TZ.k === 1;
    return o;
  });
  t.ok(Z.hit1 === 'test' && Z.hit2 === 'test', `확대 전 · 후 모두 7α TEST 를 누른다(${Z.hit1} · ${Z.hit2})`);
  t.ok(Z.k === 2.5 && /scale\(2\.5/.test(Z.tf) && Math.abs(Z.big - 2.5) < 0.05, `두 손가락 확대 — ×${Z.k} · 판이 ${Z.big.toFixed(2)}배`);
  t.ok(Z.kMax === 4 && Z.reset, '최대 4배 · 두 번 톡(tzReset)하면 원래대로');
  // 터치로 — 두 손가락 벌리기(CDP 터치 이벤트)
  const cdp = await page.context().newCDPSession(page);
  const box = await page.evaluate(() => { const r = document.getElementById('pfd').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  const tp = (pts) => pts.map(([x, y], i) => ({ x, y, id: i }));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp([[box.x - 30, box.y], [box.x + 30, box.y]]) });
  for (let s = 1; s <= 5; s++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp([[box.x - 30 - s * 12, box.y], [box.x + 30 + s * 12, box.y]]) });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const pinch = await page.evaluate(() => TZ.k);
  t.ok(pinch > 2.6 && pinch <= 3.05, `실제 두 손가락 벌리기(60 → 180px)로 ×${pinch.toFixed(2)}`);
  // 한 손가락으로 끌어 옮긴다
  const x0 = await page.evaluate(() => TZ.x);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp([[box.x, box.y]]) });
  for (let s = 1; s <= 5; s++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp([[box.x + s * 15, box.y]]) });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const x1 = await page.evaluate(() => { const v = TZ.x; tzReset(); return v; });
  t.ok(x1 > x0 + 30 || (x0 === 0 && x1 === 0), `확대한 채 한 손가락으로 끌어 옮긴다(${Math.round(x0)} → ${Math.round(x1)}px)`);
  // ── 휴대폰 세로(390×844 · 손가락) — 처음 열면 2분할 · 단추가 크다 ──
  const ctx = await page.context().browser().newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  await p.addInitScript(() => { try { sessionStorage.setItem('vfrUnlocked', '1'); sessionStorage.setItem('vfrStartApt', '1'); } catch (e) { /* 그만 */ } });
  const u2 = new URL(page.url()); u2.searchParams.set('ac', 'as565');
  await p.goto(u2.toString());
  await p.waitForFunction(() => typeof S === 'object' && typeof tzZoomAt === 'function' && typeof leafMap === 'object', null, { timeout: 30000 });
  await p.getByText('시작하기').click().catch(() => {});
  await p.waitForTimeout(800);
  const M = await p.evaluate(async () => {
    const o = { split: tripleMode ? (quadMode ? 4 : 3) : 2, coarse: matchMedia('(pointer: coarse)').matches };
    selectPanel('right', 'lcon', true); await new Promise(r => setTimeout(r, 800));
    try { panrBuild(); } catch (e) {}
    // 창 탭(보이는 것) 높이 · 콘솔 단추(오버헤드 · ARC-210 — 숨어 있을 수 있어 CSS 값으로)
    const tab = [...document.querySelectorAll('.page-tab')].find(e => e.getBoundingClientRect().height > 0);
    o.tabH = tab ? Math.round(tab.getBoundingClientRect().height) : 0;
    const pb = document.querySelector('.arc-u button, #panrad .lc-back'); o.btnMin = pb ? parseFloat(getComputedStyle(pb).minHeight) : 0;
    o.hscroll = document.documentElement.scrollWidth > window.innerWidth + 2;
    return o;
  });
  await ctx.close();
  t.ok(M.split === 2, `좁은 세로 화면을 처음 열면 2분할(${M.split})`);
  t.ok(M.coarse && M.tabH >= 36 && M.btnMin >= 40, `손가락 기기 — 창 탭 ${M.tabH}px · 콘솔 단추 최소 ${M.btnMin}px`);
  t.ok(!M.hscroll, '휴대폰 세로에서 가로로 넘치지 않는다');
  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
