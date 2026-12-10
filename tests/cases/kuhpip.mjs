// 흰수리 PIP(감지데이터 시현장치 — 36d-kuhpip.js) — 5줄 16글자 화면 · 키 11개 · HUMS 메뉴 트리(교육 가이드 · SDS 45-11-01/02 · AMM 45-11-01)
//   SBIT → HUMS SYSTEM VALID · > MAIN MENU → 주메뉴 6 · 커서 ▲▼◀▶ · 쪽 번호 x-y · DOC DATA 입력(오른쪽 맞춤) · BIT · USAGE · DPD · MAN VIB 획득 · ALERTS · EPAC · EVN
export const name = '흰수리 PIP';

export async function run(page, t) {
  await page.evaluate(() => { S.spd = 100; S.alt = 1500; cockpitStart(); });
  // 앱 박자(pipTick · 2Hz · 조종석 열기)를 기다리는 조건 — 기본 rAF 폴링은 그림이 무거우면(CI · 3D 조종석) 몇 초씩 돌지 않아 조건이 이미 맞아도 시간을 넘긴다 → 100ms 폴링 · 넉넉한 시간
  const until = (f, ms = 15000) => page.waitForFunction(f, null, { timeout: ms, polling: 100 });
  await until(() => document.getElementById('sim-ckpit').classList.contains('show') && document.querySelector('#sim-ckpit canvas.kp-cv[data-kp="pip"]'), 30000);
  await until(() => pip.on);
  const L = () => page.evaluate(() => pipLines());
  // 알림 줄(INVALID ENTRY 1.8초 · EVENT MARKED 2초)은 벽시계로 사라진다 — CI 가 바쁘면 읽기 전에 지나가므로, 떠 있는 알림(pip.msg — 다음 키까지 남는다)을 읽을 동안 붙잡는다
  const Lm = () => page.evaluate(() => { if (pip.msg) pip.msgT = Math.max(pip.msgT, performance.now() + 1000); return pipLines(); });
  const J = a => a.map(x => x.trim()).filter(Boolean).join(' / ');
  const goto = (id, sel = 0, arg = null) => page.evaluate(([id, sel, arg]) => { pip.msg = null; pip.edit = null; pip.stack = [{ id: 'main', sel: 0, pg: 0, arg: null }]; pip.cur = { id, sel, pg: 0, arg }; }, [id, sel, arg]);
  const sbit = await page.evaluate(() => { pip.sbitT = performance.now(); return pipLines(); });
  await page.evaluate(() => { pip.sbitT = -1e9; });                // SBIT 3초를 건너뛴다
  const home = await L();
  t.ok(sbit[1].includes('HUMS') && sbit[2].includes('SYSTEM VALID') && sbit[4].includes('BIT IN PROGRESS') && home[1].includes('HUMS') && home[2].includes('SYSTEM VALID') && home[4].startsWith('>MAIN MENU'),
    `SBIT(${J(sbit)}) → ${J(home)}`);

  // 실제 누름 — 키 이름 → 칸 좌표 → 화면 좌표
  const key = async (k, n = 1) => {
    const [px, py] = await page.evaluate(k => {
      const c = document.querySelector('#sim-ckpit canvas.kp-cv[data-kp="pip"]'), r = c.getBoundingClientRect(), it = KP_ITEMS.pip;
      const [, col, row] = KP_PIP_KEYS.find(q => q[0] === k), K = KP_PIP_KEY;
      return [r.left + (K.x0 + col * K.dx + K.w / 2) * r.width / it.w, r.top + (K.y0 + row * K.dy + K.h / 2) * r.height / it.h];
    }, k);
    for (let i = 0; i < n; i++) await page.mouse.click(px, py);
  };
  await key('ent');
  const m0 = await L();
  await key('dn'); const m1 = await L();
  await key('rt'); const m2 = await L();
  await key('lt'); await key('dn'); const m3 = await L();
  t.ok(m0[0].startsWith('>USAGE') && m0[0].trimEnd().endsWith('ALERTS') && m0[1].includes('MAINT') && m0[1].trimEnd().endsWith('STATUS') && m0[2].includes('MAN VIB') && m0[2].trimEnd().endsWith('EPAC'),
    `ENT → 주메뉴 6 — ${m0.slice(0, 3).join(' / ')}`);
  t.ok(m1[1].startsWith('>MAINT') && m2[1].endsWith('STATUS<') && m3[2].startsWith('>MAN VIB'), '커서 — ▼ MAINT · ▶ STATUS< · ◀ ▼ MAN VIB');

  // MAINT(1-2 · 2-2) → DOC DATA → TAIL# — 오른쪽 맞춤(왼쪽 빈칸 '_') · ▼ _→0…9→A · ◀▶ 자릿수 · ENT 저장 · 잘못 넣으면 INVALID ENTRY
  await key('up'); await key('ent');
  const mt = await L();
  await key('ent');                                                 // DOC DATA
  const doc = await L();
  await key('ent');                                                 // TAIL# 입력 시작
  await key('rt', 6); await key('dn', 2);                           // 일곱째 자리 _ → 0 → 1
  await key('rt'); await key('dn', 11);                             // 여덟째 자리 _ → 0 … 9 → A
  await key('ent');
  const tail = await page.evaluate(() => ({ tail: pip.tail, edit: !!pip.edit }));
  const docL = await L();
  await key('ent'); await key('dn'); await key('ent');              // 첫째 자리 0 — 가운데 빈칸이 남으면 거절
  const badL = await Lm(), bad = await page.evaluate(() => ({ edit: !!pip.edit, tail: pip.tail }));
  await key('clr');
  t.ok(mt[0] === _hd('MAINT', '1-2') && mt[1].startsWith('>DOC DATA') && doc[0] === _hd('DOC DATA', '1-2') && tail.tail === '______1A' && !tail.edit
    && docL[1].startsWith('>TAIL#') && docL[1].endsWith('______1A') && badL.join('|').includes('INVALID') && bad.edit && bad.tail === '______1A',
    `DOC DATA — TAIL# ${tail.tail}(오른쪽 맞춤) · 0_____1A 는 INVALID ENTRY`);

  // TIME hh:mm:ss · MONTH · DAY · YEAR — 둘째 쪽(PAGE DN)
  await key('pgdn');
  const doc2 = await L();
  t.ok(doc2[0] === _hd('DOC DATA', '2-2') && /^>YEAR\s+\d{4}$/.test(doc2[1]), `DOC DATA 2-2 — ${J(doc2)}`);
  await key('pgup');
  const doc1 = await L();
  t.ok(/^ TIME\s+\d\d:\d\d:\d\d$/.test(doc1[2]) && /^ MONTH\s+\d\d$/.test(doc1[3]), `TIME hh:mm:ss · MONTH — ${doc1[2].trim()} · ${doc1[3].trim()}`);

  // BIT — INIT PIP IBIT(* 시험 → BIT TEST · PUSH ANY KEY · CLR ENDS TEST → 누른 키 이름) · INIT IBIT · SYS BIT RESULTS · CLEAR SYS BIT
  await key('clr');                                                 // MAINT
  await key('dn', 4);                                               // BIT(2-2 쪽)
  const mt2 = await L();
  await key('ent');
  const bit = await L();
  await key('dn', 3); await key('ent');                             // INIT PIP IBIT
  const px = await page.evaluate(() => { pip.pipT = performance.now() - 1300; return pipLines(); });   // 1.3초 — 앞 두 줄은 다 켰다(깜빡임 때를 피한다)
  await page.evaluate(() => { pip.pipT -= 3000; });                 // * 시험 3초를 건너뛴다
  await key('ent');
  const pk = await L();
  const b0 = await page.evaluate(() => pip.bri); await key('dim'); const b1 = await page.evaluate(() => pip.bri);
  await key('clr');
  const back = await L();
  t.ok(mt2[0] === _hd('MAINT', '2-2') && mt2[1].startsWith('>BIT') && bit[0].startsWith('BUILT IN TEST') && px.some(x => x === '*'.repeat(16)) && pk[0].includes('BIT TEST')
    && pk[3].includes('ENTER KEY') && pk[4].includes('PRESSED') && b1 < b0 && back[0].startsWith('BUILT IN TEST'),
    `INIT PIP IBIT — * 화소 시험 · ENT → ENTER KEY PRESSED · DIM 은 밝기(${b0}→${b1}) · CLR 로 BUILT IN TEST`);
  await key('up'); await key('ent');                                // INIT IBIT
  const ib0 = await L();
  await page.evaluate(() => { pip.run.t0 -= 4100; });
  const ib1 = await L();
  await key('clr'); await key('up', 2); await key('ent');           // SYS BIT RESULTS
  const res = await L();
  await page.evaluate(() => { pip.faults = ['CQAR']; });
  const resF = await L();
  await key('clr'); await key('dn'); await key('ent');              // CLEAR SYS BIT
  // CLEAR BIT / COMPLETE 도 1.8초 알림 줄 — 떠 있는 알림을 붙잡고 읽는다(Lm 과 같게 · 바쁘면 읽기 전에 지나갔다 — tests/flaky.md)
  const clr = await page.evaluate(() => { if (pip.msg) pip.msgT = Math.max(pip.msgT, performance.now() + 1000); return { lines: pipLines(), n: pip.faults.length }; });
  t.ok(J(ib0) === 'IBIT / SYSTEM VALID / BIT IN PROGRESS' && J(ib1) === 'IBIT / SYSTEM VALID' && res[0] === _hd('SYS BIT', '1-1') && res[2].includes('SYSTEM VALID')
    && resF.join('|').includes('CQAR FAIL') && clr.n === 0 && J(clr.lines) === 'CLEAR BIT / COMPLETE',
    `INIT IBIT(${J(ib1)}) · SYS BIT 1-1 · 결함 CQAR FAIL → CLEAR SYS BIT → ${J(clr.lines)}`);

  // STATUS — HUMS / *** FAIL · ENT 로 주메뉴
  await goto('main', 4);
  await page.evaluate(() => { pip.faults = ['DAPU']; });
  await key('ent');
  const st = await L();
  await page.evaluate(() => { pip.faults = []; });
  await key('ent');
  const st2 = await L();
  t.ok(st[1].includes('HUMS') && st[2].includes('DAPU FAIL') && st[4].startsWith('>MAIN MENU') && st2[1].endsWith('STATUS<'), `STATUS — ${J(st)} → ENT 주메뉴(${st2[1]})`);

  // USAGE — ENGINE 1-2 · 2-2(OEI) · AIRCRAFT 1-3(비행 전) → 이 · 착륙 뒤 1-5 · LAST TAKEOFF
  await until(() => pip.use.op[0] > 0, 8000).catch(() => {});
  await goto('usage'); await key('ent');
  const ue1 = await L(); await key('pgdn'); const ue2 = await L();
  await key('clr'); await key('dn'); await page.evaluate(() => { pip.use.lastTo = null; pip.use.lastLdg = null; }); await key('ent');
  const ua1 = await L();
  await page.evaluate(() => { pip.use.lastTo = new Date(2026, 11, 9, 9, 5, 7); pip.use.lastLdg = new Date(2026, 11, 9, 10, 1, 2); });
  const ua2 = await L(); await key('pgdn', 3); const ua4 = await L(); await key('pgdn'); const ua5 = await L();
  t.ok(ue1[0] === _hd('ENGINE', '1-2') && /^#1 OP HRS\s+\d+\.\d\d$/.test(ue1[1]) && /^#2 STARTS\s+\d+$/.test(ue1[4]) && ue2[0] === _hd('ENGINE', '2-2') && ue2[1].startsWith('#1 OEI HRS')
    && ua1[0] === _hd('AIRCRAFT', '1-3') && ua1[1].startsWith('TAKEOFFS') && ua1[3].startsWith('GAG CYCLES') && ua2[0] === _hd('AIRCRAFT', '1-5')
    && ua4[1] === 'LAST TAKEOFF' && ua4[2].endsWith('09:05:07') && ua4[3].endsWith('12/09/2026') && ua5[0] === _hd('AIRCRAFT', '5-5') && ua5[2].endsWith('10:01:02'),
    `USAGE — ${ue1[0]} · ${ue2[0]} · ${ua1[0]} → ${ua2[0]} · ${J(ua4)}`);

  // DPD(DIR PARM) — ACFT SNSRS 1-1 조종간 넷 · XMSN 칩 · ACFT PARM WOW
  await goto('dpd'); await key('ent');
  const sn = await L();
  // ACFT SNSRS — HOCAS 자리(hocasAxes)를 % 로: 오른쪽 반 · 당김 40% · 왼 페달 끝 · 컬렉티브 62% → 75 · 70 · 0 · 62
  const snH = await page.evaluate(() => { const o = window.hocasAxes;
    window.hocasAxes = () => ({ roll: 0.5, pitch: -0.4, yaw: -1, coll: { frac: 0.62 } });
    try { return pipLines(); } finally { window.hocasAxes = o; } });
  t.ok(/^COLL_STK_POS\s+62$/.test(snH[1]) && /^CYC_LAT_POS\s+75$/.test(snH[2]) && /^CYC_LONG_POS\s+70$/.test(snH[3]) && /^PEDAL_POS\s+0$/.test(snH[4]),
    `ACFT SNSRS — HOCAS 자리 % (${J(snH)})`);
  await page.evaluate(() => { kuhCasFltSet('CHIP DETECT IGB B', true); pip.cur = { id: 'dpdX', sel: 0, pg: 0, arg: null }; });
  const xm = await L();
  await page.evaluate(() => kuhCasFltSet('CHIP DETECT IGB B', false));
  const wow = await page.evaluate(() => { pip.cur = { id: 'dpdAc', sel: 0, pg: 0, arg: null };
    for (let i = 0; i < 30; i++) { const l = pipLines(); const j = l.findIndex(x => x.startsWith('WOW_LH')); if (j >= 0) return { head: l[0], ln: l.slice(j, j + 2).join(' ') }; kpPipKey('pgdn'); }
    return null; });
  t.ok(sn[0] === _hd('ACFT SNSRS', '1-1') && /^COLL_STK_POS\s+\d+$/.test(sn[1]) && sn[2].startsWith('CYC_LAT_POS') && sn[3].startsWith('CYC_LONG_POS') && sn[4].startsWith('PEDAL_POS')
    && xm[0] === _hd('XMSN PARM', '1-4') && xm[1] === 'IGB_CHIP' && xm[2].trim() === 'DETECTION' && wow && /FLIGHT|ON-GROUND/.test(wow.ln),
    `DPD — ${J(sn)} · ${xm[1]} ${xm[2].trim()} · ${wow && wow.head} ${wow && wow.ln.replace(/\s+/g, ' ')}`);

  // MAN VIB — MAN ACQ 1-2 · SHAFT → SURVEY → START ACQ → ON CONDITION · ACQUIRING DATA → 35초 → ACQ COMPLETE → CLR → DATA< → SURVEY 1-12
  await goto('vib');
  const vb = await L();
  await key('dn'); await key('ent');                                // SHAFT
  const sh0 = await L();
  await key('dn'); await key('ent');                                // SURVEY
  const aq = await L();
  await key('ent');                                                 // START ACQ
  await until(() => pip.run && pip.run.kind === 'acq');
  const on = await page.evaluate(() => ({ ok: _pipAcqOk('SHAFT SURVEY'), nr: engParams().nr, lines: pipLines() }));
  await page.evaluate(() => { pip.run.acc = 40; });
  await until(() => pip.run && pip.run.done);
  const done = await L();
  await key('clr');
  const sh1 = await L();
  await key('rt'); const sh2 = await L(); await key('ent');
  const sd = await L();
  t.ok(vb[0] === 'MAN ACQ      1-2' && vb[1].startsWith('>RTB') && sh0[0] === 'SHAFT' && sh0[1].startsWith('>GROUND') && aq[0] === 'SHAFT SURVEY' && aq[1] === '>START ACQ'
    && (!on.ok || J(on.lines) === 'SHAFT SURVEY / ON CONDITION / ACQUIRING DATA') && done.join('|').includes('ACQ COMPLETE')
    && sh1[2].startsWith('>SURVEY') && sh1[2].trimEnd().endsWith('DATA') && sh2[2].endsWith('DATA<') && sd[0] === _hd('SURVEY', '1-12') && sd[1] === 'ACCEL 1 PORT INP' && /^\s+\d\.\d\d$/.test(sd[2]),
    `MAN VIB — ${vb[0]} · ${J(on.lines)}(NR ${on.nr.toFixed(0)}) → ACQ COMPLETE → ${sh2[2]} → ${sd[0]} ${sd[1]}`);
  // RTB — 조건 밖이면 OFF CONDITION · 조건 글
  await goto('acq', 0, 'RTB HOVER');
  await page.evaluate(() => { S.spd = 100; });
  await key('ent');
  const off = await page.evaluate(() => ({ ok: _pipAcqOk('RTB HOVER'), lines: pipLines() }));
  await key('clr');
  t.ok(off.ok || (off.lines[2].includes('OFF CONDITION') && off.lines[3].includes('0-5KT') && off.lines[4].includes('30-80FT AGL')), `RTB HOVER 조건 밖 — ${J(off.lines)}`);

  // ALERTS — 초과사항(CAS 1 ENG CHIP) → EXCEEDANCE xx · 쪽 x-XX · 이름 두 줄 · 시각
  await page.evaluate(() => { pip.exc = []; pip._x = {}; pip._xt = {}; kuhCasFltSet('1 ENG CHIP', true); });
  await until(() => pip.exc.some(e => e.n === 'ENGINE 1 OIL CHIP DETECTED'));
  await page.evaluate(() => kuhCasFltSet('1 ENG CHIP', false));
  await goto('main', 3); await key('ent');
  const al = await L();
  await key('dn'); await key('ent');
  const ex = await page.evaluate(() => { const i = pip.exc.findIndex(e => e.n === 'ENGINE 1 OIL CHIP DETECTED'); pip.cur.pg = i; return { i, n: pip.exc.length, lines: pipLines() }; });
  t.ok(al[0].startsWith('ALERTS') && /^>CAUTION\s+\d\d$/.test(al[1]) && /^ EXCEEDANCE\s+\d\d$/.test(al[2])
    && ex.lines[0] === _hd('EXCEEDANCE', `${ex.i + 1}-${String(ex.n).padStart(2, '0')}`) && ex.lines[1] === 'ENGINE 1 OIL' && ex.lines[2] === 'CHIP DETECTED' && /^TIME\s+\d\d:\d\d:\d\d$/.test(ex.lines[3]),
    `ALERTS — ${al[1].trim()} · ${al[2].trim()} → ${J(ex.lines)}`);

  // EPAC — CDU System Tests Engine 1 이 끝나면 ETF · 날짜 · 시각
  await goto('epac'); await key('ent');
  const ep0 = await L();
  await page.evaluate(() => { sysTst.st['Engine 1'] = 'Done'; });
  await until(() => !!pip.epac[1]);
  const ep1 = await L();
  t.ok(ep0[0] === 'ENG1 EPAC' && ep0[1] === 'ETF = ---.-' && /^ETF = \d{2,3}\.\d$/.test(ep1[1]) && /^DATE\s+\d\d\/\d\d\/\d{4}$/.test(ep1[2]) && /^TIME\s+\d\d:\d\d:\d\d$/.test(ep1[3]),
    `EPAC — ${J(ep0)} → ${J(ep1)}`);

  // EVN — EVENT MARKED
  await key('evn');
  const ev = await Lm();
  t.ok(J(ev) === 'EVENT / MARKED', `EVN → ${J(ev)}`);
  await page.evaluate(() => { pip.msg = null; pip.stack = []; pip.cur = { id: 'home', sel: 0, pg: 0, arg: null }; pip.bri = 1; pip.tail = '________'; pip.epac = { 1: null, 2: null }; pip.acq = {};
    sysTst.st['Engine 1'] = '----'; try { exitSolo(); } catch (e) { /* 그만 */ } S.alt = 0; S.spd = 0; });
}
// 제목 줄 — 제목 왼쪽 · 쪽 번호 오른쪽(16글자)
function _hd(t, lbl) { return t + ' '.repeat(16 - t.length - lbl.length) + lbl; }
