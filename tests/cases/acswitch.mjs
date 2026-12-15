// 처음 화면에서 기종을 바꾸며 Cockpit Mode 를 고르면 — 다시 불러온 페이지가 고른 화면(Cockpit)으로 바로(00-gate.js 넘겨주기)
//   (전에는 다시 불러오기 직전에 적은 sessionStorage 가 가끔 사라져 분할 화면 한 패널에 갇히거나 비밀번호를 다시 물었다)
//   주소만으로(이 브라우저의 표 없이) 넘겨주기를 흉내 내도 잠금은 풀리지 않는다
export const name = '기종 바꾸기 · Cockpit';

export async function run(page, t) {
  const ready = () => page.waitForFunction(() => typeof S === 'object' && typeof window.gateLocked === 'boolean', null, { timeout: 30000 });
  // 조건이 설 때까지(ms 안) — 기다리는 사이 페이지가 한 번 더 바뀌어도(문맥이 사라져도) 새 페이지에서 이어 기다린다
  //   (예전엔 20초 한 번 · 문맥이 사라지면 곧바로 넘어가 아직 뜨지 않은 페이지를 읽었다 — CI 첫 묶음에서 as565:false 한 번)
  const until = async (fn, ms) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      try { await page.waitForFunction(fn, null, { timeout: Math.max(1000, end - Date.now()) }); return true; }
      catch (e) { if (!/context was destroyed|navigat/i.test(String(e && e.message))) return false; }
    }
    return false;
  };
  const res = [];
  for (const ac of ['cn235', 'as565', 'aw189']) {
    await Promise.all([page.waitForNavigation({ timeout: 20000 }).catch(() => {}), page.evaluate(() => { window.uiConfirm = () => Promise.resolve(true); goStartScreen(); }).catch(() => {})]);
    await ready();
    const gate = await page.waitForFunction(() => window.gateLocked === true && getComputedStyle(document.getElementById('gate-mode')).display !== 'none', null, { timeout: 15000 }).then(() => true, () => false);
    await page.evaluate(a => document.querySelector(`.gate-ac-btn[data-ac="${a}"]`).click(), ac);
    await Promise.all([page.waitForNavigation({ timeout: 15000 }).catch(() => {}), page.evaluate(() => document.getElementById('gate-mode-cockpit').click())]);
    await ready();
    // 고른 화면이 자리 잡을 때까지(14b-simgnd.js startModeApply 가 vfrStartDone 을 적는다) — 바쁜 CI 에서도 넉넉히 45초
    await until(() => typeof S === 'object' && window.vfrStartDone && window._cockpitOn === true && _soloActive && _soloCurrent === 'm3d', 45000);
    await ready();
    res.push(await page.evaluate(() => ({ ac: AC_TYPE, locked: window.gateLocked, ck: !!window._cockpitOn, solo: _soloActive && _soloCurrent, url: location.search, hand: localStorage.getItem('vfrHandoff'),
      done: window.vfrStartDone || '-', mode: sessionStorage.getItem('vfrStartMode') || '-', again: sessionStorage.getItem('vfrChooseAgain') || '-',
      nav: (performance.getEntriesByType('navigation')[0] || {}).type || '-' })).then(r => Object.assign(r, { gate })));
  }
  const why = r => r.solo === 'm3d' ? '' : `[잠금 ${r.locked} · 화면 ${r.mode} · 시작 ${r.done} · ck ${r.ck} · 처음 화면 ${r.gate} · 다시 고르기 ${r.again} · 불러온 길 ${r.nav} · 주소 ${r.url || '-'}]`;
  t.ok(res.every((r, i) => r.ac === ['cn235', 'as565', 'aw189'][i] && !r.locked && r.ck && r.solo === 'm3d' && !/[?&](h|start|ac)=/.test(r.url) && !r.hand),
    `기종을 바꾸며 Cockpit Mode — 세 번 다 그 기종의 Cockpit 으로 · 주소 · 표는 지운다 (${res.map(r => `${r.ac}:${r.solo}${why(r)}`).join(' · ')})`);
  // 다시 불러오기 바로 앞에 적은 저장소가 사라진 경우 흉내 — 잠금을 푼 탭에서 표(vfrHandoff)도 없고 '다시 고르기'도 남아 있다
  //   (2026-12-15 main CI 4/12 — as565:false · 잠금 true · 화면 - · 다시 고르기 1 · 주소 - : 처음 화면에 다시 갇혔다)
  await Promise.all([page.waitForNavigation({ timeout: 20000 }).catch(() => {}), page.evaluate(() => {
    sessionStorage.setItem('vfrChooseAgain', '1'); sessionStorage.removeItem('vfrStartMode'); lsDel('vfrHandoff');
    const u = new URL(location.href); u.search = '?ac=cn235&h=lost123&start=cockpit'; location.replace(u.toString());
  })]);
  await ready();
  await until(() => typeof S === 'object' && window.vfrStartDone && window._cockpitOn === true && _soloActive && _soloCurrent === 'm3d', 45000);
  const lost = await page.evaluate(() => ({ ac: AC_TYPE, locked: window.gateLocked, solo: _soloActive && _soloCurrent, url: location.search, again: sessionStorage.getItem('vfrChooseAgain') || '-' }));
  t.ok(lost.ac === 'cn235' && !lost.locked && lost.solo === 'm3d' && !/[?&](h|start|ac)=/.test(lost.url) && lost.again === '-',
    `잠금을 푼 탭 — 넘겨주기 표가 사라져도 주소의 고른 화면으로(처음 화면에 갇히지 않는다 · ${JSON.stringify(lost)})`);
  // 주소만으로 흉내 — 잠금이 안 풀린 새 탭
  const tb = await page.context().browser().newPage();   // 새 컨텍스트 — 저장소가 비어 잠금이 안 풀린 탭
  const u = new URL(page.url()); u.search = '?h=fake123&start=cockpit&ac=cn235';
  // 새 탭은 'load'(타일 · 늦게 읽는 파일까지)를 기다리면 부하에서 30초를 넘긴 일이 있다 — 문서만 서면 잠금 상태를 기다린다
  await tb.goto(u.toString(), { waitUntil: 'domcontentloaded', timeout: 60000 }); await tb.waitForFunction(() => typeof window.gateLocked === 'boolean', null, { timeout: 45000 });
  const by = await tb.evaluate(() => ({ locked: window.gateLocked, pw: getComputedStyle(document.getElementById('gate-pw')).display !== 'none' }));
  await tb.close();
  t.ok(by.locked && by.pw, '주소(h · start)만으로는 비밀번호를 건너뛰지 못한다');
}
