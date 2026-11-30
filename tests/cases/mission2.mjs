// 임무 A(js/56-mission.js) — 호이스트 흔들림 · 콜아웃 · 하중 · 함정 착함 유도사(LSO) 신호 · 요동 한계 착함 경고
export const name = '호이스트 · LSO 착함 신호';

export async function run(page, t) {
  const r = await page.evaluate(async () => {
    const o = {};
    S.lat = 37.0; S.lon = 126.0; S.hdg = 0; S.alt = 100; S.spd = 0; windSpd = 0;
    // ① 흔들림 — 케이블 100ft · 갑자기 30kt 로 가속하면 고리가 뒤(남)로 처진다 · 바람 서풍 30kt 면 동쪽으로
    hoistFt = 100; Object.assign(HS, { x: 0, y: 0, vx: 0, vy: 0, vN: 0, vE: 0 });
    S.spd = 30; for (let i = 0; i < 4; i++) hoistSwingStep(0.25); o.lag = +HS.x.toFixed(2);
    for (let i = 0; i < 600; i++) hoistSwingStep(0.25); o.settle = +hoistSwingM().toFixed(2);
    windSpd = 30; windDir = 270; for (let i = 0; i < 600; i++) hoistSwingStep(0.25); o.wind = +HS.y.toFixed(2); windSpd = 0;
    const base = (() => { const f = sarHookLL; return f; })();
    HS.x = 3; HS.y = 0; const [la1] = sarHookLL(); HS.x = 0; const [la0] = sarHookLL(); o.hookShift = +((la1 - la0) * 111320).toFixed(2);
    Object.assign(HS, { x: 0, y: 0, vx: 0, vy: 0 }); S.spd = 0;
    // 콜아웃 — 요구조자가 고리 앞 20m · 오른쪽 10m · 케이블이 짧다
    const [hl, ho] = sarHookLL();
    sar.on = true; sar.state = 'wait'; sar.hold = 0; sar.lvl = 'LO';
    sar.lat = hl + 20 / 111320; sar.lon = ho + 10 / (111320 * Math.cos(hl * D2R)); hoistFt = 10;
    o.call1 = hoistCallText();
    sar.lat = hl; sar.lon = ho; hoistFt = sarGeom().dh + hoistFt; o.call2 = hoistCallText();
    // 하중 — 매달면 · 태우면 무게 85kg · 호버 토크가 는다
    _hoistPerfWrap(); const w0 = perfWeightLb(), h0 = perfHoverTq().oge;
    sar.state = 'hooked'; o.call3 = hoistCallText(); o.dw = Math.round((perfWeightLb() - w0) * 0.4536); o.hov = perfHoverTq().oge > h0;
    sar.state = 'aboard'; o.call4 = hoistCallText(); sar.on = false; sar.state = 'wait'; hoistFt = 0;
    // ② LSO — 함정 정북 · 착함 원은 함정 가운데 30m 뒤
    if (!shipVisible) shipToggleOn(); shipLat = 37.0; shipLon = 126.0; shipHdg = 0; shipSpd = 0; shipRollAmp = 0; shipPitchAmp = 0; updateShipMarker();
    const sp = lsoSpot(), gnd = simGroundFt(), top = shipDeckTopM(sp.lat, sp.lon), deckFt = gnd + top / 0.3048;
    const at = (fwdM, rtM, hFt) => { S.lat = sp.lat + fwdM / 111320; S.lon = sp.lon + rtM / (111320 * Math.cos(sp.lat * D2R)); S.hdg = 0; S.alt = deckFt + hFt; return (lsoSignal() || { k: 'NONE' }).k; };
    o.far = at(-1000, 0, 200); o.come = at(-200, 0, 150); o.fwd = at(-10, 0, 40); o.right = at(0, -8, 40); o.down = at(0, 0, 40); o.land = at(0, 0, 8);
    shipRollAmp = 10; shipMotT = SHIP_ROLL_T / 4;            // 롤 10° 로 다 기운 때
    o.wave = at(0, 0, 30); o.hold = at(0, 0, 80);
    at(0, 0, 30); _lsoPrev = null; document.querySelectorAll('.ui-toast').forEach(e => e.remove()); lsoTick(); o.waveToast = [...document.querySelectorAll('.ui-toast.err')].some(e => /WAVE OFF/.test(e.textContent));
    o.overlay = !!document.getElementById('lso-sig') && /WAVE OFF/.test(document.getElementById('lso-sig').textContent);
    // 요동 한계를 넘은 채 갑판에 내려앉으면 빨강 경고
    S.lat = sp.lat; S.lon = sp.lon; S.alt = simDeckFt() || deckFt; document.querySelectorAll('.ui-toast').forEach(e => e.remove());
    try { simTouchdown(-100, 0); } catch (e) { o.tdErr = e.message; }
    o.tdWarn = [...document.querySelectorAll('.ui-toast.err')].some(e => /요동 한계/.test(e.textContent));
    shipRollAmp = 0; shipMotT = 0; S.alt = 1000; lsoTick(); o.gone = !document.getElementById('lso-sig');
    return o;
  });
  t.ok(r.lag < -0.05 && r.settle < 0.3, `가속하면 고리가 뒤로 처진다(${r.lag}m) · 일정 속도면 잦아든다(${r.settle}m)`);
  t.ok(r.wind > 0.5 && Math.abs(r.hookShift - 3) < 0.05, `서풍이면 고리가 동쪽으로(${r.wind}m) · 흔들린 만큼 고리 자리가 옮겨 간다(${r.hookShift}m)`);
  t.ok(/^Forward 65, Right 35, Hook down/.test(r.call1) && /^Steady/.test(r.call2), `콜아웃 — "${r.call1}" → "${r.call2}"`);
  t.ok(/Survivor hooked/.test(r.call3) && /Survivor aboard/.test(r.call4), `콜아웃 — "${r.call3}" · "${r.call4}"`);
  t.ok(r.dw === 85 && r.hov, `매단 요구조자 무게 +${r.dw}kg · 호버 토크가 는다`);
  t.eq([r.far, r.come, r.fwd, r.right, r.down, r.land].join(','), 'NONE,COMEON,FWD,RIGHT,DOWN,LAND', 'LSO 신호 — 멀면 없음 · 이리로 · 앞으로 · 오른쪽으로(착함 원 왼쪽에 있으면) · 하강 · 착함');
  t.ok(r.wave === 'WAVEOFF' && r.hold === 'HOLD' && r.waveToast && r.overlay, `요동 한계(롤 10°) — 60ft 아래 WAVE OFF(빨강 알림 · 3D 신호) · 위에서는 HOLD`);
  t.ok(r.tdWarn && !r.tdErr, '요동 한계를 넘은 채 갑판에 내려앉으면 빨강 경고');
  t.ok(r.gone, '착함 원에서 멀어지면 신호가 사라진다');
  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
