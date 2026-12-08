// CN-235 투하 · CARP(js/57-cn-drop.js) — 셈한 CARP 에서 놓으면 목표에 떨어진다 · 바람 표류 · DROP 신호 · 남은 수 · 도구 메뉴
import { appStarted } from '../lib/env.mjs';
export const name = 'CN-235 투하 · CARP';
export const ac = 'cn235';   // 처음부터 이 기종으로 연다(tests/run.mjs — 다시 불러오지 않는다)

export async function run(page, t) {
  await page.waitForFunction(() => typeof S === 'object' && typeof dropCarp === 'function' && typeof leafMap === 'object', null, { timeout: 20000 });
  await appStarted(page);
  await page.waitForTimeout(400);
  const r = await page.evaluate(() => {
    const o = {};
    S.lat = 35.0; S.lon = 129.5; S.hdg = 270; S.spd = 120; windSpd = 20; windDir = 270;   // 서풍 20kt — 맞바람으로 서쪽으로
    // 목표 — 요구조자를 서쪽 2NM 에
    sarPlaceAt(35.0, 129.5 - 2 / 60 / Math.cos(35 * Math.PI / 180)); sar.lvl = 'LO';
    // AGL 을 200ft 로 — radarAltFt 를 고정해 둔다
    const ra0 = radarAltFt; radarAltFt = () => 200;
    drop.target = 'sar'; drop.store = 'raft'; drop.left = { raft: 2, marker: 6, kit: 2 }; drop.items = []; drop.log = [];
    const d = dropDisplacement(); o.T = +d.T.toFixed(2); o.drift = Math.round(d.drift);
    // CARP 로 옮겨 놓고 투하 → 떨어질 때까지 셈
    const c = dropCarp(); o.carpBrg = Math.round(c.brg);
    S.lat = c.lat; S.lon = c.lon; const c2 = dropCarp(); o.cue = c2.cue;
    dropRelease(); o.left = drop.left.raft;
    for (let i = 0; i < 200 && drop.items.length; i++) dropStep(0.1);
    o.miss = drop.log[0] ? Math.round(drop.log[0].miss) : null; o.landed = drop.log.length;
    // 바람 표류 — 같은 높이 · 바람이 없으면 표류 0
    windSpd = 0; o.drift0 = Math.round(dropDisplacement().drift); windSpd = 20;
    // 해상 표지는 빨리 떨어진다(낙하 짧다) · SAR 키트는 천천히(길다)
    o.Tm = +dropDisplacement('marker').T.toFixed(2); o.Tk = +dropDisplacement('kit').T.toFixed(2);
    // 일찍 놓으면(CARP 300m 앞) 목표 앞에 떨어진다
    const c3 = dropCarp(); S.lat = c3.lat; S.lon = c3.lon + 300 / (111320 * Math.cos(c3.lat * Math.PI / 180));   // 동쪽(뒤)으로 300m — 서쪽으로 날므로 아직 CARP 앞
    o.cueEarly = dropCarp().cue; dropRelease(); for (let i = 0; i < 200 && drop.items.length; i++) dropStep(0.1); o.missEarly = Math.round(drop.log[0].miss);
    o.empty = dropRelease() === false && drop.left.raft === 0;
    radarAltFt = ra0;
    o.tool = TOOLS.some(x => x[1] === 'toggleDrop');
    toggleDrop(); const w = document.getElementById('drop-wrap'); o.ui = w.style.display === 'flex' && w.querySelectorAll('[data-dropb^="store:"]').length === 3 && !!w.querySelector('.drop-cue');
    o.map = !!_dropLayer; toggleDrop(); if (sar.on) sarToggleOn(); windSpd = 0;
    return o;
  });
  t.ok(Math.abs(r.T - 6.77) < 0.05 && r.drift > 60 && r.drift < 75, `뗏목 200ft — 낙하 ${r.T}s · 바람 표류 ${r.drift}m`);
  t.ok(r.cue && r.miss !== null && r.miss <= 5 && r.landed === 1, `CARP 에서 놓으면 목표에 떨어진다(빗나감 ${r.miss}m · DROP 신호)`);
  t.ok(r.drift0 === 0 && r.Tm < 2.5 && r.Tk > 9, `바람이 없으면 표류 0 · 표지 ${r.Tm}s · SAR 키트 ${r.Tk}s`);
  t.ok(!r.cueEarly && r.missEarly > 250, `CARP 300m 앞에서 놓으면 목표 앞에 떨어진다(${r.missEarly}m · 신호 없음)`);
  t.ok(r.left === 1 && r.empty, '남은 수 — 뗏목 2개를 다 쓰면 더 놓지 않는다');
  t.ok(r.tool && r.ui && r.map, "도구 메뉴 '🪂 투하(CARP)'(CN-235) — 창 · 지도에 CARP");

  // ── 단순화 10 — CN-235 전용 파일(00-acload.js) · 박자(dropTick 100ms)는 떨어지는 것이 있거나 창이 열려 있을 때만 돈다 ──
  const noTick = () => !schedStats().list.some(x => x.name === 'dropTick');
  await page.waitForFunction(noTick, null, { timeout: 10000 });   // 위에서 다 떨어지고 창도 닫았다 — 다음 박자에 스스로 멈춘다
  const L0 = await page.evaluate(() => {
    const o = {}, has = () => schedStats().list.some(x => x.name === 'dropTick' && x.ms === 100);
    const ld = acLoadInfo().find(x => /57-cn-drop/.test(x.src));
    o.loaded = !!ld && ld.ac === 'cn235' && ld.st === 'load' && appStyleTags().includes('cn-drop') && /drop-cue/.test(document.getElementById('app-style').textContent);
    o.idle = !has();
    toggleDrop(); o.open = has(); toggleDrop();   // 창이 열려 있으면 돈다(CARP 를 0.25초마다 다시 그린다)
    return o;
  });
  await page.waitForFunction(noTick, null, { timeout: 10000 });   // 창을 닫으면 멈춘다
  const L1 = await page.evaluate(() => {
    const o = {};
    window.__dropKeep = { ra: radarAltFt, sr: simRate };
    radarAltFt = () => 30; simRate = () => 1;   // 30ft — 해상 표지는 0.3초 만에 떨어진다(비행은 멈춘 채로 투하물만)
    drop.store = 'marker'; drop.left.marker = 6; o.n0 = drop.log.length;
    dropRelease(); o.run = schedStats().list.some(x => x.name === 'dropTick') && drop.items.length === 1;
    return o;
  });
  await page.waitForFunction(() => drop.items.length === 0 && !schedStats().list.some(x => x.name === 'dropTick'), null, { timeout: 10000 });   // 착수하면 스스로 멈춘다
  const L2 = await page.evaluate(n0 => {
    radarAltFt = window.__dropKeep.ra; simRate = window.__dropKeep.sr; delete window.__dropKeep;
    return { landed: drop.log.length === Math.min(10, n0 + 1) && drop.log[0].k === 'marker' };
  }, L1.n0);
  t.ok(L0.loaded, 'CN-235 — 투하 파일(57-cn-drop.js)과 그 꾸밈을 이 기종일 때만 읽는다');
  t.ok(L0.idle && L0.open, '박자 — 아무것도 없으면 쉬고 · 창이 열려 있으면 돌고 · 닫으면 멈춘다');
  t.ok(L1.run && L2.landed, '투하하면 박자가 돌아 떨어뜨리고(실제 시간) · 착수하면 스스로 멈춘다');
  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
