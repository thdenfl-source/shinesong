// LOWER CONSOLE(하부 콘솔) — 탭 'LOWER' 로 여는 하부 콘솔(js/19-lower.js). 상부 콘솔과 같은 엔진·저장소.
// 눌러 두는 버튼(lpb) · 키(key) · 표시등(lamp) 과 연동(PARKING BRAKE · FUEL 패널 · AFCAU AP1/AP2)을 본다.
import { SIM_SETUP_SRC } from './simmode.mjs';
export const name = '하부 콘솔';

export async function run(page, t) {
  await page.evaluate(() => { localStorage.removeItem('ovhdState'); selectPanel('right', 'lcon', true); });
  await page.waitForTimeout(250);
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
  t.ok(info.ctrls === info.defs && info.ctrls >= 60 && info.lamps === 13, `스위치·버튼이 다 그려진다 (${info.ctrls}/${info.defs}개 · 표시등 ${info.lamps})`);   // ⑮ VCCP 9개는 전탐석과 같은 면판(html)으로
  t.eq(info.panels.length, 0, `그림의 패널 글자가 다 있다${info.panels.length ? ' (없음: ' + info.panels.join(', ') + ')' : ''}`);

  const press = async (sel, hold = 0) => {
    const b = await page.locator(sel).first().boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down();
    if (hold) await page.waitForTimeout(hold);
    await page.mouse.up(); await page.waitForTimeout(30);
  };
  const get = id => page.evaluate(i => ovhdGet(i), id);
  // 눌러 두는 버튼 — 누르면 IN(글씨가 켜진다), 한 번 더 누르면 OUT
  await press('[data-ov="ap1"] .ov-hit');
  const a1 = await get('ap1'), lit = await page.evaluate(() => document.querySelector('[data-ov="ap1"]').classList.contains('in'));
  await press('[data-ov="ap1"] .ov-hit');
  t.ok(a1 === 'IN' && lit && await get('ap1') === 'OUT', `AFCAU AP1 OFF — 누르면 들어가 글씨가 켜지고 다시 누르면 나온다 (${a1})`);
  // 키 — 누르는 동안만 · 표시등(FLOATS TEST 를 누르는 동안 켜진다)
  const b0 = await page.locator('[data-ov="fltTest"] .ov-hit').boundingBox();
  await page.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2); await page.mouse.down(); await page.waitForTimeout(40);
  const during = await page.evaluate(() => [ovhdGet('fltTest'), document.querySelectorAll('#lcon-wrap .ov-lamp.on').length]);
  await page.mouse.up(); await page.waitForTimeout(40);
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
    // 색이 바뀌는 전환 효과가 끝날 때까지(검사를 여럿 함께 돌리면 늦다 — 3초까지)
    const grn = c => { const v = (c.match(/\d+/g) || []).map(Number); return v.length >= 3 && v[1] > 200 && v[1] - v[0] > 100 && v[1] - v[2] > 80; };
    for (let i = 0; i < 12 && !['mpp0', 'mpp1', 'mpp2', 'avcsPower'].map(col).every(grn); i++) await w(250);
    o.cols = ['mpp0', 'mpp1', 'mpp2', 'avcsPower'].map(col);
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
  t.ok(m.cols.every(isGreen) && m.legend === 'ON', `RADAR · EGPWS · DMM · AVCS POWER 의 ON 은 녹색 (${m.cols[0]})`);
  t.ok(m.fcp.pos === '1,N,2' && m.fcp.def === 'N', `FCP 선택 — 1 · N(둘 다) · 2, 처음 N (${m.fcp.pos})`);
  t.ok(m.c1.act === '121.500' && m.c1.stb === '121.500' && m.c0.act !== '121.500', `MPP COM2 — CDU COM2 주 · 예비가 121.500 (${m.c0.act} → ${m.c1.act} / ${m.c1.stb})`);
  t.ok(m.def === 'IN' && m.vibOff > 0.2 && m.vibOn < 0.02, `AVCS — 처음 켜짐 · 공중에서 진동을 거의 없앤다 (${m.vibOff.toFixed(2)}° → ${m.vibOn.toFixed(3)}°)`);
  t.ok(!m.gnd.act && m.gnd.on === 0 && m.gnd.off === 0, `땅 위(WOW)에서는 AVCS 는 쉬고, 켜든 끄든 화면이 떨지 않는다 (${m.gnd.on} · ${m.gnd.off})`);

  // ── 맨 위 줄 — ICE RATE METER · BLADE DE-ICE · CHELTON SAR DF · PA(A790) ──
  await page.evaluate(() => { selectPanel('right', 'lcon', true); localStorage.removeItem('sardf'); });
  await page.waitForTimeout(400);
  const top = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const o = {}, lampOn = txt => [...document.querySelectorAll('#lcon-wrap .ov-lamp')].some(l => l.textContent.trim() === txt && l.classList.contains('on'));
    const pl = [...document.querySelectorAll('#lcon-stage > .ov-plate')].slice(0, 3).map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.left)]; });
    const rest = [...document.querySelectorAll('#lcon-stage > .ov-plate')].slice(3).map(e => e.getBoundingClientRect().top);
    o.topRow = pl.every(p => p[0] === pl[0][0]) && pl[0][1] < pl[1][1] && pl[1][1] < pl[2][1] && rest.every(y => y > pl[0][0] + 50);
    // 얼음 측정기 — 시험 중 FAIL 깃발 · 바늘 위로 · 어는 구름 속 LWC
    ovhdSet('iceTest', 1); iceRender(1); iceRender(1); o.testFail = document.getElementById('iceRate').classList.contains('fail');
    o.testAng = iceAng(iceShown);
    ovhdSet('iceTest', 0); iceShown = 0; iceRender(1); o.noFail = !document.getElementById('iceRate').classList.contains('fail');
    const oo = window.oatNowC, om = window.envMoisture;
    window.oatNowC = () => -5; window.envMoisture = () => 1; o.lwc = iceLwc();
    window.oatNowC = () => 10; o.lwcWarm = iceLwc(); window.oatNowC = oo; window.envMoisture = om;
    // BLADE DE-ICE — ON 이면 POWER · TEST 면 FAIL #1 부터 차례로 · TEST 등
    o.pwr0 = lampOn('POWER');
    ovhdSet('bdiPwr', 'ON'); ovhdSet('bdiMode', 'TEST'); await w(300); _ovhdLampsPaint();
    o.pwr1 = lampOn('POWER'); o.test = lampOn('TEST'); o.f1 = lampOn('#1') && !lampOn('#2');
    await w(1600); _ovhdLampsPaint(); o.f2 = lampOn('#2') && !lampOn('#1');
    o.modes = _ovhdDefs.bdiMode.pos.join(',');
    ovhdSet('bdiMode', 'M'); o.heat = bdiHeating() || (typeof fuelWow === 'function' && fuelWow());
    ovhdSet('bdiPwr', 'OFF'); ovhdSet('bdiMode', 'AUTO'); _ovhdLampsPaint(); o.pwr2 = lampOn('POWER');
    // SAR DF — 켜고 121.5 에서 요구조자 비콘 방위 · CH16 은 신호 없음
    sdfBuild(); o.keys = document.querySelectorAll('#sardf .sdf-sk').length + '/' + document.querySelectorAll('#sardf .sdf-ar').length;
    const sv = { on: sar.on, lat: sar.lat, lon: sar.lon, state: sar.state }, s0 = { lat: S.lat, lon: S.lon, alt: S.alt, hdg: S.hdg };
    sdfKey('pwr'); SDF.test = 0;
    Object.assign(sar, { on: true, lat: S.lat + 0.05, lon: S.lon, state: 'wait' }); S.alt = 1000; S.hdg = 90;
    sdfKey('p0'); const txt = () => document.querySelector('#sardf .sdf-scr').textContent;
    o.df = txt(); sdfKey('p3'); o.df16 = txt(); sdfKey('ent'); sdfKey('p0'); o.dfMag = txt(); sdfKey('ent');
    sdfKey('pwr'); o.dfOff = txt();
    Object.assign(sar, sv); Object.assign(S, s0);
    // PA — VOL OFF 면 조용 · 올리면 SIREN 을 누르는 동안 소리
    o.pa = { mic: _ovhdDefs.paMic.pos.join(','), vol: ovhdGet('paVol') };
    ovhdSet('paSiren', 1); o.pa.quiet = !_paSnd; ovhdSet('paSiren', 0);
    ovhdSet('paVol', 5); ovhdSet('paSiren', 1); o.pa.snd = !!_paSnd; ovhdSet('paSiren', 0); o.pa.stop = !_paSnd; ovhdSet('paVol', 0);
    return o;
  });
  t.ok(top.topRow, '맨 위 줄에 ICE RATE · BLADE DE-ICE · SAR DF 가 나란히 · 다른 판은 그 아래');
  t.ok(top.testFail && top.testAng > 40 && top.noFail, `ICE RATE — PRESS TO TEST 중 FAIL 깃발 · 바늘 위로(${top.testAng.toFixed(0)}°) · 놓으면 깃발이 숨는다`);
  t.ok(top.lwc > 1 && top.lwcWarm === 0, `ICE RATE — −5°C 구름 속 LWC ${top.lwc.toFixed(2)} g/m³ · 영상에서는 0`);
  t.ok(!top.pwr0 && top.pwr1 && top.test && top.f1 && top.f2 && !top.pwr2, 'BLADE DE-ICE — ON 이면 POWER · TEST 에서 TEST 등과 FAIL #1 → #2 차례 · OFF 면 꺼진다');
  t.eq(top.modes, 'TEST,AUTO,T,L,M', 'BLADE DE-ICE MODE — TEST · AUTO · MANUAL T · L · M');
  t.ok(top.keys === '8/5', `SAR DF — 소프트키 8 · 화살표 패드 5 (${top.keys})`);
  t.ok(/121\.500/.test(top.df) && /REL 270°/.test(top.df) && /NO SIGNAL/.test(top.df16) && /BRG 000°/.test(top.dfMag) && top.dfOff === '',
    `SAR DF — 121.5 에서 요구조자 방위(기수 090 → REL 270 · MAG 000) · CH16 신호 없음 · 끄면 화면이 꺼진다`);
  t.ok(top.pa.mic === 'RADIO,PA,REC' && top.pa.vol === 0 && top.pa.quiet && top.pa.snd && top.pa.stop, 'PA(A790) — MIC RADIO/PA/REC · VOL OFF 면 조용 · 올리면 SIREN 을 누르는 동안 소리');

  // ── 판 확대 — 마우스로 판의 빈 곳 · 손가락은 어디든 처음 누름은 확대 · 확대 중에 조작 · Esc 로 돌아온다 ──
  const box = async sel => page.locator(sel).first().boundingBox();
  const lb = await box('#lcon-wrap .ov-plate[data-pl="1"] .ov-lbl');
  await page.mouse.click(lb.x + lb.width / 2, lb.y + lb.height / 2); await page.waitForTimeout(400);
  const z1 = await page.evaluate(() => { const r = document.querySelector('#lcon-wrap .ov-plate[data-pl="1"]').getBoundingClientRect(), wr = document.getElementById('lcon-wrap').getBoundingClientRect();
    return { i: consoleZoomed('lcon'), k: r.width / wr.width, back: getComputedStyle(document.getElementById('lcon-back')).display !== 'none' }; });
  await press('[data-ov="bdiPwr"] [data-hz="top"]'); const zOn = await get('bdiPwr');
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);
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
  t.ok(z1.i === 1 && z1.k > 0.8 && z1.back && zOn === 'ON' && z2 === -1, `판 확대 — BLADE DE-ICE 를 누르면 창 가득(${(z1.k * 100).toFixed(0)}%) · 확대한 채 ON/OFF 조작 · Esc 로 전체`);
  t.ok(tz.pressed === 0 && tz.z === 0 && tz.z0 === -1, `손가락 (${JSON.stringify(tz)})  — 첫 누름은 판 확대에만(PRESS TO TEST 가 눌리지 않는다) · ◀ 전체 콘솔로 돌아온다`);
  if (process.env.SHOT) {
    await page.evaluate(() => { ovhdSet('bdiPwr', 'ON'); sdfKey('pwr'); SDF.test = 0; });
    await page.waitForTimeout(500);
    await page.locator('#lcon-wrap').screenshot({ path: process.env.SHOT + '/lcon-all.png' });
    for (const [i, n] of [[0, 'ice'], [1, 'bdi'], [2, 'df'], [10, 'pa']]) {
      await page.evaluate(i => consoleZoom('lcon', i, 0), i); await page.waitForTimeout(300);
      await page.locator('#lcon-wrap').screenshot({ path: `${process.env.SHOT}/lcon-${n}.png` });
    }
    await page.evaluate(() => { consoleZoom('lcon', null, 0); ovhdSet('bdiPwr', 'OFF'); sdfKey('pwr'); });
  }
  await page.evaluate(() => { ovhdReset('lcon'); localStorage.removeItem('sardf'); selectPanel('right', 'map', true); localStorage.removeItem('ovhdState'); });
}
