// 500MD 기종(js/75-md500.js · 00-params.js md500Perf · 15e-heli3d-md500.js) — Bell 206 갈래(엔진 · 시동 · 연료 · 무전 · SIM 을 함께) ·
// 이름 · 성능 · 한계 · 무게 · 3D 모형(알 모양 · T 꼬리 · 5날개) · 조종석(접이식 MFD 두 대 + 예비 아날로그 계기)만 다르다
import { appStarted } from '../lib/env.mjs';
export const name = '500MD 기종';
export const ac = 'md500';
export async function run(page, t) {
  await page.waitForFunction(() => typeof S === 'object' && typeof md500Draw === 'function' && typeof leafMap === 'object', null, { timeout: 20000 });
  await appStarted(page);
  const o = await page.evaluate(() => ({
    ac: AC_TYPE, name: AC_TYPES.md500.name, eng: AC_TYPES.md500.engines, is: acIs('md500'), fam: acIs('b206'), exact: acExact('b206'),
    btn: !!document.querySelector('.gate-ac-btn[data-ac="md500"]'), art: !!GATE_ART.md500,
    file: [...document.scripts].some(s => /js\/75-md500\.js/.test(s.src) && s.type !== 'text/plain'),
    vne: B206P.vne, lim: B206_LIM.vne, max: B206_WB.max, perf: B206P === TUNE.md500Perf, iasMax: simIasClamp(300),
  }));
  t.ok(o.ac === 'md500' && o.is && o.fam && !o.exact && o.name === '500MD' && o.eng === 1, `기종 표 — ${o.name} · 엔진 ${o.eng} · Bell 206 갈래`);
  t.ok(o.btn && o.art, '시작 화면에 기종 단추 · 카드 그림이 있다');
  t.ok(o.file, '기종 전용 파일(js/75-md500.js)을 이 기종일 때 읽는다');
  t.ok(o.perf && o.vne === 152 && o.lim === 152 && o.iasMax === 152 && o.max === 3000, `성능 · 한계 — VNE ${o.vne} · FCP 속도 ${o.iasMax} · 최대 ${o.max}lb`);
  // 조종석 판 — PFD 창에 500MD 판(md500Draw) · MFD 두 대가 그려진다
  const P = await page.evaluate(() => {
    let n = 0; const o0 = md500Draw; md500Draw = function (...a) { n++; return o0.apply(this, a); };
    try { drawPFD(); } finally { md500Draw = o0; }
    const c = document.createElement('canvas'); c.width = 1000; c.height = 600; b206DrawTo(c);
    const px = (x, y) => [...c.getContext('2d').getImageData(x, y, 1, 1).data];
    const G = md5Geo('R'), [sx, sy, sw, sh] = G.scr;
    const sky = px(sx + sw / 2, sy + 40), gnd = px(sx + sw / 2, sy + sh * 0.44 + 50);
    return { n, sky: sky[2] > 150 && sky[2] > sky[0], gnd: gnd[0] > gnd[2], hits: Object.keys(md500Hits()).filter(k => k.startsWith('md:')).length };
  });
  t.ok(P.n === 1 && P.sky && P.gnd && P.hits >= 30, `PFD 창에 500MD 판 — 기장 MFD 자세(하늘 · 땅) · 단추 ${P.hits}개`);
  // MFD 단추 — 화면 바꾸기 · SWAP · 헤딩 버그 노브 · 접기
  const K = await page.evaluate(() => {
    const r = {}; md5Mfd.L.page = 'ENG'; md5Mfd.R.page = 'PFD';
    md500Press('md:L:l2'); r.nav = md5Mfd.L.page;
    md500Press('md:R:l4'); r.swap = md5Mfd.L.page + '/' + md5Mfd.R.page;
    md500Press('md:L:l0'); md500Press('md:R:l0');
    const h0 = selHdg; md500Press('md:R:k1+'); r.hdg = ((selHdg - h0) + 360) % 360;
    md500Press('md:R:fold'); r.fold = md5Mfd.R.fold && !('md:R:l0' in md500Hits()) && ('md:R:fold' in md500Hits());
    md500Press('md:R:l1'); r.foldKey = md5Mfd.R.page === 'PFD';
    md500Press('md:R:fold'); r.unfold = !md5Mfd.R.fold;
    r.other = md500Press('test') === false;
    for (const p of ['PFD', 'ENG', 'NAV', 'SYS']) { md5Mfd.L.page = p; const c = document.createElement('canvas'); c.width = 1000; c.height = 600; b206DrawTo(c); }
    md5Mfd.L.page = 'ENG'; drawPFD();
    return r;
  });
  t.ok(K.nav === 'NAV' && K.swap === 'PFD/NAV' && K.hdg === 5, `MFD 단추 — NAV · SWAP(${K.swap}) · HDG 노브 +${K.hdg}°`);
  t.ok(K.fold && K.foldKey && K.unfold && K.other, 'MFD 접기 — 접으면 단추가 듣지 않고 경첩 나사로 다시 편다 · 다른 이름은 Bell 처리로');
  // 3D 외부 모형 — 500MD 제 모형 · 5날개 · T 꼬리 · 육군 도색(mat 5)
  const M = await page.evaluate(() => {
    const b = _h3BuildBody(), SP = H3_SPECS[H3_OWN];
    return { own: H3_OWN, blades: SP.rotor.blades, rotorD: SP.rotor.r * 2, livery: b.some((v, i) => i % 10 === 9 && v === 5), other: _h3BuildBody('b206').length !== b.length };
  });
  t.ok(M.own === 'md500' && M.blades === 5 && Math.abs(M.rotorD - 8.05) < 0.02 && M.livery && M.other, `3D 모형 — 500MD(${M.own} · ${M.blades}날개 · 주로터 ${M.rotorD.toFixed(2)}m · 올리브 도색)`);
  const MK = await page.evaluate(() => acIconSvg() === AC_ICON_MD500);
  t.ok(MK, '지도 심볼 — 500MD 평면도');
}
