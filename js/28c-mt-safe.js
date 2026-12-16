'use strict';
// ══════════════════════════════════════════════════════
// 🛟 정비 · HUMS 자동 보관본 — 앱이 업데이트되어도 쌓인 HUMS 자료가 날아가지 않게(KUH-1CG 앱에서 가져옴)
//   IndexedDB 'mtSafe' — idx(목록 · 가벼움) · body(자료). 판(app-ver)이 바뀐 첫 실행 · 하루 한 번(바뀐 게 있을 때) · 되살리기 앞에 담는다.
//   담는 것: 정비 localStorage 자료(MT_LS_KEYS — 00-sched.js 가 lsMigrate 앞에서 잡아 둔 값 MT_LS_START) ·
//   엔진 추세(IndexedDB mtTrendDb — 80-maint.js) · 보관함 목록(mtStore meta). 비행 원자료(mtStore data)는 크고 앱이 고치지 않으므로 담지 않는다.
//   정비 파일(80-maint · 80j)은 이것이 끝난 뒤(mtSafeWait) 자료를 읽고 옮긴다 · 되살리기는 🔧 MAINTENANCE → 🗂 보고 · 자료(80i).
//   HUMS 를 한 번도 쓰지 않은 기기에는 아무것도 만들지 않는다(담을 것이 없으면 DB 를 열지 않는다).
//   판 번호는 판(APP_EDITION)마다 따로 적는다 — 같은 github.io 주소의 Flightsimulator 는 번호 꼬리가 달라(.sN) 오갈 때마다 '업데이트'로 보지 않게.
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  (() => {
    const DB = 'mtSafe', KEEP = 10, KEEP_UPD = 5;
    const appVer = (document.querySelector('meta[name="app-ver"]') || {}).content || '';
    let _db = null;
    const open = () => _db || (_db = new Promise(ok => {
      let q; try { q = indexedDB.open(DB, 1); } catch (e) { _swallow(e); ok(null); return; }
      q.onupgradeneeded = () => { const d = q.result; d.createObjectStore('idx', { keyPath: 'at' }); d.createObjectStore('body'); };
      q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); q.onblocked = () => ok(null);
    }));
    const tx = async (st, mode, fn) => {
      const d = await open(); if (!d) return null;
      return new Promise(ok => {
        let t, r; try { t = d.transaction(st, mode); r = fn(t); } catch (e) { _swallow(e); ok(null); return; }
        t.oncomplete = () => ok(r && typeof r === 'object' && 'readyState' in r ? r.result : true); t.onerror = t.onabort = () => { _swallow(t.error); ok(null); };
      });
    };
    // 다른 IndexedDB 를 있으면 읽는다(없던 것은 만들지 않는다 · 판 번호를 주지 않아 어느 판이든)
    const readAll = (name, st) => new Promise(ok => {
      let q; try { q = indexedDB.open(name); } catch (e) { _swallow(e); ok([]); return; }
      q.onupgradeneeded = () => { try { q.transaction.abort(); } catch (e) { _swallow(e); } };
      q.onerror = () => ok([]); q.onblocked = () => ok([]);
      q.onsuccess = () => {
        const d = q.result, end = v => { d.close(); ok(v); };
        try { if (!d.objectStoreNames.contains(st)) { end([]); return; } const r = d.transaction(st).objectStore(st).getAll(); r.onsuccess = () => end(r.result || []); r.onerror = () => end([]); }
        catch (e) { _swallow(e); end([]); }
      };
    });
    async function mtSafeList() { const L = await tx(['idx'], 'readonly', t => t.objectStore('idx').getAll()); return (Array.isArray(L) ? L : []).sort((a, b) => b.at - a.at); }
    const mtSafeGet = at => tx(['body'], 'readonly', t => t.objectStore('body').get(at));
    // 지금 상태를 담는다 → 목록 줄 · 담을 게 없거나 하루 한 번인데 바뀐 게 없으면 null
    async function mtSafeTake(why, ls = mtLsCapture()) {
      const [trend, meta] = await Promise.all([readAll('mtTrendDb', 'sum'), readAll('mtStore', 'meta')]);
      const own = Object.keys(ls).filter(k => MT_LS_KEYS.has(k));
      if (!trend.length && !meta.length && !own.length) return null;
      const sig = [trend.length, meta.length, JSON.stringify(ls).length, Math.max(0, ...trend.map(s => s.t0 || 0))].join('|');
      const L = await mtSafeList();
      if (why === 'daily' && L[0] && L[0].sig === sig) return null;
      const ix = { at: Date.now(), ver: appVer, why, sig, n: { trend: trend.length, meta: meta.length, tail: new Set(trend.map(s => s.tail)).size, ls: own.length } };
      if (!await tx(['idx', 'body'], 'readwrite', t => { t.objectStore('idx').put(ix); t.objectStore('body').put({ ls, trend, meta }, ix.at); })) return null;
      const all = [ix, ...L], keep = new Set([...all.slice(0, KEEP), ...all.filter(x => x.why === 'update').slice(0, KEEP_UPD)].map(x => x.at)), rm = all.filter(x => !keep.has(x.at));
      if (rm.length) await tx(['idx', 'body'], 'readwrite', t => rm.forEach(x => { t.objectStore('idx').delete(x.at); t.objectStore('body').delete(x.at); }));
      try { if (navigator.storage && navigator.storage.persist && !(await navigator.storage.persisted())) await navigator.storage.persist(); } catch (e) { _swallow(e); }   // 브라우저가 자리 모자랄 때 지우지 않게
      return ix;
    }
    const mtSafeReady = (async () => {
      const V = lsJson('mtSafeVer', {}) || {}, last = V[APP_EDITION] || '', day = new Date().toISOString().slice(0, 10);
      let r = null;
      if (last !== appVer) r = await mtSafeTake(last ? 'update' : 'first', MT_LS_START);
      else if (lsGet('mtSafeDay', '') !== day) r = await mtSafeTake('daily', MT_LS_START);
      if (last !== appVer) { V[APP_EDITION] = appVer; lsSetJson('mtSafeVer', V); }
      lsSet('mtSafeDay', day);
      return r;
    })().catch(e => { _swallow(e); return null; });
    // 정비 파일이 자료를 읽기 전에 기다린다(IndexedDB 가 멈춰도 4초 뒤에는 간다)
    const mtSafeWait = (ms = 4000) => Promise.race([mtSafeReady, new Promise(ok => setTimeout(ok, ms))]);
    Object.assign(self, { mtSafeList, mtSafeGet, mtSafeTake, mtSafeReady, mtSafeWait });
  })();
  Object.assign(self, {  });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
