// 🔧 HUMS 분석 — 기종 줄 아래 호기 줄(js/80b-maint-ui.js mtFleet · mtTlGo · mtTlAdd · mtTlDel).
//   흰수리 처음 목록 KCG B521 ~ B528 · 이름 적어 더하기(Enter · ＋ 추가) · 빼기(두 번 눌러) · 이 기기 localStorage mtFleet ·
//   여는 HUMS 는 고른 호기로 들어가고(파일의 IDENT 표시는 F.ident) 비행 고르기 · 엔진 추세가 그 호기 것만 본다 · 백업에 함께.
//   실제 HUMS 자료는 쓰지 않는다 — tests/lib/app-hooks.js humsFakeMake(가짜 MFLIT).
export const name = '정비 호기 목록';

const ready = p => p.waitForFunction(() => typeof S === 'object' && S !== null && !!document.getElementById('gate-maint'), null, { timeout: 45000, polling: 100 });
const until = (p, f, arg, ms = 15000) => p.waitForFunction(f, arg, { timeout: ms, polling: 50 }).then(() => true).catch(() => false);
const load = (p, o) => p.evaluate(async o => { const f = humsFakeMake(o); return _mtLoad([new File([f.u8], 'MFLIT.HSD'), new File([f.ident], 'IDENT.HSD')]); }, o);
const row = p => p.evaluate(() => {
  const r = document.querySelector('#mt-wrap .mt-tlrow'), top = document.querySelector('#mt-wrap .mt-top');
  return { ok: !!r, under: !!r && top.nextElementSibling === r, chips: r ? [...r.querySelectorAll('[data-mt^="tl:"]')].map(b => b.dataset.mt.slice(3)) : [],
    on: r ? ((r.querySelector('[data-mt^="tl:"].on') || {}).dataset || {}).mt : '', msg: document.getElementById('mt-msg').textContent,
    opts: [...document.querySelectorAll('#mt-wrap [data-mtsel="f"] option')].map(o => o.textContent), ls: JSON.parse(localStorage.getItem('mtFleet') || 'null') };
});

export async function run(page, t) {
  const url = page.url();
  const p = await page.context().browser().newPage({ viewport: { width: 1280, height: 860 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  try {
    await p.addInitScript(() => { if (window.top !== window) return; try { sessionStorage.setItem('vfrUnlocked', '1'); sessionStorage.setItem('vfrChooseAgain', '1'); ['mtTrend', 'mtCfg', 'mtHours', 'mtFont', 'mtFleet'].forEach(k => localStorage.removeItem(k)); } catch (e) { /* 저장소 없음 */ } });
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await ready(p);
    await p.click('#gate-ac .gate-ac-btn[data-ac="aw189"]');
    await p.click('#gate-maint');
    t.ok(await until(p, () => { const w = document.getElementById('mt-wrap'); return typeof mtFleet === 'function' && !!w && w.style.display === 'flex'; }, null, 30000), '🔧 HUMS 분석이 뜬다');

    // ── 1 처음 목록 — 기종 줄 바로 아래 · KCG B521 ~ B528 · 첫 호기를 고름 ──
    const a = await row(p), want = [521, 522, 523, 524, 525, 526, 527, 528].map(n => 'KCG B' + n);
    t.ok(a.ok && a.under && JSON.stringify(a.chips) === JSON.stringify(want) && a.on === 'tl:KCG B521', `호기 줄 — 기종 줄 아래 ${a.chips.length}대 (${a.chips.join(' · ')}) · 고른 것 ${a.on}`);

    // ── 2 HUMS 열기 — 고른 호기로 들어간다 · 파일의 IDENT 는 F.ident 에 ──
    await p.click('#mt-wrap [data-mt="tl:KCG B523"]');
    await load(p, { ses: 7 });
    const b = await p.evaluate(() => ({ tail: _mtF().tail, ident: _mtF().ident, name: _mtF().name }));
    const b2 = await row(p);
    t.ok(b.tail === 'KCG B523' && b.ident && b.ident !== b.tail && /^KCG B523 /.test(b.name) && /호기 KCG B523/.test(b2.msg),
      `HUMS → 고른 호기 KCG B523 (${b.name} · 파일 표시 ${b.ident})`);

    // ── 3 다른 호기 — 비행 고르기에 그 호기 것만 · 돌아오면 다시 보인다 ──
    await p.click('#mt-wrap [data-mt="tl:KCG B525"]');
    await load(p, { ses: 8, day: [2026, 12, 3] });
    const c = await row(p);
    await p.click('#mt-wrap [data-mt="tl:KCG B523"]');
    const c2 = await row(p), cur = await p.evaluate(() => _mtF() && _mtF().tail);
    t.ok(c.opts.length === 1 && /^(✓ )?KCG B525 /.test(c.opts[0]) && c2.opts.length === 1 && /^(✓ )?KCG B523 /.test(c2.opts[0]) && cur === 'KCG B523',
      `비행 고르기 — 호기마다 따로 (${c.opts.join(' | ')} / ${c2.opts.join(' | ')})`);

    // ── 4 엔진 추세 — 저장하면 그 호기로 · 추세 탭은 고른 호기 ──
    const d = await p.evaluate(async () => {
      mtTrendPutAll(_mt.F.map(f => f.sum)); mtTlGo('KCG B525'); _mt.tab = 'tr'; _mtRender();
      return { tails: [...new Set(mtTrendAll().map(s => s.tail))].sort(), sel: (document.querySelector('#mt-body [data-mtsel="tail"]') || {}).value, tr: _mt.trTail };
    });
    t.ok(d.tails.join() === 'KCG B523,KCG B525' && d.sel === 'KCG B525' && d.tr === 'KCG B525', `엔진 추세 — 호기마다 저장 · 추세 탭은 고른 호기 (${d.tails.join(' · ')} · ${d.sel})`);

    // ── 5 더하기 — 적고 Enter · 같은 이름은 고르기만 · 이 기기에 기억 ──
    await p.fill('#mt-wrap [data-mtin="tl"]', '  kcg   b529 ');
    await p.press('#mt-wrap [data-mtin="tl"]', 'Enter');
    const e = await row(p);
    await p.fill('#mt-wrap [data-mtin="tl"]', 'KCG B521');
    await p.click('#mt-wrap [data-mt="tl+"]');
    const e2 = await row(p);
    t.ok(e.chips.length === 9 && e.chips[8] === 'KCG B529' && e.on === 'tl:KCG B529' && e.ls && e.ls.aw189.list.length === 9 && e.ls.aw189.cur === 'KCG B529'
      && e2.chips.length === 9 && e2.on === 'tl:KCG B521' && /이미/.test(e2.msg), `호기 더하기 — "KCG B529"(빈칸 · 소문자 정리) · 같은 이름은 고르기만 (${e2.msg})`);

    // ── 6 빼기 — 두 번 눌러야 · 저장한 기록은 그대로 ──
    await p.click('#mt-wrap [data-mt="tl:KCG B523"]');
    await p.click('#mt-wrap [data-mt="tl-"]');
    const f1 = await row(p);
    await p.click('#mt-wrap [data-mt="tl-"]');
    const f2 = await row(p), kept = await p.evaluate(() => mtTrendAll().filter(s => s.tail === 'KCG B523').length);
    t.ok(f1.chips.includes('KCG B523') && !f2.chips.includes('KCG B523') && f2.chips.length === 8 && kept === 1 && /그대로/.test(f2.msg),
      `호기 빼기 — 한 번은 묻고 두 번째에 뺀다 · 기록 ${kept}개는 남음`);

    // ── 7 백업 — 호기 목록이 함께 · 되살린다 ──
    const g = await p.evaluate(() => {
      const o = mtBkMake(true), list = o.fleet && o.fleet.aw189 && o.fleet.aw189.list.slice();
      localStorage.removeItem('mtFleet'); const def = mtFleet().list.length;
      const n = mtBkApply(o, true);
      return { list, def, n: n && n.fleet, back: mtFleet().list.join(',') };
    });
    t.ok(g.list && g.list.length === 8 && g.def === 8 && g.n === 1 && g.back === g.list.join(','), `백업에 호기 목록 — 지운 뒤 되살림 (${g.back})`);

    // ── 8 다른 기종 — 목록이 따로(처음엔 비어 있음) ──
    const h = await p.evaluate(() => { _mt.ac = 's92'; _mtRender(); const r = { chips: document.querySelectorAll('#mt-wrap .mt-tlrow [data-mt^="tl:"]').length };
      _mt.ac = 'aw189'; _mtRender(); r.back = document.querySelectorAll('#mt-wrap .mt-tlrow [data-mt^="tl:"]').length; return r; });
    t.ok(h.chips === 0 && h.back === 8, `기종마다 목록 따로 (S-92 ${h.chips} · 흰수리 ${h.back})`);
    t.ok(!errs.length, `페이지 오류 없음 ${errs.slice(0, 2).join(' | ')}`);
  } finally { await p.close(); }
}
