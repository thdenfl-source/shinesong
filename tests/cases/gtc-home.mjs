// CDU 실기 메뉴 1(09j · 09k — 사용자 자료 'KUH-1CG CDU 전체 메뉴 및 계층 트리') — 흰수리 실기 홈 15 + 앱 도구 · 확장 홈 바꾸기 ·
// INIT(기장 · 부기장 Accept) · Direct To(식별부호 · VNAV · Activate · 지나면 빠지는 임시 점) · Nearest(VOR · Airspace · ARTCC → D→) ·
// Terrain Proximity · Connext(MFD 그림 · Send Request · 노브 범위) · TEL(착신 · Answer · End Call) · SMS · MPMDS(Accept → FPL) · 알림 5탭
export const name = 'CDU 실기 메뉴 1';

export async function run(page, t) {
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms));
    const until = async (fn, ms = 4000) => { const t0 = performance.now(); while (performance.now() - t0 < ms) { if (fn()) return true; await w(30); } return false; };
    const q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)];
    const txt = el => (el ? el.textContent : '').replace(/\s+/g, ' ').trim();
    const o = {};
    selectPanel('mid', 'cdu', true);
    clearFP();
    // ① 실기 홈 — 흰수리는 저장된 배열이 없으면 실기 홈
    localStorage.removeItem('cduHomeLayout');
    CDU_ACT.switchMode('HOME'); await w(30);
    o.home = qa('#mainContentArea .gtc-home .icon-label').map(e => e.textContent.replace(/\s+/g, ''));
    o.extBtn = !!q('#footerNav [data-act="gtHomeLay"]');
    // INIT — 버튼 막대 · 두 자리 Accept 하면 사라진다
    o.init0 = !!q('#footerNav .cdu-init');
    q('#footerNav .cdu-init').click(); await w(30);
    o.initMode = cduMode(); o.airac = /AIRAC/.test(txt(q('#mainContentArea')));
    qa('#mainContentArea [data-act="gtInitAccept"]').forEach(b => b.click()); await w(20);
    qa('#mainContentArea [data-act="gtInitAccept"]').forEach(b => b.click()); await w(30);
    o.init1 = !!q('#footerNav .cdu-init'); o.afterInit = cduMode();
    // 앱 도구 — 실기에 없는 앱 단추
    CDU_ACT.switchMode('HOME'); await w(20);
    q('#mainContentArea [data-hid="gt_tools"]').click(); await w(30);
    o.tools = qa('#mainContentArea .icon-label').map(e => e.textContent.replace(/\s+/g, ''));
    // 확장 홈 ⇄ 실기 홈
    CDU_ACT.switchMode('HOME'); await w(20);
    q('#footerNav [data-act="gtHomeLay"]').click(); await w(30);
    o.ext = [localStorage.getItem('cduHomeLayout'), !!q('#mainContentArea .gtc-home'), !!q('#footerNav [data-act="gtHomeLay"][data-arg*="real"]')];
    CDU_ACT.gtHomeLay('real'); await w(30);

    // ② Direct To — 식별부호 · VNAV 고도 · Activate(FPL 에 없으면 임시 점)
    const apt = AIRPORTS_KR.map(a => ({ a, d: distance(S.lat, S.lon, a.lat, a.lon) })).sort((x, y) => x.d - y.d)[1].a;
    q('#mainContentArea [data-hid="gt_dto"]').click(); await w(30);
    o.dtoMode = cduMode();
    for (const ch of apt.icao) CDU_ACT.gtDtoKey(ch);
    await w(20);
    o.dtoInfo = txt(q('#mainContentArea .gt-stat'));
    CDU_ACT.gtDtoFld('alt'); for (const ch of '1500') CDU_ACT.gtDtoKey(ch);
    await w(20);
    q('#mainContentArea [data-act="gtDtoGo"][data-arg="[false]"]').click(); await w(40);
    const wp = S.wps[S.awp] || {};
    o.dto = [wp.ident, apt.icao, S.dtoLive, !!wp.gtDto, wp.vnavAlt, cduMode(), S.wps.length];
    o.recent = (JSON.parse(localStorage.getItem('gtcDtoRecent') || '[]')[0] || {}).ident;
    // 그 앞에 FPL 점이 있으면 — 임시 점은 지나면(활성이 뒤로) 저절로 빠진다
    S.wps.push({ ident: 'ZZEND', lat: apt.lat + 0.2, lon: apt.lon }); S.awp = 1; S.fwp = 0;
    o.dropped = await until(() => !S.wps.some(x => x.gtDto), 3000);
    clearFP();

    // ③ Nearest — VOR · Airspace · ARTCC · 고르면 D→
    CDU_ACT.gtNearestOpen('VOR'); await w(30);
    o.nrVor = [cduMode(), qa('#mainContentArea .gt-row').length, txt(q('#mainContentArea .gt-row em'))];
    CDU_ACT.gtNrCat('ASP'); await w(30); o.nrAsp = qa('#mainContentArea .gt-row').length;
    CDU_ACT.gtNrCat('ARTCC'); await w(30); o.nrArtcc = [qa('#mainContentArea .gt-row').length, txt(q('#mainContentArea .gt-row b'))];
    CDU_ACT.gtNrCat('FSS'); await w(20); o.nrFss = /자료가 없습니다/.test(txt(q('#mainContentArea')));
    CDU_ACT.gtNrCat('APT'); await w(30);
    q('#mainContentArea .gt-row').click(); await w(30);
    o.nrTools = qa('#mainContentArea .gt-b').map(b => txt(b));
    const nrId = txt(q('#mainContentArea .gt-row b'));
    q('#mainContentArea [data-act="gtNrDto"]').click(); await w(30);
    o.nrDto = [cduMode(), txt(q('#mainContentArea .gt-fld b')).replace('|', ''), nrId];

    // ④ Terrain Proximity — MFD 그림 · 범위 · 노브
    CDU_ACT.gtTerrainOpen(); await w(30);
    try { sysDraw(); } catch (e) { o.tpErr = e.message; }
    o.tp = [sysPage, cduMode(), sysFallbackPages().includes('terrain')];
    const rng0 = localStorage.getItem('gtcTerrRng') || '5';
    CDU_ACT.gtTpRng(5); await w(10);
    cduKnobOp('L', 'rot', 1); await w(20);
    o.tpRng = [rng0, localStorage.getItem('gtcTerrRng'), txt(q('#mainContentArea .gt-b.on'))];
    CDU_ACT.gtTpRng(+rng0); await w(10);

    // ⑤ Connext — MFD · Send Request(3초) · 알림 Connext 탭
    CDU_ACT.gtConnextOpen(); await w(30);
    try { sysDraw(); } catch (e) { o.cxErr = e.message; }
    o.cx0 = [sysPage, cduMode(), sysFallbackPages().includes('connext')];
    q('#mainContentArea [data-act="gtCxSend"]').click(); await w(20);
    o.cxSend = /보내는 중/.test(txt(q('#mainContentArea .gt-stat')));
    o.cxRecv = await until(() => /마지막 수신/.test(txt(q('#mainContentArea .gt-stat'))), 6000);
    cduMsgOpen('Connext'); await w(30);
    o.cxMsg = /DATA RECEIVED/.test(txt(q('#mainContentArea')));
    o.tabs = qa('#mainContentArea .msg-tabs > div').map(d => d.textContent.replace(/[\s•]+/g, ''));

    // ⑥ TEL — 착신 · 버튼 막대 TEL(깜빡임) · Answer · End Call
    CDU_ACT.switchMode('HOME'); await w(20);
    o.ring = gtTelRing('OPS CENTER', '+881600000000'); await w(30);
    o.telBtn = [!!q('#footerNav .cdu-tel'), !!q('#footerNav .cdu-tel.ring')];
    q('#footerNav .cdu-tel').click(); await w(30);
    o.telMsg = [cduMode(), cduMsgTabNow()];
    q('#mainContentArea [data-act="gtTelAnswer"]').click(); await w(30);
    o.active = /통화 중/.test(txt(q('#mainContentArea .gt-stat')));
    q('#mainContentArea [data-act="gtTelEnd"]').click(); await w(30);
    o.telEnd = [!q('#footerNav .cdu-tel'), /받음/.test(txt(q('#mainContentArea')))];
    // ⑦ SMS — 받은 문자 · 안 읽음
    gtSmsIn('OPS CENTER', '+881600000000', 'TEST MESSAGE'); await w(20);
    CDU_ACT.switchMode('GT_SMS'); await w(30);
    o.sms = [qa('#mainContentArea .gt-row.unread').length, /TEST MESSAGE/.test(txt(q('#mainContentArea')))];
    CDU_ACT.gtSmsView(0); await w(20);
    o.smsRead = qa('#mainContentArea .gt-row.unread').length;
    // ⑧ MPMDS — 받은 비행계획 Accept → Flight Plan
    const a2 = AIRPORTS_KR.slice(0, 2);
    o.mp = gtMpmdsIn('TEST', a2.map(a => ({ ident: a.icao, lat: a.lat, lon: a.lon })));
    cduMsgOpen('MPMDS'); await w(30);
    q('#mainContentArea [data-act="gtMpAccept"]').click(); await w(30);
    o.mpFpl = [S.wps.map(x => x.ident).join(','), a2.map(a => a.icao).join(',')];
    clearFP();
    localStorage.setItem('cduHomeLayout', 'ext'); localStorage.removeItem('gtcSms'); localStorage.removeItem('gtcDtoRecent');
    CDU_ACT.switchMode('HOME');
    return o;
  });
  const HOME = ['Map', 'Traffic', 'ConnextWeather', 'TerrainProximity', 'DirectTo', 'FlightPlan', 'PROC', 'Charts', 'AircraftSystems', 'Checklist', 'Services', 'Utilities', 'PERF', 'WaypointInfo', 'Nearest', '앱도구'];
  t.ok(r.home.join('|') === HOME.join('|') && r.extBtn, `실기 홈 4 × 4 (${r.home.join(' · ')})`);
  t.ok(r.init0 && r.initMode === 'GT_INIT' && r.airac && !r.init1 && r.afterInit === 'HOME', `INIT — Initialization · AIRAC · 두 자리 Accept 하면 사라짐 (${r.initMode} · ${r.init1} · ${r.afterInit})`);
  t.ok(['NOTAM', 'VNAV', 'AirportINFO', 'UBIKAIS', '블로그'].every(s => r.tools.includes(s)), `앱 도구 — 실기에 없는 앱 단추 (${r.tools.join(' · ')})`);
  t.ok(r.ext[0] === 'ext' && !r.ext[1] && r.ext[2], `⇄ 확장 홈 — 종전 배열 · 실기 홈 단추 (${r.ext})`);
  t.ok(r.dtoMode === 'GT_DTO' && r.dto[0] === r.dto[1] && r.dto[2] === true && r.dto[3] && r.dto[4] === 1500 && r.dto[5] === 'HOME' && r.recent === r.dto[1], `Direct To — 식별부호 · VNAV 1500 · Activate (${r.dto} · ${r.dtoInfo.slice(0, 40)})`);
  t.ok(r.dropped, 'Direct To — Activate 만 한 임시 점은 지나면 FPL 에서 빠짐');
  t.ok(r.nrVor[0] === 'GT_NEAREST' && r.nrVor[1] > 0 && /NM/.test(r.nrVor[2]), `Nearest VOR — 가까운 순 · 방위/거리 (${r.nrVor})`);
  t.ok(r.nrAsp > 0 && r.nrArtcc[0] > 0 && /APP|ARR/.test(r.nrArtcc[1]) && r.nrFss, `Nearest Airspace · ARTCC · FSS(자료 없음) (${r.nrAsp} · ${r.nrArtcc})`);
  t.ok(r.nrTools.some(s => /Direct To/.test(s)) && r.nrTools.some(s => /Flight Plan/.test(s)) && r.nrDto[0] === 'GT_DTO' && r.nrDto[1] === r.nrDto[2], `Nearest → D→ (${r.nrDto} · ${r.nrTools.join(' · ')})`);
  t.ok(!r.tpErr && r.tp[0] === 'terrain' && r.tp[1] === 'GT_TERRAIN' && !r.tp[2] && r.tpRng[1] === '10' && /10 NM/.test(r.tpRng[2]), `Terrain Proximity — MFD 그림 · 노브 범위 5 → 10 (${r.tp} · ${r.tpRng} · ${r.tpErr || ''})`);
  t.ok(!r.cxErr && r.cx0[0] === 'connext' && r.cx0[1] === 'GT_CONNEXT' && !r.cx0[2] && r.cxSend && r.cxRecv && r.cxMsg, `Connext — MFD · Send Request → 받음 · 알림 Connext 탭 (${r.cx0} · ${r.cxSend} · ${r.cxRecv} · ${r.cxMsg} · ${r.cxErr || ''})`);
  t.ok(r.tabs.join('|') === 'SystemMsgs|Telephone|SMSInbox|Connext|MPMDS', `알림 창 5탭 (${r.tabs})`);
  t.ok(r.ring && r.telBtn[0] && r.telBtn[1] && r.telMsg[0] === 'MSG' && r.telMsg[1] === 'Telephone' && r.active && r.telEnd[0] && r.telEnd[1], `TEL — 착신 깜빡임 · Answer · End Call (${r.telBtn} · ${r.telMsg} · ${r.telEnd})`);
  t.ok(r.sms[0] === 1 && r.sms[1] && r.smsRead === 0, `SMS — 받은 문자 · 읽음 (${r.sms} → ${r.smsRead})`);
  t.ok(r.mp && r.mpFpl[0] === r.mpFpl[1], `MPMDS — Accept → Flight Plan (${r.mpFpl})`);
}
