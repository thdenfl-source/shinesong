// 흰수리 전탐석(37-mission.js) — 기종 고르기 · EO/IR 터릿(시선 · 줌 · AVT · LRF · SLEW) · SAR 레이더(표적 · 지정) · 서치라이트 연동 · HCU
export const name = '흰수리 전탐석 — EO/IR · 레이더 · 서치라이트';

export async function run(page, t) {
  t.ok(await page.evaluate(() => !document.querySelector('.gate-ac-btn[data-ac="kuhm"]') && !document.getElementById('gate-mode-loft')),
    '시작 화면 — 기종 · 화면 고르기에 전탐석 · LOFT 가 없다(흰수리 창 위 탭 Vendor 로)');
  // 흰수리 — Vendor 창을 열지 않았으면(아무도 EO/IR 영상을 보지 않으면) 3D 지도를 만들지 않는다(페이지가 뜨자마자 만들어 CI 가 느려졌다)
  const idle = await page.evaluate(async () => { await new Promise(r => setTimeout(r, 400)); return { map: _eoMap, need: _eoNeed(), hw: msnHoistWant(), t: Math.round(performance.now()) }; });
  t.ok(idle.map === null && !idle.need && !idle.hw, `흰수리 조종석 — 보는 곳이 없으면 EO/IR · 호이스트 지도를 만들지 않는다(${idle.t}ms)`);
  // ── Vendor — 창 위 탭(가운데 · 우측 · 아래)에 있고, 고르면 그 창에 전탐석이 뜬다 · 다른 탭을 고르면 닫힌다 ──
  const V = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)), o = {};
    o.tabs = ['mid-tabs', 'page-tabs', 'bot-tabs'].map(id => !!document.querySelector('#' + id + ' [data-sel="msn"]')).join(',');
    o.tabTxt = (document.querySelector('#page-tabs [data-sel="msn"]') || {}).textContent;
    o.tabVis = getComputedStyle(document.querySelector('#page-tabs [data-sel="msn"]')).display !== 'none';
    document.querySelector('#page-tabs [data-sel="msn"]').click(); await w(400);
    const R = document.getElementById('msn-root'), W = document.getElementById('msn-wrap');
    o.inWrap = !!R && W.contains(R) && document.getElementById('right-panel').contains(W) && R.classList.contains('on') && msnOpen && msnInPanel();
    const rb = R.getBoundingClientRect(), pb = document.getElementById('right-panel').getBoundingClientRect();
    o.fit = rb.width > 100 && rb.left >= pb.left - 1 && rb.right <= pb.right + 1;
    o.pfd = !document.getElementById('pfd-wrap').classList.contains('page-hidden');
    o.close = getComputedStyle(R.querySelector('[data-mact="close"]')).display === 'none';
    document.querySelector('#page-tabs [data-sel="map"]').click(); await w(400);
    o.off = !msnOpen && !msnInPanel() && R.parentElement === document.body && !R.classList.contains('on');
    return o;
  });
  t.ok(V.tabs === 'true,true,true' && V.tabTxt === 'Vendor' && V.tabVis, `창 위 탭 Vendor — 가운데 · 우측 · 아래 창 (${V.tabs} · ${V.tabTxt})`);
  t.ok(V.inWrap && V.fit && V.pfd && V.close, `Vendor 를 누르면 그 창(우측)에 전탐석 — PFD 와 나란히 (${JSON.stringify(V)})`);
  t.ok(V.off, 'MAP 탭으로 바꾸면 전탐석이 닫힌다');
  // (아래 묶음은 전탐석을 화면 가득 띄워 본다)
  await page.evaluate(() => msnShow(true));
  // ── 전원 — 하부 콘솔 MPP DMM → 녹화기 POWER(3초 시동) → 표시기 화면 전체 ──
  const P = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)), o = {};
    const dark = () => document.querySelector('#msn-root .msn-scr').classList.contains('dark');
    const msg = () => document.querySelector('#msn-root [data-m="nopwr"]').textContent;
    // 안내 글 · 어두움은 그리기 박자(0.3초마다 · msnStep)가 고친다 — 고정 대기 대신 바뀔 때까지(바쁘면 박자가 늦다 · tests/flaky.md)
    const until = async (f, ms = 8000) => { const t0 = performance.now(); while (!f() && performance.now() - t0 < ms) await w(50); };   // 바쁘면 박자가 몇 초 쉰다(CPU_SLOW=4)
    dvr.pwr = false; dvr.rec = false; ovhdSet('mpp2', 'OUT'); await until(() => dark() && /DMM/.test(msg()));
    o.off = [dark(), /DMM/.test(msg())];
    dvrPress('power'); o.refused = !dvr.pwr;
    ovhdSet('mpp2', 'IN'); await until(() => /녹화기/.test(msg())); o.needDvr = [dark(), /녹화기/.test(msg())];
    // 시동 중 안내 — 바쁘면 그리기 박자가 3초를 한 번에 건너뛰어 '시동'을 못 본 채 켜진 일이 있다 — 보는 동안은 시동을 붙잡아 둔다
    dvrPress('power'); o.bootS = dvr.boot === DVR_BOOT_S; dvr.boot = 60; await until(() => /시동/.test(msg())); o.boot = [dvr.pwr, dark(), /시동/.test(msg())];
    dvr.boot = 0.01; await until(() => !dark()); o.on = [dark(), msnScreenOn()];
    ovhdSet('mpp2', 'OUT'); await until(() => !dvr.pwr && dark()); o.cut = [dvr.pwr, dark()];
    ovhdSet('mpp2', 'IN'); dvrPress('power'); dvr.boot = 0; await until(() => msnScreenOn() && !dark());   // 아래 검사는 화면이 켜진 채로
    o.ready = msnScreenOn();
    return o;
  });
  t.ok(P.off.join() === 'true,true' && P.refused && P.needDvr.join() === 'true,true', `전원 — DMM 이 꺼져 있으면 화면이 까맣고 녹화기 POWER 도 들어가지 않는다 · DMM ON 이면 녹화기 POWER 를 누르라고 (${JSON.stringify(P)})`);
  t.ok(P.boot.join() === 'true,true,true' && P.bootS && P.on.join() === 'false,true' && P.cut.join() === 'false,true' && P.ready,
    '녹화기 POWER → 3초 시동 뒤 표시기 화면 전체가 들어오고, DMM 을 끄면 녹화기 · 화면이 함께 꺼진다');
  const a0 = await page.evaluate(() => ({ kuhm: !acExact('kuhm'), fam: acIs('aw189'), sys: acScrOk('sysp'), hcu: document.querySelectorAll('#msn-root [data-hcu]').length,
    top: [...document.querySelectorAll('#msn-root .hcu-key')].map(b => b.textContent).join(','), joy: !!JOY_ACT_BY_ID.hcuAvt && !!JOY_ACT_BY_ID.hcuLrf }));
  t.ok(a0.kuhm && a0.fam && a0.sys, '전탐석은 흰수리 갈래 — 흰수리 계통(SYSTEM 등)을 그대로 쓴다');
  t.eq(a0.top, 'MENU,LASER,GEOFOCUS,MAP,2X,IRGATE,STOW,AUX,LRF,TX,CTRLAUTH,POL,IRCAL,SCENE', 'HCU 상부 버튼 14개(교범 그림 차례)');
  t.ok(a0.hcu >= 14 + 8 * 2 + 4 + 2 + 1, `HCU 면판 스위치 · 버튼 (${a0.hcu}개) · 조이스틱 배정 동작(AVT · LRF …)`);
  t.eq(await page.evaluate(() => `${rdr.cmd},${RDR_CMD_NM[rdr.cmd]},${rdrCkptOk()},${rdrCabinOk()}`), 'SHARED,INTRLV,true,true', '레이더 제어 권한은 처음 SHARED(함께 · 흰수리 글자 INTRLV) — 조종석 · 전탐석 모두 다룬다(기종 공통)');

  const r = await page.evaluate(() => {
    const o = {};
    if (S.running) toggleSim();
    S.lat = 34.60; S.lon = 128.90; S.hdg = 0; S.alt = 1500; S.spd = 0;
    // ── 시선 — 1500ft 에서 −10° 로 보면 약 2.6km 앞 바다 ──
    eo.pwr = true; eo.mode = 'MAN'; eo.az = 0; eo.el = -10; eo.aid = false;
    const p = eoLosPoint(); o.los = p && p.rng; o.losN = p && distance(S.lat, S.lon, p.lat, p.lon) * 1852;
    o.sky = eoLosPoint(0, 5) === null;
    // ── 센서 · 줌 ──
    hcuPress('vic:up', true); hcuPress('vic:up', false); o.s1 = eo.sensor;
    hcuPress('vic:up', true); hcuPress('vic:up', false); o.s2 = eo.sensor;
    hcuPress('pol', true); hcuPress('pol', false); o.pol = eo.pol;
    hcuPress('vic:up', true); hcuPress('vic:up', false); o.s3 = eo.sensor;
    const f0 = eoFov(); hcuPress('zoom:up', true); eo.holdT['zoom:up'] = performance.now() - 50; eoStep(1); hcuPress('zoom:up', false); o.zoom = [f0, eoFov()];
    hcuPress('ez', true); hcuPress('ez', false); o.ez = eo.ez; eo.ez = 1; eo.fovW = 30;
    // ── 선박 표적을 북쪽 1.5NM 에 놓고 레이더 → EO/IR SLEW → AVT 잠금 → LRF ──
    msnVslClear(); msnSpawn(1, { brg: 0, nm: 1.5, spd: 0, hdg: 90, type: '어선', anywhere: true });
    const v = msnVsl[0];
    rdr.cmd = 'CABIN'; rdr.warm = 0; rdr.tx = true; rdr.rng = 10; rdr.paint = {}; rdr.trkNo = {}; rdr.az = -5; rdr.dir = 1;
    for (let i = 0; i < 60; i++) rdrStep(0.05);
    o.paint = !!rdr.paint[v.id];
    const pk = rdrPickRB(0, 1.5); o.pick = pk;
    o.slave = rdrSlaveEo() && eo.mode === 'SLEW';
    for (let i = 0; i < 60; i++) eoStep(0.05);
    const ang = eoAngTo(v.lat, v.lon, 0); o.aim = [eo.az - ang.az, eo.el - ang.el].map(x => Math.abs(x));
    hcuPress('avt', true); hcuPress('avt', false); o.acq = eo.mode + ' ' + eo.trk;
    hcuPress('avt', true); hcuPress('avt', false); o.lock = eo.trk + ' ' + (eo.lock && eo.lock.id);
    // 기체가 동쪽으로 옮겨도 시선은 그 배를 따라간다
    S.lon += 0.01; for (let i = 0; i < 40; i++) eoStep(0.05);
    const a2 = eoAngTo(v.lat, v.lon, 0); o.follow = Math.abs(normAS(eo.az - a2.az)) < 0.3 && Math.abs(eo.el - a2.el) < 0.3; o.azNow = eo.az;
    hcuPress('lrf', true); hcuPress('lrf', false); for (let i = 0; i < 10; i++) eoStep(0.05);
    o.lrf = [eo.lrf.st, eo.lrf.rng, a2.rng];
    // ── 탐조등 AUTO(EO/IR 연동 SLASS) — 한계 안의 시선(방위 −40° · 고각 −30°)을 따라간다 ──
    Object.assign(hsl, { pwr: true, stowed: false, mv: null, az: 0, el: -45, lamp: false, lit: false });
    eo.mode = 'MAN'; eo.lock = null; eo.trk = 'IDLE'; eo.aid = false; eo.az = -40; eo.el = -30; srchMode('EO'); for (let i = 0; i < 120; i++) srchStep(0.05);
    o.srch = { az: hsl.az - eo.az, el: hsl.el - eo.el, lim: srch.lim };
    eo.az = 0; eo.el = -5; for (let i = 0; i < 40; i++) srchStep(0.05); o.srchLim = srch.lim && hsl.el === -20;   // 시선이 한계 밖(−5°) — −20° 에 멈추고 LIMIT
    srchMode('MAN');
    // ── FWD · STOW · 메뉴(LASER ARM) ──
    hcuPress('slew:dn', true); hcuPress('slew:dn', false); for (let i = 0; i < 80; i++) eoStep(0.05); o.fwd = [eo.mode, +eo.az.toFixed(1), +eo.el.toFixed(1)];
    hcuPress('menu', true); hcuPress('menu', false); hcuPress('sens:up', true); hcuPress('sens:up', false); o.arm = eo.laserArm;
    hcuPress('laser', true); o.fire = eo.laserFire; hcuPress('laser', false); hcuPress('menu', true); hcuPress('menu', false);
    o.lamps = ['on', 'armed'].map(n => document.querySelector(`[data-lamp="${n}"]`).className).join('|');
    return o;
  });
  t.ok(Math.abs(r.los - 457.2 / Math.sin(10 * Math.PI / 180)) < 60 && r.sky, `시선 — 1500ft · −10° 면 ${Math.round(r.los)}m 앞 바다(계산 2633m) · 수평선 위는 없음`);
  t.eq([r.s1, r.s2, r.pol, r.s3].join(','), 'EON,IR,BLK,EOW', 'VIC — EOW → EON → IR → EOW · POL 백상 → 흑상');
  t.ok(r.zoom[1] < r.zoom[0] * 0.7 && r.ez === 1.5, `ZOOM ▲ 누르는 동안 좁아진다 (${r.zoom[0]}° → ${r.zoom[1].toFixed(1)}°) · 2X 전자 줌 1.5X`);
  t.ok(r.paint && /^V/.test(r.pick || ''), `레이더 — 선박을 그리고 누르면 지정 (${r.pick})`);
  t.ok(r.slave && r.aim[0] < 0.5 && r.aim[1] < 0.5, `레이더 표적 → EO/IR SLEW (어긋남 ${r.aim.map(x => x.toFixed(2)).join(' · ')}°)`);
  t.eq(r.acq, 'AVT ACQ', 'AVT 한 번 — 게이트(INIT ACQN)');
  t.ok(/^LOCKED V/.test(r.lock), `AVT 두 번 — 게이트 안의 배에 잠금 (${r.lock})`);
  t.ok(r.follow && r.azNow < -1, `기체가 옮겨도 잠근 배를 따라간다 (방위 ${r.azNow.toFixed(1)}°)`);
  t.ok(r.lrf[0] === 'VALID' && Math.abs(r.lrf[1] - r.lrf[2]) < 30, `LRF — ${r.lrf[0]} ${Math.round(r.lrf[1])}m (실제 ${Math.round(r.lrf[2])}m)`);
  t.ok(Math.abs(r.srch.az) < 0.5 && Math.abs(r.srch.el) < 0.5 && !r.srch.lim && r.srchLim, `탐조등 AUTO(SLASS) — EO/IR 시선을 따라가고(어긋남 ${r.srch.az.toFixed(2)} · ${r.srch.el.toFixed(2)}°) 구동 한계(−20°) 밖이면 LIMIT`);
  t.ok(r.fwd[0] === 'FWD' && r.fwd[1] === 0 && r.fwd[2] === -5, `FWD — 전방 (${r.fwd.join(' ')})`);
  t.ok(r.arm && r.fire && /hcu-lamp g/.test(r.lamps) && /hcu-lamp a/.test(r.lamps), `MENU → LASER ARM · LASER 조사 · 표시등 ON(녹) · ARMED(황) (${r.lamps})`);

  // ── 화면 — EO/IR 영상(3D 지도) · 오버레이 · 레이더 ──
  const v = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms));
    eo.mode = 'MAN'; eo.az = 0; eo.el = -8; rdr.tx = true;
    await w(1500);
    const lit = (sel, wht) => { const c = document.querySelector(sel); if (!c || !c.width) return 0; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += (wht ? 4 : 64)) if (wht ? (d[i] > 225 && d[i + 1] > 225 && d[i + 2] > 225) : (d[i + 1] > 150 && d[i] < 120)) n++; return n; };
    const o = { map: !!_eoMap && !!document.querySelector('#msn-root .eo-vid .eo-map'), hud: lit('#msn-root .eo-hud', true), rdr: lit('#msn-root .msn-rdr canvas'), filt: document.querySelector('#msn-root .eo-vid').style.filter };
    eo.sensor = 'IR'; eo.pol = 'BLK';
    const vf = () => document.querySelector('#msn-root .eo-vid').style.filter;   // 화면 박자(msnRender)가 필터를 바꾼다 — 바쁘면 150ms 보다 늦다
    for (let i = 0; i < 50 && !/invert/.test(vf()); i++) await w(100);           // 바뀔 때까지(5초 안)
    o.ir = vf();
    eo.sensor = 'EOW'; eo.pol = 'WHT';
    // ── 조종석 SYSTEM 창 Video(EO/IR) — 전탐석 영상 · 오버레이가 그대로 ──
    const keep = { ch: videoCfg.ch, lay: sysLayout, pg: sysPage };
    videoCfg.ch = 'EO/IR'; sysLayout = 'FULL';
    let calls = 0; const real = window.eoirVideoDrawTo; window.eoirVideoDrawTo = (...a) => { calls++; return real(...a); };
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 548;
    eo.mode = 'MAN'; eo.az = 30; eo.el = -6; eoStep(0.05);
    sysDrawTo(cv, 'asys_video');
    const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let wht = 0; for (let i = 0; i < d.length; i += 32) if (d[i] > 225 && d[i + 1] > 225 && d[i + 2] > 225) wht++;
    o.ck = { calls, wht };
    sysLayout = 'HALF'; sysHalf.L = 'asys_video'; calls = 0; sysDrawTo(cv, 'asys_video'); o.ck.half = calls;
    window.eoirVideoDrawTo = real; videoCfg.ch = keep.ch; sysLayout = keep.lay; sysPage = keep.pg; sysHalf.L = 'asys_hocas';
    o.dms = eoDms(37.52361, 'NS'); o.zs = eoZoomStep();
    msnShow(false); o.closed = !document.getElementById('msn-root').classList.contains('on') && !(document.querySelector('#msn-root .eo-map'));
    msnShow(true);
    return o;
  });
  t.ok(v.ck.calls === 1 && v.ck.wht > 100 && v.ck.half === 1, `조종석 SYSTEM 창 Video(EO/IR) — 전탐석 영상 · 오버레이를 그린다(흰 글씨 ${v.ck.wht}점 · FULL · HALF 모두)`);
  t.eq(v.dms + ' ' + v.zs, '37:31:25N 1', '오버레이 위경도는 도:분:초(37:31:25N) · 넓은 화각은 줌 단계 1');
  t.ok(v.map && v.hud > 50 && v.rdr > 20, `EO/IR 영상(3D 지도) · 오버레이(${v.hud}) · 레이더 화면(${v.rdr})을 그린다`);
  t.ok(/grayscale/.test(v.ir) && /invert/.test(v.ir) && !/invert/.test(v.filt), `IR 흑상(BLK) — 회색조 · 반전 (${v.ir} · 앞 ${v.filt})`);
  t.ok(v.closed, '"조종석 보기" — 전탐석을 닫으면 EO/IR 지도는 화면 밖으로(조종석 SYSTEM 창이 계속 쓴다)');
  // ── EO/IR 카메라 높이 — 표고가 있는 땅에 내려앉아 있어도 땅속에 들지 않는다 ──
  //   (종전: 지형 타일이 오기 전(0) · 지형을 얹기 전(null)에는 해수면 · 과장하지 않은 땅에 카메라를 두어 땅속에 들어가
  //    조종석 모니터 · 전탐석 영상이 회색(하늘 · 안개만)이었고, 땅속에서는 발밑 타일을 부르지도 않아 그대로였다)
  const G = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms)), k0 = { lat: S.lat, lon: S.lon, alt: S.alt, mode: eo.mode, az: eo.az, el: eo.el };
    S.lat = 37.45; S.lon = 127.0;                                   // 서울 남쪽 언덕(표고 30m 남짓)
    for (let i = 0; i < 40 && !(_mGndFt(S.lat, S.lon) > 10); i++) await w(200);
    S.alt = _mGndFt(S.lat, S.lon);                                  // 땅에 내려앉아 있다
    const phys = _mGndFt(S.lat, S.lon) * 0.3048, floor = phys * MAP3D_EXAG, fake = r => ({ queryTerrainElevation: () => r });
    const o = { phys: +phys.toFixed(1), floor: +floor.toFixed(1), a0: +eoCamAlt(fake(0)).toFixed(1), aN: +eoCamAlt(fake(null)).toFixed(1), aHi: +(eoCamAlt(fake(floor + 10)) - floor).toFixed(1) };
    // 최적화 1 — 3D 지도에 무엇을 땅 위에 놓는 곳(주기 기체 · 교통 · 외부 카메라 · 요구조자 · 함정 · SIM 시야)이 함께 쓰는 map3dGroundM
    o.g = [fake(0), fake(null), fake(floor + 10), null].map(m => +map3dGroundM(m, S.lat, S.lon).toFixed(1));
    o.gSea = +map3dGroundM(fake(0), 37.3, 126.3).toFixed(1);       // 바다(서해) — 0 은 그대로 0
    Object.assign(eo, { pwr: true, mode: 'MAN', az: -30, el: -15 });
    // 그려진 땅(지형 타일)이 올 때까지 — 바쁘면(JOBS=4) 세 번 그리고도 타일이 아직 없어 'null' 로 실패했다(tests/flaky.md)
    const m = _eoMap, gq = () => { try { const g = m.queryTerrainElevation([S.lon, S.lat]); return Number.isFinite(g) ? g : null; } catch (e) { return null; } };
    for (const t0 = performance.now(); performance.now() - t0 < 20000;) { _eoWantT = performance.now(); _eoCamera(); await __mapsIdle(4000); if (gq() !== null) break; await w(250); }
    _eoWantT = performance.now(); _eoCamera(); await w(50);
    const gnd = gq();
    o.cam = m ? +m.transform.getCameraAltitude().toFixed(1) : null; o.gnd = Number.isFinite(gnd) ? +gnd.toFixed(1) : null;
    S.lat = k0.lat; S.lon = k0.lon; S.alt = k0.alt; Object.assign(eo, { mode: k0.mode, az: k0.az, el: k0.el });
    return o;
  });
  t.ok(G.phys > 10 && G.a0 >= G.floor + 0.5 && G.aN >= G.floor + 0.5 && Math.abs(G.aHi - 10.8) < 0.05,
    `EO/IR 카메라 — 지형 타일 전(0) · 지형 전(null)에도 그려진 땅(실제 ${G.phys}m × 과장 = ${G.floor}m) 위(${G.a0} · ${G.aN}m) · 그려진 땅이 더 높으면 그 위(+${G.aHi}m)`);
  t.ok(G.g[0] === G.floor && G.g[1] === G.floor && Math.abs(G.g[2] - G.floor - 10) < 0.05 && G.g[3] === G.floor && G.gSea === 0,
    `map3dGroundM — 타일 전(0) · 지형 전(null) · 지도 없음은 실제 땅 × 과장(${G.g.join(' · ')}m) · 바다는 0(${G.gSea})`);
  t.ok(G.cam !== null && G.gnd !== null && G.cam >= G.gnd + 0.5 && G.cam >= G.floor + 0.5,
    `땅에 내려앉은 채 시선을 돌려도 EO/IR 카메라는 땅 위(카메라 ${G.cam}m · 그려진 땅 ${G.gnd}m)`);
  // ── 전탐석 표시기 — 4분할 · 2분할 · 한 화면 · 칸 차례 ──
  const D = await page.evaluate(async () => {
    const w = ms => new Promise(res => setTimeout(res, ms));
    const vis = () => ['map', 'hoist', 'rdr', 'eo'].filter(k => getComputedStyle(document.querySelector('#msn-root .c-' + k)).display !== 'none').join(',');
    const pos = k => { const r = document.querySelector('#msn-root .c-' + k).getBoundingClientRect(); return [r.left, r.top]; };
    const o = {};
    dispKey('multi'); await w(50); o.quad = vis();
    const pm = pos('map'), ph = pos('hoist'), pr = pos('rdr'), pe = pos('eo');
    o.quadPos = pm[0] < ph[0] && pm[1] < pr[1] && pe[0] > pr[0] && pe[1] > ph[1];   // 왼쪽 위 지도 · 오른쪽 위 호이스트 · 왼쪽 아래 레이더 · 오른쪽 아래 EO/IR
    dispKey('split'); await w(50); o.split = vis(); dispKey('ch'); await w(50); o.split2 = vis();
    dispKey('v2'); await w(50); o.one = vis(); dispKey('ch'); await w(50); o.one2 = vis(); dispKey('navi'); await w(50); o.navi = vis();
    dispKey('multi'); rdr.tx = true; await w(1200); await __mapsIdle(4000); await w(200);
    const px = sel => { const c = document.querySelector(sel); if (!c || !c.width) return 0; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 64) if (d[i + 3] > 0 && (d[i] > 150 || d[i + 1] > 150)) n++; return n; };
    for (let i = 0; i < 40 && !msnHoistWant(); i++) await w(100);   // 바쁘면 호이스트 칸을 다시 그리는 박자가 늦다 — 다시 그릴 때까지(4초 안)
    o.mapOv = px('#msn-root .nv-ov'); o.nvMap = !!_nvMap; o.hoistWant = msnHoistWant();
    o.labels = [...document.querySelectorAll('#msn-root .msn-chl')].map(e => e.textContent).join('|');
    // ── 탐색등 조작기(HSL-1600) ──
    srchMode('MAN'); Object.assign(hsl, { pwr: true, stowed: true, mv: null, az: 0, el: -90, lamp: false, lit: false, cool: 0, fault: false, ir: false, focus: 8 });
    slcPress('lamp', true); slcPress('lamp', false); o.lampStowed = hsl.lamp;                         // STOW 면 켜지지 않는다
    slcPress('init', true); slcPress('init', false); hslStep(HSL.initS + 0.1); o.init = [hsl.stowed, hsl.el];
    slcPress('lamp', true); slcPress('lamp', false); hslStep(2); o.ign = hsl.lit; hslStep(3.5); o.lit = hsl.lit;
    o.beam = hslBeam(); hsl.ir = true; o.irBare = hslBeam(); hsl.ir = false;
    slcPress('manauto', true); slcPress('manauto', false); o.auto = srch.mode;
    slcPress('manauto', true); slcPress('manauto', false);
    slc.joy.x = -1; slc.joy.y = 1; const az0 = hsl.az, el0 = hsl.el; slcStep(1); slc.joy.x = 0; slc.joy.y = 0; o.slew = [hsl.az - az0, hsl.el - el0];
    slc.joy.x = 1; for (let i = 0; i < 20; i++) slcStep(1); slc.joy.x = 0; o.azMax = hsl.az;
    hsl.focus = 4; const nb = hslBeam(); hsl.focus = 13; const wb = hslBeam(); o.focus = [nb.wide < wb.wide, nb.k > wb.k]; hsl.focus = 8;
    // EO/IR 영상에 탐조등 빛 무리가 보인다(밤 · 주간 카메라) — 열상(IR)에는 안 보인다
    { const alt0 = S.alt, tod0 = env.tod, sen0 = eo.sensor, az0 = eo.az, el0 = eo.el, mode0 = eo.mode;
      S.alt = _mGndFt(S.lat, S.lon) + 800; envSet({ tod: 'NIGHT' }); Object.assign(eo, { pwr: true, mode: 'MAN', sensor: 'EOW', az: -30, el: -35 }); hsl.az = -30; hsl.el = -35;
      _eoWantT = performance.now(); _eoCamera(); await w(400); _eoWantT = performance.now(); _eoCamera(); await __mapsIdle(4000);   // (보는 이가 있다고 — 아무도 안 보면 5초 뒤 EO/IR 지도를 거둔다)
      _eoWantT = performance.now();
      const cv = document.createElement('canvas'); cv.width = 400; cv.height = 300;
      const lum = () => { const g = cv.getContext('2d'); g.clearRect(0, 0, 400, 300); eoirVideoDrawTo(g, 0, 0, 400, 300); const d = g.getImageData(0, 0, 400, 300).data; let t = 0; for (let i = 0; i < d.length; i += 4) t += d[i] + d[i + 1] + d[i + 2]; return t / (d.length / 4) / 3; };
      o.eoSpot = eoBeamSpots().length;
      // 켬 · 끔을 잰 사이에 EO 지도 타일이 더 와서 화면이 밝아지면 켬이 더 어둡게 재였다(여러 검사를 함께 돌릴 때) —
      // 끔 · 켬 · 끔을 잇달아 재 두 끔이 같을 때(지도가 멈춘 때) 견준다. 아니면 지도가 다 그려지기를 기다려 다시(최대 6번)
      let on = 0, off = 0;
      for (let k = 0; k < 6; k++) {
        hsl.lit = false; const a = lum(); hsl.lit = true; on = lum(); hsl.lit = false; const b = lum(); hsl.lit = true; off = Math.max(a, b);
        if (Math.abs(a - b) < 0.3 && on > off + 4) break;
        _eoWantT = performance.now(); await __mapsIdle(4000); await w(300);
      }
      o.eoLum = [+on.toFixed(1), +off.toFixed(1)];
      eo.sensor = 'IR'; o.eoSpotIr = eoBeamSpots().length;
      Object.assign(eo, { sensor: sen0, az: az0, el: el0, mode: mode0 }); envSet({ tod: tod0 }); S.alt = alt0; }
    slcRender(); o.lm = [...document.querySelectorAll('#msn-root [data-sll].on')].map(e => e.dataset.sll).join(',');
    slcPress('lamp', true); slcPress('lamp', false); o.cool = [hsl.lit, Math.round(hsl.cool)];
    hslPwrSet(false); o.fault = hsl.fault; hslPwrSet(true); hsl.fault = false; hsl.cool = 0;
    slcPress('init', true); slcPress('init', false); o.stowMv = hsl.mv && hsl.mv.to; hslStep(25.1); o.stow = [hsl.stowed, hsl.az, hsl.el];
    // ── 녹화기(DVR) — 자리 · POWER · REC 표시등 ──
    const box = sel => document.querySelector('#msn-root ' + sel).getBoundingClientRect();
    const bE = box('.msn-eohcu'), bD = box('.dvr'), bC = box('.cln'), bS = box('.slc');
    o.dvrPos = bE.bottom <= bD.top + 2 && bD.bottom <= bC.top + 2 && bS.left >= bE.right - 2;
    o.slcH = Math.round(bS.height); o.colAH = Math.round(bC.bottom - bE.top);
    dvr.pwr = false; dvr.rec = false; dvrPress('rec'); o.dvrOff = dvr.rec; dvrPress('power'); dvrPress('rec'); o.dvrBoot = !dvr.rec && dvr.boot > 0; dvr.boot = 0; dvrPress('rec'); dvrRender(); o.dvr = [dvr.pwr, dvr.rec, document.querySelector('[data-dvl="pwr"]').className]; dvrPress('rec'); dvrPress('power');
    // ── 탐색레이더 조작기(VCCP · Seaspray 5000E) ──
    S.hdg = 0; rdr.menu = null; rdr.rng = 20;
    rdr.cmd = 'CKPT'; clnPress('rot:1', true); o.ckpt = rdr.rng === 20;                     // 조종실이 쥐고 있으면 듣지 않는다
    clnPress('fnc', true); rdr.menuI = 3; clnPress('push', true); clnPress('push', false); o.cmdSub = rdr.sub === 3; rdr.subI = 1; clnPress('push', true); clnPress('push', false); o.cmd = rdr.cmd; clnPress('esc', true); o.escSub = rdr.sub === null && rdr.menu === 'FNC'; clnPress('esc', true); o.esc = rdr.menu === null;
    clnPress('rot:1', true); o.rUp = rdr.rng; clnPress('rot:-1', true); clnPress('rot:-1', true); o.rDn = rdr.rng;
    msnVslClear(); msnSpawn(1, { brg: 20, nm: 3, spd: 0, anywhere: true }); rdr.trkNo = {}; rdr.tgt = null; rdr.paint = {}; rdr.tx = true; rdr.frz = false; rdr.az = 0; rdr.dir = 1;
    for (let i = 0; i < 80; i++) rdrStep(0.05);
    rdr.cur = { az: 0, nm: 3 }; for (let i = 0; i < 10; i++) clnPress('pan:e', true);
    clnPress('push', true); clnPress('push', false); o.tgt = rdr.tgt; o.trk = rdr.trkNo[rdr.tgt];
    clnPress('clr', true); o.clr = rdr.tgt === null;
    clnPress('wxr', true); o.wxr = rdr.wxr; clnPress('wxr', true);
    clnPress('map', true); o.mapMenu = rdr.menu; const tws0 = rdr.tws; clnPress('rot:1', true); clnPress('push', true); clnPress('push', false); o.tws = rdr.tws !== tws0; clnPress('esc', true); rdr.tws = tws0;
    const m0 = rdr.mode; msnAct('rmode'); o.mode = [m0, rdr.mode];
    rdr.mode = 'SART'; sarPlaceAt(...destPoint(S.lat, S.lon, 10, 2)); o.sart = !!rdrSartReply(); rdr.mode = 'LRS';
    rdr.frz = true; const pz = JSON.stringify(rdr.paint); msnVsl.forEach(v => { v.lat += 0.01; }); rdrStep(0.5); o.frz = JSON.stringify(rdr.paint) === pz; rdr.frz = false;
    rdrPower(false); rdrPower(true); o.warm = rdr.warm > 80 && !rdrTx(true); rdr.warm = 0; rdrTx(true);
    const rc = document.querySelector('#msn-root .msn-rdr canvas'); _rdrDraw(rc); const dd = rc.getContext('2d').getImageData(0, 24, rc.width, 40).data; let gn = 0; for (let i = 0; i < dd.length; i += 4) if (dd[i + 1] > 150) gn++; o.hdr = gn;
    // ── 조종석 하부 콘솔 ⑮ VCCP — 같은 면판 · 같은 레이더 · 권한 CKPT/SHARED ──
    try { lconShow(); } catch (e) { o.lconErr = String(e); }
    const vh = document.getElementById('vccpL'); o.vccp = !!(vh && vh.querySelector('.cln [data-cln="push"]') && vh.querySelectorAll('[data-cln]').length === document.querySelectorAll('#msn-root [data-cln]').length);
    const vp = k => { const b = vh.querySelector(`[data-cln="${k}"]`); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 7 })); b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7 })); };
    rdr.menu = null; rdr.rng = 20; rdr.cmd = 'CABIN'; vp('rot:1'); o.vcCabin = rdr.rng === 20;
    rdr.cmd = 'SHARED'; vp('rot:1'); o.vcShared = rdr.rng === 50; vp('wxr'); vccpRender(); o.vcLed = vh.querySelector('[data-cln="wxr"]').classList.contains('on') && rdr.wxr && /RDR CMD INTRLV/.test(vh.querySelector('[data-m="vccmd"]').textContent);   // 흰수리 — 함께 쓰기 글자 INTRLV vp('wxr');
    rdr.cmd = 'CKPT'; clnPress('rot:1', true); o.cabCkpt = rdr.rng === 50; vp('rot:-1'); o.vcCkpt = rdr.rng === 20;
    // ── 조종석 SYSTEM 창 Video(Channel RADAR) — 전탐석 레이더 화면 그대로 ──
    { const seen = [], f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (x, ...a) { seen.push(String(x)); return f.call(this, x, ...a); };
      const ch0 = videoCfg.ch, pg0 = sysPage, lay0 = sysLayout;
      try { videoCfg.ch = 'RADAR'; sysLayout = 'FULL'; sysPageSet('asys_video'); const cv = document.createElement('canvas'); cv.width = 1000; cv.height = 630; sysDrawTo(cv);
        const px = cv.getContext('2d').getImageData(sysBigX(227), 49, 766, 574).data; let gn = 0; for (let i = 0; i < px.length; i += 16) if (px[i + 1] > 150 && px[i] < 120) gn++; o.sysGreen = gn;
      } finally { CanvasRenderingContext2D.prototype.fillText = f; videoCfg.ch = ch0; sysLayout = lay0; try { sysPageSet(pg0); } catch (e) { /* */ } }
      o.sysRdr = seen.some(x => /SRV RDR CMD/.test(x)) && seen.some(x => /RDR (TX|STBY)/.test(x)); }
    // ── 녹화기(DVR · FLM 5.19) — 녹화 · 재생 · 메뉴 · 검색 · USB(AVI) ──
    { msnShow(true); dispSet({ lay: 'quad' }); dvr.fr = []; dvr.seg = []; dvr.pwr = false; dvrPress('power'); dvr.boot = 0; dvrPress('rec');
      const t0 = Date.now() - 60000; for (let i = 0; i < 6; i++) dvrCapture(t0 + i * 2000); for (let i = 0; i < 3; i++) dvrCapture(t0 + 40000 + i * 2000);
      o.dvRec = [dvr.fr.length, dvr.seg.length, !!dvr.fr[0].c[2], !!dvr.fr[0].c[1], !!dvr.fr[0].c[3] === dvrConn(3)].join();   // CH1 EO/IR · CH2 레이더 · CH3 호이스트(기체 전원 따라)
      { const sv = _sarOv; window._sarOv = (k, d) => k === 'hoistEnable' ? 'OFF' : sv(k, d); o.dvHoistOff = dvrConn(3); window._sarOv = sv; }   // HOIST ENABLE 이 꺼져도 카메라 신호는 있다
      dvrRender();
      o.dvCh = [DVR_CH[1], DVR_CH[2], DVR_CH[3], DVR_CH[4]].join('|') + ' / ' + [1, 2, 3, 4].map(n => DISP_CH[n] === DVR_CELL[n]).join();   // 표시기 채널과 같은 번호
      dvrPress('rec'); dvrRender(); o.dvLed = [document.querySelector('[data-dvl="ch3"]').className.includes('on') ? 1 : 0, dvrConn(3) ? 1 : 0];   // 멈추면 깜박이지 않고 켜져 있다(연결된 채널)
      o.dvStop = !dvr.rec && /on/.test(document.querySelector('[data-dvl="rec"]').className) && /on/.test(document.querySelector('[data-dvl="ch2"]').className);
      dvrPress('playback'); o.dvPlay = dvr.play && dvr.pb.t === dvr.seg[1].t0 && /blue/.test(document.querySelector('[data-dvl="play"]').className);
      dvrPress('ff'); dvrPress('ff'); o.dvFf = dvrSpeed() === 4 && dvr.pb.dir === 1; for (let i = 0; i < 12; i++) dvrPress('ff'); o.dvMax = dvrSpeed();
      dvrPress('rew'); o.dvRew = dvr.pb.dir === -1 && dvrSpeed() === 2; dvrPress('play'); o.dvPlay1 = dvrSpeed() === 1 && dvr.pb.dir === 1;
      dvrPress('down'); o.dvHalf = dvrSpeed();
      dvrSeek(dvr.seg[0].t0); dvrPress('right'); o.dvGap = dvr.pb.t === dvr.seg[0].t1;    // +10초가 끝을 넘으면 그 녹화 끝(틈 앞)
      dvrSeek(dvr.seg[0].t0 + 1000); dvr.pb.dir = 1; dvr.pb.si = 1; dvr.pb.pause = false; const pt = dvr.pb.t; dvrStep(2); o.dvStep = dvr.pb.t - pt;
      dvrPlayDraw(); const pc = document.querySelector('#msn-root .c-rdr canvas.dvr-pb'); o.dvDraw = !!pc && pc.style.display !== 'none';
      dvrPress('menu'); o.dvMenu = dvr.menu === 'MAIN' && /DVR MENU/.test(document.querySelector('#msn-root .dvr-osd').textContent);
      dvrPress('down'); dvrPress('enter'); o.dvView = DVR_VIEWS[dvr.view] === 'CH1' && disp.lay === 'one' && DISP_CH[disp.ch] === 'eo';
      dvrPress('up'); dvrPress('enter'); o.dvSrch = dvr.menu === 'SEARCH' && /SEARCH/.test(document.querySelector('#msn-root .dvr-osd').textContent) && !!document.querySelector('#msn-root .dvr-cal i.rec');
      dvr.srch.t = dvr.seg[0].t0; dvr.srch.f = 5; dvrPress('up'); dvrPress('up'); dvrPress('enter'); o.dvGo = dvr.menu === null && dvr.play && dvr.pb.t >= dvr.seg[0].t0 + 2000 && dvr.pb.t < dvr.seg[0].t0 + 3000;
      window.__dvrNoDl = true; const files = await dvrExport(); const names = Object.keys(files || {});
      const av = files && files[names.find(n => /CH2/.test(n))], hd = av ? String.fromCharCode(...new Uint8Array(av).slice(0, 12)) : '';
      o.dvExp = names.length >= 2 && /^RIFF....AVI $/s.test(hd) && new TextDecoder().decode(new Uint8Array(av)).includes('MJPG') && dvr.exp.frames === 6;
      dvrPress('menu'); dvr.menuI = 3; dvrPress('enter'); o.dvInfo = /SSD INFO/.test(document.querySelector('#msn-root .dvr-osd').textContent) && dvrSsd().sec === 18;
      dvrPress('back'); dvrPress('back'); dvrPress('back'); o.dvEnd = !dvr.menu && !dvr.play;
      dvrPress('power'); o.dvOff = !dvr.pwr && !dvr.rec; dvr.fr = []; dvr.seg = []; dvr.view = 0; dispSet({ lay: 'quad' }); }
    return o;
  });
  t.eq(D.quad, 'map,hoist,rdr,eo', 'MULTI — 4분할(지도 · 호이스트 · 레이더 · EO/IR)');
  t.ok(D.quadPos, '4분할 자리 — 왼쪽 위 지도 · 오른쪽 위 호이스트 카메라 · 왼쪽 아래 레이더 · 오른쪽 아래 EO/IR');
  t.ok(D.split === 'map,eo' && D.split2 === 'rdr,eo', `SPLIT — 2분할 · CH 로 짝 바꾸기 (${D.split} → ${D.split2})`);
  t.ok(D.one === 'rdr' && D.one2 === 'hoist' && D.navi === 'map', `한 화면 — V-IN 2 레이더 · CH 다음 · NAVI 지도 (${D.one} · ${D.one2} · ${D.navi})`);
  t.ok(D.nvMap && D.mapOv > 30 && D.hoistWant && /CH1 \/ 30fps/.test(D.labels) && /CH4 \//.test(D.labels), `지도 칸(좌표 · 기체 · ${D.mapOv}점 · 지도 ${D.nvMap}) · 호이스트 카메라 칸(${D.hoistWant}) · 채널 이름(${D.labels})`);
  t.ok(!D.lampStowed && D.init[0] === false && D.init[1] === -45, `HSL-1600 — STOW 면 램프가 켜지지 않고 · INIT 로 풀면 −45° (${D.init})`);
  t.ok(!D.ign && D.lit && D.beam && D.beam.down === 45 && D.irBare === null, 'LAMP — 5초 안에 켜진다 · 3D 빛 무리 · IR 은 NVG 없이는 보이지 않는다');
  t.ok(D.auto === 'EO' && D.slew[0] < -20 && D.slew[1] > 15 && D.azMax === 30, `MAN/AUTO · 조이스틱 — 방위 ${D.slew[0].toFixed(0)}° · 고각 +${D.slew[1].toFixed(0)}°/s · 오른쪽 한계 +30°`);
  t.ok(D.eoSpot >= 1 && D.eoLum[0] > D.eoLum[1] + 4 && D.eoSpotIr === 0, `EO/IR 영상에 탐조등 빛 무리 — 밤 주간 카메라(밝기 ${D.eoLum[1]} → ${D.eoLum[0]}) · 열상(IR)에는 없음`);
  t.ok(D.focus[0] && D.focus[1], 'FOCUS — 4°(Spot)는 좁고 밝게 · 13°(Flood)는 넓게');
  t.ok(/PWR/.test(D.lm) && /LAMP/.test(D.lm) && D.cool[0] === false && D.cool[1] === 420 && D.fault, `표시등(${D.lm}) · 끄면 냉각팬 7분(${D.cool[1]}s) · 그동안 전원을 끊으면 FAULT`);
  t.ok(D.stowMv === 'STOW' && D.stow[0] && D.stow[1] === 0 && D.stow[2] === -90, `INIT/STOW — STOW 25초 뒤 0° · −90° (${D.stow})`);
  t.ok(D.dvrPos && D.slcH > D.colAH * 0.6, `오른쪽 — EO/IR 조작기 밑에 녹화기, 그 밑에 레이더 조작기 · 옆에 키운 탐조등 조작기(높이 ${D.slcH} / ${D.colAH}px)`);
  t.ok(!D.dvrOff && D.dvrBoot && D.dvr[0] && D.dvr[1] && /red/.test(D.dvr[2]), '녹화기 — POWER 가 꺼져 있으면 REC 안 됨 · 켜면 빨강 POWER 표시등 · 시동 3초 뒤 REC');
  t.ok(D.ckpt && D.cmdSub && D.cmd === 'CABIN' && D.escSub && D.esc, `RDR > CMD — CKPT 면 전탐석 조작을 듣지 않고 · FNC → CMD ▷ 하위 메뉴에서 ${D.cmd} 로 · ESC 한 번에 하위 메뉴 · 두 번에 메뉴를 닫는다`);
  // ── 해도(CHART) — 레이더 그림을 해도 위에 겹친다 · MAP 메뉴로 켜고 끈다 · 잔상은 투명하게 사라진다(해도가 비친다) ──
  const CH = await page.evaluate(() => {
    const M = RDR_MENU.MAP.find(m => m.n === 'CHART'), o = { first: M && RDR_MENU.MAP.indexOf(M) === RDR_MENU.MAP.length - 1 ? 'CHART' : '', c0: rdr.chart }, c0 = rdr.chart;
    M.set(); o.c1 = rdr.chart; o.ls = localStorage.getItem('rdrChart'); M.set(); o.c2 = rdr.chart;
    // 해도 바탕 칸이 실제로 그려진다(타일 주소 요청) · 반지름에 맞는 단계
    rdrChartSet(true); const urls = []; const D = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
    Object.defineProperty(HTMLImageElement.prototype, 'src', { set(v) { urls.push(String(v)); }, get() { return ''; }, configurable: true });
    try { _rdcTiles.clear(); const cv = document.createElement('canvas'); cv.width = 600; cv.height = 500; rdrDrawTo(cv.getContext('2d'), 0, 0, 600, 500); } finally { Object.defineProperty(HTMLImageElement.prototype, 'src', D); }
    o.base = urls.some(u => /World_Ocean_Base/.test(u)); o.n = urls.length;
    // 해도는 MFD 화면 전체 — 부채꼴(레이더 반경) 밖 귀퉁이도 해도 바탕 · 끄면 까맣다
    const px = () => { const cv = document.createElement('canvas'); cv.width = 600; cv.height = 500; const g = cv.getContext('2d'); rdrDrawTo(g, 0, 0, 600, 500); const d = g.getImageData(2, 2, 1, 1).data; return d[0] + d[1] + d[2]; };
    o.corner = [px() > 10]; rdrChartSet(false); o.corner.push(px() === 0); rdrChartSet(true);
    // 잔상 캔버스 — 검게 덮지 않고 투명하게 지운다
    if (!rdr.pcv) { rdr.pcv = document.createElement('canvas'); rdr.pcv.width = rdr.pcv.height = 360; }
    const pg = rdr.pcv.getContext('2d'); pg.fillStyle = '#fff'; pg.fillRect(0, 0, 2, 2); _rdrPaintBeam(0, 1, 30, 1, 0);
    o.fade = pg.getImageData(0, 0, 1, 1).data[3]; rdrClearPicture();
    rdrChartSet(c0); return o;
  });
  t.ok(CH.first === 'CHART' && CH.c1 === !CH.c0 && CH.ls === (CH.c1 ? '1' : '0') && CH.c2 === CH.c0 && CH.base && CH.n > 0 && CH.fade < 10 && CH.corner.join() === 'true,true',
    `레이더 해도 — MAP 메뉴 맨 아래 CHART(${CH.c0} → ${CH.c1} → ${CH.c2} · 저장 ${CH.ls}) · 해도 타일 ${CH.n}장(Ocean Base ${CH.base}) · 잔상 투명 지움(α ${CH.fade}) · 해도는 화면 전체(부채꼴 밖 귀퉁이 ${CH.corner})`);
  // ── 레이더 메뉴(FLM 5.20 표 2 · 표 4) — 왼쪽 세로 메뉴 · 하위 메뉴 · 10초 닫힘 · 키보드 ──
  const RM = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)), o = {};
    rdr.cmd = 'SHARED'; rdr.menu = null; rdr.sub = null;
    o.main = RDR_MENU.FNC.map(m => m.n + (m.sub ? '▷' : '')).join('|');
    o.mode = RDR_MENU.FNC[2].sub.map(m => m.n).join(',');
    o.cmdNm = RDR_MENU.FNC[3].sub.map(m => m.n).join(',');
    // 왼쪽 세로 메뉴 — 글자가 화면 왼쪽(x < 160)에 그려진다
    clnPress('fnc', true); const seen = []; const f = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (x, X, Y) { seen.push([String(x), X]); return f.apply(this, arguments); };
    const cv = document.createElement('canvas'); cv.width = 600; cv.height = 500;
    try { rdrDrawTo(cv.getContext('2d'), 0, 0, 600, 500); } finally { CanvasRenderingContext2D.prototype.fillText = f; }
    const k = 600 / 640, rr = seen.find(s => s[0] === 'RDR RNG +'); o.left = !!rr && rr[1] < 40;
    // R SET ▷ — 하위 메뉴 · 숫자로 고르기
    rdr.menuI = 4; clnPress('push', true); clnPress('push', false); o.rset = rdr.sub === 4;
    const g0 = rdr.gain; clnPress('n3', true); o.gainUp = rdr.gain === Math.min(30, g0 + 1);
    clnPress('n7', true); o.tails = rdr.tails; clnPress('n7', true);
    clnPress('esc', true);
    // MODE ▷ MTI · TRACK ▷ FILTER · SCN/BLK ▷ BLN 60°
    rdr.menuI = 2; clnPress('push', true); clnPress('push', false); clnPress('n7', true); o.mti = rdr.mode; clnPress('esc', true);
    rdr.menuI = 5; clnPress('push', true); clnPress('push', false); clnPress('n5', true); o.flt = rdr.flt; clnPress('esc', true);
    rdr.menuI = 6; clnPress('push', true); clnPress('push', false); clnPress('n3', true); o.sec = rdr.sector; clnPress('clr', true); o.clrBack = rdr.sub === null && rdr.menu === 'FNC';
    rdr.mode = 'LRS'; rdr.flt = 'ALL'; rdr.sector = 180; rdrClearPicture();
    // 10초 동안 조작이 없으면 닫힌다
    rdr.menuT = performance.now() - 10500; rdrStep(0.05); o.auto = rdr.menu === null;
    // 키보드 — 마우스가 Vendor 위에 있을 때만
    _msnHover = false; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', bubbles: true })); o.kbOff = rdr.menu === null;
    _msnHover = true; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', bubbles: true })); o.kbOn = rdr.menu === 'FNC';
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })); o.kbDn = rdr.menuI === 1;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); o.kbEsc = rdr.menu === null; _msnHover = false;
    rdr.cmd = 'CKPT'; rdr.tails = false;
    return o;
  });
  t.eq(RM.main, 'RDR RNG +|RDR RNG -|MODE▷|CMD▷|R SET▷|TRACK▷|SCN/BLK▷|SEARCH▷|MAINT▷|RDR TX|R ONLY|FREEZE', '레이더 메뉴(FLM 5.20 표 2 · 표 4) — 메인 항목 차례');
  t.ok(RM.mode === 'PT,LRS,WX,TURB,SART,STM,MTI,ISAR' && RM.cmdNm === 'CKPT,CABIN,INTRLV' && RM.left, `MODE ▷ · CMD ▷ 하위 항목 · 메뉴가 화면 왼쪽 세로에 (${RM.mode} · ${RM.cmdNm})`);
  t.ok(RM.rset && RM.gainUp && RM.tails && RM.mti === 'MTI' && RM.flt === 'SURF' && RM.sec === 60 && RM.clrBack, `하위 메뉴 — 숫자로 고르기(GAIN + · CONTACT TAILS · MTI · FILTER · BLN 60°) · CLR 로 뒤로 (${JSON.stringify(RM)})`);
  // 전 방향 동시 송신 — 회전 스캔선이 없고, 한 걸음에 뒤쪽 표적까지 모두 잡힌다
  const AR = await page.evaluate(() => {
    msnVslClear(); msnSpawn(1, { brg: 85, nm: 3, spd: 0, anywhere: true }); const side = msnVsl[0].id; msnSpawn(1, { brg: 180, nm: 3, spd: 0, anywhere: true }); const back = msnVsl[1].id;
    rdr.sector = 180; rdr.tx = true; rdr.warm = 0; rdr.frz = false; rdr.paint = {}; rdr.pwr = true;
    rdrStep(0.05);
    const seen = []; const f = CanvasRenderingContext2D.prototype.lineTo; let thick = 0;
    const cv = document.createElement('canvas'); cv.width = 500; cv.height = 500; const g = cv.getContext('2d');
    const o = { def: RDR_SECTORS[0], side: !!rdr.paint[side], back: !!rdr.paint[back] };
    rdrDrawTo(g, 0, 0, 500, 500);
    msnVslClear();
    return o;
  });
  t.ok(AR.def === 180 && AR.side && !AR.back, `전방 180° 동시 송신 — 처음 180° · 한 번에 옆(85°) 표적까지 잡히고(음영 없음) 뒤(180°)는 범위 밖 (${JSON.stringify(AR)})`);
  t.ok(RM.auto && RM.kbOff && RM.kbOn && RM.kbDn && RM.kbEsc, '10초 조작 없으면 메뉴 닫힘 · 키보드 M · ↓ · Esc(마우스가 Vendor 위일 때만)');
  t.ok(D.rUp === 50 && D.rDn === 10, `VCCP 손잡이 돌림 — 거리 20 → ${D.rUp} → ${D.rDn}NM`);
  t.ok(/^V/.test(D.tgt || '') && D.trk >= 1 && D.clr && D.wxr, `4축 커서로 옮겨 누르면 표적 추적(${D.tgt} · TRK${D.trk}) · CLR 로 풀기 · WXR 겹`);
  t.ok(D.mapMenu === 'MAP' && D.tws, 'MAP 메뉴 — 손잡이로 고르고 눌러 TWS 지형 겹을 바꾼다');
  t.ok(D.mode[0] === 'LRS' && D.mode[1] === 'WX' && D.sart, `모드 LRS → WX · SART 모드에서 요구조자 트랜스폰더 응답`);
  t.ok(D.frz && D.warm, 'FREEZE — 화면 고정 · 전원을 다시 넣으면 90초 예열 동안 TX 안 됨');
  t.ok(D.hdr > 40, `레이더 화면 위 — Hdg · Trk · SRV RDR CMD · RNG · Tilt · Gain (${D.hdr}점)`);
  t.ok(D.vccp && D.vcCabin && D.vcShared && D.vcLed && D.cabCkpt && D.vcCkpt, `조종석 하부 콘솔 ⑮ VCCP — 전탐석과 같은 면판 · 같은 레이더 · CABIN 이면 듣지 않고 SHARED · CKPT 에서 다룬다 (${[D.vccp, D.vcCabin, D.vcShared, D.vcLed, D.cabCkpt, D.vcCkpt]}${D.lconErr ? ' ' + D.lconErr : ''})`);
  t.ok(D.sysRdr && D.sysGreen > 50, `조종석 SYSTEM 창 Video RADAR — 전탐석 레이더 화면(머리 글자 · 녹색 ${D.sysGreen}점)`);
  t.ok(D.dvRec === '9,2,true,true,true' && D.dvLed[0] === D.dvLed[1] && D.dvStop, `녹화기 REC — 채널마다 한 장씩(${D.dvRec}) · 녹화 두 토막 · CH3 호이스트 카메라는 기체 전원 · 멈추면 초록 표시등`);
  t.ok(D.dvHoistOff === true, '녹화기 CH3(호이스트 카메라) — 상부 콘솔 HOIST ENABLE 이 꺼져 있어도 신호 있음(표시기 CH3 칸과 같다)');
  t.eq(D.dvCh, 'EO/IR|RADAR|HOIST CAM|DMM MAP / true,true,true,true', '녹화기 채널 — 표시기와 같은 번호(CH1 EO/IR · CH2 레이더 · CH3 호이스트 · CH4 지도)');
  t.ok(D.dvPlay && D.dvFf && D.dvMax === 256 && D.dvRew && D.dvPlay1 && D.dvHalf === 0.5, `PLAYBACK(파랑) — ▶▶ 2 · 4 … ${D.dvMax}배 · ◀◀ 뒤로 · ❙❙▶ 1배 · ▼ ${D.dvHalf}배`);
  t.ok(D.dvGap && D.dvStep === 2000 && D.dvDraw, `재생 — ◀▶ 10초 · 2초 지나면 2초 앞 (${D.dvStep}ms) · 칸마다 녹화 장`);
  t.ok(D.dvMenu && D.dvView && D.dvSrch && D.dvGo && D.dvInfo && D.dvEnd, `MENU — PLAYBACK VIEW(QUAD · CH1 전체) · 날짜/시간 검색(달력) · ENTER 그 시각부터 재생 · SSD INFO · ↩ (${[D.dvMenu, D.dvView, D.dvSrch, D.dvGo, D.dvInfo, D.dvEnd]})`);
  t.ok(D.dvExp && D.dvOff, 'USB 내보내기 — 채널마다 MJPEG AVI(RIFF · MJPG) · POWER OFF 면 녹화 멈춤');
  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile/i.test(e));
  t.eq(errs.length, 0, `페이지 오류 없음${errs.length ? ' — ' + errs[0] : ''}`);
  // ── Cockpit Mode — 오른쪽 버튼 줄 맨 아래 🎯 Vendor · 전탐석 ⧉ 새 창 ──
  const L = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)), o = {};
    msnShow(false); cockpitStart(); await w(1500);
    const b = document.getElementById('msn-open-btn'), ctl = document.getElementById('ctl3d');
    o.ctl = !!ctl && b.parentElement === ctl && b.nextElementSibling && b.nextElementSibling.id === 'ck-atc-btn' && /탑재장비/.test(b.textContent);
    o.split = !!b.previousElementSibling && /분할화면/.test(b.previousElementSibling.textContent);
    b.click(); await w(200); o.open = msnOpen;
    o.pop = msnPopout(); await w(800); o.popped = msnPopped() && document.getElementById('msn-root').ownerDocument !== window.document;
    msnPopout(); await w(400); o.back = !msnPopped() && document.getElementById('msn-root').ownerDocument === window.document;
    msnShow(false); try { exitSolo(); } catch (e) { /* */ } await w(300);
    return o;
  });
  t.ok(L.ctl && L.split && L.open, `조종석(3D) 화면 — 🎯 탑재장비가 오른쪽 아래 고정 단추(분할화면 밑 · ATC 위) · 누르면 전탐석 (${JSON.stringify(L)})`);
  t.ok(L.pop && L.popped && L.back, '전탐석 ⧉ 새 창(다른 모니터) · 다시 누르면 이 창으로');
  // ── AIS — 같은 표적을 레이더 · TGT 정보 · 항법지도 · 2D 지도에 · AIS 없는 배는 NO AIS · 요구조자는 AIS-SART ──
  const AI = await page.evaluate(async () => {
    const o = {};
    msnVslClear(); msnSpawn(1, { brg: 30, nm: 3, spd: 5, anywhere: true, ais: { mmsi: '440123456', name: 'HANRA 7' } }); msnSpawn(1, { brg: 60, nm: 4, spd: 0, anywhere: true, ais: null });
    const a = msnVsl[0].id, b = msnVsl[1].id;
    sarPlaceAt(...destPoint(S.lat, S.lon, 10, 2));
    const T = aisTargets(); o.ids = T.map(x => x.id); o.sart = T.some(x => x.ais.sart && x.id === 'SURV');
    o.lblA = aisLabel(msnContacts().find(x => x.id === a)); o.lblB = aisLabel(msnContacts().find(x => x.id === b));
    rdr.tgt = a; msnRenderPanels(); const td = document.querySelector('#msn-root [data-m="tdata"]'); o.tdA = td ? td.textContent : '';
    rdr.tgt = b; msnRenderPanels(); o.tdB = td ? td.textContent : '';
    // CH2 레이더 · CH4 항법지도에도 — 그리는 글자를 엿본다(레이더는 STBY 여도 AIS 는 보인다)
    const seen = [], fT = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (x, ...r) { seen.push(String(x)); return fT.call(this, x, ...r); };
    const tx0 = rdr.tx, rng0 = rdr.rng; rdr.tx = false; rdr.rng = 10;
    try {
      const cv = document.createElement('canvas'); cv.width = 400; cv.height = 300;
      rdrDrawTo(cv.getContext('2d'), 0, 0, 400, 300); o.rdrAis = seen.includes('HANRA 7') && seen.includes('AIS-SART');
      rdr.ais = false; seen.length = 0; rdrDrawTo(cv.getContext('2d'), 0, 0, 400, 300); o.rdrOff = !seen.includes('HANRA 7'); rdr.ais = true;
      msnShow(true); dispSet({ lay: 'quad' }); await new Promise(r => setTimeout(r, 100));
      seen.length = 0; const cm = document.querySelector('#msn-root .c-map'); if (cm) { _nvRender(cm); o.nvAis = seen.includes('HANRA 7') && seen.includes('AIS-SART'); } else o.nvAis = 'no-cell';
    } finally { CanvasRenderingContext2D.prototype.fillText = fT; rdr.tx = tx0; rdr.rng = rng0; }
    o.menu = (RDR_MAIN.find(x => x.n === 'R SET') || { sub: [] }).sub.some(x => x.n === 'AIS');
    ais.map = true; aisMapSync(); o.layer = !!_aisLayer && _aisLayer.getLayers().length === T.length; ais.map = false; aisMapSync(); o.off = !_aisLayer;
    o.rand = (() => { let n = 0; for (let i = 0; i < 200; i++) if (_aisMake('화물선')) n++; let f = 0; for (let i = 0; i < 400; i++) if (_aisMake('고속단정')) f++; return n === 200 && f < 100; })();
    rdr.tgt = null; msnVslClear(); if (sar.on) sarToggleOn(); msnShow(false);
    return o;
  });
  t.ok(AI.ids.length === 2 && AI.sart && AI.lblA === 'AIS HANRA 7' && AI.lblB === 'NO AIS' && AI.rand,
    `AIS — 받는 배 · AIS-SART(요구조자)만 AIS 목록 · 없으면 NO AIS · 화물선은 늘 켜고 고속단정은 드물게 (${AI.ids.join(',')})`);
  t.ok(AI.rdrAis && AI.rdrOff && AI.nvAis === true && AI.menu, `AIS — CH2 레이더(STBY 에도 · R SET > AIS 로 끄고 켬) · CH4 항법지도에 이름 · AIS-SART (${AI.rdrAis} ${AI.rdrOff} ${AI.nvAis} ${AI.menu})`);
  t.ok(/HANRA 7/.test(AI.tdA) && /MMSI 440123456/.test(AI.tdA) && /NO AIS/.test(AI.tdB) && AI.layer && AI.off,
    `지정 표적 정보에 AIS 이름 · MMSI / NO AIS · 2D 지도 AIS 겹 켜고 끄기 (${AI.tdA.split('\n').pop()} / ${AI.tdB.split('\n').pop()})`);
  if (process.env.MSN_SHOT) { await page.evaluate(() => { msnSpawn(4); rdr.tx = true; }); await page.waitForTimeout(3500); await page.screenshot({ path: process.env.MSN_SHOT }); }
  // 레이더 지형 반사 · 해면 클러터(37-mission.js rdrLandRow · rdrSeaClut) — 가짜 DEM(정북 방위만 땅):
  //   3.75~4.75NM 해안 언덕 100m · ~6.75NM 낮은 땅 20m(언덕 뒤 그림자) · ~8.75NM 산 400m · 다른 방위는 바다
  const LR = await page.evaluate(() => {
    const keep = { tc: window._tcElev, lat: S.lat, lon: S.lon, alt: S.alt, sea: env.sea, wd: windDir, ws: windSpd, mode: rdr.mode, tilt: rdr.tilt };
    const la0 = 35, lo0 = 129; S.lat = la0; S.lon = lo0; S.alt = 500;
    window._tcElev = (la, lo) => { if (Math.abs(lo - lo0) > 0.01) return 0; const nm = (la - la0) * 60; return nm >= 3.75 && nm < 4.75 ? 100 : nm >= 4.75 && nm < 6.75 ? 20 : nm >= 6.75 && nm < 8.75 ? 400 : 0; };
    const row = rdrLandRow(0, 10, 20), o = {};   // 반 NM 마다
    o.sea = row.slice(1, 8).every(v => v === 0); o.coast = row[8]; o.hill = row[9]; o.shadow = row.slice(10, 14).every(v => v === 0); o.mtn = row[14] > 0; o.plateau = row[17];
    o.east = rdrLandRow(90, 10, 20).every(v => v === 0);
    // 수평선 — 고도 30ft 에서 30NM 밖 20m 낮은 섬은 수평선 아래(안 보인다) · 2,000ft 에서는 보인다
    window._tcElev = (la, lo) => Math.abs(lo - lo0) < 0.01 && (la - la0) * 60 > 30 && (la - la0) * 60 < 34 ? 20 : 0;
    S.alt = 30; o.hzLow = rdrLandRow(0, 50, 50).some(v => v > 0); S.alt = 2000; o.hzHigh = rdrLandRow(0, 50, 50).some(v => v > 0);
    // 해면 클러터 — 해상 상태 · 풍상 · MTI
    rdr.mode = 'PT'; rdr.tilt = 0; windDir = 0; windSpd = 20; S.alt = 500;
    const ext = (brg) => { let n = 0; for (let d = 0.05; d < 8; d += 0.05) if (rdrSeaClut(d, brg) > 0) n = d; return n; };
    env.sea = 1; o.s1 = ext(0); env.sea = 5; o.s5 = ext(0); o.s5down = ext(180);
    rdr.mode = 'MTI'; o.mti = ext(0); rdr.mode = 'LRS'; o.lrs = ext(0);
    window._tcElev = keep.tc; Object.assign(S, { lat: keep.lat, lon: keep.lon, alt: keep.alt }); env.sea = keep.sea; windDir = keep.wd; windSpd = keep.ws; rdr.mode = keep.mode; rdr.tilt = keep.tilt;
    return o;
  });
  t.ok(LR.sea && LR.coast === 1 && LR.hill === 0.6 && LR.shadow && LR.mtn && LR.east,
    `레이더 지형 반사 — 해안선 첫 반사가 가장 밝고(${LR.coast}) · 언덕 뒤 낮은 땅은 그림자 · 그 뒤 산은 보인다 · 바다 방위는 없다 (${JSON.stringify(LR)})`);
  t.ok(!LR.hzLow && LR.hzHigh, `수평선 — 30ft 에서 30NM 밖 낮은 섬은 안 보이고 2,000ft 에서는 보인다`);
  t.ok(LR.s5 > LR.s1 * 2 && LR.s5 > LR.s5down * 1.3 && LR.mti === 0 && LR.lrs < LR.s5 * 0.5,
    `해면 클러터 — 해상 상태 1 ${LR.s1.toFixed(2)}NM → 5 ${LR.s5.toFixed(2)}NM · 풍상이 풍하(${LR.s5down.toFixed(2)})보다 넓고 · MTI 0 · LRS 줄어듦(${LR.lrs.toFixed(2)})`);
  // 다음 묶음이 전탐석을 물려받지 않게
  await page.evaluate(() => { msnShow(false); msnVslClear(); rdr.tx = false; });
}
