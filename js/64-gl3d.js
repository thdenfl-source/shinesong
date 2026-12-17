// ═══ 64-gl3d.js — 3D 지도(WebGL) 동시 사용 관리(29) ═══
// 3D 지도는 한 장마다 그래픽 문맥(WebGL) 하나 · 타일 · 그리기를 따로 쓴다. 본 3D 화면에 EO/IR 영상 · 전탐석 NAVI 지도 ·
// 호이스트 카메라가 함께 떠 있으면 GPU 가 바빠 본 화면(조종)이 끊긴다. 숨은 지도는 이미 저마다 버린다(37b-msnview.js · 24-sar.js)
// — 여기서는 '함께 보이는' 장수를 본다:
//   · 기기 몫(GL3D_BUDGET — 3D 화질 상 4 · 중 3 · 하 2)을 넘으면 우선순위가 낮은 보조 화면부터 초당 4번으로 줄인다
//     (본 3D 화면은 줄이지 않는다 · 37-mission.js _mJump 가 gl3dSlowSkip 을 본다)
//   · 몫 안으로 돌아오면 다시 제 빠르기 · 처음 넘을 때 한 번 알린다 · 🩺 진단 기록에 지금 상태(gl3dStatus)
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  const GL3D_BUDGET = { high: 4, mid: 3, low: 2 };
  const GL3D_SLOW_MS = 250;                                 // 줄인 보조 화면 — 초당 4번
  const gl3d = { slow: new Set(), warned: false, last: null };
  // 지금 있는 3D 지도 — pri 가 작을수록 먼저(본 화면 0)
  function gl3dMaps() {
    const out = [];
    const add = (id, name, pri, map) => { if (map) out.push({ id, name, pri, map }); };
    try { add('main', '3D 본 화면', 0, typeof _ml3d !== 'undefined' ? _ml3d : null); } catch (e) { _swallow(e); }
    try { add('sar', '호이스트 카메라', 1, typeof _sarCam !== 'undefined' ? _sarCam.map : null); } catch (e) { _swallow(e); }
    try { add('eo', 'EO/IR 영상', 2, typeof _eoMap !== 'undefined' ? _eoMap : null); } catch (e) { _swallow(e); }
    try { add('nv', '전탐석 NAVI 지도', 3, typeof _nvMap !== 'undefined' ? _nvMap : null); } catch (e) { _swallow(e); }
    return out;
  }
  function _gl3dVis(map) {
    try { const c = map.getContainer(); if (!c || !c.isConnected) return false; const r = c.getBoundingClientRect(); return r.width > 20 && r.height > 20 && c.getClientRects().length > 0; }
    catch (e) { return false; }
  }
  // ── 안정 3 — 그래픽 문맥을 자꾸 잃으면(GPU 메모리 모자람) 한꺼번에 검게 멎기 전에 단계적으로 내린다 ──
  //   1분 안에 두 번 잃으면 한 단계(최대 둘): 몫 하나 줄임 · 보조 3D 화면 해상도 ×0.6 → ×0.4(본 화면은 그대로) · 단계마다 한 번 알린다.
  //   다시 켜면(새로 읽으면) 제자리 — 🩺 진단(gl3dStatus)에 단계가 남는다.
  const GL3D_LOST_WIN_MS = 60000, GL3D_DEG_RATIO = [1, 0.6, 0.4];
  gl3d.lost = []; gl3d.deg = 0;
  function gl3dLost() {
    const now = Date.now();
    gl3d.lost = gl3d.lost.filter(t => now - t < GL3D_LOST_WIN_MS); gl3d.lost.push(now);
    if (gl3d.lost.length < 2 || gl3d.deg >= GL3D_DEG_RATIO.length - 1) return gl3d.deg;
    gl3d.deg++; gl3d.lost = [];
    uiToast(`그래픽 메모리가 모자라 3D 화면이 끊겼습니다 — 보조 3D 화면(EO/IR · 전탐석 · 호이스트) 해상도를 ${Math.round(GL3D_DEG_RATIO[gl3d.deg] * 100)}%로 낮추고 함께 빠르게 그리는 수를 줄여 본 화면을 지킵니다`, 'warn', 6000);
    gl3dStep();
    return gl3d.deg;
  }
  function _gl3dRes(m) {
    if (!gl3d.deg || m.pri === 0 || typeof m.map.setPixelRatio !== 'function') return;
    try {
      const want = map3dPixelRatio(true) * GL3D_DEG_RATIO[gl3d.deg];
      if (Math.abs((m.map.getPixelRatio ? m.map.getPixelRatio() : 0) - want) > 0.01) m.map.setPixelRatio(want);
    } catch (e) { _swallow(e); }
  }
  function gl3dBudget() {
    const q = typeof map3dQuality !== 'undefined' ? map3dQuality : 'mid';
    return Math.max(1, (GL3D_BUDGET[q] || 3) - gl3d.deg);
  }
  // 한 번 살핀다 — 보이는 지도 · 몫 · 줄일 지도
  function gl3dStep() {
    const all = gl3dMaps(), vis = all.filter(m => _gl3dVis(m.map)).sort((a, b) => a.pri - b.pri), B = gl3dBudget();
    all.forEach(_gl3dRes);                                    // 안정 3 — 내린 단계면 보조 화면 해상도(새로 생긴 지도 · 화질을 바꾼 뒤에도)
    const slowIds = new Set(vis.slice(B).map(m => m.id));      // 몫을 넘는 만큼 — 우선순위가 낮은 것부터
    gl3d.slow = new Set(vis.filter(m => slowIds.has(m.id)).map(m => m.map));
    all.forEach(m => { m.map._gl3dSlow = gl3d.slow.has(m.map); });
    if (slowIds.size && !gl3d.warned) {
      gl3d.warned = true;
      const names = vis.filter(m => slowIds.has(m.id)).map(m => m.name).join(' · ');
      uiToast(`3D 화면 ${vis.length}장이 함께 떠 있습니다(이 기기 몫 ${B}) — ${names} 을(를) 초당 4번으로 줄여 본 화면을 지킵니다`, 'warn', 5000);
    }
    if (!slowIds.size) gl3d.warned = false;
    gl3d.last = { all: all.map(m => m.id), vis: vis.map(m => m.id), budget: B, slow: [...slowIds] };
    return gl3d.last;
  }
  // 줄인 보조 화면이면 이번 시점 옮기기를 건너뛰나(37-mission.js _mJump)
  function gl3dSlowSkip(map, now) {
    if (!map || !map._gl3dSlow) return false;
    if (now - (map._gl3dT || 0) < GL3D_SLOW_MS) return true;
    map._gl3dT = now; return false;
  }
  function gl3dStatus() {
    const s = gl3d.last || gl3dStep();
    return `3D 지도 ${s.all.length}장(보임 ${s.vis.length} · 몫 ${s.budget})` + (s.slow.length ? ` · 줄임: ${s.slow.join(', ')}` : '')
      + (gl3d.deg ? ` · 그래픽 내림 ${gl3d.deg}단계(보조 해상도 ×${GL3D_DEG_RATIO[gl3d.deg]})` : '');
  }
  // 언제 다시 보나(최적화 23 — 예전에는 1초마다) — 3D 지도가 새로 생기면(map3dNew) · 그 지도 칸의 크기나 보임이 바뀌면(ResizeObserver) ·
  //   3D 화질을 바꾸면(settingsChanged) · 창이 다시 보이면. 몰려 오면 한 번만(0.1초 뒤).
  let _gl3dQ = 0;
  function _gl3dSoon() { if (_gl3dQ) return; _gl3dQ = setTimeout(() => { _gl3dQ = 0; try { if (!document.hidden) gl3dStep(); } catch (e) { _swallow(e); } }, 100); }
  const _gl3dRO = typeof ResizeObserver === 'function' ? new ResizeObserver(_gl3dSoon) : null;
  function _gl3dWatch(map) { try { if (_gl3dRO && map) _gl3dRO.observe(map.getContainer()); } catch (e) { _swallow(e); } _gl3dSoon(); }
  appHook('map3dNew', _gl3dWatch);
  appHook('glLost', gl3dLost);
  appHook('settingsChanged', _gl3dSoon);
  appOnShow(_gl3dSoon);
  gl3dMaps().forEach(m => _gl3dWatch(m.map));   // 이 파일보다 먼저 생긴 지도
  Object.assign(self, { gl3d, gl3dMaps, gl3dStep, gl3dSlowSkip, gl3dStatus, gl3dLost });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
