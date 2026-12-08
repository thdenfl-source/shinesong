// ❓ 도움말 창 하나(js/31-help.js · 31b-help-guide.js — 단순화 1)
//   예전의 넷(시작 안내 오버레이 · ❓ 도움말 창 · 처음 안내 카드 · 새 기능 카드)을 탭 넷(📖 사용 안내 · ❓ 단추와 기능 · 🧭 처음 안내 · 🆕 새 기능)으로
//   · 처음 켜면 사용 안내를 한 번(다시 보지 않기 · HELP_VERSION — 같은 저장 키 helpDismissed)
//   · 사용 안내 글은 그 탭을 열 때 읽는다 — 처음 화면에는 받지도 DOM 에 넣지도 않는다(index.html 에는 text/plain 꼬리표만)
//   · 1초 되풀이(50-acui) · 화면 전체 감시(58 MutationObserver)가 없다
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { reopenApp, appStarted } from '../lib/env.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const name = '도움말 창';

export async function run(page, t) {
  await appStarted(page);
  // ── 1 처음 켤 때 — 새 사용자(검사 창은 저장소가 비어 있다)는 사용 안내를 본다 · openApp 이 '시작하기'로 닫았다 ──
  const L = await page.evaluate(() => ({ launched: _help.launched, open: getComputedStyle(document.getElementById('help-overlay')).display !== 'none' }));
  t.ok(L.launched === 'guide' && !L.open, `처음 켜면 사용 안내(${L.launched}) — '시작하기'로 닫힌다`);
  // 다시 보지 않기 — 켤 때 띄운 창에서만 아래 줄이 보이고, 고르고 닫으면 다음부터 띄우지 않는다
  const D = await page.evaluate(() => {
    const o = {}, w = document.getElementById('help-overlay'), foot = () => getComputedStyle(document.getElementById('help-foot')).display !== 'none';
    localStorage.removeItem('helpDismissed');
    o.tab = helpLaunch(); o.open = w.style.display === 'flex' && foot() && document.querySelector('#help-tabs .on').dataset.ht === 'guide';
    document.getElementById('help-dontshow').checked = true;
    [...document.querySelectorAll('#help-foot button')].find(b => /시작하기/.test(b.textContent)).click();
    o.closed = w.style.display === 'none'; o.saved = localStorage.getItem('helpDismissed') === HELP_VERSION;
    o.again = helpLaunch(); o.still = w.style.display === 'none';
    toggleHelp(); o.noFoot = !foot(); closeHelp();
    return o;
  });
  t.ok(D.tab === 'guide' && D.open && D.closed && D.saved && D.again === null && D.still && D.noFoot,
    `'다시 보지 않기' → helpDismissed=${D.saved ? 'HELP_VERSION' : '?'} · 다음에 켜면 띄우지 않는다 · '시작하기' 줄은 켤 때만`);

  // ── 2 다시 열면(다시 보지 않기 뒤) — 사용 안내 글은 받지도 DOM 에 넣지도 않는다 ──
  page = await reopenApp(page);
  await appStarted(page);
  const Z = await page.evaluate(() => ({
    launched: _help.launched, empty: document.getElementById('help-overlay').childElementCount === 0,
    noGuide: typeof HELP_GUIDE_HTML === 'undefined', fetched: performance.getEntriesByType('resource').some(e => /31b-help-guide/.test(e.name)),
    plain: !!document.querySelector('script[data-lazy="help-guide"][type="text/plain"]'),
  }));
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  t.ok(Z.launched === null && Z.empty && Z.noGuide && !Z.fetched && Z.plain, '켤 때 띄우지 않으면 창 그릇은 비어 있고 사용 안내 글(31b)은 받지도 않는다(text/plain 꼬리표만)');
  t.ok(html.length < 100 * 1024 && !/<h3>1\. 화면 구성/.test(html) && /id="help-overlay"[^>]*><\/div>/.test(html),
    `index.html ${(html.length / 1024).toFixed(0)}KB — 사용 안내 글은 js/31b-help-guide.js 로 옮겼다(빈 #help-overlay 만)`);

  // ── 3 탭 넷 — 열 때 그린다 ──
  const T = await page.evaluate(async () => {
    const o = {}, body = () => document.getElementById('help-body'), w = document.getElementById('help-overlay');
    toggleHelp(); o.items = _help.tab === 'items' ? body().querySelectorAll('.help-list > div').length : -1; o.itemsN = HELP_ITEMS.length;
    helpOpen('guide'); o.loading = /여는 중/.test(body().textContent);
    await helpGuideLoad(); await new Promise(r => setTimeout(r, 0));
    o.guide = body().querySelectorAll('h3').length; o.guideTxt = /화면 구성/.test(body().textContent);
    helpOpen('tour'); o.tour = body().querySelectorAll('.help-tour > li').length; o.tourN = (HELP_TOUR_AC[AC_TYPE] || []).length + HELP_TOUR_COMMON.length;
    o.tourSeen = localStorage.getItem('tour:' + AC_TYPE) === '1';
    helpOpen('new'); o.cards = body().querySelectorAll('.hc-card').length; o.cardsN = Object.keys(HELP_CARDS).length;
    o.card = helpCard('lso') && _help.tab === 'new' && !!body().querySelector('.hc-card.on[data-hc="lso"]') && localStorage.getItem('hc:lso') === '1';
    o.one = document.querySelectorAll('#help-overlay #help-panel').length === 1 && !document.getElementById('help-wrap') && !document.getElementById('hc-wrap') && !document.getElementById('acui-tour');
    // 탭 단추 · Esc · 배경 · ❓ 두 번
    document.querySelector('#help-tabs [data-ht="items"]').click(); o.tabBtn = _help.tab === 'items' && document.querySelector('#help-tabs .on').dataset.ht === 'items';
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); o.esc = w.style.display === 'none';
    toggleHelp(); w.click(); o.backdrop = w.style.display === 'none';
    document.getElementById('map-help-btn').click(); o.mapBtn = w.style.display === 'flex' && _help.tab === 'items'; toggleHelp(); o.toggle = w.style.display === 'none';
    // 처음 안내의 🛫 첫 비행 5분 — 도움말을 닫고 카드를 띄운다
    tourStart(); body().querySelector('[data-act="ffOpen"]').click(); o.ff = w.style.display === 'none' && !!document.getElementById('ff-card'); ffStop();
    // 기능 찾기 — 탭마다 바로
    const hit = q => findSearch(q).find(it => it.act === 'helpOpen' || it.act === 'tourStart');
    for (const [q, tab] of [['사용 안내', 'guide'], ['새 기능', 'new'], ['처음 안내', 'tour']]) { const it = hit(q); o['find_' + tab] = !!it && findRun(it) && _help.tab === tab && w.style.display === 'flex'; closeHelp(); }
    // CDU 홈 → 설정 → '사용 안내 다시 보기'
    selectPanel('right', 'cdu'); switchMode('SETTINGS');
    const q = () => document.querySelector(`#mainContentArea [data-act="setRowDo"][data-arg='["help",0]']`);   // 설정 줄 표(33-train4.js SET_ROWS 'help' → helpOpen('guide'))
    for (let i = 0; i < 60 && !q(); i++) await new Promise(r => requestAnimationFrame(r));
    const b = q(); if (b) b.click();
    o.cdu = !!b && w.style.display === 'flex' && _help.tab === 'guide' && /화면 구성/.test(body().textContent);
    closeHelp(); switchMode('HOME'); selectPanel('right', 'map');
    return o;
  });
  t.ok(T.items === T.itemsN && T.itemsN >= 10, `❓ 단추와 기능 — ${T.items}/${T.itemsN}줄(지도 ❓ · 🧰 · 기능 찾기의 기본 탭)`);
  t.ok(T.loading && T.guide >= 10 && T.guideTxt, `📖 사용 안내 — 열 때 읽는다(여는 중 → 제목 ${T.guide}개)`);
  t.ok(T.tour === T.tourN && T.tourN >= 4 && T.tourSeen, `🧭 처음 안내 — 이 기종 · 공통 ${T.tour}/${T.tourN}줄 · 보면 tour:<기종> 에 적는다`);
  t.ok(T.cards === T.cardsN && T.card, `🆕 새 기능 — 카드 ${T.cards}/${T.cardsN}장 · helpCard 는 그 카드를 짚고 hc:<키> 에 적는다`);
  t.ok(T.one, '창은 하나 — 예전의 #help-wrap · #hc-wrap · #acui-tour 는 없다');
  t.ok(T.tabBtn && T.esc && T.backdrop && T.mapBtn && T.toggle, '탭 단추 · Esc · 배경 누름 · 지도 ❓ HELP(두 번 누르면 닫힘)');
  t.ok(T.ff, '처음 안내의 🛫 첫 비행 5분 — 도움말을 닫고 첫 비행 카드');
  t.ok(T.find_guide && T.find_new && T.find_tour, '기능 찾기 — 사용 안내 · 새 기능 · 처음 안내 탭으로 바로');
  t.ok(T.cdu, "CDU 설정의 '사용 안내 다시 보기' — 사용 안내 탭");

  // ── 4 되풀이 · 화면 전체 감시가 없다(주석은 빼고 본다) ──
  const src = f => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8').replace(/\/\/.*$/gm, '');
  const bad = ['50-acui.js', '58-help-qr.js', '31-help.js'].filter(f => /setInterval\s*\(|MutationObserver/.test(src(f)));
  t.ok(bad.length === 0, '1초 되풀이(50-acui) · body 감시(58 MutationObserver)가 없다 — 창이 제 탭을 그린다' + (bad.length ? ' — 남음: ' + bad.join(', ') : ''));

  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
