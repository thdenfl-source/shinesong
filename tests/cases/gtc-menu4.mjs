// CDU 실기 메뉴 4(사용자 자료 'KUH-1CG CDU 전체 메뉴 및 계층 트리' 의 Utilities 가지) — Utilities 14 · Trip Statistics ·
// Trip Planning · Minimums · Timer · Scheduled Messages · Crew Profile · GPS Status · Backlight · Screen Cleaning ·
// Setup > Avionics Settings(5탭) · Avionics Status · FMS Sensors(GPS 끊김 때 위치 갱신) · 정비 Config Mode 장 항목
// (숫자는 모두 지어낸 값 — 실제 자료를 쓰지 않는다)
export const name = 'CDU 실기 메뉴 4';

export async function run(page, t) {
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms));
    const until = async (f, ms = 4000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return true; await w(50); } return !!f(); };
    const q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)];
    const box = () => (q('#mainContentArea') || {}).textContent || '';
    const o = { kuh: !!KUH_HUMS };
    const got = [], n0 = window.cduNotify; window.cduNotify = m => { got.push(String(m)); return n0(m); };
    const keep = { wps: S.wps, awp: S.awp, run: S.running, lat: S.lat, lon: S.lon, alt: unitAlt, aspc: inhibAspc, lit: litCfg.cdu, mins: kpEg.mins, mt: kpEg.minsType, tc: kpEg.tcomp };
    selectPanel('mid', 'cdu', true);
    try {
      // ① Utilities — 실기 14 칸 + 아래 단위 계산기 목록
      CDU_ACT.utilOpen('MENU'); await w(20);
      const names = qa('#mainContentArea [data-act="gtUtilGo"]').map(e => e.textContent);
      const want = ['Weight and Fuel', 'Fuel Calculations', 'Trip Statistics', 'Trip Planning', 'Minimums', 'Timer', 'Scheduled Messages', 'Initialization',
        'Crew Profile Setup', 'GPS Status', 'Backlight Settings', 'Screen Cleaning', 'Setup', 'FMS Sensors'];
      o.menu = [names.length, want.filter(n => !names.some(x => x.includes(n))), /True \/ Indicated Airspeed/.test(box()), cduMode()];
      CDU_ACT.gtUtilGo('WB'); await w(20); o.wb = cduMode();
      CDU_ACT.gtUtilGo('FUEL'); await w(20); o.fuel = [cduMode(), utilTab];

      // ② Setup > Avionics Settings — 다섯 탭 모두 고를 수 있다 · 시간 형식 · 단위 · 공역 경보 · MFD Fields · 소리
      CDU_ACT.gtUtilGo('SETUP'); await w(20);
      o.setup = [cduMode(), qa('#mainContentArea [data-act="switchMode"]').map(e => e.textContent.trim())];
      CDU_ACT.switchMode('AVSET'); await w(20);
      o.tabs = qa('.cdu-tabs > div').map(e => e.textContent + (e.classList.contains('dim') ? '*' : ''));
      CDU_ACT.gtAvSet('tf', 'L24'); await w(20);
      const t24 = gtTimeStr(), off0 = q('#mainContentArea em') ? box() : '';
      CDU_ACT.gtAvSet('toff', 30); await w(20);
      o.time = [/^\d\d:\d\d$/.test(t24), off0 !== box() && /\+09:30/.test(box())];
      CDU_ACT.switchMode('GT_INIT'); await w(20); o.initTime = !/Z ·/.test(box());
      CDU_ACT.gtAvSet('toff', -30); CDU_ACT.gtAvSet('tf', 'UTC'); o.utc = /Z$/.test(gtTimeStr());
      CDU_ACT.switchMode('AVSET'); CDU_ACT.gtAvTab('Units'); await w(20);
      q('#mainContentArea [data-act="gtAvSet"][data-arg*="Meters"], #mainContentArea [data-act="gtAvSet"][data-arg=\'["alt","m"]\']').click(); await w(20);
      o.unit = unitAlt; CDU_ACT.gtAvSet('alt', 'ft');
      CDU_ACT.gtAvTab('Alerts'); await w(20);
      const a0 = inhibAspc; CDU_ACT.gtAvSet('aspc'); o.aspc = [a0 !== inhibAspc, /Arrival Alert/.test(box())]; CDU_ACT.gtAvSet('aspc');
      CDU_ACT.gtAvTab('MFD Fields'); await w(20);
      const b0 = qa('#mainContentArea [data-act="gtAvSet"]')[0].textContent; CDU_ACT.gtAvSet('bar', 0); await w(20);
      o.bar = [b0, qa('#mainContentArea [data-act="gtAvSet"]')[0].textContent];
      CDU_ACT.gtAvSet('bar', 0); for (let i = 0; i < 20 && !/^GS/.test(qa('#mainContentArea [data-act="gtAvSet"]')[0].textContent); i++) CDU_ACT.gtAvSet('bar', 0);
      CDU_ACT.gtAvTab('Audio'); await w(20); o.audio = /Aircraft Sound/.test(box());
      CDU_ACT.gtAvTab('System'); await w(20); o.com = qa('#mainContentArea [data-act="setComSpacing"]').length;

      // Avionics Status — LRU · Database(Sync) · Data Link
      CDU_ACT.switchMode('GT_AVSTAT'); await w(20); o.lru = /GTC 1/.test(box()) && /ONLINE/.test(box());
      CDU_ACT.gtAsTab('Database'); await w(20); o.db = box().includes('AIRAC ' + airacAt().id);
      CDU_ACT.gtDbSync(); o.sync = got.some(m => /DATABASE SYNC/.test(m));
      CDU_ACT.gtAsTab('Data Link'); await w(20); o.dl = /SATCOM/.test(box());

      // ③ Trip Planning — Manual Entry 셈 · Trip Route 표(지어낸 두 지점)
      o.calc = gtTripCalc({ dep: 0, dis: 110, gs: 110, ff: 600, fob: 1500, alt: 0, baro: 1013.25, oat: 15 });
      o.da = [gtDensAlt(0, 1013.25, 15), gtDensAlt(1000, 1013.25, 35)];
      S.wps = [{ ident: 'TSTA', lat: S.lat + 0.2, lon: S.lon }, { ident: 'TSTB', lat: S.lat + 0.4, lon: S.lon + 0.1 }]; S.awp = 0;
      CDU_ACT.switchMode('GT_TRIPPLAN'); CDU_ACT.gtTpTab('Trip Route'); await w(20);
      o.route = qa('#mainContentArea .gt-tp tr').length;
      CDU_ACT.gtTpTab('Manual Entry'); await w(20); const tp0 = box(); CDU_ACT.gtTpAdj('dis', 1); await w(20); o.tpAdj = tp0 !== box() && /Density Altitude/.test(box());
      CDU_ACT.gtTpAdj('dis', -1);

      // ④ Timer — Down 1초 → TIMER EXPIRED 알림 · 그 뒤 위로
      CDU_ACT.switchMode('GT_TIMER'); CDU_ACT.gtTimer('SET', 1); CDU_ACT.gtTimer('GO');
      o.tmr = await until(() => got.includes('TIMER EXPIRED'));
      o.tmrUp = gtTimerVal().up; CDU_ACT.gtTimer('RESET'); CDU_ACT.gtTimer('DIR');

      // ⑤ Scheduled Messages — 1분 뒤(시계를 61초 앞으로 돌려) 알림
      CDU_ACT.switchMode('GT_SCHED'); CDU_ACT.gtSch('PRE', 'FUEL CHECK'); CDU_ACT.gtSch('MIN', -100); CDU_ACT.gtSch('ADD'); await w(20);
      o.sch0 = /FUEL CHECK/.test(box());
      const dn = Date.now; Date.now = () => dn() + 61000;
      try { o.sch = await until(() => got.some(m => /MSG — FUEL CHECK/.test(m)), 3000); } finally { Date.now = dn; }
      const sid = (q('#mainContentArea [data-act="gtSch"][data-arg*="DEL"]') || { dataset: { arg: '[0,0]' } }).dataset.arg;
      CDU_ACT.gtSch('DEL', JSON.parse(sid)[1]); await w(20); o.schDel = !/FUEL CHECK/.test(box().split('NEW MESSAGE')[0]);

      // ⑥ Minimums — EGPWS MINS 와 같은 값 · BARO · OFF · TEMP COMP
      CDU_ACT.switchMode('GT_MINS'); CDU_ACT.gtMinSrc('BARO'); const m0 = kpEg.mins; CDU_ACT.gtMinAdj('mins', 1);
      o.mins = [kpEg.minsType, kpEg.mins - m0];
      CDU_ACT.gtMinSrc('OFF'); o.minsOff = kpEg.mins; CDU_ACT.gtMinSrc('RA'); o.minsBack = [kpEg.minsType, kpEg.mins === m0 + 10];
      o.comp = [gtMinsComp(1000, -15), gtMinsComp(1000, 20)];

      // ⑦ Crew Profile — 만들기 · 활성 · Initialization 에 이름 · 지우기
      CDU_ACT.switchMode('GT_CREW'); CDU_ACT.gtCrew('KB'); ['T', 'S', 'T'].forEach(k => CDU_ACT.gtCrewKey(k)); CDU_ACT.gtCrew('NEW'); await w(20);
      CDU_ACT.switchMode('GT_INIT'); await w(20); o.crew = /Crew Profile\s*TST/.test(box());
      CDU_ACT.gtCrew('DEL', 'TST'); CDU_ACT.switchMode('GT_INIT'); await w(20); o.crewDel = /Crew Profile\s*Default/.test(box());

      // ⑧ GPS Status · FMS Sensors — GPS 끊김(66-gnss)이면 위성 없음 · 추측항법 오차를 Lat/Lon 갱신으로 줄인다
      CDU_ACT.switchMode('GT_GPS'); await w(20); o.gpsOk = [/3D SBAS NAV/.test(box()), qa('#mainContentArea .gt-sky circle').length > 2, gtGpsSats().filter(s => s.use).length];
      gnssSet('LOSS'); gnss.t = 2250; gnss.err = 3;
      CDU_ACT.switchMode('GT_GPS'); await w(20); o.gpsLoss = [/NO SIGNAL/.test(box()), gtGpsSats().filter(s => s.use).length];
      CDU_ACT.switchMode('GT_FMSS'); await w(20); o.fms0 = [/DR/.test(box()), /UNABLE RNP/.test(box())];
      o.wpt = CDU_ACT.gtFmsUpd('WPT');
      o.ll = [CDU_ACT.gtFmsUpd('LATLON'), +gnss.err.toFixed(2), got.some(m => /FMS POSITION UPDATED/.test(m))];
      gnssSet('OK'); o.fmsOk = CDU_ACT.gtFmsUpd('VORDME');

      // ⑨ Backlight · Screen Cleaning(노브 누름으로 끝)
      CDU_ACT.switchMode('GT_BKLT'); CDU_ACT.gtBklt('MODE', 'NVIS'); o.bklt = litCfg.cdu; CDU_ACT.gtBklt('MODE', keep.lit);
      CDU_ACT.gtUtilGo('CLEAN'); o.clean = !!q('#gt-clean');
      const md = cduMode(); cduKnobOp('R', 'rot', 1); o.cleanKnob = [!!q('#gt-clean'), cduMode() === md];
      cduKnobOp('R', 'push'); o.cleanEnd = !q('#gt-clean');

      // ⑩ 도착 경보 — 마지막 지점 Arrival Distance 안
      S.wps = [{ ident: 'TSTZ', lat: S.lat + 0.005, lon: S.lon }]; S.awp = 0; S.running = true;
      o.arr = await until(() => got.some(m => /ARRIVING AT TSTZ/.test(m)), 3000);
      S.running = keep.run;

      // ⑪ 정비 Config Mode — 장마다 항목 · Fan Control 누름 · Restart Options > Normal 로 나온다(흰수리)
      if (o.kuh) {
        cfgEnter();
        const go = name => { while (CFG_PAGES[cfgMode.page] !== name) kuhKnob('R', 'rot', 1); };
        go('Fan Control'); kuhKnob('R', 'push'); const f0 = cfgMode.fanAuto; kuhKnob('R', 'push');
        o.fan = [cfgMode.in, f0 !== cfgMode.fanAuto, _cfgItems().map(i => i[0]).join('|')];
        for (let i = 0; i < 10; i++) kuhKnob('R', 'rotIn', 1);
        o.back = _cfgItems()[cfgMode.item][0]; kuhKnob('R', 'push'); o.backOut = !cfgMode.in;
        go('Database Status'); kuhKnob('R', 'push'); o.dbCfg = String(_cfgItems()[0][1]()) === airacAt().id; kuhKnob('R', 'rotIn', 10); kuhKnob('R', 'push');
        go('Restart Options'); kuhKnob('R', 'push'); kuhKnob('R', 'push'); o.cfgExit = [cfgMode.on, maint.step];
        cfgMode.fanAuto = true;
      }
      // 기능 찾기 — 항목이 있고 그 화면으로 간다
      const fgo = k => { gtFind(k); return cduMode(); };
      o.find = ['TRIP', 'TIMER', 'MINS', 'GPS', 'FMSS', 'AVSET', 'AVSTAT', 'UTIL'].map(fgo);
      o.findItems = ['UTIL', 'TRIP', 'TIMER', 'MINS', 'GPS', 'FMSS', 'AVSET', 'AVSTAT'].every(k => FIND_ITEMS.some(x => x[1] === 'gtFind' && (x[3] || [])[0] === k));
    } finally {
      window.cduNotify = n0;
      Object.assign(S, { wps: keep.wps, awp: keep.awp, running: keep.run });
      setUnit('alt', keep.alt); if (inhibAspc !== keep.aspc) toggleInhib('aspc');
      Object.assign(kpEg, { mins: keep.mins, minsType: keep.mt, tcomp: keep.tc }); gnssSet('OK'); gtClean(false);
      CDU_ACT.switchMode('HOME');
    }
    o.got = got.slice(0, 12);
    return o;
  });

  t.ok(r.menu[0] >= 14 && !r.menu[1].length && r.menu[2] && r.menu[3] === 'UTIL', `Utilities — 실기 14 칸 + 단위 계산기(${r.menu[0]}칸 · 빠진 것 ${r.menu[1].join(', ') || '없음'})`);
  t.ok(r.wb === 'PERF' && r.fuel[0] === 'UTIL' && r.fuel[1] === 'FUELEND', `Weight and Fuel → PERF · Fuel Calculations → 연료 계산(${r.wb} · ${r.fuel})`);
  t.ok(r.setup[0] === 'GT_SETUP' && r.setup[1].join('|').includes('Avionics Settings') && r.setup[1].join('|').includes('Avionics Status'), `Setup — Avionics Settings · Status (${r.setup[1]})`);
  t.ok(r.tabs.length === 5 && r.tabs[0] === 'System' && r.tabs.every(s => !s.endsWith('*')), `Avionics Settings 다섯 탭 모두 고를 수 있다 (${r.tabs})`);
  t.ok(r.time[0] && r.time[1] && r.initTime && r.utc, `System — Local 24 · 시간 차 +30분 · Initialization 시각도 Local · 다시 UTC (${r.time} · ${r.initTime} · ${r.utc})`);
  t.ok(r.unit === 'm' && r.aspc[0] && r.aspc[1], `Units — 고도 m(⚙ 단위와 같은 값) · Alerts — 공역 경보 켬/억제 (${r.unit} · ${r.aspc})`);
  t.ok(r.bar[0] !== r.bar[1] && /^GS/.test(r.bar[0]) && r.audio && r.com === 2, `MFD Fields — 눌러 항목 바꾸기(${r.bar.join(' → ')}) · Audio · COM 간격 단추 ${r.com}`);
  t.ok(r.lru && r.db && r.sync && r.dl, `Avionics Status — LRU · Database AIRAC · Sync 알림 · Data Link (${r.lru} · ${r.db} · ${r.sync} · ${r.dl})`);
  t.ok(Math.abs(r.calc.ete - 3600) < 1 && Math.abs(r.calc.req - 600) < 1 && Math.abs(r.calc.rem - 900) < 1 && Math.abs(r.calc.end - 9000) < 1 && Math.abs(r.calc.rng - 275) < 1,
    `Trip Planning — 110NM · 110kt → ETE 1:00 · 연료 600 · 남는 900 · 체공 2:30 · 거리 275NM (${Math.round(r.calc.ete)} · ${Math.round(r.calc.req)} · ${Math.round(r.calc.end)} · ${Math.round(r.calc.rng)})`);
  t.ok(Math.abs(r.da[0]) < 5 && r.da[1] > 3400 && r.da[1] < 3800, `밀도 고도 — ISA 해면 0ft · 1,000ft 35°C ≈ 3,600ft (${r.da})`);
  t.ok(r.route === 3 && r.tpAdj, `Trip Route — 남은 두 지점 줄 · Manual Entry ± (${r.route} · ${r.tpAdj})`);
  t.ok(r.tmr && r.tmrUp, `Timer — Down 이 다 내려가면 TIMER EXPIRED 알림 · 그 뒤 위로 센다 (${r.tmr} · ${r.tmrUp})`);
  t.ok(r.sch0 && r.sch && r.schDel, `Scheduled Messages — 1분 뒤 알림 · 지우기 (${r.sch0} · ${r.sch} · ${r.schDel})`);
  t.ok(r.mins[0] === 'BARO' && r.mins[1] === 10 && r.minsOff === 0 && r.minsBack[0] === 'RA' && r.minsBack[1], `Minimums — BARO +10 · OFF 는 0 · Radio Alt 로 되돌리면 값이 돌아온다 (${r.mins} · ${r.minsOff} · ${r.minsBack})`);
  t.ok(r.comp[0] === 1112 && r.comp[1] === 1000, `TEMP COMP — 목적지 −15°C 면 1,000 → 1,112ft · ISA 보다 따뜻하면 그대로 (${r.comp})`);
  t.ok(r.crew && r.crewDel, `Crew Profile — 만든 이름이 Initialization 에 · 지우면 Default (${r.crew} · ${r.crewDel})`);
  t.ok(r.gpsOk[0] && r.gpsOk[1] && r.gpsOk[2] > 4 && r.gpsLoss[0] && r.gpsLoss[1] === 0, `GPS Status — 정상 3D NAV · 하늘 보기 · 끊기면 NO SIGNAL (${r.gpsOk} · ${r.gpsLoss})`);
  t.ok(r.fms0[0] && r.fms0[1] && r.wpt === false && r.ll[0] && r.ll[1] === 0.25 && r.ll[2] && r.fmsOk === false,
    `FMS Sensors — GPS 끊김 DR · EPE 3NM > RNP → UNABLE · 지점 밖이면 Waypoint 갱신 안 됨 · Lat/Lon 갱신 0.25NM · GPS 정상이면 필요 없음 (${r.fms0} · ${r.wpt} · ${r.ll} · ${r.fmsOk})`);
  t.ok(r.bklt === 'NVIS' && r.clean && r.cleanKnob[0] && r.cleanKnob[1] && r.cleanEnd, `Backlight NVIS · Screen Cleaning — 노브 돌림은 막고 누름으로 끝 (${r.bklt} · ${r.cleanKnob} · ${r.cleanEnd})`);
  t.ok(r.findItems && r.find.join() === 'GT_TRIPPLAN,GT_TIMER,GT_MINS,GT_GPS,GT_FMSS,AVSET,GT_AVSTAT,UTIL', `기능 찾기 — Utilities 화면 여덟 (${r.find})`);
  t.ok(r.arr, `Alerts — Arrival Alert: 마지막 지점 2NM 안 → ARRIVING AT (${r.got.join(' / ')})`);
  if (r.kuh) {
    t.ok(r.fan[0] && r.fan[1] && /Fan Mode\|Fan 1\|Fan 2\|◀ Back/.test(r.fan[2]) && r.back === '◀ Back' && r.backOut, `Config Mode — Fan Control 항목 · 누름 실행 · ◀ Back 으로 나옴 (${r.fan} · ${r.back})`);
    t.ok(r.dbCfg && r.cfgExit[0] === false && r.cfgExit[1] === 'SYS_MAINT', `Config Mode — Database Status AIRAC · Restart Options > Normal 로 끝 (${r.dbCfg} · ${r.cfgExit})`);
  }
}
