// 단순화 D — 5 오프라인 처리 한 곳(js/67-offline.js · 53-design-b.js · 34-infra.js · 09-cdu.js) ·
//   6 거울 타이머는 거울이 있을 때만(38-mirror.js) · '이 PC 새 창'은 ⧉ POP UP 으로(71-devscr.js) ·
//   9 창 배치 저장 한 곳(07a-panels.js layoutStore — 54-design-c · 30-scenario · 51-touch · 50-acui)
export const name = '단순화 D — 오프라인 · 거울 · 창 배치';

export async function run(page, t) {
  // ── 5 ── 끊김 · 이어짐 알림은 하나 · 0.5초 타이머 대신 일과 그림 박자 · CDU 의 지도 캐시 · 설치 안내 사본은 없다
  const a = await page.evaluate(() => {
    const o = {}, toasts = re => [...document.querySelectorAll('.ui-toast')].filter(e => !e._gone && re.test(e.textContent));
    document.querySelectorAll('.ui-toast').forEach(e => e.remove());
    window.dispatchEvent(new Event('offline'));
    o.off = toasts(/인터넷/).map(e => e.textContent);
    o.offWarn = toasts(/인터넷이 끊겼습니다/).every(e => e.classList.contains('warn'));
    window.dispatchEvent(new Event('online'));
    o.on = toasts(/다시 이어졌습니다/).length;
    document.querySelectorAll('.ui-toast').forEach(e => e.remove());
    o.dzFrame = _frame.list.has('dzLoad');
    o.prefetch = typeof window.prefetchTiles;
    // 조명 — 야간 모드 · NVG 를 바꾸는 그 자리에서(타이머를 기다리지 않는다)
    const n0 = nightMode, g0 = env.nvg;
    if (!nightMode) toggleNightMode();
    envSet({ nvg: true }); o.nvgOn = document.body.classList.contains('nvg-light');
    envSet({ nvg: false }); o.nvgOff = !document.body.classList.contains('nvg-light');
    envSet({ nvg: true }); toggleNightMode(); o.dayOff = !document.body.classList.contains('nvg-light');
    if (nightMode !== n0) toggleNightMode(); envSet({ nvg: g0 });
    return o;
  });
  t.ok(a.off.length === 1 && /인터넷이 끊겼습니다/.test(a.off[0]) && a.offWarn, `5 인터넷이 끊기면 알림은 하나(예전에는 셋) — ${a.off.join(' / ')}`);
  t.eq(a.on, 1, '5 다시 이어지면 알림 하나');
  t.ok(a.dzFrame && a.prefetch === 'undefined', `5 '불러오는 중' 표는 그림 박자(0.5초 타이머 없음) · CDU 의 따로 받는 지도 캐시 사본은 없다(${a.prefetch})`);
  t.ok(a.nvgOn && a.nvgOff && a.dayOff, '5 야간 모드 · NVG 를 바꾸면 그 자리에서 NVG 호환 조명이 바뀐다');

  // ── 6 ── 거울이 없으면 거울 박자도 없다 · 생기면 켜고 거두면 끈다
  const m = await page.evaluate(() => {
    const o = {};
    mirrorSync([]); o.none = _frame.list.has('mirror');
    const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:0;top:0;width:200px;height:300px'; document.body.appendChild(host);
    mirrorSync([{ host, k: 'cdu', src: document.getElementById('cdu-wrap') }]);
    o.one = _frame.list.has('mirror') && mirrorList().length === 1;
    mirrorSync([]); host.remove();
    o.after = _frame.list.has('mirror');
    // '이 PC 새 창' — ⧉ POP UP(popoutScreen)으로 · 이미 떠 있으면 그 창을 앞으로 · ⧉ 로 못 띄우는 화면은 안내만
    const ps = window.popoutScreen, ph = window.popoutHas, pf = window.popoutFocus, calls = [];
    window.popoutScreen = k => { calls.push('open:' + k); return k === 'cdu'; };
    window.popoutHas = side => side === 'scr-pfd';
    window.popoutFocus = side => { calls.push('focus:' + side); return true; };
    o.cdu = rdPcWin('cdu'); o.pfd = rdPcWin('pfd'); o.fcp = rdPcWin('fcp');
    window.popoutScreen = ps; window.popoutHas = ph; window.popoutFocus = pf;
    o.calls = calls.join(',');
    o.hint = [...document.querySelectorAll('.ui-toast')].some(e => /⧉ POP UP/.test(e.textContent));
    document.querySelectorAll('.ui-toast').forEach(e => e.remove());
    return o;
  });
  t.ok(!m.none && m.one && !m.after, `6 거울 박자는 거울이 있을 때만(없음 ${m.none} · 하나 ${m.one} · 거둔 뒤 ${m.after})`);
  t.ok(m.cdu && m.pfd && !m.fcp && m.calls === 'open:cdu,focus:scr-pfd,open:fcp' && m.hint,
    `6 '이 PC 새 창'은 ⧉ POP UP 으로 그 화면을 옮겨 띄운다 · 떠 있으면 앞으로 · 못 띄우는 화면은 ⧉ 를 알려 준다(${m.calls})`);

  // ── 9 ── 창 배치 키는 한 목록 · '처음으로'는 tripleMode2 까지 지운다 · 훈련 세트도 같은 목록
  const L = await page.evaluate(() => {
    const o = {}, keys = layoutStore.keys(), keep = layoutStore.capture();
    o.keys = keys.join(',');
    o.scn = Object.keys(scnLayoutCapture()).every(k => keys.includes(k));
    lsSet('tripleMode2', '0'); lsSet('triSplit', '[0.3,0.4]'); lsSet(layoutStore.acKey(), '{"n":2,"sel":[]}');
    o.saved = layoutStore.saved();
    const ss = window.setSplitMode; window.setSplitMode = () => {};   // 창은 그대로 두고 지우는 것만 본다
    try { dzSetLayoutReset(); } finally { window.setSplitMode = ss; }
    o.left = keys.filter(k => lsGet(k, null) != null);
    layoutStore.put(AC_TYPE, keep);
    o.back = JSON.stringify(layoutStore.capture()) === JSON.stringify(keep);
    document.querySelectorAll('.ui-toast').forEach(e => e.remove());
    return o;
  });
  t.ok(/tripleMode2/.test(L.keys) && /^layout:/.test(L.keys) && L.scn, `9 창 배치 키는 한 목록(${L.keys}) · 훈련 세트도 그 목록`);
  t.ok(L.saved && L.left.length === 0, `9 '처음으로'는 tripleMode2 까지 모두 지운다(남은 것 ${L.left.join(',') || '없음'})`);
  t.ok(L.back, '9 담아 둔 배치를 그대로 되돌린다(layoutStore.put)');

  // 5 CDU SETTINGS 의 지도 받기 단추는 🗺 지도 미리 받기 창 하나를 연다(따로 받던 사본을 지운 뒤에도 이어져 있다)
  const T = await page.evaluate(() => {
    switchMode('SETTINGS');
    const b = document.querySelector(`#mainContentArea [data-act="setRowDo"][data-arg='["tiles",0]']`);   // 설정 줄 표(33-train4.js SET_ROWS 'tiles' → toggleTilePrep)
    const o = { btn: !!b, txt: b ? b.textContent.replace(/\s+/g, ' ').trim() : '' };
    if (b) b.click();
    const w = document.getElementById('tileprep-wrap'); o.open = !!(w && w.style.display === 'flex');
    if (o.open) toggleTilePrep();
    switchMode('HOME');
    return o;
  });
  t.ok(T.btn && T.open, `5 CDU 설정의 '지도 미리 받기' → 🗺 지도 미리 받기 창(${T.txt})`);
  t.eq(page.errors.length, 0, `오류 없음 — ${page.errors.join(' | ')}`);
}
