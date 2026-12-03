// Ka-32C(00-aircraft.js 'ka32' · js/62-ka32.js) — 기종 · 사진 배치 계기판(km/h · m · m/s · 가운데 EFIS · 엔진 막대 화면) ·
// 3D 모형(동축 반전 로터 · 꼬리로터 없음) · 성능(VNE 140kt · Vy 65kt)
import { writeFileSync } from 'node:fs';
export const name = 'KA-32';

export async function run(page, t) {
  const go = async ac => {
    const u = new URL(page.url()); u.searchParams.set('ac', ac);
    await page.goto(u.toString());
    await page.waitForFunction(() => typeof S === 'object' && typeof drawPFD === 'function' && typeof leafMap === 'object', null, { timeout: 20000 });
    await page.getByText('시작하기').click().catch(() => {});
    await page.waitForTimeout(300);
  };
  await go('ka32');
  const A = await page.evaluate(() => {
    const o = { ac: AC_TYPE, eng: acInfo().engines, cls: document.documentElement.classList.contains('ac-ka32'),
      gate: [...document.querySelectorAll('.gate-ac-btn')].map(b => b.dataset.ac + ':' + !!b.querySelector('.gate-ac-ico svg')).join(','),
      scr: [acScrOk('sysp'), acScrOk('cdu'), acScrOk('ovhd'), acScrOk('lcon'), acScrOk('msn')].join(','),
      loaded: acLoadInfo().filter(s => s.st === 'load').map(s => s.src.replace(/\?.*$/, '')).join(','),
      vne0: simVne(0), vne5: simVne(5000), vy: perfVy(), iasMax: simIasMax(), own: H3_OWN, icon: acIconSvg() === AC_ICON_KA32 };
    // PFD 창 — 흰수리 PFD 대신 KA-32 판 · 가운데 EFIS 에만 흰수리 PFD(자세계)
    let n = 0, nAI = 0; const o0 = ka32Draw, oAI = drawAI;
    ka32Draw = function (...a) { n++; return o0.apply(this, a); }; drawAI = function (...a) { nAI++; return oAI.apply(this, a); };
    try { drawPFD(); } finally { ka32Draw = o0; drawAI = oAI; }
    o.nKa = n; o.nAI = nAI;
    const c = document.createElement('canvas'); c.width = 1400; c.height = 600; ka32DrawTo(c);
    { const d = c.getContext('2d').getImageData(0, 0, 1400, 600).data; let lit = 0; for (let i = 0; i < d.length; i += 4 * 211) if (d[i] + d[i + 1] + d[i + 2] > 300) lit++; o.lit = lit; }
    // EFIS 칸 — 흰수리 PFD 가 그려졌다(가운데 칸에 색이 있다)
    { const d = c.getContext('2d').getImageData(KA_EFIS.x + 20, KA_EFIS.y + 20, KA_EFIS.w - 40, 120).data; let col = 0; for (let i = 0; i < d.length; i += 4 * 7) if (Math.abs(d[i] - d[i + 2]) > 60) col++; o.efis = col; }
    o.inner = ka32PfdInner;
    // 단위 — 속도계 km/h · 승강계 m/s(0 이 9시 · 10m/s 가 12시) · 전파고도계 750m 끝
    o.vs = [_kaVsA(0), _kaVsA(10), _kaVsA(-10), _kaVsA(40)]; o.ra = [_kaRaA(0), _kaRaA(750), _kaRaA(3000)];
    const s0 = S.spd; S.spd = 100; o.ias = ka32Vals().ias; S.spd = s0;
    // 겹친 계기 · 조종석 칸
    const ov = document.createElement('canvas'); ov.width = 600; ov.height = 420; ka32OverlayDraw(ov.getContext('2d'), 0, 0, 600, 420);
    o.ck = CKPIT_SCR.map(s => s.k).join(',');
    // 3D — 동축 반전(3날개 둘) · 꼬리로터 없음
    const SP = H3_SPECS.ka32; o.m3 = { body: _h3BuildBodyKA32().length / 10, blades: SP.rotor.blades, coax: SP.coax, noTail: SP.noTail, r: SP.rotor.r };
    return o;
  });
  t.ok(A.ac === 'ka32' && A.eng === 2 && A.cls && /ka32:true/.test(A.gate) && A.gate.split(',').every(x => x.endsWith(':true')), `?ac=ka32 — KA-32(쌍발) · 시작 화면 버튼 · 기종 그림 (${A.gate})`);
  t.ok(A.scr === 'false,true,true,true,false' && /62-ka32\.js/.test(A.loaded) && !/48-panther/.test(A.loaded), `화면 — SYSTEM 없음 · CDU · UPPER · LOWER 있음 · 62-ka32.js 만 읽음 (${A.scr} · ${A.loaded})`);
  t.ok(A.vne0 === 140 && A.vne5 === 125 && A.vy === 65 && A.iasMax === 145, `성능 — VNE 140kt(260km/h) · 5,000ft ${A.vne5} · Vy ${A.vy}`);
  t.ok(A.nKa === 1 && A.nAI >= 1 && A.lit > 40 && A.efis > 20 && A.inner === false, `PFD 창 — KA-32 판 한 장 · 가운데 EFIS 에 흰수리 PFD(자세계 ${A.nAI}) · 밝은 점 ${A.lit} · EFIS 색 ${A.efis}`);
  t.ok(A.vs.join() === '-90,0,-180,80' && A.ra.join() === '-150,150,150' && Math.abs(A.ias - 100) < 1e-6, `단위 — 승강계 m/s(${A.vs}) · 전파고도계 m(${A.ra}) · 속도 값 kt 그대로(눈금이 km/h)`);
  t.ok(A.ck === 'ka32', `조종석 — 계기판 한 칸 (${A.ck})`);
  t.ok(A.own === 'ka32' && A.icon && A.m3.body > 1000 && A.m3.blades === 4 && A.m3.coax === 1.55 && A.m3.noTail && Math.abs(A.m3.r - 7.95) < 0.01, `3D — 동축 반전 로터(4날개 둘 · 지름 15.9m · 설계도) · 꼬리로터 없음 · 지도 기호`);
  // 사람이 볼 그림(KA_SHOT=경로 — 검사에서는 쓰지 않는다)
  if (process.env.KA_SHOT) {
    const b64 = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 1400; c.height = 600; ka32DrawTo(c); return c.toDataURL('image/png').split(',')[1]; });
    writeFileSync(process.env.KA_SHOT, Buffer.from(b64, 'base64'));
    // 3D 모형 — 비스듬히 · 옆 · 위
    const box = await page.evaluate(async () => {
      const w = ms => new Promise(r => setTimeout(r, ms));
      pfdOvOn = false; pfdOverlaySync();
      if (followMode) toggleFollow();
      S.lat = 37.0; S.lon = 126.0; S.hdg = 0; S.alt = 0; S.spd = 0; S.pit = 0; S.bnk = 0; S.running = false;
      if (!_view3dOn) toggle3dMap();
      let n = 0; while (!(_ml3d && _ml3d.getLayer('heli-3d')) && n < 200) { await w(50); n++; }
      _ml3d.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
      const b = document.getElementById('map3d').getBoundingClientRect();
      return { x: b.left, y: b.top, width: b.width, height: b.height };
    });
    for (const [k, pitch, bearing] of [['obl', 60, 300], ['side', 85, 270], ['top', 0, 0], ['front', 85, 180], ['rear', 85, 0]]) {
      await page.evaluate(async ([pitch, bearing, zoom]) => {
        _ml3d.jumpTo({ center: [S.lon, S.lat], zoom, pitch, bearing }); _update3dMarker(); _ml3d.triggerRepaint();
        await new Promise(r => setTimeout(r, 700)); await __mapsIdle(8000); _ml3d.triggerRepaint(); await __mapsIdle(2000);
      }, [pitch, bearing, +(process.env.KA_Z || 20.3)]);
      await page.screenshot({ path: process.env.KA_SHOT.replace(/\.png$/, `-3d-${k}.png`), clip: box });
    }
  }
}
