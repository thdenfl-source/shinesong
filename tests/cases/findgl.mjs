// 묶음 D — 27 기능 찾기(65-find.js) · 29 3D 동시 사용 관리(64-gl3d.js) · 30 큰 파일 나누기(00-style-c.js · 09c-cdu-checklist.js)
export const name = '기능 찾기 · 3D 동시 사용';

export async function run(page, t) {
  await page.waitForFunction(() => typeof toggleFind === 'function' && typeof gl3dStep === 'function', null, { timeout: 30000 });

  // ── 27 기능 찾기 ──
  const F = await page.evaluate(() => {
    const o = {};
    o.tools = TOOLS[0][1];
    o.ts = (findSearch('뇌우')[0] || {}).act;
    o.cho = (findSearch('ㅅㅎ')[0] || {}).act;
    o.fire = (findSearch('소화기')[0] || {}).act;
    o.multi = (findSearch('3D 화질')[0] || {}).act;
    o.none = findSearch('zzqqxx').length;
    o.dom = findIndex().filter(i => i.src === 'dom').length;
    o.dup = (() => { const k = findIndex().map(i => i.act + JSON.stringify(i.args)); return k.length - new Set(k).size; })();
    return o;
  });
  t.eq(F.tools, 'toggleFind', '🧰 도구 맨 위 — 🔍 기능 찾기');
  t.ok(F.ts === 'toggleEnvPanel' && F.fire === 'scnEmgOpen' && F.cho === 'scnEmgOpen' && F.multi === 'cycleMap3dQuality' && F.none === 0,
    `찾기 — '뇌우' → 환경 · '소화기' · 초성 'ㅅㅎ' → 화재(🎬 시나리오 🚨 비상절차) · '3D 화질' → 화질 (${F.ts} · ${F.fire} · ${F.cho} · ${F.multi})`);
  t.ok(F.dom > 5 && F.dup === 0, `화면 단추도 찾는다(${F.dom}개) · 같은 일은 한 번만`);

  // 단축키로 열고 · 치고 · Enter 로 연다
  await page.keyboard.press('Control+k');
  await page.waitForSelector('#find-wrap #find-q', { state: 'visible', timeout: 3000 });
  await page.keyboard.type('뇌우');
  await page.waitForTimeout(100);
  const rows = await page.evaluate(() => document.querySelectorAll('#find-list .find-row').length);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  const K = await page.evaluate(() => {
    const e = document.getElementById('env-wrap'), f = document.getElementById('find-wrap');
    const r = { env: !!e && getComputedStyle(e).display !== 'none', findHidden: f.style.display === 'none', fixed: getComputedStyle(f).position === 'fixed' };
    if (e) e.style.display = 'none';
    return r;
  });
  t.ok(rows >= 1 && K.env && K.findHidden && K.fixed, `Ctrl+K → '뇌우' → Enter — 환경 창이 열리고 찾기 창은 닫힌다(${rows}줄 · 겹창 ${K.fixed})`);
  await page.mouse.click(5, 5).catch(() => {});
  await page.evaluate(() => { if (document.activeElement) document.activeElement.blur(); });
  await page.keyboard.press('/');
  await page.waitForTimeout(150);
  const slash = await page.evaluate(() => { const f = document.getElementById('find-wrap'); const v = f.style.display === 'flex'; toggleFind(false); return v; });
  t.ok(slash, "'/' 로도 연다(글 입력 칸이 아닐 때)");
  const fw = await page.evaluate(() => { toggleFirePanel(); const w = document.getElementById('fire-wrap'), cs = getComputedStyle(w), r = { pos: cs.position, z: +cs.zIndex }; toggleFirePanel(); return r; });
  t.ok(fw.pos === 'fixed' && fw.z > 30000, `🔥 화재 · 소화 창도 다른 도구 창처럼 겹창(${fw.pos} · ${fw.z})`);

  // ── 29 3D 동시 사용 관리 ──
  const G = await page.evaluate(() => {
    const o = {}, q0 = map3dQuality, eo0 = _eoMap, nv0 = _nvMap, sar0 = _sarCam.map;
    const mk = () => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:120px;height:90px'; document.body.appendChild(d);
      return { d, n: 0, getContainer: () => d, jumpTo() { this.n++; }, remove() {}, getCanvas: () => document.createElement('canvas') }; };
    const a = mk(), b = mk(), c = mk();
    try {
      _eoMap = a; _nvMap = b; _sarCam.map = c;
      map3dQuality = 'high'; o.high = gl3dStep();
      map3dQuality = 'low'; o.low = gl3dStep();
      o.slowFlags = [c._gl3dSlow, a._gl3dSlow, b._gl3dSlow].join();
      // 줄인 지도 — 초당 4번
      const t0 = 1000000; o.skip = [gl3dSlowSkip(b, t0), gl3dSlowSkip(b, t0 + 100), gl3dSlowSkip(b, t0 + 260), gl3dSlowSkip(a, t0)].join();
      // _mJump 가 따른다 — 줄인 지도는 곧바로 이어진 두 번째 시점 옮기기를 건너뛴다 · 제 빠르기 지도는 그대로
      b._gl3dT = 0; _mJump(b, { center: [1, 2] }); _mJump(b, { center: [1, 3] }); o.jb = b.n;
      c._gl3dSlow = false; _mJump(c, { center: [1, 2] }); _mJump(c, { center: [1, 3] }); o.jc = c.n;
      o.status = gl3dStatus();
      b.d.style.display = 'none'; map3dQuality = 'low'; o.hid = gl3dStep();
    } finally { map3dQuality = q0; _eoMap = eo0; _nvMap = nv0; _sarCam.map = sar0; [a, b, c].forEach(m => m.d.remove()); gl3dStep(); }
    return o;
  });
  t.ok(G.high.vis.length === 3 && G.high.slow.length === 0, `화질 상(몫 4) — 3장이 함께 떠도 줄이지 않는다`);
  t.ok(G.low.budget === 2 && G.low.slow.join() === 'nv' && G.slowFlags === 'false,false,true',
    `화질 하(몫 2) — 우선순위가 낮은 전탐석 NAVI 지도만 줄인다(${G.low.slow.join()})`);
  t.eq(G.skip, 'false,true,false,false', '줄인 지도는 초당 4번(0.25초 안의 두 번째는 건너뛴다)');
  t.ok(G.jb === 1 && G.jc === 2, `EO/IR · NAVI 시점 옮기기(_mJump)가 따른다 — 줄인 지도 ${G.jb}번 · 제 빠르기 ${G.jc}번`);
  t.ok(/3D 지도 3장\(보임 3 · 몫 2\) · 줄임: nv/.test(G.status), `진단 — ${G.status}`);
  t.ok(G.hid.vis.length === 2 && G.hid.slow.length === 0, '하나를 숨기면 몫 안 — 다시 제 빠르기');

  // 안정 3 — 그래픽 문맥을 1분 안에 두 번 잃으면 단계적으로 내린다(보조 화면 해상도 · 몫) · 본 화면은 그대로
  const D = await page.evaluate(() => {
    const o = {}, q0 = map3dQuality, eo0 = _eoMap, deg0 = gl3d.deg, lost0 = gl3d.lost;
    const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:120px;height:90px'; document.body.appendChild(d);
    const a = { pr: 2, getContainer: () => d, jumpTo() {}, remove() {}, getCanvas: () => document.createElement('canvas'), setPixelRatio(v) { this.pr = v; }, getPixelRatio() { return this.pr; } };
    try {
      _eoMap = a; map3dQuality = 'high'; gl3d.deg = 0; gl3d.lost = [];
      const b0 = gl3dStep().budget;
      o.one = gl3dLost(); o.pr1 = a.pr;                     // 한 번은 그대로(절전에서 깨어남 등)
      o.two = gl3dLost(); o.pr2 = a.pr; o.b2 = gl3dStep().budget;
      o.base = map3dPixelRatio(true);
      gl3dLost(); o.three = gl3dLost(); gl3dLost(); o.four = gl3dLost();   // 최대 둘
      o.bud = [b0, o.b2].join();
      o.status = gl3dStatus();
    } finally { _eoMap = eo0; map3dQuality = q0; gl3d.deg = deg0; gl3d.lost = lost0; d.remove(); gl3dStep(); }
    return o;
  });
  t.ok(D.one === 0 && D.pr1 === 2 && D.two === 1 && Math.abs(D.pr2 - D.base * 0.6) < 0.01,
    `그래픽 문맥을 1분 안에 두 번 잃으면 보조 3D 화면 해상도를 낮춘다(${D.pr1} → ${D.pr2.toFixed(2)})`);
  t.ok(D.three === 2 && D.four === 2 && D.bud === '4,3' && /그래픽 내림 2단계/.test(D.status),
    `단계는 둘까지 · 함께 빠르게 그리는 몫도 줄인다(${D.bud}) — ${D.status}`);

  // ── 30 큰 파일 나누기 — 꾸밈 셋째 조각 · CDU 점검표 자료 ──
  const P = await page.evaluate(() => {
    const css = (document.getElementById('app-style') || {}).textContent || '';
    return { arc: css.includes('ARC-210(49-arc210.js)'), find: css.includes('#find-wrap .find-row'), hold: css.includes('HOLD ENTRY'),
      order: css.indexOf('HOLD ENTRY') < css.indexOf('ARC-210(49-arc210.js)'),
      cl: typeof CDU_CL === 'object' && ['normal', 'special', 'emerg'].every(k => CDU_CL[k] && CDU_CL[k].children.length > 0) };
  });
  t.ok(P.arc && P.find && P.hold && P.order, '꾸밈 — 00-style-b · 00-style-c 가 한 <style> 에 차례대로 이어 붙었다');
  t.ok(P.cl, 'CDU 점검표 자료(09c-cdu-checklist.js CDU_CL) — 정상 · 특수 · 비상');

  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
