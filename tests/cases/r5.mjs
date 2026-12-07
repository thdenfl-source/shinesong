// 지도에서 항공기 끌기(북쪽 위 · 기수 위 모두 끈 쪽으로) · 조이스틱 컬렉티브 동작 · 빛줄기 · MQTT 중계 패킷
import { frames } from '../lib/env.mjs';
export const name = '지도 끌기 · 조이스틱 동작 · 빛줄기';

async function dragAc(page, dx, dy) {
  const b = await page.evaluate(() => { const r = acMarker.getElement().getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.mouse.move(b.x, b.y); await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(b.x + dx * i / 8, b.y + dy * i / 8);
  await page.mouse.up(); await frames(page, 2);   // (27 — 끌기가 끝난 뒤 그림 박자)
}

export async function run(page, t) {
  // ── 지도 끌기 ──
  await page.evaluate(() => { selectPanel('right', 'map', true); if (S.running) toggleSim(); if (followMode) toggleFollow(); if (mapHdgUp) toggleMapOrient(); S.hdg = 90; S.lat = 37.3; S.lon = 126.6; leafMap.setView([S.lat, S.lon], 12, { animate: false }); updateAcOnMap(); });
  await frames(page, 3);
  const p0 = await page.evaluate(() => ({ lat: S.lat, lon: S.lon }));
  await dragAc(page, 80, 0);
  const pN = await page.evaluate(() => ({ lat: S.lat, lon: S.lon }));
  t.ok(pN.lon - p0.lon > 0.001 && Math.abs(pN.lat - p0.lat) < (pN.lon - p0.lon) * 0.2, `북쪽 위 — 오른쪽으로 끌면 동쪽으로 (경도 +${(pN.lon - p0.lon).toFixed(4)})`);
  await page.evaluate(() => { toggleMapOrient(); S.hdg = 90; updateAcOnMap(); });
  await page.waitForTimeout(400);
  const p1 = await page.evaluate(() => ({ lat: S.lat, lon: S.lon }));
  await dragAc(page, 80, 0);                                  // 기수(동쪽)가 위 — 화면 오른쪽은 남쪽
  const pH = await page.evaluate(() => ({ lat: S.lat, lon: S.lon, up: mapHdgUp }));
  t.ok(pH.up && p1.lat - pH.lat > 0.0008 && Math.abs(pH.lon - p1.lon) < (p1.lat - pH.lat) * 0.35,
    `기수 위(HDG 090) — 오른쪽으로 끌면 화면 오른쪽(남쪽)으로 (위도 −${(p1.lat - pH.lat).toFixed(4)} · 경도 ${(pH.lon - p1.lon).toFixed(4)})`);
  await page.evaluate(() => { if (mapHdgUp) toggleMapOrient(); });

  // ── 보강: 조이스틱 컬렉티브 동작 · 큰 창 바깥 닫기 · 빛줄기 · 오프라인 확인 ──
  const X = await page.evaluate(async () => {
    const o = {};
    o.joy = ['kgCollUp', 'kgSrchLt', 'kgSrchL', 'kgLdgExt', 'kgApCut', 'kgOei'].every(id => JOY_ACTIONS.some(a => a.id === id));
    kgLt.srch = false; JOY_ACTIONS.find(a => a.id === 'kgSrchLt').run(); o.joySrch = kgLt.srch; kgSrchSet(false);
    // 빛줄기 — 원뿔을 그린다(1인칭 · 밖에서)
    const cv = document.createElement('canvas'); cv.width = 300; cv.height = 200; const g = cv.getContext('2d');
    let n = 0; const f0 = g.fill.bind(g); g.fill = (...a) => { n++; return f0(...a); };
    const fakeM = { project: ([lo, la]) => ({ x: 150 + (lo - S.lon) * 1e4, y: 100 - (la - S.lat) * 1e4 }), getPitch: () => 60 };
    envBeamCone(g, { width: 300, height: 200 }, fakeM, { x: 150, y: 150 }, 20, { k: 1 }, true);
    envBeamCone(g, { width: 300, height: 200 }, fakeM, { x: 150, y: 150 }, 20, { k: 1 }, false);
    o.cone = n >= 3;
    o.off = await offlineCheck(); o.off = typeof o.off.total === 'number' && Array.isArray(o.off.missing);
    return o;
  });
  t.ok(X.joy && X.joySrch, '조이스틱 — 컬렉티브 · 사이클릭 동작(COLL TRIM · SRCH LT · SRCH CTR · LDG LT · AP CUT · OEI) 배정 · SRCH LT 가 켜진다');
  t.ok(X.cone && X.off, '서치라이트 · 착륙등 빛줄기(원뿔)를 그린다 · 오프라인 준비 확인');
  await page.evaluate(() => { S.spd = 0; S.alt = 300; cockpitStart(); });
  // 조종석(3D 지도)이 서는 데 부하에 따라 15초를 넘길 때가 있었다 — 조종석이 선 뒤 작은 조종간(0.1초마다 붙인다)을 기다린다
  await page.waitForFunction(() => !!document.getElementById('sim-ckpit'), null, { timeout: 45000 });
  await page.waitForFunction(() => !!document.getElementById('kg-mini-coll'), null, { timeout: 15000 });
  const popIs = v => page.waitForFunction(v => { const p = document.getElementById('kg-pop'); return !!p && getComputedStyle(p).display === v; }, v, { timeout: 5000 }).catch(() => {});
  await page.evaluate(() => kgPop('coll')); await popIs('flex');
  const before = await page.evaluate(() => getComputedStyle(document.getElementById('kg-pop')).display);
  await page.mouse.click(30, 300); await popIs('none');
  const after = await page.evaluate(() => { const v = getComputedStyle(document.getElementById('kg-pop')).display; cockpitExit(); if (S.running) toggleSim(); if (typeof simModeOn !== 'undefined' && simModeOn) toggleSimMode(false); return v; });
  t.ok(before === 'flex' && after === 'none', '컬렉티브 · 사이클릭 큰 창 — 바깥을 누르면 닫힌다');
  await page.waitForTimeout(300);

  // MQTT 패킷 — 보낸 것을 다시 풀면 같은 방 · 같은 글
  const MQ = await page.evaluate(() => { const pk = _mq.publish('shinesong/abc/m2i', '가나다 xyz'); const st = { buf: new Uint8Array([...pk, ..._mq.publish('t2', 'b')]) }; const ps = _mq.parse(st);
    return ps.length === 2 && ps[0].topic === 'shinesong/abc/m2i' && ps[0].text === '가나다 xyz' && ps[1].text === 'b' && st.buf.length === 0 && _mq.connect('x')[0] === 0x10 && _mq.subscribe('a')[0] === 0x82; });
  t.ok(MQ, 'MQTT 중계 패킷 — CONNECT · SUBSCRIBE · PUBLISH 를 만들고 이어 붙은 패킷도 나눠 읽는다');
  // 교관 화면 · 기기 잇기는 없앴다 — 예전 짝 정보를 지우는지
  t.ok(await page.evaluate(() => typeof openIos === 'undefined' && typeof rtcRequest === 'undefined' && typeof IOS_MODE === 'undefined' && !document.getElementById('map-ios-btn') && localStorage.getItem('rtcPair') === null),
    '교관 화면 · 기기 잇기 · 보조 계기판은 없다(편대 방 중계 · QR 만 남는다)');
  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
