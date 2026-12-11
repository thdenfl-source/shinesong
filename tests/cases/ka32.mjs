// Ka-32C(00-aircraft.js 'ka32' · js/62-ka32.js) — 기종 · 사진 배치 계기판(km/h · m · m/s · 가운데 EFIS · 엔진 막대 화면) ·
// 3D 모형(동축 반전 로터 — 위아래 3날개씩 · 꼬리로터 없음) · 성능(VNE 140kt · Vy 65kt) · 센터 콘솔(62b-ka32con.js — 사진대로 · HDG SYS MG/DG) ·
// 떨림(흰수리 AVCS 만큼) · 계기판 가운데 확대(PFD 창 · 조종석은 PFD 팝아웃)
import { writeFileSync } from 'node:fs';
import { reopenApp, appStarted, frames, ticks } from '../lib/env.mjs';
export const name = 'KA-32';
export const ac = 'ka32';   // 처음부터 이 기종으로 연다(tests/run.mjs)

export async function run(page, t) {
  const go = async ac => {
    if (new URL(page.url()).searchParams.get('ac') !== ac) page = await reopenApp(page, { ac });   // 새 탭으로(다시 불러오지 않는다)
    await page.waitForFunction(() => typeof S === 'object' && typeof drawPFD === 'function' && typeof leafMap === 'object', null, { timeout: 20000 });
    await appStarted(page);
  };
  await go('ka32');
  // 경고등(단순화 17) — 공통 그리기(00-console.js lampDraw)가 예전 kaLamp 와 같은 화소
  const LP = await page.evaluate(() => lampDiffAll(kaLamp, lampOldKa, [[44, 16, 'FIRE', true, '#ff3b30'], [44, 16, 'FIRE', false, '#ff3b30'], [60, 14, 'ГЛАВНЫЙ РЕД', true, '#ffd21a'], [30, 10, 'GEN', true, '#3cff6a']]));
  t.ok(LP === 0, `경고등 그리기 — 공통 lampDraw 가 예전 KA-32 등과 같은 화소(다른 화소 ${LP})`);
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
    // 떨림 — 하부 콘솔이 제 것(흰수리 AVCS 스위치 없음)이라 진동이 그대로(0.28 · 흰수리의 25배) 실리던 것을 흰수리 AVCS 만큼으로(공중 · ETL 20kt · 순항 100kt)
    { const ow = fuelWow, sp = S.spd; fuelWow = () => false;
      try { S.spd = 20; o.vibEtl = ckVibAmp(); S.spd = 100; o.vibCr = ckVibAmp(); } finally { fuelWow = ow; S.spd = sp; } }
    return o;
  });
  t.ok(A.vibEtl > 0 && A.vibEtl < 0.02 && A.vibCr < 0.02, `떨림 — 동축 반전 로터 · 진동 흡수 — 흰수리 AVCS 만큼(ETL ${A.vibEtl.toFixed(4)} · 순항 ${A.vibCr.toFixed(4)})`);
  // ── 계기판 가운데(EFIS · 엔진 화면 · 연료) 확대 — PFD 창에서 가운데를 누르면 칸 가득 · 다시 누르면 닫힌다 ──
  await page.evaluate(() => { selectPanel('left', 'pfd', true); drawPFD(); });
  await frames(page);
  const kaPt = (sel, x, y) => page.evaluate(([sel, x, y]) => {
    const c = sel === 'pfd' ? document.getElementById('pfd') : [...document.querySelectorAll(sel)].find(c => c._ka); if (!c || !c._ka) return null;
    const r = c.getBoundingClientRect(), m = c._ka; return { x: r.left + (x * m.a + m.e) * r.width / c.width, y: r.top + (y * m.a + m.f) * r.height / c.height };
  }, [sel, x, y]);
  const P = {};
  let kp = await kaPt('pfd', 740, 520); await page.mouse.click(kp.x, kp.y); await ticks(page, 250);
  P.z1 = await page.evaluate(() => [kaZoom, document.getElementById('pfd')._ka.zoom, Math.round(document.getElementById('pfd')._ka.a * 1000)].join());
  await page.mouse.click(kp.x, kp.y); await ticks(page, 250);
  P.z2 = await page.evaluate(() => String(kaZoom));
  kp = await kaPt('pfd', 270, 300); await page.mouse.click(kp.x, kp.y); await ticks(page, 250);   // 왼쪽(기장) 판 — 확대 안 함
  P.side = await page.evaluate(() => String(kaZoom));
  const a0 = await page.evaluate(() => { ka32SetZoom(false); return document.getElementById('pfd')._ka.a; });
  t.ok(P.z1.startsWith('true,true,') && +P.z1.split(',')[2] > a0 * 1500 && P.z2 === 'false' && P.side === 'false',
    `계기판 가운데 확대 — PFD 창에서 누르면 칸 가득(배율 ${P.z1.split(',')[2] / 1000} · 전체 ${a0.toFixed(3)}) · 다시 누르면 닫기(${P.z2}) · 옆 판은 그대로(${P.side})`);
  t.ok(A.ac === 'ka32' && A.eng === 2 && A.cls && /ka32:true/.test(A.gate) && A.gate.split(',').every(x => x.endsWith(':true')), `?ac=ka32 — KA-32(쌍발) · 시작 화면 버튼 · 기종 그림 (${A.gate})`);
  t.ok(A.scr === 'false,true,true,true,false' && /62-ka32\.js/.test(A.loaded) && /62b-ka32con\.js/.test(A.loaded) && !/48-panther/.test(A.loaded), `화면 — SYSTEM 없음 · CDU · UPPER · LOWER 있음 · 62-ka32.js 만 읽음 (${A.scr} · ${A.loaded})`);
  t.ok(A.vne0 === 140 && A.vne5 === 125 && A.vy === 65 && A.iasMax === 145, `성능 — VNE 140kt(260km/h) · 5,000ft ${A.vne5} · Vy ${A.vy}`);
  t.ok(A.nKa === 1 && A.nAI >= 1 && A.lit > 40 && A.efis > 20 && A.inner === false, `PFD 창 — KA-32 판 한 장 · 가운데 EFIS 에 흰수리 PFD(자세계 ${A.nAI}) · 밝은 점 ${A.lit} · EFIS 색 ${A.efis}`);
  t.ok(A.vs.join() === '-90,0,-180,80' && A.ra.join() === '-150,150,150' && Math.abs(A.ias - 100) < 1e-6, `단위 — 승강계 m/s(${A.vs}) · 전파고도계 m(${A.ra}) · 속도 값 kt 그대로(눈금이 km/h)`);
  t.ok(A.ck === 'ka32', `조종석 — 계기판 한 칸 (${A.ck})`);
  t.ok(A.own === 'ka32' && A.icon && A.m3.body > 1000 && A.m3.blades === 3 && A.m3.coax === 1.55 && A.m3.noTail && Math.abs(A.m3.r - 7.95) < 0.01, `3D — 동축 반전 로터(3날개 둘 · 위아래 · 지름 15.9m · 설계도) · 꼬리로터 없음 · 지도 기호`);
  // ── 해경 도색 — Ka-32 · S-92 모형이 같은 도우미(15-heli3d.js _h3KcgPaint · _h3KcgBadge · _h3KcgDecals · 단순화 19)로 칠한다 ──
  //   띠 · 지붕 경계(cuts)와 자리마다 색은 예전 두 벌(_h3KaPaint · _h3S92Paint 를 따로 짠 것)과 같다
  const LV = await page.evaluate(() => {
    const nm = c => Object.keys(H3C).find(k => H3C[k] === c) || 'x', log = [], d0 = _h3Decal, b0 = _h3KcgBadge, k0 = _h3KcgDecals;
    _h3KcgBadge = (...a) => { log.push('표지'); return b0(...a); };
    _h3KcgDecals = (m, list) => { log.push(list.map(x => x[0]).join('+')); return k0(m, list); };
    _h3Decal = () => {};   // 글씨는 글꼴에 따라 꼭짓점이 달라진다 — 빼고 본다
    try {
      // 해경 표지(금 고리) — 좌우 한 쌍 · 그 자리(가운데 x · z)
      const gold = a => { const L = [], R = []; for (let i = 0; i < a.length; i += 10) if (a[i + 6] === 0.93 && a[i + 7] === 0.74) (a[i + 1] < 0 ? L : R).push([a[i], a[i + 2]]);
        const c = P => P.length ? [0, 1].map(k => +(P.reduce((s, p) => s + p[k], 0) / P.length).toFixed(2)).join('/') : '';
        return L.length === R.length && L.length > 0 ? c(L) + '|' + c(R) : `좌 ${L.length} · 우 ${R.length}`; };
      const ka = _h3BuildBodyKA32(), s9 = _h3BuildBodyS92();
      return { log: log.join(','), kaG: gold(ka), s9G: gold(s9),
        kaP: [[5, 0, 1.5], [0.9, 0, 1.0], [0.5, 0, 1.0], [-1, 0, 1.5], [2, 0, 3.0], [4.5, 0, 3.0]].map(p => nm(_h3KaPaint(p))).join(),
        kaC: JSON.stringify(_h3KaPaint.cuts), s9C: JSON.stringify(_h3S92Paint.cuts) };
    } finally { _h3Decal = d0; _h3KcgBadge = b0; _h3KcgDecals = k0; }
  });
  t.ok(LV.log === '표지,표지,kr+en+122+flag+b505,표지,표지,s92kr+s92en+flag+s92reg', `해경 도색 — Ka-32 · S-92 가 같은 표지 · 글씨 도우미로 만든다 (${LV.log})`);
  t.ok(LV.kaG === '1.62/1.92|1.62/1.92' && LV.s9G === '5.05/1.32|5.05/1.32', `해경 표지 — Ka-32 객실 옆 (${LV.kaG}) · S-92 기수 옆 (${LV.s9G}) 좌우 한 쌍`);
  t.ok(LV.kaP === 'white,red,yellow,blue,red,white' && LV.kaC === '[[[1,0,0.6],0.8],[[1,0,0.6],1.31],[[1,0,0.6],1.95],[[0,0,1],2.8],[[1,0,0],4]]' &&
    LV.s9C === '[[[1,0,1.05],-2.75],[[1,0,1.05],-1.95],[[1,0,1.05],-1.15],[[0,0,1],2.62],[[1,0,0],6.3],[[1,0,0],6.75],[[1,0,0],-8],[[0,0,1],3.9]]',
    `해경 도색 — 뒤로 기운 띠 · 빨간 지붕(Ka-32 ${LV.kaP}) · 경계가 예전과 같다`);
  // ── 센터 콘솔(LOWER CONSOLE) — 사진대로 SVG 한 장 · 누르면 스위치가 바뀌고 · HDG SYS 로 MG/DG · COM/XPDR 은 CDU 값 ──
  const C = await page.evaluate(() => {
    localStorage.removeItem('kaConState'); kaConReset();
    const p0 = panelGet('right'); selectPanel('right', 'lcon', true);
    const host = document.getElementById('kacon'), o = { host: !!host, svg: !!(host && host.querySelector('.kc-svg')) };
    if (!host) return o;
    const hit = k => { const g = host.querySelector(`[data-k="${k}"]`); if (!g) return false; g.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: g.getBoundingClientRect().right - 2 })); return true; };
    o.n = host.querySelectorAll('[data-k]').length;
    o.secs = ['eng1', 'key:Q', 'ball', 'ltLand', 'comXfr', 'xd:0', 'fire1', 'rotDisc', 'pT1', 'st:START', 'hdgSys'].every(k => !!host.querySelector(`[data-k="${k}"]`));
    // 토글 · 덮개 · 레버 — 위치가 바뀌고 기억한다
    hit('ltLand'); hit('ltLand'); o.land = kaCon.ltLand;
    hit('fire1'); o.fire = kaCon.fire1; hit('eng2'); o.eng = kaCon.eng2; hit('rotDisc'); o.rot = kaCon.rotDisc;
    consoleSaveFlush(); o.saved = JSON.parse(localStorage.getItem('kaConState') || '{}').ltLand;
    // HDG SYS — MAG(MG) ↔ GYRO(DG) · SET +
    const r0 = hdgRef; if (hdgRef !== 'MG') toggleHdgRef();
    hit('hdgSys'); o.dg = hdgRef; hit('dgP'); o.err = dgErr;
    kaConRender(true); o.hdgTxt = host.querySelector('[data-d="hdgTxt"]').textContent;
    hit('hdgSys'); o.mg = hdgRef; o.err0 = dgErr;
    if (hdgRef !== r0) toggleHdgRef();
    // COM 헤드 — ⇅ 로 주 · 예비 바꿈 · 노브 오른쪽 +25kHz · XPDR 숫자 +1 · VFR 7000
    const c0 = cduRadio('com1'); hit('comXfr'); const c1 = cduRadio('com1'); hit('comKn'); const c2 = cduRadio('com1');
    o.xfr = c1.act === c0.stb && c1.stb === c0.act; o.kn = Math.abs(+c2.stb - +c1.stb - 0.025) < 1e-6;
    hit('comXfr'); cduSetRadio('com1', c0.act, c0.stb);
    const x0 = cduXpdrCode(); hit('xd:3'); o.xd = cduXpdrCode(); hit('xVfr'); o.vfr = cduXpdrCode(); cduXpdrCode(x0);
    o.x0 = x0;
    // 시동 — ENG 2 고르고 START 를 누르면 횟수 +1
    hit('stSel:ENG 2'); hit('st:START'); o.st = kaCon.stSel + ':' + kaCon.starts;
    kaConRender(true); o.com7 = host.querySelectorAll('[data-d="com"] path').length;
    kaConReset(); selectPanel('right', p0, true);
    return o;
  });
  t.ok(C.host && C.svg && C.secs && C.n > 60, `센터 콘솔 — 사진대로 한 장(엔진 레버 · CDU 자판 · 트랙볼 · 조명판 · COM/XPDR · 화재 · ROTOR DISCONN · 펌프 · 시동 · HDG SYS) · 누를 자리 ${C.n}`);
  t.ok(C.land === 'HOVER' && C.fire === 'ON' && C.eng === 'SHUT OFF' && C.rot === 'DISCONN' && C.saved === 'HOVER', `스위치 — LAND-HOVER ${C.land} · FIRE ${C.fire} · ENG 2 ${C.eng} · ROTOR ${C.rot} · 기억 ${C.saved}`);
  t.ok(C.dg === 'DG' && C.err === 1 && /^GYRO/.test(C.hdgTxt) && C.mg === 'MG' && C.err0 === 0, `HDG SYS — MAG/GYRO 로 MG/DG(${C.dg} → ${C.mg}) · SET + 1° (${C.err}) · 표시 ${C.hdgTxt}`);
  t.ok(C.xfr && C.kn && C.com7 >= 2, `COM 헤드 — ⇅ 주 · 예비 바꿈 · 노브 +25kHz · 빨간 7-seg (${C.com7})`);
  t.ok(/^[0-7]{4}$/.test(C.xd) && C.xd !== C.x0 && C.vfr === '7000', `XPDR 헤드 — 숫자 +1 (${C.x0} → ${C.xd}) · VFR ${C.vfr}`);
  t.ok(C.st === 'ENG 2:1', `시동 — ENG 2 고르고 START (${C.st})`);
  // ── 확대 — Cockpit LOWER CONSOLE 팝아웃에서 판의 빈 곳을 누르면 그 판이 창 가득 · 커진 판의 스위치는 듣는다 · ◀ 전체 콘솔 ──
  //   (팝아웃 창 #ck-pop 도 data-k 를 써서, 그것을 스위치로 잘못 잡아 확대가 안 되던 일이 있었다)
  await page.evaluate(async () => { S.alt = 1500; S.spd = 100; cockpitStart(); await new Promise(r => setTimeout(r, 1500)); });
  // 조종석 계기판 칸(가로로 길어 칸 안에서는 커지지 않는다) — 가운데를 누르면 PFD 팝아웃에 확대해 띄운다 · 칸은 판 한 장 그대로
  kp = await kaPt('#sim-ckpit canvas.ck-scr', 740, 450);
  if (kp) { await page.mouse.click(kp.x, kp.y); await page.waitForFunction(() => ckConPop === 'pfd' && !!document.querySelector('#ck-pop #pfd'), null, { timeout: 8000 }).catch(() => {}); await ticks(page, 250); }
  P.ck = await page.evaluate(() => [kaZoom, ckConPop, !!document.querySelector('#ck-pop #pfd'), document.getElementById('pfd')._ka.zoom, [...document.querySelectorAll('#sim-ckpit canvas.ck-scr')].find(c => c._ka)._ka.zoom].join());
  await page.evaluate(() => { toggleConsolePop(null); ka32SetZoom(false); });
  t.ok(P.ck === 'true,pfd,true,true,false', `조종석 — 계기판 가운데 누르면 PFD 팝아웃에 확대(${P.ck})`);
  await page.evaluate(async () => { toggleConsolePop('lcon'); await new Promise(r => setTimeout(r, 600)); });
  const svgPt = (x, y) => page.evaluate(([x, y]) => {
    const b = document.querySelector('#kacon .kc-svg').getBoundingClientRect(), [vx, vy, vw, vh] = KC_ZM.vb, k = Math.min(b.width / vw, b.height / vh);
    return { x: b.left + (b.width - vw * k) / 2 + (x - vx) * k, y: b.top + (b.height - vh * k) / 2 + (y - vy) * k };
  }, [x, y]);
  const Z = { pop: await page.evaluate(() => ckConPop + ':' + !!document.querySelector('#ck-pop #kacon')) };
  let q = await svgPt(270, 690); await page.mouse.click(q.x, q.y); await page.waitForFunction(() => !KC_ZM.busy, null, { timeout: 3000 }).catch(() => {});
  Z.z1 = await page.evaluate(() => [kaConZoomed(), Math.round(KC_ZM.vb[2]), getComputedStyle(document.querySelector('#kacon .kc-back')).display].join(':'));
  // 커진 COM 판으로 옮겨 ⇅ 를 누르면 주파수가 바뀐다
  await page.evaluate(() => kaConZoom('com', 0));
  const c0 = await page.evaluate(() => cduRadio('com1'));
  q = await svgPt(666, 877); await page.mouse.click(q.x, q.y); await page.waitForFunction(a => cduRadio('com1').act !== a, c0.act, { timeout: 5000 }).catch(() => {});
  const c1 = await page.evaluate(() => cduRadio('com1'));
  Z.xfr = c1.act === c0.stb; await page.evaluate(c => cduSetRadio('com1', c.act, c.stb), c0);
  // 판 밖(빈 바닥)을 누르면 전체로
  q = await svgPt(612, 800); await page.mouse.click(q.x, q.y); await page.waitForFunction(() => !KC_ZM.busy, null, { timeout: 3000 }).catch(() => {});
  Z.out = await page.evaluate(() => String(kaConZoomed()) + ':' + KC_ZM.vb.join(','));
  await page.evaluate(() => { toggleConsolePop(null); try { exitSolo(); } catch (e) { /* 그만 */ } try { if (simModeOn) toggleSimMode(false); } catch (e) { /* 절차 훈련판 */ } });
  t.ok(Z.pop === 'lcon:true' && /^ball:\d+:block$/.test(Z.z1) && +Z.z1.split(':')[1] < 700 && Z.xfr && Z.out === 'null:0,0,980,1380',
    `확대 — Cockpit 팝아웃에서 판 누르면 그 판만(${Z.z1}) · 커진 COM ⇅ 듣는다(${Z.xfr}) · 판 밖이면 전체(${Z.out})`);
  // 사람이 볼 그림(KA_SHOT=경로 — 검사에서는 쓰지 않는다)
  t.eq(await page.evaluate(() => [!!document.querySelector('#sim-ckpit #ck-frm-ka32'), !document.querySelector('#sim-ckpit #ck-frm-s92'), simEyeM()].join()), 'true,true,3.3',
    '조종석 창틀 — KA-32 평면 유리(눈썹 창 가로대 · 곧은 문 기둥 · 발밑 창 틀) · 눈높이 3.3m');
  t.eq(await page.evaluate(() => sndFiles().gnd + ' ' + sndFiles().air), 'sounds/ka32-ground.mp3 sounds/ka32-flight.mp3', '소리 — 동축 반전 합성 소리(tools/sounds/ka32-synth.py)');
  // 동축 반전 특성(14-simmode.js simHand · simCoax) — 꼬리로터 현상이 없고 · 오토로테이션 저속에서 페달이 거꾸로 · 속도가 붙으면 방향타
  const CX = await page.evaluate(() => {
    const rc0 = rotorChar; rotorChar = true; rcOpt.collYaw = true;
    const o = { ty: simHandTy(), coax: simCoax(), collYaw: rcYawRate(1), hover: simCoaxYawK(70, 0), auto: simCoaxYawK(5, 0), autoFast: simCoaxYawK(5, 80),
      trL: simTrTq({ yaw: -1 }, 0), trR: simTrTq({ yaw: 1 }, 0) };
    rotorChar = rc0;
    simTrFailSet('drive'); o.trFail = simTrFail; simTrFailSet(null);
    return o;
  });
  t.ok(CX.ty === 'ka32' && CX.coax && CX.collYaw === 0 && CX.trFail === null,
    `KA-32 동축 반전 — 컬렉티브를 움직여도 토크 반작용 요가 없고(${CX.collYaw}) · 꼬리로터 고장은 걸리지 않는다(${CX.trFail})`);
  t.ok(CX.hover === 1 && CX.auto < 0 && CX.autoFast > 0 && CX.trL === CX.trR && CX.trL > 0,
    `페달 — 호버 ${CX.hover} · 오토로테이션 저속 ${CX.auto.toFixed(2)}(거꾸로) · 80kt ${CX.autoFast.toFixed(2)}(방향타) · 차동 피치 토크는 좌우 같다(${CX.trL.toFixed(1)}/${CX.trR.toFixed(1)})`);
  if (process.env.KA_SHOT) {
    const b64 = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 1400; c.height = 600; ka32DrawTo(c); return c.toDataURL('image/png').split(',')[1]; });
    writeFileSync(process.env.KA_SHOT, Buffer.from(b64, 'base64'));
    // 센터 콘솔
    await page.evaluate(() => { selectPanel('right', 'lcon', true); kaConRender(true); });
    await frames(page, 3);
    const kb = await page.evaluate(() => { const b = document.getElementById('kacon').getBoundingClientRect(); return { x: b.left, y: b.top, width: b.width, height: b.height }; });
    await page.screenshot({ path: process.env.KA_SHOT.replace(/\.png$/, '-con.png'), clip: kb });
    await page.evaluate(() => selectPanel('right', 'map', true));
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
