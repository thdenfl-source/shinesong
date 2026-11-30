// 기종별 화면(js/50-acui.js) — ㉙ 창 배치를 기종마다 기억 · ㉛ 처음 안내 카드 · ㉜ 로그인 기종 단추 그림
export const name = '기종별 화면';

export async function run(page, t) {
  const go = async (ac, extra = {}) => {
    const u = new URL(page.url()); u.searchParams.set('ac', ac); u.searchParams.delete('tour');
    for (const [k, v] of Object.entries(extra)) u.searchParams.set(k, v);
    await page.goto(u.toString());
    await page.waitForFunction(() => typeof S === 'object' && typeof tourStart === 'function' && typeof leafMap === 'object', null, { timeout: 20000 });
    await page.getByText('시작하기').click().catch(() => {});
    await page.waitForTimeout(500);
  };
  await page.evaluate(() => Object.keys(localStorage).filter(k => /^layout:|^tour:/.test(k)).forEach(k => localStorage.removeItem(k)));
  await go('aw189');
  // ㉜ 로그인 기종 그림
  const ic = await page.evaluate(() => [...document.querySelectorAll('.gate-ac-btn')].map(b => b.dataset.ac + ':' + !!b.querySelector('.gate-ac-ico svg')).join(','));
  t.ok(!/false/.test(ic) && ic.split(',').length >= 5, `로그인 기종 단추마다 그림(${ic})`);
  // ㉙ 흰수리 — 2분할 · 오른쪽 CDU 로 바꾸면 적어 둔다
  const A = await page.evaluate(() => { setSplitMode(2); selectPanel('right', 'cdu', true); return JSON.parse(localStorage.getItem('layout:aw189') || 'null'); });
  t.ok(A && A.n === 2 && A.sel[2] === 'cdu', `흰수리 배치를 적어 둔다(${A && A.n}분할 · 오른쪽 ${A && A.sel[2]})`);
  // 팬더 — 처음이라 지금 배치 그대로 · 4분할로 바꿔 둔다
  await go('as565');
  const P = await page.evaluate(() => { setSplitMode(4); return { n: quadMode ? 4 : tripleMode ? 3 : 2, saved: JSON.parse(localStorage.getItem('layout:as565') || 'null') }; });
  t.ok(P.n === 4 && P.saved && P.saved.n === 4, '팬더 — 4분할로 바꾸면 팬더 몫으로 적는다');
  // 흰수리로 돌아오면 흰수리 배치(2분할 · 오른쪽 CDU)
  await go('aw189');
  const B = await page.evaluate(() => ({ n: quadMode ? 4 : tripleMode ? 3 : 2, r: rightSel }));
  t.ok(B.n === 2 && B.r === 'cdu', `흰수리로 돌아오면 흰수리 배치(${B.n}분할 · 오른쪽 ${B.r})`);
  await go('as565');
  const C = await page.evaluate(() => quadMode);
  t.ok(C, '팬더로 가면 팬더 배치(4분할)');
  // data-act 단추로 바꿔도 적는다(감싼 함수가 APP_ACT 에)
  const D = await page.evaluate(() => { const b = document.querySelector('#page-tabs .page-tab[data-sel="povhd"]'); if (b) b.click(); return { clicked: !!b, saved: (JSON.parse(localStorage.getItem('layout:as565') || 'null') || {}).sel }; });
  t.ok(D.clicked && D.saved && D.saved[2] === 'povhd', `창 탭(data-act)으로 고른 것도 적는다(${D.saved && D.saved.join(',')})`);
  // ㉛ 처음 안내 — 자동 검사에서는 저절로 안 뜬다 · ?tour=1 이면 뜬다 · 다음/끝 → 다시 안 뜬다
  const auto = await page.evaluate(() => !!document.getElementById('acui-tour'));
  await go('as565', { tour: '1' });
  await page.waitForSelector('#acui-tour', { timeout: 5000 }).catch(() => {});
  const T = await page.evaluate(async () => {
    const c = () => document.getElementById('acui-tour'), o = { first: c() ? c().textContent : '' };
    const n = acuiTourSteps().length; o.n = n;
    for (let i = 0; i < n; i++) c().querySelector('[data-arg="[1]"]').click();
    o.gone = !c(); o.saved = localStorage.getItem('tour:as565');
    return o;
  });
  t.ok(!auto, '자동 검사(웹드라이버)에서는 안내가 저절로 뜨지 않는다');
  t.ok(/팬더/.test(T.first) && T.n >= 4 && T.gone && T.saved === '1', `처음 안내 — 팬더 카드부터 ${T.n}장 · 끝까지 넘기면 닫히고 적어 둔다`);
  // 도움말에 '처음 안내 다시 보기'
  const H = await page.evaluate(async () => { toggleHelp(); await new Promise(r => setTimeout(r, 1200)); const b = document.querySelector('#help-wrap [data-act="tourStart"]'); if (b) b.click(); const ok = !!b && !!document.getElementById('acui-tour'); tourStep(0); return ok; });
  t.ok(H, '도움말 ❓ — 처음 안내 다시 보기');
  await page.evaluate(() => { setSplitMode(3); Object.keys(localStorage).filter(k => /^layout:/.test(k)).forEach(k => localStorage.removeItem(k)); });
  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
