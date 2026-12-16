'use strict';
// ══ 🔧 MAINTENANCE — HUMS 정비 · 데이터 분석(화면) ══
// 시작 화면에서 기종을 고르고 🔧 MAINTENANCE 를 누르면(28b-hums.js maintOpen → mtShow) 시작 화면 위에 온 화면으로 뜬다 — 비행과 따로 돈다.
//   탭: 📋 개요 · 📈 시계열(채널 겹쳐 보기 · 끌어 확대 · 커서) · ⚠ 한계 · 초과(사건 · TQ 분할 · 시동 · 정지 · 고출력 시간) ·
//       🎯 비행 품질(접근 · 제자리 점수) · ⛽ 연료(구간별) · 📉 엔진 추세(💾 기록 저장한 비행들) · ⚙ 기준(한계 · 점수 기준)
//   💾 기록 저장(이 컴퓨터의 기록 폴더 · 파일) · 🖼 그림 저장(탭을 PNG 로) — 80c-maint-rec.js
//   계산은 80-maint.js. 시작 잠금 덮개(00-gate.js — 키를 붙잡는다)가 떠 있는 동안 키는 mtKey 만 받는다(Esc 닫기 · ←/→ · +/− · 새 호기 칸 Enter).
//   대화 상자(uiAlert 등)는 시작 화면 덮개 아래에 뜨므로 쓰지 않고 아래 알림 줄(mt-msg)에 적는다.
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  appStyleAdd('maint', String.raw`
#mt-wrap .mt-fday { display: flex; flex-wrap: wrap; gap: 4px 14px; align-items: baseline; margin: 0 0 10px; padding: 6px 12px; border: 1px solid #2f4a62; border-left: 4px solid #5ec8ff; border-radius: 6px; background: #0f1b26; color: #cfe6f5; }
#mt-wrap .mt-fday b { color: #fff; font-size: 1.08em; }
#mt-wrap .mt-cmpbar { display: flex; flex-wrap: wrap; gap: 6px 12px; align-items: center; margin: 0 0 8px; }
#mt-wrap .mt-cmp { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 10px; align-items: start; }
#mt-wrap .mt-cmp-p { min-width: 0; border: 1px solid #2f4a62; border-top: 3px solid #5ec8ff; border-radius: 8px; padding: 8px; }
#mt-wrap .mt-cmp-p[data-side="b"] { border-color: #5a4a2a; border-top-color: #ffb000; }
#mt-wrap .mt-cmp-h { font-size: 1.15em; margin: 0 0 6px; color: #cfe6f5; }
#mt-wrap .mt-cmp-p label:has(> select[data-mtsel="tail"]), #mt-wrap .mt-cmp-p label:has(> select[data-mtvt="tail"]) { display: none; }
#mt-wrap .mt-cmp-p .vt-grid { grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); }
@media (max-width: 900px) { #mt-wrap .mt-cmp { grid-template-columns: minmax(0, 1fr); } }
#mt-wrap { display: none; outline: none; position: fixed; inset: 0; z-index: 2147483200; flex-direction: column; background: #070b10; color: #dfe8f0;
  font: 13px/1.45 -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Noto Sans KR', sans-serif; }
#mt-wrap .mt-top { display: flex; flex-wrap: wrap; gap: 6px 8px; align-items: center; padding: 8px 12px; background: #0e1620; border-bottom: 1px solid #263646; }
#mt-wrap .mt-logo { color: #ffb15a; font-size: 15px; letter-spacing: 0.5px; margin-right: 4px; }
#mt-wrap .mt-sp { flex: 1; }
#mt-wrap button, #mt-wrap select, #mt-wrap input { font: inherit; color: inherit; }
#mt-wrap .mt-btn { padding: 6px 10px; border-radius: 6px; border: 1px solid #34495c; background: #152230; cursor: pointer; white-space: nowrap; }
#mt-wrap .mt-btn:hover { border-color: #ffb15a; }
#mt-wrap .mt-btn.on { border-color: #ffb15a; background: rgba(255,177,90,0.18); color: #fff; }
#mt-wrap .mt-btn.mt-x { border-color: #6a3a3a; color: #ffb0a8; }
#mt-wrap .mt-btn.mt-warn { border-color: #ff3a2a; color: #ffb3ab; }
#mt-wrap select { padding: 6px 8px; border-radius: 6px; border: 1px solid #34495c; background: #0b131b; max-width: 300px; }
#mt-wrap .mt-ac { display: flex; flex-wrap: wrap; gap: 4px; }
#mt-wrap .mt-ac .mt-btn { padding: 4px 8px; font-size: 12px; }
#mt-wrap .mt-ac .mt-btn.no { opacity: 0.55; }
#mt-wrap .mt-tlrow { padding: 5px 12px; background: #0b121a; }
#mt-wrap .mt-tlrow .mt-tlh { color: #ffb15a; font-weight: 700; margin-right: 2px; }
#mt-wrap .mt-tlrow .mt-btn i { font-style: normal; font-size: 10px; color: #9fb3c4; margin-left: 4px; }
#mt-wrap .mt-tlrow input { width: 150px; padding: 4px 7px; border-radius: 6px; border: 1px solid #34495c; background: #0b131b; }
#mt-wrap .mt-tabs { display: flex; gap: 2px; padding: 0 10px; background: #0e1620; border-bottom: 1px solid #263646; overflow-x: auto; flex: none; }
#mt-wrap .mt-tabs button { padding: 8px 12px; border: 1px solid transparent; border-bottom: 0; border-radius: 6px 6px 0 0; background: none; cursor: pointer; color: #9fb3c4; white-space: nowrap; }
#mt-wrap .mt-tabs button.on { background: #070b10; border-color: #263646; color: #ffd9a8; margin-bottom: -1px; }
#mt-wrap .mt-body { flex: 1; overflow: auto; padding: 12px; -webkit-overflow-scrolling: touch; }
#mt-wrap .mt-tabs, #mt-wrap .mt-body, #mt-wrap .mt-msg { zoom: var(--mt-z, 1); }
#mt-wrap .mt-fs { display: inline-flex; align-items: center; gap: 6px; }
#mt-wrap .mt-fs-g { display: inline-flex; border: 1px solid #34495c; border-radius: 6px; overflow: hidden; }
#mt-wrap .mt-fs-g button { padding: 6px 11px; border: 0; background: #152230; cursor: pointer; }
#mt-wrap .mt-fs-g button + button { border-left: 1px solid #34495c; }
#mt-wrap .mt-fs-g button:hover:not(:disabled) { background: #20364a; color: #fff; }
#mt-wrap .mt-fs-g button:disabled { opacity: 0.35; cursor: default; }
#mt-wrap .mt-fs-g .mt-fs-v { min-width: 56px; font-variant-numeric: tabular-nums; }
#mt-wrap .mt-msg { flex: none; min-height: 20px; padding: 3px 12px; font-size: 12px; color: #9fb3c4; background: #0e1620; border-top: 1px solid #263646; white-space: pre-wrap; }
#mt-wrap .mt-msg.err { color: #ff8a80; }
#mt-wrap .mt-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(270px, 1fr)); gap: 10px; }
#mt-wrap .mt-card { background: #0d151d; border: 1px solid #22313f; border-radius: 8px; padding: 10px 12px; min-width: 0; }
#mt-wrap .mt-card h3 { margin: 0 0 6px; font-size: 13px; color: #ffd9a8; font-weight: 600; }
#mt-wrap .mt-card.wide { grid-column: 1 / -1; }
#mt-wrap .mt-scroll { overflow-x: auto; }
#mt-wrap .mt-kv { display: grid; grid-template-columns: auto 1fr; gap: 2px 10px; }
#mt-wrap .mt-kv span { color: #8fa6b6; }
#mt-wrap .mt-big { font-size: 24px; font-weight: 700; line-height: 1.1; }
#mt-wrap .mt-exc { color: #ff6b5f; }
#mt-wrap .mt-cau { color: #ffd23a; }
#mt-wrap .mt-ok { color: #3cff6a; }
#mt-wrap .mt-dim { color: #8fa6b6; }
#mt-wrap table { border-collapse: collapse; width: 100%; font-size: 12.5px; }
#mt-wrap th, #mt-wrap td { padding: 4px 6px; border-bottom: 1px solid #1d2a36; text-align: left; vertical-align: top; }
#mt-wrap th { color: #8fa6b6; font-weight: 600; }
#mt-wrap table.mt-nw td, #mt-wrap table.mt-nw th { white-space: nowrap; }
#mt-wrap .n { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
#mt-wrap tr[data-mt] { cursor: pointer; }
#mt-wrap tr[data-mt]:hover td, #mt-wrap tr.sel td { background: #132130; }
#mt-wrap .mt-lv { display: inline-block; min-width: 34px; text-align: center; padding: 0 5px; border-radius: 4px; font-size: 11px; font-weight: 700; }
#mt-wrap .mt-lv.exc { background: #5a1410; color: #ffb3ab; border: 1px solid #ff3a2a; }
#mt-wrap .mt-lv.cau { background: #4a3a06; color: #ffe48a; border: 1px solid #ffd23a; }
#mt-wrap .mt-lv.ok { background: #0f3a1c; color: #b5ffc8; border: 1px solid #3aa76d; }
#mt-wrap .mt-note { color: #8fa6b6; font-size: 12px; margin-top: 6px; }
#mt-wrap canvas { display: block; width: 100%; touch-action: none; }
#mt-wrap .mt-tools { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-bottom: 8px; }
#mt-wrap .mt-tools .mt-btn { padding: 4px 9px; font-size: 12px; }
#mt-wrap .mt-read { font-size: 12px; color: #cfe0ee; min-height: 18px; font-variant-numeric: tabular-nums; margin-top: 4px; }
#mt-wrap .mt-drop { border: 2px dashed #34495c; border-radius: 10px; padding: 28px 16px; text-align: center; color: #9fb3c4; cursor: pointer; }
#mt-wrap .mt-drop b { display: block; font-size: 16px; color: #ffd9a8; margin-bottom: 6px; }
#mt-wrap .mt-drop:hover, #mt-wrap.mt-dragging .mt-drop { border-color: #ffb15a; color: #ffd9a8; }
#mt-wrap .mt-bar { display: flex; height: 16px; border-radius: 4px; overflow: hidden; background: #1d2a36; margin: 3px 0 8px; }
#mt-wrap .mt-bar i { display: block; height: 100%; }
#mt-wrap .mt-chip { display: inline-flex; gap: 4px; align-items: center; padding: 1px 7px; border-radius: 10px; border: 1px solid #34495c; font-size: 11px; margin: 1px 2px; white-space: nowrap; }
#mt-wrap .mt-sw { display: inline-block; width: 10px; height: 10px; border-radius: 2px; vertical-align: middle; margin-right: 4px; }
#mt-wrap .mt-sc { font-weight: 700; }
#mt-wrap input[type=number] { width: 90px; padding: 3px 6px; border-radius: 4px; border: 1px solid #34495c; background: #0b131b; text-align: right; }
#mt-wrap input.mt-chg { border-color: #ffb15a; color: #ffd9a8; }
@media (max-width: 640px) { #mt-wrap .mt-body { padding: 8px; } #mt-wrap .mt-grid { grid-template-columns: 1fr; } #mt-wrap select { max-width: 100%; flex: 1 1 100%; } }
`);

  const MT_TABS = [['ar', '📅 기록 조회'], ['hl', '🏥 기체 건강'], ['ov', '📋 개요'], ['hr', '⏱ 비행시간 관리'], ['ts', '📈 시계열'], ['ex', '⚠ 한계 · 초과'], ['q', '🎯 비행 품질'], ['tn', '🛟 훈련 · 해상'], ['ev', '🎓 평가 · 조종사'], ['fu', '⛽ 연료'], ['vb', '🌀 진동'], ['ep', '🔥 엔진 성능'], ['tr', '📉 엔진 추세'], ['vt', '📊 진동 추세'], ['an', '🔬 계통 분석'], ['ra', '🌀 로터 · 구동계'], ['hs', '🩺 HUMS 상태'], ['rp', '🗂 보고 · 자료'], ['cf', '⚙ 기준']];
  const MT_AC = { aw189: 'KUH-1CG 흰수리 HUMS(MFLIT)' };   // HUMS 형식을 읽는 기종(다른 기종은 준비 중)
  const MT_SRC = { FLM: '교범 FLM', PIP: 'PIP', FADEC: 'FADEC', SIM: '시뮬레이터 값', BAND: 'NR 띠', MY: '기본값' };
  const MT_C1 = '#4fc3f7', MT_C2 = '#ffb000';   // 1번 · 2번 엔진 색
  const MT_FLIGHTS_MAX = 12;
  const MT_NOF = new Set(['ar', 'hl', 'tr', 'vt', 'an', 'ra', 'cf', 'ev', 'rp']);   // (분석 강화 — hl 🏥 · an 🔬 · ra 🌀 · 80m · 80n · 80o)   // vt 📊 진동 추세 · 80l-maint-vtr.js   // 비행을 열지 않아도 보이는 탭(기록 조회 · 엔진 추세 · 기준 · 조종사별 기록 · 기간 요약 · 백업)
  const _mt = { ac: 'aw189', F: [], cur: -1, tab: 'ov', msg: '', err: false, win: null, ct: null, drag: null, raf: 0, clr: 0,
    lanes: new Set(['tq', 'tgt', 'ng', 'nr', 'split', 'ias', 'alt']), trTail: '', trBand: 60, hv: 0, fz: clamp(+lsGet('mtFont', 1) || 1, 0.7, 2) };
  // ── 호기(기체) 목록 — 기종마다 · 이 기기 localStorage mtFleet { 기종: { list: [이름 …], cur: 고른 이름 } } · 백업(80i)에 함께 ──
  //   HUMS 를 열면 위에서 고른 호기로 넣는다(파일의 IDENT 기체 표시는 F.ident 에 남긴다) — 비행 고르기 · 💾 모두 저장 · 엔진 추세 ·
  //   비행시간 관리 · 진동 추세 · 기간 요약이 그 호기 것만 본다. 목록에서 빼도 저장한 기록은 지우지 않는다(다시 넣으면 그대로 보인다).
  const MT_FLEET_KEY = 'mtFleet';
  const MT_FLEET_DEF = { aw189: [521, 522, 523, 524, 525, 526, 527, 528].map(n => 'KCG B' + n) };   // 해경 흰수리 B521 ~ B528(처음 값 · 더하고 뺄 수 있다)
  function mtFleet(ac = _mt.ac) {
    const all = lsJson(MT_FLEET_KEY, {}) || {}, e = all[ac];
    const list = e && Array.isArray(e.list) ? e.list.filter(t => typeof t === 'string' && t.trim()) : (MT_FLEET_DEF[ac] || []).slice();
    const ren = e && e.ren && typeof e.ren === 'object' ? e.ren : {};   // 바꾼 호기 이름 — 옛 이름 → 새 이름(mtTlRen · 80-maint mtTailFixer)
    return { list, cur: e && list.includes(e.cur) ? e.cur : list[0] || '', ren };
  }
  function _mtFleetPut(E, ac = _mt.ac) { const all = lsJson(MT_FLEET_KEY, {}) || {}; all[ac] = { list: E.list, cur: E.cur }; if (E.ren && Object.keys(E.ren).length) all[ac].ren = E.ren; lsSetJson(MT_FLEET_KEY, all); }
  const mtTl = () => mtFleet().cur;
  const _mtTlNorm = v => String(v || '').replace(/\s+/g, ' ').trim().toUpperCase().slice(0, 24);
  // 호기 고르기 — 그 호기의 마지막 열어 둔 비행으로 · 엔진 추세 · 기간 요약도 그 호기로
  function mtTlGo(t) {
    const E = mtFleet(); if (!E.list.includes(t)) return false;
    E.cur = t; _mtFleetPut(E);
    let i = -1; _mt.F.forEach((f, k) => { if (f.tail === t) i = k; });
    _mt.cur = i; _mt.win = null; _mt.ct = null; _mt.hv = 0; _mt.trTail = t;
    mtRpSet('tail', t);
    _mtRender(); return true;
  }
  function mtTlAdd(v) {
    const t = _mtTlNorm(v), E = mtFleet();
    if (!t) { _mtSay('더할 호기 이름을 적으세요 — 예: KCG B529', true); return false; }
    const same = E.list.find(x => x.toUpperCase() === t);
    if (same) { mtTlGo(same); _mtSay(`${same} 는 이미 목록에 있습니다 — 그 호기를 골랐습니다.`); return false; }
    E.list.push(t); E.cur = t; delete E.ren[t]; _mtFleetPut(E);   // 예전에 다른 이름으로 바꾼 이름을 다시 쓰면 — 그 이름의 새 기록은 옮기지 않는다
    mtTlGo(t); _mtSay(`호기 ${t} 를 더했습니다 — 이제 여는 HUMS 는 ${t} 로 들어갑니다.`); return true;
  }
  function mtTlDel(b) {
    const E = mtFleet(), t = E.cur; if (!t) return false;
    if (Date.now() - (_mt.tlDel || 0) > 4000) { _mt.tlDel = Date.now(); if (b) { b.textContent = `정말 ${t} 를 뺄까요? 한 번 더 누르세요`; b.classList.add('mt-warn'); } return false; }
    _mt.tlDel = 0; E.list = E.list.filter(x => x !== t); E.cur = E.list[0] || ''; _mtFleetPut(E);
    if (E.cur) mtTlGo(E.cur); else _mtRender();
    _mtSay(`${t} 를 호기 목록에서 뺐습니다 — 저장한 기록은 그대로입니다(같은 이름으로 다시 더하면 다시 보입니다).`); return true;
  }
  // ✏ 호기 이름 바꾸기(누적 관리) — 고른 호기를 새 이름으로: 호기 목록 · 열어 둔 비행 · 엔진 추세 · 비행시간 · 평가 ·
  //   이 기기 보관함 · 기록 폴더(허용된 곳 — 옛 호기 폴더에서 새 호기 폴더로 옮긴다)를 함께 바꾼다. 옛 이름은 mtFleet[기종].ren 에 남겨
  //   나중에 옛 이름으로 들어오는 기록(다른 기기 파일 · 백업 · 허용이 없던 기록 폴더)도 새 이름으로 받는다. 비행 id 는 그대로라 겹치지 않는다.
  async function mtTlRen(v, b) {
    const E = mtFleet(), a = E.cur, t = _mtTlNorm(v);
    if (!a) { _mtSay('이름을 바꿀 호기를 먼저 고르세요.', true); return false; }
    if (!t || t === a) { _mtSay(`${a} 의 새 이름을 호기 칸(＋ 추가 왼쪽)에 적고 ✏ 이름 바꾸기를 누르세요 — 예: KCG B529`, true); return false; }
    if (E.list.some(x => x !== a && x.toUpperCase() === t)) { _mtSay(`${t} 는 이미 호기 목록에 있습니다 — 다른 이름을 적으세요.`, true); return false; }
    if (Date.now() - (_mt.tlRen || 0) > 4000 || _mt.tlRenTo !== t) { _mt.tlRen = Date.now(); _mt.tlRenTo = t; if (b) { b.textContent = `${a} → ${t} — 한 번 더 누르세요`; b.classList.add('mt-warn'); } return false; }
    _mt.tlRen = 0; _mt.tlRenTo = '';
    const ren = { ...E.ren }; delete ren[t]; Object.keys(ren).forEach(k => { if (ren[k] === a) ren[k] = t; }); ren[a] = t;
    E.list = E.list.map(x => x === a ? t : x); E.cur = t; E.ren = ren; _mtFleetPut(E);
    const rn = n => typeof n === 'string' && n.startsWith(a + ' ') ? t + n.slice(a.length) : n;
    let nO = 0; _mt.F.forEach(F => { if (F.tail !== a) return; F.tail = t; F.name = rn(F.name); if (F.sum) F.sum = { ...F.sum, tail: t }; nO++; });
    const nT = mtTrendRetail();
    const H = lsJson(MT_HR_KEY, {}) || {}; let nH = 0;
    if (H[a]) { const o = H[a], n = H[t]; H[t] = n ? { ...n, ...o, done: [...new Set([...(n.done || []), ...(o.done || [])])] } : o; delete H[a]; lsSetJson(MT_HR_KEY, H); appHookRun('mtHours', t); nH = 1; }
    const EV = mtEvalAll(); let nE = 0; Object.values(EV).forEach(r => { if (r && r.tail === a) { r.tail = t; nE++; } }); if (nE) lsSetJson(MG_EVAL_KEY, EV);
    let nS = 0, nD = 0; try { nS = await mtStoreRetail(); } catch (e) { _swallow(e); }
    try { nD = await mtRecRetail(); } catch (e) { _swallow(e); }
    _mt.trTail = t; mtRpSet('tail', t); _mtRender();
    _mtSay(`✏ 호기 ${a} → ${t} 로 바꿨습니다 — 엔진 추세 ${nT} · 이 기기 보관함 ${nS}${nD ? ` · 기록 폴더 ${nD}` : ''} · 열어 둔 비행 ${nO}${nH ? ' · 비행시간 누계' : ''}${nE ? ` · 평가 ${nE}` : ''} 를 새 이름으로 옮겼습니다.` +
      (_mtRec.dir && _mtRec.perm !== 'granted' ? ' 기록 폴더는 허용이 없어 다음에 폴더를 열 때 옮깁니다.' : ''));
    return true;
  }
  function _mtTlHtml() {
    const { list, cur } = mtFleet(), saved = mtTrendAll(), nS = t => saved.filter(x => x.tail === t).length, nO = t => _mt.F.filter(f => f.tail === t).length;
    return `<div class="mt-top mt-tlrow" role="group" aria-label="호기"><span class="mt-tlh">호기</span>
      <span class="mt-ac">${list.length ? list.map(t => { const a = nO(t), n = nS(t);
        return `<button type="button" class="mt-btn ${t === cur ? 'on' : ''}" data-mt="tl:${escHtml(t)}" title="${escHtml(t)} — 열어 둔 비행 ${a} · 저장한 비행 ${n}">${escHtml(t)}${a || n ? `<i>${a ? '▶' + a + ' ' : ''}${n ? '✓' + n : ''}</i>` : ''}</button>`; }).join('')
        : '<span class="mt-dim">호기가 없습니다 — 오른쪽에 이름을 적어 더하세요</span>'}</span>
      <span class="mt-sp"></span>
      <input type="text" data-mtin="tl" maxlength="24" placeholder="새 호기 — 예: KCG B529" aria-label="새 호기 이름">
      <button type="button" class="mt-btn" data-mt="tl+" title="적은 이름을 이 기종의 호기 목록에 더합니다">＋ 추가</button>
      ${cur ? `<button type="button" class="mt-btn" data-mt="tl~" title="고른 호기(${escHtml(cur)})를 왼쪽 칸에 적은 이름으로 바꿉니다 — 쌓인 추세 · 비행시간 · 보관함 기록도 함께 옮깁니다">✏ 이름 바꾸기</button>` : ''}
      ${cur ? `<button type="button" class="mt-btn mt-x" data-mt="tl-" title="고른 호기를 목록에서 뺍니다(저장한 기록은 지우지 않음)">− ${escHtml(cur)} 빼기</button>` : ''}</div>`;
  }
  const _mtWin = appModal('mt-wrap', { attr: 'mt', backdrop: false, init: _mtInit, onClick: (k, b) => { _mtClick(k, b); mtBkSoon(); }, onOpen: w => { _mtRender(); w.focus(); } });   // 열면 글쇠 초점을 창으로(뒤의 처음 화면 단추가 Enter · 빈칸을 받지 않게)

  // ── 열기 · 닫기 · 키 ──
  function mtShow(ac) { _mt.ac = ac || 'aw189'; _mt.trTail = mtTl(); _mtWin.open(); mtStoreInit(); mtRecInit(); mtSyncStart(); return true; }   // 이 기기 보관함 · 기록 폴더 · 🌐 비행시간 웹 남기기를 다시 잇는다(80j · 80c · 80k)
  function mtClose() { _mt.drag = null; _mtWin.close(); }
  function mtKey(e) {
    if (e.type !== 'keydown') return;
    if (e.key === 'Escape') { e.preventDefault(); if (_mt.drag) { _mt.drag = null; _mtDraw(); } else mtClose(); return; }
    if (e.key === 'Enter' && e.target && e.target.dataset && e.target.dataset.mtin === 'tl') { e.preventDefault(); mtTlAdd(e.target.value); mtBkSoon(); return; }   // 새 호기 칸(덮개가 키를 붙잡으므로 여기서)
    if (appKeyTyping(e) || (e.target && e.target.tagName === 'SELECT') || _mt.tab !== 'ts' || !_mtF()) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); _mtPan(e.key === 'ArrowLeft' ? -0.25 : 0.25); }
    else if (e.key === '+' || e.key === '=') _mtZoom(0.5);
    else if (e.key === '-' || e.key === '_') _mtZoom(2);
  }
  function _mtSay(msg, err = false) { _mt.msg = msg; _mt.err = err; const m = document.getElementById('mt-msg'); if (m) { m.textContent = msg; m.classList.toggle('err', err); } }
  const _mtF = () => _mt.F[_mt.cur] || null;
  const _mtHms = (F, t) => new Date(t + (F.H.tz ?? 9) * 3600e3).toISOString().slice(11, 19);
  const _mtMs = s => { s = Math.round(s); return s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const _mtR = (v, d = 0) => Number.isFinite(v) ? v.toFixed(d) : '—';
  const _mtLvHtml = lv => `<span class="mt-lv ${lv}">${{ exc: '초과', cau: '주의', ok: '정상' }[lv]}</span>`;
  const _mtScHtml = s => s == null ? '—' : `<span class="mt-sc ${s >= 85 ? 'mt-ok' : s >= 70 ? 'mt-cau' : 'mt-exc'}">${s}</span>`;

  // ── 파일 ──
  // kind: 'hums' 파일 · 'dir' 📁 폴더(하위 폴더까지 — 연도 · 날짜별로 모아 둔 HUMS 폴더를 한 번에) · 그 밖 기록 파일(json)
  function _mtPick(kind = 'hums') {
    const w = _mtWin.el(), inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; if (kind !== 'hums' && kind !== 'dir') inp.accept = '.json,application/json'; inp.style.display = 'none';
    if (kind === 'dir') { if (!_mtDirOk()) { _mtSay('이 브라우저는 폴더 고르기를 지원하지 않습니다 — 📂 HUMS 열기로 파일을 고르거나, 폴더를 이 창에 끌어 놓으세요.', true); return; } inp.webkitdirectory = true; }
    w.appendChild(inp);
    inp.onchange = () => { const f = Array.from(inp.files); inp.remove(); if (!f.length) return; if (kind === 'dir') _mtLoadDir(f); else if (kind === 'hums') _mtLoad(f, { ask: true }); else mtRecFiles(f); };
    inp.addEventListener('cancel', () => inp.remove());
    inp.click();
  }
  // ask: 사람이 고른 파일(📂 HUMS 열기 · 끌어 놓기) — 🔒 기록 비밀번호를 먼저 묻는다(80k · 지울 때 그 비밀번호가 필요) · 그만두면 보기만 하고 저장하지 않는다
  //   안 주면(검사 · 다른 길) 이 기기 비밀번호로 잠가 저장한다
  //   batch: 📁 폴더를 묶음씩 읽을 때(_mtLoadDir) — { lock: 먼저 물은 비밀번호, ow: 덮어쓰기 답(한 번 묻고 모두에), n: 센 것 } · 알림은 _mtLoadDir 가
  const _mtDirOk = () => 'webkitdirectory' in HTMLInputElement.prototype && !/iPad|iPhone|iPod/.test(navigator.userAgent);
  async function _mtLoad(files, { ask = false, batch = null } = {}) {
    if (!MT_AC[_mt.ac]) { _mtSay('이 기종의 HUMS 형식은 아직 준비 중입니다 — KUH-1CG 흰수리를 고르세요.', true); return 0; }
    const lock = batch ? batch.lock : ask ? await mtPwAsk('저장') : undefined, save = !ask || !!lock;
    if (!batch) _mtSay('HUMS 를 읽는 중…');
    let R; try { R = await mtReadFiles(files); } catch (e) { _swallow(e); if (batch) { batch.n.bad.push(e.message); return 0; } _mtSay('HUMS 를 읽지 못했습니다 — ' + e.message, true); return 0; }
    if (batch) batch.n.bad.push(...R.bad);
    if (!R.flights.length) { if (!batch) _mtSay(R.err || 'HUMS 에서 비행을 찾지 못했습니다.', true); return 0; }
    const tl = mtTl();
    R.flights.forEach(F => { F.ident = F.tail; if (tl) { F.tail = tl; if (F.name.startsWith(F.ident)) F.name = tl + F.name.slice(F.ident.length); } });   // 고른 호기로 넣는다(파일의 IDENT 표시는 F.ident)
    // 누적 관리 — 이미 저장한 비행이면 덮어쓸지 묻는다(사람이 고른 파일만) — 건너뛰면 저장한 기록을 그대로 두고 그 호기 이름으로 연다
    const skip = new Set();
    if (ask && save) {
      try { await mtStoreInit(); } catch (e) { _swallow(e); }
      const had = new Map(mtStoreList().map(m => [m.id, m])), dup = R.flights.filter(F => had.has(F.id));
      if (dup.length && batch && batch.ow.v !== undefined) { if (!batch.ow.v) dup.forEach(F => { const m = had.get(F.id), t = m.sum.tail; skip.add(F.id); if (t && t !== F.tail) { if (F.name.startsWith(F.tail + ' ')) F.name = t + F.name.slice(F.tail.length); F.tail = t; } }); }
      else if (dup.length) {
        const other = [...new Set(dup.map(F => had.get(F.id).sum.tail).filter(t => t !== tl))];
        const ow = await uiConfirm(`📂 이미 저장한 비행이 ${dup.length}개 있습니다 — ${dup.slice(0, 4).map(F => F.name.slice(F.tail.length + 1)).join(' · ')}${dup.length > 4 ? ' …' : ''}` +
          (other.length ? `\n⚠ 저장된 호기: ${other.join(' · ')} — 지금 고른 호기는 ${tl || '(없음)'} 입니다.` : '') +
          `\n\n덮어쓰기 — 지금 고른 호기 · 지금 기준으로 다시 저장합니다(같은 비행이라 겹쳐 쌓이지 않습니다).\n건너뛰기 — 저장한 기록을 그대로 두고 저장한 대로 엽니다.` +
          (batch ? '\n\n📁 폴더의 나머지 비행에도 같은 답을 씁니다.' : ''),
          { okText: '덮어쓰기', cancelText: '건너뛰기' });
        if (batch) batch.ow.v = !!ow;
        if (!ow) dup.forEach(F => { const m = had.get(F.id), t = m.sum.tail; skip.add(F.id); if (t && t !== F.tail) { if (F.name.startsWith(F.tail + ' ')) F.name = t + F.name.slice(F.tail.length); F.tail = t; } });
      }
    }
    R.flights.forEach(F => { F.A = mtAnalyze(F.H); F.sum = mtSummary(F, F.A); });
    _mtAdd(R.flights);
    // 저절로 저장 — 이 기기 보관함(늘) · 허용된 기록 폴더 · 엔진 추세(80j mtStoreSave) — 📅 기록 조회에서 날짜별로 다시 연다
    const put = R.flights.filter(F => !skip.has(F.id));
    let sv = { idb: false, dir: undefined, err: save ? '' : '🔒 기록 비밀번호를 넣지 않음' };
    if (save && put.length) try { sv = await mtStoreSave(put, { lock }); } catch (e) { _swallow(e); sv.err = e.message; }
    if (batch) { const n = batch.n; n.f += R.flights.length; n.skip += skip.size; n.put += put.length; if (put.length && !mtStoreWhere(sv)) n.fail += put.length; n.sv = sv; return R.flights.length; }
    _mtRender();
    const e = _mtF().A.ev, nx = e.filter(x => x.lv === 'exc').length, nv = R.flights.reduce((s, f) => s + (f.V ? f.V.n : 0), 0), at = mtStoreWhere(sv);
    _mtSay(`${tl ? `호기 ${tl} — ` : ''}${R.flights.length}개 비행을 읽었습니다(${R.flights.map(f => f.name).join(' · ')}) — 초과 ${nx} · 주의 ${e.length - nx}${nv ? ` · 🌀 진동 자료 ${nv}건` : ''} — ${skip.size ? `이미 저장한 ${skip.size}개는 그대로 두었습니다 — ` : ''}${!put.length && skip.size ? '' : at ? `💾 ${at}에 날짜별로 저장했습니다(📅 기록 조회 · 📉 엔진 추세)` : `⚠ 저장하지 못했습니다${sv.err ? '(' + sv.err + ')' : ''} — 💾 기록 저장을 누르세요`}${R.bad.length ? '\n못 읽음: ' + R.bad.join(' · ') : ''}`, !at && put.length > 0);
    return R.flights.length;
  }
  // 📁 폴더 통째로(하위 폴더까지) — 폴더(HUMS 내려받기 하나) · zip 마다 한 묶음으로 나눠 MT_DIR_STEP 묶음씩 차례로 읽고 저장한다
  //   (한 해치를 한꺼번에 메모리에 올리지 않게) · 비밀번호는 한 번 · 이미 저장한 비행은 한 번 묻고 모두에 같은 답 · 끝나면 마지막 묶음의 비행이 열려 있다
  const MT_DIR_STEP = 8;
  async function _mtLoadDir(files) {
    if (!MT_AC[_mt.ac]) { _mtSay('이 기종의 HUMS 형식은 아직 준비 중입니다 — KUH-1CG 흰수리를 고르세요.', true); return 0; }
    const U = humsUnits(files);
    if (!U.length) { _mtSay('고른 폴더(하위 폴더 포함)에서 HUMS 파일(MFLIT.HSD · zip)을 찾지 못했습니다.', true); return 0; }
    const lock = await mtPwAsk('저장'), batch = { lock, ow: {}, n: { f: 0, skip: 0, put: 0, fail: 0, bad: [], sv: null } }, n = batch.n;
    for (let i = 0; i < U.length; i += MT_DIR_STEP) {
      _mtSay(`📁 폴더를 읽는 중 — HUMS 묶음 ${Math.min(i + MT_DIR_STEP, U.length)}/${U.length} · 비행 ${n.f}개`);
      await _mtLoad(U.slice(i, i + MT_DIR_STEP).flat(), { ask: true, batch });
    }
    _mtRender();
    if (!n.f) { _mtSay(`📁 HUMS 묶음 ${U.length}개에서 비행을 찾지 못했습니다.${n.bad.length ? '\n' + n.bad.slice(0, 5).join('\n') : ''}`, true); return 0; }
    const tl = mtTl(), at = lock ? mtStoreWhere(n.sv || {}) : '';
    _mtSay(`📁 ${tl ? `호기 ${tl} — ` : ''}폴더에서 HUMS 묶음 ${U.length}개 · 비행 ${n.f}개를 읽었습니다` +
      (n.skip ? ` — 이미 저장한 ${n.skip}개는 그대로 두었습니다` : '') +
      (!lock ? ' — 🔒 기록 비밀번호를 넣지 않아 저장하지 않았습니다(보기만)' : n.put ? (n.fail ? ` — ⚠ ${n.fail}개를 저장하지 못했습니다` : ` — 💾 ${n.put}개를 ${at || '이 기기 보관함'}에 날짜별로 저장했습니다(📅 기록 조회 · 📉 엔진 추세)`) : '') +
      (n.bad.length ? `\n못 읽음 ${n.bad.length}: ` + n.bad.slice(0, 5).join(' · ') + (n.bad.length > 5 ? ' …' : '') : ''), !!(n.fail || (!lock && n.f)));
    return n.f;
  }
  // 비행들을 열어 둔 목록에 넣고(같은 비행은 새 것으로) 마지막 것을 고른다 — HUMS 열기 · 📅 기록 조회(80j)
  function _mtAdd(Fs) {
    Fs.forEach(F => { const i = _mt.F.findIndex(x => x.id === F.id); if (i >= 0) _mt.F[i] = F; else _mt.F.push(F); });
    _mt.F.sort((a, b) => a.H.pts[0].t - b.H.pts[0].t);
    // 넘치면 이번에 넣은 것이 아닌 오래된 비행부터 뺀다(📅 지난 날을 '이 날 모두 열기' 하면 새로 연 비행이 빠져 빈 화면이 되던 것)
    const keep = new Set(Fs.map(F => F.id));
    while (_mt.F.length > MT_FLIGHTS_MAX) { const k = _mt.F.findIndex(x => !keep.has(x.id)); _mt.F.splice(k >= 0 ? k : 0, 1); }
    _mt.cur = _mt.F.findIndex(x => x.id === Fs[Fs.length - 1].id); _mt.win = null; _mt.ct = null; _mt.hv = 0;
    if (_mt.tab === 'cf' || _mt.tab === 'ar') _mt.tab = 'ov';
    _mtRender();
  }
  // 기준을 바꾸면 다시 분석 — 저장한 비행의 요약도 새 값으로(기록 파일은 다시 💾 기록 저장할 때 바뀐다)
  function _mtReanalyze() {
    const ids = new Set(mtTrendAll().map(s => s.id));
    _mt.F.forEach(F => { F.A = mtAnalyze(F.H); F._ff = undefined; F.sum = mtSummary(F, F.A); });   // _ff(80f PERF 대비)는 A 로 셈한다
    const up = _mt.F.filter(F => ids.has(F.id)).map(F => F.sum); if (up.length) mtTrendPutAll(up);
  }

  // ── 그리기 틀 ──
  function _mtRender() {
    const w = _mtWin.el(), ok = !!MT_AC[_mt.ac], F = _mtF(), ids = new Set(mtTrendAll().map(s => s.id)), tl = mtTl(), mine = f => !tl || f.tail === tl,
      un = _mt.F.filter(f => mine(f) && !ids.has(f.id)).length, nMine = _mt.F.filter(mine).length;
    const acs = [...document.querySelectorAll('#gate-ac .gate-ac-btn')].map(b => [b.dataset.ac, (b.querySelector('b') || b).textContent.trim()]);
    w.innerHTML = `<div class="mt-top"><b class="mt-logo">🔧 MAINTENANCE</b>
      <span class="mt-ac">${(acs.length ? acs : [['aw189', 'KUH-1CG']]).map(([k, n]) => `<button type="button" class="mt-btn ${k === _mt.ac ? 'on' : ''} ${MT_AC[k] ? '' : 'no'}" data-mt="ac:${k}" title="${MT_AC[k] ? escHtml(MT_AC[k]) : '이 기종의 HUMS 형식은 준비 중'}">${escHtml(n)}</button>`).join('')}</span>
      <span class="mt-sp"></span>
      ${ok && nMine ? `<select data-mtsel="f" aria-label="비행 고르기">${_mt.F.map((f, i) => mine(f) ? `<option value="${i}" ${i === _mt.cur ? 'selected' : ''}>${ids.has(f.id) ? '✓ ' : ''}${escHtml(f.name)}</option>` : '').join('')}</select>` : ''}
      ${ok && F ? (ids.has(F.id) ? '<button type="button" class="mt-btn mt-done" data-mt="save" title="이 비행은 기록했습니다 — 누르면 다시 저장(덮어쓰기)">✓ 기록됨</button>'
          : '<button type="button" class="mt-btn mt-hot" data-mt="save" title="확인한 이 비행의 요약을 이 컴퓨터에 남기고 엔진 추세에 넣습니다">💾 기록 저장</button>') : ''}
      ${ok && un >= 2 ? `<button type="button" class="mt-btn" data-mt="saveall" title="열어 둔 비행 가운데 아직 기록하지 않은 ${un}개를 모두 저장">💾 모두 ${un}</button>` : ''}
      ${ok && F ? '<button type="button" class="mt-btn" data-mt="rp:print" title="이 비행을 A4 한 장 보고서로(🖨 인쇄 / PDF 저장)">🖨 보고서</button>' : ''}
      ${ok && (F || MT_NOF.has(_mt.tab)) ? '<button type="button" class="mt-btn" data-mt="snap" title="지금 탭을 그림(PNG)으로 저장 — 공유용">🖼 그림 저장</button>' : ''}
      ${ok ? '<button type="button" class="mt-btn" data-mt="open">📂 HUMS 열기</button><button type="button" class="mt-btn" data-mt="opendir" title="연도 · 날짜별로 모아 둔 HUMS 폴더를 골라 그 아래 하위 폴더의 HUMS 까지 모두 읽습니다">📁 폴더 열기</button>' : ''}
      <span class="mt-fs" role="group" aria-label="글씨 크기"><span class="mt-dim">글씨</span><span class="mt-fs-g"><button type="button" data-mt="fs:-" title="글씨 작게" aria-label="글씨 작게">−</button><button type="button" class="mt-fs-v" data-mt="fs:0" title="글씨 크기 — 누르면 100%">100%</button><button type="button" data-mt="fs:+" title="글씨 크게" aria-label="글씨 크게">＋</button></span></span>
      <button type="button" class="mt-btn mt-x" data-mt="x" title="닫고 시작 화면으로(Esc)">✕ 처음 화면</button></div>
    ${_mtTlHtml()}
    <div class="mt-tabs" role="tablist">${MT_TABS.map(([k, l]) => `<button type="button" role="tab" class="${k === _mt.tab ? 'on' : ''}" data-mt="tab:${k}" aria-selected="${k === _mt.tab}">${l}</button>`).join('')}</div>
    <div class="mt-body" id="mt-body"></div><div class="mt-msg ${_mt.err ? 'err' : ''}" id="mt-msg"></div>`;
    document.getElementById('mt-msg').textContent = _mt.msg;
    _mtFzSet();
    _mtBody();
  }
  function _mtBody() {
    const b = document.getElementById('mt-body'); if (!b) return;
    if (!MT_AC[_mt.ac]) {
      b.innerHTML = `<div class="mt-card"><h3>준비 중</h3>이 기종의 HUMS(비행 자료 기록) 형식은 아직 읽지 못합니다.
      지금은 <b>KUH-1CG 흰수리</b>의 HUMS(MFLIT.HSD)만 분석합니다 — 위에서 KUH-1CG 를 고르세요.
      <div class="mt-note">다른 기종의 자료 형식(파일 · 항목 설명서나 샘플)을 주시면 같은 분석을 붙일 수 있습니다.</div></div>`;
      return;
    }
    const F = _mtF();
    if (!F && !MT_NOF.has(_mt.tab)) { b.innerHTML = mtArDropHtml() + _mtDropHtml(); return; }   // 저장한 비행이 있으면 위에 📅(80j)
    if (_mt.cmp && MT_CMP.has(_mt.tab)) { _mtCmpBody(b, F); return; }
    b.innerHTML = (F && (!MT_NOF.has(_mt.tab) || _mt.tab === 'ev') ? _mtDayHtml(F) : '') + (MT_CMP.has(_mt.tab) ? _mtCmpBarHtml() : '') + MT_PAGE[_mt.tab].html(F);
    _mtDraw();
  }
  // ── ⇆ 2분할 비교 — 추세 탭(📉 엔진 · 📊 진동)을 좌우로 나눠 두 호기를 나란히 ──
  //   탭 그리기는 _mt.trTail(호기)을 읽으므로 쪽마다 잠깐 바꿔 그린다(_mtWithTail) · 같은 id 가 둘이 되지 않게 쪽 머리(a~ · b~)를 붙이고
  //   그릴 때만 그 쪽 것을 떼어 그린다 · 세로 눈금은 두 쪽 값을 모아 같게(_mt.cmpY — 엔진 추세 · 진동 추세는 80l 이 스스로)
  const MT_CMP = new Set(['tr', 'vt']);
  function _mtCmpTails() { const T = new Set(mtFleet().list); mtTrendAll().forEach(x => { if (x.tail) T.add(x.tail); }); return [...T]; }
  function _mtWithTail(t, fn) { const a = _mt.trTail, bd = _mt.trBand; _mt.trTail = t; try { return fn(); } finally { _mt.trTail = a; if (t !== a) _mt.trBand = bd; } }
  function _mtCmpBarHtml() {
    if (!_mt.cmp) return '<div class="mt-cmpbar"><button type="button" class="mt-btn" data-mt="cmp:on" title="화면을 좌우로 나눠 두 호기의 추세를 나란히 봅니다">⇆ 2분할 — 두 호기 비교</button></div>';
    const T = _mtCmpTails(), opt = v => T.map(t => `<option ${t === v ? 'selected' : ''}>${escHtml(t)}</option>`).join('');
    return `<div class="mt-cmpbar"><b>⇆ 2분할 비교</b><label>◀ 왼쪽 <select data-mtcmp="a">${opt(_mt.cmpPair[0])}</select></label><label>오른쪽 ▶ <select data-mtcmp="b">${opt(_mt.cmpPair[1])}</select></label>
      <span class="mt-dim">두 쪽은 같은 세로 눈금 · 고른 센서 · 항목 · 체제 · 기간도 함께 바뀝니다</span><span class="mt-sp"></span><button type="button" class="mt-btn" data-mt="cmp:off">✕ 2분할 끝내기</button></div>`;
  }
  function _mtCmpBody(b, F) {
    const pg = MT_PAGE[_mt.tab], T = _mtCmpTails(), has = t => mtTrendAll().some(x => x.tail === t);
    const A = T.includes(_mt.trTail) ? _mt.trTail : mtTl();
    if (!T.includes(_mt.cmpTail) || _mt.cmpTail === A) _mt.cmpTail = T.find(t => t !== A && has(t)) || T.find(t => t !== A) || A;
    _mt.trTail = A; _mt.cmpPair = [A, _mt.cmpTail];
    const side = (k, t) => `<div class="mt-cmp-p" data-side="${k}"><div class="mt-cmp-h">${k === 'a' ? '◀' : '▶'} <b>${escHtml(t)}</b></div>${_mtWithTail(t, () => pg.html(F))}</div>`;
    b.innerHTML = _mtCmpBarHtml() + `<div class="mt-cmp">${side('a', A)}${side('b', _mt.cmpTail)}</div>`;
    ['a', 'b'].forEach(k => b.querySelectorAll(`.mt-cmp-p[data-side="${k}"] [id]`).forEach(e => { e.id = k + '~' + e.id; }));
    _mtDraw();
  }
  function _mtCmpDraw(pg, F) {
    const b = document.getElementById('mt-body'); if (!b) return;
    _mt.cmpY = {};
    if (_mt.tab === 'tr') {   // 엔진 추세 — 칸마다 두 호기 값의 범위를 모은다
      const L = mtLim();
      _mt.cmpPair.forEach(t => _mtWithTail(t, () => { const { rows } = _mtTrSel(), bd = _mt.trBand;
        MT_TR.forEach(([k, , , f]) => rows.forEach(r => f(r, bd, L).forEach(x => { if (Number.isFinite(x)) { const y = _mt.cmpY[k] || (_mt.cmpY[k] = [x, x]); y[0] = Math.min(y[0], x); y[1] = Math.max(y[1], x); } }))); }));
    }
    try {
      ['a', 'b'].forEach((k, i) => {
        const pre = k + '~', els = [...b.querySelectorAll(`.mt-cmp-p[data-side="${k}"] [id]`)].filter(e => e.id.startsWith(pre));
        els.forEach(e => { e.id = e.id.slice(pre.length); });
        try { _mtWithTail(_mt.cmpPair[i], () => pg.draw(F)); } finally { els.forEach(e => { e.id = pre + e.id; }); }
      });
    } finally { _mt.cmpY = null; }
  }
  // 비행마다 보는 탭 위에 고른 비행의 날짜 — 엔진 추세 · 기록 조회처럼 여러 비행을 모아 보는 탭에는 두지 않는다
  function _mtDayHtml(F) {
    const P = F.H.pts, t0 = P[0].t, t1 = P[P.length - 1].t, hm = t => new Date(t + 9 * 3600e3).toISOString().slice(11, 16);
    const day = F.day || new Date(t0 + 9 * 3600e3).toISOString().slice(0, 10), wd = '일월화수목금토'[new Date(day + 'T00:00:00Z').getUTCDay()];
    const same = _mt.F.filter(f => f.day === F.day && f.tail === F.tail), k = same.indexOf(F) + 1, min = Math.round((t1 - t0) / 60000);
    return `<div class="mt-fday">📅 <b>${escHtml(day)} (${wd})</b><span>${hm(t0)} ~ ${hm(t1)} KST · ${min}분</span><span>${escHtml(F.tail || '')}</span>${F.H.session != null ? `<span>세션 #${escHtml(String(F.H.session))}</span>` : ''}${same.length > 1 ? `<span class="mt-dim">이 날 열어 둔 비행 ${k}/${same.length}</span>` : ''}</div>`;
  }
  function _mtDraw() {
    const pg = MT_PAGE[_mt.tab], F = _mtF(); if (!pg || !pg.draw || !_mtWin.isOpen()) return;
    if (_mt.cmp && MT_CMP.has(_mt.tab) && _mt.cmpPair && document.querySelector('#mt-body .mt-cmp')) _mtCmpDraw(pg, F); else pg.draw(F);   // ⇆ 2분할
  }
  function _mtDropHtml() {
    return `<div class="mt-drop" data-mt="open"><b>📂 HUMS 자료를 여세요</b>
      HUMS 폴더를 묶은 <b style="display:inline;font-size:inherit">zip</b>, 또는 <b style="display:inline;font-size:inherit">MFLIT.HSD</b>(+ INDEX.INX · IDENT.HSD)를 여기에 끌어 놓거나 눌러 고릅니다.<br>
      여러 비행(zip 여러 개)을 함께 고르면 모두 읽고, 한 MFLIT 에 비행이 여럿이면 나눠 읽습니다.<br>
      연도 · 날짜별 폴더에 모아 두었다면 <b style="display:inline;font-size:inherit">📁 폴더 열기</b>(또는 폴더를 끌어 놓기)로 그 아래 하위 폴더의 HUMS 까지 한 번에 읽습니다.</div>
    ${_mtDirOk() ? '<div style="text-align:center;margin-top:8px"><button type="button" class="mt-btn" data-mt="opendir">📁 HUMS 폴더 열기(하위 폴더까지)</button></div>' : ''}
    <div class="mt-grid" style="margin-top:12px">
      <div class="mt-card"><h3>⚠ 한계 · 초과</h3>엔진마다 TQ(MGB 연속 · 5분 출력 · 70kt) · 한 엔진 출력 · 두 엔진 합 · TOT(T45) · NG · NP · NR 넘은 구간을 초과 · 주의로 표시합니다. TQ1 · TQ2 분할 그래프 · 시동 최고 TOT · 정지 전 식힘 · 고출력 사용 시간.</div>
      <div class="mt-card"><h3>🎯 비행 품질</h3>착륙 · 제자리 진입마다 접근 안정(강하율 · 경사 · 속도 · 토크 변화 · 접지) 점수, 제자리마다 위치 · 고도 · 토크 흔들림 점수 — 교관 평가용.</div>
      <div class="mt-card"><h3>⛽ 연료</h3>지상 · 제자리 · 상승 · 순항 · 체공(저속) · 강하 구간마다 시간 · 엔진별 연료 · 평균 pph · lb/NM.</div>
      <div class="mt-card"><h3>🌀 진동</h3>주로터(1R · 4R · 블레이드 트랙) · 꼬리로터(1T) · 꼬리 구동축 행어 · IGB · TGB · MGB 기어 · 엔진 — 진동 센서 24개의 이 비행 값과 저장 비행 추세, 평소보다 튄 이상 진동(HUMS 폴더 zip 을 열면 함께 읽는다).</div>
      <div class="mt-card"><h3>📉 엔진 추세</h3>비행마다 같은 토크 띠의 TOT · NG · 연료 흐름 · 두 엔진 TOT 차 · 시동 값을 쌓아 여러 비행에 걸친 변화를 봅니다.</div>
    </div>
    <div class="mt-note">자료는 이 기기 안에서만 읽고 어디로도 보내지 않습니다. 연 비행은 저절로 이 기기 보관함(골라 둔 기록 폴더에도)에 호기 · 날짜별로 저장되고
      📉 엔진 추세에 들어갑니다 — 다음에 들어와도 📅 기록 조회에서 날짜로 찾아 다시 엽니다. 🖼 그림 저장은 지금 탭을 PNG 로 남깁니다(공유용).
      한계 숫자와 출처는 ⚙ 기준 탭에 있습니다 — 비행 품질 기준은 교범 값이 아닌 기본값이라 바꿀 수 있습니다.</div>`;
  }

  // ── 누름 ──
  function _mtClick(k, b) {
    if (k === 'open') { _mtPick('hums'); return; }
    if (k === 'opendir') { _mtPick('dir'); return; }
    if (k === 'save') { mtRecSave([_mtF()]); return; }
    if (k === 'saveall') { const ids = new Set(mtTrendAll().map(s => s.id)), tl = mtTl(); mtRecSave(_mt.F.filter(f => (!tl || f.tail === tl) && !ids.has(f.id))); return; }
    if (k === 'tl+') { const i = _mtWin.el().querySelector('[data-mtin="tl"]'); mtTlAdd(i && i.value); return; }
    if (k === 'tl-') { mtTlDel(b); return; }
    if (k === 'tl~') { const i = _mtWin.el().querySelector('[data-mtin="tl"]'); mtTlRen(i && i.value, b); return; }
    if (k === 'snap') { mtSnap(); return; }
    if (k === 'cmp:on' || k === 'cmp:off') { _mt.cmp = k === 'cmp:on'; _mtBody(); return; }   // ⇆ 2분할 비교
    if (k === 'share') { mtSnapShare(); return; }
    const [a, v] = [k.slice(0, k.indexOf(':')), k.slice(k.indexOf(':') + 1)];
    const F = _mtF();
    if (a === 'tab') { _mt.tab = v; _mtRender(); }
    else if (a === 'ac') { _mt.ac = v; _mt.trTail = mtTl(); _mtRender(); }
    else if (a === 'tl') mtTlGo(v);
    else if (a === 'fs') mtFont(v === '+' ? 1 : v === '-' ? -1 : 0);
    else if (a === 'hr') mtHrClick(v);
    else if (a === 'ln') { if (_mt.lanes.has(v)) { if (_mt.lanes.size > 1) _mt.lanes.delete(v); } else _mt.lanes.add(v); _mtBody(); }
    else if (a === 'z') { if (v === 'all') { _mt.win = null; _mtDraw(); } else if (v === 'in') _mtZoom(0.5); else if (v === 'out') _mtZoom(2); else _mtPan(v === 'l' ? -0.25 : 0.25); }
    else if (a === 'ev' && F) { const e = F.A.ev[+v]; if (e) _mtGo(F, e.a, e.b, e.pkI); }
    else if (a === 'ap' && F) { const o = F.A.appr[+v]; if (o) _mtGo(F, o.s, o.e, o.s); }
    else if (a === 'hv' && F) { _mt.hv = +v; _mtBody(); }
    else if (a === 'hvgo' && F) { const o = F.A.hov[+v]; if (o) _mtGo(F, o.a, o.b, o.a); }
    else if (a === 'hsgo' && F) mtHsGo(F, +v);
    else if (a === 'dbf' && F) mtDbfGo(F, v === 'ct' ? _mtIdx(F.H.pts, _mt.ct ?? _mtWinT(F)[0]) : +v);   // 🎬 그 순간 강평에서 — 80g-maint-train.js
    else if (a === 'tn' && F) mtTnClick(F, v);
    else if (a === 'evp') mtEvClick(v, b);
    else if (a === 'rp') mtRpClick(F, v);   // 🗂 보고 · 자료 — 80i-maint-data.js
    else if (a === 'csv' && F) _mtCsv(F);
    else if (a === 'tr') {
      if (v === 'exp') _mtExport();
      else if (v === 'clr') {
        if (Date.now() - _mt.clr > 4000) { _mt.clr = Date.now(); b.textContent = '정말 지울까요? 한 번 더 누르면 지웁니다'; b.classList.add('mt-warn'); return; }
        mtTrendClear(); _mt.clr = 0; _mtSay('엔진 추세를 이 화면에서 모두 지웠습니다 — 컴퓨터의 기록 파일은 그대로입니다(🔄 다시 읽기 · 📂 불러오기로 되살린다).'); _mtBody();
      }
    }
    else if (a === 'trdel') mtRecDel(v, b);
    else if (a === 'vb') mtVibPick(v);
    else if (a === 'vt') mtVtClick(v);
    else if (a === 'hl' || a === 'an' || a === 'ra') mtXClick(a, v, b);   // 🏥 · 🔬 · 🌀 — 80m · 80n · 80o   // 📊 진동 추세 — 80l-maint-vtr.js
    else if (a === 'rec') mtRecClick(v);
    else if (a === 'ar') mtArClick(v, b);
    else if (a === 'cf' && v === 'reset') { lsDel(MT_KEY_CFG); _mtReanalyze(); _mtSay('기준을 기본값으로 되돌리고 다시 분석했습니다.'); _mtBody(); }
  }
  function _mtInit(w) {
    w.tabIndex = -1; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', '정비 — HUMS 데이터 분석');
    w.addEventListener('keydown', e => { if (!window.gateLocked && e.key === 'Enter') mtKey(e); });   // 새 호기 칸 Enter — 잠금 덮개가 없을 때(덮개가 있으면 00-gate 가 mtKey 를 부르고 여기까지 오지 않는다)
    w.addEventListener('change', e => {
      const t = e.target;
      if (t.dataset.mtsel === 'f') { _mt.cur = +t.value; _mt.win = null; _mt.ct = null; _mt.hv = 0; _mtBody(); }
      else if (t.dataset.mtsel === 'tail') { _mt.trTail = t.value; _mtBody(); }
      else if (t.dataset.mtsel === 'band') { _mt.trBand = +t.value; _mtBody(); }
      else if (t.dataset.mtsel === 'vb') mtVibPick(t.value);
      else if (t.dataset.mtvt) mtVtSet(t.dataset.mtvt, t.value, t);
      else if (t.dataset.mtx) mtXSet(t.dataset.mtx, t.value, t);   // 🏥 · 🔬 · 🌀 고르기 — 80m
      else if (t.dataset.mtcmp) { if (t.dataset.mtcmp === 'a') _mt.trTail = t.value; else _mt.cmpTail = t.value; _mtBody(); }   // ⇆ 2분할 호기   // 📊 진동 추세 — 80l-maint-vtr.js
      else if (t.dataset.mthr) mtHrSet(t.dataset.mthr, t.value);
      else if (t.dataset.mtrtb) mtRtbSet(t.dataset.mtrtb, t.value);   // 🎯 트랙 · 밸런스 도우미 — 80d-maint-vib.js
      else if (t.dataset.mtev) mtEvSet(t.dataset.mtev, t.value);      // 🎓 평가 채점표 · 조종사 — 80g-maint-train.js
      else if (t.dataset.mtrp) mtRpSet(t.dataset.mtrp, t.value);      // 🗂 기간 요약 기체 — 80i-maint-data.js
      else if (t.dataset.mtcf) {
        const v = t.value.trim(), def = mtLimRows().find(r => r[0] === t.dataset.mtcf);
        mtCfgSet(t.dataset.mtcf, v === '' || !Number.isFinite(+v) || (def && +v === def[2]) ? null : +v);
        _mtReanalyze(); _mtSay(`기준을 바꿔 다시 분석했습니다 — ${def ? def[1] : t.dataset.mtcf} ${v === '' ? '기본값' : v}`); _mtBody();
      }
      mtBkSoon();   // 설정(누계 · 기준 · 평가 · RTB)이 바뀌었으면 기록 폴더의 HUMS_설정.json 에도 — 80i-maint-data.js
    });
    w.addEventListener('dragover', e => { if (e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files')) { e.preventDefault(); w.classList.add('mt-dragging'); } });
    w.addEventListener('dragleave', e => { if (e.target === w || !w.contains(e.relatedTarget)) w.classList.remove('mt-dragging'); });
    w.addEventListener('drop', e => { e.preventDefault(); w.classList.remove('mt-dragging');
      const D = humsDropFiles(e.dataTransfer); if (D) { D.then(f => _mtLoadDir(f)).catch(_swallow); return; }   // 폴더를 끌어 놓으면 하위 폴더까지
      const f = e.dataTransfer ? Array.from(e.dataTransfer.files || []) : []; if (f.length) _mtLoad(f, { ask: true }); });
    // 시계열 캔버스 — 끌어 구간 확대 · 눌러(또는 마우스를 올려) 커서
    w.addEventListener('pointerdown', e => {
      if (e.target.id !== 'mt-ts' || !_mtF()) return;
      const c = e.target, [x] = canvasPx(c, e); try { c.setPointerCapture(e.pointerId); } catch (er) { _swallow(er); }
      _mt.drag = { x0: x, x1: x, id: e.pointerId };
    });
    w.addEventListener('pointermove', e => {
      if (e.target.id !== 'mt-ts' || !_mtF()) return;
      const [x] = canvasPx(e.target, e);
      if (_mt.drag && _mt.drag.id === e.pointerId) _mt.drag.x1 = x;
      else if (e.pointerType === 'mouse') _mt.ct = _mtTsT(e.target, x);
      else return;
      _mtSoon();
    });
    const up = e => {
      const D = _mt.drag; if (!D || D.id !== e.pointerId) return; _mt.drag = null;
      const c = document.getElementById('mt-ts'); if (!c) return;
      const d = c.width / Math.max(1, c.clientWidth);
      if (Math.abs(D.x1 - D.x0) > 8 * d) { const a = _mtTsT(c, Math.min(D.x0, D.x1)), b = _mtTsT(c, Math.max(D.x0, D.x1)); if (b - a >= 10e3) _mt.win = [a, b]; }
      else _mt.ct = _mtTsT(c, D.x0);
      _mtDraw();
    };
    w.addEventListener('pointerup', up); w.addEventListener('pointercancel', up);
  }
  function _mtSoon() { if (_mt.raf) return; _mt.raf = requestAnimationFrame(() => { _mt.raf = 0; _mtDraw(); }); }
  window.addEventListener('resize', () => { if (_mtWin.isOpen()) _mtSoon(); });

  // ── 글씨 크기(− 100% ＋) — 탭 · 본문 · 알림 줄을 CSS zoom 으로 70~200%(10% 씩) · 이 기기에 기억(mtFont) ──
  //   위 막대(기종 · 비행 고르기 · 이 단추)는 그대로 둔다 · 그래프는 그만큼 화소를 늘려 그린다(canvasFit k — 흐려지지 않게)
  const MT_FZ = [0.7, 2];
  function mtFont(step) {
    const z = step ? clamp(Math.round(_mt.fz * 10 + step) / 10, MT_FZ[0], MT_FZ[1]) : 1;
    if (z === _mt.fz) return z;
    const b = document.getElementById('mt-body'), y = b && b.scrollHeight > b.clientHeight ? b.scrollTop / b.scrollHeight : 0;
    _mt.fz = z; if (z === 1) lsDel('mtFont'); else lsSet('mtFont', String(z));
    _mtFzSet(); _mtDraw();
    if (b) b.scrollTop = y * b.scrollHeight;   // 보던 자리 그대로(비율)
    return z;
  }
  function _mtFzSet() {
    const w = _mtWin.el(); if (!w) return;
    w.style.setProperty('--mt-z', String(_mt.fz));
    const q = k => w.querySelector(`.mt-fs [data-mt="fs:${k}"]`), v = q(0), lo = q('-'), hi = q('+');
    if (v) v.textContent = Math.round(_mt.fz * 100) + '%';
    if (lo) lo.disabled = _mt.fz <= MT_FZ[0];
    if (hi) hi.disabled = _mt.fz >= MT_FZ[1];
  }

  // ── 시간 창(시계열) ──
  function _mtSpan(F) { const P = F.H.pts; return [P[0].t, P[P.length - 1].t]; }
  function _mtWinT(F) {
    const [A, B] = _mtSpan(F), w = _mt.win;
    if (!w || w[0] < A - 1 || w[1] > B + 1 || w[1] - w[0] < 10e3) _mt.win = [A, B];
    return _mt.win;
  }
  function _mtSet(s, e, F) { const [A, B] = _mtSpan(F); if (s < A) { e += A - s; s = A; } if (e > B) { s -= e - B; e = B; } _mt.win = [Math.max(A, s), Math.min(B, e)]; }
  function _mtZoom(k) { const F = _mtF(); if (!F) return; const [a, b] = _mtWinT(F), c = _mt.ct != null && _mt.ct >= a && _mt.ct <= b ? _mt.ct : (a + b) / 2, h = Math.max(15e3, (b - a) * k / 2); _mtSet(c - h, c + h, F); _mtDraw(); }
  function _mtPan(f) { const F = _mtF(); if (!F) return; const [a, b] = _mtWinT(F), d = (b - a) * f; _mtSet(a + d, b + d, F); _mtDraw(); }
  function _mtGo(F, a, b, c) { const P = F.H.pts; _mt.tab = 'ts'; _mt.win = null; _mtSet(P[a].t - 30e3, P[b].t + 30e3, F); _mt.ct = P[c].t; _mtRender(); }
  function _mtIdx(P, t) { let lo = 0, hi = P.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (P[m].t < t) lo = m + 1; else hi = m; } return lo; }
  const _mtPadL = 50, _mtPadR = 8;
  function _mtTsT(c, x) { const F = _mtF(), [a, b] = _mtWinT(F), d = c.width / Math.max(1, c.clientWidth), L = _mtPadL * d, R = c.width - _mtPadR * d; return a + clamp((x - L) / (R - L), 0, 1) * (b - a); }

  Object.assign(self, { MT_TABS, MT_SRC, MT_C1, MT_C2, MT_FLIGHTS_MAX, MT_NOF, _mt, MT_FLEET_KEY, mtFleet, mtTl, mtTlGo, mtTlAdd, mtTlDel, mtTlRen, _mtWin, mtShow, mtClose, mtKey, _mtSay, _mtF, _mtHms, _mtMs, _mtR, _mtLvHtml, _mtScHtml, _mtPick, _mtLoad, _mtLoadDir, _mtAdd, _mtReanalyze, _mtRender, _mtBody, _mtWithTail, _mtDraw, _mtClick, mtFont, _mtWinT, _mtGo, _mtIdx, _mtPadL, _mtPadR });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
