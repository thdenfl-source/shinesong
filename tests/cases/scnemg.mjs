// 🚨 비상절차(교관) — 🔥 화재 · 소화 · ⚡ 송전선 · 케이블을 조종석 🧰 도구 메뉴에서 🎬 시나리오 창으로 옮겼다(30-scenario.js SCN_EMG)
export const name = '시나리오 비상절차';

export async function run(page, t) {
  await page.waitForFunction(() => typeof scnEmgOpen === 'function' && typeof toggleWires === 'function' && typeof toggleFirePanel === 'function', null, { timeout: 30000 });
  const R = await page.evaluate(() => {
    const o = {};
    const keep = localStorage.getItem('wireOn');
    o.tools = TOOLS.filter(x => x[1] === 'toggleFirePanel' || x[1] === 'toggleWires').length;
    o.items = SCN_EMG.map(x => x[1]);
    toggleScenario();
    const w = document.getElementById('scn-wrap');
    const btns = () => [...w.querySelectorAll('.scn-emg [data-scn^="emg:"]')];
    o.head = (w.querySelector('.scn-emg > b') || {}).textContent || '';
    o.btns = btns().map(b => b.textContent);
    // 🔥 누르면 화재 창이 시나리오 창 위에 뜬다
    btns().find(b => /화재/.test(b.textContent)).click();
    const fw = document.getElementById('fire-wrap');
    o.fire = !!fw && fw.style.display === 'flex' && +getComputedStyle(fw).zIndex > +getComputedStyle(w).zIndex;
    toggleFirePanel();
    // 불을 넣으면 줄에 보인다
    const z = Object.keys(FIRE_ZONES)[0]; fireStart(z, 1); scnRender();
    o.fireSt = btns().find(b => /화재/.test(b.textContent)).textContent;
    fireReset(); scnRender();
    // ⚡ 누르면 켜고 끈다(글이 바뀐다)
    const was = wire.on;
    btns().find(b => /송전선/.test(b.textContent)).click();
    o.wire = wire.on === !was && /— (ON|OFF)/.test(btns().find(b => /송전선/.test(b.textContent)).textContent);
    toggleWires(was);
    toggleScenario();
    // 🔍 기능 찾기 — '소화기' 는 시나리오 창을 열고 화재 창까지 연다
    const hit = findSearch('소화기')[0] || {};
    o.find = hit.act === 'scnEmgOpen' && (hit.args || [])[0] === 'toggleFirePanel';
    scnEmgOpen('toggleFirePanel');
    o.findOpen = w.style.display === 'flex' && fw.style.display === 'flex';
    toggleFirePanel(); toggleScenario();
    if (keep === null) localStorage.removeItem('wireOn'); else localStorage.setItem('wireOn', keep);
    return o;
  });
  t.eq(R.tools, 0, '🧰 도구 메뉴에는 화재 · 송전선이 없다');
  t.ok(R.items.includes('toggleFirePanel') && R.items.includes('toggleWires'), `🎬 시나리오 비상절차 줄 — ${R.items.join(' · ')}`);
  t.ok(/비상절차/.test(R.head) && R.btns.length >= 2, `시나리오 창 아래 '${R.head}' — ${R.btns.join(' / ')}`);
  t.ok(R.fire, '🔥 화재 · 소화 — 시나리오 창 위에 화재 창이 뜬다');
  t.ok(/불 1곳/.test(R.fireSt), `불을 넣으면 줄에 보인다(${R.fireSt})`);
  t.ok(R.wire, '⚡ 송전선 · 케이블 — 누르면 켜고 끄며 상태 글이 바뀐다');
  t.ok(R.find && R.findOpen, "🔍 기능 찾기 '소화기' → 시나리오 창 · 화재 창을 함께 연다");
}
