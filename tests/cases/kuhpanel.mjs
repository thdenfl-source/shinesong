// 흰수리 Cockpit Mode 계기판(36c-kuhpanel.js — 실기 Instrument Panel 사진 배치)
//   MWP 둘(부조종사석 WARN ◂PRESS TO RESET▸ CAUT │ REV · 기장석은 반대로) · ISI · EGPWS · FCP 둘 · 시계 둘 · PIP · 점화 스위치 — 자리 · 램프 · 실제 누름 · PIP 색 · 점화 토글 위아래 ·
//   PIP · 시계 · ISI · EGPWS 조종석 팝아웃(크게 · 팝아웃 안 PIP 키 · EGPWS 거리) · EGPWS(ST3453H) · ISI(MA400S) 키 · 앞면 색(하부 콘솔과 같은 검은 판) ·
//   시계 손잡이(다기능 — 초시계 시작 · 멈춤 · 시계 방향 딸깍 원위치 · 베젤 · 시각 맞춤) · MWP REV(그 자리 PFD · MFD 통합모드 — 소프트키 띠까지 · 다시 누르면 정상)
export const name = '흰수리 조종석 계기판';

export async function run(page, t) {
  await page.evaluate(() => { S.spd = 100; S.alt = 1500; cockpitStart(); });
  await page.waitForFunction(() => document.getElementById('sim-ckpit').classList.contains('show') && document.querySelectorAll('#sim-ckpit canvas.kp-cv').length > 0, null, { timeout: 15000 });
  await page.waitForFunction(() => [...document.querySelectorAll('#sim-ckpit canvas.kp-cv')].every(c => c.width > 0), null, { timeout: 10000 });
  const A = await page.evaluate(() => {
    const cv = [...document.querySelectorAll('#sim-ckpit canvas.kp-cv')], scr = [...document.querySelectorAll('#sim-ckpit canvas.ck-scr')];
    const rc = k => document.querySelector(`#sim-ckpit canvas.kp-cv[data-kp="${k}"]`).getBoundingClientRect();
    const pfdL = scr[0].getBoundingClientRect(), pfdR = scr[3].getBoundingClientRect(), mfd1 = scr[1].getBoundingClientRect(), mfd2 = scr[2].getBoundingClientRect();
    const isi = rc('isi'), eg = rc('egpws'), fl = rc('fcpL'), fr = rc('fcpR'), ml = rc('mwpL'), mr = rc('mwpR'), cl = rc('clkL'), hu = rc('pip'), ig = rc('ign');
    return {
      n: cv.length, want: Object.keys(KP_ITEMS).length, scr: scr.length,
      mwpAbove: ml.bottom <= pfdL.top + 2 && mr.bottom <= pfdR.top + 2 && ml.left < pfdL.right && mr.right > pfdR.left,
      hump: isi.bottom <= mfd1.top + 2 && eg.bottom <= mfd2.top + 2 && isi.right <= eg.left,
      fcpBelow: fl.top >= pfdL.bottom - 2 && fr.top >= pfdR.bottom - 2 && fl.left < pfdL.right && fr.right > pfdR.left,
      row: cl.top >= mfd1.bottom - 2 && hu.top >= mfd1.bottom - 2 && ig.top >= mfd2.bottom - 2 && cl.right <= hu.left && hu.right <= ig.left,
      cyc: (() => { const c = document.getElementById('kg-mini-cycR'); return !c || c.getBoundingClientRect().top >= fr.bottom - 4; })(),
    };
  });
  t.ok(A.n === A.want && A.scr === 4, `계기 칸 ${A.n}개(MWP 둘 · ISI · EGPWS · FCP 둘 · 시계 둘 · PIP · 점화) · 화면 넷은 그대로`);
  t.ok(A.mwpAbove && A.hump, 'MWP 는 양쪽 PFD 위 · ISI · EGPWS 는 가운데 혹(MFD 위)에 나란히');
  t.ok(A.fcpBelow && A.row && A.cyc, 'FCP 는 양쪽 PFD 아래 · 시계 · PIP · 점화 스위치는 가운데 아래 줄 · 사이클릭이 FCP 를 가리지 않는다');

  // MWP 램프 — Lamp Test 면 모두 켜지고 끄면 꺼진다 · PFD 화면(조종석)에는 MWP 를 따로 그리지 않는다
  const L = await page.evaluate(() => {
    casAct.forEach(m => { m.ack = true; });
    const off = kpMwpState(); lampTestOn = true; const on = kpMwpState(); lampTestOn = false;
    const seen = []; { const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (x, ...a) { if (this.canvas.classList.contains('ck-scr') || this.canvas._ckPfdOff) seen.push(String(x)); return f.call(this, x, ...a); }; try { ckpitDraw(); } finally { CanvasRenderingContext2D.prototype.fillText = f; } }
    return { off: !off.warn && !off.caut, on: on.warn && on.caut && on.rev, pfdMwp: seen.includes('CAUT') || seen.includes('WARN') };
  });
  t.ok(L.off && L.on && !L.pfdMwp, 'MWP — 승인하면 꺼지고 Lamp Test 면 WARN · CAUT · REV 가 모두 켜진다 · 조종석 PFD 화면에는 MWP 를 겹쳐 그리지 않는다');
  // MWP 순서 — 부조종사석(왼쪽) WARN · CAUT │ REV(사진) · 기장석(오른쪽)은 반대로 REV │ CAUT · WARN
  const O = await page.evaluate(() => {
    const xs = { mwpL: {}, mwpR: {} }, f = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t, x, ...a) { const k = this.canvas.dataset && this.canvas.dataset.kp; if (xs[k] && xs[k][t] == null) xs[k][t] = x; return f.call(this, t, x, ...a); };
    try { ckpitDraw(); } finally { CanvasRenderingContext2D.prototype.fillText = f; }
    const ord = k => ['WARN', 'CAUT', 'REV'].sort((a, b) => xs[k][a] - xs[k][b]).join(' ');
    const hit = (k, t) => { const c = document.querySelector(`#sim-ckpit canvas.kp-cv[data-kp="${k}"]`), r = c.getBoundingClientRect(), x = kpMwpX(k, KP_MWP_LAMP[t][0], 22) + 11;
      return kpHit({ target: c, clientX: r.left + x * r.width / KP_ITEMS[k].w, clientY: r.top + 15 * r.height / KP_ITEMS[k].h }).a; };
    return { L: ord('mwpL'), R: ord('mwpR'), revR: hit('mwpR', 'REV'), ackR: hit('mwpR', 'WARN'), revL: hit('mwpL', 'REV') };
  });
  t.ok(O.L === 'WARN CAUT REV' && O.R === 'REV CAUT WARN' && O.revR === 'rev' && O.ackR === 'ack' && O.revL === 'rev',
    `MWP 순서 — 부조종사석 ${O.L} · 기장석 ${O.R}(반대) · 누름 자리도 함께(기장석 REV ${O.revR} · WARN ${O.ackR})`);
  // MWP REV — 기장석 REV 를 실제로 누르면 그 MWP 의 REV 황색등 · 오른쪽 PFD · MFD2 만 통합모드(PFD + 대체 모드 EIS + 아래 소프트키 띠) · 다시 누르면 정상
  const revPress = async k => { const [px, py] = await page.evaluate(k => { const c = document.querySelector(`#sim-ckpit canvas.kp-cv[data-kp="${k}"]`), r = c.getBoundingClientRect(), x = kpMwpX(k, KP_MWP_LAMP.REV[0], 22) + 11;
    return [r.left + x * r.width / KP_ITEMS[k].w, r.top + 15 * r.height / KP_ITEMS[k].h]; }, k); await page.mouse.click(px, py); };
  const revSt = () => page.evaluate(() => {
    const seen = new Set(), sk = new Set(), f0 = window.drawEisRev, k0 = window.pfdSkDrawTo;   // 대체 모드 EIS · 소프트키 띠를 그린 캔버스
    window.drawEisRev = function (...a) { seen.add(cvs); return f0.apply(this, a); };
    window.pfdSkDrawTo = function (g, ...a) { sk.add(g.canvas); return k0.call(this, g, ...a); };
    try { ckpitDraw(); } finally { window.drawEisRev = f0; window.pfdSkDrawTo = k0; }
    // 화면마다 [EIS · 소프트키] — PFD 는 늘 소프트키 · MFD 는 통합모드일 때만(PFD 와 똑같이)
    const scr = [...document.querySelectorAll('#sim-ckpit canvas.ck-scr')].map(c => { const s = CKPIT_SCR[+c.dataset.i]; return `${s.k}${s.side}:${seen.has(c._pfdOff) ? 1 : 0}${sk.has(c) ? 'k' : ''}`; }).join(' ');
    return { scr, L: kpMwpState('mwpL').rev, R: kpMwpState('mwpR').rev };
  });
  const V0 = await revSt();
  await revPress('mwpR'); const V1 = await revSt();
  // 통합모드 MFD2 아래 띠를 누르면 PFD 와 같은 소프트키(pfdSkPress) · MFD1(정상)은 띠가 없다(누름 자리 없음 — 누르면 CDU 쪽 바꿈이라 실제로 누르지 않는다)
  const skAt = k => page.evaluate(k => { const c = document.querySelector(`#sim-ckpit canvas.ck-scr[data-i="${CKPIT_SCR.findIndex(s => s.k === k)}"]`), r = c.getBoundingClientRect();
    return [r.left + r.width * (2.5 / 12), r.bottom - r.height * 0.05]; }, k);
  const SKR = await (async () => {
    const [px, py] = await skAt('sys');
    await page.evaluate(() => { window.__skHits = []; window.__skP0 = window.pfdSkPress; window.pfdSkPress = i => { window.__skHits.push(i); }; });
    try { await page.mouse.click(px, py); } finally { await page.evaluate(() => { window.pfdSkPress = window.__skP0; delete window.__skP0; }); }
    const [lx, ly] = await skAt('sysL');
    return page.evaluate(([lx, ly]) => { const c = document.querySelector(`#sim-ckpit canvas.ck-scr[data-i="${CKPIT_SCR.findIndex(s => s.k === 'sysL')}"]`);
      return { R: window.__skHits.join(','), L: _ckSkHit({ target: c, clientX: lx, clientY: ly }) ? 'hit' : '' }; }, [lx, ly]);
  })();
  // REV 통합모드에는 HALF 가 없다 — 그 쪽 MFD 의 FULL ↔ HALF 를 바꾸지 못한다(정상으로 돌아오면 원래 배치)
  const H = await page.evaluate(() => { const s0 = sysSide, l0 = sysLayout; sysSide = 'R'; try { sysLayoutToggle(); return { keep: sysLayout === l0, l0 }; } finally { sysSide = s0; } });
  await revPress('mwpL'); const V2 = await revSt();
  await revPress('mwpR'); await revPress('mwpL'); const V3 = await revSt();
  t.ok(V0.scr === 'pfdL:0k sysLL:0 sysR:0 pfdR:0k' && !V0.L && !V0.R && V1.scr === 'pfdL:0k sysLL:0 sysR:1k pfdR:1k' && !V1.L && V1.R
    && V2.scr === 'pfdL:1k sysLL:1k sysR:1k pfdR:1k' && V2.L && V2.R && V3.scr === V0.scr && !V3.L && !V3.R && H.keep && SKR.R === '2' && SKR.L === '',
    `MWP REV — 기장석 누름 ${V1.scr}(REV 등 ${V1.R}) · MFD2 소프트키 누름 [${SKR.R}] · MFD1 [${SKR.L}] · HALF 막음 ${H.keep}(${H.l0}) · 부조종사석도 ${V2.scr} · 다시 누르면 정상 ${V3.scr}`);

  // 실제 누름 — 그림 좌표(칸 안)를 화면 좌표로
  const at = async (k, x, y) => page.evaluate(([k, x, y]) => {
    const c = document.querySelector(`#sim-ckpit canvas.kp-cv[data-kp="${k}"]`), r = c.getBoundingClientRect(), it = KP_ITEMS[k];
    return [r.left + x * r.width / it.w, r.top + y * r.height / it.h];
  }, [k, x, y]);
  const click = async (k, x, y) => { const [px, py] = await at(k, x, y); await page.mouse.click(px, py); };
  const fcp = k => page.evaluate(k => { const o = KP_FCP.find(i => i.k === k); return [o.x, o.y]; }, k);
  // FCP — HDG 노브 오른쪽(›) 누름 · 휠 · ALT 버튼
  const h0 = await page.evaluate(() => selHdg);
  { const [x, y] = await fcp('hdg'); await click('fcpR', x + 6, y); }
  const h1 = await page.evaluate(() => selHdg);
  { const [x, y] = await fcp('hdg'); const [px, py] = await at('fcpR', x, y); await page.mouse.move(px, py); await page.mouse.wheel(0, 100); }
  await page.waitForFunction(h => selHdg !== h, h1, { timeout: 3000 }).catch(() => {});
  const h2 = await page.evaluate(() => selHdg);
  t.ok(((h1 - h0 + 360) % 360) === 1 && ((h1 - h2 + 360) % 360) === 1, `FCP HDG 노브 — 오른쪽을 누르면 +1° · 휠을 내리면 −1° (${h0}→${h1}→${h2})`);
  const a0 = await page.evaluate(() => altHoldOn);
  { const [x, y] = await fcp('alt'); await click('fcpR', x, y); }
  const a1 = await page.evaluate(() => altHoldOn);
  { const [x, y] = await fcp('alt'); await click('fcpR', x, y); }
  t.ok(a1 !== a0, `FCP ALT 버튼 — 누르면 고도 유지가 바뀐다(${a0} → ${a1})`);
  // MWP CAUT 누름 = 승인 — 승인 안 한 주의를 하나 넣고 누른다
  await page.evaluate(() => { casAckAll('MWP'); kuhCasFltSet('BATT TEMP', true); casUpdate(); });
  await page.waitForFunction(() => kpMwpState().caut, null, { timeout: 5000 }).catch(() => {});
  const ack = await page.evaluate(() => kpMwpState().caut);
  await click('mwpR', await page.evaluate(() => kpMwpX('mwpR', KP_MWP_LAMP.CAUT[0], 22) + 11), 15);   // 기장석 CAUT(가운데 · 좌우 뒤집힘)
  const ack2 = await page.evaluate(() => { const r = kpMwpState().caut; kuhCasFltClear(); casUpdate(); return r; });
  t.ok(ack && !ack2, 'MWP CAUT 을 누르면 주의를 승인해 램프가 꺼진다');
  // 조종석 팝아웃 — PIP 화면 · 시계 · ISI · EGPWS 를 누르면 3D 화면에 크게(같은 그림 · 팝아웃 안 PIP 키 · EGPWS 누름/휠 = 거리)
  const popAt = (x, y) => page.evaluate(([x, y]) => {
    const c = document.getElementById('kp-pop-cv'), r = c.getBoundingClientRect(), it = KP_ITEMS[c.dataset.kp];
    return [r.left + x * r.width / it.w, r.top + y * r.height / it.h];
  }, [x, y]);
  const popSt = () => page.evaluate(() => { const c = document.getElementById('kp-pop-cv'), m = document.querySelector(`#sim-ckpit canvas.kp-cv[data-kp="${c ? c.dataset.kp : ''}"]`);
    return { pop: ckConPop, kp: c ? c.dataset.kp : '', inHost: !!c && c.parentElement && c.parentElement.id === 'ck-pop-host', shown: document.getElementById('ck-pop').classList.contains('show'),
      big: !!c && !!m && c.clientWidth > m.clientWidth * 3 && c.width > m.width, title: document.getElementById('ck-pop-title').textContent }; });
  const POP = {};
  for (const [k, x, y] of [['isi', 42, 43], ['clkR', 33, 33], ['pip', 100, 33], ['egpws', 42, 40]]) {
    await click(k, x, y);
    await page.waitForFunction(k => ckConPop === 'kp_' + k && !!document.getElementById('kp-pop-cv') && document.getElementById('kp-pop-cv').width > 0, k, { timeout: 5000 }).catch(() => {});
    POP[k] = await popSt();
    if (k === 'pip') {                                                    // 팝아웃 안 ENT 키 = PIP 키(작은 칸과 같은 누름)
      await page.evaluate(() => { window.__pipK = []; window.__pipKey0 = kpPipKey; kpPipKey = key => window.__pipK.push(key); });
      const q = await page.evaluate(() => { const o = KP_PIP_KEYS.find(e => e[0] === 'ent'); const p = _kpPipKeyAt(o[1], o[2]); return [p.x + KP_PIP_KEY.w / 2, p.y + KP_PIP_KEY.h / 2]; });
      await page.mouse.click(...await popAt(...q));
      await page.mouse.click(...await popAt(100, 33));                   // 팝아웃 안 화면 — 닫히지 않는다
      POP.pipKeys = await page.evaluate(() => { kpPipKey = window.__pipKey0; return window.__pipK.join(); });
      POP.pipStay = await page.evaluate(() => ckConPop);
    }
    if (k !== 'egpws') await page.evaluate(() => toggleConsolePop(null));   // 팝아웃은 3D 화면을 덮는다 — 닫고 다음 것을 누른다
  }
  t.ok(['isi', 'clkR', 'pip', 'egpws'].every(k => POP[k].pop === 'kp_' + k && POP[k].kp === k && POP[k].inHost && POP[k].shown && POP[k].big),
    `PIP · 시계 · ISI · EGPWS 를 누르면 조종석 팝아웃(크게 · 또렷하게) — ${['isi', 'clkR', 'pip', 'egpws'].map(k => `${k}:${POP[k].pop}/${POP[k].title}/${POP[k].big}`).join(' · ')}`);
  t.ok(POP.pipKeys === 'ent' && POP.pipStay === 'kp_pip', `PIP 팝아웃 — 키를 누르면 그 키(${POP.pipKeys}) · 화면을 눌러도 그대로(${POP.pipStay})`);
  // EGPWS 팝아웃 — 누르면 거리 5 → 10 · 휠 위로 좁게(10 → 5) · 작은 칸을 또 누르면 닫힌다(칸도 치운다)
  const e0 = await page.evaluate(() => { kp.egRng = 5; return kp.egRng; });
  await page.mouse.click(...await popAt(42, 40));
  const e1 = await page.evaluate(() => kp.egRng);
  { const [x, y] = await popAt(42, 40); await page.mouse.move(x, y); await page.mouse.wheel(0, -100); }
  await page.waitForFunction(() => kp.egRng === 5, null, { timeout: 3000 }).catch(() => {});
  const e2 = await page.evaluate(() => kp.egRng);
  await page.evaluate(() => toggleConsolePop('kp_egpws'));
  const e3 = await page.evaluate(() => ({ pop: ckConPop, cv: !!document.getElementById('kp-pop-cv') }));
  t.ok(e0 === 5 && e1 === 10 && e2 === 5 && e3.pop === null && !e3.cv, `EGPWS 팝아웃 — 누르면 거리 ${e0} → ${e1} NM · 휠 위로 ${e2} NM · 다시 누르면 닫힘(${e3.pop} · 칸 ${e3.cv})`);
  // EGPWS 키(SANDEL ST3453H 사진) — 팝아웃에서 실제 누름: TER → TOPO · VUE → ARC · ↑↓ 거리 · SENS → LOW · M 메뉴(↓ · 노브 누름 = RANGE RINGS 끔) ·
  //   MINS 노브(오른쪽 +10ft · 가운데 누름 → BRT · 왼쪽 −10%) · 바꾼 값은 저장(kuhStby)
  const EG0 = { mode: 'TERR', ovl: true, tfc: true, vue: '360', sens: 'NORM', knob: 'MINS', mins: 200, brt: 100, rings: true, menu: false, mi: 0, mute: '' };
  await page.evaluate(EG0 => { Object.assign(kpEg, EG0); kp.egRng = 5; toggleConsolePop('kp_egpws'); }, EG0);
  await page.waitForFunction(() => ckConPop === 'kp_egpws' && !!document.getElementById('kp-pop-cv') && document.getElementById('kp-pop-cv').width > 0, null, { timeout: 5000 }).catch(() => {});
  const egAt = k => page.evaluate(k => { const o = { m: KP_EG_M, usb: KP_EG_USB }[k]; if (o) return [o.x, o.y]; const b = KP_EG_BTN.find(e => e[0] === k); return [b[1] + b[3] / 2, b[2] + b[4] / 2]; }, k);
  const egKey = async k => { const [x, y] = await egAt(k); await page.mouse.click(...await popAt(x, y)); };
  const egKnob = async part => { const o = await page.evaluate(() => KP_EG_KNOB); await page.mouse.click(...await popAt(o.x + { up: 0.7, dn: -0.7, push: 0 }[part] * o.r, o.y)); };
  const EG = {};
  await egKey('ter'); await egKey('vue'); await egKey('rup'); EG.up = await page.evaluate(() => kp.egRng); await egKey('rdn'); await egKey('sens');
  Object.assign(EG, await page.evaluate(() => ({ mode: kpEg.mode, vue: kpEg.vue, rng: kp.egRng, sens: kpEg.sens })));
  await egKey('m'); EG.menu = await page.evaluate(() => kpEg.menu); await egKey('rdn'); EG.mi = await page.evaluate(() => kpEg.mi); await egKnob('push');
  EG.rings = await page.evaluate(() => kpEg.rings); await egKey('m'); EG.menu2 = await page.evaluate(() => kpEg.menu);
  await egKnob('up'); EG.mins = await page.evaluate(() => kpEg.mins); await egKnob('push'); await egKnob('dn');
  Object.assign(EG, await page.evaluate(() => { consoleSaveFlush(); const sv = lsJson('kuhStby') || {}; return { knob: kpEg.knob, brt: kpEg.brt, sv: sv.eg ? `${sv.eg.mode}/${sv.eg.vue}/${sv.eg.sens}/${sv.eg.mins}` : '' }; }));
  { const o = await page.evaluate(() => KP_EG_KNOB); const [x, y] = await popAt(o.x, o.y); await page.mouse.move(x, y); await page.mouse.wheel(0, -100); }   // 노브 위 휠 = 노브(지금은 BRT)
  await page.waitForFunction(b => kpEg.brt !== b, EG.brt, { timeout: 3000 }).catch(() => {});
  EG.brtW = await page.evaluate(() => kpEg.brt); EG.rngW = await page.evaluate(() => kp.egRng);
  await page.evaluate(EG0 => { Object.assign(kpEg, EG0); kp.egRng = 5; _kpStbySave(); consoleSaveFlush(); toggleConsolePop(null); }, EG0);
  t.ok(EG.mode === 'TOPO' && EG.vue === 'ARC' && EG.up === 10 && EG.rng === 5 && EG.sens === 'LOW',
    `EGPWS 키 — TER ${EG.mode} · VUE ${EG.vue} · ↑ ${EG.up} NM · ↓ ${EG.rng} NM · SENS ${EG.sens}`);
  t.ok(EG.menu === true && EG.mi === 1 && EG.rings === false && EG.menu2 === false,
    `EGPWS M 메뉴 — 열림(${EG.menu}) · ↓ 로 RANGE RINGS(${EG.mi}) · 노브 누름 = 실행(고리 ${EG.rings}) · M 으로 닫힘(${EG.menu2})`);
  t.ok(EG.mins === 210 && EG.knob === 'BRT' && EG.brt === 90 && EG.brtW === 100 && EG.rngW === 5 && EG.sv === 'TOPO/ARC/LOW/210',
    `EGPWS MINS 노브 — 오른쪽 +10ft(${EG.mins}) · 누름 ${EG.knob} · 왼쪽 밝기 ${EG.brt}% · 노브 위 휠 ${EG.brtW}%(거리 그대로 ${EG.rngW}) · 저장 ${EG.sv}`);
  // ISI 키(MA400S 사진) — HP/IN 기압 단위 · SET 노브 오른쪽 +1 hPa(고도 +27ft) · inHg 에선 0.01 · ALN 정렬 · 노브 누름 BRT · 휠
  await page.evaluate(() => { Object.assign(kpIsi, { q: null, unit: 'HPA', knob: 'BARO', brt: 100, alnT: 0 }); toggleConsolePop('kp_isi'); });
  await page.waitForFunction(() => ckConPop === 'kp_isi' && !!document.getElementById('kp-pop-cv') && document.getElementById('kp-pop-cv').width > 0, null, { timeout: 5000 }).catch(() => {});
  const isiKey = async k => { const [x, y] = await page.evaluate(k => { if (k === 'set') return [KP_ISI_KNOB.x, KP_ISI_KNOB.y]; const b = KP_ISI_BTN.find(e => e[0] === k); return [b[1] + b[3] / 2, b[2] + b[4] / 2]; }, k); await page.mouse.click(...await popAt(x, y)); };
  const isiSet = async part => { const o = await page.evaluate(() => KP_ISI_KNOB); await page.mouse.click(...await popAt(o.x + { up: 0.7, dn: -0.7, push: 0 }[part] * o.r, o.y)); };
  const I = await page.evaluate(() => ({ q0: _kpIsiQ(), d0: _kpIsiAlt({ alt: 1000 }) - 1000, hpi: HPA_PER_IN }));
  await isiSet('up');
  Object.assign(I, await page.evaluate(() => ({ q1: kpIsi.q, d1: _kpIsiAlt({ alt: 1000 }) - 1000 })));
  await isiKey('hpin'); I.unit = await page.evaluate(() => kpIsi.unit);
  await isiSet('dn');
  Object.assign(I, await page.evaluate(() => ({ in2: kpIsi.q / HPA_PER_IN, txt: (() => { const seen = []; const f = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (x, ...a) { if (this.canvas.dataset && this.canvas.dataset.kp === 'isi') seen.push(String(x)); return f.call(this, x, ...a); };
    try { ckpitDraw(); } finally { CanvasRenderingContext2D.prototype.fillText = f; } return seen.find(x => / IN$/.test(x)) || ''; })() })));
  await isiKey('aln'); I.aln = await page.evaluate(() => kpIsi.alnT > 0);
  await isiSet('push'); I.knob = await page.evaluate(() => kpIsi.knob);
  { const [x, y] = await popAt(42, 30); await page.mouse.move(x, y); await page.mouse.wheel(0, 100); }   // 팝아웃은 어디서나 휠 = SET 노브
  await page.waitForFunction(() => kpIsi.brt !== 100, null, { timeout: 3000 }).catch(() => {});
  I.brt = await page.evaluate(() => kpIsi.brt);
  await page.evaluate(() => { Object.assign(kpIsi, { q: null, unit: 'HPA', knob: 'BARO', brt: 100, alnT: 0 }); _kpStbySave(); consoleSaveFlush(); toggleConsolePop(null); });
  const inW = (Math.round(I.q1 / I.hpi * 100) - 1) / 100;            // inHg 둘째 자리에서 한 칸 아래
  t.ok(I.q1 === Math.round(I.q0) + 1 && Math.abs(I.d1 - I.d0 - 27.3 * (I.q1 - I.q0)) < 0.5,
    `ISI SET 노브 오른쪽 — 기압 ${I.q0.toFixed(1)} → ${I.q1} hPa · 고도 ${I.d0.toFixed(0)} → ${I.d1.toFixed(0)} ft 보정`);
  t.ok(I.unit === 'IN' && Math.abs(I.in2 - inW) < 0.002 && /\d\d\.\d\d IN/.test(I.txt),
    `ISI HP/IN — ${I.unit} · 왼쪽 누름 −0.01 inHg(${I.in2.toFixed(3)} · 기대 ${inW.toFixed(2)}) · 화면 '${I.txt}'`);
  t.ok(I.aln && I.knob === 'BRT' && I.brt === 90, `ISI ALN 정렬(${I.aln}) · SET 누름 ${I.knob} · 휠 아래로 밝기 ${I.brt}%`);
  // 계기판 앞면 — PFD · MFD 자리도 아래 띠(FCP · 시계 · PIP 줄)와 같은 색 · 하부 콘솔(페디스털) 판과 같은 조금 밝은 검은색(사용자 요청)
  const F = await page.evaluate(() => {
    const face = [...document.querySelectorAll('#kp-face stop')].map(s => s.getAttribute('stop-color'));
    const w = document.getElementById('lcon-wrap'), d = document.createElement('div'); d.className = 'ov-plate'; w.appendChild(d);
    const lo = (getComputedStyle(d).backgroundImage.match(/rgb\((\d+), (\d+), (\d+)\)/g) || []).map(c => '#' + c.match(/\d+/g).map(v => (+v).toString(16).padStart(2, '0')).join(''));
    d.remove(); return { face, lo };
  });
  const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  t.ok(F.face.length >= 2 && hx(F.face[0]).every((v, i) => Math.abs(v - hx(F.face[F.face.length - 1])[i]) <= 16) && F.face.every(c => Math.max(...hx(c)) <= 56 && Math.min(...hx(c)) >= 30)
    && F.lo.length === 3 && F.lo.join() === F.face.join(), `계기판 앞면 — 하부 콘솔 판과 같은 조금 밝은 검은색(앞면 ${F.face.join(' → ')} · 하부 콘솔 ${F.lo.join(' → ')})`);
  // 시계 — 손잡이 셋(판에 수직 · 둥근 꼴): 오른쪽 위 다기능 누름 = 초시계 시작 · 다시 누름 = 멈춤(경과 그대로) · 시계 방향 딸깍(오른쪽) = 원위치 ·
  //        오른쪽 아래 베젤 ‹ › 1분 · 왼쪽 아래 시각 맞춤 › 1시간 · 가운데 누름 처음대로 · 판 가운데는 팝아웃 · 다른 시계는 따로
  const K = await page.evaluate(() => {
    const c = document.querySelector('#sim-ckpit canvas.kp-cv[data-kp="clkL"]'), r = c.getBoundingClientRect(), it = KP_ITEMS.clkL;
    const press = (n, dx = 0) => { const o = KP_CLK.knobs[n], h = kpHit({ target: c, clientX: r.left + (o.x + dx) * r.width / it.w, clientY: r.top + o.y * r.height / it.h });
      if (h && h.a === 'clk') kpAct(h); return h ? `${h.a}:${h.knob || ''}:${h.part || ''}` : ''; };
    const st = kpClk.clkL, o = { st0: st.ch.st };
    o.h1 = press('fn'); o.st1 = st.ch.st;
    st.ch.t0 -= 65000;                                                   // 1분 5초 지난 셈
    o.h2 = press('fn'); o.st2 = st.ch.st; o.e2 = chronoSec(st.ch); o.e2b = chronoSec(st.ch);
    o.h3 = press('fn', KP_CLK.kr * 0.8); o.st3 = st.ch.st; o.e3 = chronoSec(st.ch);
    const b0 = st.bez; o.hb = press('bez', KP_CLK.kr * 0.8); o.bez = (st.bez - b0 + 60) % 60; press('bez', -KP_CLK.kr * 0.8); o.bez2 = st.bez - b0;
    o.hs = press('set', KP_CLK.kr * 0.8); o.hr = st.hr; press('set'); o.hr0 = st.hr;
    o.mid = kpHit({ target: c, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }).a;
    o.other = kpClk.clkR.ch.st;
    return o;
  });
  t.ok(K.st0 === 'reset' && K.h1 === 'clk:fn:push' && K.st1 === 'run' && K.st2 === 'stop' && K.e2 >= 65 && K.e2 < 75 && K.e2b === K.e2 && K.h3 === 'clk:fn:up' && K.st3 === 'reset' && K.e3 === 0,
    `시계 다기능 손잡이 — 누름 ${K.st0} → ${K.st1} · 다시 누름 ${K.st2}(경과 ${K.e2.toFixed(1)}초 그대로) · 시계 방향 딸깍(${K.h3}) ${K.st3} · 경과 ${K.e3}`);
  t.ok(K.hb === 'clk:bez:up' && K.bez === 1 && K.bez2 === 0 && K.hs === 'clk:set:up' && K.hr === 1 && K.hr0 === 0 && K.mid === 'pop' && K.other === 'reset',
    `시계 베젤 손잡이 › +${K.bez}분 · ‹ 되돌림 · 시각 맞춤 › +${K.hr}시간 · 가운데 누름 ${K.hr0} · 판 가운데 ${K.mid} · 기장석 시계는 따로(${K.other})`);
  // EGPWS TAWS(map 저장소 로직) — 지형 자료를 잠시 바꿔(북쪽 언덕 2,000ft · 동쪽 땅 1,000ft · 나머지 바다) 기체 중심 색 · 전방 경고 · 소리
  const T = await page.evaluate(() => {
    const f0 = terrainFtAt, keep = { lat: S.lat, lon: S.lon, hdg: S.hdg, trk: S.trk, gs: S.gs, alt: S.alt }, cos = Math.cos(keep.lat * D2R), o = {};
    const hill = n0 => (lat, lon) => { const n = (lat - keep.lat) * 60, e = (lon - keep.lon) * 60 * cos; return n > n0 && n < n0 + 1 && Math.abs(e) < 1 ? 2000 : e > 1.2 && e < 3 ? 1000 : 0; };
    const run = (n0, gs = 100) => { window.terrainFtAt = hill(n0); Object.assign(S, { lat: keep.lat, lon: keep.lon, hdg: 0, trk: 0, gs, alt: 1500 }); kpTaws.h = null; _kpEgTer.t = 0; kpTawsTick(); return kpTaws.lvl; };
    try {
      try { _simOnGnd = false; } catch (e) { /* SIM 파일 없음 */ }
      o.far = run(4); o.farNm = kpTaws.nm;                       // 4NM 앞(100kt 로 144초) — TERRAIN
      o.near = run(0.5);                                          // 0.4NM 앞(14초) — PULL UP
      o.say = speakLog.slice(-2).join(' | ');
      const c = _kpEgCells(5), N = KP_TAWS.grid;                  // 기체 가운데 · 기수 위 — 앞 1NM 빨강 · 오른쪽 2NM 노랑 · 뒤 바다
      o.red = c[11 * N + 14]; o.yel = c[13 * N + 19]; o.sea = c[24 * N + 14];
      inhibTaws = true; kpTawsTick(); o.inh = kpTaws.lvl; inhibTaws = false;
      o.slow = run(0.5, 10);                                      // 제자리 비행(30kt 아래)은 경고하지 않는다
    } finally { window.terrainFtAt = f0; Object.assign(S, keep); kpTaws.h = null; kpTawsTick(); }
    return o;
  });
  t.ok(T.far === 'TERRAIN' && T.farNm === 4 && T.near === 'PULL UP' && T.say === 'Caution terrain | Terrain, terrain, pull up' && T.inh === 'INHB' && T.slow === '',
    `EGPWS 전방 경고 — 4NM 앞 언덕 ${T.far} · 0.4NM 앞 ${T.near} · 소리 '${T.say}' · INHB ${T.inh} · 제자리 비행 '${T.slow}'`);
  t.ok(T.red === 3 && T.yel === 2 && T.sea === -1, `EGPWS 기체 중심 지형 색 — 앞 언덕 빨강(${T.red}) · 오른쪽 1,000ft 땅 노랑(${T.yel}) · 뒤 바다(${T.sea})`);
  // 점화 스위치 — 상부 패널 토글처럼 위쪽을 누르면 ON · 아래쪽을 누르면 OFF(같은 쪽을 또 누르면 그대로)
  await click('ign', 22, 24);
  const ig1 = await page.evaluate(() => kp.ign);
  await click('ign', 22, 24);
  const ig2 = await page.evaluate(() => kp.ign);
  await click('ign', 22, 38);
  const ig3 = await page.evaluate(() => kp.ign);
  t.ok(ig1 === true && ig2 === true && ig3 === false, `점화 스위치 — 위쪽 누름 ON · 또 눌러도 ON · 아래쪽 누름 OFF (${ig1} · ${ig2} · ${ig3})`);
  // PIP — 판은 어두운 회색 · 창 안 글자는 밝은 레몬색(필라멘트)
  const P = await page.evaluate(() => {
    pipTick(); pip.sbitT = -1e9; ckpitDraw();                                              // 전원 → SBIT 끝 → HUMS SYSTEM VALID
    const c = document.querySelector('#sim-ckpit canvas.kp-cv[data-kp="pip"]'), g = c.getContext('2d'), K = c.width / KP_ITEMS.pip.w, Q = KP_PIP_SCR;
    const face = g.getImageData(Math.round(8 * K), Math.round(33 * K), 1, 1).data;       // 양옆 체결구 사이 판
    const win = g.getImageData(Math.round(Q.x * K), Math.round(Q.y * K), Math.round(Q.w * K), Math.round(Q.h * K)).data;
    let lemon = 0; for (let i = 0; i < win.length; i += 4) if (win[i] > 220 && win[i + 1] > 200 && win[i + 2] < 160) lemon++;
    return { face: [face[0], face[1], face[2]], lemon };
  });
  t.ok(Math.max(...P.face) < 70 && P.lemon > 50, `PIP — 판 어두운 회색 rgb(${P.face}) · 레몬 필라멘트 글자 화소 ${P.lemon}`);
  // PFD 소프트키 — 화면 아래 띠에 PC PFD 와 같은 12칸 · 띠를 누르면 그 키(PFD Settings → 하위 메뉴) · 띠 위는 PFD 팝아웃
  const SK = await page.evaluate(() => {
    skMenu = 'TOP'; _skStack.length = 0;
    const seen = []; { const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (x, ...a) { if (this.canvas.classList.contains('ck-scr')) seen.push(String(x)); return f.call(this, x, ...a); }; try { ckpitDraw(); } finally { CanvasRenderingContext2D.prototype.fillText = f; } }
    const c = document.querySelector('#sim-ckpit canvas.ck-scr[data-i="3"]'), r = c.getBoundingClientRect();
    return { lbl: ['Range −', 'Sensors', 'Position', 'SIM'].every(x => seen.includes(x)), key: [r.left + r.width * (4.5 / 12), r.bottom - r.height * CK_SK_H / 2], top: [r.left + r.width / 2, r.top + r.height * 0.4] };
  });
  await page.mouse.click(...SK.key);
  const sk1 = await page.evaluate(() => skMenu);
  await page.mouse.click(...SK.top);
  const sk2 = await page.evaluate(() => { const p = ckConPop; toggleConsolePop(null); skMenu = 'TOP'; _skStack.length = 0; return { p, m: skMenu }; });
  t.ok(SK.lbl && sk1 === 'PFDSET' && sk2.p === 'pfd', `PFD 소프트키 — 띠에 12칸(Map Range · Sensors · Hover Position · SIM) · 'PFD Settings' 를 누르면 ${sk1} · 위쪽은 PFD 팝아웃(${sk2.p})`);
  // FCP 빈 자리 — PFD 팝아웃(FCP SIMPLE)
  await click('fcpR', 100, 40);
  const pop = await page.evaluate(() => { const p = ckConPop; toggleConsolePop(null); return p; });
  t.ok(pop === 'pfd', `FCP 빈 자리를 누르면 PFD 팝아웃(FCP SIMPLE) — ${pop}`);
  // PFD 팝아웃 동안에도 조종석 PFD 칸(왼쪽 · 오른쪽)은 그대로 — 예전엔 팝아웃에 보이는 FCP 높이만큼 계기를 줄여 칸이 거의 검게 보였다
  const PP = await page.evaluate(() => {
    const lit = i => {
      const c = document.querySelector(`#sim-ckpit canvas.ck-scr[data-i="${i}"]`), d = c.getContext('2d').getImageData(0, 0, c.width, Math.round(c.height * (1 - CK_SK_H))).data;
      let n = 0; for (let k = 0; k < d.length; k += 16) if (d[k] + d[k + 1] + d[k + 2] > 60) n++;
      return n / (d.length / 16);
    };
    ckpitDraw(); const a = [lit(0), lit(3)];
    toggleConsolePop('pfd'); const fcp = document.querySelector('#pfd-wrap > .ctrl-bar').offsetHeight, p = ckConPop;
    ckpitDraw(); const b = [lit(0), lit(3)];
    toggleConsolePop(null);
    return { a: a.map(x => +x.toFixed(2)), b: b.map(x => +x.toFixed(2)), fcp, p };
  });
  t.ok(PP.p === 'pfd' && PP.fcp > 0 && PP.a.every(x => x > 0.5) && PP.b.every((x, i) => x > PP.a[i] * 0.9),
    `PFD 팝아웃 동안에도 조종석 PFD 칸은 계기가 다 보인다(밝은 화소 ${PP.a.join('·')} → ${PP.b.join('·')} · 팝아웃 FCP ${PP.fcp}px)`);
  await page.evaluate(() => { try { exitSolo(); } catch (e) { /* 그만 */ } S.alt = 0; S.spd = 0; });
}
