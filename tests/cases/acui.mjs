// 기종별 화면(js/50-acui.js) — ㉙ 창 배치를 기종마다 기억 · ㉜ 로그인 기종 단추 그림 · ㉛ 처음 안내(❓ 도움말 창의 🧭 탭 — js/31-help.js)
import { reopenApp, appStarted } from '../lib/env.mjs';
export const name = '기종별 화면';

export async function run(page, t) {
  const go = async (ac, extra = {}) => {
    page = await reopenApp(page, { ac, tour: null, ...extra });   // 새 탭으로(다시 불러오지 않는다 — tests/lib/env.mjs)
    await page.waitForFunction(() => typeof S === 'object' && typeof acuiLayoutSave === 'function' && typeof leafMap === 'object', null, { timeout: 20000 });
    await appStarted(page);
    // 배치 되살리기 · 함수 감싸기는 appReady 다음 박자(50-acui.js acuiInit) — 감싼 setSplitMode 가 APP_ACT 에 들어간 뒤
    waited = await page.waitForFunction(() => !!(window.setSplitMode && window.setSplitMode._acui), null, { timeout: 10000 }).then(() => true, () => false);
  };
  let waited = true;   // 배치 되살리기를 기다렸나 — 못 기다렸으면 실패 글에 적는다(tests/flaky.md)
  // 배치가 어긋났을 때 실패 글에 붙일 것(tests/flaky.md — CI 에서만 났다)
  const why = () => page.evaluate(() => ({ ac: AC_TYPE, acui: ACUI_AC, n: quadMode ? 4 : tripleMode ? 3 : 2, sel: [leftSel, midSel, rightSel, botSel].join(','),
    split: localStorage.getItem('splitMode'), saved: localStorage.getItem(ACUI_LAYOUT_KEY), solo: typeof _soloActive !== 'undefined' && _soloActive,
    ck: !!window._cockpitOn, start: window.vfrStartDone || null, sess: (JSON.parse(localStorage.getItem('flightSession') || '{}').view || {}) })).then(o => ` · 되살리기 기다림 ${waited} · ${JSON.stringify(o)}`, e => ' · ' + e.message);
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
  t.ok(P.n === 4 && P.saved && P.saved.n === 4, '팬더 — 4분할로 바꾸면 팬더 몫으로 적는다' + (P.n === 4 && P.saved && P.saved.n === 4 ? '' : await why()));
  // 흰수리로 돌아오면 흰수리 배치(2분할 · 오른쪽 CDU)
  await go('aw189');
  const B = await page.evaluate(() => ({ n: quadMode ? 4 : tripleMode ? 3 : 2, r: rightSel }));
  t.ok(B.n === 2 && B.r === 'cdu', `흰수리로 돌아오면 흰수리 배치(${B.n}분할 · 오른쪽 ${B.r}${B.n === 2 && B.r === 'cdu' ? '' : await why()})`);
  await go('as565');
  const C = await page.evaluate(() => quadMode);
  t.ok(C, '팬더로 가면 팬더 배치(4분할)' + (C ? '' : await why()));
  // data-act 단추로 바꿔도 적는다(감싼 함수가 APP_ACT 에)
  const D = await page.evaluate(() => { const b = document.querySelector('#page-tabs .page-tab[data-sel="povhd"]'); if (b) b.click(); return { clicked: !!b, saved: (JSON.parse(localStorage.getItem('layout:as565') || 'null') || {}).sel }; });
  t.ok(D.clicked && D.saved && D.saved[2] === 'povhd', `창 탭(data-act)으로 고른 것도 적는다(${D.saved && D.saved.join(',')})`);
  // ㉛ 처음 안내 — 자동 검사에서는 저절로 안 뜬다 · ?tour=1 이면 켤 때 ❓ 창의 🧭 처음 안내 탭(팬더 것부터) · 보면 적어 둔다
  const auto = await page.evaluate(() => ({ launched: _help.launched, saved: localStorage.getItem('tour:as565') }));
  await go('as565', { tour: '1' });
  const T = await page.evaluate(() => ({ launched: _help.launched, saved: localStorage.getItem('tour:as565') }));
  const T2 = await page.evaluate(() => {
    tourStart(); const li = [...document.querySelectorAll('#help-body .help-tour > li')];
    const o = { open: document.getElementById('help-overlay').style.display === 'flex' && _help.tab === 'tour', first: li.length ? li[0].textContent : '', n: li.length, want: (HELP_TOUR_AC.as565 || []).length + HELP_TOUR_COMMON.length };
    closeHelp(); return o;
  });
  t.ok(auto.launched !== 'tour' && auto.saved === null, '자동 검사(웹드라이버)에서는 처음 안내가 저절로 뜨지 않는다');
  t.ok(T.launched === 'tour' && T.saved === '1', '?tour=1 — 켤 때 🧭 처음 안내 탭을 띄우고 본 것으로 적어 둔다');
  t.ok(T2.open && /팬더/.test(T2.first) && T2.n === T2.want && T2.n >= 4, `처음 안내 다시 보기(tourStart) — 팬더 것부터 ${T2.n}줄`);
  await page.evaluate(() => { setSplitMode(3); Object.keys(localStorage).filter(k => /^layout:/.test(k)).forEach(k => localStorage.removeItem(k)); });
  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
