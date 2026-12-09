// PFD 메시지 시현창 — HSI 오른쪽 위 바람 정보 아래. 콘솔 스위치 · 엔진 NgR 을 따라 켜진다(03-pfd.js pfdMsgs).
export const name = 'PFD 메시지';

export async function run(page, t) {
  const r = await page.evaluate(() => {
    const shot = () => {
      const proto = CanvasRenderingContext2D.prototype, orig = proto.fillText, seen = [];
      proto.fillText = function (tx, ...a) { seen.push([String(tx), String(this.fillStyle)]); return orig.call(this, tx, ...a); };
      try { drawPFD(); } finally { proto.fillText = orig; }
      return seen;
    };
    const has = (s, txt) => s.find(x => x[0] === txt);
    const o = {};
    localStorage.removeItem('ovhdState'); ovhdReset();
    // 엔진이 힘차게 돌아 NgR 이 87.5 % 위 — 기본 스위치(PITOT AUTO · 브레이크 RELEASE · A/I OFF · FLOATS OFF)
    const keep = engParams;
    const fake = (n1, n2) => () => { const P = keep(); return { ...P, e1: { ...P.e1, ng: n1 }, e2: { ...P.e2, ng: n2 } }; };
    window.engParams = fake(95, 95);
    ovhdSet('noseLock', 'UNLOCK');
    o.none = pfdMsgs().map(m => m.t).join(',');   // 떠 있는 메시지 글을 그대로(실패하면 무엇이 떴는지 보인다)
    // 앱을 연 첫 순간(연료 계통 첫 박자 sysTick 전 · 압력 0) — F/L PRES 가 깜빡 뜨면 소프트키 12 가 SIM 대신 CAUT ACK 가 된다
    { const p0 = { ...fuelSys.p }, i0 = fuelSys.init; fuelSys.init = false; fuelSys.p[1] = fuelSys.p[2] = 0;
      o.boot = pfdMsgs().filter(m => /F\/L PRES/.test(m.t)).map(m => m.t).join(','); fuelSys.init = i0; Object.assign(fuelSys.p, p0); }
    ovhdSet('pitotHeat', 'OFF'); ovhdSet('parkBrake', 'SET'); ovhdSet('engAi1', 'ON'); ovhdSet('noseLock', 'LOCK'); ovhdSet('fltArmSw', 'ARMED');
    const s = shot();
    o.pitot = has(s, 'PITOT HEAT'); o.park = has(s, 'PRK ON'); o.ai1 = has(s, '1 ENG A/I ON'); o.ai2 = has(s, '2 ENG A/I ON');
    o.nlg = has(s, 'NLG LOCK'); o.flt = has(s, 'EMER FLOATS ARMED');
    // 파킹 브레이크는 자세계 상자로는 띄우지 않는다(메시지 시현창에만)
    o.parkOnce = s.filter(x => /^PRK ON$|PARKING BRAKE/.test(x[0])).length;
    ovhdSet('pitotHeat', 'ON'); o.pitotOn = !!has(shot(), 'PITOT HEAT');
    // GEN 스위치 OFF — 그 번호의 GEN OFF 황색
    ovhdSet('gen1', 'OFF'); const g = shot(); o.gen1 = has(g, '1 GEN'); o.gen2a = !!has(g, '2 GEN');
    ovhdSet('gen2', 'OFF'); o.gen2 = has(shot(), '2 GEN');
    ovhdSet('gen1', 'ON'); ovhdSet('gen2', 'ON'); o.genBack = pfdMsgs().some(m => /^[12] GEN$/.test(m.t));
    // NgR 87.5 % 이하 — 스위치가 OFF 여도 A/I ON
    ovhdSet('engAi1', 'OFF');
    window.engParams = fake(87.5, 80);
    o.lowNg = pfdMsgs().filter(m => /ENG A\/I ON/.test(m.t)).map(m => m.t).join(',');
    window.engParams = keep;
    ovhdReset(); localStorage.removeItem('ovhdState');
    return o;
  });
  const AMB = '#ffb000', GRN = '#22e022';
  t.eq(r.none, '', '스위치가 모두 평소 자리이고 NgR 이 높으면 메시지가 없다');
  t.eq(r.boot, '', '앱을 연 첫 순간(연료 계통 첫 박자 전)에도 F/L PRES 가 뜨지 않는다');
  t.ok(r.pitot && r.pitot[1] === AMB, `PITOT HEAT OFF — PITOT HEAT 황색 (${r.pitot && r.pitot[1]})`);
  t.ok(!r.pitotOn, 'PITOT HEAT ON 이면 PITOT HEAT 가 사라진다');
  t.ok(r.gen1 && r.gen1[1] === AMB && !r.gen2a && r.gen2 && r.gen2[1] === AMB && !r.genBack,
    `GEN1 · GEN2 스위치 OFF — 1 GEN · 2 GEN 황색, ON 이면 사라진다`);
  t.ok(r.park && r.park[1] === GRN, 'PRK ON(주차 브레이크) — 녹색');
  t.eq(r.parkOnce, 1, '파킹 브레이크는 메시지 시현창에만 — 자세계에는 따로 띄우지 않는다');
  t.ok(r.ai1 && r.ai1[1] === GRN && !r.ai2, '1번 ANTI ICE 스위치 ON — 1 ENG A/I ON 녹색(2번은 없음)');
  t.ok(r.nlg && r.nlg[1] === GRN, 'NOSE WHEEL LOCK — NLG LOCK 녹색');
  t.ok(r.flt && r.flt[1] === GRN, 'EMER FLOATS ARMED — 녹색');
  t.eq(r.lowNg, '1 ENG A/I ON,2 ENG A/I ON', 'NgR 87.5 % 이하면 스위치가 OFF 여도 ENG A/I ON 이 늘 보인다');

  // ── 스톱워치 — HSI 오른쪽 아래(메시지 시현창 · HOCAS 아래, HOCAS 와 같은 폭). FCP 의 STOP WATCH 는 없앴다 ──
  const sw = await page.evaluate(() => {
    const o = { fcpGone: !document.getElementById('sw-display') };
    const shot = () => { const proto = CanvasRenderingContext2D.prototype, orig = proto.fillText, seen = [];
      proto.fillText = function (tx, ...a) { seen.push(String(tx)); return orig.call(this, tx, ...a); };
      try { drawPFD(); } finally { proto.fillText = orig; } return seen; };
    hocasOn = true; swSetMode('clock'); const s0 = shot();
    o.clock = s0.includes('TIME') && s0.some(x => /^\d\d:\d\d:\d\d$/.test(x)) && s0.includes('STOP WATCH');
    // HOCAS 창 아래 · 같은 폭 — HOCAS 바탕과 왼쪽 끝이 같고 스톱워치가 그 아래
    const W = cvs.width, H = cvs.height, ctrl = document.querySelector('.ctrl-bar');
    const L = pfdLayout(W, H, ctrl ? ctrl.offsetHeight : 80), RC = pfdRightCol(L, W);   // 자세계 오른쪽 칸(넓은 PFD) 또는 HSI 오른쪽 아래
    const hit = _swHit[0];
    o.align = Math.abs(hit.x - (RC.left + 4)) < 1 && hit.y > RC.swY && hit.y + hit.h <= RC.swY + RC.swH;
    // STOP WATCH 칸을 누르면(PFD 를 누른 자리) 스톱워치 — GO · RST · TIME
    swHitTest(hit.x + 2, hit.y + 2); const s1 = shot();
    o.sw = _swMode === 'sw' && ['GO', 'RST', 'TIME'].every(x => s1.includes(x)) && s1.includes('00:00.0');
    const go = _swHit.find(h => h.act === 'swToggle'); swHitTest(go.x + 2, go.y + 2); o.run = SW.running && shot().includes('STP');
    swHitTest(go.x + 2, go.y + 2); const rst = _swHit.find(h => h.act === 'swReset'); SW.accMs = 5000; swHitTest(rst.x + 2, rst.y + 2); o.rst = SW.accMs === 0 && !SW.running;
    const tm = _swHit.find(h => h.act === 'swSetMode:clock'); swHitTest(tm.x + 2, tm.y + 2); o.back = _swMode === 'clock';
    hocasOn = false;
    return o;
  });
  t.ok(sw.fcpGone, 'FCP 의 STOP WATCH 는 없앴다');
  t.ok(sw.clock, 'PFD 에 현재 시각(TIME)과 STOP WATCH 칸');
  t.ok(sw.align, 'HOCAS 창 아래 · 같은 왼쪽 끝(같은 폭)');
  t.ok(sw.sw && sw.run && sw.rst && sw.back, 'STOP WATCH → GO/STP · RST · TIME 이 PFD 를 눌러 동작한다');

  // ── APU — CONTR ON 뒤 약 17초에 'APU ON'(녹), 그 뒤 APU GEN 스위치면 'APU GEN'(녹) · CONTR OFF 면 APU GEN 도 없다 ──
  const apu = await page.evaluate(() => {
    const has = t => pfdMsgs().some(m => m.t === t && m.c === PFD_MSG_GREEN);
    const o = {};
    ovhdSet('apuContr', 'OFF'); ovhdSet('apuGen', 'OFF');
    ovhdSet('apuContr', 'ON'); o.t0 = { on: has('APU ON'), gen: has('APU GEN') };
    _apuOnT = performance.now() - 16000; o.t16 = has('APU ON');                       // 16초 — 아직
    _apuOnT = performance.now() - 17100; o.t17 = has('APU ON');                       // 17초 — 돈다
    o.genOff = has('APU GEN');
    ovhdSet('apuGen', 'APU GEN'); o.gen = has('APU GEN');
    ovhdSet('apuContr', 'OFF'); o.offGen = { on: has('APU ON'), gen: has('APU GEN'), elec: apuGenOn() };
    ovhdSet('apuContr', 'ON'); o.restart = has('APU GEN');                            // 다시 켜면 처음부터 17초
    ovhdSet('apuContr', 'OFF'); ovhdSet('apuGen', 'OFF');
    return o;
  });
  t.ok(!apu.t0.on && !apu.t0.gen && !apu.t16 && apu.t17, `APU CONTR ON 뒤 17초에 APU ON (0초 ${apu.t0.on} · 16초 ${apu.t16} · 17초 ${apu.t17})`);
  t.ok(!apu.genOff && apu.gen, 'APU 가 돈 뒤 APU GEN 스위치를 켜면 APU GEN');
  t.ok(!apu.offGen.on && !apu.offGen.gen && !apu.offGen.elec && !apu.restart, 'CONTR OFF 면 APU GEN 이 켜져 있어도 발전 · 메시지 없음(다시 켜면 17초부터)');

  // ── APU FIRE EXTGH T 핸들 — 당기면 APU 연료 차단 · 소화 ARM → 5초 안에 APU 가 저절로 멎는다(APU ON · APU GEN 사라짐 · 소리 잦아듦) ·
  //    당기기만 해서는 병이 나가지 않고 FIRE EXTGH 를 MAIN · RESERVE 로 옮겨야 방출 · 핸들을 넣어도 저절로 다시 돌지 않는다(CONTR OFF → ON) ──
  const cut0 = await page.evaluate(() => {
    const has = t => pfdMsgs().some(m => m.t === t && m.c === PFD_MSG_GREEN);
    fireReset(); ovhdSet('apuFire', 'IN'); ovhdSet('apuContr', 'OFF'); ovhdSet('apuGen', 'APU GEN');
    ovhdSet('apuContr', 'ON'); _apuOnT = performance.now() - APU_START_MS - 3000;
    const o = { run: has('APU ON') && has('APU GEN') && apuGenOn(), snd: sysSndState().apu.spool };
    ovhdSet('apuFire', 'PULLED'); window.__apuCut0 = performance.now();
    Object.assign(o, { arm: fireArmed().includes('apu'), btl: fireSys.btl.MAIN && fireSys.btl.RESERVE, still: apuRunning() });
    return o;
  });
  await page.waitForFunction(() => !apuRunning(), null, { timeout: 8000 }).catch(() => {});
  const cut = await page.evaluate(() => {
    const has = t => pfdMsgs().some(m => m.t === t && m.c === PFD_MSG_GREEN);
    const o = { ms: performance.now() - window.__apuCut0, on: has('APU ON'), gen: has('APU GEN'), elec: apuGenOn(), ph: sysSndState().apu.phase };
    ovhdGuardSet('fireExtRes', true); ovhdSet('fireExtRes', 'MAIN'); o.dis = fireSys.btl.MAIN === false && fireSys.btl.RESERVE === true; ovhdSet('fireExtRes', 'OFF'); ovhdGuardSet('fireExtRes', false);
    ovhdSet('apuFire', 'IN'); o.stay = apuRunning();                                                   // 핸들을 넣어도 그대로 멎어 있다
    ovhdSet('apuContr', 'OFF'); ovhdSet('apuContr', 'ON'); _apuOnT = performance.now() - APU_START_MS - 1; o.restart = apuRunning();   // CONTR OFF → ON 이면 다시 돈다
    ovhdSet('apuContr', 'OFF'); ovhdSet('apuFire', 'PULLED'); ovhdSet('apuContr', 'ON'); { const L = _apuCutT !== null; _apuOnT = _apuCutT = performance.now() - APU_START_MS - 1; o.latch = L && !apuRunning(); }   // 당긴 채 시동 — 연료 없어 17초가 지나도 돌지 않는다
    ovhdSet('apuContr', 'OFF'); ovhdSet('apuFire', 'IN'); ovhdSet('apuGen', 'OFF'); fireReset();
    return o;
  });
  t.ok(cut0.run && cut0.snd > 0.9 && cut0.arm && cut0.btl && cut0.still, `APU T 핸들 당김 — 소화 ARM(${cut0.arm}) · 병은 그대로(${cut0.btl}) · 당긴 순간은 아직 돈다(${cut0.still})`);
  t.ok(cut.ms < 5000 && cut.ms > 1000 && !cut.on && !cut.gen && !cut.elec && cut.ph === 'OFF',
    `APU T 핸들 — ${(cut.ms / 1000).toFixed(1)}초 뒤 APU 자동 정지(5초 이내) · APU ON ${cut.on} · APU GEN ${cut.gen} · 발전 ${cut.elec} · 소리 ${cut.ph}`);
  t.ok(cut.dis && !cut.stay && cut.restart && cut.latch, `APU T 핸들 — FIRE EXTGH MAIN 으로 옮겨야 방출(${cut.dis}) · 핸들을 넣어도 멎은 채(${!cut.stay}) · CONTR OFF → ON 으로 다시(${cut.restart}) · 당긴 채로는 시동 안 됨(${cut.latch})`);
}
