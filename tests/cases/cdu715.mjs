// CDU — KUH-1CG FLM 7.15 맞춤: CNS 막대(MIC · MON · COM 대기 · RX/TX · 볼륨 · IDENT) · 버튼 막대(MSG · Up/Down) ·
// COM STBY 창 Find(Recent · Nearest · Flight Plan · Favorite) · Airport INFO Load Frequency · XPDR 1.5 초 자동 입력 ·
// Utilities > Setup > Avionics Settings(COM Channel Spacing) · PFD 활성 COM 칸
export const name = 'CDU 교범 7.15';

export async function run(page, t) {
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms));
    const until = async (fn, ms = 4000) => { const t0 = performance.now(); while (performance.now() - t0 < ms) { if (fn()) return true; await w(30); } return false; };
    const $ = id => document.getElementById(id);
    const R = cduKnobRadio, o = {};
    localStorage.removeItem('cduComFav'); localStorage.removeItem('cduComRecent');
    selectPanel('mid', 'cdu', true); CDU_ACT.switchMode('HOME'); await w(40);
    // 버튼 막대 — MSG · Up/Down · Back 은 늘 맨 오른쪽
    CDU_ACT.switchMode('AUDIO'); await w(20);
    const navs = [...document.querySelectorAll('#footerNav .nav-btn')];
    o.footer = navs.map(b => b.textContent.replace(/\s+/g, ''));
    o.updn = !!document.querySelector('#footerNav .nav-updn [data-act="cduScroll"]');
    // 색 — 활성 초록 · 노브로 맞추는 대기 연청록 · 다른 대기 흰색
    const col = id => getComputedStyle($(id)).color;
    o.colAct = col('h-com1-act'); o.colTune = col('h-com1-stb'); o.colOther = col('h-com2-stb');
    // MIC — COM1 ⇄ COM2 · MON — 송신하지 않는 COM 듣기
    const mic0 = cduMic();
    document.querySelector('[data-act="cnsMicToggle"]').click(); await w(20);
    o.mic = [mic0, cduMic(), $('top-mic-val').textContent];
    const mon0 = cduMonOn('com1');
    document.querySelector('[data-act="cnsMonToggle"]').click(); await w(20);
    o.mon = [mon0, cduMonOn('com1'), $('top-mon-val').textContent];
    document.querySelector('[data-act="cnsMonToggle"]').click();
    document.querySelector('[data-act="cnsMicToggle"]').click(); await w(20);
    // 스켈치 꺼짐 → CNS · Audio & Radios · PFD 에 흰 RX
    cduKnobOp('C', 'push'); await w(20);
    o.rx = [$('h-com1-rx').textContent, (document.querySelector('#mainContentArea .rx-tag') || {}).textContent, cduPfdCom().tag];
    cduKnobOp('C', 'push'); await w(20); o.rxOff = $('h-com1-rx').textContent;
    // 송신 — TX(그 무전기는 듣지 않는다)
    appHookRun('radioTx', true, { name: 'COM1' }); o.tx = [$('h-com1-rx').textContent, $('h-com1-rx').classList.contains('tx'), cduPfdCom().tag];
    appHookRun('radioTx', false, null); o.txOff = $('h-com1-rx').textContent;
    // 볼륨 — Audio & Radios 창이 아니면 CNS 막대에
    o.volAudio = $('h-com1-vol').classList.contains('on');
    CDU_ACT.switchMode('HOME'); await w(20);
    cduKnobOp('C', 'rot', -1); o.volCns = [$('h-com1-vol').classList.contains('on'), $('h-com1-vol').textContent];
    cduKnobOp('C', 'rot', 1);
    // COM 대기 누르면 COM STBY 창 → Find → Find COM Frequency
    $('h-com2-stb').click(); await w(20); o.stbyMode = [currentMode, $('modeTitle').textContent];
    document.querySelector('#mainContentArea [data-act="openFindCom"]').click(); await w(20);
    o.find = [currentMode, $('modeTitle').textContent, [...document.querySelectorAll('.cdu-tabs > div')].map(e => e.textContent)];
    CDU_ACT.findTabSet('Nearest'); await w(20);
    const near = [...document.querySelectorAll('.find-row')];
    o.near = near.length; o.near0 = near[0] ? near[0].textContent : '';
    const f0 = near[0] && JSON.parse(near[0].dataset.arg)[0];
    if (near[0]) near[0].click(); await w(20);
    o.picked = [currentMode, R.state().freqs.com2.stb, f0];
    // Airport INFO — 주파수 누르면 Load Frequency(Active · Standby · Add to Favorites)
    const ai = AIRFIELD_INFO.findIndex(a => a.pub && /\b1[123]\d\.\d+/.test(a.twr || ''));
    CDU_ACT.openAirfield(ai); await w(20);
    document.querySelector('#mainContentArea [data-act="afldPick"][data-arg*="COM"]').click(); await w(20);
    o.load = document.querySelector('#mainContentArea .afld-load') ? document.querySelector('#mainContentArea .afld-load').textContent.replace(/\s+/g, ' ') : '';
    const lf = JSON.parse(document.querySelector('#mainContentArea [data-act="afldFav"]').dataset.arg)[0];
    document.querySelector('#mainContentArea [data-act="afldFav"]').click(); await w(20);
    document.querySelector('#mainContentArea [data-act="afldPick"][data-arg*="COM"]').click(); await w(20);
    document.querySelector('#mainContentArea [data-act="afldPutCom"][data-arg*="act"]').click(); await w(20);
    o.loadAct = [R.state().freqs.com1.act, lf];
    o.lists = cduComList();
    // 메시지(MSG) — 안 읽은 알림이 있으면 청록 테 · 열면 Notifications
    o.unread = cduMsgUnread() && !!document.querySelector('#footerNav .cdu-msg.unread');
    document.querySelector('#footerNav [data-act="cduMsgOpen"]').click(); await w(20);
    o.msg = [currentMode, $('modeTitle').textContent, document.querySelectorAll('#mainContentArea .msg-row').length, cduMsgUnread()];
    o.msgTxt = $('mainContentArea').textContent;
    [...document.querySelectorAll('#footerNav .nav-btn')].pop().click(); await w(20); o.msgBack = currentMode;
    // Favorite 탭 — 즐겨찾기 · ✕ 로 빼기
    CDU_ACT.switchMode('COM_INPUT', 'com1'); CDU_ACT.openFindCom(); CDU_ACT.findTabSet('Favorite'); await w(20);
    o.fav = [...document.querySelectorAll('.find-row b')].map(e => e.textContent);
    document.querySelector('.find-row i[data-act="comFavDel"]').click(); await w(20);
    o.favDel = cduComList().fav.length;
    CDU_ACT.findTabSet('Recent'); await w(20); o.recent = document.querySelectorAll('.find-row').length;
    // XPDR — 넷째 숫자 1.5 초 뒤 저절로 Enter · IDENT
    CDU_ACT.switchMode('XPDR_CODE'); await w(20);
    ['4', '5', '2', '1'].forEach(n => CDU_ACT.addXpdrInput(n));
    o.xpdrWait = currentMode;
    o.xpdrAuto = await until(() => currentMode === 'XPDR_MODE', 3000);
    o.xpdr = [R.state().xpdr, $('top-xpdr-code').textContent];
    CDU_ACT.switchMode('XPDR_CODE'); CDU_ACT.flashIdent(); await w(20); o.ident = $('top-xpdr-mode').textContent;
    // Utilities > Setup > Avionics Settings — System 탭 COM Channel Spacing
    CDU_ACT.utilOpen('MENU'); await w(20);
    o.setupItem = /Avionics Settings/.test($('mainContentArea').textContent);
    CDU_ACT.utilOpen('SETUP'); await w(20);
    o.avset = [currentMode, $('modeTitle').textContent, [...document.querySelectorAll('.cdu-tabs > div')].map(e => e.textContent + (e.classList.contains('dim') ? '*' : ''))];
    document.querySelector('#mainContentArea [data-act="setComSpacing"][data-arg*="8.33"]').click(); await w(20);
    o.sp833 = [R.state().spacing, $('h-com1-act').textContent];
    document.querySelector('#mainContentArea [data-act="setComSpacing"][data-arg*="25"]').click(); await w(20);
    o.sp25 = [R.state().spacing, $('h-com1-act').textContent];
    // Up · Down — 넘길 칸이 있으면 넘긴다
    CDU_ACT.switchMode('AIRFIELD'); await w(20);
    const sc = document.querySelector('#mainContentArea > div'); sc.scrollTop = 0;
    document.querySelector('#footerNav [data-act="cduScroll"][data-arg="[1]"]').click(); o.down = sc.scrollTop;
    document.querySelector('#footerNav [data-act="cduScroll"][data-arg="[-1]"]').click(); o.up = sc.scrollTop;
    CDU_ACT.switchMode('HOME');
    localStorage.removeItem('cduComFav'); localStorage.removeItem('cduComRecent');
    return o;
  });
  t.ok(r.footer[0] === '🏠Home' && r.footer.some(s => /MSG/.test(s)) && r.updn && /Back/.test(r.footer[r.footer.length - 1]), `버튼 막대 — Home · MSG · Up/Down · Back 맨 오른쪽 (${r.footer.join(' | ')})`);
  t.ok(/0, 230, 118|0, 255|\b0, 2\d\d, \d+/.test(r.colAct) && r.colTune !== r.colOther && /255, 255, 255/.test(r.colOther), `색 — 활성 초록 · 노브 대기 연청록 · 다른 대기 흰색 (${r.colAct} · ${r.colTune} · ${r.colOther})`);
  t.ok(r.mic[0] === 'COM1' && r.mic[1] === 'COM2' && r.mic[2] === 'COM2', `CNS MIC — COM1 ⇄ COM2 송신 (${r.mic})`);
  t.ok(r.mon[0] !== r.mon[1], `CNS MON — 송신하지 않는 COM 듣기 켜고 끄기 (${r.mon})`);
  t.ok(r.rx[0] === 'RX' && r.rx[1] === 'RX' && r.rx[2] === 'RX' && r.rxOff === '', `스켈치 꺼짐 — CNS · Audio & Radios · PFD 에 흰 RX (${r.rx} / ${r.rxOff || '없음'})`);
  t.ok(r.tx[0] === 'TX' && r.tx[1] && r.tx[2] === 'TX' && r.txOff === '', `송신 중 — TX (${r.tx})`);
  t.ok(!r.volAudio && r.volCns[0] && /VOL \d+%/.test(r.volCns[1]), `볼륨 — Audio & Radios 밖이면 CNS 막대에 (${r.volCns[1]})`);
  t.ok(r.stbyMode[0] === 'COM_INPUT' && /COM2/.test(r.stbyMode[1]), `CNS COM 대기 누르면 COM STBY 창 (${r.stbyMode})`);
  t.ok(r.find[0] === 'FIND_COM' && /Find COM Frequency/.test(r.find[1]) && r.find[2].join() === 'Recent,Nearest,Flight Plan,Favorite', `Find → Find COM Frequency (${r.find[2]})`);
  t.ok(r.near > 0 && /NM/.test(r.near0), `Nearest — 가까운 비행장 주파수 (${r.near}줄 · ${r.near0})`);
  t.ok(r.picked[0] === 'COM_INPUT' && r.picked[1] === r.picked[2], `고르면 COM2 대기에 넣고 COM STBY 창으로 (${r.picked})`);
  t.ok(/Load Frequency/.test(r.load) && /COM1 Active/.test(r.load) && /COM1 Standby/.test(r.load) && /Add to Favorites/.test(r.load), `Airport INFO — Load Frequency (${r.load.slice(0, 90)})`);
  t.ok((+r.loadAct[0]).toFixed(3) === (+r.loadAct[1]).toFixed(3), `Active 로 넣기 (${r.loadAct})`);
  t.ok(r.lists.fav.length === 1 && r.lists.recent.includes((+r.loadAct[1]).toFixed(3)), `즐겨찾기 · 최근 목록 (${JSON.stringify(r.lists)})`);
  t.ok(r.unread, 'MSG — 안 읽은 알림이면 청록 테');
  t.ok(r.msg[0] === 'MSG' && r.msg[1] === 'Notifications' && r.msg[2] > 0 && !r.msg[3] && /SYSTEM/.test(r.msgTxt), `MSG → Notifications (${r.msg})`);
  t.ok(r.msgBack === 'AIRFIELD_DETAIL', `Back 은 연 화면으로 (${r.msgBack})`);
  t.ok(r.fav.length === 1 && r.favDel === 0, `Favorite 탭 · ✕ 빼기 (${r.fav})`);
  t.ok(r.recent >= 1, `Recent 탭 (${r.recent}줄)`);
  t.ok(r.xpdrWait === 'XPDR_CODE' && r.xpdrAuto && r.xpdr[0] === '4521' && r.xpdr[1] === '4521', `XPDR — 넷째 숫자 1.5 초 뒤 저절로 Enter (${r.xpdr})`);
  t.ok(r.ident === 'IDENT', `IDENT — CNS XPDR 칸 (${r.ident})`);
  t.ok(r.setupItem && r.avset[0] === 'AVSET' && r.avset[1] === 'Avionics Settings' && r.avset[2][0] === 'System' && r.avset[2].length === 5 && r.avset[2].every(s => !s.endsWith('*')), `Utilities > Setup > Avionics Settings — 다섯 탭 모두 고를 수 있다 (${r.avset[2]})`);
  t.ok(r.sp833[0] === '8.33' && /^\d{3}\.\d{3}$/.test(r.sp833[1]) && r.sp25[0] === '25' && /^\d{3}\.\d{2}$/.test(r.sp25[1]), `COM Channel Spacing — 8.33 XXX.XXX · 25 XXX.XX (${r.sp833[1]} · ${r.sp25[1]})`);
  t.ok(r.down > 0 && r.up < r.down, `Up · Down — 화면 넘기기 (${r.down} → ${r.up})`);
}
