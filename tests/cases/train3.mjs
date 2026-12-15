// 훈련 보강 3 — 유압 · 무게중심 · 호버 성능(Bell) · 밤 불빛 · 구름 · 돌풍 · RA 콜아웃 · 체크리스트 자동 확인 · 관제 응답 ·
// 비행 저장 · 보고서 · 도움말
import { reopenApp, appStarted } from '../lib/env.mjs';
export const name = '훈련 보강 3';
export const ac = 'b206';   // 처음부터 이 기종으로 연다(tests/run.mjs — 다시 불러오지 않는다)

export async function run(page, t) {
  // ── Bell — 유압 · 무게중심 · 호버 성능 ──
  await page.waitForFunction(() => typeof S === 'object' && typeof b206Draw === 'function' && typeof leafMap === 'object', null, { timeout: 20000 });
  await appStarted(page);
  const B = await page.evaluate(async () => {
    const o = {};
    o.hyd0 = b206HydOn();
    const c = document.createElement('canvas'); c.width = 1000; c.height = 600; c.style.cssText = 'position:fixed;left:0;top:0;width:1000px;height:600px;z-index:99999';
    document.body.appendChild(c); b206Draw(c.getContext('2d'), 0, 0, 1000, 600);
    c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 930, clientY: 150 }));
    document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    o.hydOff = !b206HydOn() && !b206Hyd.sw; o.lamp = b206Cautions(b206Vals(), b206Annun(b206Vals()))[0];
    o.k = simHydK();
    b206HydSet(true); b206HydFail(true); o.fail = !b206HydOn(); b206HydFail(false); o.back = b206HydOn();
    c.remove();
    // 무게중심 — 기본 · 뒤 화물을 많이 실으면 뒤로 넘는다
    const w0 = Object.assign({}, b206Wb); o.cg0 = b206Cg(); o.ok0 = b206CgOk();
    b206WbSet({ cargo: 250, copilot: 0 }); o.cg1 = b206Cg(); o.ok1 = b206CgOk(); o.pitch1 = simCgPitch();
    Object.assign(b206Wb, w0);
    // 호버 성능 — 지금 고도에서 HIGE/HOGE · 가용
    const a0 = S.alt; S.alt = 0; o.h0 = b206HoverCheck(); S.alt = 9000; o.h9 = b206HoverCheck(); S.alt = a0;
    // W&B 창 — 무게중심 · 호버 줄
    b206WbOpen(); const wb = document.getElementById('wb-wrap'); o.wbTxt = wb.querySelector('[data-wbv="sum"]').textContent; wb.style.display = 'none';
    return o;
  });
  t.ok(B.hyd0 && B.hydOff && B.lamp[0] === 'HYD PRESS' && B.lamp[1] && B.k < 0.5 && B.fail && B.back,
    `HYD SYS 스위치 — 끄면(또는 고장) 유압이 없다 · HYD PRESS 주의등 · 조종 반응 ${B.k}배`);
  t.ok(B.ok0 && B.cg0 > 106 && B.cg0 < 114.2 && !B.ok1 && B.cg1 > 114.2 && B.pitch1 > 0,
    `무게중심 — 기본 ${B.cg0.toFixed(1)}in(허용 안) · 뒤 화물 250lb 면 ${B.cg1.toFixed(1)}in(뒤로 넘음 · 기수 ${B.pitch1.toFixed(1)}° 듦)`);
  t.ok(B.h0.ogeOk && B.h0.ogeMargin > 5 && B.h9.oge > B.h0.oge && B.h9.mta < B.h0.mta,
    `호버 성능 — 해면 HOGE ${B.h0.oge.toFixed(0)}% / 가용 ${B.h0.mta.toFixed(0)}% · 9,000ft HOGE ${B.h9.oge.toFixed(0)}% / ${B.h9.mta.toFixed(0)}%`);
  t.ok(/무게중심/.test(B.wbTxt) && /HIGE/.test(B.wbTxt) && /HOGE/.test(B.wbTxt), 'W&B 창에 무게중심 막대와 호버 성능(HIGE/HOGE · 여유)이 나온다');

  // ── 관제 응답(Bell PTT) · 체크리스트 자동 확인 ──
  const A = await page.evaluate(async () => {
    const o = {}; speakLog.length = 0;
    // 관제 목소리 — 기기 기본(거친 남성 합성음일 수 있다) 대신 자연스러운 여성 영어 목소리를 먼저 고른다
    const gv0 = speechSynthesis.getVoices, v0 = appSet.voice, mk = (...n) => n.map(x => ({ name: x, lang: 'en-US' }));
    const pick = list => { speechSynthesis.getVoices = () => list; _voices = []; const v = speakVoice(); return v && v.name; };
    o.voice = { g: pick(mk('eSpeak English', 'Microsoft David', 'Microsoft Zira', 'Google US English')), z: pick(mk('eSpeak English', 'Microsoft David', 'Microsoft Zira')),
                bad: pick(mk('Fred', 'eSpeak English', 'Daniel')),
                // 'Multilingual' 목소리는 "Terrain" 을 프랑스어로 읽는다 — 자동으로는 피하고, 그것뿐이면 그래도 쓴다
                multi: pick(mk('Microsoft AvaMultilingual Online (Natural) - English (United States)', 'Microsoft Aria Online (Natural) - English (United States)')),
                multiOnly: pick(mk('Microsoft EmmaMultilingual Online (Natural) - English (United States)')) };
    appSet.voice = 'Microsoft David'; o.voice.set = pick(mk('Microsoft David', 'Microsoft Zira')); appSet.voice = v0;
    speechSynthesis.getVoices = gv0; _voices = [];
    const a0 = { lat: S.lat, lon: S.lon, alt: S.alt }, gnd0 = window.sndOnGround;
    const ap = AIRPORTS_KR.find(x => x.icao === 'RKSS'); S.lat = ap.lat + 0.05; S.lon = ap.lon; S.alt = 1500;
    window.sndOnGround = () => false;
    const info = AIRFIELD_INFO.find(x => x.code === 'SS'), twr = parseFloat(info.twr);
    o.fac = atcFacility(twr); o.none = atcFacility(129.95);
    _atcTrack.length = 0; atcTwr.phase = null;                       // 앞 검사에서 옮긴 자리(2초 간격 기록)가 '멀어짐'으로 읽히지 않게
    o.txt = atcReply(o.fac);
    window.sndOnGround = () => true; const onRw0 = window.atcOnRunway; atcOnRunway = () => true; o.txtGnd = atcReply(o.fac); atcOnRunway = onRw0;
    // 타워 교신 흐름 — 활주로 밖(지상 활주 요청) · 활주로 위(이륙) · 관제권 떠남 · 접근(inbound) · 5마일 final(착륙 허가)
    const wps0 = S.wps; S.wps = [];
    const F = {}, at = (nm, deg) => ({ lat: ap.lat + nm / 60 * Math.cos(deg * Math.PI / 180), lon: ap.lon + nm / 60 * Math.sin(deg * Math.PI / 180) / Math.cos(ap.lat * Math.PI / 180) });
    const call = (pos, old, gnd, onRw) => {
      Object.assign(S, at(...pos)); window.sndOnGround = () => gnd; atcOnRunway = () => onRw;
      _atcTrack.length = 0; if (old) _atcTrack.push(Object.assign({ t: Date.now() - 9000 }, at(...old)));
      const f = atcFacility(twr), t = atcReply(f); return { t, p: atcPilotLast };
    };
    F.taxiPat = call([0.3, 0], null, true, false);
    S.wps = [{ lat: ap.lat + 20 / 60, lon: ap.lon, id: 'N' }];
    F.taxiN = call([0.3, 0], null, true, false);
    F.ready = call([0.2, 0], null, true, true);
    F.leave = call([5, 90], [3, 90], false, false);
    F.inb = call([12, 240], [15, 240], false, false);
    F.final = call([5, 240], [7, 240], false, false);
    // Watchman(VHF 125.3 · UHF 278.4) — 관제권 밖 레이더 조력 요청 → 관제권으로 들어오며 끝냄
    window.sndOnGround = () => false; S.wps = [{ ident: 'SEA1', lat: ap.lat - 0.6, lon: ap.lon - 0.6 }]; S.awp = 0; atcWm.contact = false;
    const wm = atcFacility(125.3); Object.assign(S, at(25, 250));
    F.wm1 = { k: wm && wm.kind, t: atcReply(wm), p: atcPilotLast, contact: atcWm.contact };
    Object.assign(S, at(6, 250));
    F.wm2 = { t: atcReply(atcFacility(278.4)), p: atcPilotLast, contact: atcWm.contact };
    appSet.mission = 'medevac'; Object.assign(S, at(25, 250)); atcReply(wm); F.wm3 = atcPilotLast; appSet.mission = 'patrol'; atcWm.contact = false; S.lat = ap.lat + 0.05; S.lon = ap.lon;
    atcOnRunway = onRw0; S.wps = wps0; _atcTrack.length = 0; atcTwr.phase = null;
    o.F = F;
    // APP — 코드를 주고 · 맞추면 레이더 포착
    atcSquawk = null; const app = atcFacility(parseFloat((info.app.match(/1[1-3]\d\.\d+/) || [])[0]));
    o.app = !!app;
    if (app) { o.sq1 = atcReply(app); b206r.xpdr.code = atcSquawk; b206r.xpdr.mode = 'ALT'; o.sq2 = atcReply(app); }
    // APP 레이더 유도 — 포착 뒤 20NM 에서 부르면 기수 · 고도 · 접근 예상, 10NM 안이면 타워로
    if (app) { const keep = { lat: S.lat, lon: S.lon }; S.lat = ap.lat + 20 / 60; S.lon = ap.lon; o.vec = atcReply(atcFacility(parseFloat((info.app.match(/1[1-3]\d\.\d+/) || [])[0])));
      S.lat = ap.lat + 8 / 60; o.twr = atcReply(atcFacility(parseFloat((info.app.match(/1[1-3]\d\.\d+/) || [])[0]))); Object.assign(S, keep); }
    // GND — 땅 위면 대기점까지 지상 이동 · 타워 주파수
    { const g0 = window.sndOnGround; window.sndOnGround = () => true; const gf = _fr(info.gnd)[0]; o.gnd = gf ? atcReply(atcFacility(gf)) : null; o.gndP = atcPilotLast; window.sndOnGround = g0; }
    o.icao = atcIcaoWords('landing assured to RKSS');
    // PTT 를 놓으면 그 주파수로 답한다
    window.sndOnGround = () => false;
    b206r.aud.mic = '1'; b206r.gns.on = true; b206r.gns.com[0] = twr; speakLog.length = 0; atcExpect = null;
    b206Ptt(true); b206Ptt(false); await new Promise(r => setTimeout(r, 1800)); o.ptt = speakLog.slice();
    window.sndOnGround = gnd0; Object.assign(S, a0);
    // 체크리스트
    o.cl = [clAutoState('BATT 스위치 – ON'), clAutoState('PITOT HEAT – AUTO'), clAutoState('PCD – OFF'), clAutoState('헤드셋 및 조종 장갑 – 착용')];
    const p0 = ovhdGet('pitotHeat'); ovhdSet('pitotHeat', 'AUTO'); o.pitotAuto = clAutoState('PITOT HEAT – AUTO'); ovhdSet('pitotHeat', 'OFF'); o.pitotOff = clAutoState('PITOT HEAT – AUTO'); ovhdSet('pitotHeat', p0);
    return o;
  });
  t.ok(A.fac && A.fac.kind === 'TWR' && A.fac.icao === 'RKSS' && !A.none && /cleared to land/.test(A.txt) && /cleared for takeoff/.test(A.txtGnd),
    `관제 — 김포 TWR 주파수: 공중 관제권 안 "착륙 허가" · 활주로 위 "이륙 허가" (${A.txt.slice(0, 60)}…)`);
  t.ok(A.voice.g === 'Google US English' && A.voice.z === 'Microsoft Zira' && A.voice.bad === 'Daniel' && A.voice.set === 'Microsoft David'
    && /^Microsoft Aria/.test(A.voice.multi) && /Multilingual/.test(A.voice.multiOnly),
    `관제 목소리 — 자동은 자연스러운 여성 영어(${A.voice.g} · ${A.voice.z}) · 거친 합성음(eSpeak · Fred)은 피한다 · 설정에서 고르면 그 목소리 · 다국어(Multilingual)는 피함(${A.voice.multi})`);
  const F = A.F;
  t.ok(/request taxi to runway for pattern flight/.test(F.taxiPat.p) && /taxi to runway .*altimeter .*report ready/.test(F.taxiPat.t)
    && /for departure VFR to north bound/.test(F.taxiN.p), `관제 — 활주로 밖: "request taxi to runway …" → "runway …, taxi to runway …, altimeter …, report ready" (${F.taxiPat.t})`);
  t.ok(/ready for departure VFR to north bound/.test(F.ready.p) && /wind .* runway .* cleared for takeoff/.test(F.ready.t), `관제 — 활주로 위: "ready for departure …" → "wind …, runway …, cleared for takeoff"`);
  t.ok(/radial 5 miles, leaving your control zone/.test(F.leave.p) && /frequency change approved/.test(F.leave.t), `관제 — 5NM 관제권을 떠날 때: "${F.leave.p}" → "frequency change approved"`);
  t.ok(/radial 12 miles, request inbound for landing/.test(F.inb.p) && /report five miles from final/.test(F.inb.t), `관제 — 들어올 때: "${F.inb.p}" → "report five miles from final"`);
  t.ok(/five miles from final/.test(F.final.p) && /wind .* runway .* cleared to land/.test(F.final.t), `관제 — 5마일 final: → "wind …, runway …, cleared to land"`);
  t.ok(F.wm1.k === 'WATCHMAN' && /^Watchman, .*, \d{3} radial \d+ miles from RK[A-Z]{2}, direct to SEA1 for sea patrol\.$/.test(F.wm1.p) && /radar contact, maintain VFR/.test(F.wm1.t) && F.wm1.contact,
    `Watchman(125.3) — 레이더 조력 요청: "${F.wm1.p}" → "radar contact, maintain VFR"`);
  t.ok(/landing assured to RK[A-Z]{2}, request frequency change/.test(F.wm2.p) && /radar frequency change approved\. Have a good day!/.test(F.wm2.t) && !F.wm2.contact && /for MEDEVAC\./.test(F.wm3),
    `Watchman(UHF 278.4) — 관제권에 들어오며 "${F.wm2.p}" → "radar frequency change approved" · 임무 MEDEVAC`);
  t.ok(!A.app || (/turn (left|right) heading .* feet, expect runway/.test(A.vec) && /contact tower/.test(A.twr)), `APP 레이더 유도 — ${A.app ? A.vec : ''} → 10NM 안 "contact tower"`);
  t.ok(!A.gnd || (/taxi to holding point runway .* altimeter .* contact tower/.test(A.gnd) && /request taxi/.test(A.gndP)), `GND — ${A.gnd || '주파수 없음'}`);
  t.ok(A.icao === 'landing assured to Romeo Kilo Sierra Sierra', `ICAO 는 음성 문자로 읽는다 (${A.icao})`);
  t.ok(!A.app || (/squawk/.test(A.sq1) && /radar contact/.test(A.sq2)), `APP — 코드를 주고, 맞추면 레이더 포착 (${A.app ? A.sq2.slice(0, 50) : '주파수 없음'})`);
  t.ok(A.ptt.length === 1 && /cleared|report|approved|taxi/.test(A.ptt[0]), 'PTT 로 송신하고 놓으면 1.5초 뒤 관제가 답한다');
  t.ok(A.cl[3] === null && A.pitotAuto && A.pitotAuto.ok && A.pitotOff && !A.pitotOff.ok && A.pitotOff.now === 'OFF',
    '체크리스트 — 콘솔 스위치 항목은 지금 상태로 자동 확인(맞으면 ✓ · 다르면 지금 값) · 확인할 수 없는 항목은 그대로');

  // ── 흰수리로 — 밤 불빛 · 구름 · RA 콜아웃 · 비행 저장 · 보고서 · 도움말 ──
  page = await reopenApp(page, { ac: 'aw189' });   // 새 탭으로(다시 불러오지 않는다 — tests/lib/env.mjs)
  await page.waitForFunction(() => typeof S === 'object' && typeof leafMap === 'object' && typeof envSet === 'function', null, { timeout: 20000 });
  await appStarted(page);
  const N = await page.evaluate(async () => {
    const o = {};
    // 함정 HAPI — 접근각으로 색
    shipLat = 37.0; shipLon = 126.0; shipHdg = 0; shipVisible = true;
    const td = (() => { const tdy = -SHIP3D_TD.fwd; return [shipLat - tdy / 110540, shipLon]; })();
    const at = (deg, dM) => { S.lat = td[0] - dM / 110540; S.lon = td[1]; S.alt = SHIP3D_DECK / 0.3048 + Math.tan(deg * Math.PI / 180) * dM / 0.3048; _envLightPts(0.25); return envHapi && envHapi.col; };
    o.hapi = [at(3.5, 1500), at(2, 1500), at(6, 1500), at(0.5, 1500)];
    // 착륙등 빛 무리 — 흰수리 ENV 착륙등
    envSet({ ldg: true, tod: 'NIGHT' }); if (typeof kgLt !== 'undefined') { kgLt.ldgE = KG_LDG.on; kgLt.ldgTgt = null; }   S.alt = 200;   // 흰수리 착륙등은 펼친 뒤에 빛이 나온다
    o.beams = envBeams().length; envSet({ ldg: false }); o.beams0 = envBeams().length;
    // 요구조자 — 서치라이트(착륙등) 안이면 반사판
    envSet({ ldg: true }); if (typeof kgLt !== 'undefined') { kgLt.ldgE = KG_LDG.on; kgLt.ldgTgt = null; } const b = envBeams()[0]; sar.on = true; sar.state = 'wait'; sar.lat = b.lat; sar.lon = b.lon; _envLightPts(0.5); o.sarLit = envSarLit; sar.on = false; envSet({ ldg: false });
    // 구름 — 밑면 1,000ft · 1,500ft 두께
    envSet({ ceil: 1000 }); S.alt = 1600; envFxFrame(); const cl = document.querySelector('#map3d .env-cloud'); o.cloudIn = +cl.style.opacity;
    S.alt = 600; envFxFrame(); o.cloudOut = +cl.style.opacity; envSet({ ceil: 0, tod: 'DAY' });
    // 돌풍
    envSet({ gust: 15 }); const g = []; for (let i = 0; i < 40; i++) { _gustT += 0.5; g.push(envGustNow().dk); } o.gust = { min: Math.min(...g), max: Math.max(...g) }; envSet({ gust: 0 }); o.gust0 = envGustNow().dk;
    shipVisible = false; shipLat = null;
    return o;
  });
  t.ok(N.hapi[0] === '정상' && N.hapi[1] === '조금 낮음' && N.hapi[2] === '높음' && N.hapi[3] === '낮음',
    `함정 HAPI — 3.5° 정상(녹) · 2° 조금 낮음(빨) · 6° 높음(녹 깜빡) · 0.5° 낮음(빨 깜빡) (${N.hapi.join(' · ')})`);
  t.ok(N.beams === 1 && N.beams0 === 0 && N.sarLit, '착륙등 — 앞 땅에 빛 무리 · 그 안의 요구조자 반사판이 빛난다');
  t.ok(N.cloudIn > 0.9 && N.cloudOut === 0, `구름 밑면 1,000ft — 그 위(1,600ft)는 하얗게 가린다 (${N.cloudIn})`);
  t.ok(N.gust.max > 8 && N.gust.max <= 15 && N.gust.min >= 0 && N.gust0 === 0, `돌풍 +15kt — 바람이 0 ~ ${N.gust.max.toFixed(0)}kt 더 세게 흔들린다`);

  const C = await page.evaluate(async () => {
    const o = {}; speakLog.length = 0;
    // RA 콜아웃 — 내려가며 300 · 100 · 50(흰수리 EGPWS 모드 6 · 36k-kuhsys4.js)
    envSet({ raCall: true }); const ra0 = window.radarAltFt; let ra = 700; window.radarAltFt = () => ra;
    const run0 = S.running; S.running = true; _raPrev = null;
    for (ra = 700; ra >= 40; ra -= 10) raCalloutStep();
    o.calls = speakLog.slice();
    envSet({ raCall: false }); speakLog.length = 0; for (ra = 700; ra >= 40; ra -= 10) raCalloutStep(); o.off = speakLog.length; envSet({ raCall: true });
    window.radarAltFt = ra0; S.running = run0;
    // 콜아웃 박자 하나(단순화 8) — RA 콜아웃(0.15초)과 관제 자리 기록(2초)이 한 박자 calloutTick 에서 돈다
    const st = schedStats().list;
    o.tick = st.filter(x => x.name === 'calloutTick').map(x => x.ms).join(',') + '|' + st.filter(x => /_atcTrack|raCalloutStep/.test(x.name)).length;
    const tr0 = _atcTrack.slice(), tt0 = _atcTrackT; _atcTrack.length = 0; _atcTrackT = 0; _raPrev = null;
    calloutTick(); calloutTick(); const n1 = _atcTrack.length;                 // 처음은 적고 · 곧바로 다시는 아직(2초 박자)
    _atcTrackT = Date.now() - 1; calloutTick(); const n2 = _atcTrack.length;    // 2초가 되면 또
    for (let i = 0; i < 20; i++) { _atcTrackT = 0; calloutTick(); } const n3 = _atcTrack.length;   // 12개(약 24초)까지만
    _atcTrack.length = 0; _atcTrack.push(...tr0); _atcTrackT = tt0;
    o.track = [n1, n2, n3].join(',');
    // 비행 저장 · 불러오기 · 보고서
    await fdrStoreReady; const keep = fdrSavedList(); fdrSavedReplace([]);
    fdrClear(); fdr.on = true; for (let i = 0; i < 12; i++) { S.alt = 1000 + i * 10; fdrStep(1); }
    o.saved = fdrSaveFlight('검사 비행'); fdrClear(); o.empty = fdr.rows.length;
    o.loaded = fdrLoadFlight(0) && fdr.rows.length === 12 && !fdr.on && Math.abs(fdr.rows[11].alt - 1110) < 0.5;
    const ox = uiOpenExternal; let opened = null; uiOpenExternal = u => { opened = u; };
    const html = fdrReport(); uiOpenExternal = ox; o.report = /^blob:/.test(opened || '') && /비행 강평 보고서/.test(html) && /사건/.test(html) && /<img/.test(html);
    dbfClose();
    o.idb = await new Promise(ok => { const q = indexedDB.open('shinesong'); q.onsuccess = () => { const r = q.result.transaction('flights').objectStore('flights').get('list'); r.onsuccess = () => ok(Array.isArray(r.result) && r.result.length === 1 && r.result[0].name === '검사 비행'); r.onerror = () => ok(false); }; q.onerror = () => ok(false); });
    fdrSavedReplace(keep);
    // 도움말
    document.getElementById('map-help-btn').click(); const hw = document.getElementById('help-overlay');
    o.help = getComputedStyle(hw).display !== 'none' && hw.querySelectorAll('.help-list > div').length >= 10; closeHelp();
    return o;
  });
  t.ok(C.calls.join(',') === 'three hundred,one hundred,fifty' && C.off === 0, `RA 콜아웃(흰수리 EGPWS 모드 6 · NORM — 300 필수 · 100 · 50 · 20 · 10 고름) — 내려가며 ${C.calls.join(' · ')} · ENV 에서 끄면 조용`);
  t.ok(C.tick === '150|0' && C.track === '1,2,12', `콜아웃 박자 하나 — RA 콜아웃 0.15초 · 관제 자리 2초 박자(따로 돌던 타이머 없음 · ${C.tick} · ${C.track})`);
  t.ok(C.saved && C.empty === 0 && C.loaded && C.report && C.idb, '비행 저장(IndexedDB) · 불러오기(기록은 멈춤) · 보고서(요약 · 항적 · 그래프 · 사건 — 인쇄/PDF)');
  t.ok(C.help, '❓ HELP — 새 단추와 기능 도움말');

  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
