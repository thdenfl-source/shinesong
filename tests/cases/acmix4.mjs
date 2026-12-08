// 기종 묶음(2026-12 추천 30가지 중) — KA-32 로 열고 S-92 는 같은 저장소의 새 탭(reopenApp)
//   10 S-92 · KA-32 무게 · 무게중심(68-wb.js — S-92 는 MFD AGW 와 같은 값) · 11 PM 점검표 기종별 · 같은 하늘(TEAM) 기종 표시
//   12 KA-32 방향 조종 고장(페달 차동 피치) · 13 S-92 HOVER 화면 기준점 · 드리프트 · 18 송전선 · 케이블(69-wire.js — OSM 자료)
import { reopenApp } from '../lib/env.mjs';
export const name = '기종 묶음 4';
export const ac = 'ka32';

// Overpass 응답 흉내 — 지금 자리 바로 옆을 지나는 송전선 하나 · 케이블카 하나(검사용 · 실제 선이 아니다)
const fakeOverpass = (lat, lon) => ({ elements: [
  { type: 'way', id: 9001, tags: { power: 'line', name: '검사 송전선' }, geometry: [{ lat: lat - 0.01, lon: lon + 0.0005 }, { lat: lat + 0.01, lon: lon + 0.0005 }] },
  { type: 'way', id: 9002, tags: { aerialway: 'cable_car' }, geometry: [{ lat: lat + 0.05, lon }, { lat: lat + 0.06, lon: lon + 0.01 }] },
  { type: 'way', id: 9003, tags: { highway: 'primary' }, geometry: [{ lat, lon }, { lat: lat + 0.01, lon }] },
] });

export async function run(page, t) {
  await page.waitForFunction(() => typeof acWb === 'function' && typeof ka32DirFail === 'function' && typeof toggleWires === 'function', null, { timeout: 30000 });

  // ── 20 KA-32 전용 꾸밈 — 이 기종일 때만 붙는다(00-style-c.js appStyleAdd) ──
  const CS = await page.evaluate(() => {
    const css = (document.getElementById('app-style') || {}).textContent || '', k = document.getElementById('kacon');
    return { tags: appStyleTags(), kacon: css.includes('#kacon {'), other: css.includes('#cn-fcp {') || css.includes('#panrad {'), bg: k ? getComputedStyle(k).backgroundColor : '' };
  });
  t.ok(CS.tags.join() === 'ka32' && CS.kacon && !CS.other && (!CS.bg || CS.bg === 'rgb(44, 50, 55)'), `20 KA-32 꾸밈만 붙는다(${CS.tags.join()}${CS.bg ? ' · 센터 콘솔 ' + CS.bg : ''})`);

  // ── 10 KA-32 W&B ──
  const W = await page.evaluate(() => {
    const keep = JSON.stringify(acwb);
    const a = acWb(); const lb0 = perfWeightLb();
    toggleAcWb(true); const w = document.getElementById('acwb-wrap');
    const o = { ac: a.ac, gw: a.gw, cgOk: a.cgOk, open: w && w.style.display === 'flex', txt: w ? w.textContent : '' };
    const plus = () => [...w.querySelectorAll('[data-wb]')].find(x => x.dataset.wb === '["pax", 1]');   // 창의 + 단추(창이 받는다)
    plus().click(); plus().click(); const b = acWb(); o.dGw = Math.round(b.gw - a.gw); o.dLb = Math.round(perfWeightLb() - lb0);
    o.tool = TOOLS.some(x => x[1] === 'toggleAcWb') && FIND_ITEMS.some(x => x[1] === 'toggleAcWb');
    // 단순화 19 — 셈은 팬더와 같은 하나(09a wbCalc) · 값은 예전 68-wb 셈과 똑같다(연료를 고정해 잰다)
    { const wc = wbCalc, fk = acwbFuelKg; let calls = 0;
      wbCalc = (...x) => { calls++; return wc(...x); };
      try {
        o.same = [[[2, 16, 1500, 2500], [12130, 5.010964550700742, true, true]], [[6, 10, 700, 1234.5], [9894.5, 4.874632371519532, false, true]]].map(([[crew, pax, cargo, fuel], want]) => {
          Object.assign(acwb, { crew, pax, cargo }); acwbFuelKg = () => fuel;
          const R = acWb(), got = [R.gw, R.cg, R.over, R.cgOk]; return got.every((v, i) => v === want[i]) ? 'ok' : JSON.stringify(got);
        }).join(',') + ':' + calls;
      } finally { wbCalc = wc; acwbFuelKg = fk; }
    }
    toggleAcWb(); Object.assign(acwb, JSON.parse(keep)); localStorage.setItem('acwb', keep);
    return o;
  });
  t.ok(W.ac === 'ka32' && W.gw > 6600 && W.cgOk && W.open && /KA-32 무게/.test(W.txt) && /연습용 근사/.test(W.txt) && W.tool,
    `10 KA-32 W&B — 총중량 ${Math.round(W.gw)}kg · 무게중심 허용 안 · 🧰 도구 · 기능 찾기`);
  t.ok(W.dGw === 170 && W.dLb > 0, `10 창의 + 단추로 승객 둘(+${W.dGw}kg) → SIM 성능 무게도 늘어난다(+${W.dLb}lb 몫)`);
  t.ok(W.same === 'ok,ok:2', `10 KA-32 W&B — 팬더와 같은 공용 셈(wbCalc · 단순화 19) · 총중량 · 무게중심이 예전 값과 같다 (${W.same})`);

  // ── 11 PM 점검표 · 같은 하늘(TEAM WORK) 기종 — 받는 쪽이 그 기종 3D 모양으로 ──
  const P = await page.evaluate(() => ({ cl: pmChecklists().map(c => c.name), root: cduChecklistRoot().children.map(c => c.name), wing: _tmAcKey(AC_TYPE), s92: _tmAcKey('s92') }));
  t.ok(P.root.every(n => /KA-32/.test(n)) && P.cl.some(n => /방향 조종 고장/.test(n)) && !P.cl.some(n => /외부 점검/.test(n)),
    `11 KA-32 — CDU 점검표 · PM 이 KA-32 것을 읽는다(${P.root.join(' · ')})`);
  t.ok(P.wing === 'ka32' && P.s92 === 's92', '11 같은 하늘(TEAM) — KA-32 · S-92 를 제 모양으로 그린다(흰수리로 뭉뚱그리지 않는다)');

  // ── 12 KA-32 방향 조종 고장 ──
  const F = await page.evaluate(() => {
    const o = {};
    simTrFailSet('drive'); o.drive = simTrFail;                  // 꼬리로터 고장은 걸리지 않는다
    o.on = ka32DirFail(true); o.mode = simTrFail;
    // 출력을 올리면 돌림힘이 어긋나 기수가 돈다 · 속도가 붙으면(꼬리날개) 덜 돈다
    const h0 = S.hdg, tq0 = S.tq, spd0 = S.spd;
    S.tq = tq0 + 25; S.spd = 0; for (let i = 0; i < 30; i++) simTrFailStep(0.1, false); o.yawSlow = Math.abs(simTrYaw);
    simTrYaw = 0; S.spd = 80; for (let i = 0; i < 30; i++) simTrFailStep(0.1, false); o.yawFast = Math.abs(simTrYaw);
    o.off = ka32DirFail(false); S.tq = tq0; S.spd = spd0; S.hdg = h0; simTrYaw = 0;
    o.tool = TOOLS.some(x => x[1] === 'ka32DirFail');
    return o;
  });
  t.ok(F.drive === null && F.on && F.mode === 'coax' && F.off === false && F.tool, '12 KA-32 — 꼬리로터 고장 대신 방향 조종 고장(페달 차동 피치) · 🧰 도구에서 걸고 푼다');
  t.ok(F.yawSlow > 1 && F.yawFast < F.yawSlow * 0.5, `12 출력을 올리면 기수가 돈다(${F.yawSlow.toFixed(1)}°/s) · 80kt 면 꼬리날개가 잡는다(${F.yawFast.toFixed(1)}°/s)`);

  // ── 18 송전선 · 케이블 ──
  const pos = await page.evaluate(() => ({ lat: S.lat, lon: S.lon }));
  let hits = 0;
  await page.route('**/overpass-api.de/**', route => { hits++; return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(fakeOverpass(pos.lat, pos.lon)) }); });
  const R = await page.evaluate(async () => {
    const keep = localStorage.getItem('wireOn');
    wire.cells.clear(); wire.warnT = {};
    toggleWires(true); for (let i = 0; i < 50 && wire.busy; i++) await new Promise(r => setTimeout(r, 100));
    await wireLoad();
    const o = { n: wire.lines.length, kinds: [...new Set(wire.lines.map(w => w.kind))].sort().join(','), layer: !!(wire.layer2d && leafMap.hasLayer(wire.layer2d)) };
    const near = wireCheck(200); o.near = near ? Math.round(near.m) : null; o.high = wireCheck(2000);
    o.tool = !TOOLS.some(x => x[1] === 'toggleWires') && SCN_EMG.some(x => x[1] === 'toggleWires') && FIND_ITEMS.some(x => x[1] === 'scnEmgOpen' && (x[3] || [])[0] === 'toggleWires') && OFFN_NEED_NET.some(x => /송전선/.test(x[0]));
    toggleWires(false); o.off = !(wire.layer2d && leafMap.hasLayer(wire.layer2d));
    if (keep === null) localStorage.removeItem('wireOn'); else localStorage.setItem('wireOn', keep);
    return o;
  });
  await page.unroute('**/overpass-api.de/**');
  t.ok(hits >= 1 && R.n === 2 && R.kinds === 'aerial,power' && R.layer, `18 송전선 · 케이블 — OSM 자료에서 선만 골라(${R.n}개 · ${R.kinds}) 2D 지도에 그린다`);
  t.ok(R.near !== null && R.near < 150 && R.high === null, `18 전파고도 500ft 아래 · 선까지 ${R.near}m — WIRE 주의 · 높으면 알리지 않는다`);
  t.ok(R.off && R.tool, '18 끄면 지운다 · 🧰 도구에는 없고 🎬 시나리오 🚨 비상절차 · 기능 찾기 · 오프라인 안내에 들어 있다');

  // ── S-92 — 새 탭 ──
  page = await reopenApp(page, { ac: 's92' });
  await page.waitForFunction(() => typeof acWb === 'function' && typeof s92Agw === 'function' && typeof s92HoverRef === 'function' && typeof _s92pHover === 'function', null, { timeout: 30000 });
  const S9 = await page.evaluate(() => {
    const keep = JSON.stringify(s92m.ag);
    const a = acWb(), g = s92Agw(), o = { ac: a.ac, same: Math.abs(a.gw - g.gw / 2.20462) < 1, mtow: Math.round(a.mtow), max: Math.round(g.max / 2.20462) };
    const p0 = s92m.ag.pax; acwbSet('pax', 1); o.pax = s92m.ag.pax - p0; o.same2 = Math.abs(acWb().gw - s92Agw().gw / 2.20462) < 1;
    // 단순화 19 — 공용 셈(wbCalc)에 AGW 총중량 · 최대를 그대로 넘긴다 · 값은 예전 68-wb 셈과 똑같다(AGW 를 고정해 잰다)
    { const wc = wbCalc, ag = s92Agw; let G = null;
      wbCalc = (...x) => { G = x[3]; return wc(...x); }; s92Agw = () => ({ fuel: 2345.6, gw: 27100.3, max: 26500 });
      try { Object.assign(s92m.ag, { crew: 4, pax: 12, cargo: 800, hoist: 600 }); const R = acWb();
        o.agw = !!G && [R.gw, R.cg, R.empty, R.mtow, R.over, R.cgOk].join() === [12292.503923578668, 7.956457482758494, 9233.526321996536, 12020.212100044453, true, true].join();
      } finally { wbCalc = wc; s92Agw = ag; }
    }
    Object.assign(s92m.ag, JSON.parse(keep));
    o.cl = cduChecklistRoot().children.map(c => c.name).join(' · '); o.wing = _tmAcKey(AC_TYPE);
    // 13 HOVER — 기준점을 기체 앞 40ft · 오른쪽 30ft 에
    const D = Math.PI / 180, h = S.hdg * D, FT = 6076.12 * 60, fw = 40, rt = 30;
    const dN = fw * Math.cos(h) - rt * Math.sin(h), dE = fw * Math.sin(h) + rt * Math.cos(h);
    const k0 = [hoverPosOn, hoverPosLat, hoverPosLon];
    hoverPosOn = true; hoverPosLat = S.lat + dN / FT; hoverPosLon = S.lon + dE / (FT * Math.cos(S.lat * D));
    const R = s92HoverRef(); o.ref = R ? [Math.round(R.fwd), Math.round(R.rt), Math.round(R.dist)] : null;
    const c = document.createElement('canvas'); c.width = 600; c.height = 800; const gg = c.getContext('2d');
    const txt = []; const f0 = gg.fillText.bind(gg); gg.fillText = (s, x, y) => { txt.push(String(s)); return f0(s, x, y); };
    _s92pHover(gg, 300, 588, 150); o.txt = txt.join(' | ');
    [hoverPosOn, hoverPosLat, hoverPosLon] = k0; o.none = s92HoverRef() === null || hoverPosOn;
    return o;
  });
  t.ok(S9.ac === 's92' && S9.same && S9.same2 && S9.mtow === S9.max && S9.pax === 1, `10 S-92 W&B — MFD UTIL AGW 와 같은 총중량 · 최대(${S9.mtow}kg) · 승객을 바꾸면 AGW 칸도`);
  t.ok(S9.agw, '10 S-92 W&B — 공용 셈(wbCalc · 단순화 19)에 AGW 총중량 · 최대를 넘겨 예전과 같은 총중량 · 무게중심 · 빈 무게');
  t.ok(/S-92/.test(S9.cl) && S9.wing === 's92', `11 S-92 — 점검표(${S9.cl}) · 같은 하늘 기종 s92`);
  t.ok(S9.ref && S9.ref.join(',') === '40,30,50' && /REF 50 FT/.test(S9.txt) && /FWD 40 {2}R 30/.test(S9.txt), `13 S-92 HOVER — 기준점까지 앞 ${S9.ref && S9.ref[0]} · 오른쪽 ${S9.ref && S9.ref[1]}ft · 드리프트 ${S9.ref && S9.ref[2]}ft 를 그린다`);

  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile|WebGL|webgl/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
