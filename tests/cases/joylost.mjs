// 안정 5 — 비행 중 조종 장치가 빠졌다 다시 꽂힐 때(12-joystick.js _joyHeld · _joyBackBlend)
//   빠지면 컬렉티브는 그 자리 · 사이클릭 · 페달은 2초 뒤 1초에 걸쳐 가운데로 · 다시 꽂히면 1초에 걸쳐 실제 값으로
export const name = '조종 장치 재연결';

export async function run(page, t) {
  const r = await page.evaluate(async () => {
    const o = {}, w = ms => new Promise(res => setTimeout(res, ms));
    const pad = { index: 3, id: 'LOST TEST', mapping: '', connected: true, buttons: Array.from({ length: 4 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] };
    let list = [pad];
    navigator.getGamepads = () => list;
    for (const k in _joyNeutral) delete _joyNeutral[k];
    joyOn = true; joyActiveIdx = -1; joyAxSaved = true;
    joyAxes = { roll: { i: 0, inv: false }, pitch: { i: 1, inv: false }, yaw: { i: 2, inv: false }, coll: { i: 3, inv: false } };
    if (!simModeOn) toggleSimMode(true, { ground: false });
    joyPoll(performance.now()); _joyNeutral[3] = [0, 0, 0, 0];   // SIM 을 켤 때 잡는 가운데 = 손 뗀 자리(0)
    // 사이클릭을 앞으로 · 컬렉티브를 올린 채 난다
    pad.axes = [0, 0.5, 0, 0.6]; joyPoll(performance.now());
    o.before = [joyAxVal('pitch'), joyAxVal('coll')];
    // ① 빠진다 — 0 으로 튀지 않는다
    list = []; joyPoll(performance.now()); window.dispatchEvent(new Event('gamepaddisconnected'));
    o.gone = joyLostState().gone;
    o.held = [joyAxVal('pitch'), joyAxVal('coll')];
    // ② 2초 넘게 지나면 사이클릭은 가운데로 · 컬렉티브는 그대로
    _joyGoneT -= 3500;   // 시간이 흐른 셈(기다리지 않는다)
    o.eased = [joyAxVal('pitch'), joyAxVal('coll')];
    // ③ 다시 꽂힌다(손은 사이클릭을 뒤로 · 컬렉티브를 조금 내린 자리) — 처음에는 붙잡은 값에서 시작해 1초에 걸쳐 넘겨받는다
    pad.axes = [0, -0.4, 0, 0.3]; list = [pad]; joyPoll(performance.now());
    o.back0 = [joyAxVal('pitch'), joyAxVal('coll')];
    o.backing = joyLostState().back.length > 0 && !joyLostState().gone;
    await w(1100);
    o.back1 = [joyAxVal('pitch'), joyAxVal('coll')];
    toggleSimMode(false);
    return o;
  });
  const near = (a, b, e = 0.06) => Math.abs(a - b) <= e;
  t.ok(r.gone && near(r.held[0], r.before[0]) && near(r.held[1], r.before[1]),
    `빠지면 마지막 값을 붙잡는다(사이클릭 ${r.held[0].toFixed(2)} · 컬렉티브 ${r.held[1].toFixed(2)})`);
  t.ok(near(r.eased[0], 0) && near(r.eased[1], r.before[1]), `2초 뒤 사이클릭은 가운데로 · 컬렉티브는 그 자리(${r.eased.map(v => v.toFixed(2)).join(' · ')})`);
  t.ok(r.backing && near(r.back0[0], 0, 0.1) && near(r.back0[1], r.before[1], 0.1), `다시 꽂히면 붙잡은 값에서 시작한다(${r.back0.map(v => v.toFixed(2)).join(' · ')})`);
  t.ok(r.back1[0] < -0.2 && r.back1[1] < 0.45, `1초 뒤에는 실제 값(${r.back1.map(v => v.toFixed(2)).join(' · ')})`);
}
