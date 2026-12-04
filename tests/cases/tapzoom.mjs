// 모든 패널 — 누르면 확대(17-upper.js consoleZoom · 59-tapzoom.js tzkZoom)
// 흰수리 UPPER · Bell 206 LOWER(기기 한 대씩) · CONTROL · Vendor · ARC-210 · CN-235 판 그림이 팬더 콘솔처럼 커진다.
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
    selectPanel('right', 'msn', true); await w(1500);
    o.tapM = tap('#msn-wrap .msn-eohcu'); await w(200); o.msn = tzkZoomed('msn-wrap');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); await w(100); o.msn0 = tzkZoomed('msn-wrap');
    selectPanel('right', 'map', true);
    return o;
  })()`);
  t.ok(aw.up >= 0 && aw.upSame && aw.up0 === -1, `흰수리 UPPER — 판을 누르면 확대(첫 누름은 스위치를 움직이지 않는다) · ◀ 전체 콘솔 (${aw.up})`);
  t.ok(aw.grip && aw.gk > 1.2 && aw.back && !aw.grip0, `흰수리 CONTROL — 그립을 누르면 ${aw.gk.toFixed(1)}배 · ◀ 전체 (${aw.tapG})`);
  t.ok(aw.msn && !aw.msn0, `흰수리 Vendor — 조작반 칸을 누르면 확대 · Esc 로 전체 (${aw.tapM})`);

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
