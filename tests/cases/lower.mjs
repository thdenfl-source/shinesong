// LOWER CONSOLE(하부 콘솔) — 탭 'LOWER' 로 여는 하부 콘솔(js/19-lower.js). 상부 콘솔과 같은 엔진·저장소.
// 눌러 두는 버튼(lpb) · 키(key) · 표시등(lamp) 과 연동(PARKING BRAKE · FUEL 패널 · AFCAU AP1/AP2)을 본다.
import { SIM_SETUP_SRC } from './simmode.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, frames, ticks } from '../lib/env.mjs';
export const name = '하부 콘솔';

export async function run(page, t) {
  await page.evaluate(() => { localStorage.removeItem('ovhdState'); selectPanel('right', 'lcon', true); });
  const lconUp = () => page.waitForFunction(() => { const w = document.getElementById('lcon-wrap'); return !!w && !w.classList.contains('page-hidden') && w.getBoundingClientRect().width > 100; }, null, { timeout: 10000 }).then(() => frames(page), () => {});
  await lconUp();
  const info = await page.evaluate(() => {
    const w = document.getElementById('lcon-wrap');
    const ids = LCON_PLATES.flatMap(p => p.items.filter(i => i.id).map(i => i.id));
    return { shown: !w.classList.contains('page-hidden') && w.getBoundingClientRect().width > 100,
             tab: !!document.querySelector('#page-tabs [data-sel="lcon"].active'),
             plates: w.querySelectorAll('.ov-plate').length, ctrls: w.querySelectorAll('[data-ov]').length, defs: ids.length,
             lamps: w.querySelectorAll('.ov-lamp').length,
             panels: ['BLADE DE-ICE', 'LWC', 'FAIL', 'PRESS', 'CHELTON', 'SAR DF', 'Technisonic', 'A790', 'AUX IN', 'SIREN', 'TRILL', 'PLAY', 'AHRS', 'AUTO TRIM', 'TRIM FEEL', 'MAP', 'EMERG', 'CABLE CUT', 'CPI CONTROLLER', 'X-FEED', 'XFER', 'PUSH ON', 'AVCS', 'MPP', 'RADAR',
                      'NOSE WHEEL LOCK', 'PARKING BRAKE'].filter(s => !w.textContent.includes(s)) };
  });
  t.ok(info.shown && info.tab, 'LOWER 탭으로 하부 콘솔이 열린다');
  t.eq(info.plates, 17, '판 열일곱 장(맨 위 ICE RATE · BLADE DE-ICE · SAR DF · 왼쪽 ⑰ ~ ⑪ · 빈 판 · 오른쪽 ⑥ ~ ⑩ · NOSE WHEEL LOCK/PARKING BRAKE)');
  t.ok(info.ctrls === info.defs && info.ctrls >= 60 && info.lamps === 14, `스위치·버튼이 다 그려진다 (${info.ctrls}/${info.defs}개 · 표시등 ${info.lamps})`);   // ⑮ VCCP 9개는 전탐석과 같은 면판(html)으로
  t.eq(info.panels.length, 0, `그림의 패널 글자가 다 있다${info.panels.length ? ' (없음: ' + info.panels.join(', ') + ')' : ''}`);
  // 판 색 — 하부 콘솔(페디스털)은 조금 밝은 검은 판 · 상부 콘솔은 회색 그대로(같은 .ov-plate)
  const plc = await page.evaluate(() => {
    const rgb = el => (getComputedStyle(el).backgroundImage.match(/rgb\((\d+), (\d+), (\d+)\)/g) || []).map(c => c.match(/\d+/g).map(Number));
    const lo = rgb(document.querySelector('#lcon-wrap .ov-plate'));
    const up = document.createElement('div'); up.className = 'ov-plate'; document.getElementById('ovhd-wrap').appendChild(up);
    const u = rgb(up); up.remove();
    const br = document.querySelector('#lcon-wrap .ov-br span');
    return { lo, u, br: br ? getComputedStyle(br).backgroundColor : '' };
  });
  t.ok(plc.lo.length === 3 && plc.lo.every(c => Math.max(...c) <= 56 && Math.min(...c) >= 30) && plc.u.length === 3 && plc.u.every(c => Math.min(...c) >= 60) && plc.br === 'rgb(42, 42, 46)',
    `하부 콘솔(페디스털) 판 — 조금 밝은 검은색 ${JSON.stringify(plc.lo)} · 묶음 글자 바탕 ${plc.br} · 상부 콘솔은 회색 그대로 ${JSON.stringify(plc.u)}`);

  const press = async (sel, hold = 0) => {
    const b = await page.locator(sel).first().boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down();
    if (hold) await page.waitForTimeout(hold);
    await page.mouse.up(); await frames(page, 1);
  };
  const get = id => page.evaluate(i => ovhdGet(i), id);
  // 눌러 두는 버튼 — 누르면 IN(글씨가 켜진다), 한 번 더 누르면 OUT
  await press('[data-ov="ap1"] .ov-hit');
  const a1 = await get('ap1'), lit = await page.evaluate(() => document.querySelector('[data-ov="ap1"]').classList.contains('in'));
  await press('[data-ov="ap1"] .ov-hit');
  t.ok(a1 === 'IN' && lit && await get('ap1') === 'OUT', `AFCAU AP1 OFF — 누르면 들어가 글씨가 켜지고 다시 누르면 나온다 (${a1})`);
  // 키 — 누르는 동안만 · 표시등(FLOATS TEST 를 누르는 동안 켜진다)
  const b0 = await page.locator('[data-ov="fltTest"] .ov-hit').boundingBox();
  await page.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2); await page.mouse.down(); await frames(page, 1);
  const during = await page.evaluate(() => [ovhdGet('fltTest'), document.querySelectorAll('#lcon-wrap .ov-lamp.on').length]);
  await page.mouse.up(); await frames(page, 1);
  const after = await page.evaluate(() => [ovhdGet('fltTest'), document.querySelectorAll('#lcon-wrap .ov-lamp.on').length]);
  t.ok(during[0] === 1 && during[1] === 8 && after[0] === 0 && after[1] === 0,
    `FLOATS TEST 키 — 누르는 동안만 BTL 표시등 8개가 켜진다 (${during.join('/')} → ${after.join('/')})`);
  // 레버 — PARKING BRAKE RELEASE · EMER · SET(누름쇠 없이 바로 오간다)
  await press('[data-ov="parkBrake"] [data-hz="p2"]'); const pk2 = await get('parkBrake');
  await press('[data-ov="parkBrake"] [data-hz="p0"]'); const pk0 = await get('parkBrake');
  await press('[data-ov="parkBrake"] [data-hz="p1"]'); const pk1 = await get('parkBrake');
  await press('[data-ov="parkBrake"] [data-hz="p0"]');
  t.ok(pk2 === 'SET' && pk0 === 'RELEASE' && pk1 === 'EMER', `PARKING BRAKE 레버 SET · RELEASE · EMER 를 고를 수 있다 (${pk2} · ${pk0} · ${pk1})`);
  // 연동
  const L = await page.evaluate(`(() => {
    (${SIM_SETUP_SRC})();
    const o = {};
    ovhdSet('parkBrake', 'SET'); o.parkOn = simParkBrake === true && simParkBrakeOn() && !simEmerBrake;
    ovhdSet('parkBrake', 'EMER'); o.emer = simEmerBrakeOn() && !simParkBrake;
    const seen = [], orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (x, ...a) { seen.push(String(x)); return orig.call(this, x, ...a); };
    try { drawPFD(); } finally { CanvasRenderingContext2D.prototype.fillText = orig; }
    o.emerPfd = seen.includes('EMER BRAKE');
    o.order = GND_WHEEL_BRK < GND_EMER_BRK && GND_EMER_BRK < GND_PARK_BRK;
    ovhdSet('parkBrake', 'RELEASE'); o.parkOff = simParkBrake === false && simEmerBrake === false;
    simSpaceDown(1000); simSpaceUp(); simSpaceDown(1400); simSpaceUp();      // 스페이스 두 번 — 파킹 SET
    o.spaceSet = ovhdGet('parkBrake') === 'SET' && simParkBrake;
    simSpaceDown(5000); simSpaceUp(); simSpaceDown(5400); simSpaceUp();
    o.spaceRel = ovhdGet('parkBrake') === 'RELEASE' && !simParkBrake;
    selectPanel('right', 'sysp', true);
    const texts = () => {
      const proto = CanvasRenderingContext2D.prototype, orig = proto.fillText, seen = [];
      proto.fillText = function (x, ...a) { seen.push(String(x).trim()); return orig.call(this, x, ...a); };
      try { sysDraw(); } finally { proto.fillText = orig; }
      return seen;
    };
    return new Promise(res => setTimeout(() => {
      sysPageSet('asys_status'); const s0 = texts();
      ovhdSet('xFeed', 'ENG1'); ovhdSet('aux1Xfer', 'ON'); const s1 = texts();
      o.xfeed = s1.filter(x => x === 'Open').length === s0.filter(x => x === 'Open').length + 1;   // MFSOV 의 Open 둘에 Crossfeed 가 더해진다
      o.aux = s1.includes('On');
      sysPageSet('asys_fuel'); fuel.aft -= 100; ovhdSet('xferSel', 'LH'); sysTick(); texts(); o.tp = fuelDrawn.tp === -1; fuelReset();
      sysPageSet('asys_afcs'); aseOn = true; const f0 = texts().filter(x => x === 'ON').length;
      ovhdSet('ap1', 'IN'); const f1 = texts().filter(x => x === 'ON').length;
      o.afcs = [f0, f1];
      ovhdReset('lcon'); aseOn = false; sysPageSet('asys_fuel');
      toggleSimMode(false); selectPanel('right', 'map', true); localStorage.removeItem('ovhdState');
      res(o);
    }, 150));
  })()`);
  t.ok(L.parkOn && L.parkOff, 'PARKING BRAKE 레버 SET · RELEASE 가 SIM 파킹 브레이크를 걸고 푼다');
  t.ok(L.emer && L.emerPfd && L.order, 'EMER — 비상 브레이크(세기는 스페이스 6 < EMER 9 < SET 12 kt/s) · PFD 에 EMER BRAKE');
  t.ok(L.spaceSet && L.spaceRel, '스페이스 두 번으로 파킹을 걸고 풀면 레버도 SET · RELEASE 로 따라간다');
  t.ok(L.xfeed && L.aux, 'FUEL 패널 X-FEED · AUX1 XFER 가 Aircraft Status(Crossfeed Valve Open · E-AUX1 On)에 보인다');
  t.ok(L.tp, 'FUEL 패널 XFER LH — Fuel 화면 TP 에 왼쪽 이송 화살표(◀)');
  t.ok(L.afcs[0] === 6 && L.afcs[1] === 3, `AFCAU AP1 OFF 를 누르면 AFCS 화면 레인 1 이 OFF (ON ${L.afcs[0]} → ${L.afcs[1]})`);

  // ── MPP RADAR · EGPWS · DMM · AVCS POWER — ON 은 녹색 · FCP 1 · N · 2 · MPP COM2 → CDU COM2 121.500 · AVCS 진동 저감 ──
  const m = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    selectPanel('right', 'lcon', true); await w(300);
    const col = id => { const e = document.querySelector(`.ov-stage [data-ov="${id}"] .ov-sq`); return e ? getComputedStyle(e).color : ''; };
    const o = {};
    ['mpp0', 'mpp1', 'mpp2', 'avcsPower'].forEach(id => ovhdSet(id, 'IN')); await w(500);
    // 색이 바뀌는 전환 효과가 끝날 때까지(검사를 여럿 함께 돌리면 늦다 — 6초까지 · tests/flaky.md)
    const grn = c => { const v = (c.match(/\d+/g) || []).map(Number); return v.length >= 3 && v[1] > 200 && v[1] - v[0] > 100 && v[1] - v[2] > 80; };
    for (let i = 0; i < 24 && !['mpp0', 'mpp1', 'mpp2', 'avcsPower'].map(col).every(grn); i++) await w(250);
    o.cols = ['mpp0', 'mpp1', 'mpp2', 'avcsPower'].map(col);
    o.st = ['mpp0', 'mpp1', 'mpp2', 'avcsPower'].map(id => ovhdGet(id)).join(','); o.dc = pwrDc();
    o.legend = document.querySelector('.ov-stage [data-ov="avcsPower"] .ov-sq').textContent;
    o.fcp = { pos: _ovhdDefs.fcpSel.pos.join(','), def: ovhdGet('fcpSel') };
    // AVCS — 처음 켜짐 · 공중(전이 양력 구간 20kt)에서만 진동을 줄인다 · 땅 위(WOW)에서는 쉰다
    o.def = _ovhdDefs.avcsPower.def;
    const s0 = { spd: S.spd, alt: S.alt }; S.spd = 20; S.alt = 1000;
    o.vibOn = ckVibAmp(); ovhdSet('avcsPower', 'OUT'); o.vibOff = ckVibAmp(); ovhdSet('avcsPower', 'IN');
    const ra = window.radarAltFt; window.radarAltFt = () => 0; o.gnd = { on: ckVibAmp(), act: avcsActive() }; ovhdSet('avcsPower', 'OUT'); o.gnd.off = ckVibAmp(); ovhdSet('avcsPower', 'IN'); window.radarAltFt = ra;
    S.spd = s0.spd; S.alt = s0.alt;
    ['mpp0', 'mpp1', 'mpp2'].forEach(id => ovhdSet(id, 'OUT'));
    // MPP COM2
    o.c0 = cduCom2Freqs(); ovhdSet('com2', 'IN'); o.c1 = cduCom2Freqs(); ovhdSet('com2', 'OUT');
    selectPanel('right', 'map', true);
    return o;
  });
  const isGreen = c => { const v = (c.match(/\d+/g) || []).map(Number); return v.length >= 3 && v[1] > 200 && v[1] - v[0] > 100 && v[1] - v[2] > 80; };   // 녹색 — 바뀌는 중(전환 효과)의 끝값 근처도 녹색이다
  t.ok(m.cols.every(isGreen) && m.legend === 'ON', `RADAR · EGPWS · DMM · AVCS POWER 의 ON 은 녹색 (${m.cols.join(' / ')} · ${m.legend} · ${m.st} · DC ${m.dc})`);
  t.ok(m.fcp.pos === '1,N,2' && m.fcp.def === 'N', `FCP 선택 — 1 · N(둘 다) · 2, 처음 N (${m.fcp.pos})`);
  t.ok(m.c1.act === '121.500' && m.c1.stb === '121.500' && m.c0.act !== '121.500', `MPP COM2 — CDU COM2 주 · 예비가 121.500 (${m.c0.act} → ${m.c1.act} / ${m.c1.stb})`);
  t.ok(m.def === 'IN' && m.vibOff > 0.2 && m.vibOn < 0.02, `AVCS — 처음 켜짐 · 공중에서 진동을 거의 없앤다 (${m.vibOff.toFixed(2)}° → ${m.vibOn.toFixed(3)}°)`);
  t.ok(!m.gnd.act && m.gnd.on === 0 && m.gnd.off === 0, `땅 위(WOW)에서는 AVCS 는 쉬고, 켜든 끄든 화면이 떨지 않는다 (${m.gnd.on} · ${m.gnd.off})`);

  // ── 맨 위 줄 — ICE RATE METER · BLADE DE-ICE · CHELTON SAR DF · PA(A790) ──
  await page.evaluate(() => { selectPanel('right', 'lcon', true); localStorage.removeItem('sardf'); });
  await lconUp();
  const top = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const o = {}, lampOn = txt => [...document.querySelectorAll('#lcon-wrap .ov-lamp')].some(l => l.textContent.trim() === txt && l.classList.contains('on'));
    const pl = [...document.querySelectorAll('#lcon-stage > .ov-plate')].slice(0, 3).map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.left)]; });
    const rest = [...document.querySelectorAll('#lcon-stage > .ov-plate')].slice(3).map(e => e.getBoundingClientRect().top);
    o.topRow = pl.every(p => p[0] === pl[0][0]) && pl[0][1] < pl[1][1] && pl[1][1] < pl[2][1] && rest.every(y => y > pl[0][0] + 50);
    // ── 착빙강도패널(ICE RATE METER) · BLADE DEICE — FLM 2.3 · 7.10 · SDS 30-60-00 (시간은 bdiStep 으로 흉내) ──
    const keep = { oat: window.oatNowC, mo: window.envMoisture, wow: window.fuelWow, ep: window.engParams, acc: envIce.acc };
    const step = (sec, sim = 0) => { for (let i = 0; i < sec * 4; i++) bdiStep(0.25, sim ? 0.25 : 0); _ovhdLampsPaint(); iceRender(0.25); };
    const cas = () => (typeof iceCas === 'function' ? iceCas().map(m => m.t).join(',') : '');
    window.oatNowC = () => -5; window.envMoisture = () => 1; o.lwc = iceLwc();
    window.oatNowC = () => 10; o.lwcWarm = iceLwc();
    window.oatNowC = () => 15; window.envMoisture = () => 0; iceShown = 0; iceMet.testT = -1; step(1);
    // PRESS TO TEST — 한 번 누르면 바늘이 가운데(1.0)로 · 5초에 ICE DETECD · 25초 남짓 뒤 0 으로 · 깃발은 서지 않는다
    ovhdSet('iceTest', 1); ovhdSet('iceTest', 0);
    step(3); o.t3 = { ang: iceAng(iceShown), v: iceShown, cas: cas(), fail: document.getElementById('iceRate').classList.contains('fail') };
    step(4); o.t7 = cas();
    step(30); o.t37 = { v: iceShown, testing: iceTesting(), cas: cas() };
    o.centre = iceAng(1); o.top = iceAng(2);
    // 착빙 감지 — POWER OFF 면 ICE DETECD · POWER 를 켜면 꺼진다
    window.oatNowC = () => -5; window.envMoisture = () => 1; step(1);
    o.det = { off: /ICE DETECD/.test(cas()) };
    // PBIT — 4초 뒤 TEST 등 15초 → POWER 등 · 75초 식힘
    o.pwr0 = lampOn('POWER');
    ovhdSet('bdiMode', 'AUTO'); ovhdSet('bdiPwr', 'ON'); o.det.on = !/ICE DETECD/.test(cas());
    step(3); o.pb3 = { test: lampOn('TEST'), pwr: lampOn('POWER') };
    step(2); o.pb5 = { test: lampOn('TEST'), pwr: lampOn('POWER') };
    step(15); o.pb20 = { test: lampOn('TEST'), pwr: lampOn('POWER'), cool: bdi.cool };
    // IBIT — MODE TEST 를 2초 잡으면 노브는 AUTO 로 · TEST 등 15초 · 첫 1.5초 #1 FAIL · 외기 4°C 넘으면 전원 ON 뒤 1번만
    window.oatNowC = () => 15; window.envMoisture = () => 0;
    ovhdSet('bdiMode', 'TEST'); step(1); o.ib1 = ovhdGet('bdiMode');
    step(1.25); o.ib2 = { mode: ovhdGet('bdiMode'), test: lampOn('TEST'), f1: lampOn('#1') };
    step(15); o.ib17 = lampOn('TEST');
    ovhdSet('bdiMode', 'TEST'); step(2.5); o.ibAgain = bdi.ibit;
    // 4°C 이하면 시험 사이 75초 식힘
    window.oatNowC = () => -10; ovhdSet('bdiMode', 'TEST'); step(2.5); o.ibCool = bdi.ibit;
    step(75); ovhdSet('bdiMode', 'TEST'); step(2.5); o.ibOk = bdi.ibit > 0; step(16); step(76);
    // 공중 · MANUAL M — MR 1·3 → MR 2·4(꼬리로터 함께) → 쉼 · 한 바퀴에 날개 얼음이 떨어진다
    window.fuelWow = () => false; window.engParams = () => ({ e1: { ng: 95, tq: 60 }, e2: { ng: 95, tq: 60 }, nr: 100 });
    ovhdSet('bdiMode', 'M'); envIce.acc = 0.6; const sh0 = bdi.sheds;
    step(1, 1); o.h1 = bdiHeat();
    const eot = bdiEot(); step(eot, 1); o.h2 = bdiHeat(); step(eot, 1); o.h3 = { ph: bdi.ph, acc: envIce.acc, sheds: bdi.sheds - sh0, ot: bdiOt() };
    // AUTO — 탐지기 고장이면 AUTO FAIL 등 · 데우지 않는다 · CAS
    ovhdSet('bdiMode', 'AUTO'); envSet({ iceDetFail: true }); step(1, 1);
    o.af = { lamp: lampOn('AUTO'), heat: bdiHeating(), flag: document.getElementById('iceRate').classList.contains('fail'), cas: cas() };
    envSet({ iceDetFail: false }); step(1, 1); o.afOff = !lampOn('AUTO');
    // GROUND — 땅 · 로터 돎 · 4°C 이하 · 잇따라 3번까지 · 등
    window.fuelWow = () => true; ovhdSet('bdiMode', 'AUTO'); bdi.gndN = 0; bdi.gnd = 0;
    o.g1 = bdiGround(); step(0.5, 1); o.gLamp = lampOn('GROUND');
    bdi.gnd = 0; bdi.ph = 'OFF'; o.g2 = bdiGround(); bdi.gnd = 0; bdi.ph = 'OFF'; o.g3 = bdiGround(); bdi.gnd = 0; bdi.ph = 'OFF'; o.g4 = bdiGround(); bdi.gnd = 0;
    window.oatNowC = () => 10; bdi.gndN = 0; o.gWarm = bdiGround();
    o.modes = _ovhdDefs.bdiMode.pos.join(',');
    ovhdSet('bdiPwr', 'OFF'); ovhdSet('bdiMode', 'AUTO'); step(0.5); o.pwr2 = lampOn('POWER');
    window.oatNowC = keep.oat; window.envMoisture = keep.mo; window.fuelWow = keep.wow; window.engParams = keep.ep; envIce.acc = keep.acc; iceMet.testT = -1; iceShown = 0;
    // SAR DF — 켜고 121.5 에서 요구조자 비콘 방위 · CH16 은 신호 없음
    sdfBuild(); o.keys = document.querySelectorAll('#sardf .sdf-sk').length + '/' + document.querySelectorAll('#sardf .sdf-ar').length;
    const sv = { on: sar.on, lat: sar.lat, lon: sar.lon, state: sar.state }, s0 = { lat: S.lat, lon: S.lon, alt: S.alt, hdg: S.hdg };
    sdfKey('pwr'); SDF.test = 0;
    Object.assign(sar, { on: true, lat: S.lat + 0.05, lon: S.lon, state: 'wait' }); S.alt = 1000; S.hdg = 90;
    sdfKey('p0'); const txt = () => document.querySelector('#sardf .sdf-scr').textContent;
    o.df = txt(); { const h = document.querySelector('#sardf .sdf-scr').innerHTML.toLowerCase(); o.dfCol = { same: SDF_COL === KP_PIP_COL, lemon: h.includes(KP_PIP_COL), green: /#8fffa0|#5fdc70|#2f7f3c|#1f4a27/.test(h) }; } sdfKey('p3'); o.df16 = txt(); sdfKey('ent'); sdfKey('p0'); o.dfMag = txt(); sdfKey('ent');
    sdfKey('pwr'); o.dfOff = txt();
    Object.assign(sar, sv); Object.assign(S, s0);
    // PA — VOL OFF 면 조용 · 올리면 SIREN 을 누르는 동안 소리
    o.pa = { mic: _ovhdDefs.paMic.pos.join(','), vol: ovhdGet('paVol') };
    ovhdSet('paSiren', 1); o.pa.quiet = !_paSnd; ovhdSet('paSiren', 0);
    ovhdSet('paVol', 5); ovhdSet('paSiren', 1); o.pa.snd = !!_paSnd; ovhdSet('paSiren', 0); o.pa.stop = !_paSnd; ovhdSet('paVol', 0);
    return o;
  });
  t.ok(top.topRow, '맨 위 줄에 ICE RATE · BLADE DE-ICE · SAR DF 가 나란히 · 다른 판은 그 아래');
  t.ok(top.lwc > 1 && top.lwcWarm === 0, `ICE RATE — −5°C 구름 속 LWC ${top.lwc.toFixed(2)} g/m³ · 영상에서는 0`);
  t.ok(Math.abs(top.centre) < 0.01 && top.top > 80, `ICE RATE 눈금 — 1.0 이 가운데(위) · 2.0 까지(${top.top.toFixed(0)}°)`);
  t.ok(top.t3.v > 0.8 && Math.abs(top.t3.ang) < 15 && !/ICE DETECD/.test(top.t3.cas) && !top.t3.fail && /ICE DETECD/.test(top.t7),
    `PRESS TO TEST — 한 번 누르면 바늘이 가운데(1.0 · ${top.t3.ang.toFixed(0)}°) · 5초 뒤 CAS ICE DETECD · FAIL 깃발은 서지 않는다`);
  t.ok(top.t37.v === 0 && !top.t37.testing && !/ICE DETECD/.test(top.t37.cas), 'PRESS TO TEST — 25초 남짓 지시한 뒤 0 으로 · 바늘이 내리면 ICE DETECD 가 꺼진다');
  t.ok(top.det.off && top.det.on, '착빙 감지 — BLADE DEICE POWER OFF 면 ICE DETECD · POWER 를 켜면 꺼진다');
  t.ok(!top.pwr0 && !top.pb3.test && !top.pb3.pwr && top.pb5.test && !top.pb5.pwr && !top.pb20.test && top.pb20.pwr && top.pb20.cool > 70,
    'PBIT — POWER ON 뒤 4초에 TEST 등 · 15초 시험 → TEST 꺼지고 POWER 등(녹) · 75초 식힘');
  t.ok(top.ib1 === 'TEST' && top.ib2.mode === 'AUTO' && top.ib2.test && top.ib2.f1 && !top.ib17 && top.ibAgain === 0,
    'IBIT — MODE TEST 를 2초 잡으면 노브가 AUTO 로 · TEST 등 15초(#1 FAIL 부터 점검) · 외기 4°C 넘으면 전원 ON 뒤 1번만');
  t.ok(top.ibCool === 0 && top.ibOk, 'IBIT — 외기 4°C 이하면 시험 사이 75초 식힌 뒤에만');
  t.ok(top.h1.mr === 13 && top.h1.tr && top.h2.mr === 24 && top.h2.tr && top.h3.ph === 'REST' && top.h3.sheds === 1 && top.h3.acc < 0.1 && top.h3.ot === 35,
    `가열 — MR 1·3 → MR 2·4(꼬리로터 함께) → 쉼(MANUAL M ${top.h3.ot}초) · 한 바퀴에 날개 얼음이 떨어진다(${Math.round(top.h3.acc * 100)}%)`);
  t.ok(top.af.lamp && !top.af.heat && top.af.flag && /DEICE AUTO FAIL/.test(top.af.cas) && top.afOff, '탐지기 고장 — FAIL 깃발 · AUTO FAIL 등 · AUTO 는 데우지 않는다(MANUAL 로) · CAS DEICE AUTO FAIL');
  t.ok(top.g1 && top.gLamp && top.g2 && top.g3 && !top.g4 && !top.gWarm, 'GROUND — 땅 · 로터가 돌 때 1바퀴 지상 제빙(GROUND 등) · 잇따라 3번까지 · 외기 4°C 넘으면 안 된다');
  t.ok(!top.pwr2, 'BLADE DEICE POWER OFF — 등이 꺼진다');
  t.eq(top.modes, 'TEST,AUTO,T,L,M', 'BLADE DE-ICE MODE — TEST · AUTO · MANUAL T · L · M');
  t.ok(top.keys === '8/5', `SAR DF — 소프트키 8 · 화살표 패드 5 (${top.keys})`);
  t.ok(top.dfCol.same && top.dfCol.lemon && !top.dfCol.green, `SAR DF 화면 색 — PIP 글자색(레몬)과 같다 · 예전 초록 없음(${JSON.stringify(top.dfCol)})`);
  t.ok(/121\.500/.test(top.df) && /REL 270°/.test(top.df) && /NO SIGNAL/.test(top.df16) && /BRG 000°/.test(top.dfMag) && top.dfOff === '',
    `SAR DF — 121.5 에서 요구조자 방위(기수 090 → REL 270 · MAG 000) · CH16 신호 없음 · 끄면 화면이 꺼진다`);
  t.ok(top.pa.mic === 'RADIO,PA,REC' && top.pa.vol === 0 && top.pa.quiet && top.pa.snd && top.pa.stop, 'PA(A790) — MIC RADIO/PA/REC · VOL OFF 면 조용 · 올리면 SIREN 을 누르는 동안 소리');
  // PA 소리 — SIREN · TRILL 은 녹음을 끊김 없이 되풀이되게 다듬은 소리(sounds/pa-*.mp3 — 두 바퀴 담아 가운데 한 바퀴)를 받아 되풀이한다
  //   검사는 file:// 로 열려 fetch 가 막힌다 → 처음에는 합성음(못 받을 때)이 나는지 보고, 그다음 MP3 를 브라우저에 직접 건네 되풀이를 본다
  const paPress = async id => {
    await page.evaluate(k => { ovhdSet('paVol', 5); ovhdSet(k, 1); }, id);
    await page.waitForFunction(() => _paSnd && (_paSnd.src || _paSnd.o), null, { timeout: 10000 });
    return page.evaluate(k => {
      const s = _paSnd, b = s.src && s.src.buffer, r = { file: !!s.src, synth: !!s.o, loop: !!(s.src && s.src.loop), dur: b ? s.src.loopEnd - s.src.loopStart : 0, ch: b ? b.numberOfChannels : 0 };
      ovhdSet(k, 0); r.stop = !_paSnd; ovhdSet('paVol', 0); return r;
    }, id);
  };
  const paSyn = await paPress('paSiren');
  t.ok(paSyn.synth && !paSyn.file && paSyn.stop, 'PA SIREN — 소리 파일을 못 받으면 합성음으로 낸다 · 손을 떼면 그친다');
  const paf = {};
  for (const [id, f] of [['paSiren', 'pa-siren.mp3'], ['paTrill', 'pa-trill.mp3']]) {
    const b64 = fs.readFileSync(path.join(ROOT, 'sounds', f)).toString('base64');
    await page.evaluate(async ([k, b]) => {
      const ab = Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer;
      _paCtx = _paCtx || appAudioCtx();
      const buf = await new Promise((ok, no) => _paCtx.decodeAudioData(ab, ok, no));
      _paBuf[k] = Promise.resolve(buf);
    }, [id, b64]);
    paf[id] = await paPress(id);
  }
  { const a = paf.paSiren, b = paf.paTrill;
    t.ok(a.file && !a.synth && a.loop && a.ch === 1 && a.dur > 4 && a.dur < 5 && a.stop && b.file && !b.synth && b.loop && b.ch === 1 && b.dur > 3 && b.dur < 4 && b.stop,
      `PA SIREN · TRILL — 녹음(MP3)의 가운데 한 바퀴를 되풀이(SIREN 오르내림 한 번 ${a.dur.toFixed(2)}초 · TRILL 떨림 10번 ${b.dur.toFixed(2)}초) · 손을 떼면 그친다`); }
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  t.ok(['pa-siren', 'pa-trill'].every(n => sw.includes(`'./sounds/${n}.mp3'`)), 'PA 소리 파일은 오프라인에도 담긴다(sw.js LATER)');

  // ── 판 확대 — 마우스로 판의 빈 곳 · 손가락은 어디든 처음 누름은 확대 · 확대 중에 조작 · Esc 로 돌아온다 ──
  const box = async sel => page.locator(sel).first().boundingBox();
  const lb = await box('#lcon-wrap .ov-plate[data-pl="1"] .ov-lbl');
  await page.mouse.click(lb.x + lb.width / 2, lb.y + lb.height / 2);
  // 확대 움직임이 끝날 때까지(바쁠 때 400ms 로는 덜 커진 판을 재 62% 로 실패했다 — tests/flaky.md)
  //   크기가 80% 를 넘은 것만으로는 아직 움직이는 중일 수 있다(82% 에서 재고 스위치를 눌러, 누른 자리가 움직이던 판의 옛 자리였다 —
  //   2026-12-07 main CI) — 확대 엔진(00-console.js zoomView)의 움직임이 끝날 때까지 기다린다
  await page.waitForFunction(() => { const r = document.querySelector('#lcon-wrap .ov-plate[data-pl="1"]').getBoundingClientRect(), wr = document.getElementById('lcon-wrap').getBoundingClientRect(); return r.width / wr.width > 0.8 && !consoleZoomBusy('lcon'); }, null, { timeout: 6000 }).catch(() => {});
  const z1 = await page.evaluate(() => { const r = document.querySelector('#lcon-wrap .ov-plate[data-pl="1"]').getBoundingClientRect(), wr = document.getElementById('lcon-wrap').getBoundingClientRect();
    return { i: consoleZoomed('lcon'), k: r.width / wr.width, back: getComputedStyle(document.getElementById('lcon-back')).display !== 'none' }; });
  await press('[data-ov="bdiPwr"] [data-hz="top"]'); const zOn = await get('bdiPwr');
  await page.keyboard.press('Escape');
  // 돌아오는 움직임이 끝날 때까지(바쁠 때 고정 400ms 로는 아직 확대 상태를 재 실패했다 — tests/flaky.md)
  await page.waitForFunction(() => consoleZoomed('lcon') === -1, null, { timeout: 6000 }).catch(() => {});
  const z2 = await page.evaluate(() => consoleZoomed('lcon'));
  const tz = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const el = document.querySelector('[data-ov="iceTest"] .ov-hit'), r = el.getBoundingClientRect();
    const ev = (t, o = {}) => el.dispatchEvent(new PointerEvent(t, Object.assign({ bubbles: true, cancelable: true, pointerType: 'touch', clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, isPrimary: true }, o)));
    ev('pointerdown'); const pressed = ovhdGet('iceTest'); ev('pointerup'); await w(400);
    const z = consoleZoomed('lcon');
    document.getElementById('lcon-back').click(); await w(400);
    return { pressed, z, z0: consoleZoomed('lcon') };
  });
  t.ok(z1.i === 1 && z1.k > 0.8 && z1.back && zOn === 'ON' && z2 === -1, `판 확대 — BLADE DE-ICE 를 누르면 창 가득(${(z1.k * 100).toFixed(0)}%) · 확대한 채 ON/OFF 조작 · Esc 로 전체(판 ${z1.i} · 돌아가기 ${z1.back} · POWER ${zOn} · Esc 뒤 ${z2})`);
  t.ok(tz.pressed === 0 && tz.z === 0 && tz.z0 === -1, `손가락 (${JSON.stringify(tz)})  — 첫 누름은 판 확대에만(PRESS TO TEST 가 눌리지 않는다) · ◀ 전체 콘솔로 돌아온다`);
  if (process.env.SHOT) {
    await page.evaluate(() => { ovhdSet('bdiPwr', 'ON'); sdfKey('pwr'); SDF.test = 0; });
    await ticks(page, 500);
    await page.locator('#lcon-wrap').screenshot({ path: process.env.SHOT + '/lcon-all.png' });
    for (const [i, n] of [[0, 'ice'], [1, 'bdi'], [2, 'df'], [10, 'pa']]) {
      await page.evaluate(i => consoleZoom('lcon', i, 0), i); await frames(page);
      await page.locator('#lcon-wrap').screenshot({ path: `${process.env.SHOT}/lcon-${n}.png` });
    }
    await page.evaluate(() => { consoleZoom('lcon', null, 0); ovhdSet('bdiPwr', 'OFF'); sdfKey('pwr'); });
  }
  await page.evaluate(() => { ovhdReset('lcon'); localStorage.removeItem('sardf'); selectPanel('right', 'map', true); localStorage.removeItem('ovhdState'); });
}
