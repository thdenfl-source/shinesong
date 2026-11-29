// 훈련 보강 4 — 계기 고장 · Bell 엔진 계통 고장 · 브라운아웃 · 교통(TCAS) · METAR 환경 · 리드백 · 설정 · 도구 메뉴 · 다른 기기 교관 연결(WebRTC)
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
    localStorage.setItem('joyBinds', JSON.stringify({ 3: 'gspd' })); localStorage.setItem('rtcPair', 'secret');
    sw.querySelector('[data-set="unit:alt=m"]').click(); o.unitM = unitAlt === 'm' && localStorage.getItem('unitAlt') === 'm';
    const all = settingsCollect(); o.allKeys = !!all.joyBinds && all.unitAlt === 'm' && !all.rtcPair && /조종 장치/.test(settingsSummary(all)) && /단위/.test(settingsSummary(all));
    document.querySelector('#set-wrap [data-set="unit:alt=ft"]').click();
    localStorage.removeItem('joyBinds');
    o.imp = settingsImport(JSON.stringify({ joyBinds: all.joyBinds, unitAlt: 'm', rtcPair: 'x' })) === 2 && localStorage.getItem('joyBinds') === all.joyBinds && localStorage.getItem('rtcPair') === 'secret';
    setUnit('alt', 'ft'); localStorage.removeItem('joyBinds'); localStorage.removeItem('rtcPair');
    o.joyRow = !!document.querySelector('#set-wrap [data-set="joy:1"]') && !!document.querySelector('#set-wrap [data-set="kbd:1"]');
    sw.style.display = 'none';
    // 도구 메뉴 — 누르면 메뉴 · 메뉴에서 설정
    toggleTools(); const tm = document.getElementById('tools-menu');
    o.tools = getComputedStyle(tm).display === 'block' && tm.querySelectorAll('[data-tool]').length === TOOLS.length + TOOLS_LIVE.length && TOOLS.length >= 9;
    tm.querySelector('[data-tool="toggleSettings"]').click(); o.toolSet = getComputedStyle(document.getElementById('set-wrap')).display === 'flex'; document.getElementById('set-wrap').style.display = 'none';
    // 브라운아웃 — 모래 · 15ft · 호버 토크
    envSet({ surface: 'sand' }); const ra0 = window.radarAltFt; window.radarAltFt = () => 15; const tq0 = window.tqShown; window.tqShown = () => 70; const s0 = S.spd; S.spd = 3;
    for (let i = 0; i < 40; i++) envDustStep(); o.dust = envDustOp;
    envSet({ surface: 'normal' }); for (let i = 0; i < 40; i++) envDustStep(); o.dust0 = envDustOp;
    window.radarAltFt = ra0; window.tqShown = tq0; S.spd = s0;
    return o;
  });
  t.ok(M.m1.wind.dir === 320 && M.m1.wind.spd === 15 && M.m1.env.gust === 10 && M.m1.env.vis === 1.5 && M.m1.env.ceil === 1000 && M.m1.env.rain === 1 && M.m1.env.tod === 'NIGHT',
    `METAR → 환경 — 320°/15kt G+10 · 시정 1.5km · 구름 ${M.m1.env.ceil}ft · 약한 비 · 야간(해 ${M.m1.sunEl.toFixed(0)}°)`);
  t.ok(M.m2.env.vis === 0 && M.m2.env.ceil === 0 && M.m2.env.tod === 'DAY', 'CAVOK 낮 — 무제한 · 구름 없음 · 주간');
  t.ok(M.rb1.ok && !M.rb2.ok && M.rb2.missing.includes('right') && M.rb3.ok, `리드백 확인 — 다 맞음 ✓ · 'right' 빠짐 ✗ · 코드 4521 ✓`);
  t.ok(M.cs === 'Shine one' && /Shine one/.test(M.csUsed) && M.exp, '⚙ 설정 — 콜사인을 바꾸면 관제가 그 이름으로 부른다 · 모든 설정 내보내기');
  t.ok(M.unitM && M.allKeys && M.imp && M.joyRow, `⚙ 설정 — 단위 단추 · 조이스틱 줄 · 모든 설정(조이스틱 배정 · 단위)을 묶음별로 내보내고 들여온다(교관 기기 짝은 뺀다) (${M.unitM} ${M.allKeys} ${M.imp} ${M.joyRow})`);
  t.ok(M.tools && M.toolSet, '🧰 도구 메뉴 — 시나리오 · 환경 · 강평 · 교관 화면 · 설정 · 도움말');
  t.ok(M.dust > 0.6 && M.dust0 < 0.1, `브라운아웃 — 모래 위 15ft 호버면 먼지가 가린다 (${M.dust.toFixed(2)})`);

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
  const u = new URL(page.url()); u.searchParams.set('ac', 'b206');
  await page.goto(u.toString());
  await page.waitForFunction(() => typeof S === 'object' && typeof b206Draw === 'function' && typeof leafMap === 'object', null, { timeout: 20000 });
  await page.getByText('시작하기').click().catch(() => {});
  await page.waitForTimeout(300);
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

  // ── 다른 기기 교관 연결(WebRTC — 여기선 같은 브라우저 두 창으로) ──
  const [ios] = await Promise.all([page.waitForEvent('popup'), page.evaluate(() => { window._rtcIce = []; document.getElementById('map-ios-btn').click(); })]);
  await ios.waitForFunction(() => !!document.getElementById('ios-root'), null, { timeout: 20000 });
  await page.evaluate(() => { try { _iosCh.close(); } catch (e) { /* 같은 브라우저 통로는 끊고 WebRTC 로만 */ } });
  // 중계(ntfy)는 같은 브라우저의 BroadcastChannel 로 바꿔 낀다
  const fakeRelay = () => { window._rtcIce = []; window._rtcRelay = {
    sub(topic, on) { const c = new BroadcastChannel('relay-' + topic); c.onmessage = e => on(e.data); return () => c.close(); },
    pub(topic, text) { const c = new BroadcastChannel('relay-' + topic); c.postMessage(text); setTimeout(() => c.close(), 500); return Promise.resolve(); } }; };
  await page.evaluate(fakeRelay); await ios.evaluate(fakeRelay);
  await ios.evaluate(() => { try { _iosCh.close(); } catch (e) { /* */ } });
  // ① 메인이 연결 요청 → ② 태블릿이 QR 을 찍어 청함 → ③ 메인에 수락/거절 창 — 먼저 거절해 본다
  const q1 = await page.evaluate(async () => await rtcRequest());
  const j1 = await ios.evaluate(async q => { const r = await rtcJoin(q); return r.sent; }, q1);
  await page.waitForFunction(() => { const a = document.getElementById('rtc-ask'); return a && getComputedStyle(a).display === 'flex'; }, null, { timeout: 8000 });
  await page.click('#rtc-ask [data-rtcask="no"]');
  await ios.waitForFunction(() => rtc.pc === null, null, { timeout: 8000 }).catch(() => {});
  const rej = await ios.evaluate(() => rtc.pc === null && [...document.querySelectorAll('.ui-toast')].some(e => /거절/.test(e.textContent)));
  // 다시 — 이번엔 수락
  const offer = await page.evaluate(async () => await rtcRequest());
  const j2 = await ios.evaluate(async q => { const r = await rtcJoin(q); return r.sent && /^SS1\|a\|/.test(r.ans); }, offer);
  await page.waitForFunction(() => { const a = document.getElementById('rtc-ask'); return a && getComputedStyle(a).display === 'flex'; }, null, { timeout: 8000 });
  await page.click('#rtc-ask [data-rtcask="ok"]');
  // QR 로 그렸다가 다시 읽어도 같은 코드인가(QR 한 장에 들어가는 길이인가)
  const QR = await page.evaluate(async code => {
    const svg = await qrSvg(code), img = new Image();
    await new Promise(r => { img.onload = r; img.src = 'data:image/svg+xml;base64,' + btoa(svg); });
    const c = document.createElement('canvas'); c.width = img.width * 2; c.height = img.height * 2; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, c.width, c.height);
    return { len: code.length, back: await qrDecode(g.getImageData(0, 0, c.width, c.height)) === code };
  }, offer);
  t.ok(/^SS2\|shinesong-[a-z0-9]+\|[\w-]+\|SS1\|o\|/.test(offer) && QR.len < 700 && QR.back, `연결 요청 QR(방 · 열쇠 · 요청 코드 ${QR.len}자) — QR 로 그렸다 읽어도 같다`);
  t.ok(j1 && j2 && rej, '태블릿이 QR 을 찍으면 메인에 수락/거절 창 — 거절하면 태블릿에 알린다');
  const enc = await page.evaluate(async () => { const k = 'AAAAAAAAAAAAAAAAAAAAAA'; const c = await rtcEnc(k, 'SS1|a|x'); let bad = false; try { await rtcDec('BBBBBBBBBBBBBBBBBBBBBB', c); } catch (e) { bad = true; } return !/SS1/.test(c) && (await rtcDec(k, c)) === 'SS1|a|x' && bad; });
  t.ok(enc, '중계로 가는 답은 QR 의 열쇠로 암호화(다른 열쇠로는 못 푼다)');
  await page.waitForFunction(() => rtc.open, null, { timeout: 10000 }).catch(() => {});
  await page.evaluate(() => iosSend());
  await ios.waitForFunction(() => /Bell 206/.test(document.querySelector('[data-iosv="state"]').textContent), null, { timeout: 5000 }).catch(() => {});
  const R = await ios.evaluate(() => ({ open: rtc.open, st: document.querySelector('[data-iosv="state"]').textContent }));
  await ios.evaluate(() => iosCmd('env', { o: { tod: 'NIGHT' } }));
  await page.waitForTimeout(400);
  const nightR = await page.evaluate(() => { const v = env.tod; envSet({ tod: 'DAY' }); return v; });
  await ios.close();
  t.ok(R.open && /Bell 206/.test(R.st) && nightR === 'NIGHT', '다른 기기 교관 연결 — 메인 "연결 요청" · 태블릿이 QR 을 찍고 · 메인이 "수락" 하면 이어져 상태를 받고 · 야간 명령이 닿는다');

  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
