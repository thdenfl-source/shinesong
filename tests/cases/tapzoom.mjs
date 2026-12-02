// 모든 패널 — 누르면 확대(17-upper.js consoleZoom · 59-tapzoom.js tzkZoom)
// 흰수리 UPPER · Bell 206 LOWER(기기 한 대씩) · CONTROL · Vendor · ARC-210 · CN-235 판 그림이 팬더 콘솔처럼 커진다.
export const name = '모든 패널 확대';

const tap = (sel, type = 'touch') => {
  const el = document.querySelector(sel); if (!el) return 'none:' + sel;
  const r = el.getBoundingClientRect(), o = { bubbles: true, cancelable: true, pointerType: type, isPrimary: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
  el.dispatchEvent(new PointerEvent('pointerdown', o)); el.dispatchEvent(new PointerEvent('pointerup', o));
  return 'ok';
};
async function open(page, ac) {
  const u = new URL(page.url()); u.searchParams.set('ac', ac);
  await page.goto(u.toString());
  await page.waitForFunction(() => typeof selectPanel === 'function' && typeof tzkZoom === 'function' && typeof S === 'object', null, { timeout: 30000 });
  await page.getByText('시작하기').click().catch(() => {});
  await page.waitForTimeout(800);
}
const W = ms => new Promise(r => setTimeout(r, ms));

export async function run(page, t) {
  // ── 흰수리 — UPPER(판) · CONTROL · Vendor ──
  await open(page, 'aw189');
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
    selectPanel('right', 'msn', true); await w(1500);
    o.tapM = tap('#msn-wrap .msn-eohcu'); await w(200); o.msn = tzkZoomed('msn-wrap');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); await w(100); o.msn0 = tzkZoomed('msn-wrap');
    selectPanel('right', 'map', true);
    return o;
  })()`);
  t.ok(aw.up >= 0 && aw.upSame && aw.up0 === -1, `흰수리 UPPER — 판을 누르면 확대(첫 누름은 스위치를 움직이지 않는다) · ◀ 전체 콘솔 (${aw.up})`);
  t.ok(aw.grip && aw.gk > 1.2 && aw.back && !aw.grip0, `흰수리 CONTROL — 그립을 누르면 ${aw.gk.toFixed(1)}배 · ◀ 전체 (${aw.tapG})`);
  t.ok(aw.msn && !aw.msn0, `흰수리 Vendor — 조작반 칸을 누르면 확대 · Esc 로 전체 (${aw.tapM})`);

  // ── ARC-210 창(CN-235 — 팬더는 하부 콘솔에서 확대) — 한 대씩 · 마우스로 노브를 돌리면 확대하지 않는다 ──
  await open(page, 'cn235');
  const pa = await page.evaluate(`(async () => {
    const tap = ${tap.toString()}, w = ${W.toString()}, o = {};
    selectPanel('right', 'arc', true); await w(600);
    o.m = tap('#arc-wrap .arc-knob', 'mouse'); await w(150); o.mouseKnob = tzkZoomed('arc-wrap');
    const u = document.querySelector('#arc-wrap .arc-u'), r0 = u.getBoundingClientRect();
    tap('#arc-wrap .arc-u .arc-name'); await w(150);
    o.arc = tzkZoomed('arc-wrap'); const r1 = u.getBoundingClientRect(), wr = document.getElementById('arc-wrap').getBoundingClientRect();
    o.fit = r1.width / r0.width; const nr = u.querySelector('.arc-name').getBoundingClientRect(), cx = nr.left + nr.width / 2, cy = nr.top + nr.height / 2;
    o.inView = cx > wr.left && cx < wr.right && cy > wr.top && cy < wr.bottom;   // 넓은 기기 — 누른 자리 둘레가 보인다
    tzkZoom('arc-wrap', null); selectPanel('right', 'map', true);
    return o;
  })()`);
  t.ok(!pa.mouseKnob && pa.arc && pa.fit > 1.3 && pa.inView, `ARC-210 — 누른 자리 둘레가 ${pa.fit.toFixed(1)}배 · 마우스로 노브를 누르면 확대하지 않는다`);

  // ── Bell 206 — LOWER 무전 · 항법 스택(기기 한 대씩) ──
  await open(page, 'b206');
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
  await open(page, 'cn235');
  const cn = await page.evaluate(`(async () => {
    const tap = ${tap.toString()}, w = ${W.toString()}, o = {};
    selectPanel('right', 'cnovhd', true); await w(800);
    const c = document.querySelector('#cnp-cnovhd-wrap canvas'), cw0 = c.width;
    o.tap = tap('#cnp-cnovhd-wrap canvas'); await w(500);
    o.z = tzkZoomed('cnp-cnovhd-wrap'); o.k = document.getElementById('cnp-cnovhd-wrap')._tzk ? document.getElementById('cnp-cnovhd-wrap')._tzk.k : 0;
    o.sharp = c.width > cw0 * 1.5;
    tzkZoom('cnp-cnovhd-wrap', null); await w(400); o.z0 = tzkZoomed('cnp-cnovhd-wrap'); o.cw = c.width === cw0;
    selectPanel('right', 'arc', true); await w(600);
    const u = document.querySelectorAll('#arc-wrap .arc-u'); o.nArc = u.length;
    tap('#arc-wrap .arc-u:nth-of-type(2) .arc-name'); await w(150); const Z = () => document.getElementById('arc-wrap')._tzk;
    o.arc2 = !!Z() && Z().unit === u[1];
    tap('#arc-wrap .arc-u .arc-name'); await w(150); o.moved = !!Z() && Z().unit === u[0];
    tzkZoom('arc-wrap', null);
    selectPanel('right', 'map', true);
    return o;
  })()`);
  t.ok(cn.nArc === 2 && cn.arc2 && cn.moved, `CN-235 ARC-210 두 대 — 아래 기기를 누르면 그 기기 · 위 기기를 누르면 그쪽으로 옮겨 간다`);
  t.ok(cn.z && cn.k >= 2 && cn.sharp && !cn.z0 && cn.cw, `CN-235 OVHD — 누른 자리 둘레를 ${cn.k.toFixed(1)}배 · 커진 만큼 촘촘히 그린다 · 전체로 돌아오면 원래 해상도 (${cn.tap})`);
}
