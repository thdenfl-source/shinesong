// 처음 화면에서 기종을 바꾸며 Cockpit Mode 를 고르면 — 다시 불러온 페이지가 고른 화면(Cockpit)으로 바로(00-gate.js 넘겨주기)
//   (전에는 다시 불러오기 직전에 적은 sessionStorage 가 가끔 사라져 분할 화면 한 패널에 갇히거나 비밀번호를 다시 물었다)
//   주소만으로(이 브라우저의 표 없이) 넘겨주기를 흉내 내도 잠금은 풀리지 않는다
export const name = '기종 바꾸기 · Cockpit';

export async function run(page, t) {
  const ready = () => page.waitForFunction(() => typeof S === 'object' && typeof window.gateLocked === 'boolean', null, { timeout: 30000 });
  const res = [];
  for (const ac of ['cn235', 'as565', 'aw189']) {
    await Promise.all([page.waitForNavigation({ timeout: 20000 }).catch(() => {}), page.evaluate(() => { window.uiConfirm = () => Promise.resolve(true); goStartScreen(); }).catch(() => {})]);
    await ready();
    await page.waitForFunction(() => window.gateLocked === true && getComputedStyle(document.getElementById('gate-mode')).display !== 'none', null, { timeout: 15000 }).catch(() => {});
    await page.evaluate(a => document.querySelector(`.gate-ac-btn[data-ac="${a}"]`).click(), ac);
    await Promise.all([page.waitForNavigation({ timeout: 15000 }).catch(() => {}), page.evaluate(() => document.getElementById('gate-mode-cockpit').click())]);
    await ready();
    await page.waitForFunction(() => window._cockpitOn === true && _soloActive && _soloCurrent === 'm3d', null, { timeout: 20000 }).catch(() => {});
    res.push(await page.evaluate(() => ({ ac: AC_TYPE, locked: window.gateLocked, ck: !!window._cockpitOn, solo: _soloActive && _soloCurrent, url: location.search, hand: localStorage.getItem('vfrHandoff') })));
  }
  t.ok(res.every((r, i) => r.ac === ['cn235', 'as565', 'aw189'][i] && !r.locked && r.ck && r.solo === 'm3d' && !/[?&](h|start|ac)=/.test(r.url) && !r.hand),
    `기종을 바꾸며 Cockpit Mode — 세 번 다 그 기종의 Cockpit 으로 · 주소 · 표는 지운다 (${res.map(r => `${r.ac}:${r.solo}`).join(' · ')})`);
  // 주소만으로 흉내 — 잠금이 안 풀린 새 탭
  const tb = await page.context().browser().newPage();   // 새 컨텍스트 — 저장소가 비어 잠금이 안 풀린 탭
  const u = new URL(page.url()); u.search = '?h=fake123&start=cockpit&ac=cn235';
  // 새 탭은 'load'(타일 · 늦게 읽는 파일까지)를 기다리면 부하에서 30초를 넘긴 일이 있다 — 문서만 서면 잠금 상태를 기다린다
  await tb.goto(u.toString(), { waitUntil: 'domcontentloaded', timeout: 60000 }); await tb.waitForFunction(() => typeof window.gateLocked === 'boolean', null, { timeout: 45000 });
  const by = await tb.evaluate(() => ({ locked: window.gateLocked, pw: getComputedStyle(document.getElementById('gate-pw')).display !== 'none' }));
  await tb.close();
  t.ok(by.locked && by.pw, '주소(h · start)만으로는 비밀번호를 건너뛰지 못한다');
}
