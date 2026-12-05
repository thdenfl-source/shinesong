// 모든 패널 — 누르면 확대(17-upper.js consoleZoom · 59-tapzoom.js tzkZoom)
// 흰수리 UPPER · Bell 206 LOWER(기기 한 대씩) · CONTROL · ARC-210 · CN-235 판 그림이 팬더 콘솔처럼 커진다.
// 흰수리 Vendor 는 누르기로 키우지 않는다(누르면 늘 조작) — 두 손가락 벌리기 · 위 막대 ＋ − 100% · Ctrl+휠(37c-msn-light.js _mzInit).
import { reopenApp } from '../lib/env.mjs';
export const name = '모든 패널 확대';

const tap = (sel, type = 'touch') => {
  const el = document.querySelector(sel); if (!el) return 'none:' + sel;
  const r = el.getBoundingClientRect(), o = { bubbles: true, cancelable: true, pointerType: type, isPrimary: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
  el.dispatchEvent(new PointerEvent('pointerdown', o)); el.dispatchEvent(new PointerEvent('pointerup', o));
  return 'ok';
};
// 기종을 바꿔 새 탭으로 연다(다시 불러오지 않는다 — tests/lib/env.mjs reopenApp) · 새 탭을 돌려준다: page = await open(page, 'b206')
async function open(page, ac) {
  if (new URL(page.url()).searchParams.get('ac') !== ac) page = await reopenApp(page, { ac });   // 새 탭으로(다시 불러오지 않는다)
  await page.waitForFunction(() => typeof selectPanel === 'function' && typeof tzkZoom === 'function' && typeof S === 'object', null, { timeout: 30000 });
  await page.getByText('시작하기').click().catch(() => {});
  await page.waitForTimeout(800);
  return page;
}
const W = ms => new Promise(r => setTimeout(r, ms));

export async function run(page, t) {
  // ── 흰수리 — UPPER(판) · CONTROL · Vendor ──
  page = await open(page, 'aw189');
  const aw = await page.evaluate(`(async () => {
    const tap = ${tap.toString()}, w = ${W.toString()}, o = {};
    selectPanel('right', 'ovhd', true); await w(600);
    const v0 = ovhdGet(document.querySelector('#ovhd-wrap [data-ov]').dataset.ov);
    tap('#ovhd-wrap [data-ov] .ov-hit, #ovhd-wrap [data-ov] .ov-bez');
    await w(400); o.up = consoleZoomed('ovhd'); o.upSame = ovhdGet(document.querySelector('#ovhd-wrap [data-ov]').dataset.ov) === v0;
    document.getElementById('ovhd-back').click(); await w(400); o.up0 = consoleZoomed('ovhd');
    selectPanel('right', 'grip', true); await w(600);
    const c = document.querySelector('#grip-wrap .grip-cell'), r0 = c.getBoundingClientRect().width;
    o.tapG = tap('#grip-wrap .grip-cell'); await w(200);
    o.grip = tzkZoomed('grip-wrap'); o.gk = c.getBoundingClientRect().width / r0;
    o.back = getComputedStyle(document.querySelector('#grip-wrap .tzk-back')).display !== 'none';
    document.querySelector('#grip-wrap .tzk-back').click(); await w(100); o.grip0 = tzkZoomed('grip-wrap');
    selectPanel('right', 'map', true);
    return o;
  })()`);
  t.ok(aw.up >= 0 && aw.upSame && aw.up0 === -1, `흰수리 UPPER — 판을 누르면 확대(첫 누름은 스위치를 움직이지 않는다) · ◀ 전체 콘솔 (${aw.up})`);
  t.ok(aw.grip && aw.gk > 1.2 && aw.back && !aw.grip0, `흰수리 CONTROL — 그립을 누르면 ${aw.gk.toFixed(1)}배 · ◀ 전체 (${aw.tapG})`);

  // ── 흰수리 Vendor — 누르기 · 클릭은 늘 조작(확대하지 않는다) · 두 손가락 벌리기 · ＋ − 100% · Ctrl+휠 · 빈 바닥 끌어 옮기기 ──
  const vd = await page.evaluate(`(async () => {
    const tap = ${tap.toString()}, w = ${W.toString()}, o = {};
    selectPanel('right', 'msn', true);
    for (let i = 0; i < 40 && !(document.querySelector('#msn-wrap .msn-body') && document.querySelector('#msn-wrap .msn-body').offsetWidth > 100); i++) await w(150);
    await w(400);
    const Q = s => document.querySelector('#msn-wrap ' + s), ctr = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    let dk = []; const dk0 = window.dispKey; window.dispKey = k => { dk.push(k); return dk0(k); };
    // 첫 누름(손가락)이 곧 조작 — 확대하지 않는다 · 마우스로 빈 바닥을 눌러도 그대로
    o.tap = tap('#msn-wrap [data-dk="multi"]'); await w(200);
    o.tapOp = dk.includes('multi'); o.tapK = msnZoomGet().k; o.tzk = tzkZoomed('msn-wrap');
    tap('#msn-wrap .msn-cap2', 'mouse'); await w(100); o.clickK = msnZoomGet().k;
    // ＋ · − · 100%
    Q('[data-mact="z+"]').click(); await w(50); o.plus = msnZoomGet().k; o.lbl = Q('[data-mact="z0"]').textContent;
    o.tf = Q('.msn-body').style.transform;
    Q('[data-mact="z+"]').click(); Q('[data-mact="z-"]').click(); await w(50); o.minus = msnZoomGet().k;
    Q('[data-mact="z0"]').click(); await w(50); o.reset = msnZoomGet().k; o.tf0 = Q('.msn-body').style.transform; o.lbl0 = Q('[data-mact="z0"]').textContent;
    // 두 손가락 벌리기 — 둘째 손가락이 SPLIT 위에 놓여도 누르지 않는다 · 벌린 만큼 커진다
    const pe = (type, id, x, y) => (document.elementFromPoint(x, y) || document.body).dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: id, pointerType: 'touch', isPrimary: id === 21, clientX: x, clientY: y }));
    //   첫 손가락은 장비가 아닌 곳(첫 손가락이 장비에 놓이면 그것은 누름이다)
    const wr0 = document.getElementById('msn-wrap').getBoundingClientRect(), [sx, sy] = ctr(Q('[data-dk="split"]')), fl0 = (x, y) => { const h = document.elementFromPoint(x, y); return h && Q('.msn-body').contains(h) && _mzFloor(h); };
    let ax = null, ay = sy;
    for (let x = sx - 30; x > wr0.left + 8 && ax === null; x -= 4) if (fl0(x, sy)) ax = x;
    for (let y = wr0.top + 60; y < wr0.bottom - 10 && ax === null; y += 10) for (let x = wr0.left + 10; x < wr0.right - 10 && ax === null; x += 10) if (fl0(x, y)) { ax = x; ay = y; }
    o.f1 = ax === null ? null : document.elementFromPoint(ax, ay).className;
    dk = [];
    pe('pointerdown', 21, ax, ay); pe('pointerdown', 22, sx, sy);
    const lx = i => Math.max(wr0.left + 4, ax - i * 10);
    for (let i = 1; i <= 6; i++) { pe('pointermove', 21, lx(i), ay); pe('pointermove', 22, sx + i * 10, sy); await w(16); }
    pe('pointerup', 21, lx(6), ay); pe('pointerup', 22, sx + 60, sy); await w(100);
    o.pinchK = msnZoomGet().k; o.pinchDk = dk.slice();
    // 확대한 채 — 보이는 표시기 단추를 누르면 그 단추가 그대로 눌린다(확대가 풀리거나 바뀌지 않는다)
    const keys = [...document.querySelectorAll('#msn-wrap [data-dk]')], wr = document.getElementById('msn-wrap').getBoundingClientRect();
    const vis = keys.find(el => { const [x, y] = ctr(el); return x > wr.left + 4 && x < wr.right - 4 && y > wr.top + 40 && y < wr.bottom - 4 && el.contains(document.elementFromPoint(x, y)); });
    o.visKey = vis ? vis.dataset.dk : null; dk = [];
    if (vis) { const [x, y] = ctr(vis); pe('pointerdown', 31, x, y); pe('pointerup', 31, x, y); await w(80); }
    o.visOp = vis ? dk.includes(vis.dataset.dk) : false; o.visK = msnZoomGet().k;
    // 위 막대(＋ − 100%)는 커진 화면에 가려지지 않는다
    { const z = Q('[data-mact="z+"]'), [x, y] = ctr(z); o.barTop = document.elementFromPoint(x, y) === z; }
    // 마우스로 빈 바닥을 끌면 옮긴다(장비는 누르지 않는다)
    let fl = null;
    for (let y = wr.top + 60; y < wr.bottom - 70 && !fl; y += 12) for (let x = wr.left + 90; x < wr.right - 10 && !fl; x += 12) { const h = document.elementFromPoint(x, y); if (h && Q('.msn-body').contains(h) && _mzFloor(h)) fl = [x, y]; }
    o.floor = fl ? document.elementFromPoint(fl[0], fl[1]).className : null;
    const g0 = msnZoomGet();
    if (fl) {
      const [x, y] = fl, h = document.elementFromPoint(x, y), m = (type, mx, my) => h.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1, clientX: mx, clientY: my }));
      m('pointerdown', x, y); m('pointermove', x - 40, y - 30); m('pointermove', x - 80, y - 60); m('pointerup', x - 80, y - 60); await w(50);
    }
    const g1 = msnZoomGet(); o.pan = !!fl && (Math.abs(g1.tx - g0.tx) > 5 || Math.abs(g1.ty - g0.ty) > 5) && g1.k === g0.k;
    // Ctrl+휠(트랙패드 벌리기) — 가리킨 자리를 중심으로
    Q('[data-mact="z0"]').click(); await w(30);
    { const b = Q('.msn-body'), [x, y] = ctr(b); b.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, ctrlKey: true, deltaY: -100, clientX: x, clientY: y })); o.wheelK = msnZoomGet().k;
      b.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: -100, clientX: x, clientY: y })); o.plainK = msnZoomGet().k; }
    Q('[data-mact="z0"]').click();
    window.dispKey = dk0;
    selectPanel('right', 'map', true);
    return o;
  })()`);
  t.ok(vd.tapOp && vd.tapK === 1 && !vd.tzk && vd.clickK === 1, `흰수리 Vendor — 누르면 바로 조작(첫 누름도 확대하지 않는다) · 마우스로 빈 곳을 눌러도 그대로 (${vd.tap} · ${vd.tapOp} · ${vd.tapK} · ${vd.clickK})`);
  t.ok(Math.abs(vd.plus - 1.25) < 0.01 && vd.lbl === '125%' && /scale\(1\.25/.test(vd.tf) && Math.abs(vd.minus - 1.25) < 0.01 && vd.reset === 1 && vd.tf0 === '' && vd.lbl0 === '100%', `흰수리 Vendor — 위 막대 ＋(${vd.lbl}) · − · 100%(원래 크기) (${vd.tf})`);
  t.ok(vd.pinchK > 1.6 && !vd.pinchDk.length, `흰수리 Vendor — 두 손가락으로 벌리면 ${vd.pinchK.toFixed(2)}배 · 둘째 손가락이 놓인 SPLIT 은 눌리지 않는다 (${JSON.stringify(vd.pinchDk)} · ${vd.f1})`);
  t.ok(vd.visKey && vd.visOp && vd.visK === vd.pinchK && vd.barTop, `흰수리 Vendor — 확대한 채 ${vd.visKey} 단추를 누르면 그대로 조작(확대 그대로) · 위 막대는 가려지지 않는다 (${vd.visOp} · ${vd.barTop})`);
  t.ok(vd.pan && vd.wheelK > 1.1 && vd.plainK === vd.wheelK, `흰수리 Vendor — 빈 바닥을 끌면 옮김 · Ctrl+휠로 ${vd.wheelK.toFixed(2)}배(휠만은 확대하지 않는다) (${vd.pan} · ${vd.floor})`);

  // ── Bell 206 — LOWER 무전 · 항법 스택(기기 한 대씩) ──
  page = await open(page, 'b206');
  const bb = await page.evaluate(`(async () => {
    const tap = ${tap.toString()}, w = ${W.toString()}, o = {};
    selectPanel('right', 'lcon', true);
    // 무전 · 항법 스택이 다 만들어지고 창에 맞춰질 때까지(검사를 여럿 함께 돌리면 늦다)
    for (let i = 0; i < 40 && !(document.querySelector('#lcon-wrap .b2r-unit.b2r-gns .b2r-brand') && document.querySelector('#lcon-wrap .b2r-gns').getBoundingClientRect().width > 50); i++) await w(150);
    await w(300);
    const u = document.querySelector('#lcon-wrap .b2r-unit.b2r-gns'), r0 = u.getBoundingClientRect().width;
    tap('#lcon-wrap .b2r-unit.b2r-gns .b2r-brand');
    for (let i = 0; i < 30 && (consoleZoomed('lcon') !== 99 || document.getElementById('lcon-stage').classList.contains('ov-anim')); i++) await w(100);
    o.z = consoleZoomed('lcon'); o.k = u.getBoundingClientRect().width / r0;
    // 처음 크기는 창 맞춤이 끝나기 전에 잴 수 있다 — 커진 기기가 창을 얼마나 채우는지로도 본다
    { const ur = u.getBoundingClientRect(), wr = document.getElementById('lcon-wrap').getBoundingClientRect(); o.fill = Math.max(ur.width / wr.width, ur.height / wr.height); }
    document.getElementById('lcon-back').click(); await w(400); o.z0 = consoleZoomed('lcon');
    selectPanel('right', 'map', true);
    return o;
  })()`);
  t.ok(bb.z === 99 && (bb.k > 1.5 || bb.fill > 0.75) && bb.z0 === -1, `Bell 206 LOWER — GNS 430 한 대를 누르면 ${bb.k.toFixed(1)}배 · ◀ 전체 콘솔 ${bb.z === 99 ? "" : JSON.stringify(bb)}`);

  // ── CN-235 — 판 그림(누른 자리 둘레를 2.4 배 · 촘촘히 다시 그림) ──
  page = await open(page, 'cn235');
  const cn = await page.evaluate(`(async () => {
    const tap = ${tap.toString()}, w = ${W.toString()}, o = {};
    selectPanel('right', 'cnovhd', true); await w(800);
    const c = document.querySelector('#cnp-cnovhd-wrap canvas'), cw0 = c.width;
    o.tap = tap('#cnp-cnovhd-wrap canvas'); await w(500);
    o.z = tzkZoomed('cnp-cnovhd-wrap'); o.k = document.getElementById('cnp-cnovhd-wrap')._tzk ? document.getElementById('cnp-cnovhd-wrap')._tzk.k : 0;
    o.sharp = c.width > cw0 * 1.5;
    tzkZoom('cnp-cnovhd-wrap', null); await w(400); o.z0 = tzkZoomed('cnp-cnovhd-wrap'); o.cw = c.width === cw0;
    selectPanel('right', 'map', true);
    return o;
  })()`);
  t.ok(cn.z && cn.k >= 2 && cn.sharp && !cn.z0 && cn.cw, `CN-235 OVHD — 누른 자리 둘레를 ${cn.k.toFixed(1)}배 · 커진 만큼 촘촘히 그린다 · 전체로 돌아오면 원래 해상도 (${cn.tap})`);
}
