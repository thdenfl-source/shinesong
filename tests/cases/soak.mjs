// 안정 2 · 7 — 오래 날기 · 같은 일 되풀이 뒤 정리
//   SIM 켜고 끄기 · 3D 겹치기 · 조종석 시야를 여러 번 되풀이해도 그림 박자 · 타이머 · 3D 지도 · 소리 문맥 · 화면 요소가 늘지 않는가,
//   그리고 한동안 날아도 JS 메모리(쓰레기 치운 뒤)가 계속 불지 않는가(기종 바꾸기는 페이지를 새로 읽으므로 여기서는 한 페이지 안의 되풀이를 본다)
export const name = '오래 날기 · 되풀이 정리';

const count = page => page.evaluate(() => ({
  frame: _frame.list.size, tasks: schedStats().tasks, native: schedStats().native,
  maps: maps3dLive().length, dom: document.getElementsByTagName('*').length, ac: window.__acNew || 0,
}));

export async function run(page, t) {
  await page.evaluate(() => {
    // 새 소리 문맥을 센다(appAudioCtx 는 하나만 만들어야 한다)
    if (!window.__acWrap) {
      window.__acWrap = 1; window.__acNew = 0;
      const A = window.AudioContext;
      if (A) window.AudioContext = class extends A { constructor(...a) { super(...a); window.__acNew++; } };
    }
  });
  // 검사 브라우저는 소프트웨어 그래픽이라 SIM 중 초당 몇 장뿐이다 — 기다리는 장 수를 적게 둔다
  const cycle = () => page.evaluate(async () => {
    const fr = n => new Promise(res => { let k = 0; const go = () => (++k >= n ? res() : requestAnimationFrame(go)); requestAnimationFrame(go); });
    if (!simModeOn) toggleSimMode(true, { ground: false });
    S.alt = 1500; S.spd = 80; S.running = true;
    await fr(3);
    toggleCockpitView(); await fr(2); toggleCockpitView(); await fr(2);
    if (typeof toggleSound === 'function') { toggleSound(); await fr(2); toggleSound(); }
    S.running = false; toggleSimMode(false); await fr(2);
    document.querySelectorAll('.ui-toast, #ui-toast > *').forEach(e => e.remove());   // 알림 글은 스스로 사라진다 — 셈에서 뺀다
  });
  await cycle();                          // 처음 한 번은 늦게 읽는 것 · 처음 만드는 것이 있다
  const c0 = await count(page);
  const N = 3;
  for (let i = 0; i < N; i++) await cycle();
  const c1 = await count(page);
  t.ok(c1.frame <= c0.frame && c1.tasks <= c0.tasks && c1.native <= c0.native,
    `${N}번 되풀이해도 그림 박자 · 타이머가 늘지 않는다(박자 ${c0.frame}→${c1.frame} · 타이머 ${c0.tasks}→${c1.tasks} · 날 것 ${c0.native}→${c1.native})`);
  t.ok(c1.maps <= c0.maps && c1.ac <= 1, `3D 지도(${c0.maps}→${c1.maps}) · 소리 문맥(새로 ${c1.ac}) 이 쌓이지 않는다`);
  t.ok(c1.dom <= c0.dom * 1.02 + 20, `화면 요소가 쌓이지 않는다(${c0.dom}→${c1.dom})`);

  // 한동안 날기 — 쓰레기를 치운 뒤 JS 메모리
  let cdp = null;
  try { cdp = await page.context().newCDPSession(page); } catch (e) { cdp = null; }
  const heap = async () => { if (!cdp) return 0; await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize; };
  const fly = ms => page.evaluate(async ms => {
    if (!simModeOn) toggleSimMode(true, { ground: false });
    S.alt = 1500; S.spd = 90; S.running = true;
    const n0 = _frame.n, t0 = performance.now(), la0 = S.lat, lo0 = S.lon;
    await new Promise(res => { const go = () => (performance.now() - t0 >= ms ? res() : requestAnimationFrame(go)); requestAnimationFrame(go); });
    const fps = (_frame.n - n0) / ((performance.now() - t0) / 1000);
    return { fps, moved: S.lat !== la0 || S.lon !== lo0, ok: ['lat', 'lon', 'alt', 'spd', 'hdg'].every(k => Number.isFinite(S[k])), guard: simGuardStat().n };
  }, ms);
  const w = await fly(2000);              // 데우기
  const h0 = await heap();
  const f = await fly(10000);
  const h1 = await heap();
  await page.evaluate(() => { S.running = false; toggleSimMode(false); });
  const grow = (h1 - h0) / 1048576;
  t.ok(f.ok && w.ok && f.moved && f.fps > 0.5, `한동안 날아도 상태가 멀쩡하고 그림 · 비행이 이어진다(${f.fps.toFixed(1)} fps — 검사 브라우저는 소프트웨어 그래픽 · 감시 되돌림 ${f.guard})`);
  t.ok(!cdp || grow < 8, cdp ? `10초 날기 뒤 JS 메모리가 계속 불지 않는다(${(h0 / 1048576).toFixed(1)} → ${(h1 / 1048576).toFixed(1)} MB)` : 'JS 메모리 재기 — 이 브라우저는 건너뜀');
}
