// S-92A(00-aircraft.js 's92' · 흰수리 갈래) — 기종 · 성능(VNE 165kt · Vy 80kt) · 3D 모형(15c-heli3d-s92.js — 4날개 · 꼬리로터 · 스폰슨 · 접이식 바퀴) ·
// 조종석(63-s92.js · 15b-ckpit.js — eIPP 계기판 모양: 세로 DU 다섯 · 양끝 MWS · 혹 위 소화 T 손잡이 · 예비 계기) · 조종간(사이클릭 · 컬렉티브) ·
// 오버헤드 · 센터 페디스털 · 사이드 콘솔(63b-s92con.js — eIPP 배치 그대로 · 흰수리 스위치 값 · FCP 함수와 이어진다 · 토글은 누른 쪽으로 · 판 확대)
import { writeFileSync } from 'node:fs';
import { reopenApp, appStarted } from '../lib/env.mjs';
export const name = 'S-92';
export const ac = 's92';   // 처음부터 이 기종으로 연다(tests/run.mjs)

export async function run(page, t) {
  const go = async ac => {
    if (new URL(page.url()).searchParams.get('ac') !== ac) page = await reopenApp(page, { ac });   // 새 탭으로(다시 불러오지 않는다)
    await page.waitForFunction(() => typeof S === 'object' && typeof drawPFD === 'function' && typeof leafMap === 'object', null, { timeout: 20000 });
    await appStarted(page);
  };
  const errs = [];
  page.on('pageerror', e => errs.push(String(e && e.message || e)));
  await go('s92');
  // 경고등(단순화 17) — 공통 그리기(00-console.js lampDraw · S92_LAMP)가 예전 차양 등과 같은 화소(켜짐 빛 · PRESS TO RESET)
  const LP = await page.evaluate(() => lampDiffAll((g, ...r) => lampDraw(g, ...r, S92_LAMP), lampOldS92,
    [[26, 18, 'MASTER WARN', true, '#ff2a1f'], [26, 18, 'MASTER WARN', false, '#ff2a1f'], [26, 18, 'MASTER CAUT', true, '#ffb000'], [26, 18, 'MASTER CAUT', false, '#ffb000']]));
  t.ok(LP === 0, `경고등 그리기 — 공통 lampDraw 가 예전 S-92 차양 등과 같은 화소(다른 화소 ${LP})`);
  const A = await page.evaluate(() => {
    const o = { ac: AC_TYPE, eng: acInfo().engines, cls: document.documentElement.classList.contains('ac-s92') && acIs('aw189'),
      gate: [...document.querySelectorAll('.gate-ac-btn')].map(b => b.dataset.ac + ':' + !!b.querySelector('.gate-ac-ico svg')).join(','),
      scr: [acScrOk('sysp'), acScrOk('cdu'), acScrOk('ovhd'), acScrOk('lcon')].join(','),
      loaded: acLoadInfo().filter(s => s.st === 'load').map(s => s.src.replace(/\?.*$/, '')).join(','),
      vne0: simVne(0), vne5: simVne(5000), vy: perfVy(), iasMax: simIasMax(), own: H3_OWN, icon: acIconSvg() === AC_ICON_S92,
      dw: downwashAc().join(','), ck: CKPIT_SCR.map(s => s.k).join(',') };
    const SP = H3_SPECS.s92;
    o.m3 = { body: _h3BuildBodyS92().length / 10, gear: _h3BuildGearS92().length / 10, blades: SP.rotor.blades, r: SP.rotor.r, tr: SP.tail.r, ty: SP.tail.y };
    // 도색 — 기수 흰 · 레이돔 짙은 회색 · 뒤 띠 빨강 → 노랑 → 파랑 · 꼬리 기둥 위 빨강
    const nm = c => Object.keys(H3C).find(k => H3C[k] === c);
    o.paint = [[6.9, 0, 1.2], [3, 0, 1.5], [-2.6, 0, 1.3], [-3.4, 0, 1.3], [-4.6, 0, 1.6], [-6, 0, 2.5], [-8.6, 0, 4.4], [2, 0, 3.0]].map(p => nm(_h3S92Paint(p))).join(',');
    // 차양 — 그림이 그려지고(밝은 점) · 소화 T 손잡이(누르면 ARM / 다시 IN) · 주경고 승인
    const c = document.createElement('canvas'); c.width = 1600; c.height = 200; s92GlareDraw(c);
    { const d = c.getContext('2d').getImageData(0, 0, 1600, 200).data; let lit = 0; for (let i = 0; i < d.length; i += 4 * 37) if (d[i] > 120) lit++; o.glare = lit; }
    const f0 = ovhdGet('fire1'); s92GlareAct('fire1'); o.t1 = ovhdGet('fire1'); s92GlareAct('fire1'); o.t1b = ovhdGet('fire1'); ovhdSet('fire1', f0);
    s92GlareAct('apuFire'); o.ta = ovhdGet('apuFire'); s92GlareAct('apuFire'); o.tab = ovhdGet('apuFire');
    const st = document.createElement('canvas'); st.width = 300; st.height = 300; s92StbyDraw(st);
    { const d = st.getContext('2d').getImageData(0, 0, 300, 300).data; let blue = 0; for (let i = 0; i < d.length; i += 4 * 13) if (d[i + 2] > 150 && d[i] < 100) blue++; o.stby = blue; }
    // 착륙장치 — 땅에서는 올라가지 않는다 · 공중이면 올라가고 3D 바퀴를 감춘다
    o.g0 = s92GearSet(false) + ':' + s92GearDown();
    const sm = simModeOn, og = _simOnGnd; simModeOn = true; _simOnGnd = false;
    try { o.g1 = s92GearSet(false) + ':' + s92GearDown(); o.gl = s92GlareState().gear; s92GearSet(true); o.g2 = s92GearDown(); } finally { simModeOn = sm; _simOnGnd = og; }
    // 조종간 — S-92 그림 · HOIST SHEAR 덮개(두 번) · EMER FLOATS 덮개
    o.grip = (s92GripHtml().match(/data-kg="/g) || []).length;
    kgPress('hcut'); o.cut0 = ovhdState.cableCut; kgPress('hcut'); o.cut1 = ovhdState.cableCut; kgPress('hcut'); o.cut2 = ovhdState.cableCut;
    kgPress('float'); o.fl0 = s92s.floatArm; kgPress('float'); o.fl1 = s92s.floatArm + ':' + ovhdGet('fltArmSw'); kgPress('float'); o.fl2 = s92s.floatArm;
    return o;
  });
  t.ok(A.ac === 's92' && A.eng === 2 && A.cls && /s92:true/.test(A.gate) && A.gate.split(',').every(x => x.endsWith(':true')), `?ac=s92 — S-92A(쌍발 · 흰수리 갈래) · 시작 화면 버튼 · 기종 그림 (${A.gate})`);
  t.ok(A.scr === 'true,false,true,true' && /63-s92\.js/.test(A.loaded) && /63b-s92con\.js/.test(A.loaded) && !/62-ka32|48-panther/.test(A.loaded), `화면 — SYSTEM · UPPER · LOWER(CDU 창은 없다 ${A.scr}) · 63-s92 파일만 읽음 (${A.loaded})`);
  t.ok(A.vne0 === 165 && A.vne5 === 150 && A.vy === 80 && A.iasMax === 170 && A.dw === '17.17,1.3', `성능 — VNE 165kt · 5,000ft ${A.vne5} · Vy ${A.vy} · 하강풍 로터 지름 ${A.dw}`);
  t.ok(A.own === 's92' && A.icon && A.m3.body > 3000 && A.m3.gear > 100 && A.m3.blades === 4 && Math.abs(A.m3.r - 8.585) < 1e-6 && A.m3.tr === 1.675 && A.m3.ty > 0,
    `3D — 4날개 주로터(지름 17.17m) · 꼬리로터 오른쪽(3.35m) · 스폰슨 · 접이식 바퀴(${A.m3.gear}) · 꼭짓점 ${A.m3.body} · 지도 기호`);
  t.ok(A.paint === 'dark,white,red,yellow,blue,blue,red,red', `도색 — 레이돔 · 흰 기수 · 빨강/노랑/파랑 띠 · 파란 꼬리 · 꼬리 기둥 위 빨강 · 붉은 지붕 (${A.paint})`);
  t.ok(A.ck === 'pfd,map,s92R,map,pfd,s92G', `조종석 — DU 다섯(PFD · MFD · 가운데 가로 RADAR · MFD · PFD) · 계기판 윗부분(MWS · 소화 T 손잡이 · 예비 계기) (${A.ck})`);
  t.ok(A.glare > 30 && A.t1 === 'ARM' && A.t1b === 'UNARMED' && A.ta === 'PULLED' && A.tab === 'IN' && A.stby > 50,
    `차양 — 주경고 · 주의등 · LDG GEAR 램프(밝은 점 ${A.glare}) · 소화 T 손잡이 #1 ${A.t1} → ${A.t1b} · APU ${A.ta} → ${A.tab} · 예비 자세계(${A.stby})`);
  t.ok(A.g0 === 'false:true' && A.g1 === 'true:false' && A.gl === 'UP' && A.g2 === true, `착륙장치 — 땅에서는 올라가지 않음(${A.g0}) · 공중이면 UP(${A.g1}) · 다시 DOWN`);
  t.ok(A.grip >= 18 && A.cut0 !== 'CUT' && A.cut1 === 'CUT' && A.cut2 === 'NORM' && A.fl0 === 'OFF' && A.fl1 === 'ARMED:ARMED' && A.fl2 === 'OFF',
    `조종간 — 단추 ${A.grip} · HOIST SHEAR 덮개 열고 다시 누르면 절단(${A.cut1}) · EMER FLOATS 덮개 · ARM(${A.fl1})`);

  // ── 오버헤드(UPPER) — SVG 한 장 · 흰수리 스위치 값과 이어진다 ──
  const hitIn = (hid, k, side = 1) => page.evaluate(([hid, k, side]) => {
    const host = document.getElementById(hid), g = host && host.querySelector(`[data-k="${CSS.escape(k)}"]`); if (!g) return false;
    const b = g.getBoundingClientRect();
    // side −1 — 왼쪽 위(노브 −1 · 토글 위로) · +1 — 오른쪽 아래(노브 +1 · 토글 아래로)
    g.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: side < 0 ? b.left + 2 : b.right - 2, clientY: side < 0 ? b.top + 2 : b.bottom - 2, pointerType: 'mouse' }));
    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));   // 놓기(누르고 있으면 되풀이하는 단추 — NPX CHAN · SQ)
    return true;
  }, [hid, k, side]);
  await page.evaluate(() => { localStorage.removeItem('s92ConState'); s92ConReset(); selectPanel('right', 'ovhd', true); });
  await page.waitForFunction(() => { const h = document.getElementById('S92OV'); return h && h.dataset.built; }, null, { timeout: 5000 }).catch(() => {});
  const O = { n: await page.evaluate(() => document.querySelectorAll('#S92OV [data-k]').length) };
  O.b0 = await page.evaluate(() => ovhdGet('batt')); await hitIn('S92OV', 'batt'); O.b1 = await page.evaluate(() => ovhdGet('batt')); await hitIn('S92OV', 'batt');
  await hitIn('S92OV', 'ecl1:IDLE'); O.e1 = await page.evaluate(() => ovhdGet('pcd1') + ':' + s92ConGet('ecl1'));
  await hitIn('S92OV', 'ecl1:STOP'); O.e2 = await page.evaluate(() => ovhdGet('pcd1') + ':' + s92ConGet('ecl1'));
  await hitIn('S92OV', 'start1'); O.e3 = await page.evaluate(() => ovhdGet('pcd1'));
  await hitIn('S92OV', 'ecl1:FLY'); O.e4 = await page.evaluate(() => ovhdGet('pcd1'));
  O.f0 = await page.evaluate(() => ovhdGet('fuel1') + ':' + s92ConGet('fuelSel1'));
  await hitIn('S92OV', 'fuelSel1', -1); O.f1 = await page.evaluate(() => ovhdGet('fuel1') + ':' + s92ConGet('fuelSel1'));
  await hitIn('S92OV', 'fuelSel1', -1); O.f2 = await page.evaluate(() => ovhdGet('fuel1') + ':' + s92ConGet('fuelSel1'));
  await hitIn('S92OV', 'fuelSel1', 1); O.f3 = await page.evaluate(() => ovhdGet('fuel1') + ':' + s92ConGet('fuelSel1'));
  // LIFE RAFT JETT — 덮개(처음 누름은 덮개만) · AC GEN RESET — 놓으면 돌아오는 자리(값은 그대로)
  await hitIn('S92OV', 'raftJ'); O.d1 = await page.evaluate(() => s92ConGet('raftJ') || 'NORM'); await hitIn('S92OV', 'raftJ'); O.d2 = await page.evaluate(() => s92ConGet('raftJ'));
  await page.evaluate(() => { s92c.raftJ = 'NORM'; });
  // AC GEN — ON 에서 위 반을 누르면 한 칸씩(OFF → RESET) · RESET 은 놓으면 돌아오는 자리(값은 OFF 그대로)
  O.g0 = await page.evaluate(() => ovhdGet('gen1')); await hitIn('S92OV', 'gen1', -1); O.g1 = await page.evaluate(() => s92ConGet('gen1') + ':' + ovhdGet('gen1'));
  await hitIn('S92OV', 'gen1', -1); O.gm = await page.evaluate(() => s92ConGet('gen1') + ':' + ovhdGet('gen1'));
  await page.evaluate(() => ovhdSet('gen1', 'ON'));
  // FIRE EXTG(덮개 3단) — 흰수리 FIRE EXTGH 와 같은 스위치 · #1 T-HANDLE(ARM) 하고 RESERVE 로 → 2번 병이 나간다(36a-fire.js)
  O.fx = await page.evaluate(() => { fireReset(); fireStart('e1', 1); s92GlareAct('fire1'); return ''; });
  await hitIn('S92OV', 'fireExt', -1); await hitIn('S92OV', 'fireExt', -1);            // 덮개 · 위(RESERVE)
  O.fx = await page.evaluate(() => { const o = ovhdGet('fireExtRes') + ':' + s92ConGet('fireExt') + ':' + fireSys.btl.MAIN + ':' + fireSys.btl.RESERVE;
    ovhdGuardSet('fireExtRes', false); ovhdSet('fire1', 'UNARMED'); fireReset(); return o; });
  await hitIn('S92OV', 'pitot'); O.p = await page.evaluate(() => ovhdGet('pitotHeat'));
  await hitIn('S92OV', 'ai1'); O.ai = await page.evaluate(() => ovhdGet('engAi1')); await hitIn('S92OV', 'ai1');
  await hitIn('S92OV', 'logo'); O.logo = await page.evaluate(() => { consoleSaveFlush(); return JSON.parse(localStorage.getItem('s92ConState') || '{}').logo; });
  await page.evaluate(() => s92ConRender('S92OV', true));
  O.lev = await page.evaluate(() => { const e = document.querySelector('#S92OV [data-d="batt"][data-tog]'); return e ? e.dataset.tog + ':' + e.querySelectorAll('line').length : 'none'; });
  t.ok(O.n > 60 && O.b0 === 'ON' && O.b1 === 'OFF', `오버헤드 — 한 장(누를 자리 ${O.n}) · BATT 는 흰수리 BATT(${O.b0} → ${O.b1}) · 레버 그림(${O.lev})`);
  t.ok(O.e1 === 'IDLE:IDLE' && O.e2 === 'OFF:STOP' && O.e3 === 'IDLE' && O.e4 === 'FLY', `엔진 조종 레버 — IDLE(${O.e1}) · STOP(${O.e2} — 흰수리 PCD OFF) · START 로 IDLE(${O.e3}) · FLY`);
  t.ok(O.f0 === 'OPEN:DIRECT' && O.f1 === 'OPEN:XFD' && O.f2 === 'CLOSE:OFF' && O.f3 === 'OPEN:XFD' && O.d1 === 'NORM' && O.d2 === 'JETT' && O.p !== 'AUTO' && O.ai === 'ON' && O.logo === 'ON',
    `연료 OFF/XFD/DIRECT — 위 반을 누르면 위로(${O.f0} → ${O.f1} → ${O.f2} → ${O.f3}) · LIFE RAFT JETT 덮개(${O.d1} → ${O.d2}) · PITOT HT ${O.p} · ENG ANTI-ICE ${O.ai} · LOGO 기억 ${O.logo}`);
  t.ok(O.fx === 'RESERVE:RESERVE:true:false', `FIRE EXTG — 덮개 열고 RESERVE 쪽 → 흰수리 FIRE EXTGH RESERVE · ARM 된 #1 에 2번 병 방출 (${O.fx})`);
  t.ok(O.g0 === 'ON' && O.g1 === 'OFF:OFF' && O.gm === 'RESET:OFF' && O.lev === 'v:2', `AC GEN NO 1 — 한 칸씩 · RESET 은 잠깐(${O.g0} → ${O.g1} → ${O.gm}) · 토글 그림(${O.lev})`);

  // ── 센터 페디스털(LOWER) — AFCS 단추 · AP · 무전 · XPDR · 착륙장치 · DG/SLAVED ──
  await page.evaluate(() => selectPanel('right', 'lcon', true));
  await page.waitForFunction(() => { const h = document.getElementById('S92PD'); return h && h.dataset.built; }, null, { timeout: 5000 }).catch(() => {});
  const L = { n: await page.evaluate(() => document.querySelectorAll('#S92PD [data-k]').length) };
  // MSP ALT — S-92 AFCS 는 50 KIAS(Vmin) 아래에서 RALT 말고는 걸지 않는다(63g-s92afcs.js) — 순항 속도로 두고 누른다
  L.alt0 = await page.evaluate(() => { window.__spd0 = S.spd; S.spd = 120; return altHoldOn; }); await hitIn('S92PD', 'mAlt');
  L.alt1 = await page.evaluate(() => altHoldOn + (altHoldOn ? '' : ':' + afcsEngageWhy('alt'))); await hitIn('S92PD', 'mAlt'); await page.evaluate(() => { S.spd = window.__spd0; });
  L.h0 = await page.evaluate(() => selHdg); await hitIn('S92PD', 'kHdg', 1); L.h1 = await page.evaluate(() => selHdg);
  L.ap0 = await page.evaluate(() => ovhdGet('ap1')); await hitIn('S92PD', 'ap1'); L.ap1 = await page.evaluate(() => ovhdGet('ap1')); await hitIn('S92PD', 'ap1');
  const c0 = await page.evaluate(() => cduRadio('com1'));
  await hitIn('S92PD', 'xf:com1'); const c1 = await page.evaluate(() => cduRadio('com1'));
  await hitIn('S92PD', 'tn:L', 1); const c2 = await page.evaluate(() => cduRadio('com1'));
  await page.evaluate(c => cduSetRadio('com1', c.act, c.stb), c0);
  L.xfr = c1.act === c0.stb && c1.stb === c0.act; L.kn = Math.abs(+c2.stb - +c1.stb - 0.025) < 1e-6;
  const x0 = await page.evaluate(() => cduXpdrCode()); await hitIn('S92PD', 'xd:3'); L.xd = await page.evaluate(() => cduXpdrCode()); await page.evaluate(x => cduXpdrCode(x), x0);
  await hitIn('S92PD', 'gear'); L.gear = await page.evaluate(() => s92GearDown());
  L.r0 = await page.evaluate(() => hdgRef); await hitIn('S92PD', 'dgSl'); L.r1 = await page.evaluate(() => hdgRef); await hitIn('S92PD', 'dgSl');
  L.pk0 = await page.evaluate(() => ovhdGet('parkBrake')); await hitIn('S92PD', 'pkBrk'); L.pk = await page.evaluate(() => ovhdGet('parkBrake')); await page.evaluate(v => ovhdSet('parkBrake', v), L.pk0);
  await page.evaluate(() => s92ConRender('S92PD', true));
  L.lamps = await page.evaluate(() => ['nose', 'left', 'right', 'warn'].map(k => document.querySelector(`#S92PD [data-d="gl:${k}"]`).getAttribute('fill') === '#1a1d20' ? 0 : 1).join(''));
  L.disp = await page.evaluate(() => document.querySelector('#S92PD [data-d="rad:com1"]').textContent + '|' + document.querySelector('#S92PD [data-d="fms"]').textContent.slice(0, 20));
  t.ok(L.n > 60 && L.alt0 === false && L.alt1 === 'true' && L.h1 !== L.h0 && L.ap0 !== L.ap1, `페디스털 — 한 장(누를 자리 ${L.n}) · AFCS ALT 단추(${L.alt0} → ${L.alt1}) · HDG 노브(${Math.round(L.h0)} → ${Math.round(L.h1)}) · AP 1(${L.ap0} → ${L.ap1})`);
  t.ok(L.xfr && L.kn && /^[0-7]{4}$/.test(L.xd) && L.xd !== x0 && L.gear === true && L.lamps === '1110' && L.r1 !== L.r0 && L.pk !== L.pk0 && /^(SET|RELEASE)$/.test(L.pk) && /\d{3}\.\d+/.test(L.disp),
    `무전 — COM1 ⇆ · +25kHz · XPDR ${x0} → ${L.xd} · 땅에서 LDG GEAR 그대로 DOWN(등 ${L.lamps}) · COMPASS ${L.r0} → ${L.r1} · PARK BRAKE ${L.pk0} → ${L.pk} · 표시(${L.disp})`);
  // 확대 — 판의 빈 곳을 누르면 그 판만 · ◀ 로 전체
  const Z = await page.evaluate(async () => {
    s92ConZoom('S92PD', 'gear', 0); const a = s92ConZoomed('S92PD') + ':' + document.querySelector('#S92PD .s9-svg').getAttribute('viewBox').split(' ').map(Number).map(Math.round)[2];
    s92ConZoom('S92PD', null, 0); return a + '|' + s92ConZoomed('S92PD');
  });
  t.ok(/^gear:\d+\|null$/.test(Z) && +Z.split(':')[1].split('|')[0] < 300, `페디스털 확대 — LANDING GEAR 판만(${Z})`);
  // FCP 사이 — NPX138(흰수리와 같은 npx 상태) · HF 조절기(주파수 · 채널 · TUNE · VOL OFF)
  const NX = await page.evaluate(() => { const p = { on: npx.on, mn: npx.mn, ch: npx.ch, edit: npx.edit }; npx.on = true; npx.mn = Math.max(1, npx.mn); npx.edit = 'NORM'; npx.scanSw = 'NORM'; npx.msg = null; npx.helpUntil = 0; npx.helpPg = -1; return p; });
  NX.c0 = await page.evaluate(() => npx.ch); await hitIn('S92PD', 'npxChan', 1); NX.c1 = await page.evaluate(() => npx.ch);
  await hitIn('S92PD', 'npxEdit', 1); NX.e1 = await page.evaluate(() => npx.edit); await hitIn('S92PD', 'npxEdit', -1); NX.e2 = await page.evaluate(() => npx.edit);
  NX.lcd = await page.evaluate(() => { s92ConRender('S92PD', true); return document.querySelector('#S92PD [data-d="npxLcd"]').textContent; });
  NX.want = await page.evaluate(() => npxLines().l[0].replace(/[§¶]/g, '').replace(/\s+/g, ''));
  // 모양 — 흰수리 #npx 와 같은 판(480 × 120 · 흰 공 토글이 자리 쪽으로 · 은색 로커 · 큰 흰 SQ · 회색 덮개 노브가 값만큼 돈다)
  NX.look = await page.evaluate(() => {
    const r = document.querySelector('#S92PD .s9-svg'), q = k => r.querySelector(`[data-d="${k}"]`), o = {};
    const d0 = npx.disp; npx.disp = 'TX'; s92ConRender('S92PD', true);
    const ball = q('npxDisp').querySelectorAll('circle'); o.tx = ball.length === 2 && +ball[1].getAttribute('cx') - +ball[0].getAttribute('cx') === 6;
    npx.disp = d0; s92ConRender('S92PD', true);
    o.panel = !!r.querySelector('rect[width="480"][height="120"]');
    o.rock = /npx\w*-rk/.test(q('npxChan').getAttribute('fill') || '') && +q('npxChan').getAttribute('rx') === 8;
    o.sq = /npx\w*-sq/.test(q('npxSq').getAttribute('fill') || '') && +q('npxSq').getAttribute('r') === 13;
    o.mn = q('npxMn').getAttribute('transform') || '';
    return o;
  });
  await page.evaluate(p => { npx.ch = p.c0; npx.on = p.on; npx.mn = p.mn; npxRender(); }, NX);
  t.ok(NX.c1 === NX.c0 % 99 + 1 && NX.e1 === 'ST' && NX.e2 === 'NORM' && NX.lcd.replace(/\s+/g, '').includes(NX.want.slice(0, 6)),
    `NPX138 — CHAN +(${NX.c0} → ${NX.c1}) · EDIT(${NX.e1} → ${NX.e2}) · LCD '${NX.lcd.trim().slice(0, 24)}'`);
  t.ok(NX.look.panel && NX.look.tx && NX.look.rock && NX.look.sq && /^rotate\(-?\d/.test(NX.look.mn),
    `NPX138 — 흰수리와 같은 모양(판 480×120 · 토글 공 · 은색 로커 · 흰 SQ · 노브 ${NX.look.mn})`);
  const HF = {};
  HF.f0 = await page.evaluate(() => s92HfFreq()); await hitIn('S92PD', 'hfTn', 1); HF.f1 = await page.evaluate(() => s92HfFreq());
  HF.tune = await page.evaluate(() => { s92ConRender('S92PD', true); return document.querySelector('#S92PD [data-d="hfDisp"]').textContent; });
  await hitIn('S92PD', 'hfkCm'); await hitIn('S92PD', 'hfTn', 1); HF.ch = await page.evaluate(() => s92c.hfCh + ':' + s92HfFreq());
  await hitIn('S92PD', 'hfkMode'); HF.mode = await page.evaluate(() => s92c.hfMode);
  await page.evaluate(() => { s92c.hfVol = 0; s92ConRender('S92PD', true); }); HF.off = await page.evaluate(() => s92HfOn() + ':' + document.querySelector('#S92PD [data-d="hfDisp"]').textContent.trim());
  await page.evaluate(() => { s92c.hfVol = 5; s92c.hfCm = 'FREQ'; s92c.hfCh = 1; s92c.hfF = 2182; s92c.hfMode = 'USB'; });
  t.ok(HF.f0 === 2182 && HF.f1 === 3182 && /TUNE/.test(HF.tune) && /3182\.0 KHZ/.test(HF.tune) && HF.ch === '2:4125' && HF.mode === 'LSB' && HF.off === 'false:',
    `HF 조절기 — TUNE +1000(${HF.f0} → ${HF.f1}) · 표시(${HF.tune.trim()}) · CH(${HF.ch}) · MODE ${HF.mode} · VOL OFF(${HF.off})`);

  // ── 조종석(Cockpit) — 캔버스 일곱 · 차양을 누르면 그 자리 일(소화 T 손잡이) · 팝아웃으로 가지 않는다 ──
  await page.evaluate(async () => { S.alt = 1500; S.spd = 100; cockpitStart(); await new Promise(r => setTimeout(r, 1500)); ckpitDraw(); });
  const G = await page.evaluate(() => {
    const cs = [...document.querySelectorAll('#sim-ckpit canvas.ck-scr')], g = cs.find(c => c._s92g);
    if (!g) return { n: cs.length };
    const r = g.getBoundingClientRect();
    return { n: cs.length, x: r.left + r.width * 625 / 1160, y: r.top + r.height * 48 / 146, f0: ovhdGet('fire2') };
  });
  if (G.x) { await page.mouse.click(G.x, G.y); await page.waitForTimeout(150); }
  G.f1 = await page.evaluate(() => ovhdGet('fire2') + ':' + ckConPop);
  await page.evaluate(() => ovhdSet('fire2', 'UNARMED'));
  t.ok(G.n === 6 && G.f0 === 'UNARMED' && G.f1 === 'ARM:null', `조종석 — 캔버스 ${G.n} · 차양의 #2 ENG 소화 T 손잡이 누르면 ${G.f1}(팝아웃 안 띄움)`);
  // ── S-92 PFD(63c-s92pfd.js) — PFD 창 · 조종석 DU 가 eIPP PFD 를 그린다(속도계 · 고도계 바탕 검정 원 · 자세계 하늘) ──
  const PF = await page.evaluate(() => {
    let n = 0; const f = window.s92PfdDraw; window.s92PfdDraw = function (...a) { n++; return f.apply(this, a); };
    const c = document.createElement('canvas'); c.width = 600; c.height = 800; c.dataset.noFcp = '1';
    S.pit = 0; S.bnk = 0; drawPfdTo(c); ckpitDraw();
    window.s92PfdDraw = f;
    const px = (x, y) => [...c.getContext('2d').getImageData(x, y, 1, 1).data].slice(0, 3);
    const dark = p => p[0] + p[1] + p[2] < 120, blue = p => p[2] > 150 && p[2] > p[0] + 60;
    const anyDark = (cx, cy) => [[-50, 40], [50, 40], [-45, -45], [45, -45]].some(([dx, dy]) => dark(px(cx + dx, cy + dy)));
    return { n, ias: anyDark(98, 206), alt: anyDark(502, 206), sky: blue(px(300, 120)), hsi: dark(px(300, 700)) };
  });
  t.ok(PF.n >= 2 && PF.ias && PF.alt && PF.sky, `S-92 PFD — 그린 곳 ${PF.n}(PFD · 조종석 DU) · 둥근 속도계 ${PF.ias} · 고도계 ${PF.alt} · 자세계 하늘 ${PF.sky}`);

  // ── 조종석 ON — 콘솔 넷이 실기 자리에(오버헤드 · 페디스털 · 좌우 사이드) · 누르면 그 콘솔을 크게 띄워 조작 ──
  const CV = await page.evaluate(async () => {
    const o = {}, ids = ['ov', 'ped', 'sL', 'sR'], box = id => { const b = document.getElementById('ck-s9-' + id).getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map(Math.round); };
    o.n = ids.filter(id => document.getElementById('ck-s9-' + id)).length;
    if (o.n < 4) return o;
    const B = Object.fromEntries(ids.map(id => [id, box(id)])), sb = document.getElementById('sim-ckpit').getBoundingClientRect();
    o.place = B.ov[1] <= sb.top + 2 && B.ped[0] > B.sL[0] + B.sL[2] && B.sR[0] > B.ped[0] + B.ped[2] && B.ped[1] > B.ov[1] + B.ov[3] && B.sL[0] < sb.left + sb.width * 0.1;
    // 그림이 판 값을 따른다 — 오버헤드의 BATT 토글 그림
    const art = () => (document.querySelector('#ck-s9-ov [data-d="batt"][data-tog]') || {}).innerHTML || '';
    const a0 = art(); s92ConSet('batt', s92ConGet('batt') === 'ON' ? 'OFF' : 'ON'); s92ConRenderAll(true); o.live = art() !== a0 && art() !== '';
    s92ConSet('batt', s92ConGet('batt') === 'ON' ? 'OFF' : 'ON'); s92ConRenderAll(true);
    s92CkOpen('ped'); await new Promise(r => setTimeout(r, 500));
    o.ped = ckConPop + ':' + !!document.querySelector('#ck-pop-host #S92PD') + ':' + !!S9_SHEETS.S92PD.zm.reg;
    s92CkOpen('sL'); await new Promise(r => setTimeout(r, 400));
    o.sl = ckConPop + ':' + !!document.querySelector('#ck-pop-host #S92SL .s9-svg');
    o.d0 = hdgRef;
    return o;
  });
  // 왼쪽 사이드 콘솔 판(돌려 놓은 한 짝 · 앞이 오른쪽) — COMPASS DG/SLAVED 토글을 누르면 방향 기준이 바뀐다
  if (CV.sl && CV.sl.endsWith(':true')) {
    const r = await page.evaluate(() => { const g = document.querySelector('#S92SL [data-k="dgSl"]'); if (!g) return null; const b = g.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + 3 }; });
    if (r) { await page.mouse.click(r.x, r.y); await page.waitForTimeout(150); }
    CV.d1 = await page.evaluate(() => hdgRef);
    await page.evaluate(() => { if (hdgRef !== 'MG') toggleHdgRef(); toggleConsolePop(null); });
  }
  t.ok(CV.n === 4 && CV.place && CV.live, `조종석 콘솔 넷 — ${CV.n}개 · 실기 자리(위 오버헤드 · 아래 가운데 페디스털 · 양옆 사이드) ${CV.place} · 판 값을 따라 그림이 바뀜 ${CV.live}`);
  t.ok(CV.ped === 'lcon:true:true' && CV.sl === 's92sl:true' && CV.d0 !== CV.d1, `콘솔을 누르면 크게 — 페디스털(${CV.ped}) · 왼쪽 사이드(${CV.sl}) · COMPASS 토글 ${CV.d0} → ${CV.d1}`);
  // ── S-92 DU(63d-s92du.js) — 베젤 라인 셀렉트 키 · 화면 단추(PFD NAV EICAS …) · 메뉴(REF ▸ · BACK) · EICAS · NAV · 조종석 키 · FCP 감춤 ──
  const DU = await page.evaluate(async () => {
    const o = {};
    o.cold = [...S92D_IDS.map(k => S92D_COLD[k]), s92FdSel()].join(',') + '|' + S92D_IDS.map(k => k === S92D_RDR ? 'RADAR' : s92du[k].pg).join(',');   // 전원 넣을 때 — 왼쪽부터 PFD · NAV · RADAR · EICAS · PFD · FD SELECT 2 · 앱을 열면 그대로
    o.fcp = [...document.querySelectorAll('#pfd-wrap .ctrl-bar, #fcp-simple, #pfd-sk')].every(e => e.offsetHeight === 0);
    // 창 베젤 — 캔버스를 눌러(pointerdown) 키가 듣는다
    const c = document.createElement('canvas'); c.width = 460; c.height = 570;
    c.style.cssText = 'position:fixed;left:0;top:0;width:460px;height:570px;z-index:99999'; document.body.appendChild(c);
    const g = c.getContext('2d');
    s92DuPaint(g, c, 0, 0, 460, 570, 'du4', true); _s92dBind(c, () => 'du4');
    const L = _s92dLay.get(c), B = S92_BEZ, at = (u, v) => [L.bx + u * L.k, L.by + v * L.k];
    const press = (u, v) => { const [x, y] = at(u, v); c.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y, bubbles: true })); c.dispatchEvent(new PointerEvent('pointerup', { clientX: x, clientY: y, bubbles: true })); };
    o.hit = [s92DuHit(...at(78, 11), L), s92DuHit(...at(B.lx, B.side[0]), L), s92DuHit(...at(B.rx, B.side[5]), L), s92DuHit(...at(B.bot[3], B.by), L), s92DuHit(...at(B.rx, 44), L), s92DuHit(...at(13, 13), L)].join(',');
    const pg0 = s92du.du4.pg;
    press(78, 11); o.nav = s92du.du4.pg;                       // NAV 단추
    const r0 = s92du.nav.rng; press(B.lx, B.side[0]); o.rng = r0 + '→' + s92du.nav.rng;   // L1 RNG +
    press(B.lx, B.side[1]); o.rngB = s92du.nav.rng;            // L2 RNG −
    press(B.rx, B.side[4]); o.navCtl = s92du.du4.menu;         // R5 CTL ▸
    press(B.lx, B.side[0]); o.terInhb = s92du.nav.terInhb; press(B.lx, B.side[0]);   // L1 TER INHB 켜고 끔
    press(B.bot[6], B.by); o.navBack = s92du.du4.menu;         // B7 BACK
    press(104, 11); o.eic = s92du.du4.pg;                      // EICAS 단추
    s92du.du4.pg = pg0; c.remove();
    // PFD 메뉴 — R1 REF ▸ → L1 HDG − · R1 HDG + · B7 BACK
    s92DuKey('du5', 'T:PFD');
    const h0 = selHdg; s92DuKey('du5', 'R1'); o.ref = s92du.du5.menu;
    s92DuKey('du5', 'L1'); s92DuKey('du5', 'L1'); const h1 = selHdg; s92DuKey('du5', 'R1'); const h2 = selHdg;
    o.hdg = ((h0 - h1 + 360) % 360) + ':' + ((h2 - h1 + 360) % 360) + ':' + s92DuKeyRep('du5', 'L1');
    s92DuKey('du5', 'B7'); o.back = s92du.du5.menu;
    s92DuKey('du5', 'B7'); o.hdgTop = selHdg === h2 && s92du.du5.menu === 'TOP';   // TOP 의 빈 키(B7)는 아무 일도 안 한다
    applyDelta('hdg', (h0 - selHdg + 540) % 360 - 180);
    // 계층 — PFD 서브포맷 · OVLY ▸ · HLTH(HUMS ▸ · SUB STAT ▸ · RTN) · UTIL(AGW ENTER · CONFIG ▸ REJECT · RTN) · EICAS OBE
    const v0 = [s92du.pfdFmt, s92du.povl.tcas];
    s92DuKey('du5', 'B2'); o.fmt = s92du.pfdFmt; s92DuKey('du5', 'B1'); o.fmt += ',' + s92du.pfdFmt;
    s92DuKey('du5', 'R4'); o.ovly = s92du.du5.menu; s92DuKey('du5', 'B2'); o.ovly += ',' + s92du.povl.tcas; s92DuKey('du5', 'R4'); o.ovly += ',' + s92du.du5.menu;
    s92du.pfdFmt = v0[0]; s92du.povl.tcas = v0[1];
    // 늦게 읽기 경쟁 — 63e(HLTH · UTIL 메뉴)가 읽히기 전에 그리기가 메뉴를 먼저 만들어도 63e 가 읽힌 뒤에는 키가 듣는다(CI 에서만 났다)
    { const hm = s92HlthMenus; _s92dM = null; s92HlthMenus = undefined; try { _s92dMenu(s92du.du2); } finally { s92HlthMenus = hm; } }
    const m0 = s92du.du2.pg;
    s92DuKey('du2', 'T:HLTH'); s92DuKey('du2', 'B6'); o.hl = s92du.du2.menu; s92DuKey('du2', 'L3'); o.hl += ',' + s92m.hl.hums;
    s92DuKey('du2', 'B6'); o.hl += ',' + s92du.du2.menu; s92DuKey('du2', 'B1'); o.hl += ',' + s92du.du2.menu; s92DuKey('du2', 'B3'); o.hl += ',' + s92du.du2.menu;
    s92DuKey('du2', 'T:UTIL'); o.uf = s92du.uf;
    const pax0 = s92m.ag.pax, gw0 = s92Agw().gw;
    s92DuKey('du2', 'L2'); s92DuKey('du2', 'R1'); s92DuKey('du2', 'R1'); o.agw = s92m.ag.pend; s92DuKey('du2', 'R6'); o.agw += ',' + (s92m.ag.pax - pax0) + ',' + Math.round(s92Agw().gw - gw0);
    s92m.ag.pax = pax0;
    s92DuKey('du2', 'B3'); s92DuKey('du2', 'B2'); const a0 = s92m.cfg.altGw; s92DuKey('du2', 'L1'); o.cfg = s92du.du2.menu + ',' + (!!s92m.cfgP && s92m.cfgP.altGw !== a0);
    s92DuKey('du2', 'R2'); o.cfg += ',' + (s92m.cfgP === null && s92m.cfg.altGw === a0); s92DuKey('du2', 'B7'); o.cfg += ',' + s92du.du2.menu;
    s92DuKey('du2', 'T:EICAS'); const ob0 = s92du.obe; s92DuKey('du2', 'B3'); o.obe = (s92du.obe !== ob0) + ',' + _s92dVal(_s92dItem('du2', 'B3').lbl); s92DuKey('du2', 'B3');
    s92du.du2.pg = m0;
    // EICAS · NAV 그림 — 녹색(막대 · 칸) · 흰(거리 고리)
    const cnt = (pg, f) => { const d = s92du.du2, p0 = d.pg; d.pg = pg; const cc = document.createElement('canvas'); cc.width = 300; cc.height = 400;
      s92DuPaint(cc.getContext('2d'), cc, 0, 0, 300, 400, 'du2', false); d.pg = p0;
      const px = cc.getContext('2d').getImageData(0, 0, 300, 400).data; let n = 0; for (let i = 0; i < px.length; i += 4) if (f(px[i], px[i + 1], px[i + 2])) n++; return n; };
    o.eicG = cnt('EICAS', (r, g2, b) => g2 > 160 && r < 120 && b < 140);
    o.navW = cnt('NAV', (r, g2, b) => r > 200 && g2 > 200 && b > 200);
    o.hlth = cnt('HLTH', (r, g2, b) => g2 > 160 && r < 120);
    o.util = cnt('UTIL', (r, g2, b) => r + g2 + b > 150);
    // 조종석 — 라인 셀렉트 키는 DU 넷(가운데 레이더 DU 없음 · 위 6 · OFF · 양옆 12 · 아래 7 · ± 6) · 누르면 그 DU · DU 를 누르면 SYSTEM 팝아웃에 그 DU
    o.keys = document.querySelectorAll('#sim-ckpit .s9-dukey').length;
    o.rdrKeys = document.querySelectorAll('#sim-ckpit .s9-dukey[data-arg^=\'["du3"\']').length;
    o.rdrBtn = document.querySelectorAll('#sim-ckpit .s9-rdrbtn').length;
    { const c0 = rdr.chart, kd = document.querySelector('#sim-ckpit .s9-rdrkey[data-arg=\'["du3","RB1"]\']'); if (kd) kd.click();
      o.rdrChart = [!!kd, rdr.chart === !c0, document.querySelector('#sim-ckpit .s9-rdrchart').getAttribute('fill') === (rdr.chart ? '#5dff7e' : '#d9dcdf'), s92DuKey('du3', 'L1')].join(); rdrChartSet(c0); }
    // RB2~5 — RANGE · MODE · GAIN · TX(권한이 CABIN 이면 듣지 않는다) · 조종석 단추 글자가 따라온다
    { const k0 = { rng: rdr.rng, mode: rdr.mode, gain: rdr.gain, agc: rdr.agc, tx: rdr.tx, cmd: rdr.cmd, warm: rdr.warm, pwr: rdr.pwr };
      rdr.pwr = true; rdr.warm = 0; rdr.rng = 200; rdr.mode = 'LRS'; rdr.agc = false; rdr.gain = 15; rdr.tx = false;
      const key = n => { const e = document.querySelector(`#sim-ckpit .s9-rdrkey[data-arg='["du3","RB${n}"]']`); if (e) e.click(); return !!e; };
      const lbl = i => { const e = document.querySelector(`#sim-ckpit .s9-rdrlbl[data-i="${i}"]`); return e ? e.textContent : '-'; };
      const ks = [2, 3, 4, 5].map(key).every(Boolean);
      o.rb = [ks, rdr.rng, rdr.mode, rdr.agc ? 'AUTO' : rdr.gain, rdr.tx, lbl(2), lbl(3), lbl(4), lbl(5)].join();
      s92DuKey('du3', 'RB4'); s92DuKey('du3', 'RB4'); s92DuKey('du3', 'RB4'); o.rbAuto = rdr.agc;
      rdr.cmd = 'CABIN'; const r0 = rdr.rng; o.rbCabin = s92DuKey('du3', 'RB2') === false && rdr.rng === r0; rdr.cmd = k0.cmd;
      Object.assign(rdr, k0); }
      o.rdrCmd = `${rdr.cmd},${RDR_CMD_NM[rdr.cmd]},${rdrCkptOk()},${rdrCabinOk()}`;   // 시작 — 조종석 · 전탐석이 권한을 함께(S-92 글자 SHARE)
    const kEl = document.querySelector('#sim-ckpit .s9-dukey[data-arg=\'["du2","T:EICAS"]\']');
    if (kEl) { kEl.click(); o.ckKey = s92du.du2.pg + ':' + s92du.du4.pg; s92DuKey('du2', 'T:NAV'); }
    ckS92Du('du2'); await new Promise(r => setTimeout(r, 300)); o.pop = ckConPop + ':' + s92du.win;
    ckS92Du('du4'); await new Promise(r => setTimeout(r, 200)); o.pop2 = ckConPop + ':' + s92du.win;
    ckS92Du('du4'); await new Promise(r => setTimeout(r, 200)); o.pop3 = String(ckConPop);
    // 따로 움직인다 — 양끝 PFD(du1 · du5) · MFD 둘(du2 · du4) · 거리 · 서브포맷도 저마다
    s92DuKey('du1', 'T:NAV'); o.ind = [s92du.du1.pg, s92du.du5.pg].join();
    s92DuKey('du2', 'T:HLTH'); s92DuKey('du4', 'T:EICAS'); o.ind += '|' + [s92du.du2.pg, s92du.du4.pg].join();
    const n1 = s92du.du1.nav.rng, n2 = s92du.du2.nav.rng; s92DuKey('du1', 'L1'); o.ind += '|' + (s92du.du1.nav.rng !== n1) + ',' + (s92du.du2.nav.rng === n2);
    s92DuKey('du1', 'L2');
    s92DuKey('du1', 'T:PFD'); s92DuKey('du1', 'B2'); o.ind += '|' + s92du.du1.pfdFmt + ',' + s92du.du5.pfdFmt; s92DuKey('du1', 'B1');
    // VIDEO — 누를 때마다 HOIST → EO/IR → MAP → HOIST (DU 마다 따로)
    s92du.du2.vid = 'HOIST'; s92du.du4.vid = 'HOIST'; o.vid = [];
    for (let i = 0; i < 4; i++) { s92DuKey('du2', 'T:VIDEO'); o.vid.push(s92du.du2.vid); }
    { const cc = document.createElement('canvas'); cc.width = 300; cc.height = 400; s92du.du2.vid = 'MAP'; s92DuPaint(cc.getContext('2d'), cc, 0, 0, 300, 400, 'du2', false); s92du.du2.vid = 'HOIST'; }
    o.vid = o.vid.join() + '|' + s92du.du4.vid;
    // HOIST — 호이스트 카메라(화면 밖 3D 지도)가 SYSTEM 창이 HOIST 가 아니어도 살아 있다(종전: 50ms 마다 거둬 까맸다)
    { const sp0 = sysPage; try { sysPageSet('asys_fuel'); } catch (e) { /* */ }
      const cc = document.createElement('canvas'); cc.width = 300; cc.height = 400; s92du.du2.vid = 'HOIST';
      const paint = () => s92DuPaint(cc.getContext('2d'), cc, 0, 0, 300, 400, 'du2', false);
      // 그리는 동안 같은 카메라여야 한다 — 종전에는 거의 매번 다시 만들어 늘 빈 화면이었다(바쁠 때 그래픽 문맥을 한 번 잃는 것은 견딘다)
      // 거둔 까닭(_sarCam.why) — 'gl'(그래픽 문맥을 잃고 3초 안에 안 돌아와 새로 만든 것)은 이 기기(검사기 GPU)의 일이라 세지 않는다.
      //   S-92 가 쓰는데 거둔 것(use · idle · gone · slot)만 센다(종전 '다시 만듦 4' 를 가끔 냈다 — 까닭을 메시지에 남긴다)
      const w0 = Object.assign({}, _sarCam.why), gl0 = mapGlLostN;
      paint(); let m = _sarCam.map, re = 0, lg = '';
      for (let i = 0; i < 10; i++) { await new Promise(r => setTimeout(r, 120)); if (_sarCam.map !== m) { re++; m = _sarCam.map; } lg += _sarCam.map ? 1 : 0; paint(); if (_sarCam.map !== m) { re++; m = _sarCam.map; } }
      const why = Object.entries(_sarCam.why).map(([k, v]) => [k, v - (w0[k] || 0)]).filter(([, v]) => v > 0), gl = (Object.fromEntries(why).gl || 0);
      const ok = !!_sarCam.map && re - 2 * gl <= 1;
      o.hcam = typeof maplibregl === 'undefined' ? 'nogl' : String(ok); if (!ok) o.hcam += ` 다시 만듦 ${re} · ${lg} ${_sarCam.mode} ${sysPage} · 까닭 ${why.map(x => x.join(' ')).join(', ') || '없음'} · 문맥 잃음 ${mapGlLostN - gl0}`; try { sysPageSet(sp0); } catch (e) { /* */ } }
    s92DuKey('du2', 'T:EICAS');
    // 가운데 — 레이더 전용(화면 단추 · 라인 셀렉트 키가 듣지 않는다) · 가로 칸
    o.rdr = [s92du.du3.pg, s92DuKey('du3', 'T:NAV'), s92DuKey('du3', 'L1'), s92du.du3.pg].join();
    const rc = document.querySelector('#sim-ckpit canvas.ck-scr[data-du="du3"]'); o.rdrWide = !!rc && rc.clientWidth > rc.clientHeight;
    // Vendor 전원 — AC 가 있으면 들어온다(MPP · DMM 스위치 없이)
    o.vend = [typeof s92VendorPwr === 'function' && s92VendorPwr() === !!elecState().ac, msnDmmPwr() === s92VendorPwr()].join();
    return o;
  });
  t.ok(DU.fcp && DU.hit === 'T:NAV,L1,R6,B4,BRT+,OFF', `S-92 DU — 흰수리 FCP 감춤 ${DU.fcp} · 베젤 누른 자리 → 키 (${DU.hit})`);
  t.ok(DU.nav === 'NAV' && DU.rng === '10→20' && DU.rngB === 10 && DU.navCtl === 'CTL' && DU.terInhb === true && DU.navBack === 'TOP' && DU.eic === 'EICAS',
    `베젤 키 — NAV 단추 ${DU.nav} · L1 RNG + ${DU.rng} · L2 RNG − ${DU.rngB} · R5 CTL ▸ ${DU.navCtl} · L1 TER INHB ${DU.terInhb} · BACK ${DU.navBack} · EICAS 단추 ${DU.eic}`);
  t.ok(DU.ref === 'REF' && DU.hdg === '2:1:true' && DU.back === 'TOP' && DU.hdgTop, `PFD 메뉴 — R1 REF ▸ ${DU.ref} · HDG − 두 번 · + 한 번 (${DU.hdg}) · BACK ${DU.back}`);
  t.ok(DU.cold === 'PFD,NAV,RADAR,EICAS,PFD,2|PFD,NAV,RADAR,EICAS,PFD', `전원 넣을 때 화면 — 왼쪽부터 PFD · NAV · RADAR(가운데) · EICAS · PFD · FD SELECT (${DU.cold})`);
  t.ok(DU.ind === 'NAV,PFD|HLTH,EICAS|true,true|ARC,FULL', `DU 다섯이 따로 — 화면 · 거리 · 서브포맷 (${DU.ind})`);
  t.ok(DU.vid === 'HOIST,EO/IR,MAP,HOIST|HOIST' && DU.hcam === 'true', `VIDEO 단추 — 누를 때마다 HOIST → EO/IR → MAP (${DU.vid}) · HOIST 카메라가 꺼지지 않고 그려진다(${DU.hcam})`);
  t.ok(DU.rb === 'true,10,WX,20,true,RNG 10,WX,G 20,TX' && DU.rbAuto && DU.rbCabin,
    `레이더 DU 단추 — RB2 RANGE(200 → 10) · RB3 MODE(LRS → WX) · RB4 GAIN(15 → 20 · 30 다음 AUTO) · RB5 TX · 조종석 글자 · 권한 CABIN 이면 듣지 않음 (${DU.rb} · ${DU.rbAuto} · ${DU.rbCabin})`);
  t.ok(DU.rdr === 'RADAR,false,false,RADAR' && DU.rdrWide && DU.rdrKeys === 0 && DU.rdrBtn === 5 && DU.rdrChart === 'true,true,true,false' && DU.rdrCmd === 'SHARED,SHARE,true,true', `가운데 DU — 레이더 전용 · 키 듣지 않음 (${DU.rdr}) · 가로 ${DU.rdrWide} · 라인 셀렉트 키 ${DU.rdrKeys} · 아래 단추 ${DU.rdrBtn} · CHART ${DU.rdrChart} · 시작 권한 ${DU.rdrCmd}`);
  t.ok(DU.vend === 'true,true', `Vendor 전원 — AC 가 있으면 언제나 (${DU.vend})`);
  t.ok(DU.fmt === 'ARC,FULL' && DU.ovly === 'OVLY,true,TOP', `PFD — B2 ARC · B1 FULL (${DU.fmt}) · R4 OVLY ▸ · B2 TCAS · R4 돌아옴 (${DU.ovly})`);
  t.ok(DU.hl === 'HUMS,VIB,TOP,SUB,TOP', `HLTH — B6 HUMS ▸ · L3 VIB DIAG · B6 돌아옴 · B1 SUB STAT ▸ · B3 RTN (${DU.hl})`);
  t.ok(DU.uf === 'AGW' && DU.agw === '2,2,400' && DU.cfg === 'CONFIG,true,true,TOP' && DU.obe === 'true,HIDE OBE',
    `UTIL — 기본 ${DU.uf} · PAX + 두 번 · ENTER (${DU.agw}) · CONFIG ▸ ACFT · 고침 · REJECT · RTN (${DU.cfg}) · EICAS B3 (${DU.obe})`);
  t.ok(DU.eicG > 400 && DU.navW > 400 && DU.hlth > 100 && DU.util > 300, `화면 — EICAS 녹색 ${DU.eicG} · NAV 흰 고리 ${DU.navW} · HLTH ${DU.hlth} · UTIL ${DU.util}`);
  t.ok(DU.keys === 128 && DU.ckKey === 'EICAS:EICAS' && DU.pop === 'sysp:du2' && DU.pop2 === 'sysp:du4' && DU.pop3 === 'null',
    `조종석 DU 키 ${DU.keys} · 키 누름 ${DU.ckKey} · DU2 누르면 SYSTEM 팝아웃 ${DU.pop} → DU4 ${DU.pop2} → 다시 누르면 닫힘 ${DU.pop3}`);
  t.ok(errs.length === 0, `페이지 오류 없음${errs.length ? ' — ' + errs.slice(0, 3).join(' / ') : ''}`);

  // 사람이 볼 그림(S92_SHOT=경로 — 검사에서는 쓰지 않는다)
  t.eq(await page.evaluate(() => { if (!document.getElementById('sim-ckpit')) { cockpitStart(); } return [!!document.querySelector('#sim-ckpit #ck-frm-s92'), !document.querySelector('#sim-ckpit #ck-frm-ka32'), simEyeM()].join(); }), 'true,true,3.4',
    '조종석 창틀 — S-92 큰 앞유리 · 곧은 문 기둥 · 문 창 아래 턱 · 눈높이 3.4m');
  t.eq(await page.evaluate(() => sndFiles().gnd + ' ' + sndFiles().air), 'sounds/s92-ground.mp3 sounds/s92-flight.mp3', '소리 — S-92 합성 소리(tools/sounds/s92-synth.py)');
  // 대형기(12t) 조종 특성(14-simmode.js simHand) — 가감속 · 자세 · 요 · 토크가 흰수리보다 더디다 · 꼬리로터 현상은 그대로
  const HV = await page.evaluate(() => ({ ty: simHandTy(), coax: simCoax(), acc: simGspdFly(0, 1, 1, -300, 300), accRef: GSPD_FLY_ACC,
    roll: simHand('roll'), yawTau: simHand('yawTau'), tqTau: simHand('tqTau'), yawK: simCoaxYawK(5, 0) }));
  t.ok(HV.ty === 's92' && !HV.coax && HV.acc < HV.accRef * 0.8 && HV.roll < 1 && HV.yawTau > 1 && HV.tqTau > 1 && HV.yawK === 1,
    `S-92 — 조종간 가감속 ${HV.acc.toFixed(1)}kt/s(흰수리 ${HV.accRef}) · 롤 ×${HV.roll} · 요 시간 ×${HV.yawTau} · 토크 시간 ×${HV.tqTau} · 페달은 오토로테이션에서도 그대로`);
  if (process.env.S92_SHOT) {
    const P = process.env.S92_SHOT;
    await page.evaluate(() => { document.querySelectorAll('.ui-toast, #toast, .toast').forEach(e => e.remove()); });
    await page.screenshot({ path: P.replace(/\.png$/, '-ckpit.png') });
    { const d = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 600; c.height = 800; c.dataset.noFcp = '1'; s92PfdDraw(c.getContext('2d'), 0, 0, 600, 800); return c.toDataURL('image/png'); });
      writeFileSync(P.replace(/\.png$/, '-pfd.png'), Buffer.from(d.split(',')[1], 'base64')); }
    // DU 베젤째 — PFD · NAV · EICAS(63d-s92du.js)
    for (const [du, pg, vid] of [['du5', 'PFD'], ['du2', 'NAV'], ['du4', 'EICAS'], ['du3', 'RADAR'], ['du2', 'VIDEO', 'HOIST'], ['du2', 'VIDEO', 'EO/IR'], ['du2', 'VIDEO', 'MAP']]) {
      const d = await page.evaluate(async ([du, pg, vid]) => { const c = document.createElement('canvas'); c.width = 920; c.height = 1140; const p0 = s92du[du].pg, v0 = s92du[du].vid; s92du[du].pg = pg; if (vid) s92du[du].vid = vid;
        const go = () => s92DuPaint(c.getContext('2d'), c, 0, 0, 920, 1140, du, true); go(); if (vid) { await new Promise(r => setTimeout(r, 1500)); go(); }
        s92du[du].pg = p0; s92du[du].vid = v0; return c.toDataURL('image/png'); }, [du, pg, vid]);
      writeFileSync(P.replace(/\.png$/, `-du-${(vid ? 'vid-' + vid.replace('/', '') : pg).toLowerCase()}.png`), Buffer.from(d.split(',')[1], 'base64'));
    }
    await page.evaluate(async () => { s92CkOpen('sR'); await new Promise(r => setTimeout(r, 400)); });
    await page.screenshot({ path: P.replace(/\.png$/, '-sidepop.png') });
    await page.evaluate(async () => { s92CkOpen('ped'); await new Promise(r => setTimeout(r, 600)); });
    await page.screenshot({ path: P.replace(/\.png$/, '-pedpop.png') });
    await page.evaluate(async () => { toggleConsolePop(null); try { exitSolo(); } catch (e) { /* 그만 */ } try { if (simModeOn) toggleSimMode(false); } catch (e) { /* 그만 */ } });
    for (const [hid, sel] of [['S92OV', 'ovhd'], ['S92PD', 'lcon']]) {
      await page.evaluate(([hid, sel]) => { selectPanel('right', sel, true); s92ConRender(hid, true); }, [hid, sel]);
      await page.waitForTimeout(500);
      const kb = await page.evaluate(hid => { const b = document.getElementById(hid).getBoundingClientRect(); return { x: b.left, y: b.top, width: b.width, height: b.height }; }, hid);
      await page.screenshot({ path: P.replace(/\.png$/, `-${sel}.png`), clip: kb });
    }
    await page.evaluate(() => { const w = document.getElementById('grip-panel') || document.querySelector('[id*="grip"]'); return !!w; });
    const gb64 = await page.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:700px;height:560px;background:#1b1e21;z-index:99999;display:flex'; d.id = '__s92g'; d.innerHTML = `<div style="width:320px;height:560px">${s92CollSvg('t1')}</div><div style="width:360px;height:560px">${s92CyclicSvg('t2')}</div>`; document.body.appendChild(d); return true; });
    void gb64; await page.waitForTimeout(200);
    await page.screenshot({ path: P.replace(/\.png$/, '-grips.png'), clip: { x: 0, y: 0, width: 700, height: 560 } });
    await page.evaluate(() => document.getElementById('__s92g').remove());
    await page.evaluate(() => selectPanel('right', 'map', true));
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
    for (const [k, pitch, bearing] of [['obl', 60, 300], ['side', 85, 270], ['top', 0, 0], ['front', 85, 180], ['rear', 85, 0], ['obl2', 65, 120]]) {
      await page.evaluate(async ([pitch, bearing, zoom]) => {
        _ml3d.jumpTo({ center: [S.lon, S.lat], zoom, pitch, bearing }); _update3dMarker(); _ml3d.triggerRepaint();
        await new Promise(r => setTimeout(r, 700)); await __mapsIdle(8000); _ml3d.triggerRepaint(); await __mapsIdle(2000);
      }, [pitch, bearing, +(process.env.S92_Z || 19.6)]);
      await page.screenshot({ path: P.replace(/\.png$/, `-3d-${k}.png`), clip: box });
    }
  }
}
