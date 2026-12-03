// AS565MB 팬더 하부 콘솔 — 실기 배치(js/48d-panther-lowcon.js) · 화면의 노브 · 스위치를 마우스로 눌러 시뮬레이터 상태가 바뀌는지 본다
export const name = '팬더 하부 콘솔 실기 배치';

const LC_H_T = 1600;   // 하부 콘솔 그림 높이(js/48d LC_H — 맨 아래 줄 DIRECT GYRO · PARKING)
export async function run(page, t) {
  const u = new URL(page.url()); u.searchParams.set('ac', 'as565');
  await page.evaluate(() => { ['panrad', 'panlowcon', 'panlowconView', 'pansys', 'panovhd', 'arc210', 'b206rad', 'ovhdState'].forEach(k => localStorage.removeItem(k)); });
  await page.goto(u.toString());
  await page.waitForFunction(() => typeof S === 'object' && typeof plcDo === 'function' && typeof leafMap === 'object', null, { timeout: 20000 });
  await page.getByText('시작하기').click({ timeout: 3000 }).catch(() => {});
  // 바쁜 CI 에서는 처음 도움말 창(#help-overlay)이 늦게 떠 콘솔을 덮는다 — 닫힐 때까지
  for (let i = 0; i < 20; i++) {
    const open = await page.evaluate(() => { const h = document.getElementById('help-overlay'); return !!h && getComputedStyle(h).display !== 'none' && h.getBoundingClientRect().width > 0; });
    if (!open) break;
    await page.getByText('시작하기').click({ timeout: 1000 }).catch(() => {}); await page.waitForTimeout(300);
  }
  await page.evaluate(() => { try { ovhdReset(); } catch (e) { /* 그만 */ } selectPanel('right', 'lcon', true); });
  await page.waitForTimeout(900);
  // 누르는 자리 — 컨트롤 가운데에서 (fx, fy) 만큼(반지름의 비율) 비껴서
  const at = async (id, fx = 0, fy = 0) => {
    const r = await page.evaluate(i => { const e = document.querySelector(`#panrad [data-lc="${i}"]`); if (!e) return null; const b = (['k', 'v'].includes(e.dataset.lk) ? e.querySelector(':scope > circle') : e).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height }; }, id);
    if (!r) throw new Error('컨트롤이 없다 — ' + id);
    return [r.x + fx * r.w / 2, r.y + fy * r.h / 2];
  };
  const click = async (id, fx, fy) => { const [x, y] = await at(id, fx, fy); await page.mouse.click(x, y); };
  const get = f => page.evaluate(f);

  const lay = await get(() => {
    const R = document.querySelector('#panrad .lc-svg').getBoundingClientRect(), out = [], cov = [];
    const all = [...document.querySelectorAll('#panrad [data-lc]')];
    all.forEach(e => { const b = e.getBoundingClientRect(); if (b.left < R.left - 1 || b.right > R.right + 1 || b.top < R.top - 1 || b.bottom > R.bottom + 1) out.push(e.dataset.lc); });
    // 가운데(또는 바깥쪽)를 눌렀을 때 그 컨트롤이 실제로 잡히나
    all.forEach(e => { const b = e.getBoundingClientRect(), hit = [[0, 0], [0.75, 0], [-0.75, 0], [0, 0.6]].some(([fx, fy]) => { const h = document.elementFromPoint(b.left + b.width / 2 + fx * b.width / 2, b.top + b.height / 2 + fy * b.height / 2); const c = h && h.closest('[data-lc]'); return c === e; }); if (!hit) cov.push(e.dataset.lc); });
    const ids = all.map(e => e.dataset.lc); return { n: all.length, out, cov, dup: ids.filter((x, i) => ids.indexOf(x) !== i), on: document.getElementById('panrad').classList.contains('lc-on'), cb: document.querySelectorAll('#panrad [data-lc^="brk:"]').length };
  });
  t.ok(lay.on && lay.n >= 120 && lay.cb === 14 && !lay.out.length && !lay.cov.length && !lay.dup.length, `배치 — 컨트롤 ${lay.n}개 · 차단기 ${lay.cb} · 판 밖 ${JSON.stringify(lay.out)} · 가려짐 ${JSON.stringify(lay.cov)} · 겹친 이름 ${JSON.stringify(lay.dup)}`);

  // 무전 · 항법
  const c0 = await get(() => panr.vhf.f[1]); await click('com', 0.85, 0); const c1 = await get(() => panr.vhf.f[1]); await click('com', 0.3, -0.1); const c2 = await get(() => panr.vhf.f[1]);
  await click('com:xfr', 0, -0.6); const com = await get(() => +cduRadio('com1').act);
  t.ok(Math.abs(c1 - c0 - 1) < 1e-3 && Math.abs(c2 - c1 - 0.025) < 1e-3 && Math.abs(com - c2) < 1e-3, `COM — 바깥 1MHz · 안 25kHz · XFR → CDU COM1 (${c0} → ${c1} → ${c2} → ${com})`);
  const n0 = await get(() => +cduRadio('nav1').stb); await click('nav', -0.85, 0); const n1 = await get(() => +cduRadio('nav1').stb); await click('nav:xfr', 0, -0.6); const nv = await get(() => [+cduRadio('nav1').act, +navRadios.NAV1.freq]);
  t.ok(Math.abs(n0 - n1 - 1) < 1e-3 && Math.abs(nv[0] - n1) < 1e-3 && Math.abs(nv[1] - n1) < 1e-3, `NAV — 바깥 −1MHz · XFR → NAV1 수신기 (${n0} → ${n1} · ${nv})`);
  const a0 = await get(() => b206r.adf.f.slice()); await click('adf', 0.3, -0.1); await click('adf:xfr', 0, -0.6); const a1 = await get(() => b206r.adf.f.slice());
  t.ok(a1[0] === a0[1] + 1 && a1[1] === a0[0], `ADF — 예비 +1kHz · XFR (${a0} → ${a1})`);
  // Collins XFR/MEM(아래 — 기억 채널 10개 차례로) · STO(아래 주파수 → 지금 채널) · 놓으면 레버 가운데
  await get(() => { plc.memI.com = -1; plc.memI.nav = -1; plcUi.mch = {}; });
  await click('com:xfr', 0, 0.6); const m1 = await get(() => [panr.vhf.f[1], plc.mem.com[0], plc.memI.com, document.querySelector('#panrad [data-ld="comM"]').textContent, document.querySelector('#panrad [data-lc="com:xfr"]').dataset.p]);
  for (let i = 0; i < 10; i++) await click('com:xfr', 0, 0.6); const m2 = await get(() => [plc.memI.com, panr.vhf.f[1] === plc.mem.com[0]]);
  await click('com', 0.3, -0.1); const sf = await get(() => panr.vhf.f[1]); const mt = await get(() => document.querySelector('#panrad [data-ld="comM"]').textContent);
  await click('com:sto'); const sto = await get(() => [plc.mem.com[0], plc.mem.com[1], document.querySelector('#panrad [data-ld="comM"]').textContent]);
  t.ok(m1[0] === m1[1] && m1[2] === 0 && m1[3] === 'CH 1' && m1[4] === 'mid' && m2[0] === 0 && m2[1] && mt === '' && sto[0] === sf && sto[1] !== sf && sto[2] === 'CH 1',
    `COM XFR/MEM · STO — 아래 = 기억 채널(${m1}) · 10번 넘기면 CH 1(${m2}) · 노브로 바꾸면 CH 표시 꺼짐 · STO → CH 1 ← ${sf} (${sto})`);
  await click('nav:xfr', 0, 0.6); const nm = await get(() => [_plcNav()[1], plc.mem.nav[plc.memI.nav]]); await click('adf:xfr', 0, 0.6); const am = await get(() => [b206r.adf.f[1], plc.mem.adf[plc.memI.adf]]);
  t.ok(Math.abs(nm[0] - nm[1]) < 1e-6 && am[0] === am[1], `NAV · ADF 도 MEM — 기억 채널을 예비 줄에 (${nm} · ${am})`);
  // DME 42(가운데 계기판) — 숫자 왼쪽에 NAV1 국 이름
  const dm = await get(() => { setNavRadio('NAV1', '110.60', null); const c = document.createElement('canvas'); c.width = 1000; c.height = 700; pantherDrawTo(c); return [panDmeTxt.id, panDmeTxt.d]; });
  t.ok(dm[0] === 'YAG' && Number.isFinite(dm[1]), `DME 42 — 숫자 왼쪽 국 이름(${dm})`);
  await click('atc', 0.3, -0.1); const x1 = await get(() => [panr.tdr.code, cduXpdrCode()]); await click('atcSel', -0.5, 0); const xm = await get(() => panr.tdr.mode);
  t.ok(x1[0] === '1201' && x1[1] === '1201' && xm === 'ON', `ATC — 코드 · 모드 (${x1} · ${xm})`);
  await click('arcFrq', 0.5, 0); await click('arcCrs', 0.5, 0); const ar = await get(() => [arc.u1.frq, arcFreq('u1'), document.querySelector('#panrad [data-ld="arcF"]').textContent]);
  t.ok(ar[0] === 'MAN' && ar[2] === ar[1].toFixed(3), `ARC-210 — PRST → MAN · 커서 자리 · 표시 (${ar})`);
  await click('hfVol', 0.2, 0); await click('hfVol', 0.2, 0); const h0 = await get(() => [panr.hf.on, panr.hf.f]);
  await click('hfCur', 0.3, 0); const h1 = await get(() => panr.hf.f); await click('hfChan', 0.5, 0); const h2 = await get(() => panr.hf.f);
  t.ok(h0[0] && Math.abs(h1 - h0[1] - 1) < 1e-3 && h2 === 2.182, `HF — VOL 로 켜짐 · VALUE 1MHz · CHAN 2182 (${h0} → ${h1} → ${h2})`);
  await click('pil:v:uhf'); const mic = await get(() => [cduMic(), plc.aud.pil.mic]); await click('pil:v:ics', 0, -0.85); const vol = await get(() => plc.aud.pil.vol.ics);
  t.ok(mic[0] === 'U/VHF' && mic[1] === 'U/VHF' && vol === 8, `PILOT 오디오 — 흰 머리 = 송신 선택(MIC ${mic}) · 눕힌 판에서도 위쪽이 + (${vol})`);
  const [px, py] = await at('cop:ptt', 0, 0.6); await page.mouse.move(px, py); await page.mouse.down(); const tx1 = await get(() => kuhTxOn()); await page.mouse.up(); const tx2 = await get(() => kuhTxOn());
  t.ok(!tx2, `RAD — 놓으면 송신이 끊긴다(누름 ${tx1} · 놓음 ${tx2})`);
  // GPS · DOPPLER
  await click('gps:NRST'); await click('gpsMenu', 0.8, 0); const g = await get(() => [panr.gps.page, panr.gps.i, document.querySelector('#panrad [data-ld="gps1"]').textContent.slice(0, 8)]);
  t.ok(g[0] === 'NRST' && g[1] === 1 && g[2] === 'NRST APT', `GPS 2101 — NRST · MENU 노브 (${g})`);
  await click('dopPwr', 0, 0.6); const d1 = await get(() => panr.dop.pwr); await click('dopSea'); const d2 = await get(() => panr.dop.sea); await click('dopPwr', 0, -0.6); const d3 = await get(() => panr.dop.pwr);
  t.ok(d1 === 'OFF' && d2 === false && d3 === 'ON', `DOPPLER — ${d1} · ${d2} · ${d3}`);
  // AFCS
  const af = await get(() => afcsAxes().ap1); await click('lane1'); const af1 = await get(() => [afcsAxes().ap1, document.querySelector('#panrad [data-ll="an1Pa"]').classList.contains('on')]); await click('lane1');
  await click('sas', 0, 0.6); const sas = await get(() => afcsAxes().sas.join()); await click('sas', 0, -0.6); const sas2 = await get(() => afcsAxes().sas.join());
  t.ok(af && !af1[0] && af1[1] && sas === 'false,true,true' && sas2 === 'false,false,false', `AFCS — LANE 1 OFF → 황색 · SAS → 롤/피치 SAS (${af1} · ${sas} → ${sas2})`);
  // CDV 155 — 권장 엔벨로프(교범 4.2) 안에서 건다 · CPL COLL / CYCL 을 끄면 그 채널 모드가 풀린다
  const spd0 = await get(() => { const v = S.spd; S.spd = 20; S.vs = 0; return v; });
  await click('cdv:hdg'); const alLow = await get(() => hdgSelOn);   // AFCS APM 2010 — HDG 는 26kt 위에서만
  await get(() => { S.spd = 90; S.vs = 0; });
  await click('cdv:alt'); const al = await get(() => [altHoldOn, document.querySelector('#panrad [data-ll="cdvalt"]').classList.contains('on')]); await click('cdv:hdg'); const hd = await get(() => hdgSelOn && panAfcsStrip().lat === 'HDG' && panAfcsStrip().pit === 'ALT');
  await click('crhtK', 0.5, 0); const ck = await get(() => selCrht);
  await click('cplC'); const relC = await get(() => [altHoldOn, hdgSelOn, plc.cpl.coll]); await click('cplY'); const relY = await get(() => [hdgSelOn, plc.cpl.cycl]);
  await click('cdv:alt'); const noCpl = await get(() => altHoldOn); await click('cplC'); await click('cplY');
  t.ok(!alLow && al[0] && al[1] && hd && ck === 510 && relC.join() === 'false,true,false' && relY.join() === 'false,false' && !noCpl,
    `커플러 — 20kt 에선 HDG 안 걸림(26kt↑) · 90kt ALT(사이클릭 축 · STRIP PIT ALT) · HDG(STRIP LAT) · CR.HT 노브 10ft(${ck}) · CPL COLL OFF → ALT 만 풀림(${relC}) · CPL CYCL OFF → HDG 풀림 · CPL 꺼지면 못 건다`);
  await get(() => { S.spd = 30; }); await click('cdv:vora'); const vor = await get(() => navApOn);   // VOR · NAV · LOC 는 35kt 위
  const ap = await get(() => { const o = {}; const c0 = selCrht; selCrht = 2500; o.cr = plcCdvEnv('crht'); selCrht = 50; o.cr2 = plcCdvEnv('crht'); selCrht = c0;
    S.spd = 50; o.ax = plcAltAxis(); S.spd = 30; o.ax2 = plcAltAxis(); S.spd = 39; o.ct = panCoordTurnOk(); S.spd = 41; o.ct2 = panCoordTurnOk(); S.spd = 30;
    // FLY-UP — H.HT 70ft 를 잡은 뒤 40ft 로 내려가면 높이 모드를 풀고 자동 상승(GA)
    const k0 = { c: crhtOn, t: tdOn, g: gaOn, s: selCrht }, ra0 = radarAltFt, ga0 = gaEngage; let ga = 0, ra = 70;
    radarAltFt = () => ra; gaEngage = () => { ga++; }; crhtOn = true; tdOn = false; gaOn = false; selCrht = 70;
    try { plcAfcsTick(); ra = 40; plcAfcsTick(); o.fly = ga === 1 && panAfcsStrip().coll === 'FLY-UP'; }
    finally { radarAltFt = ra0; gaEngage = ga0; crhtOn = k0.c; tdOn = k0.t; gaOn = k0.g; selCrht = k0.s; plcFly.on = 0; }
    return o; });
  t.ok(/2,450/.test(ap.cr) && ap.cr2 === '' && ap.ax2 === 'coll' && !ap.ct && ap.ct2 && ap.fly, `AFCS APM 2010 — FLY-UP(H.HT 70 → 40ft 자동 상승) · CR.HT 10~2,450ft(${ap.cr}) · ALT 60kt 아래 컬렉티브 축 · 선회 조화 40kt 위`);
  await click('lane1'); await click('lane2'); await get(() => { S.spd = 90; }); await click('cdv:alt'); const lane0 = await get(() => altHoldOn);
  await click('cdv:ck'); await page.waitForTimeout(450); const ckTxt = await get(() => [document.querySelector('#panrad [data-ld="cdv"]').textContent, document.querySelector('#panrad [data-ll="cdvfail"]').classList.contains('on')]);
  await click('lane1'); await click('lane2'); await click('cdv:ck'); await page.waitForTimeout(450); const ckOk = await get(() => document.querySelector('#panrad [data-ld="cdv"]').textContent);
  await click('fdC'); const fd1 = await get(() => [pans.fd.on, plc.fdx.coll]); await click('fdC'); const fd2 = await get(() => pans.fd.on);
  await page.evaluate(v => { S.spd = v; }, spd0);
  t.ok(!vor && !lane0 && ckTxt[0] === 'FAIL LANE' && ckTxt[1] && ckOk === 'CHECK OK' && fd1.join() === 'true,true' && !fd2,
    `커플러 — VOR.A 30kt 거절 · LANE 둘 다 꺼지면 못 건다 · CHECK → ${ckTxt} / ${ckOk} · F/D COLL ${fd1} → ${fd2}`);
  // 부주 · 차단기 · 연료
  // EMERG FLOAT — 땅 위 AUTO 는 무장 안 됨(80kt · 200ft 넘어야) · MAN 은 무장 · 덮개 열고 다시 눌러야 팽창 · OFF
  await click('fltSel', 0.5, 0); await page.waitForTimeout(450); const f1 = await get(() => [panr.float, plc.fltMode]);
  await click('fltSel', 0.5, 0); await page.waitForTimeout(450); const f1m = await get(() => [panr.float, plc.fltMode]);
  await click('fltGuard'); const inf0 = await get(() => !!panr.floatInfl); await click('fltGuard'); const inf1 = await get(() => !!panr.floatInfl);
  await click('fltSel', -0.5, 0); await click('fltSel', -0.5, 0); await page.waitForTimeout(450); const f2 = await get(() => panr.float);
  t.ok(f1.join() === 'OFF,AUTO' && f1m.join() === 'ARMED,MAN' && !inf0 && inf1 && f2 === 'OFF', `EMERG FLOAT — 땅 위 AUTO ${f1} · MAN ${f1m} · 덮개 열고 다시 눌러야 팽창(${inf0} → ${inf1}) · OFF ${f2}`);
  await click('brk:VHF'); const b1 = await get(() => [!!pans.brk.VHF, document.querySelector('#panrad [data-l7="comA"]').innerHTML === '']); await click('brk:VHF'); const b2 = await get(() => !!pans.brk.VHF);
  t.ok(b1[0] && b1[1] && !b2, `차단기 — VHF 를 당기면 COM 창이 꺼진다 (${b1} · ${b2})`);
  await click('fu:p1', 0, 0.6); const fu = await get(() => pano.fuel.p1); await click('fu:p1', 0, -0.6); const fu2 = await get(() => pano.fuel.p1);
  t.ok(fu === 'OFF' && fu2 === 'ON', `FUEL PUMP 1 (${fu} · ${fu2})`);
  const st = await get(() => { startStateApply(); return [ovhdGet('atPitch'), ovhdGet('ap1'), aseAutoTrim('pitch')].join(); });
  t.ok(st === 'OUT,OUT,true', `새로 시작 — LANE · 트림 모두 ON(흰수리 AUTO TRIM OFF 를 따르지 않는다) (${st})`);
  // 모든 컨트롤을 한 번씩 — 예외 없이
  const sw = await get(() => { const n0 = _swallowByFile().filter(f => /48d/.test(f.file)).reduce((a, f) => a + f.n, 0); document.querySelectorAll('#panrad [data-lc]').forEach(e => { if (!/ptt$/.test(e.dataset.lc)) { plcDo(e.dataset.lc, 1); plcDo(e.dataset.lc, -1); } }); return _swallowByFile().filter(f => /48d/.test(f.file)).map(f => JSON.stringify(f.top)).join() + '|' + n0; });
  t.ok(sw === '|0', `모든 컨트롤 조작 — 삼킨 예외 없음 (${sw})`);
  await get(() => { try { afcsReleaseAll(); pans.brk = {}; _pansSave(); panrAct('elt:ARM'); Object.assign(pano.el, { inv1: 'ON', inv2: 'ON', gen1: 'ON', gen2: 'ON', bat1: 'ON', bat2: 'ON', alt: 'ON', shed: 'NORM', cut: false }); ocUi.cut = ocUi.shed = 0; _panoSave(); panoApply(); } catch (e) { /* 그만 */ } });   // 위 '모든 컨트롤'이 전원(CUT OFF · BAT RLY)까지 건드렸다
  // 예전 목록 화면은 없다 · W&B 는 실기 배치 안(빈 상자 자리)
  const nl = await get(() => [document.querySelectorAll('#panrad .pr-col, #panrad .lc-view').length, document.getElementById('panrad').classList.contains('lc-on')]);
  t.ok(nl[0] === 0 && nl[1], `목록 화면 · 전환 단추 없음 — 실기 배치만 (${nl})`);
  const wb0 = await get(() => pans.wb.pax); await click('wb:pax+'); const wb1 = await get(() => [pans.wb.pax, document.querySelector('#panrad [data-ld="wbpax"]').textContent, document.querySelector('#panrad [data-ld="wbS"]').textContent]);
  await click('wb:pax-');
  t.ok(wb1[0] === wb0 + 1 && wb1[1] === String(wb0 + 1) && /^GW \d+kg .*CG/.test(wb1[2]), `W&B 판 — PAX + → ${wb1[0]}명 · ${wb1[2]}`);
  // FUEL TRANSFER — 좌 · 우로 젖히는 스위치 · 위 시현창은 연료가 흐르는 쪽 화살표만 녹색
  await get(() => { pans.fuel.fwd = 300; pans.fuel.aft = 300; pano.fuel.xfer = 'OFF'; plcUi.fuTest = 0; });
  const xs = async () => { await page.waitForTimeout(80); return get(() => [pano.fuel.xfer, document.querySelector('#panrad [data-lc="fu:xfer"]').dataset.p, document.querySelector('#panrad [data-ll="fuXL"]').classList.contains('on'), document.querySelector('#panrad [data-ll="fuXR"]').classList.contains('on')].join()); };
  await click('fu:xfer', -0.8, 0); const xL = await xs(); await click('fu:xfer', -0.8, 0); const xL2 = await xs();
  await click('fu:xfer', 0.8, 0); const xO = await xs(); await click('fu:xfer', 0.8, 0); const xR = await xs();
  await get(() => { pans.fuel.aft = 454; plcRender(); }); const xRfull = await xs();
  await click('fu:xfer', -0.8, 0); await get(() => { pans.fuel.fwd = 454; pans.fuel.aft = 454; });
  t.ok(xL === 'L,up,true,false' && xL2 === xL && xO === 'OFF,mid,false,false' && xR === 'R,dn,false,true' && xRfull === 'R,dn,false,false',
    `TRANSFER 스위치 — 왼쪽 ⇐ ${xL} · 가운데 ${xO} · 오른쪽 ⇒ ${xR} · 받는 쪽이 차면 화살표 꺼짐 ${xRfull}`);
  // 연료 관리 패널(교범 Figure 1) — FUEL TEST 는 모든 등 · FUEL JET 은 덮개를 열고(한 번) 다시 눌러야
  await get(() => { pano.fuel.jet1 = 'OFF'; pano.fuel.jet2 = 'OFF'; plcUi.jetCov1 = plcUi.jetCov2 = 0; });
  await click('fu:test'); await page.waitForTimeout(450); const ftl = await get(() => ['fuQ1', 'fuF1', 'fuP2', 'fuJ1', 'fuJ2', 'fuXL'].map(k => document.querySelector(`#panrad [data-ll="${k}"]`).classList.contains('on')).join());
  await click('fu:jet1', 0, -0.6); const j1 = await get(() => pano.fuel.jet1); await click('fu:jet1', 0, -0.6); const j2 = await get(() => pano.fuel.jet1); await page.waitForTimeout(450);
  const jl = await get(() => document.querySelector('#panrad [data-ll="fuJ1"]').classList.contains('on')); await click('fu:jet1', 0, 0.6); const j3 = await get(() => pano.fuel.jet1);
  await click('fu:add', 0, -0.6); const ad = await get(() => pano.fuel.add); await click('fu:add', 0, 0.6); await get(() => { plcUi.fuTest = 0; });
  t.ok(ftl === 'true,true,true,true,true,true' && j1 === 'OFF' && j2 === 'ON' && jl && j3 === 'OFF' && ad === 'ON', `연료 관리 패널 — FUEL TEST 등(${ftl}) · FUEL JET 덮개 → ${j1}/${j2}/${j3} · ADD TANK ${ad}`);
  // 손가락으로 기기를 누르면 그 판이 크게 — 첫 누름은 확대만(조작 안 함) · 커진 채로 조작 · ◀ 전체 콘솔
  const touch = (id, fx = 0.85) => page.evaluate(([i, fx]) => { const e = document.querySelector(`#panrad [data-lc="${i}"]`), r = (e.querySelector(':scope > circle') || e).getBoundingClientRect(), x = r.left + r.width * fx, y = r.top + r.height / 2;
    const o = { bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, button: 0 }; e.dispatchEvent(new PointerEvent('pointerdown', o)); e.dispatchEvent(new PointerEvent('pointerup', o)); return r.width; }, [id, fx]);
  // 확대 움직임이 끝날 때까지(바쁜 CI 에서 고정 대기는 모자랐다)
  const zw = () => page.waitForFunction(() => !PLC_ZM.busy, null, { timeout: 5000 }).catch(() => {});
  const op0 = await get(() => arc.u1.op), w0 = await touch('arcOp'); await page.waitForFunction(() => document.querySelector('#panrad .lc-root').classList.contains('lc-zoom'), null, { timeout: 3000 }).catch(() => {}); await page.waitForTimeout(60); await zw();
  const z1 = await get(() => [document.querySelector('#panrad .lc-root').classList.contains('lc-zoom'), arc.u1.op, getComputedStyle(document.querySelector('#panrad .lc-back')).display, document.querySelector('#panrad .lc-svg').getAttribute('viewBox')]);
  const w1 = await touch('arcOp'); await page.waitForTimeout(100); const op1 = await get(() => arc.u1.op);
  t.ok(z1[0] && z1[1] === op0 && z1[2] !== 'none' && w1 > w0 * 1.8 && op1 !== op0, `기기를 누르면 확대 — ARC-210 ${w0.toFixed(0)}→${w1.toFixed(0)}px · 첫 누름은 조작 안 함(${z1[1]}) · 커진 채 조작 → ${op1} · viewBox ${z1[3]}`);
  await touch('arcOp', 0.15);   // 되돌려 둔다(왼쪽 = −)
  // 커진 채 옆 판을 누르면 그 판으로 · ◀ 전체 콘솔 · Esc
  await touch('arcSq'); await page.waitForTimeout(60); await zw(); const sw2 = await touch('hfChan'); await page.waitForTimeout(60); await zw();
  const hz = await get(() => [document.querySelector('#panrad [data-lc="hfChan"]').closest('.lc-pl') === PLC_ZM.cur]);
  await page.click('#panrad .lc-back'); await page.waitForTimeout(60); await zw();
  const z2 = await get(() => [document.querySelector('#panrad .lc-root').classList.contains('lc-zoom'), document.querySelector('#panrad .lc-svg').getAttribute('viewBox')]);
  await get(() => plcZoom('gpsMenu', 0)); await page.keyboard.press('Escape'); await page.waitForTimeout(60); await zw(); const z3 = await get(() => PLC_ZM.cur === null);
  t.ok(hz[0] && !z2[0] && z2[1] === `0 0 980 ${LC_H_T}` && z3, `옆 판으로 옮겨 확대 · ◀ 전체 콘솔 · Esc 로 돌아온다 (${hz} · ${z2} · ${z3} · ${sw2.toFixed(0)})`);
  // 마우스는 전체 화면에서도 컨트롤을 곧바로 · 판 빈 곳은 확대
  const md0 = await get(() => pans.wb.cargo); await click('wb:cargo+'); const md1 = await get(() => [pans.wb.cargo, PLC_ZM.cur === null]); await click('wb:cargo-');
  t.ok(md1[0] === Math.min(1000, md0 + 50) && md1[1], `마우스 — 전체 화면에서 곧바로 누른다 (${md1})`);
  t.ok(!page.errors || !page.errors.length, `페이지 오류 없음 (${(page.errors || []).join(' / ')})`);
}
