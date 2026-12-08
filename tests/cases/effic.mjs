// 효율 20가지(2026-12) — 처음 읽기 · 그리기 · 메모리 · 검사 · 훈련 세트가 제 일을 하는지 본다.
//   1 기종 전용 파일 · 2 큰 라이브러리 쓸 때 · 5 바탕 타일 load 뒤 · 6 그림 박자 · 7/8 PFD 덜 그리기 · 9 눈금판 캐시 ·
//   11 숨으면 쉼 · 12 지형 일꾼 · 13 같은 값 안 쓰기 (10 · 14 · 15 · 20 은 아래에 이어 붙인다)
export const name = '효율 20가지';
import { pngOf } from './map3d.mjs';

export async function run(page, t) {
  const a = await page.evaluate(async () => {
    const o = {};
    o.ac = acLoadInfo();
    o.acN = document.querySelectorAll('script[data-ac]').length;   // index.html 의 기종 전용 파일 수(파일을 나누면 늘어난다)
    o.pan = typeof pantherDraw; o.cn = typeof cnDraw; o.ka = typeof ka32Draw; o.s92 = typeof s92ConRender;
    // 단순화 14 — Bell 206 · R22 계기판 · 컬렉티브(25 · 27)도 그 기종일 때만 · 둥근 계기 키트(02b-gauges.js)는 늘 있다
    o.b206 = [typeof b206Draw, typeof r22Draw, typeof b206cRender, typeof b206Vals].join(',');
    o.kit = ['b206RoundGauge', 'b206Attitude', 'b206Dg', 'b206Rmi', 'b206RoomH', 'gaugeVals', 'seg7Draw', 'seg7Html', 'seg7Path', 'pnlKnob', 'glassDial', 'glassBar']
      .filter(n => typeof window[n] !== 'function');
    o.b206Src = acLoadInfo().filter(x => /25-b206panel|27-b206coll/.test(x.src)).map(x => x.st).join(',');
    o.zip0 = typeof JSZip; o.pdf0 = typeof pdfjsLib;
    await libNeed('zip'); o.zip1 = typeof JSZip;
    // 최적화 25 — 바람 입자(leaflet-velocity)도 WIND 를 켤 때 · QR 읽기는 줄인 사본(jsQR.min.js)
    o.vel0 = typeof L.velocityLayer; o.qr0 = typeof jsQR;
    await libNeed('velocity'); await libNeed('qrread');
    o.vel1 = typeof L.velocityLayer; o.velCss = !!document.querySelector('link[href$="leaflet-velocity.min.css"]'); o.qr1 = typeof jsQR;
    o.sat = leafMap.hasLayer(satLayer) || leafMap.hasLayer(osmLayer);
    o.frames = frameStats().list.map(x => x.name);
    // 단순화 23 — 본 창 박자가 멈추면(새 창이 덮음) 새 창 박자(00-popout pump)가 frameKick 으로 한 번 돌린다 · 막 돈 뒤면 건너뛴다
    { const t = performance.now(), n0 = _frame.n; _frame.at = t - 500;
      const k1 = frameKick(t), n1 = _frame.n, k2 = frameKick(t + 10);
      o.kick = [k1, n1 - n0, k2, !!_frame.raf].join(','); }
    o.hideN = _vis.hide.length;
    const el = document.createElement('div');
    o.ds = [domSet(el, 'opacity', '0.5'), domSet(el, 'opacity', '0.5'), domSet(el, 'opacity', '1'), el.style.opacity];
    return o;
  });
  t.ok(a.ac.length >= 17 && a.ac.length === a.acN && a.ac.every(x => x.st === 'skip') && a.pan === 'undefined' && a.cn === 'undefined' && a.ka === 'undefined' && a.s92 === 'undefined',
    `1 흰수리로 열면 팬더 · CN-235 · KA-32 · S-92 · Bell 206 파일 ${a.ac.length}개를 읽지 않는다`);
  t.ok(a.b206Src === 'skip,skip' && a.b206 === 'undefined,undefined,undefined,undefined' && a.kit.length === 0,
    `1 Bell 206 계기판 · 컬렉티브(${a.b206Src})는 읽지 않고(${a.b206}) 둥근 계기 · 숫자창 · 유리 계기 키트는 늘 있다(없는 것 ${a.kit.join(' ') || '0'})`);
  t.ok(a.zip0 === 'undefined' && a.pdf0 === 'undefined' && a.zip1 === 'function', '2 pdf.js · JSZip 은 처음에 없고 쓸 때 읽힌다');
  t.ok(a.vel0 === 'undefined' && a.vel1 === 'function' && a.velCss && a.qr0 === 'undefined' && a.qr1 === 'function',
    `2 바람 입자 · QR 읽기도 쓸 때 읽힌다(바람 ${a.vel0}→${a.vel1} · CSS ${a.velCss} · jsQR ${a.qr0}→${a.qr1})`);
  t.ok(a.sat, '5 바탕 타일은 첫 화면(load) 뒤에 붙는다');
  t.ok(['envFx', 'envPrecip', 'sysSnd', 'q3dAuto'].every(k => a.frames.includes(k)), `6 그림 고리를 한 박자에 모은다 (${a.frames.join(' · ')})`);
  t.eq(a.kick, 'true,1,false,true', '6 본 창 박자가 멈추면 새 창 박자가 한 번 돌리고(본 창 rAF 는 다시 건다) · 막 돈 뒤면 건너뛴다');
  t.ok(a.hideN >= 1, `11 창이 숨으면 쉬는 일(${a.hideN}개 — 소리 등)이 걸려 있다`);
  t.ok(a.ds.join(',') === 'true,false,true,1', `13 같은 값이면 DOM 에 쓰지 않는다 (${a.ds.join(',')})`);

  // 7 · 8 — 멈춘 채 그대로면 PFD 를 초당 5번 · 창이 안 보이면 초당 4번
  const p = await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    S.running = false; uiTouchT = 0;
    const o0 = drawPFD; let n = 0; drawPFD = function () { n++; return o0.apply(this, arguments); };
    try {
      await wait(300); n = 0; await wait(1000); const still = n;
      const pw = document.getElementById('pfd-wrap'), disp = pw.style.display; pw.style.display = 'none';
      await wait(200); n = 0; await wait(1000); const hid = n; pw.style.display = disp;
      return { still, hid };
    } finally { drawPFD = o0; }
  });
  // 아래 한계는 1 — 바쁘면(JOBS=6) 타이머가 늦어 1초에 한두 번밖에 못 돈다(tests/flaky.md). 재는 것은 '20번이 아니다'(위 한계)
  t.ok(p.still >= 1 && p.still <= 8, `8 멈춘 채 그대로면 PFD 를 초당 ${p.still}번만 그린다(전에는 20번)`);
  t.ok(p.hid >= 2 && p.hid <= 6, `7 PFD 창이 안 보이면 초당 ${p.hid}번만 그린다`);

  // 9 — 눈금판 캐시: 두 번째부터는 찍기만 하고, 새로 그린 것과 그림이 같다
  const g = await page.evaluate(() => {
    const mk = () => { const c = document.createElement('canvas'); c.width = 240; c.height = 240; return c; };
    const o = { lo: 0, hi: 100, maj: 20, min: 10, lab: v => String(v), bands: [[0, 70, B206_COL.green], [70, 90, B206_COL.yellow]], redline: [90], title: ['TEST'], val: 42 };
    const draw = c => { const h = c.getContext('2d'); h.setTransform(1.5, 0, 0, 1.5, 3.3, 2.7); b206RoundGauge(h, 70, 70, 60, o); return h.getImageData(0, 0, 240, 240).data; };
    const s0 = gFaceStats(); draw(mk()); const s1 = gFaceStats(); const A = draw(mk()); const s2 = gFaceStats();
    gFaceOff = true; const B = draw(mk()); gFaceOff = false;
    let diff = 0; for (let i = 0; i < A.length; i++) if (Math.abs(A[i] - B[i]) > 24) diff++;
    return { miss: s1.miss - s0.miss, hit: s2.hit - s1.hit, diff, n: A.length };
  });
  t.ok(g.miss === 1 && g.hit === 1, `9 눈금판은 한 번 그리고(새로 ${g.miss}) 다음부터 찍는다(찍음 ${g.hit})`);
  t.ok(g.diff / g.n < 0.01, `9 찍은 그림이 새로 그린 것과 같다(다른 값 ${(100 * g.diff / g.n).toFixed(2)}%)`);

  // 12 — 지형 타일 픽셀 고치기는 일꾼(Web Worker)이 한다 · 결과는 전과 같다(바다 0m · 10m → 7.5m)
  const col = m => { const v = m + 32768; return [v >> 8, v & 255, 0]; };
  const BANDS = [-20, 3, 10, 100];
  await page.route('**/elevation-tiles-prod/terrarium/**', route =>
    route.fulfill({ status: 200, contentType: 'image/png', body: pngOf(256, 256, x => col(BANDS[x >> 6])) }));
  const w = await page.evaluate(async () => {
    tileStoreClear(); const d0 = demWorkerStats().done;
    const buf = await _demTile(12, 3480, 1588);
    const bmp = await createImageBitmap(new Blob([buf]), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
    const ctx = c.getContext('2d'); ctx.drawImage(bmp, 0, 0);
    const at = x => { const d = ctx.getImageData(x, 100, 1, 1).data; return d[0] * 256 + d[1] + d[2] / 256 - 32768; };
    // 활주로가 걸친 타일도 일꾼이 끝까지 고친다(일꾼 안에서 D2R 이 없어 오류로 꺼지던 일 — 그 뒤 모든 타일이 앞 일꾼으로 돌았다)
    const ap = RUNWAYS.find(a => a.rwys && a.rwys.length), r0 = ap.rwys[0], la = (r0.a[0] + r0.b[0]) / 2, lo = (r0.a[1] + r0.b[1]) / 2;
    const n = 1 << RWY_MIN_Z, rx = Math.floor((lo + 180) / 360 * n), rl = la * Math.PI / 180;
    const ry = Math.floor((1 - Math.log(Math.tan(rl) + 1 / Math.cos(rl)) / Math.PI) / 2 * n);
    const d1 = demWorkerStats().done, zn = _demTileZones(RWY_MIN_Z, rx, ry).length;
    await _demTile(RWY_MIN_Z, rx, ry);
    return { done: demWorkerStats().done - d0, on: demWorkerStats().on, v: [at(30), at(90), at(160), at(220)],
             rwy: { zn, done: demWorkerStats().done - d1, on: demWorkerStats().on, off: demWorkerStats().off } };
  });
  await page.unroute('**/elevation-tiles-prod/terrarium/**');
  t.ok(w.done >= 1 && w.on, `12 지형 타일은 일꾼이 고친다 (${w.done}장)`);
  t.eq(w.v.join(','), '0,0,7.5,100', '12 일꾼이 고친 높이가 전과 같다(바다 0 · 잔물결 0 · 10m→7.5 · 땅 100)');
  t.ok(w.rwy.zn > 0 && w.rwy.done === 1 && w.rwy.on && !w.rwy.off, `12 활주로 타일도 일꾼이 고치고 일꾼이 꺼지지 않는다(활주로 ${w.rwy.zn} · 고침 ${w.rwy.done} · 꺼짐 ${w.rwy.off})`);

  // 10 · 14 · 15
  const m = await page.evaluate(async () => {
    const o = {};
    o.touch = map3dTouchDevice(); o.pick = map3dQualityPick; o.extra = Array.isArray(map3dExtraMaps());
    // 14 — 3D 가 안 보이고 아무도 안 쓴 채 3분이 지나면 타일 저장소를 비운다(시간은 흉내)
    _tileStore.sat.set('1/1/1', Promise.resolve(new Blob(['x']))); _tileIdleSince = 0;
    const t0 = Date.now(); _tileLastUse = t0 - 1;
    o.f0 = tileIdleCheck(t0); o.f1 = tileIdleCheck(t0 + 60000); o.f2 = tileIdleCheck(t0 + TILE_IDLE_FREE_MS + 1000);
    o.left = _tileStore.sat.size;
    // 15 — 주소에서 단계/x/y 를 읽고, 저장 지역 · 지금 자리 둘레만 남기고 지운다
    o.keys = [_tileKeyOf('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/12/1588/3480?blankTile=false'),
              _tileKeyOf('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/3480/1588.png'),
              _tileKeyOf('https://a.tile.openstreetmap.org/12/3480/1588.png')];
    const c = await caches.open(TILE_DEM_CACHE);
    const near = _tpXY(S.lat, S.lon, 10), farU = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/10/1/1.png';
    const nearU = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/10/${near.x}/${near.y}.png`;
    await c.put(nearU, new Response('n')); await c.put(farU, new Response('f'));
    const r = await tileCacheTrim();
    o.trim = { removed: r.removed >= 1, near: !!(await c.match(nearU)), far: !!(await c.match(farU)) };
    await c.delete(nearU);
    const info = await tileStorageInfo(); o.info = typeof info.sat === 'number';
    return o;
  });
  t.ok(!m.touch && m.pick === 'mid' && m.extra, `10 검사 브라우저의 데스크톱은 화질 '중' 그대로 · 태블릿 · 사람이 쓰는 PC 는 처음에 자동 화질 (손가락 기기 ${m.touch})`);
  t.ok(!m.f0 && !m.f1 && m.f2 && m.left === 0, `14 3D 가 안 보이고 3분 동안 안 쓰면 타일 저장소를 비운다 (${m.f0} · ${m.f1} · ${m.f2})`);
  t.eq(m.keys.join(' '), 'sat12/3480/1588 dem12/3480/1588 osm12/3480/1588', '15 타일 주소에서 단계 · x · y 를 읽는다(위성은 z/y/x)');
  t.ok(m.trim.removed && m.trim.near && !m.trim.far && m.info, `15 정리 — 지금 자리 둘레는 남기고 먼 타일만 지운다 (가까운 것 ${m.trim.near} · 먼 것 ${m.trim.far})`);

  // 20 — 훈련 세트: 창 배치까지 담고, 누르면 새로 열어 기종 · 배치 · 자리를 맞춘다
  const cap = await page.evaluate(() => {
    localStorage.setItem('splitMode', '2');
    const sc = scnCapture('세트 검사'); const o = { lay: sc.lay.splitMode, ac: sc.ac };
    sc.pos.lat = 35.1795; sc.pos.lon = 129.0756; sc.pos.alt = 1500; sc.pos.hdg = 123; sc.lay = { splitMode: '3' };
    setTimeout(() => scnStartSet(sc), 50);
    return o;
  });
  await page.waitForEvent('load', { timeout: 60000 }).catch(() => {});
  await page.waitForFunction(() => typeof S === 'object' && typeof scnPendingApply === 'function' && Math.abs(S.lat - 35.1795) < 1e-3, null, { timeout: 30000 }).catch(() => {});
  const set = await page.evaluate(() => ({ lat: S.lat, lon: S.lon, hdg: Math.round(S.hdg), split: localStorage.getItem('splitMode'), pend: sessionStorage.getItem('scnPending'),
    guard: window._scnSetApplied === true && _startPicked === true && _startSetPending() }));
  t.ok(cap.lay === '2' && cap.ac === 'aw189', `20 시나리오에 창 배치(splitMode ${cap.lay})와 기종이 담긴다`);
  t.ok(Math.abs(set.lat - 35.1795) < 1e-3 && Math.abs(set.lon - 129.0756) < 1e-3 && set.hdg === 123 && set.split === '3' && set.pend === null,
    `20 세트로 시작 — 새로 열어 창 배치(${set.split}) · 자리 · 기수(${set.hdg}°)를 맞춘다`);
  t.ok(set.guard, '20 세트로 연 뒤에는 출발 공항 자리 잡기 · 고르기 창이 세트의 자리 · 기수를 덮어쓰지 않는다');
}
