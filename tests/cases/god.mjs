// GOD 모드(14-simmode.js godToggle) — Cockpit 아래 ⚡ GOD 단추 · 지형 살피기: 컬렉티브로 곧바로 오르내림 · 사이클릭으로 곧바로 이동 · 페달 2배
// + Cockpit Mode 의 📡 ATC 가 조종석 그림이 꺼져 있어도(조종석 OFF · EXT) 크게 뜬다
export const name = 'GOD 모드 · Cockpit ATC';

export async function run(page, t) {
  const r = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms)), o = {};
    cockpitStart(); await w(1500);
    // ATC — 조종석 그림을 꺼도(조종석 OFF) 크게 뜬다 · 한 번 더 누르면 닫힌다
    const ck0 = ckpitOn; ckpitOn = false;
    document.getElementById('ck-atc-btn').click(); await w(300);
    o.atcOpen = ckConPop === 'atc' && !!document.querySelector('#ck-pop #atc-root');
    document.getElementById('ck-atc-btn').click(); await w(200);
    o.atcClose = ckConPop !== 'atc';
    ckpitOn = ck0;
    // GOD 단추 — 맨 아래
    const ctl = document.getElementById('ctl3d'), gb = document.getElementById('ck-god-btn');
    o.btnLast = !!gb && ctl.lastElementChild === gb && /GOD OFF/.test(gb.textContent);
    // 공중에서 GOD — 화면 STICK 으로
    if (!simModeOn) toggleSimMode(true, { ground: false });
    S.alt = 2000; S.spd = 0; S.vs = 0; S.hdg = 90; S.running = true;
    vStickOn = true; try { syncVStick(); } catch (e) { /* */ }
    vStick.coll = 0.8; vStick.pitch = 0; vStick.roll = 0; vStick.yaw = 0;      // 레버를 올려 둔 채 켜도 가운데로 옮겨 둔다
    gb.click(); await w(600);
    o.mid = vStick.coll;
    o.on = godOn && /GOD ON/.test(gb.textContent) && simSpeed === 8;
    S.running = false;                                       // 시간은 직접 흐르게(0.1초씩 10번 = 1초)
    const run = () => { for (let i = 0; i < 10; i++) { simFly(0.1); S.alt += S.vs / 60 * 0.1; } };
    // (끝까지 내리는 재기는 땅에 닿지 않게 높이 띄우고 — 함께 돌리는 검사가 늦으면 출발 고도가 낮게 남아 땅에 닿아 0 을 재곤 했다)
    { const h0 = S.alt; run(); o.hold = Math.abs(S.alt - h0); }                   // 가운데 — 고도 그대로
    { vStick.coll = 0.53; run(); o.nearMid = S.vs; }                                  // 가운데 근처 — 멈춤
    const a0 = S.alt; vStick.coll = 0.85; run();
    o.up = S.alt - a0; o.vs = S.vs;
    { const d0 = S.alt; vStick.coll = 0.15; run(); o.down = d0 - S.alt; o.vsDn = S.vs; vStick.coll = 0; S.alt = simGroundFt() + 3000; run(); o.vsMin = S.vs; vStick.coll = 1; run(); o.vsMax = S.vs; }
    vStick.coll = 0.5; vStick.pitch = 1; run();
    o.fwd = Math.hypot(godN, godE); o.hdgFirst = Math.abs(S.hdg - 90) < 0.5;
    const dir = (Math.atan2(godE, godN) / D2R + 360) % 360; o.dirOk = Math.abs(dir - 90) < 1;
    vStick.pitch = 0; const h1 = S.hdg; vStick.yaw = 1; run(); vStick.yaw = 0;
    o.yaw = ((S.hdg - h1) + 360) % 360;
    gb.click(); await w(400);
    o.off = !godOn && /GOD OFF/.test(gb.textContent) && simModeOn && simSpeed === 1;
    vStickOn = false; try { syncVStick(); exitSolo(); } catch (e) { /* */ }
    return o;
  });
  t.ok(r.atcOpen && r.atcClose, `Cockpit 📡 ATC — 조종석 그림을 꺼도 크게 뜨고 다시 누르면 닫힌다 (${JSON.stringify({ open: r.atcOpen, close: r.atcClose })})`);
  t.ok(r.btnLast && r.on && r.off, `⚡ GOD 단추 — 고정 단추 맨 아래 · 켜면 8배속 · 끄면 1배속 (${r.btnLast} · ${r.on} · ${r.off})`);
  t.ok(r.mid === 0.5 && r.hold < 0.01 && r.nearMid === 0, `켜면 화면 컬렉티브가 가운데 · 가운데(±8%)면 고도 유지 (${r.mid} · ${r.hold.toFixed(2)}ft · ${r.nearMid}fpm)`);
  t.ok(r.up > 40 && r.vs > 1000 && r.down > 40 && r.vsDn < -1000, `가운데 위로 올리면 오르고 아래로 내리면 내린다 (1초에 +${Math.round(r.up)} · −${Math.round(r.down)}ft)`);
  t.ok(r.vsMax === 6000 && r.vsMin === -6000, `끝까지 — 위 +6,000 · 아래 −6,000fpm (${r.vsMax} · ${r.vsMin})`);
  t.ok(r.fwd > 200 && r.dirOk && r.hdgFirst, `사이클릭을 밀면 곧바로 기수 방향 앞으로 (${Math.round(r.fwd)}kt)`);
  t.ok(r.yaw > 35 && r.yaw < 70, `페달 — 평소 최대 요율의 2배로 돈다 (1초에 ${r.yaw.toFixed(0)}°)`);
  t.ok(page.errors.length === 0, `오류 없음${page.errors.length ? ' — ' + page.errors.join(' / ') : ''}`);
}
