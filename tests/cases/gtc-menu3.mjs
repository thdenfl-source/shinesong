// CDU 실기 메뉴 3(사용자 자료 'KUH-1CG CDU 전체 메뉴 및 계층 트리') — Checklist 탭(CAS · EMER · NORMAL · SPECIAL) · 오른쪽 노브
// 커서 · 누름 체크 · Go to Next Checklist · Options(끄기 · 모두 지우기) · Audio ICS 줄 · Intercom ACP1~3 · CNS COM 대기 위 ·
// Aircraft Status 세부(연료 셀 · SOV · 부스트 펌프 · 피토 · 방빙) · Engines ETF · W&B FOB SYNC · PERF TQ-L D10M · MCP · 기능 찾기
// (숫자는 모두 지어낸 값 — 실제 자료를 쓰지 않는다)
export const name = 'CDU 실기 메뉴 3';

export async function run(page, t) {
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms));
    const q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)];
    const txt = el => (el ? el.textContent : '').replace(/\s+/g, ' ').trim();
    const o = { kuh: !!KUH_HUMS };
    selectPanel('mid', 'cdu', true);
    CDU_ACT.switchMode('HOME'); await w(20);

    // ① 탭 — EMER 를 누르면 비상 목록 · 탭 막대의 활성 칸
    CDU_ACT.clTab('EMER'); await w(20);
    o.emer = [cduMode(), clPath.join('.'), txt(q('#mainContentArea [data-cl-tabs] .cdu-tab.active'))];
    CDU_ACT.clTab('CAS'); await w(20);
    o.cas = [cduMode(), txt(q('#mainContentArea [data-cl-tabs] .cdu-tab.active'))];

    // ② 노브 — NORMAL 의 첫 점검표(다음 점검표가 있는 것)로 들어가 커서 · 누름 체크
    CDU_ACT.clTab('NORMAL'); await w(20);
    while (_clNode().children && _clNode().children.length) CDU_ACT.clInto(0);
    await w(20);
    CDU_ACT.clResetLeaf(); await w(20);
    const L0 = _clDoneLeaf(_clNode());
    o.leaf = [L0.idx.length >= 2, _clHasNext()];
    o.cur0 = (q('#mainContentArea [data-cl-cur="1"]') || {}).dataset ? JSON.parse(q('#mainContentArea [data-cl-cur="1"]').dataset.arg)[0] : null;
    cduKnobOp('R', 'rot', 1); await w(20);
    o.cur1 = JSON.parse((q('#mainContentArea [data-cl-cur="1"]') || { dataset: { arg: '[-1]' } }).dataset.arg)[0];
    cduKnobOp('R', 'push'); await w(20);
    const k1 = clPath.join('.') + '#' + L0.idx[1];
    o.push = [!!clChecked[k1], clCur];
    cduKnobOp('R', 'rot', -1); cduKnobOp('R', 'rot', -1); cduKnobOp('R', 'rot', -1); await w(20);
    o.clamp0 = clCur;
    // 나머지를 모두 체크 — 마지막을 체크하면 커서는 Go to Next 로
    const ok = i => clChecked[clPath.join('.') + '#' + i] || (clAutoState(_clNode().items[i]) || {}).ok;
    for (const i of L0.idx) if (!ok(i)) CDU_ACT.clToggle(i);
    await w(20);
    const fin = _clDoneLeaf(_clNode());
    o.done = [fin.done, !!q('#mainContentArea [data-cl-next="1"]')];
    o.footOpt = !!q('#footerNav [data-act="clOptOpen"]');
    // Options — 끄면 Go to Next 대신 CHECKLIST COMPLETE
    CDU_ACT.clOptOpen(); await w(20);
    o.optTitle = [cduMode(), qa('#mainContentArea [data-act="clOptSet"]').length];
    CDU_ACT.clOptSet('next'); CDU_ACT.switchMode('CHECKLIST'); await w(20);
    o.optOff = [clOpt.next, !!q('#mainContentArea [data-cl-next="1"]'), /CHECKLIST COMPLETE/.test(txt(q('#mainContentArea')))];
    CDU_ACT.clOptSet('next'); CDU_ACT.switchMode('CHECKLIST'); await w(20);
    const before = clPath[clPath.length - 1];
    clCur = _clDoneLeaf(_clNode()).idx.length;   // 커서를 Go to Next 에 두고 누름
    cduKnobOp('R', 'push'); await w(20);
    o.next = [clPath[clPath.length - 1] - before, clCur, cduMode()];
    CDU_ACT.clOptSet('resetAll'); await w(20);
    o.reset = Object.values(clChecked).filter(Boolean).length;

    // ③ Audio — ICS 줄(감청 · 음량 · Intercom ›)
    CDU_ACT.switchMode('AUDIO'); await w(20);
    const ics = () => q('#mainContentArea [data-aud-ics] [data-act="toggleMon"]');
    o.ics0 = [!!q('#mainContentArea [data-aud-ics]'), ics() && ics().classList.contains('on')];
    CDU_ACT.toggleMon('ics'); await w(20);
    o.ics1 = ics() && ics().classList.contains('on');
    CDU_ACT.toggleMon('ics'); await w(20);
    q('#mainContentArea [data-aud-ics] [data-act="switchMode"]').click(); await w(20);
    o.icsGo = cduMode();
    // ④ Intercom — ACP 고르기(User 칸)
    CDU_ACT.setAcp(3); await w(20);
    o.acp3 = [txt(q('#mainContentArea .user-3d-btn')), txt(q('#mainContentArea [data-ic-acp] .item-btn.on'))];
    CDU_ACT.setAcp(9); await w(20);
    o.acpBad = txt(q('#mainContentArea .user-3d-btn'));
    CDU_ACT.setAcp(2); await w(20);

    // ⑤ CNS COM — 대기(STBY) 위 · 활성 아래
    const a = document.getElementById('h-com1-act'), s = document.getElementById('h-com1-stb');
    o.cns = a && s && a.offsetParent && s.offsetParent ? s.getBoundingClientRect().top < a.getBoundingClientRect().top : null;

    // ⑥ Aircraft Status 세부 · Engines ETF
    CDU_ACT.acSysOpen('asys_status'); await w(20);
    const ai0 = ovhdGet('engAi1');
    ovhdSet('engAi1', 'ON'); _statCduRefresh(); await w(10);
    const st = txt(q('#statc'));
    o.stat = ['FUEL CELLS', 'SOV 1 · 2', 'Boost Pump 1 · 2', 'I-AUX L · R', 'Left · Right Pitot', 'ENG 1 Anti-Ice'].filter(x => !st.includes(x));
    o.aiOn = /ENG 1 Anti-Ice\s*On/.test(st);
    ovhdSet('engAi1', ai0 === undefined ? 'OFF' : ai0);
    CDU_ACT.acSysOpen('asys_eng'); await w(20); _engCduRefresh(); await w(10);
    if (o.kuh) {
      const atf0 = kuhFlm.atf;
      kuhFlm.atf = 0.95; _engCduRefresh(); await w(10);
      o.etf = /ETF\s*0\.95/.test(txt(q('#engc')));
      q('#engc [data-act="kuhAtfStep"][data-arg="[0.01]"]').click(); await w(20);
      o.etfUp = kuhFlm.atf;
      kuhFlm.atf = atf0; _kuhFlmSave();
    }

    // ⑦ W&B FOB — ±100 · 50 lb 넘게 다르면 FOB SYNC NEEDED · FOB SYNC 로 FQMS 값
    if (o.kuh) {
      const fob0 = kuhWb.fob;
      CDU_ACT.kuhWbFobSync(); const R0 = kuhWbCalc();
      o.fob0 = [kuhWb.fob, R0.fobNeed];
      CDU_ACT.kuhWbFob(-100); const R1 = kuhWbCalc();
      o.fob1 = [kuhWb.fob === Math.round(R0.fqms - 100), R1.fobNeed, Math.round(R0.fuel - R1.fuel)];
      CDU_ACT.switchMode('PERF'); perfSetTab('W/B'); await w(20);
      o.fobUi = [(q('#mainContentArea [data-wb-fob]') || {}).dataset?.wbFob, /FOB SYNC NEEDED/.test(txt(q('#mainContentArea')))];
      CDU_ACT.kuhWbFob(60); o.fobTol = kuhWbCalc().fobNeed;   // 40 lb 차이 — 허용
      q('#mainContentArea [data-act="kuhWbFobSync"]').click(); await w(20);
      o.fobSync = [kuhWb.fob, (q('#mainContentArea [data-wb-fob]') || {}).dataset?.wbFob];
      kuhWb.fob = fob0 == null ? null : fob0; _kuhFlmSave();
      perfSetTab('Config'); await w(20);
    }

    // ⑧ PERF TQ-L — D10M = D30M 엔진 표 · MCP 는 MGB 연속 한계까지 · S 는 한 엔진(×2)
    if (o.kuh) {
      const tq0 = perfCfg.tql;
      CDU_ACT.switchMode('PERF'); perfSetTab('Config'); await w(20);
      o.tqBtns = qa('#mainContentArea [data-act="perfCfgSet"][data-arg^=\'["tql"\']').map(b => txt(b)).join(',');
      const mta = m => { perfCfgSet('tql', m); const P = perfExt(); return [Math.round(P.mta * 10) / 10, P.oeiX, P.mgb]; };
      const d30 = mta('D30M'), d10 = mta('D10M'), mcp = mta('MCP'), s10 = mta('S10M');
      o.tq = { d30, d10, mcp, s10, cont: TUNE.kuhFlm.mgb.aeoCont };
      perfCfgSet('tql', tq0);
    }

    // ⑨ 기능 찾기 — Checklist Options · Intercom · Aircraft Status
    const go = k => { gtFind(k); return cduMode(); };
    o.find = [go('CLOPT'), go('INTERCOM'), go('ACSTAT'), go('CL')];
    o.findItems = ['CL', 'CLOPT', 'AUDIO', 'INTERCOM', 'ACSTAT', 'ENG', 'WB'].every(k => FIND_ITEMS.some(x => x[1] === 'gtFind' && (x[3] || [])[0] === k));
    CDU_ACT.switchMode('HOME');
    return o;
  });
  t.ok(r.emer[0] === 'CHECKLIST' && r.emer[1] === '2' && r.emer[2] === 'EMER', `EMER 탭 → 비상 점검표 (${JSON.stringify(r.emer)})`);
  t.ok(r.cas[0] === 'CAS_LIST' && r.cas[1] === 'CAS', `CAS 탭 (${JSON.stringify(r.cas)})`);
  t.ok(r.leaf[0] && r.leaf[1], `NORMAL 첫 점검표 — 항목 둘 이상 · 다음 점검표 있음 (${JSON.stringify(r.leaf)})`);
  t.ok(Number.isInteger(r.cur0) && Number.isInteger(r.cur1) && r.cur1 > r.cur0, `오른쪽 노브 돌림 → 커서가 다음 항목 (${r.cur0} → ${r.cur1})`);
  t.ok(r.push[0] && r.push[1] === 2 && r.clamp0 === 0, `노브 누름 → 체크 · 커서 다음 · 처음에서 멈춤 (${JSON.stringify([r.push, r.clamp0])})`);
  t.ok(r.done[0] && r.done[1] && r.footOpt, `다 끝나면 Go to Next Checklist? · ☰ Options 단추 (${JSON.stringify([r.done, r.footOpt])})`);
  t.ok(r.optTitle[0] === 'CL_OPT' && r.optTitle[1] === 2 && r.optOff[0] === false && !r.optOff[1] && r.optOff[2], `Options — 끄면 CHECKLIST COMPLETE (${JSON.stringify([r.optTitle, r.optOff])})`);
  t.ok(r.next[0] === 1 && r.next[1] === 0 && r.next[2] === 'CHECKLIST' && r.reset === 0, `Go to Next 누름 → 다음 점검표 · Reset All (${JSON.stringify([r.next, r.reset])})`);
  t.ok(r.ics0[0] && r.ics0[1] === true && r.ics1 === false && r.icsGo === 'INTERCOM', `Audio ICS 줄 — 감청 끄기 · Intercom › (${JSON.stringify([r.ics0, r.ics1, r.icsGo])})`);
  t.ok(/Crew/.test(r.acp3[0]) && /ACP3/.test(r.acp3[1]) && /Crew/.test(r.acpBad), `Intercom ACP3 승무원 · 없는 번호는 무시 (${JSON.stringify([r.acp3, r.acpBad])})`);
  t.ok(r.cns !== false, `CNS COM — 대기(STBY) 위 · 활성 아래 (${r.cns})`);
  t.ok(r.stat.length === 0 && r.aiOn, `Aircraft Status 세부 — 연료 셀 · SOV · 펌프 · 피토 · 방빙 (빠짐 ${JSON.stringify(r.stat)} · ENG1 AI ${r.aiOn})`);
  if (r.kuh) {
    t.ok(r.etf && Math.abs(r.etfUp - 0.96) < 1e-9, `Engines ETF 줄 · ＋ (${JSON.stringify([r.etf, r.etfUp])})`);
    t.ok(r.fob0[0] === null && r.fob0[1] === false && r.fob1[0] && r.fob1[1] && r.fob1[2] === 100, `W&B FOB −100 → FOB SYNC NEEDED · 무게 −100 (${JSON.stringify([r.fob0, r.fob1])})`);
    t.ok(r.fobUi[0] === 'need' && r.fobUi[1] && r.fobTol === false && r.fobSync[0] === null && r.fobSync[1] === 'sync', `W&B 화면 · 50 lb 허용 · FOB SYNC (${JSON.stringify([r.fobUi, r.fobTol, r.fobSync])})`);
    const T = r.tq;
    t.ok(r.tqBtns === 'D30M,D10M,MCP,S10M,S2.5M', `TQ-L 단추 다섯 (${r.tqBtns})`);
    t.ok(T.d10[0] === T.d30[0] && T.mcp[0] <= T.cont + 1e-9 && T.mcp[2] === T.cont && T.d10[1] === 1 && T.mcp[1] === 1 && T.s10[1] === 2, `D10M = D30M · MCP ≤ MGB 연속 · S10M ×2 (${JSON.stringify(T)})`);
  }
  t.ok(r.find.join() === 'CL_OPT,INTERCOM,ACSYS_PAGE,CHECKLIST' && r.findItems, `기능 찾기 → Checklist Options · Intercom · Aircraft Status · Checklist (${JSON.stringify([r.find, r.findItems])})`);
}
