// 훈련 보강 4 — 계기 고장 · Bell 엔진 계통 고장 · 브라운아웃 · 교통(TCAS) · METAR 환경 · 리드백 · 설정 · 도구 메뉴 · 다른 기기 교관 연결(WebRTC)
import { reopenApp, appStarted } from '../lib/env.mjs';
export const name = '훈련 보강 4';

export async function run(page, t) {
  // ── 계기 고장 — 그리는 동안만 바꿔 보이고 비행 값은 그대로 ──
  const I = await page.evaluate(() => {
    const o = {}; selectPanel('left', 'pfd', true);
    S.spd = 100; S.alt = 2000; S.vs = 0; S.pit = 0; S.bnk = 0; S.hdg = 90;
    instFailSet('asi', true); instFailSet('alt', true); instFailSet('ahrs', true); instFailSet('hdg', true, 20);
    S.spd = 140; S.alt = 3000; S.bnk = 25; S.hdg = 100;
    const seen = [], oT = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (x, ...a) { seen.push(String(x)); return oT.call(this, x, ...a); };
    let during = null; const f0 = drawAI; drawAI = function (...a) { during = { spd: S.spd, alt: S.alt, bnk: S.bnk, hdg: S.hdg }; return f0.apply(this, a); };
    try { drawPFD(); } finally { CanvasRenderingContext2D.prototype.fillText = oT; drawAI = f0; }
    o.during = during; o.after = { spd: S.spd, alt: S.alt, bnk: S.bnk, hdg: S.hdg }; o.attFail = seen.includes('ATT FAIL');
    ['asi', 'alt', 'ahrs', 'hdg'].forEach(k => instFailSet(k, false)); o.clear = !instFailAny();
    return o;
  });
  t.ok(I.during && I.during.spd === 100 && I.during.alt === 2000 && I.during.bnk === 0 && I.during.hdg === 120 && I.attFail,
    `계기 고장 — 속도계 100kt · 고도계 2,000ft 에 굳고 · AHRS 자세가 굳어 ATT FAIL · 나침반 +20° (그릴 때 ${I.during && I.during.spd}kt · ${I.during && I.during.hdg}°)`);
  t.ok(I.after.spd === 140 && I.after.alt === 3000 && I.after.bnk === 25 && I.after.hdg === 100 && I.clear, '비행 값은 그대로 · 풀면 정상');

  // ── 교통 · TCAS ──
  const T = await page.evaluate(() => {
    const o = {}; speakLog.length = 0; const sp0 = window.speak; const said = []; window.speak = x => { said.push(x); return true; };
    envSet({ traffic: 1 }); trafficStep(0.1);
    // 정면 1.0NM · +200ft · 마주 옴(220kt — tau 16초) → RA(흰수리 · SL 3 은 RA tau 18초)
    S.lat = 37; S.lon = 126; S.alt = 2000; S.hdg = 0; S.spd = 100; S.vs = 0;
    Object.assign(traffic[0], { lat: 37 + 1.0 / 60, lon: 126, alt: 2200, hdg: 180, spd: 120, vs: 0 });
    tcasEval(); o.ra = { st: traffic[0].st, state: tcasState, sense: tcasRaSense };
    Object.assign(traffic[0], { lat: 37 + 1.4 / 60, alt: 2800 }); tcasEval(); o.ta = traffic[0].st;   // 1.4NM +800ft — tau 23초(TA 25초 · ZTHR 850ft)
    Object.assign(traffic[0], { lat: 37 + 12 / 60, alt: 6000 }); tcasEval(); o.clear = tcasState;
    o.said = said.slice(); window.speak = sp0;
    // PFD TCAS 창 — 'NO TRAFFIC' 대신 기호
    Object.assign(traffic[0], { lat: 37 + 1.4 / 60, alt: 2300 }); tcasEval();   // 1.4NM +300ft — TA
    const seen = [], oT = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (x, ...a) { seen.push(String(x)); return oT.call(this, x, ...a); };
    try { if (typeof skState !== 'undefined') skState.tfcMap = true; drawPfdInset({ x: 0, y: 0, w: 220, h: 220 }); } finally { CanvasRenderingContext2D.prototype.fillText = oT; if (typeof skState !== 'undefined') skState.tfcMap = false; }
    o.inset = { noTraffic: seen.includes('NO TRAFFIC'), rel: seen.some(x => /^\+0[23]$/.test(x)) };
    o.msgs = pfdMsgs().map(m => m.t); o.ann = typeof tcasAnn === 'function' && tcasAnn();
    envSet({ traffic: 0 }); trafficStep(0.1); o.gone = traffic.length;
    return o;
  });
  t.ok(T.ra.st === 'RA' && T.ra.sense === -1 && T.ta === 'TA' && T.clear === 'CLEAR', `TCAS — 정면 1.0NM · +200ft RA(DESCEND) · 1.4NM +800ft TA · 멀어지면 CLEAR`);
  t.ok(T.said.includes('Descend, descend') && T.said.includes('Clear of conflict'), `TCAS 음성 — ${T.said.join(' · ')}`);
  t.ok(!T.inset.noTraffic && T.inset.rel && !T.msgs.some(m => /TRAFFIC|TCAS/.test(m)) && T.ann && T.ann.txt === 'TRAFFIC' && T.gone === 0, `PFD TCAS 창에 상대 고도(+03)와 기호 · TRAFFIC 은 CAS 가 아니라 PFD 알림`);

  // ── 교통 — 흰수리 · Bell 이 번갈아, 셋에 하나는 가까운 공항 장주비행(왼쪽 장주 · 꼭짓점을 차례로 돈다) · 3D 모형 층 ──
  const TP = await page.evaluate(() => {
    const o = {};
    const ap = RUNWAYS.find(a => a.rwys && a.rwys.length), r = ap.rwys[0];
    S.lat = r.a[0] + 2 / 60; S.lon = r.a[1]; S.alt = 1500;
    envSet({ traffic: 0 }); trafficStep(0); envSet({ traffic: 3 }); trafficStep(0);
    o.ac = traffic.map(x => x.ac).join(','); o.mode = traffic.map(x => x.mode).join(',');
    const p = traffic.find(x => x.mode === 'pat');
    if (p) {
      o.apt = p.apt; o.wps = p.wp.length; o.alt = Math.round(Math.max(...p.wp.map(w => w.alt)) - (RUNWAYS.find(a => a.apt === p.apt).elev || 0));
      const seen = new Set([p.wi]); let maxB = 0;
      for (let i = 0; i < 4000 && seen.size < p.wp.length; i++) { trafficStep(1); seen.add(p.wi); maxB = Math.max(maxB, Math.abs(p.bnk || 0)); }
      o.loop = seen.size; o.bank = Math.round(maxB);
      o.near = Math.hypot(_tNE(p.lat, p.lon, r.a[0], r.a[1]).n, _tNE(p.lat, p.lon, r.a[0], r.a[1]).e) < 5;
    }
    o.layer = typeof TFC3D_LAYER === 'object' && typeof H3_SPECS === 'object' && !!H3_SPECS.kuh && !!H3_SPECS.b206;
    o.on3d = !!(typeof _ml3d !== 'undefined' && _ml3d && _ml3d.getLayer && _ml3d.getLayer('traffic-3d'));
    envSet({ traffic: 0 }); trafficStep(0);
    return o;
  });
  t.ok(/kuh/.test(TP.ac) && /b206/.test(TP.ac), `교통 기종 — 흰수리 · Bell 206 이 번갈아 (${TP.ac})`);
  t.ok(/pat/.test(TP.mode) && /rte/.test(TP.mode), `교통 비행 — 장주비행 · 항로비행 (${TP.mode})`);
  t.ok(TP.wps === 6 && TP.alt === 1000 && TP.loop === 6 && TP.near && TP.bank > 10, `장주 — ${TP.apt} 둘레 꼭짓점 ${TP.loop}/${TP.wps} 를 차례로 돈다(${TP.alt}ft AGL · 선회 때 ${TP.bank}° 기울기)`);
  t.ok(TP.layer && (TP.on3d || TP.on3d === false), `3D 화면에는 실제 흰수리 · Bell 모형(traffic-3d 층${TP.on3d ? ' · 얹힘' : ''})`);

  // ── METAR 환경 · 리드백 · 설정 · 도구 메뉴 ──
  const M = await page.evaluate(async () => {
    const o = {};
    const night = new Date(Date.UTC(2026, 0, 15, 15, 0));   // 한국 자정
    o.m1 = envFromMetar('RKSS 151500Z 32015G25KT 2000 -RA BR BKN008 OVC020 03/01 Q1012', 59, night, 37.56, 126.79);
    o.m2 = envFromMetar('RKSS 150300Z 27005KT CAVOK 10/M02 Q1020', 59, new Date(Date.UTC(2026, 0, 15, 3, 0)), 37.56, 126.79);
    // 리드백
    atcExpect = { t: Date.now(), items: [['cleared'], ['land'], ['14', 'one four'], ['right']] };
    o.rb1 = atcCheckReadback('cleared to land runway one four right, coastguard zero one');
    o.rb2 = atcCheckReadback('cleared to land runway one four');
    atcExpect = { t: Date.now(), items: [['squawk'], ['4'], ['5'], ['2'], ['1']] };
    o.rb3 = atcCheckReadback('squawk four five two one');
    atcExpect = null;
    // 설정 — 콜사인 · 내보내기 · 들여오기
    toggleSettings(); const sw = document.getElementById('set-wrap');
    const cs = sw.querySelector('[data-setv="callsign"]'); cs.value = 'Shine one'; cs.dispatchEvent(new Event('change', { bubbles: true }));
    o.cs = appSet.callsign; o.csUsed = atcCs();
    const ex = settingsExport(); o.exp = typeof ex.appSet === 'string' && /Shine one/.test(ex.appSet);
    appSet.callsign = 'Coastguard zero one'; appSetSave();
    // 모든 설정 — 조이스틱 배정 · 단위도 들어가고, 들여오면 되돌아온다 · 단위 단추
    localStorage.setItem('joyBinds', JSON.stringify({ 3: 'gspd' }));
    sw.querySelector(`[data-arg='["unit-alt","m"]']`).click(); o.unitM = unitAlt === 'm' && localStorage.getItem('unitAlt') === 'm';
    const all = settingsCollect(); o.allKeys = !!all.joyBinds && all.unitAlt === 'm' && /조종 장치/.test(settingsSummary(all)) && /단위/.test(settingsSummary(all));
    document.querySelector(`#set-wrap [data-arg='["unit-alt","ft"]']`).click();
    localStorage.removeItem('joyBinds');
    o.imp = settingsImport(JSON.stringify({ joyBinds: all.joyBinds, unitAlt: 'm' })) === 2 && localStorage.getItem('joyBinds') === all.joyBinds;
    setUnit('alt', 'ft'); localStorage.removeItem('joyBinds');
    o.joyRow = !!document.querySelector('#set-wrap [data-sid="joyMap"] .sim-btn') && !!document.querySelector('#set-wrap [data-sid="keys"] .sim-btn');
    sw.style.display = 'none';
    // 도구 메뉴 — 누르면 메뉴 · 메뉴에서 설정
    toggleTools(); const tm = document.getElementById('tools-menu');
    o.tools = getComputedStyle(tm).display === 'block' && tm.querySelectorAll('[data-tool]').length === TOOLS.length + TOOLS_LIVE.length && TOOLS.length >= 9;
    tm.querySelector('[data-tool="toggleSettings"]').click(); o.toolSet = getComputedStyle(document.getElementById('set-wrap')).display === 'flex'; document.getElementById('set-wrap').style.display = 'none';
    // 브라운아웃 — 모래 · 15ft · 호버 토크
    const h30 = window.heli3dShown; window.heli3dShown = () => false;   // 조종석 시야(밖에서 보는 시점은 덮지 않는다)
    envSet({ surface: 'sand' }); const ra0 = window.radarAltFt; window.radarAltFt = () => 15; const tq0 = window.tqShown; window.tqShown = () => 70; const s0 = S.spd; S.spd = 3;
    for (let i = 0; i < 40; i++) envDustStep(); o.dust = envDustOp;
    envSet({ surface: 'normal' }); for (let i = 0; i < 40; i++) envDustStep(); o.dust0 = envDustOp;
    window.radarAltFt = ra0; window.tqShown = tq0; S.spd = s0; window.heli3dShown = h30;
    return o;
  });
  t.ok(M.m1.wind.dir === 320 && M.m1.wind.spd === 15 && M.m1.env.gust === 10 && M.m1.env.vis === 1.5 && M.m1.env.ceil === 1000 && M.m1.env.rain === 1 && M.m1.env.tod === 'NIGHT',
    `METAR → 환경 — 320°/15kt G+10 · 시정 1.5km · 구름 ${M.m1.env.ceil}ft · 약한 비 · 야간(해 ${M.m1.sunEl.toFixed(0)}°)`);
  t.ok(M.m2.env.vis === 0 && M.m2.env.ceil === 0 && M.m2.env.tod === 'DAY', 'CAVOK 낮 — 무제한 · 구름 없음 · 주간');
  t.ok(M.rb1.ok && !M.rb2.ok && M.rb2.missing.includes('right') && M.rb3.ok, `리드백 확인 — 다 맞음 ✓ · 'right' 빠짐 ✗ · 코드 4521 ✓`);
  t.ok(M.cs === 'Shine one' && /Shine one/.test(M.csUsed) && M.exp, '⚙ 설정 — 콜사인을 바꾸면 관제가 그 이름으로 부른다 · 모든 설정 내보내기');
  t.ok(M.unitM && M.allKeys && M.imp && M.joyRow, `⚙ 설정 — 단위 단추 · 조이스틱 줄 · 모든 설정(조이스틱 배정 · 단위)을 묶음별로 내보내고 들여온다 (${M.unitM} ${M.allKeys} ${M.imp} ${M.joyRow})`);
  t.ok(M.tools && M.toolSet, '🧰 도구 메뉴 — 시나리오 · 환경 · 강평 · 설정 · 도움말');
  t.ok(M.dust > 0.6 && M.dust0 < 0.1, `브라운아웃 — 모래 위 15ft 호버면 먼지가 가린다 (${M.dust.toFixed(2)})`);

  // ── METAR 하나로(단순화 8) — CDU Weather · 지도 공항 팝업 · 자동 METAR · 🌙 ENV 가 같은 받기(metarFetch) · 같은 읽기(metarParse) ──
  //   바깥 인터넷은 쓰지 않는다 — fetch 를 이 검사 안에서만 바꿔 끼운다(VATSIM 직접 주소만 답한다)
  const MT = await page.evaluate(async () => {
    const o = {}, raw = 'RKSS 151500Z 32015G25KT 2000 -RA BR BKN008 OVC020 03/01 Q1012';
    const oat0 = window._oatSurfaceC, q0 = window._qnhHpa, qa0 = window._qnhAct, man0 = baroManual, e0 = { ...env }, w0 = [windDir, windSpd], s0 = { lat: S.lat, lon: S.lon, running: S.running }, auto0 = [autoMetarOn, _autoMetarLast];
    // 같은 읽기 — CDU 화면(renderWxMetar)과 ENV(envFromMetar)가 metarParse 하나를 부르고 같은 값을 쓴다
    const seen = [], mp0 = window.metarParse; window.metarParse = r => { seen.push(r); return mp0(r); };
    const apK = WX_AIRPORTS.find(a => a.icao === 'RKSS'); S.lat = apK.lat; S.lon = apK.lon; baroManual = false;   // 가까운 공항의 METAR 라야 QNH 를 맞춘다
    const el = document.createElement('div'); renderWxMetar(raw, el, 'RKSS'); const ev = envFromMetar(raw, 59);
    window.metarParse = mp0;
    const p = metarParse(raw), rows = Object.fromEntries([...el.querySelectorAll('div > span:first-child')].map(s => [s.textContent, s.nextElementSibling.textContent]));
    o.seen = seen.length === 2 && seen.every(r => r === raw);
    o.p = [p.wind.dir, p.wind.spd, p.wind.gust, p.visM, p.wx.join(' '), p.rain, p.ceil, p.temp, p.qnh].join(',');
    o.cdu = [rows.WIND, rows.VIS, rows.WX, rows.SKY, rows.QNH].join(' | ');
    o.env = [ev.wind.dir, ev.wind.spd, ev.env.gust, ev.env.vis, ev.env.ceil, ev.env.rain].join(',');
    o.apply = window._oatSurfaceC === 3 && window._qnhHpa === 1012 && window._qnhAct === 1012;   // CDU 로 본 METAR 가 PFD OAT · QNH(실제 기압 · BARO)로
    // 고친 것 — 세기(− · +) · CB 붙은 구름 · 어는 비 · 섞인 비눈 · 미국식 법정 마일
    const q = s => metarParse(s);
    o.fix = [q('RKSS 080600Z 32010KT 2500 +TSRA BKN020CB 18/16 Q1004').ceil === 2000, q('RKSS 080600Z 32010KT 3000 FZRA OVC010 M01/M02 Q1012').rain === 1,
      q('RKSS 080600Z 32010KT 3000 RASN OVC010 01/M01 Q1012').snow === 1, Math.abs(q('KORD 081251Z 27010KT 1/2SM -SN OVC008 M05/M07 A2990').visKm - 0.8045) < 1e-9,
      q('RKSS 080600Z 34008KT 9999NDV SCT030 10/M05 Q1030').visM === 9999, q('RKSS 080600Z 34008KT 9999 FEW020 20/15 Q0998=').qnh === 998].join(',');
    // 같은 받기 — 배경(자동 METAR · ENV)은 IVAO → 안 되면 VATSIM 차례로 · 화면(CDU · 지도 팝업)은 metar-taf.com 까지 셋을 한꺼번에
    const f0 = window.fetch, calls = [], vat = 'https://metar.vatsim.net/metar.php?id=RKSS';
    let body = raw;
    window.fetch = async u => { calls.push(String(u)); if (String(u) === vat) return new Response(body); throw new TypeError('Failed to fetch'); };
    try {
      _wxCache.clear();
      const ap = WX_AIRPORTS.find(a => a.icao === 'RKSS'); S.lat = ap.lat + 0.1; S.lon = ap.lon;
      const near = await metarNearest(60, 3000);
      const iv = calls.findIndex(u => /ivao/.test(u)), va = calls.indexOf(vat);
      o.near = !!near && near.icao === 'RKSS' && near.raw === raw && iv >= 0 && iv < va && !calls.some(u => /metar-taf/.test(u));
      o.far = metarNearest(0.01) === null;   // 가까운 공항이 그 안에 없으면 받지 않는다
      // 🌙 ENV 'METAR 로 맞추기' — 같은 길(IVAO 먼저) · 같은 캐시(받은 VATSIM 은 10분 동안 다시 두드리지 않는다)
      calls.length = 0; const r = await envMetarNearest();
      o.envNear = !!r && r.wind.dir === 320 && r.env.vis === 1.5 && env.vis === 1.5 && windSpd === 15 && calls.some(u => /ivao/.test(u)) && !calls.includes(vat);
      // 자동 METAR(30초 박자 · 5분마다) — 같은 받기 · 같은 읽기로 PFD OAT · QNH
      _wxCache.clear(); body = 'RKSS 151500Z 32015KT 9999 FEW030 M05/M10 Q0998'; autoMetarOn = true; _autoMetarLast = 0; S.running = true;
      await _autoMetarTick(); S.running = s0.running;
      o.auto = window._oatSurfaceC === -5 && window._qnhHpa === 998 && _autoMetarLast > 0;
      // 화면 — 셋을 한꺼번에(먼저 온 유효한 것)
      _wxCache.clear(); calls.length = 0; body = raw; const all = await metarFetch('RKSS', null, true);
      o.all = all === raw && calls.some(u => /ivao/.test(u)) && calls.includes(vat) && calls.some(u => /metar-taf/.test(u));
      // 못 받으면 ''(CDU 는 'METAR 없음' · ENV 는 알림)
      _wxCache.clear(); body = null; window.fetch = async () => { throw new TypeError('Failed to fetch'); };
      o.none = (await metarFetch('RKSS', null)) === '' && (await metarFetch('RKSS', null, true)) === '';
    } finally {
      window.fetch = f0; _wxCache.clear(); Object.assign(S, s0); envSet(e0); [windDir, windSpd] = w0; [autoMetarOn, _autoMetarLast] = auto0;
      window._oatSurfaceC = oat0; window._qnhHpa = q0; window._qnhAct = qa0; baroManual = man0;
    }
    return o;
  });
  t.ok(MT.seen, 'METAR 읽기 하나 — CDU 화면과 ENV 가 같은 metarParse 를 부른다');
  t.eq(MT.p, '320,15,25,2000,-RA BR,1,800,3,1012', 'metarParse — 바람 · 시정 · 현상(세기 포함) · 비 · 구름 밑면 · 기온 · QNH');
  t.eq(MT.cdu, '320° 15KT G25KT | 2000m | -RA BR | BKN 800ft  OVC 2000ft | Q1012 hPa', 'CDU METAR 화면 — 같은 값으로 쓴 글');
  t.eq(MT.env, '320,15,10,1.5,1000,1', 'ENV — 같은 값으로 고른 단계(320°/15kt G+10 · 1.5km · 1000ft · 약한 비)');
  t.ok(MT.apply, 'CDU 로 본 METAR 가 PFD OAT · QNH 로(예전처럼)');
  t.eq(MT.fix, 'true,true,true,true,true,true', '하나로 모으며 고친 것 — CB 구름 밑면 · 어는 비 · 섞인 비눈 · 법정 마일 · 9999NDV · 끝 =');
  t.ok(MT.near && MT.far, 'metarNearest — 가까운 공항 · IVAO 먼저, 안 되면 VATSIM(metar-taf 는 두드리지 않는다) · 범위 밖이면 받지 않는다');
  t.ok(MT.envNear, "🌙 ENV 'METAR 로 맞추기' — 같은 받기(IVAO 먼저) · 같은 캐시(받은 것은 다시 두드리지 않는다) · 바람 · 시정을 맞춘다");
  t.ok(MT.auto, '자동 METAR — 같은 받기 · 같은 읽기로 PFD OAT(−5°C) · QNH(998) 를 맞춘다');
  t.ok(MT.all && MT.none, "화면(CDU · 지도 팝업)은 IVAO · VATSIM · metar-taf 셋을 한꺼번에 · 못 받으면 ''");

  // ── 착수(흰수리 비상 플로트) ──
  const D = await page.evaluate(() => {
    const o = {}, w0 = simWaterBelow, run0 = S.running; simWaterBelow = () => true;
    ovhdSet('fltArmSw', 'ARMED'); simDitchCheck(-200, 10); o.ok = simDitchLast.grade;
    simDitchCheck(-900, 10); o.hard = simDitchLast.grade;
    ovhdSet('fltArmSw', 'OFF'); S.running = true; simDitchCheck(-200, 10); o.off = simDitchLast.grade; o.stopped = !S.running;
    simWaterBelow = w0; S.running = run0;
    return o;
  });
  t.ok(/성공/.test(D.ok) && /손상/.test(D.hard) && /미전개/.test(D.off) && D.stopped, `착수 — ARMED 200fpm ${D.ok} · 900fpm ${D.hard} · OFF ${D.off}(비행 멈춤)`);

  // ── 작은 화면(태블릿 세로 · 휴대폰) — 낱 단추 대신 🧰 도구 하나 ──
  const vp = page.viewportSize();
  await page.setViewportSize({ width: 800, height: 1000 }); await page.waitForTimeout(200);
  const small = await page.evaluate(() => ({ tools: getComputedStyle(document.getElementById('map-tools-btn')).display !== 'none', scn: getComputedStyle(document.getElementById('map-scn-btn')).display === 'none' }));
  await page.setViewportSize(vp); await page.waitForTimeout(200);
  const big = await page.evaluate(() => ({ tools: getComputedStyle(document.getElementById('map-tools-btn')).display === 'none', scn: getComputedStyle(document.getElementById('map-scn-btn')).display !== 'none' }));
  t.ok(small.tools && small.scn && !big.tools && !big.scn, '훈련 단추는 화면 크기와 상관없이 🧰 도구 하나로 모인다(지도 창 단추 줄이 찌그러지지 않게)');

  // ── Bell 엔진 계통 고장 ──
  page = await reopenApp(page, { ac: 'b206' });   // 새 탭으로(다시 불러오지 않는다 — tests/lib/env.mjs)
  await page.waitForFunction(() => typeof S === 'object' && typeof b206Draw === 'function' && typeof leafMap === 'object', null, { timeout: 20000 });
  await appStarted(page);
  const E = await page.evaluate(() => {
    const o = {}; _b206cRead(); b206c.run = true; b206c.th = 'FULL'; _b206cApply();
    const tq0 = window.tqShown; window.tqShown = () => 20;
    b206cEngFail('gov', 'HI'); for (let i = 0; i < 100; i++) b206cFailStep(0.1); o.hi = NR_GOV;
    b206cBeep(-1); NR_GOV = Math.max(90, NR_GOV - 5); b206cBeep(0); o.manual = NR_GOV;
    window.tqShown = () => 90; b206cEngFail('gov', 'LO'); NR_GOV = 100; for (let i = 0; i < 100; i++) b206cFailStep(0.1); o.lo = NR_GOV;
    b206cEngFail('gov', null); NR_GOV = 100;
    b206cEngFail('chip', true); o.chipLamp = b206Cautions(b206Vals(), b206Annun(b206Vals())).find(c => c[0] === 'ENG CHIP')[1];
    for (let i = 0; i < 6100; i++) b206cFailStep(0.1); o.chipOut = !b206c.run;
    b206cEngFail('chip', false); b206cFail(false); b206c.run = true; b206c.th = 'FULL'; _b206cApply();
    b206cEngFail('thStuck', true); b206cThrottle(-1); o.stuck = b206c.th; b206cEngFail('thStuck', false);
    window.tqShown = tq0;
    return o;
  });
  t.ok(E.hi > 104 && E.manual < E.hi && E.lo < 96, `거버너 고장 — HI 는 NR ${E.hi.toFixed(0)}% 로 넘치고 · LO 는 출력에서 ${E.lo.toFixed(0)}% 로 처진다 · GOV DECR 로 손으로 맞춘다`);
  t.ok(E.chipLamp && E.chipOut, 'ENG CHIP — 주의등 · 10분 넘게 출력을 쓰면 엔진이 멎는다');
  t.ok(E.stuck === 'FULL', '스로틀 고착 — 돌려도 움직이지 않는다');

  // ── QR · 암호 — 설정 옮기기(58-help-qr.js) · 기기 분리(71-devscr.js)가 쓴다 ──
  const QR = await page.evaluate(async () => {
    const code = 'SSET|shinesong-abc123|AAAAAAAAAAAAAAAAAAAAAA';
    const svg = await qrSvg(code), img = new Image();
    await new Promise(r => { img.onload = r; img.src = 'data:image/svg+xml;base64,' + btoa(svg); });
    const c = document.createElement('canvas'); c.width = img.width * 2; c.height = img.height * 2; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, c.width, c.height);
    return await qrDecode(g.getImageData(0, 0, c.width, c.height)) === code;
  });
  t.ok(QR, 'QR — 그렸다 다시 읽어도 같은 코드');
  const enc = await page.evaluate(async () => { const k = 'AAAAAAAAAAAAAAAAAAAAAA'; const c = await rtcEnc(k, 'SS1|a|x'); let bad = false; try { await rtcDec('BBBBBBBBBBBBBBBBBBBBBB', c); } catch (e) { bad = true; } const raw = String.fromCharCode(..._b64u8(c)); return !raw.includes('SS1|a|x') && !c.includes('SS1|a|x') && (await rtcDec(k, c)) === 'SS1|a|x' && bad; });   // 암호 글 바이트에 원문 통째가 없다 — base64 글자에서 'SS1' 세 글자만 찾으면 1만 번에 1.5번꼴로 우연히 나온다(tests/flaky.md)
  t.ok(enc, '중계로 가는 글은 방의 열쇠로 암호화(다른 열쇠로는 못 푼다)');

  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
