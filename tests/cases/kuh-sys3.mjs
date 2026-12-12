// 흰수리 계통 3(36h-kuhsys3.js) — 사용자가 올린 '20대 주제 1페이지 기술 요약서'의 9 ~ 14 와 맞춰 본다
//   방빙(착빙 강도 · 6계통 · FADEC 자동 차단 · TQ 10% · 지상 점검 · 2/REV · 피토 AUTO · SLD) · 자동회전 강평 · 착수(30 kt · 300 fpm · 자세 · 정풍 · 실린더) ·
//   비상부주(입수 감지기 인접/대각선 · FLOAT 수동 5초 · 400 ft 수동 전개 · 팽창 뒤 활주 · 재이륙) · AFCS(Level-off 150/80 · 경사 22° · FLY-UP · G/A 해제) ·
//   호이스트(250 ft · PILOT OVERRIDE · 펜던트 · 감속 구역 · AC-ESS 2 · 고착 · 강하율) · 성능(지상 연료 · OEI 상한 고도) · 🛟 창
export const name = '흰수리 계통 3';

export async function run(page, t) {
  const r = await page.evaluate(() => {
    const o = {}, said = [], _ut = uiToast;
    const so = simModeOn; if (!simModeOn) toggleSimMode(true);
    frameOff('kuhSys3');                                                  // 박자가 끼어들지 않게 — 아래에서 kuhSys3Tick 으로 시간을 넣는다
    const OV = ['engAi1', 'engAi2', 'wsPlt', 'wsCplt', 'wireCutter', 'pitotHeat', 'bdiPwr', 'floatDeploy', 'fltArmSw', 'hoistEnable', 'gen1', 'gen2'], ov0 = {};
    OV.forEach(k => { ov0[k] = ovhdState[k]; });
    const keep = { alt: S.alt, spd: S.spd, vs: S.vs, pit: S.pit, hdg: S.hdg, run: S.running, lat: simLat, gnd: _simOnGnd, wd: windDir, ws: windSpd, oat: window._oatSurfaceC,
      rain: env.rain, cond: envIce.cond, acc: envIce.acc, sheds: bdi.sheds, bst: bdi.st, eng: simEng, hf: hoistFt, dl: simDitchLast, selVS, selCrht };
    let T = 1; kuhSys3Tick(T);
    const step = s => { for (let i = 0; i < Math.max(1, Math.round(s * 10)); i++) kuhSys3Tick(T += 100); };
    const toast = re => said.some(m => re.test(m));
    const chk = k => kuhLimChecks().find(c => c[0] === k) || null;
    const ra = ft => { S.alt = radarGroundFt() + ft; };
    try {
      uiToast = m => { said.push(String(m)); };
      o.kuh = !!KUH_HUMS;
      o.db = ['lwcT', 'lwcL', 'lwcM', 'aiCutOat', 'aiCutT1', 'aiTqMin', 'aiGndChk', 'efsAgl', 'ditchKt', 'ditchFpm', 'afBankMax', 'afLvlVs', 'afLvlGs', 'hoistLen', 'hoistPilot', 'hoistCrew', 'hoistGw'].map(kuhLimV);
      o.grp = ['방빙', '자동회전', '비상부주', 'AFCS', '호이스트', '성능'].every(g => Object.values(KUH_LIM).some(x => x.grp === g));
      // ── ⑨ 방빙 ──
      o.sev = [0, 0.2, 0.4, 0.8, 1.1].map(kuhIceSev).join('');
      Object.assign(ovhdState, { engAi1: 'ON', engAi2: 'ON', wsPlt: 'ON', wsCplt: 'ON', wireCutter: 'ON', pitotHeat: 'AUTO', bdiPwr: 'ON' }); bdi.st = 'READY';
      o.sys = kuhIceSys().map(s => s[1] ? 1 : 0).join('');
      ovhdState.wireCutter = 'OFF'; o.sysWc = kuhIceSys().map(s => s[1] ? 1 : 0).join(''); ovhdState.wireCutter = 'ON';
      _simOnGnd = true; o.pitGnd = kuhPitotPct(); _simOnGnd = false; ra(1000); o.pitAir = kuhPitotPct();
      ovhdState.pitotHeat = 'OFF'; o.pitOff = kuhPitotPct(); ovhdState.pitotHeat = 'AUTO';
      // FADEC 자동 차단 — 공중 외기 15°C 초과
      window._oatSurfaceC = 30; step(0.2);
      o.cut = { c1: kuhIce.cut[1], on1: engAiOn(1), sw: ovhdState.engAi1, said: toast(/ENG ANTI ICE 자동 차단/) };
      window._oatSurfaceC = 5; step(0.2); o.cut.back = engAiOn(1);
      // T1 13°C 이상(외기 14 — 15 아래지만 T1 으로 끊긴다)
      window._oatSurfaceC = 14 + 1.98 * S.alt / 1000; step(0.2); o.cutT1 = kuhIce.cut[1];
      window._oatSurfaceC = 5; step(0.2);
      // 엔진 TQ 10% 이하 — 방빙 제한(공중)
      o.prot = [appHookPipe('iceEngProt', true, 1, { tq: 5, ng: 90 }), appHookPipe('iceEngProt', true, 1, { tq: 50, ng: 95 })];
      // 지상 점검 — 60초 넘게 켜 두면 안내
      _simOnGnd = true; envIce.cond = false; step(61); o.gnd = toast(/점검은 60초 안에 OFF/);
      _simOnGnd = false;
      // 블레이드 제빙 뒤 2/REV 10~30초
      envIce.acc = 0.2; step(0.2); bdi.sheds++; step(0.1);
      o.vib = { t: kuhIce.vibT, amp: appHookPipe('iceVib', 0) };
      kuhIce.vibT = 0; envIce.acc = 0;
      // 초과 기록 — 계통 미작동 · 어는 비
      envIce.cond = true; ovhdState.wireCutter = 'OFF';
      const ices = chk('ICES'); o.ices = ices && ices[4] ? { z: ices[4].z, allow: ices[4].allow, wc: /전선 절단기/.test(ices[4].lim) } : null;
      ovhdState.wireCutter = 'ON'; envIce.cond = false;
      env.rain = 1; window._oatSurfaceC = 0;
      const sld = chk('SLD'); o.sld = sld && sld[4] ? sld[4].z : null;
      env.rain = keep.rain; window._oatSurfaceC = 5;
      // ── ⑩ 자동회전 강평 ──
      simEng = 0; ra(1500); S.spd = 75; S.vs = -2200; step(3);
      simAuto.flareAgl = 100; simAutoTouchdown(-200, 5);
      o.auto = kuhAuto.last ? { ias: Math.round(kuhAuto.last.ias), nrOk: kuhAuto.last.nrOk, said: toast(/자동회전 강평 — 활공 75 KIAS · 최소 강하율/) && toast(/플레어 알맞음\(100 ft\)/) } : null;
      simEng = 2; S.vs = 0;
      // ── ⑩ 착수(걸이 simDitchGrade) ──
      kuhSys3Clear(); ovhdState.fltArmSw = 'ARMED'; _simOnGnd = true; S.pit = 3; windSpd = 0;
      const D = x => Object.assign({ vs: 200, spd: 20, armed: true, sea: 1, seaMax: 4 }, x);
      const G = (x, g0) => appHookPipe('simDitchGrade', g0 || '성공 — 플로트 전개', D(x));
      o.dOk = G(); o.dHow = kuhEfs.how;
      o.dFpm = G({ vs: 350 }); o.dKt = G({ spd: 35 });
      S.pit = 10; o.dPit = G(); S.pit = 3;
      windSpd = 20; windDir = normA(S.hdg + 90); o.dWind = G(); windSpd = 0;
      kuhEfs.cylLow[0] = true; o.dCyl = G(); kuhEfs.cylLow[0] = false;
      ovhdState.fltArmSw = 'OFF'; kuhEfsReset(); o.dOff = G({ armed: false }, '전복 · 침수 — 플로트 미전개(ARMED 아님)'); ovhdState.fltArmSw = 'ARMED';
      // ── ⑪ 비상부주 — 입수 감지기 ──
      o.adj = kuhEfsAuto().adj;
      kuhEfs.fail.FL = true; kuhEfs.fail.FR = true; o.adjFront = kuhEfsAuto().adj;         // 뒤 둘이 남는다 — 인접
      kuhEfs.fail.FR = false; kuhEfs.fail.RR = true; const A2 = kuhEfsAuto(); o.diag = { adj: A2.adj, diag: A2.diag };   // FR · RL — 대각선
      // 대각선만 — 대기 → FLOAT 수동(5초 안)
      ovhdState.floatDeploy = 'NORM'; step(0.1);
      o.wait = G(); simDitchLast = { vs: 200, spd: 20, armed: true, grade: o.wait };
      ovhdState.floatDeploy = 'DEPLOY'; step(0.1);
      o.manual = { grade: simDitchLast.grade, how: kuhEfs.how, wait: kuhEfs.wait };
      // 착수 뒤 재이륙 — 기록
      _simOnGnd = false; ra(50); step(0.1); const dt = chk('DTKO'); o.dtko = dt && dt[4] ? dt[4].z : null; o.dtkoSaid = toast(/착수 뒤 재이륙/);
      // 대기 — 5초 안에 안 누르면 전복 · 침수(비행 멈춤)
      _simOnGnd = true; ovhdState.floatDeploy = 'NORM'; step(0.1); kuhEfsReset();
      S.running = true; o.wait2 = G(); simDitchLast = { vs: 200, spd: 20, armed: true, grade: o.wait2 };
      step(5.3); o.timeout = { grade: simDitchLast.grade, run: S.running };
      S.running = keep.run;
      Object.keys(kuhEfs.fail).forEach(k => { kuhEfs.fail[k] = false; }); kuhEfsReset();
      // 실린더 압력 — 외기별 표
      o.cyl = [kuhEfsCylRange(-40), kuhEfsCylRange(20), kuhEfsCylRange(60), kuhEfsCylRange(40)].map(c => c.lo + '~' + c.hi);
      kuhEfs.cylLow[1] = true; const cy = kuhEfsCyl(20); o.cylLow = cy[1] < 2855 && cy[0] >= 2855; kuhEfs.cylLow[1] = false;
      // 수동 전개 — 400 ft AGL 넘는 순항에서는 기록
      _simOnGnd = false; ra(1000); S.spd = 80; step(0.1);
      ovhdState.floatDeploy = 'DEPLOY'; step(0.1);
      const ed = chk('EFSD'); o.efsd = { z: ed && ed[4] ? ed[4].z : null, how: kuhEfs.how };
      // 팽창 뒤 지상 활주
      _simOnGnd = true; S.spd = 5; simLat = 0; const et = chk('EFST'); o.efst = et && et[4] ? et[4].z : null;
      S.spd = 1; const et2 = chk('EFST'); o.efst1 = et2 ? et2[4] : 'none';
      ovhdState.floatDeploy = 'NORM'; step(0.1); kuhEfsReset();
      // ── ⑫ AFCS ──
      o.bank = stdRateBank(200);
      _simOnGnd = false; S.spd = 80; ra(140);
      altHoldOn = false; gaOn = false; tdOn = false; vsModeOn = true; altArmed = false; selVS = -1000; step(0.1);
      o.lvl = { alt: altHoldOn, vs: vsModeOn, said: toast(/RA 150 ft: VS 강하 → ALT/) };
      altHoldOn = false; gsOn = true; ra(70); step(0.1);
      o.gs = { gs: gsOn, alt: altHoldOn, said: toast(/GS 강하 RA 80 ft/) };
      altHoldOn = false; crhtOn = true; hhtOn = false; selCrht = 250; ra(180); step(0.1);
      o.fly = { on: kuhAf.flyUp, said: toast(/CR\.HT FLY-UP/) };
      crhtOn = false; step(0.1); o.fly.off = kuhAf.flyUp;
      ra(500); gaOn = true; simEng = 1; step(0.1);
      o.ga = { ga: gaOn, said: toast(/G\/A 자동 해제/) };
      simEng = 2;
      // ── ⑬ 호이스트 ──
      o.hMax = hoistMaxFt();
      const R = (src, ft) => { hoistFt = ft; return Math.round(hoistRate(src, 1) * 60); };
      o.hRate = [R('pilot', 100), R('crew', 100), R('pilot', 0), R('crew', 245)];
      kuhHoist.crewFpm = 325; o.hCrew325 = R('crew', 100); kuhHoist.crewFpm = 250;
      kuhHoistJam(true); o.hJam = { r: R('pilot', 100), said: toast(/HOIST CBL\/TEMP/) }; kuhHoistJam(false);
      ovhdState.hoistEnable = 'ON'; o.hPw = hoistPowered();
      ovhdState.gen1 = 'OFF'; ovhdState.gen2 = 'OFF'; o.hPwBatt = { pw: hoistPowered(), ac: kuhBusOn('acEss2') };
      ovhdState.gen1 = ov0.gen1; ovhdState.gen2 = ov0.gen2;
      _simOnGnd = false; ra(100); hoistFt = 50; S.vs = -1200;
      const hr = chk('HROD'); o.hrod = hr && hr[4] ? hr[4].z : null;
      S.vs = -500; const hr2 = chk('HROD'); o.hrodOk = hr2 ? hr2[4] : 'none';
      o.hgw = !!chk('HGW');
      S.vs = 0; hoistFt = 0;
      // ── ⑭ 성능 ──
      o.ff = [kuhGndFf(0, 0), kuhGndFf(14000, 0), kuhGndFf(0, 20, 2, true)].map(f => [f.idle, f.fly, f.apu].join('/'));
      const PD = CDU_PERF.perfData, a0 = PD.alt, t0 = PD.temp;
      const C = kuhOeiCeiling();
      o.ceil = { ceil: C.ceil, over: C.over, n: C.pts.length, restored: PD.alt === a0 && PD.temp === t0, falls: C.pts[0][1] == null || C.pts[C.pts.length - 1][1] == null || C.pts[0][1] > C.pts[C.pts.length - 1][1] };
      // ── 🛟 창 ──
      _simOnGnd = true; ra(0);
      kuhSys3Open('ice');
      const wr = document.getElementById('kuhsys3-wrap');
      o.win = { open: wr.style.display === 'flex', ice: /엔진 방빙/.test(wr.textContent) && /착빙 강도/.test(wr.textContent) };
      wr.querySelector('[data-k3="tab:efs"]').click(); o.win.efs = /입수 감지/.test(wr.textContent);
      wr.querySelector('[data-k3="sens:FL"]').click(); o.win.fl = kuhEfs.fail.FL; o.win.cnt = kuhSys3Count();
      wr.querySelector('[data-k3="sens:FL"]').click(); o.win.fl2 = kuhEfs.fail.FL;
      wr.querySelector('[data-k3="tab:auto"]').click(); o.win.auto = /최소 강하율/.test(wr.textContent);
      wr.querySelector('[data-k3="tab:afcs"]').click(); o.win.afcs = /FLY-UP/.test(wr.textContent) && /T-DOWN/.test(wr.textContent);
      wr.querySelector('[data-k3="tab:hoist"]').click(); wr.querySelector('[data-k3="crew:100"]').click(); o.win.crew = kuhHoist.crewFpm;
      wr.querySelector('[data-k3="crew:250"]').click();
      wr.querySelector('[data-k3="tab:perf"]').click(); wr.querySelector('[data-k3="ceil"]').click();
      o.win.perf = /OEI 상한 고도/.test(wr.textContent) && /(\d,?\d{3} ft|넘음)/.test(wr.textContent) && /IDLE/.test(wr.textContent);
      wr.querySelector('[data-k3="x"]').click(); o.win.closed = wr.style.display !== 'flex';
      o.menu = SCN_EMG.some(x => x[1] === 'kuhSys3Open') && FIND_ITEMS.some(x => x[1] === 'kuhSys3Open');
    } finally {
      kuhSys3Clear(); kuhIce.vibT = 0; kuhHoist.crewFpm = 250;
      OV.forEach(k => { if (ov0[k] === undefined) delete ovhdState[k]; else ovhdState[k] = ov0[k]; });
      Object.assign(S, { alt: keep.alt, spd: keep.spd, vs: keep.vs, pit: keep.pit, hdg: keep.hdg, running: keep.run });
      simLat = keep.lat; _simOnGnd = keep.gnd; windDir = keep.wd; windSpd = keep.ws; window._oatSurfaceC = keep.oat;
      env.rain = keep.rain; envIce.cond = keep.cond; envIce.acc = keep.acc; bdi.sheds = keep.sheds; bdi.st = keep.bst;
      simEng = keep.eng; hoistFt = keep.hf; simDitchLast = keep.dl; selVS = keep.selVS; selCrht = keep.selCrht;
      altHoldOn = false; gaOn = false; vsModeOn = false; gsOn = false; crhtOn = false;
      uiToast = _ut;
      frameOn('kuhSys3', kuhSys3Tick, 10);
      if (!so) toggleSimMode(false);
    }
    return o;
  });
  t.ok(r.kuh, '흰수리(aw189)');
  t.eq(JSON.stringify(r.db), JSON.stringify([0.25, 0.5, 1, 15, 13, 10, 60, 400, 30, 300, 22, 150, 80, 250, 100, 325, 19200]),
    '한계 DB — LWC 0.25/0.5/1.0 · FADEC 차단 15°C · T1 13°C · TQ 10% · 지상 60초 · 부주 400 ft · 착수 30 kt · 300 fpm · 경사 22° · Level-off 150/80 · 호이스트 250 ft · 100 · 325 fpm · 19,200 lb');
  t.ok(r.grp, '한계 표 그룹 — 방빙 · 자동회전 · 비상부주 · AFCS · 호이스트 · 성능');
  // ⑨
  t.eq(r.sev, '—TLMH', `착빙 강도 — 0 · 0.2 · 0.4 · 0.8 · 1.1 g/m³ → —TLMH (${r.sev})`);
  t.eq(r.sys, '111111', `방·제빙 6계통 — 모두 켜면 모두 작동 (${r.sys})`);
  t.eq(r.sysWc, '111110', `전선 절단기 방빙 OFF — 여섯째만 안 됨 (${r.sysWc})`);
  t.ok(r.pitGnd === 50 && r.pitAir === 100 && r.pitOff === 0, `피토 히터 AUTO — 지상 50 · 공중 100 · OFF 0 (${r.pitGnd} · ${r.pitAir} · ${r.pitOff})`);
  t.ok(r.cut.c1 && !r.cut.on1 && r.cut.sw === 'ON' && r.cut.said, `FADEC 자동 차단 — 공중 외기 15°C 초과면 스위치 ON 그대로 엔진 방빙이 꺼진다 (${JSON.stringify(r.cut)})`);
  t.ok(r.cut.back, '외기가 내려가면 다시 작동');
  t.ok(r.cutT1, 'T1 13°C 이상이어도 자동 차단');
  t.ok(r.prot[0] === false && r.prot[1] === true, `엔진 TQ 10% 이하 — 방빙 제한 (${r.prot})`);
  t.ok(r.gnd, '지상 ENG ANTI ICE — 60초 넘게 켜 두면 OFF 안내');
  t.ok(r.vib.t >= 9.8 && r.vib.t <= 30 && r.vib.amp > 0, `블레이드 제빙 뒤 약한 2/REV 10~30초 (${r.vib.t.toFixed(1)}초 · ${r.vib.amp.toFixed(3)})`);
  t.ok(r.ices && r.ices.z === 'yel' && r.ices.allow === 60 && r.ices.wc, `착빙 중 방·제빙 계통 미작동 — 1분 넘으면 초과 기록 (${JSON.stringify(r.ices)})`);
  t.eq(r.sld, 'red', '과냉각 어는 비(비 · 외기 0°C 이하) — 비행 금지 기록');
  // ⑩
  t.ok(r.auto && r.auto.ias === 75 && r.auto.nrOk && r.auto.said, `자동회전 강평 — 활공 75 KIAS(최소 강하율) · NR · 플레어 100 ft (${JSON.stringify(r.auto)})`);
  t.ok(/^성공/.test(r.dOk) && r.dHow === 'auto', `착수 — 감지기 정상이면 자동 전개 · 성공 (${r.dOk})`);
  t.ok(/플로트 손상 — 너무 세게/.test(r.dFpm) && /플로트 손상 — 너무 세게/.test(r.dKt), `착수 — 300 fpm · 30 kt 넘으면 손상 (${r.dFpm} · ${r.dKt})`);
  t.ok(/자세 피치 10°/.test(r.dPit), `착수 자세 — 수평 ~ 5° 밖이면 손상 (${r.dPit})`);
  t.ok(/^성공/.test(r.dWind) && /정풍 아님/.test(r.dWind), `착수 — 측풍이면 정풍 아님 표시 (${r.dWind})`);
  t.ok(/1번 부주 팽창 부족/.test(r.dCyl), `실린더 압력 낮음 — 전복 (${r.dCyl})`);
  t.ok(/ARMED 아님/.test(r.dOff), `ARMED 아니고 펴지 않았으면 원래 판정 그대로 (${r.dOff})`);
  // ⑪
  t.ok(r.adj && r.adjFront && !r.diag.adj && r.diag.diag, `입수 감지기 — 넷 · 뒤 둘(인접)은 자동 전개 · 대각선 둘만은 안 됨 (${JSON.stringify(r.diag)})`);
  t.ok(/^대기/.test(r.wait) && /대각선/.test(r.wait), `대각선만 — 대기 · 5초 안에 FLOAT 수동 (${r.wait})`);
  t.ok(/^성공/.test(r.manual.grade) && /FLOAT 수동/.test(r.manual.grade) && r.manual.how === 'ditch' && r.manual.wait === 0, `FLOAT 가드를 누르면 펴져 성공 (${r.manual.grade})`);
  t.ok(r.dtko === 'red' && r.dtkoSaid, '착수 뒤 재이륙 — 초과 기록');
  t.ok(/^전복 · 침수 — 플로트 미전개\(입수 감지 실패/.test(r.timeout.grade) && r.timeout.run === false, `5초 안에 안 누르면 전복 · 침수 · 비행 멈춤 (${r.timeout.grade})`);
  t.eq(r.cyl.join(' '), '2255~2562 2855~3189 3254~3606 3055~3398', `실린더 압력 — −40 · +20 · +60°C 표 · 40°C 는 사이 (${r.cyl.join(' ')})`);
  t.ok(r.cylLow, '실린더 압력 낮음 고장 — 정상 범위 아래로');
  t.ok(r.efsd.z === 'red' && r.efsd.how === 'manual', `400 ft AGL 넘는 순항에서 FLOAT 수동 전개 — 기록 (${JSON.stringify(r.efsd)})`);
  t.ok(r.efst === 'red' && r.efst1 === null, `팽창 뒤 지상 활주(3 kt 넘음) — 기록 · 1 kt 는 괜찮음 (${r.efst} · ${JSON.stringify(r.efst1)})`);
  // ⑫
  t.eq(r.bank, 22, `HDG · NAV 최대 경사 22° (${r.bank})`);
  t.ok(r.lvl.alt && !r.lvl.vs && r.lvl.said, `VS 강하 — RA 150 ft 에서 ALT 로 (${JSON.stringify(r.lvl)})`);
  t.ok(!r.gs.gs && r.gs.alt && r.gs.said, `GS 강하 — RA 80 ft 에서 ALT 로 (${JSON.stringify(r.gs)})`);
  t.ok(r.fly.on && r.fly.said && !r.fly.off, `CR.HT 기준 250 ft · RA 180 ft — FLY-UP (${JSON.stringify(r.fly)})`);
  t.ok(!r.ga.ga && r.ga.said, `한 엔진 고장 — G/A 자동 해제 (${JSON.stringify(r.ga)})`);
  // ⑬
  t.eq(r.hMax, 250, '호이스트 케이블 가용 250 ft');
  t.eq(r.hRate.join('/'), '100/250/50/50', `호이스트 빠르기 — PILOT 100 · 펜던트 250 · 10 ft 안 · 240 ft 넘음 감속 50 fpm (${r.hRate.join('/')})`);
  t.eq(r.hCrew325, 325, '펜던트 최대 325 fpm');
  t.ok(r.hJam.r === 0 && r.hJam.said, '케이블 고착(CBL/TEMP) — 움직이지 않고 안내');
  t.ok(r.hPw === true && r.hPwBatt.pw === r.hPwBatt.ac, `호이스트 전원 — AC-ESS BUS 2 를 따른다 (${r.hPw} · 배터리 단독 ${JSON.stringify(r.hPwBatt)})`);
  t.ok(r.hrod === 'red' && r.hrodOk === null && r.hgw, `호이스트 중 강하율 1,000 fpm 넘음 — 기록 · 총중량 감시 (${r.hrod} · ${JSON.stringify(r.hrodOk)})`);
  // ⑭
  t.eq(r.ff.join(' '), '332/557/116 217/420/73 451/680/118', `지상 연료 — 표 4.8-1 해면 · 14,000 ft · 20°C + 방빙 둘 + 히터 (${r.ff.join(' ')})`);
  t.ok(r.ceil.n === 15 && r.ceil.restored && r.ceil.falls && (r.ceil.over || (r.ceil.ceil >= 0 && r.ceil.ceil <= 14000)),
    `OEI 상한 고도 — 0 ~ 14,000 ft 훑기 · PERF 값은 되돌림 (${r.ceil.over ? '14,000 ft 넘음' : r.ceil.ceil + ' ft'})`);
  // 창
  t.ok(r.win.open && r.win.ice && r.win.efs && r.win.auto && r.win.afcs && r.win.perf && r.win.closed, `🛟 창 — 방빙 · 비상부주 · 자동회전 · AFCS · 성능 탭 (${JSON.stringify(r.win)})`);
  t.ok(r.win.fl && r.win.cnt === 1 && !r.win.fl2 && r.win.crew === 100, '창 — 감지기 고장 넣고 빼기 · 펜던트 빠르기');
  t.ok(r.menu, '🎬 시나리오 🚨 비상절차 · 🔍 기능 찾기에 있다');
}
