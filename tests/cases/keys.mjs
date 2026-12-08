// ⌨ 단축키 바꾸기(76-keys.js 창 · 00-ui.js keyRemap 층)
//   ⚙ 설정에서 열기 · [바꾸기] 뒤 새 글쇠 · 바꾼 글쇠를 누르면 원래 글쇠로 다시 쏜다(누름 · 뗌 모두) · 원래 글쇠는 쉰다 ·
//   글 입력 칸은 그대로 · 다른 기능의 글쇠를 고르면 그 기능은 글쇠를 잃는다(알림 · 되돌리기) · Esc 취소 · 모두 처음대로 · 내보내기 묶음
export const name = '단축키 바꾸기';

export async function run(page, t) {
  await page.waitForFunction(() => typeof keysOpen === 'function' && typeof keyRemap === 'object' && typeof toggleSettings === 'function', null, { timeout: 30000 });
  await page.evaluate(() => { localStorage.removeItem('keyRemap'); keyRemapSet({}); kbdShortcuts = true; });
  const row = (D) => page.evaluate(D => { const b = document.querySelector(`#keys-wrap [data-ky="set:${D}"]`), r = b && b.closest('.ky-row'); return r ? { kbd: r.querySelector('kbd').textContent, moved: r.classList.contains('moved'), undo: !!r.querySelector(`[data-ky="undo:${D}"]`) } : null; }, D);
  const msg = () => page.evaluate(() => (document.querySelector('#keys-wrap [data-kyv="msg"]') || {}).textContent || '');

  // ── 1 ⚙ 설정의 조종 장치 줄에서 연다 · 도구 메뉴 · 기능 찾기에도 ──
  await page.evaluate(() => toggleSettings());
  await page.click('#set-wrap .dz-set-tabs [data-act="setRowTab"][data-cat="ctl"]');   // 🎮 조종 탭
  const hasBtn = await page.evaluate(() => !!document.querySelector('#set-wrap [data-sid="keys"] .sim-btn'));
  await page.click('#set-wrap [data-sid="keys"] .sim-btn');
  await page.waitForFunction(() => { const w = document.getElementById('keys-wrap'); return w && w.style.display === 'flex'; }, null, { timeout: 5000 }).catch(() => {});
  await page.evaluate(() => { const w = document.getElementById('set-wrap'); if (w) w.style.display = 'none'; });
  const O = await page.evaluate(() => ({ n: document.querySelectorAll('#keys-wrap .ky-row').length, acts: KEY_ACTS.filter(a => !a[2] || acIs(a[2])).length + JOY_ACTIONS.length, tools: TOOLS.some(x => x[1] === 'keysOpen'), find: FIND_ITEMS.some(x => x[1] === 'keysOpen') }));
  const V0 = await row('KeyV');
  t.ok(hasBtn && O.n === O.acts && O.tools && O.find && V0 && V0.kbd === 'V' && !V0.moved, `⚙ 설정 → ⌨ 단축키 바꾸기 — 기능 ${O.n}줄 · 무전 PTT 는 V · 도구 메뉴 · 기능 찾기에도`);

  // ── 2 무전 PTT 를 F 로 — [바꾸기] 뒤 F 를 누른다 ──
  await page.click('#keys-wrap [data-ky="set:KeyV"]');
  const W = await row('KeyV');
  await page.keyboard.press('f');
  const V1 = await row('KeyV'), M1 = await page.evaluate(() => ({ map: Object.assign({}, keyRemap.map), ls: localStorage.getItem('keyRemap'), cap: !!keyRemap.cap }));
  t.ok(/누르십시오/.test(W.kbd) && V1.kbd === 'F' && V1.moved && V1.undo && M1.map.KeyF === 'KeyV' && /KeyF/.test(M1.ls || '') && !M1.cap && /이제 F/.test(await msg()),
    `바꾸기 → F — 표 ${JSON.stringify(M1.map)} · 저장 · 줄에 되돌리기`);

  // ── 3 F 를 누르면 앱은 V 를 받는다(누름 · 뗌) · V 는 쉰다 ──
  await page.evaluate(() => {
    keysOpen(false); window.__kl = [];
    window.__klf = e => window.__kl.push(`${e.type}:${e.code}:${e.key}`);
    document.addEventListener('keydown', window.__klf); document.addEventListener('keyup', window.__klf);
  });
  await page.keyboard.press('f');
  await page.keyboard.press('v');
  const L1 = await page.evaluate(() => window.__kl.slice());
  t.ok(L1.join() === 'keydown:KeyV:v,keyup:KeyV:v', `F → 앱은 V(누름 · 뗌) · V 는 쉰다 — 받은 것 ${L1.join(' · ')}`);

  // ── 4 바꾼 글쇠로 실제 기능이 돈다 — 기능 찾기(/)를 J 로 ──
  await page.evaluate(() => { keyRemapSet(Object.assign({}, keyRemap.map, { KeyJ: 'Slash' })); });
  await page.keyboard.press('j');
  const fnd = await page.waitForFunction(() => { const w = document.getElementById('find-wrap'); return !!w && w.style.display === 'flex'; }, null, { timeout: 5000 }).then(() => true, () => false);
  await page.evaluate(() => toggleFind(false));
  t.ok(fnd, 'J(바꾼 글쇠)로 기능 찾기 창이 열린다 — 앱 처리는 고치지 않고 그대로');

  // ── 5 글 입력 칸에서는 그대로 쳐진다 ──
  const typed = await page.evaluate(() => { const i = document.createElement('input'); i.id = '__kyin'; document.body.appendChild(i); i.focus(); return true; }).then(async () => {
    await page.keyboard.type('fvj');
    return page.evaluate(() => { const i = document.getElementById('__kyin'), v = i.value; i.remove(); return v; });
  });
  t.ok(typed === 'fvj', `입력 칸에서는 바꾸지 않는다('${typed}')`);

  // ── 6 다른 기능의 글쇠를 고르면 그 기능은 글쇠를 잃는다 · 되돌리기 · Esc 취소 · 못 쓰는 글쇠 ──
  await page.evaluate(() => { keyRemapSet({ KeyF: 'KeyV' }); keysOpen(true); });
  await page.click('#keys-wrap [data-ky="set:Enter"]');
  await page.keyboard.press('1');
  const C1 = { m: await msg(), d1: await row('Digit1'), en: await row('Enter') };
  t.ok(C1.en.kbd === '1' && C1.d1.kbd === '—' && /IAS −1 kt/.test(C1.m) && /글쇠가 없어졌습니다/.test(C1.m), `FORCE TRIM → 1 — 'IAS −1' 은 글쇠를 잃는다고 알림('${C1.m}')`);
  await page.click('#keys-wrap [data-ky="undo:Enter"]');
  const C2 = { en: await row('Enter'), d1: await row('Digit1') };
  t.ok(C2.en.kbd === 'Enter' && !C2.en.moved && C2.d1.kbd === '1', '되돌리기 — FORCE TRIM 은 Enter · IAS −1 은 다시 1');
  await page.click('#keys-wrap [data-ky="set:Slash"]');
  await page.keyboard.press('Shift');
  const sh = { m: await msg(), cap: await page.evaluate(() => !!keyRemap.cap) };
  await page.keyboard.press('Escape');
  const es = { m: await msg(), cap: await page.evaluate(() => !!keyRemap.cap), sl: await row('Slash') };
  t.ok(/쓸 수 없습니다/.test(sh.m) && sh.cap && /바꾸지 않았습니다/.test(es.m) && !es.cap && es.sl.kbd === '/', 'Shift 는 쓸 수 없다고 알리고 계속 기다림 · Esc 는 취소');

  // ── 7 모두 처음대로 · ⚙ 내보내기 묶음(조종 장치)에 들어간다 ──
  await page.click('#keys-wrap [data-ky="reset"]');
  const R = await page.evaluate(() => ({ n: Object.keys(keyRemap.map).length, idle: keyRemap.idle.size, ls: localStorage.getItem('keyRemap'), grp: (SET_GROUPS.find(g => g[0] === '조종 장치') || [])[1] }));
  const grp = R.grp && new RegExp(R.grp.source, R.grp.flags).test('keyRemap');
  t.ok(R.n === 0 && R.idle === 0 && R.ls === null && grp, '모두 처음대로 — 표 · 저장 비움 · 설정 내보내기의 조종 장치 묶음에 keyRemap');
  await page.evaluate(() => { window.__kl = []; });
  await page.keyboard.press('v');
  const L2 = await page.evaluate(() => { const l = window.__kl.slice(); document.removeEventListener('keydown', window.__klf); document.removeEventListener('keyup', window.__klf); keysOpen(false); return l; });
  t.ok(L2.join() === 'keydown:KeyV:v,keyup:KeyV:v', `처음대로 — V 가 다시 V(${L2.join(' · ')})`);

  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile|WebGL|webgl|context lost/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
