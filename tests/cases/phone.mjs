// 30 휴대폰 화면 — 지금까지 검사는 PC 창(1400 × 900)으로만 돌았다. 휴대폰 크기(390 × 844 세로 · 844 × 390 가로)로 화면을 잰다.
//   1 Simple 막대 글자가 겹치지 않는다(줄인 이름 · 옆으로 밀기) · 25 세로에서는 막대가 아래 · 가로에서는 위
//   2 · 3 S-92 콘솔 판이 창을 가득 쓰고(작은 가로 칸에 갇히지 않는다) · 확대는 판 안으로(빈 곳 · 잘림 없음)
//   4 새 판 확인(🩺 진단 기록 · 기능 찾기)
import { reopenApp } from '../lib/env.mjs';
export const name = '휴대폰 화면';

export async function run(page, t) {
  const W = 390, H = 844;
  const bar = () => page.evaluate(() => {
    const b = document.getElementById('simple-bar'), r = b.getBoundingClientRect(), btn = [...b.querySelectorAll('button')];
    const vis = btn.map(x => x.getBoundingClientRect()).filter(q => q.right > r.left + 2 && q.left < r.right - 2);
    let over = 0; for (let i = 1; i < vis.length; i++) if (vis[i].left < vis[i - 1].right - 1) over++;
    const clip = btn.filter(x => x.scrollWidth > x.clientWidth + 1).length;
    return { top: r.top, bottom: r.bottom, ih: innerHeight, over, clip, txt: btn.map(x => x.textContent).join(','),
      short: getComputedStyle(b.querySelector('.sb-s')).display !== 'none', scroll: b.scrollWidth > b.clientWidth };
  });

  // ── 흰수리 · 세로 휴대폰 — Simple 막대 ──
  await page.setViewportSize({ width: W, height: H });
  await page.evaluate(() => simpleModeStart('lcon'));
  await page.waitForTimeout(500);
  const P = await bar();
  t.ok(P.over === 0 && P.clip === 0 && P.short, `Simple 막대 — 글자가 겹치지 않는다(줄인 이름 · 겹침 ${P.over} · 잘림 ${P.clip})`);
  t.ok(/^PFD,COCKPIT,MAP,CDU,UPPER,LOWER/.test(P.txt), `막대 글자 내용은 긴 이름 그대로(${P.txt.slice(0, 40)}…)`);
  t.ok(Math.abs(P.bottom - P.ih) < 2 && P.top > P.ih / 2, `세로 휴대폰 — 막대가 아래(엄지 쪽 · ${Math.round(P.top)}~${Math.round(P.bottom)} / ${P.ih})`);
  const V = await page.evaluate(() => { const v = document.getElementById('simple-view').getBoundingClientRect(), b = document.getElementById('simple-bar').getBoundingClientRect(); return { vb: v.bottom, bt: b.top, vt: v.top }; });
  t.ok(V.vb <= V.bt + 1 && V.vt < 5, `화면이 막대와 겹치지 않는다(화면 ${Math.round(V.vt)}~${Math.round(V.vb)} · 막대 ${Math.round(V.bt)}~)`);
  // 가로로 돌리면 막대가 위로
  await page.setViewportSize({ width: H, height: W });
  await page.waitForTimeout(300);
  const L = await bar();
  t.ok(L.top < 2 && L.over === 0, `가로 휴대폰 — 막대는 위(${Math.round(L.top)}) · 겹침 ${L.over}`);
  await page.setViewportSize({ width: W, height: H });

  // ── 4 새 판 확인 ──
  const U = await page.evaluate(() => {
    toggleDiag(); const w = document.getElementById('diag-wrap'), b = !!w.querySelector('[data-diag="upd"]'); w.style.display = 'none';
    return { b, fn: typeof swCheckNow, find: (findSearch('업데이트')[0] || {}).act };
  });
  t.ok(U.b && U.fn === 'function' && U.find === 'swCheckNow', `새 판 확인 — 🩺 진단 기록 단추 · 기능 찾기 '업데이트' → ${U.find}`);
  await page.evaluate(() => simpleExit());

  // ── S-92 · 세로 휴대폰 — 하부 콘솔(페디스털)이 창을 가득 · 확대는 판 안으로 ──
  page = await reopenApp(page, { ac: 's92' });   // 새 탭으로(다시 불러오지 않는다 — tests/lib/env.mjs)
  await page.waitForFunction(() => typeof S === 'object' && typeof leafMap === 'object', null, { timeout: 20000 });
  await page.getByText('시작하기').click().catch(() => {});
  await page.waitForFunction(() => typeof s92ConZoom === 'function', null, { timeout: 30000 });
  await page.evaluate(() => simpleModeStart('lcon'));
  await page.waitForFunction(() => { const h = document.getElementById('S92PD'); return h && h.getBoundingClientRect().height > 300; }, null, { timeout: 8000 }).catch(() => {});
  const F = await page.evaluate(() => {
    const v = document.getElementById('simple-view').getBoundingClientRect(), h = document.getElementById('S92PD').getBoundingClientRect();
    return { vh: v.height, hh: h.height, vw: v.width, hw: h.width };
  });
  t.ok(F.hh > F.vh * 0.9 && F.hw > F.vw * 0.9, `S-92 페디스털 — 창을 가득 쓴다(${Math.round(F.hw)}×${Math.round(F.hh)} / ${Math.round(F.vw)}×${Math.round(F.vh)})`);
  await page.evaluate(() => s92ConZoom('S92PD', 'npx', 0));
  await page.waitForTimeout(400);
  const Z = await page.evaluate(() => {
    const SH = S9_SHEETS.S92PD, vb = document.querySelector('#S92PD .s9-svg').getAttribute('viewBox').split(/\s+/).map(Number), [sx, sy, sw, sh] = SH.secs.npx;
    const inY = vb[3] >= SH.H - 0.5 || (vb[1] >= SH.y0 - 0.5 && vb[1] + vb[3] <= SH.y0 + SH.H + 0.5);
    const inX = vb[2] >= SH.W - 0.5 || (vb[0] >= SH.x0 - 0.5 && vb[0] + vb[2] <= SH.x0 + SH.W + 0.5);
    const sec = vb[0] <= sx && vb[1] <= sy && vb[0] + vb[2] >= sx + sw && vb[1] + vb[3] >= sy + sh;
    s92ConZoom('S92PD', null, 0);
    return { vb: vb.map(Math.round).join(' '), inY, inX, sec };
  });
  t.ok(Z.inY && Z.inX && Z.sec, `S-92 NPX 확대 — 판 안(빈 곳 없음)에서 NPX 가 다 보인다(viewBox ${Z.vb})`);
  await page.evaluate(() => simpleExit());
  await page.setViewportSize({ width: 1400, height: 900 });

  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
