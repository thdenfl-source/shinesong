'use strict';
// ══ 🔧 MAINTENANCE — 기록 저장(이 컴퓨터) · 탭 그림 내보내기 ══
// 기록 — HUMS 를 열어 확인한 뒤 💾 기록 저장을 누르면 그 비행의 요약(날짜 · 기체 번호 · 엔진 값 · 사건 수 · 점수 — 위치 · 원자료 없음)을
//   이 컴퓨터에 파일로 남기고 📉 엔진 추세에 넣는다(80-maint.js mtSummary · mtTrendPutAll). 추세는 저장한 비행으로만 만든다.
//   · 크롬 · 엣지(PC) — 처음 한 번 '기록 폴더'를 고르면 비행마다 HUMS_기체_날짜_시각.json 을 그 폴더에 쓴다(같은 비행은 같은 파일에 덮어쓴다).
//     폴더 손잡이는 이 브라우저 IndexedDB(mtRec)에 두고, 다음에 열면 폴더의 기록 파일을 모두 읽어 추세를 다시 맞춘다
//     (브라우저가 허용을 잊었으면 📉 엔진 추세의 🔓 폴더 열기를 한 번 누른다 — 누름 없이는 허용을 물을 수 없다).
//   · 폴더에 직접 쓰지 못하는 브라우저(사파리 · 파이어폭스 · 휴대 기기) — 기록 파일(.json)을 내려받는다. 모아 둔 파일은 📂 기록 파일 불러오기로 다시 읽는다.
// 그림 — 🖼 그림 저장: 지금 탭을 PNG 로(맨 위에 탭 이름 · 비행 · 만든 때). html2canvas(vendor · 쓸 때 읽는다 — 00-ui.js libNeed('snap')).
//   휴대 기기처럼 파일 공유를 하는 곳이면 알림 줄에 📤 공유(카카오톡 · 메일 등)가 붙는다.
// 화면 틀 · 누름은 80b-maint-ui.js(_mtRender · _mtClick) — 여기는 그 뒤에 읽히고, 80b 는 누를 때 · 열 때 여기 함수를 부른다.
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  appStyleAdd('maint-rec', String.raw`
#mt-wrap .mt-btn.mt-hot { border-color: #ffb15a; color: #ffd9a8; background: rgba(255,177,90,0.14); }
#mt-wrap .mt-btn.mt-done { border-color: #2f6a45; color: #b5ffc8; }
#mt-wrap .mt-rec { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; margin-bottom: 10px; }
#mt-wrap .mt-rec .mt-btn { padding: 4px 9px; font-size: 12px; }
#mt-wrap .mt-msg .mt-btn { margin-left: 8px; padding: 1px 8px; font-size: 12px; }
`);

  const MT_BK_FILE = 'HUMS_설정.json';   // 기록 폴더의 설정 백업(⏱ 누계 · ⚙ 기준 · 🎓 평가 · 🎯 RTB) — 80i-maint-data.js mtBkSync · mtBkRead
  const _mtRec = { dir: null, perm: '', names: new Set(), tried: false, busy: false, last: null, del: '', delT: 0 };
  const mtRecCanDir = () => typeof window.showDirectoryPicker === 'function';
  // 한국 시각(HUMS 기본 시간대 · 엔진 추세 표와 같게) 날짜_시각
  const _mtRecStamp = t => { const d = new Date(t + 9 * 3600e3).toISOString(); return d.slice(0, 10).replace(/-/g, '') + '_' + d.slice(11, 19).replace(/:/g, ''); };
  const _mtRecSafe = s => String(s || '').replace(/[^\w가-힣-]+/g, '-').replace(/^-+|-+$/g, '');
  function mtRecName(s) { return `HUMS_${_mtRecSafe(s.tail) || '기체'}_${_mtRecStamp(s.t0)}.json`; }

  // ── 폴더 손잡이(IndexedDB) — v 를 주지 않으면 읽기 · null 이면 지우기 ──
  function _mtRecKv(k, v) {
    return new Promise(ok => {
      let q; try { q = indexedDB.open('mtRec', 1); } catch (e) { _swallow(e); ok(null); return; }
      q.onupgradeneeded = () => q.result.createObjectStore('kv');
      q.onerror = () => ok(null); q.onblocked = () => ok(null);
      q.onsuccess = () => {
        const db = q.result;
        try {
          const tx = db.transaction('kv', v === undefined ? 'readonly' : 'readwrite'), st = tx.objectStore('kv');
          const r = v === undefined ? st.get(k) : v === null ? st.delete(k) : st.put(v, k);
          r.onsuccess = () => ok(v === undefined ? r.result : true); r.onerror = () => ok(null);
          tx.oncomplete = () => db.close();
        } catch (e) { _swallow(e); db.close(); ok(null); }   // 손잡이를 담지 못하는 곳(검사의 가짜 폴더 등) — 이번만 기억한다
      };
    });
  }
  async function _mtRecPerm(h, ask) {
    try { const o = { mode: 'readwrite' }; let p = await h.queryPermission(o); if (p !== 'granted' && ask) p = await h.requestPermission(o); return p; }
    catch (e) { _swallow(e); return 'denied'; }
  }
  // 열 때 한 번 — 지난번 기록 폴더가 있고 허용이 살아 있으면 읽는다(없으면 📉 엔진 추세에 🔓 폴더 열기)
  async function mtRecInit() {
    if (_mtRec.tried || !mtRecCanDir()) return; _mtRec.tried = true;
    const h = await _mtRecKv('dir'); if (!h || h.kind !== 'directory' || _mtRec.dir) return;
    _mtRec.dir = h; _mtRec.perm = await _mtRecPerm(h, false);
    if (_mtRec.perm === 'granted') await mtRecRead(); else if (_mtWin.isOpen() && _mt.tab === 'tr') _mtBody();
  }
  // 기록 폴더 고르기 — 고르면 그 폴더의 기록을 읽는다 · 그만두면 null · 폴더를 못 쓰는 곳이면 undefined(→ 내려받기)
  async function mtRecPick() {
    let h; try { h = await window.showDirectoryPicker({ id: 'hums-rec', mode: 'readwrite' }); }
    catch (e) { if (e && e.name === 'AbortError') return null; _swallow(e); return undefined; }
    _mtRec.dir = h; _mtRec.perm = 'granted'; _mtRec.names.clear(); _mtRecKv('dir', h);
    await mtRecRead();
    return h;
  }
  // 쓸 폴더 — 고른 폴더(허용을 다시 묻는다) · 없으면 고르게 한다
  async function _mtRecDirGet() {
    if (!mtRecCanDir()) return undefined;
    if (_mtRec.dir) { _mtRec.perm = await _mtRecPerm(_mtRec.dir, true); if (_mtRec.perm === 'granted') return _mtRec.dir; }
    return mtRecPick();
  }
  // 폴더의 기록 파일(.json)을 모두 읽어 엔진 추세에 맞춘다 → 읽은 비행 수(못 읽으면 −1)
  async function mtRecRead() {
    const d = _mtRec.dir; if (!d || _mtRec.perm !== 'granted') return -1;
    const L = [], names = new Set();
    try {
      for await (const h of d.values()) {
        if (h.kind !== 'file' || !/\.json$/i.test(h.name)) continue;
        if (h.name === MT_BK_FILE) { try { mtBkRead(await (await h.getFile()).text()); } catch (e) { _swallow(e); } continue; }   // 설정 — 이 기기에 없는 것만 채운다
        let r = null; try { r = mtRecParse(await (await h.getFile()).text()); } catch (e) { _swallow(e); }
        if (r && r.length) { names.add(h.name); L.push(...r); }
      }
    } catch (e) { _swallow(e); _mtSay('기록 폴더를 읽지 못했습니다 — ' + e.message, true); return -1; }
    _mtRec.names = names;
    if (L.length) mtTrendPutAll(L);
    if (_mtWin.isOpen()) _mtRender();
    return L.length;
  }
  async function _mtRecWrite(dir, name, txt) {
    const fh = await dir.getFileHandle(name, { create: true }), ws = await fh.createWritable();
    await ws.write(txt); await ws.close(); _mtRec.names.add(name);
  }

  // ── 💾 기록 저장 — 비행들(F)의 요약을 이 컴퓨터에 남기고 엔진 추세에 넣는다 → 저장한 수 ──
  async function mtRecSave(Fs) {
    Fs = (Fs || []).filter(F => F && F.sum); if (!Fs.length || _mtRec.busy) return 0;
    _mtRec.busy = true;
    try {
      const now = new Date().toISOString(), recs = Fs.map(F => ({ kind: 'mt-flight', v: 1, ac: _mt.ac, saved: now, sum: F.sum }));
      const dir = await _mtRecDirGet();
      if (dir === null) { _mtSay('기록 폴더를 고르지 않아 저장하지 않았습니다 — 다시 💾 기록 저장을 누르세요.', true); return 0; }
      let where = '';
      if (dir) {
        try { for (const r of recs) await _mtRecWrite(dir, mtRecName(r.sum), JSON.stringify(r, null, 1)); where = `이 컴퓨터의 기록 폴더 '${dir.name}'`; await mtBkSync(); }
        catch (e) { _swallow(e); _mtSay('기록 폴더에 쓰지 못했습니다 — 파일로 내려받습니다(' + e.message + ')', true); }
      }
      if (!where) {
        const one = recs.length === 1;
        appDownload(one ? mtRecName(recs[0].sum) : `HUMS_기록_${recs.length}비행_${_mtRecStamp(Date.now())}.json`,
          JSON.stringify(one ? recs[0] : { kind: 'mt-flights', v: 1, list: recs }, null, 1), 'application/json');
        where = '이 컴퓨터의 내려받기 폴더(파일)';
      }
      mtTrendPutAll(recs.map(r => r.sum));
      _mtRender();
      _mtSay(`💾 비행 ${recs.length}개 기록을 ${where}에 저장했습니다 — 📉 엔진 추세에 들어갔습니다(위치 · 원자료 없음).`);
      return recs.length;
    } finally { _mtRec.busy = false; }
  }
  // 📂 기록 파일 불러오기(여럿) — 내려받아 모아 둔 기록 · 다른 기기에서 저장한 기록 · 예전 내보내기
  async function mtRecFiles(files) {
    let n = 0, bad = 0; const bk = { hours: 0, cfg: 0, eval: 0, rtb: 0, fleet: 0 }; let anyBk = false;
    for (const f of files) {
      let k = -1, b = null;
      try { const txt = await f.text(); k = mtTrendImport(txt); b = mtBkApplyTxt(txt, true); } catch (e) { _swallow(e); }   // 💾 백업 하나로(설정까지) — 80i-maint-data.js
      if (b) { anyBk = true; for (const x in bk) bk[x] += b[x]; }
      if (k < 0 && !b) bad++; else n += Math.max(0, k);
    }
    const bkT = anyBk ? ` · 설정도 되살렸습니다(비행시간 기체 ${bk.hours} · 기준 ${bk.cfg} · 평가 ${bk.eval}${bk.rtb ? ' · RTB' : ''}${bk.fleet ? ' · 호기 목록' : ''})` : '';
    if (!n && bad && !anyBk) _mtSay('기록 파일이 아닙니다 — 💾 기록 저장 · 💾 백업 · ⬇ 내보내기로 만든 .json 을 고르세요.', true);
    else _mtSay(`📂 기록 파일 ${files.length - bad}개에서 비행 ${n}개를 엔진 추세에 넣었습니다${bkT}${bad ? ` · 기록이 아닌 파일 ${bad}개는 건넜습니다` : ''}.`);
    _mtBody();
    return n;
  }
  // 비행 하나 지우기 — 한 번 더 누르면(4초 안) 추세에서 빼고, 기록 폴더가 열려 있으면 그 파일도 지운다
  async function mtRecDel(id, b) {
    if (_mtRec.del !== id || Date.now() - _mtRec.delT > 4000) {
      _mtRec.del = id; _mtRec.delT = Date.now();
      if (b) { b.textContent = '지울까요?'; b.classList.add('mt-warn'); }
      _mtSay('한 번 더 누르면 이 비행 기록을 지웁니다' + (_mtRec.dir && _mtRec.perm === 'granted' ? '(기록 폴더의 파일도)' : '') + '.');
      return false;
    }
    _mtRec.del = '';
    const s = mtTrendAll().find(x => x.id === id); mtTrendDel(id);
    let file = false;
    if (s && _mtRec.dir && _mtRec.perm === 'granted') {
      const n = mtRecName(s);
      try { await _mtRec.dir.removeEntry(n); _mtRec.names.delete(n); file = true; } catch (e) { if (!e || e.name !== 'NotFoundError') _swallow(e); }
    }
    _mtSay(file ? '비행 기록을 지웠습니다(기록 폴더의 파일도).' : '비행 기록을 엔진 추세에서 지웠습니다.');
    _mtBody();
    return true;
  }
  // 📉 엔진 추세 맨 위 — 기록이 어디에 남는지 · 폴더 고르기 · 다시 읽기 · 허용
  function mtRecBar() {
    const d = _mtRec.dir, b = (k, l, c = '') => `<button type="button" class="mt-btn ${c}" data-mt="rec:${k}">${l}</button>`;
    let s;
    if (d && _mtRec.perm === 'granted') s = `<span>💾 기록 폴더 <b>${escHtml(d.name)}</b> — 기록 파일 ${_mtRec.names.size}개</span>${b('read', '🔄 다시 읽기')}${b('pick', '📁 폴더 바꾸기')}`;
    else if (d) s = `<span>💾 기록 폴더 <b>${escHtml(d.name)}</b> — 브라우저를 다시 열어 읽기 허용이 필요합니다</span>${b('open', '🔓 폴더 열기', 'mt-hot')}`;
    else if (mtRecCanDir()) s = `<span>💾 기록 폴더를 아직 고르지 않았습니다 — 고르면 💾 기록 저장마다 그 폴더에 파일이 남습니다(처음 저장할 때 골라도 됩니다)</span>${b('pick', '📁 기록 폴더 고르기', 'mt-hot')}`;
    else s = '<span>💾 이 브라우저는 폴더에 직접 쓰지 못해 기록을 파일(.json)로 내려받습니다 — 모아 둔 파일은 📂 기록 파일 불러오기로 다시 읽습니다</span>';
    return `<div class="mt-card mt-rec">${s}${b('file', '📂 기록 파일 불러오기')}</div>`;
  }
  async function mtRecClick(v) {
    if (v === 'pick') { const h = await mtRecPick(); if (h) _mtSay(`기록 폴더 '${h.name}' — 기록 파일 ${_mtRec.names.size}개를 읽었습니다.`); else if (h === undefined) _mtSay('이 브라우저는 폴더를 고르지 못합니다 — 기록은 파일로 내려받습니다.', true); }
    else if (v === 'open' && _mtRec.dir) { _mtRec.perm = await _mtRecPerm(_mtRec.dir, true); if (_mtRec.perm === 'granted') { const n = await mtRecRead(); _mtSay(`기록 폴더 '${_mtRec.dir.name}' 에서 비행 ${n}개를 읽었습니다.`); } else _mtSay('기록 폴더를 열지 못했습니다(허용하지 않음).', true); }
    else if (v === 'read') { const n = await mtRecRead(); if (n >= 0) _mtSay(`기록 폴더에서 비행 ${n}개를 다시 읽었습니다.`); }
    else if (v === 'file') _mtPick('trend');
  }

  // ── 🖼 그림 저장 — 지금 탭을 PNG 로 → { name, w, h } · 못 만들면 null ──
  async function mtSnap() {
    const body = document.getElementById('mt-body'), w = _mtWin.el(); if (!body || !w || _mtRec.busy) return null;
    _mtRec.busy = true; _mtSay('🖼 그림을 만드는 중…');
    try {
      await libNeed('snap');
      const F = _mtF(), tab = MT_TABS.find(t => t[0] === _mt.tab) || ['', ''], perFlight = _mt.tab !== 'tr' && _mt.tab !== 'cf';
      const ac = (document.querySelector(`#gate-ac .gate-ac-btn[data-ac="${_mt.ac}"] b`) || {}).textContent || _mt.ac;
      const who = perFlight && F ? F.name : _mt.tab === 'tr' && _mt.trTail ? '기체 ' + _mt.trTail + ' · 저장한 비행' : ac;
      const made = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
      // 글씨 크기(mtFont)는 html2canvas 가 zoom 을 모르므로 — 복사본은 100% 로 펼치고(가로 W = 보이는 너비 ÷ 배율) 그만큼 크게 찍는다(보이는 그대로)
      const z = _mt.fz || 1, W = Math.max(360, Math.round(body.getBoundingClientRect().width / z));
      const cv = await html2canvas(body, {
        backgroundColor: '#070b10', scale: Math.min(2, Math.max(1, window.devicePixelRatio || 1)) * z, logging: false,
        scrollX: 0, scrollY: 0, windowWidth: innerWidth, windowHeight: Math.max(innerHeight, body.scrollHeight + 200),
        ignoreElements: el => !(el.contains(w) || w.contains(el) || (el.closest && el.closest('head'))),   // 정비 창 밖(앱 전체)은 복제하지 않는다
        onclone: (doc, el) => {
          const cw = doc.getElementById('mt-wrap');
          if (cw) { Object.assign(cw.style, { position: 'absolute', left: '0', top: '0', right: 'auto', bottom: 'auto', width: W + 'px', height: 'auto' }); cw.style.setProperty('--mt-z', '1'); }
          Object.assign(el.style, { overflow: 'visible', flex: 'none', height: 'auto', padding: '14px 16px' });
          // 누르는 단추(내보내기 · 지우기 · 확대 · 기록 폴더 줄)는 그림에서 뺀다
          el.querySelectorAll('[data-mt^="tr:"], [data-mt^="trdel:"], [data-mt^="z:"], [data-mt="csv"], [data-mt^="cf:"], [data-mt^="rec:"], [data-mt^="hr:"], [data-mt^="rp:"], .mt-rec').forEach(x => { x.style.display = 'none'; });
          const hd = doc.createElement('div'), h1 = doc.createElement('b'), h2 = doc.createElement('span');
          hd.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:4px 14px;padding:0 0 10px;margin:0 0 12px;border-bottom:1px solid #263646';
          h1.style.cssText = 'color:#ffb15a;font-size:16px'; h1.textContent = '🔧 HUMS 정비 분석 — ' + tab[1];
          h2.style.cssText = 'color:#9fb3c4;font-size:12px'; h2.textContent = `${who} · 만든 때 ${made}`;
          hd.append(h1, h2); el.insertBefore(hd, el.firstChild);
        },
      });
      const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
      if (!blob) throw new Error('그림을 만들지 못했습니다');
      const name = `HUMS_${_mtRecSafe(perFlight && F ? F.name : who)}_${_mtRecSafe(tab[1].replace(/^\S+\s/, ''))}.png`;
      appDownload(name, blob);
      _mtRec.last = new File([blob], name, { type: 'image/png' });
      _mtSay(`🖼 그림을 저장했습니다 — ${name} (${cv.width}×${cv.height})`);
      let share = false; try { share = !!(navigator.canShare && navigator.canShare({ files: [_mtRec.last] })); } catch (e) { _swallow(e); }
      const m = document.getElementById('mt-msg');
      if (share && m) { const s = document.createElement('button'); s.type = 'button'; s.className = 'mt-btn'; s.dataset.mt = 'share'; s.textContent = '📤 공유'; m.appendChild(s); }
      return { name, w: cv.width, h: cv.height, share };
    } catch (e) { _swallow(e); _mtSay('그림을 만들지 못했습니다 — ' + e.message, true); return null; }
    finally { _mtRec.busy = false; }
  }
  async function mtSnapShare() {
    const f = _mtRec.last; if (!f) return;
    try { await navigator.share({ title: f.name, files: [f] }); }
    catch (e) { if (!e || e.name !== 'AbortError') { _swallow(e); _mtSay('공유하지 못했습니다 — 저장한 그림 파일을 직접 보내세요.', true); } }
  }
  Object.assign(self, { MT_BK_FILE, _mtRec, _mtRecStamp, _mtRecSafe, mtRecInit, mtRecRead, mtRecSave, mtRecFiles, mtRecDel, mtRecBar, mtRecClick, mtSnap, mtSnapShare });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
