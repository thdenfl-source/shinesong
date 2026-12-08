// 콘솔 공통(단순화 15 · 16 · 17 — js/00-console.js · js/00-sched.js consoleSave)
//   ① 판 확대는 엔진 하나(zoomView) — UPPER · LOWER · CONTROL 이 같은 엔진 · 판마다 걸던 시간 재기(setTimeout) 없이 frameOn 한 고리 · Esc 한 곳
//      두 손가락(zoomXf · zoomPinch) — PFD 계기판 · Vendor 가 같은 옮김 · 키움(벌리기 · ＋ 단추)
//   ② 스위치 저장은 모아서 — 여러 번 바꿔도 조용해진 뒤 한 번 쓴다 · 떠날 때(pagehide) 바로 · 예전에 적힌 값은 그대로 읽는다
//   ③ 경고등 — 그림이 예전과 같은 화소 · 승인(ACK) · 깜빡임 주기
import { reopenApp, frames } from '../lib/env.mjs';

export const name = '콘솔 공통 — 확대 · 저장 · 경고등';

const zoomFrames = () => frameStats().list.filter(f => /^zoom\d+$/.test(f.name)).length;

export async function run(page, t) {
  await page.waitForFunction(() => typeof consoleZoom === 'function' && typeof zoomView === 'function' && typeof selectPanel === 'function' && typeof TZ === 'object', null, { timeout: 30000 });

  // ── ① 판 확대 — 엔진 하나 · 시간 재기 없음 · Esc ──
  await page.evaluate(() => selectPanel('right', 'ovhd', true));
  await page.waitForFunction(() => { const s = document.getElementById('ovhd-stage'); return s && s.getBoundingClientRect().width > 50; }, null, { timeout: 10000 }).catch(() => {});
  const Z1 = await page.evaluate(`(() => {
    const zf = ${zoomFrames.toString()}, o = {};
    const st0 = window.setTimeout; let nT = 0; window.setTimeout = function (...a) { nT++; return st0.apply(this, a); };
    try { consoleZoom('ovhd', 0); o.busy = consoleZoomBusy('ovhd'); o.frame = zf(); } finally { window.setTimeout = st0; }
    o.nT = nT; return o;
  })()`);
  await page.waitForFunction(() => !consoleZoomBusy('ovhd'), null, { timeout: 5000 }).catch(() => {});
  const Z2 = await page.evaluate(`(() => {
    const zf = ${zoomFrames.toString()};
    return { up: consoleZoomed('ovhd'), frame: zf(), cls: document.getElementById('ovhd-wrap').className,
      back: getComputedStyle(document.getElementById('ovhd-back')).display !== 'none' };
  })()`);
  t.ok(Z1.nT === 0 && Z1.busy && Z1.frame === 1, `UPPER 판 확대 — 시간 재기(setTimeout) ${Z1.nT}개 · 그리기 박자(frameOn) 하나로 움직인다`);
  t.ok(Z2.up === 0 && Z2.frame === 0 && /\bov-zoomed\b/.test(Z2.cls) && /\bzm-on\b/.test(Z2.cls) && Z2.back, `UPPER — 판 0 이 창 가득 · 다 움직이면 박자를 거둔다 · '◀ 전체' 단추(${Z2.cls})`);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => consoleZoomed('ovhd') === -1 && !consoleZoomBusy('ovhd'), null, { timeout: 5000 }).catch(() => {});
  const esc = await page.evaluate(() => ({ z: consoleZoomed('ovhd'), back: getComputedStyle(document.getElementById('ovhd-back')).display !== 'none' }));
  t.ok(esc.z === -1 && !esc.back, 'Esc — 엔진 한 곳에서 돌아온다(전체 콘솔)');

  // LOWER(판) · CONTROL(그립 — 59-tapzoom)도 같은 엔진
  await page.evaluate(() => selectPanel('right', 'lcon', true));
  await page.waitForFunction(() => { const s = document.getElementById('lcon-stage'); return s && s.getBoundingClientRect().width > 50; }, null, { timeout: 10000 }).catch(() => {});
  await page.evaluate(() => consoleZoom('lcon', 0, 0));
  await page.evaluate(() => selectPanel('right', 'grip', true));
  await page.waitForFunction(() => { const c = document.querySelector('#grip-wrap .grip-cell'); return c && c.getBoundingClientRect().width > 20; }, null, { timeout: 10000 }).catch(() => {});
  const E = await page.evaluate(() => {
    tzkZoom('grip-wrap', document.querySelector('#grip-wrap .grip-cell'));
    const C = OVHD_CONSOLES, g = document.getElementById('grip-wrap'), V = [C.ovhd.Z, C.lcon.Z, g._tzZ];
    const o = { mine: V.every(z => z && _zoomViews.has(z)), same: [..._zoomViews].every(z => Object.getPrototypeOf(z) === _ZV), n: _zoomViews.size,
      lcon: consoleZoomed('lcon'), grip: tzkZoomed('grip-wrap'), gripOn: g.classList.contains('zm-on') };
    consoleZoom('lcon', null, 0); tzkZoom('grip-wrap', null);
    o.off = consoleZoomed('lcon') === -1 && !tzkZoomed('grip-wrap') && !g.classList.contains('zm-on');
    return o;
  });
  t.ok(E.mine && E.same && E.lcon === 0 && E.grip && E.gripOn && E.off, `UPPER · LOWER · CONTROL — 확대 엔진 하나(zoomView ${E.n}개가 모두 같은 몸) · 확대 · 돌아오기`);

  // 두 손가락 — PFD 계기판(51-touch TZ) · Vendor(37c mz)가 같은 옮김 · 키움(zoomXf) · 손놀림(zoomPinch)
  const P = await page.evaluate(() => {
    const o = { xf: TZ.apply.toString() === mz.apply.toString() && TZ.at.toString() === mz.at.toString() };
    tzReset();
    const c = document.getElementById('pfd'), r = c.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const pe = (type, id, x) => c.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: id, pointerType: 'touch', isPrimary: id === 41, clientX: x, clientY: cy }));
    pe('pointerdown', 41, cx - 30); pe('pointerdown', 42, cx + 30);
    for (let s = 1; s <= 5; s++) { pe('pointermove', 41, cx - 30 - s * 12); pe('pointermove', 42, cx + 30 + s * 12); }
    pe('pointerup', 41, cx - 90); pe('pointerup', 42, cx + 90);
    o.k = TZ.k; o.tf = c.style.transform; tzReset(); o.k0 = TZ.k;
    return o;
  });
  t.ok(P.xf && P.k > 2.6 && P.k <= 3.05 && /scale\(/.test(P.tf) && P.k0 === 1, `두 손가락 — PFD 계기판을 60 → 180px 벌리면 ×${P.k.toFixed(2)} · Vendor 와 같은 옮김 · 키움(zoomXf)`);
  await page.evaluate(() => selectPanel('right', 'msn', true));
  await page.waitForFunction(() => { const b = document.querySelector('#msn-wrap .msn-body'); return b && b.offsetWidth > 100; }, null, { timeout: 10000 }).catch(() => {});
  const M = await page.evaluate(() => { const o = { k1: msnZoom(1), tf: document.querySelector('#msn-wrap .msn-body').style.transform }; o.k0 = msnZoom(0); selectPanel('right', 'map', true); return o; });
  t.ok(Math.abs(M.k1 - 1.25) < 0.01 && /scale\(1\.25/.test(M.tf) && M.k0 === 1, `Vendor ＋ 단추 — ×${M.k1} · 100% 로 돌아온다(같은 엔진)`);

  // ── ② 모아 저장 ──
  const S = await page.evaluate(async () => {
    consoleSaveFlush();
    const id = Object.keys(_ovhdDefs).find(k => _ovhdDefs[k].t === 'tg' && (_ovhdDefs[k].pos || []).length >= 2), d = _ovhdDefs[id];
    const v0 = ovhdGet(id), a = d.pos.find(v => v !== v0), o = { id };
    window.__lsW = 0; const si = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (k === 'ovhdState') window.__lsW++; return si.call(this, k, v); };
    window.__lsUndo = () => { Storage.prototype.setItem = si; };
    const n0 = consoleSaveStat().n;
    ovhdSet(id, a); ovhdSet(id, v0); ovhdSet(id, a);                 // 세 번 바꾼다
    o.now = window.__lsW; o.pend = consoleSaveStat().q.includes('ovhdState'); o.n0 = n0; o.a = a; o.v0 = v0;
    o.read = lsJson('ovhdState', {})[id] === a;                        // 미뤄 둔 것도 읽으면 바로(같은 열쇠를 읽기 전에 쓴다)
    o.afterRead = window.__lsW;
    ovhdSet(id, v0); ovhdSet(id, a);                                  // 다시 두 번 — 이번에는 조용해질 때까지 둔다
    o.now2 = window.__lsW - o.afterRead;
    return o;
  });
  await page.waitForFunction(() => !consoleSaveStat().q.length, null, { timeout: 5000 }).catch(() => {});
  const S2 = await page.evaluate(id => {
    const o = { w: window.__lsW, saved: JSON.parse(localStorage.getItem('ovhdState') || '{}')[id] };
    // 떠날 때(pagehide) — 조용해지기를 기다리지 않고 바로 쓴다
    const d = _ovhdDefs[id], v = ovhdGet(id), b = d.pos.find(x => x !== v);
    ovhdSet(id, b); o.pre = window.__lsW; window.dispatchEvent(new Event('pagehide')); o.post = window.__lsW;
    o.hideSaved = JSON.parse(localStorage.getItem('ovhdState') || '{}')[id] === b;
    // 미뤄 둔 사이 다른 곳이 바로 쓰면(설정 들여오기 — lsSet) 그것이 이긴다 · 미룬 것은 버린다
    ovhdSet(id, v); const imp = { ...JSON.parse(localStorage.getItem('ovhdState') || '{}'), [id]: b };
    lsSetJson('ovhdState', imp); o.dropped = !consoleSaveStat().q.includes('ovhdState'); consoleSaveFlush();
    o.direct = JSON.parse(localStorage.getItem('ovhdState') || '{}')[id] === b;
    ovhdSet(id, v); consoleSaveFlush(); window.__lsUndo();
    return o;
  }, S.id);
  t.ok(S.now === 0 && S.pend && S.read && S.afterRead === 1 && S.now2 === 0, `스위치를 세 번 바꿔도 곧바로 쓰지 않는다(미뤄 둠 ${S.pend}) · 같은 열쇠를 읽으면 그 앞에 한 번 쓴다(${S.afterRead}번)`);
  t.ok(S2.w === 2 && S2.saved === S.a, `두 번 더 바꾸고 조용해지면 한 번만 쓴다(모두 ${S2.w}번 · ${S.id}=${S2.saved})`);
  t.ok(S2.post === S2.pre + 1 && S2.hideSaved, `떠날 때(pagehide) 미뤄 둔 것을 바로 쓴다(${S2.pre} → ${S2.post})`);
  t.ok(S2.dropped && S2.direct, `미뤄 둔 사이 바로 쓴 것(설정 들여오기 · lsSet)이 이긴다 — 미룬 것은 버린다(${S2.dropped} · ${S2.direct})`);

  // 예전에 적힌 값(같은 열쇠 · 같은 꼴)을 새 탭이 그대로 읽는다
  const L0 = await page.evaluate(id => {
    _npxSave(); consoleSaveFlush();                                   // 흰수리 NPX 기억이 아직 없으면 먼저 한 벌
    const d = _ovhdDefs[id], v = d.pos.find(x => x !== ovhdGet(id));
    const o = JSON.parse(localStorage.getItem('ovhdState') || '{}'); o[id] = v; localStorage.setItem('ovhdState', JSON.stringify(o));
    const n = JSON.parse(localStorage.getItem('npx138') || '{}'); n.ch = 7; localStorage.setItem('npx138', JSON.stringify(n));
    return v;
  }, S.id);
  page = await reopenApp(page, {});
  await page.waitForFunction(() => typeof ovhdGet === 'function' && typeof npx === 'object' && npx, null, { timeout: 30000 });
  const L1 = await page.evaluate(id => ({ v: ovhdGet(id), ch: npx.ch }), S.id);
  t.ok(L1.v === L0 && L1.ch === 7, `예전에 적힌 열쇠를 그대로 읽는다(ovhdState ${S.id}=${L1.v} · npx138 CH ${L1.ch})`);
  await page.evaluate(() => { npx.ch = 1; _npxSave(); consoleSaveFlush(); });

  // ── ③ 경고등 — 예전 그림과 같은 화소 · 승인 · 깜빡임 ──
  //   (Bell 206 경고등은 25-b206panel.js — 그 기종일 때만 읽힌다(단순화 14) · Bell 206 으로 다시 연다)
  page = await reopenApp(page, { ac: 'b206' });
  await page.waitForFunction(() => typeof _b206Lamp === 'function', null, { timeout: 30000 });
  const A = await page.evaluate(() => {
    const rows = [[80, 28, 'GEN FAIL', true, '#ffb21a'], [80, 28, 'GEN FAIL', false, '#ffb21a'], [66, 28, 'ENG OUT', true, '#ff3a2a'], [70, 32, '', true, '#ffb21a'], [104, 36, 'ROTOR RPM', false, '#ff3a2a']];
    const o = { px: lampDiffAll(_b206Lamp, lampOldB206, rows) };
    const A = lampAck();
    o.p1 = A.pending(['A', 'B']); A.ack(['A', 'B']); o.p2 = A.pending(['A', 'B']);
    o.p3 = A.pending(['A', 'B', 'C']); o.p4 = A.pending(['A', 'B', 'C'], ['A', 'B']);   // 새 것(C)이 켜지면 다시 · 보는 몫만 따로
    A.pending(['B']); o.p5 = A.pending(['A', 'B'], ['A']);                              // 꺼진 것(A)은 잊는다 — 다시 켜지면 새 것
    // 깜빡임 — 예전 셈과 같은 주기 · 몫(0~4 초를 1 ms 마다)
    const now = performance.now; let bad = 0;
    try {
      for (let ms = 0; ms < 4000; ms++) {
        performance.now = () => ms;
        if (lampBlink(800) !== (Math.floor(ms / 400) % 2 === 0)) bad++;
        if (lampBlink(1000) !== (Math.floor(ms / 500) % 2 === 0)) bad++;
        if (lampBlink(1000, 0.6) !== ((ms % 1000) < 600)) bad++;
      }
    } finally { performance.now = now; }
    o.blink = bad;
    return o;
  });
  t.ok(A.px === 0, `Bell 206 · R22 경고등 — 공통 그리기(lampDraw)가 예전과 같은 화소(다른 화소 ${A.px})`);
  t.ok(A.p1 && !A.p2 && A.p3 && !A.p4 && A.p5, '승인(lampAck) — 알았다고 친 것은 그만 · 새 것이 켜지면 다시 · 꺼진 것은 잊는다');
  t.ok(A.blink === 0, `깜빡임(lampBlink) — 0.4 · 0.5 초 반반 · 1 초에 0.6 켜짐이 예전 셈과 같다(어긋남 ${A.blink})`);
  await frames(page, 1);
}
