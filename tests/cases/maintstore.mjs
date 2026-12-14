// 🔧 HUMS 분석 — 비행 보관함 · 📅 기록 조회(js/80j-maint-store.js)
//   HUMS 를 열면 비행마다 자료 전체가 이 기기 보관함(IndexedDB)에 저절로 저장되고, 다시 들어오면(새 탭 · 같은 기기) 호기 · 달력(날짜)으로 찾아
//   다시 연다(모든 탭 · 지금 기준으로 다시 분석). 기록 폴더를 고르면 보관함에만 있던 비행이 호기/날짜/ 아래로 채워지고,
//   폴더에만 있는 비행도 목록에 보여 폴더에서 읽어 연다. 지우기는 묻는 창에서(🔒 — 검사 '정비 기록 비밀번호') — 보관함 · 폴더 · 엔진 추세에서 함께.
//   실제 HUMS 자료는 쓰지 않는다 — tests/lib/app-hooks.js humsFakeMake(가짜 MFLIT).
export const name = '정비 비행 보관함 · 기록 조회';

const ready = p => p.waitForFunction(() => typeof S === 'object' && S !== null && !!document.getElementById('gate-maint'), null, { timeout: 45000, polling: 100 });
const until = (p, f, arg, ms = 15000) => p.waitForFunction(f, arg, { timeout: ms, polling: 50 }).then(() => true).catch(() => false);
const load = (p, o) => p.evaluate(async o => { const f = humsFakeMake(o); return _mtLoad([new File([f.u8], 'MFLIT.HSD'), new File([f.ident], 'IDENT.HSD')]); }, o);
const open = async (p, url) => {
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await ready(p);
  await p.click('#gate-ac .gate-ac-btn[data-ac="aw189"]'); await p.click('#gate-maint');
  return until(p, () => { const w = document.getElementById('mt-wrap'); return typeof mtStoreList === 'function' && !!w && w.style.display === 'flex'; }, null, 30000);
};
// 비교할 요약 값(다시 열어 다시 분석해도 같아야 한다)
const key = s => s && JSON.stringify([s.id, s.tail, s.t0, s.dur, s.legs, s.exc, s.cau, s.fuel, s.eng[0].b[60], s.eng[1].mxTgt, s.appr, s.hov]);

export async function run(page, t) {
  const url = page.url();
  const ctx = await page.context().browser().newContext({ viewport: { width: 1280, height: 860 } });   // 새 저장소(보관함이 비어 있다) — 두 탭이 같은 기기를 나눠 쓴다
  const errs = [], unlock = () => { if (window.top !== window) return; try { sessionStorage.setItem('vfrUnlocked', '1'); sessionStorage.setItem('vfrChooseAgain', '1'); } catch (e) { /* 저장소 없음 */ } };
  try {
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(unlock);
    t.ok(await open(p, url), '🔧 HUMS 분석이 뜬다(보관함 파일도 함께 읽음)');

    // ── 1 HUMS 를 열면 저절로 보관함에 — 호기 B521 비행 셋(이틀) · B522 하나 ──
    await load(p, { ses: 7, day: [2026, 12, 2] }); await load(p, { ses: 8, day: [2026, 12, 4] }); await load(p, { ses: 9, day: [2026, 12, 4], hour: 14 });
    const want = await p.evaluate(() => _mt.F.map(F => [F.id, F.sum]));
    await p.click('#mt-wrap [data-mt="tl:KCG B522"]'); await load(p, { ses: 10, day: [2026, 12, 4], hour: 11 });
    await p.click('#mt-wrap [data-mt="tl:KCG B521"]');
    const a = await p.evaluate(() => ({ n: mtStoreList().length, trend: mtTrendAll().length, idb: mtStoreList().every(m => m.idb), days: [...new Set(mtStoreList().map(m => m.day))].sort() }));
    t.ok(a.n === 4 && a.trend === 4 && a.idb && a.days.join() === '2026-12-02,2026-12-04', `열기만 해도 보관함 ${a.n} · 엔진 추세 ${a.trend} · 날짜 ${a.days.join(' · ')}`);

    // ── 2 📅 기록 조회 — 고른 호기의 달력(✈ 날만 누름) · 마지막 날 · 그날 비행 · 다른 호기 ──
    await p.click('#mt-wrap [data-mt="tab:ar"]');
    const cal = (pg = p) => pg.evaluate(() => { const B = document.getElementById('mt-body');
      return { has: [...B.querySelectorAll('.mt-cal-d.has')].map(b => b.dataset.mt), on: (B.querySelector('.mt-cal-d.on') || { dataset: {} }).dataset.mt, rows: B.querySelectorAll('[data-mt^="ar:o:"]').length,
        oth: [...B.querySelectorAll('[data-mt^="ar:tl:"]')].map(b => b.dataset.mt), txt: B.textContent }; });
    const b = await cal();
    t.ok(b.has.join() === 'ar:d:2026-12-02,ar:d:2026-12-04' && b.on === 'ar:d:2026-12-04' && b.rows === 2 && b.oth.join() === 'ar:tl:KCG B522' && /2026년 12월/.test(b.txt) && /저장한 비행 3개/.test(b.txt),
      `달력 — ✈ ${b.has.length}날 · 고른 날 ${b.on} · 그날 ${b.rows}개 · 다른 호기 ${b.oth.join(' ')}`);
    await p.click('#mt-wrap [data-mt="ar:d:2026-12-02"]');
    const c = await cal();
    t.ok(c.on === 'ar:d:2026-12-02' && c.rows === 1, `날을 누르면 그날 비행만 — ${c.rows}개`);

    // ── 3 자료 묶기 — NaN · ±Infinity 도 그대로 · 압축 ──
    const nan = await p.evaluate(async () => {
      const b = await mtStorePack({ id: 'x', name: 'x', H: { pts: [{ t: 1, a: NaN, b: Infinity, c: -Infinity, d: 2.5, e: null }] } }), o = await mtStoreUnpack(b), q = o.H.pts[0];
      const h = new Uint8Array(await b.slice(0, 2).arrayBuffer());
      return { nan: Number.isNaN(q.a), inf: q.b === Infinity && q.c === -Infinity, d: q.d, e: q.e, gz: h[0] === 0x1f && h[1] === 0x8b };
    });
    t.ok(nan.nan && nan.inf && nan.d === 2.5 && nan.e === null && nan.gz, `자료 묶기 — gzip · NaN · ±Infinity 가 그대로 ${JSON.stringify(nan)}`);
    await p.close();

    // ── 4 다시 들어오기(새 탭 · 같은 기기) — 비행은 닫혔지만 보관함에서 바로 찾아 연다 ──
    const q = await ctx.newPage(); q.on('pageerror', e => errs.push(e.message));
    await q.addInitScript(unlock);
    t.ok(await open(q, url), '다시 들어온다');
    t.ok(await until(q, () => mtStoreList().length === 4 && !!document.querySelector('#mt-wrap .mt-ar-drop')), '보관함을 다시 읽어 첫 화면에 📅 저장된 비행 카드');
    const d = await q.evaluate(() => ({ F: _mt.F.length, card: document.querySelector('#mt-wrap .mt-ar-drop').textContent, btn: (document.querySelector('#mt-wrap .mt-ar-drop [data-mt^="ar:od:"]') || { dataset: {} }).dataset.mt }));
    t.ok(d.F === 0 && /KCG B521/.test(d.card) && /비행 3개/.test(d.card) && d.btn === 'ar:od:2026-12-04', `첫 화면 — ${d.card.replace(/\s+/g, ' ').trim()}`);
    await q.click('#mt-wrap .mt-ar-drop [data-mt="ar:od:2026-12-04"]');
    await until(q, () => _mt.F.length === 2);
    const e = await q.evaluate(w => { const ids = new Set(w.map(x => x[0]));
      return { n: _mt.F.length, tab: _mt.tab, same: _mt.F.every(F => { const o = w.find(x => x[0] === F.id); return !!o && ids.has(F.id); }), sums: _mt.F.map(F => F.sum), want: w,
        opts: document.querySelectorAll('#mt-wrap [data-mtsel="f"] option').length, msg: document.getElementById('mt-msg').textContent }; }, want);
    const same = e.sums.every(s => { const o = e.want.find(x => x[0] === s.id); return o && key(o[1]) === key(s); });
    t.ok(e.n === 2 && e.tab === 'ov' && e.same && same && e.opts === 2 && /저장한 비행 2개를 열었습니다/.test(e.msg), `그날 모두 열기 — 비행 ${e.n} · 📋 개요 · 다시 분석한 요약이 처음과 같다`);
    let tabsOk = true;
    for (const k of ['ts', 'ex', 'q', 'fu', 'vb', 'ep', 'tn', 'hs']) {
      await q.click(`#mt-wrap [data-mt="tab:${k}"]`);
      if (!(await q.evaluate(() => (document.getElementById('mt-body').textContent || '').length > 50 && !document.querySelector('#mt-body .mt-drop')))) tabsOk = false;
    }
    t.ok(tabsOk, '다시 연 비행 — 모든 탭이 그려진다');

    // ── 5 📅 기록 조회에서 지우기(묻는 창에서 🗑) — 보관함 · 엔진 추세에서 ──
    await q.click('#mt-wrap [data-mt="tab:ar"]');
    await q.click('#mt-wrap [data-mt="ar:d:2026-12-02"]');
    const del = '#mt-wrap [data-mt^="ar:x:"]';
    await q.click(del);
    await q.waitForSelector('.ui-dlg-ok', { timeout: 10000 });   // 묻는 창(🔒 기록 비밀번호가 없으면 확인 — 80k)
    const ask = await q.evaluate(() => mtStoreList().length === 4 && /비행 기록 1개를 지울까요/.test(document.querySelector('.ui-dlg-msg').textContent));
    await q.click('.ui-dlg-ok');
    await until(q, () => mtStoreList().length === 3 && /지웠습니다/.test(document.getElementById('mt-msg').textContent));   // 화면은 보관함 · 폴더에서 지운 뒤 다시 그린다
    const g = await q.evaluate(() => ({ n: mtStoreList().length, trend: mtTrendAll().length, has: [...document.querySelectorAll('#mt-body .mt-cal-d.has')].length, seen: document.querySelectorAll('#mt-body [data-mt^="ar:o:"]').length }));
    t.ok(ask && g.n === 3 && g.trend === 3 && g.has === 1, `지우기 — 묻는 창에서 눌러야 · 보관함 ${g.n} · 추세 ${g.trend} · 달력 ✈ ${g.has}날`);

    // ── 6 기록 폴더를 고르면 — 보관함에만 있던 비행이 호기/날짜/ 에 요약 · 자료로 채워진다 ──
    await q.evaluate(() => { window.__fd = mtFakeDir('HUMS 기록'); window.showDirectoryPicker = async () => window.__fd; });
    await q.click('#mt-wrap [data-mt="rec:pick"]');
    await until(q, () => mtFakeRecs(window.__fd).length === 3 && [...window.__fd.files.keys()].filter(k => /\.hums\.gz$/.test(k)).length === 3);
    const h = await q.evaluate(() => ({ recs: mtFakeRecs(window.__fd).sort(), dir: mtStoreList().every(m => m.dir && m.idb), bar: (document.querySelector('#mt-wrap .mt-rec') || {}).textContent || '' }));
    t.ok(h.recs.length === 3 && h.recs.filter(k => /^KCG-B521\/2026-12-04\/HUMS_KCG-B521_20261204_\d{6}\.json$/.test(k)).length === 2 && /^KCG-B522\/2026-12-04\//.test(h.recs[2]) && h.dir && /비행 자료 3개/.test(h.bar),
      `폴더를 고르면 보관함 비행을 채운다 — ${h.recs.join(' · ')}`);

    // ── 7 폴더에만 있는 비행(보관함이 비었을 때 · 다른 브라우저) — 목록에 보이고 폴더에서 읽어 연다 ──
    const k = await q.evaluate(async () => {
      for (const m of mtStoreList()) await mtStoreDel(m.id);
      _mt.F = []; _mt.cur = -1; _mtRender();
      const L = mtStoreList(); return { n: L.length, dirOnly: L.every(m => m.dir && !m.idb) };
    });
    t.ok(k.n === 3 && k.dirOnly, `보관함을 비워도 기록 폴더의 비행 ${k.n}개가 목록에 📁`);
    await q.click('#mt-wrap [data-mt="tab:ar"]');
    await q.click('#mt-wrap [data-mt^="ar:od:2026-12-04"]');
    await until(q, () => _mt.F.length === 2);
    const m = await q.evaluate(() => _mt.F.map(F => F.sum));
    t.ok(m.length === 2 && m.every(s => { const o = want.find(x => x[0] === s.id); return o && key(o[1]) === key(s); }), `폴더의 압축 자료로 열어도 요약이 처음과 같다(${m.length}개)`);
    t.eq(errs.join(' | '), '', '페이지 오류 없음');
  } finally { await ctx.close(); }
}
