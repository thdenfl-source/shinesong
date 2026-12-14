// 🔧 HUMS 분석 — 누적 관리 · 📊 진동 추세 · ⇆ 2분할 · 🛟 자동 보관본(KUH-1CG 앱에서 가져온 것)
//   📅 지난 날 '이 날 모두 열기' · 엔진 추세 상한 없음(IndexedDB mtTrendDb · 예전 localStorage 기록 옮김) · ✏ 호기 이름 바꾸기 ·
//   같은 비행을 다시 열면 덮어쓸지 묻기 · 비행 탭의 날짜 · 📊 진동 추세(80l) · ⇆ 2분할 두 호기 비교 · 🛟 업데이트 전 자동 보관본(28c) · 되살리기.
//   실제 HUMS 자료는 쓰지 않는다 — tests/lib/app-hooks.js humsFakeMake · vibFakeSums(지어낸 값).
export const name = '정비 누적 관리 · 진동 추세 · 2분할 · 자동 보관본';

const ready = p => p.waitForFunction(() => typeof S === 'object' && S !== null && !!document.getElementById('gate-maint'), null, { timeout: 45000, polling: 100 });
const until = (p, f, arg, ms = 15000) => p.waitForFunction(f, arg, { timeout: ms, polling: 50 }).then(() => true).catch(() => false);
const maint = async p => {
  await ready(p);
  await p.click('#gate-ac .gate-ac-btn[data-ac="aw189"]'); await p.click('#gate-maint');
  await until(p, () => { const w = document.getElementById('mt-wrap'); return typeof mtStoreList === 'function' && typeof mtVtHtml === 'function' && !!w && w.style.display === 'flex'; }, null, 30000);
  await p.evaluate(async () => { await mtTrendInit(); await mtStoreInit(); });
};
const idbN = (p, tail = '') => p.evaluate(tail => new Promise(ok => { const q = indexedDB.open('mtTrendDb', 1); q.onsuccess = () => { const c = q.result.transaction('sum').objectStore('sum').getAll();
  c.onsuccess = () => { q.result.close(); ok(c.result.filter(s => !tail || s.tail === tail).length); }; }; q.onerror = () => ok(-1); }), tail);

export async function run(page, t) {
  const url = page.url();
  const ctx = await page.context().browser().newContext({ viewport: { width: 1400, height: 900 } });   // 새 저장소
  const errs = [];
  try {
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { if (window.top !== window) return; try { sessionStorage.setItem('vfrUnlocked', '1'); sessionStorage.setItem('vfrChooseAgain', '1'); } catch (e) { /* 그만 */ } });
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await maint(p);

    // ── 1 📅 지난 날 모두 열기 — 열어 둔 비행이 12개로 차 있어도 그날 비행이 보인다 ──
    const n = await p.evaluate(async () => {
      const go = async (day, ses, hour) => { const f = humsFakeMake({ day, ses, hour }); await _mtLoad([new File([f.u8], 'MFLIT.HSD'), new File([f.ident], 'IDENT.HSD')]); };
      for (let k = 0; k < 3; k++) await go([2026, 11, 1], 1 + k, 8 + k);
      for (let k = 0; k < 12; k++) await go([2026, 11, 10], 10 + k, 6 + k);
      return { open: _mt.F.length, old: _mt.F.filter(F => F.day === '2026-11-01').length, saved: mtStoreList().length };
    });
    t.ok(n.open === 12 && n.old === 0 && n.saved === 15, `HUMS 15 비행 저장 · 열어 둔 것은 12(11-10 것만) — ${JSON.stringify(n)}`);
    const d = await p.evaluate(async () => { const ids = mtStoreList().filter(m => m.day === '2026-11-01').map(m => m.id); await mtStoreOpen(ids);
      const F = _mtF(); return { day: F && F.day, old: _mt.F.filter(F => F.day === '2026-11-01').length, drop: !!document.querySelector('#mt-wrap .mt-drop') && !F }; });
    t.ok(d.day === '2026-11-01' && d.old === 3 && !d.drop, `📅 지난 날 모두 열기 → 그날 비행 3개가 열리고 보인다 — ${JSON.stringify(d)}`);

    // ── 2 엔진 추세 상한 없음(예전 400) · 다시 열어도 그대로 · 예전 localStorage 기록 옮김 ──
    await p.evaluate(() => { const s = mtTrendAll()[0], L = [];
      for (let i = 0; i < 500; i++) L.push({ ...s, id: 'X' + i, t0: s.t0 - (i + 1) * 864e5 });
      mtTrendPutAll(L);
      lsSetJson('mtTrend', [{ ...s, id: 'LEGACY1', t0: s.t0 - 1e12 }]); lsDel('mtTrendMoved');   // 옛 기기처럼(아직 옮기지 않음)
      lsSetJson('mtHours', { 'KCG B521': { done: ['a'], u: 1 } }); });
    for (let k = 0; k < 50 && (await idbN(p)) < 515; k++) await p.waitForFunction(() => true, null, { polling: 100, timeout: 200 }).catch(() => {});
    await p.reload(); await maint(p);
    const tr = await p.evaluate(() => ({ n: mtTrendAll().length, leg: mtTrendAll().some(s => s.id === 'LEGACY1'), moved: lsGet('mtTrendMoved') === '1' }));
    t.ok(tr.n === 516 && tr.leg && tr.moved, `엔진 추세 상한 없음 · 다시 열어도 그대로 · 예전 기록 옮김 — ${JSON.stringify(tr)}`);

    // ── 3 ✏ 호기 이름 바꾸기 — 두 번 눌러야 · 추세 · 보관함 · 비행시간이 새 이름으로 ──
    const r = await p.evaluate(async () => {
      mtTlGo('KCG B521'); const a = await mtTlRen('kcg b599'), b = await mtTlRen('kcg b599');
      const T = mtTrendAll();
      return { a, b, list: mtFleet().list.includes('KCG B599') && !mtFleet().list.includes('KCG B521'), cur: mtTl(),
        tr: T.filter(s => s.tail === 'KCG B599').length, trOld: T.filter(s => s.tail === 'KCG B521').length,
        st: mtStoreList().filter(m => m.sum.tail === 'KCG B599').length, hr: Object.keys(lsJson('mtHours', {})).join() };
    });
    t.ok(!r.a && r.b && r.list && r.cur === 'KCG B599' && r.tr === 516 && !r.trOld && r.st === 15 && r.hr === 'KCG B599', `✏ 호기 이름 바꾸기 ${JSON.stringify(r)}`);
    for (let k = 0; k < 50 && (await idbN(p, 'KCG B521')) > 0; k++) await p.waitForFunction(() => true, null, { polling: 100, timeout: 200 }).catch(() => {});
    await p.evaluate(() => { lsSetJson('mtSafeVer', { [APP_EDITION]: 'old' }); });   // 옛 판에서 올라온 것처럼 — 다음 실행에 🛟 업데이트 전 보관본
    await p.reload(); await maint(p);
    const r2 = await p.evaluate(async () => { const ids = mtStoreList().filter(m => m.day === '2026-11-01').map(m => m.id); await mtStoreOpen(ids);
      return { tail: _mtF().tail, name: _mtF().name, old: mtTrendAll().filter(s => s.tail === 'KCG B521').length }; });
    t.ok(r2.tail === 'KCG B599' && r2.name.startsWith('KCG B599') && !r2.old, `다시 열어도 새 이름 — ${JSON.stringify(r2)}`);

    // ── 4 🛟 자동 보관본 — 판이 바뀐 첫 실행에 담고, 되살리면 그때 값으로(되살리기 전 상태도 담는다) ──
    const s = await p.evaluate(async () => {
      const L = await mtSafeList(), at = L[0] && L[0].at, why = L[0] && L[0].why, n0 = mtTrendAll().length;
      mtTrendClear(); lsSetJson('mtFleet', {});
      self.uiConfirm = async () => true;
      await mtRpClick(null, 'sf:' + at);
      return { why, n0, n: mtTrendAll().length, fleet: mtFleet().list.includes('KCG B599'), before: (await mtSafeList())[0].why, ver: (lsJson('mtSafeVer', {}) || {})[APP_EDITION] };
    });
    t.ok(s.why === 'update' && s.n0 === 516 && s.n === s.n0 && s.fleet && s.before === 'restore' && s.ver !== 'old', `🛟 업데이트 전 보관본 · 되살리기 — ${JSON.stringify(s)}`);

    // ── 5 같은 비행을 다시 열면 덮어쓸지 묻는다 — 건너뛰기면 저장한 호기 그대로 · 덮어쓰기면 지금 고른 호기로(겹쳐 쌓이지 않는다) ──
    const w = await p.evaluate(async () => {
      self.mtPwAsk = async () => ({ s: 'test', h: 'test' });
      let asked = 0, ans = false; self.uiConfirm = async () => { asked++; return ans; };
      const f = humsFakeMake({ day: [2026, 11, 1], ses: 1, hour: 8 }), files = () => [new File([f.u8], 'MFLIT.HSD'), new File([f.ident], 'IDENT.HSD')];
      mtTlGo('KCG B522'); const n0 = mtTrendAll().length;
      await _mtLoad(files(), { ask: true });
      const a = { asked, tail: _mtF().tail, st: mtStoreList().filter(m => m.sum.tail === 'KCG B522').length };
      ans = true; await _mtLoad(files(), { ask: true });
      const id = _mtF().id;
      return { a, asked, tail: _mtF().tail, st: mtStoreList().find(m => m.id === id).sum.tail, tr: mtTrendAll().find(s => s.id === id).tail, same: mtTrendAll().length === n0 };
    });
    t.ok(w.a.asked === 1 && w.a.tail === 'KCG B599' && !w.a.st, `같은 비행 다시 열기 → 묻고, 건너뛰면 저장한 그대로 ${JSON.stringify(w.a)}`);
    t.ok(w.asked === 2 && w.tail === 'KCG B522' && w.st === 'KCG B522' && w.tr === 'KCG B522' && w.same, `덮어쓰기 → 지금 호기로 다시 저장 · 추세 수는 그대로 ${JSON.stringify(w)}`);

    // ── 6 비행마다 보는 탭에는 날짜 · 엔진 추세에는 없음 ──
    const dy = await p.evaluate(() => { const got = {};
      for (const k of ['ex', 'tr']) { _mt.tab = k; _mtRender(); const e = document.querySelector('#mt-body .mt-fday'); got[k] = e ? e.textContent : ''; }
      return got; });
    t.ok(dy.ex.includes('2026-11-01') && !dy.tr, `고른 비행의 날짜 — 한계 · 초과 탭 '${dy.ex.trim()}' · 엔진 추세 탭에는 없음`);

    // ── 7 📊 진동 추세 — 센서 24개 · 오르는 센서(TRDS 3) · 항목 고르기 ──
    const v = await p.evaluate(async () => {
      mtTlGo('KCG B599'); mtTrendPutAll(vibFakeSums({ ...mtTrendAll()[0], tail: 'KCG B599' }));
      _mt.trTail = 'KCG B599'; _mt.tab = 'vt'; _mtRender(); await new Promise(r => requestAnimationFrame(r));
      const tiles = document.querySelectorAll('#mt-body .vt-s').length, hot = [...document.querySelectorAll('#mt-body .vt-s.cau, #mt-body .vt-s.exc')].map(e => e.querySelector('b').textContent);
      const day = !!document.querySelector('#mt-body .mt-fday'), cv = document.getElementById('vt-chart');
      document.querySelector('#mt-body #vt-sens tr[data-mt^="vt:i:"]').click();
      return { tiles, hot, day, chart: !!cv && cv.width > 0, sel: !!document.querySelector('#mt-body tr.vt-on') };
    });
    t.ok(v.tiles === 24 && v.hot.join() === '12 TRDS 3' && !v.day && v.chart && v.sel, `📊 진동 추세 — 센서 24개 · 오르는 센서 ${v.hot.join()} · 그림 · 항목 고르기 ${JSON.stringify(v)}`);

    // ── 8 ⇆ 2분할 — 두 호기 나란히(진동 추세 · 엔진 추세) · 끄기 ──
    const c = await p.evaluate(async () => {
      const t1 = 'KCG B598';
      mtTrendPutAll(vibFakeSums({ ...mtTrendAll()[0], tail: t1 }, 20, 0));
      document.querySelector('#mt-body [data-mt="cmp:on"]').click();
      const sel = document.querySelector('#mt-body select[data-mtcmp="b"]'); sel.value = t1; sel.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise(r => requestAnimationFrame(r));
      const panes = [...document.querySelectorAll('#mt-body .mt-cmp-p')], cv = ['a~vt-chart', 'b~vt-chart'].map(i => document.getElementById(i));
      const out = { panes: panes.length, heads: panes.map(e => (e.querySelector('.mt-cmp-h') || {}).textContent || ''), cv: cv.map(e => !!e && e.width > 0), tail: _mt.trTail === 'KCG B599' };
      _mt.tab = 'tr'; _mtRender(); await new Promise(r => requestAnimationFrame(r));
      out.tr = document.querySelectorAll('#mt-body .mt-cmp-p').length;
      document.querySelector('#mt-body [data-mt="cmp:off"]').click();
      out.off = !document.querySelector('#mt-body .mt-cmp');
      return out;
    });
    t.ok(c.panes === 2 && c.cv.every(Boolean) && c.tail && /B599/.test(c.heads[0]) && /B598/.test(c.heads[1]) && c.tr === 2 && c.off, `⇆ 2분할 비교 — 두 쪽 · 그림 둘 · 엔진 추세도 · 끄기 ${JSON.stringify(c)}`);
    await p.close();
  } finally { await ctx.close(); }
  t.ok(!errs.length, `페이지 오류 없음 ${errs.join(' | ')}`);
}
