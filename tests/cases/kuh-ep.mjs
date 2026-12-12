// 흰수리 훈련 · 평가(36i-kuhep.js · 36j-kuheval.js) — 사용자가 올린 '20대 주제 1페이지 기술 요약서'의 15 · 16 · 18 · 19 와 맞춰 본다
//   EP 채점(순서 · 빠뜨림 · 불필요한 조작 · 치명적 오조작 · 반응 시간 · 유지 항목) · 조건부 고장(통과 · 지속 · 복합 · 지연 · 다시 무장 · 규칙 검사) ·
//   표준화 평가(실시간 · 강평 구간 · S/A/B/Re-check · 기준 JSON) · 비행 전 브리핑(4블록 · 바람 성분 · 인쇄 · 저장) · 창 · 메뉴
//   값은 모두 만든 숫자(합성) — 실제 비행 기록은 쓰지 않는다
export const name = '흰수리 훈련 · 평가';

export async function run(page, t) {
  const r = await page.evaluate(() => {
    const o = {}, _ut = uiToast;
    const keep = { spd: S.spd, alt: S.alt, vs: S.vs, hdg: S.hdg, lat: S.lat, lon: S.lon, wd: windDir, ws: windSpd, ice: env.iceSev };
    const OV = ['pcd1', 'pcd2', 'fire1', 'fire2', 'fireExtRes', 'bp1', 'bp2', 'xFeed', 'xferSel', 'aux1Xfer', 'aux2Xfer', 'f5Xfer', 'gen1', 'gen2', 'apuContr', 'apuGen', 'airSour', 'emergPump'], ov0 = {};
    OV.forEach(k => { ov0[k] = ovhdState[k]; });
    const ovBack = () => OV.forEach(k => { if (ovhdState[k] !== ov0[k]) ovhdSet(k, ov0[k]); });
    const step = (s, d = 0.5) => { for (let i = 0; i < Math.round(s / d); i++) kuhEpStep(d); };
    try {
      uiToast = () => {};
      o.kuh = !!KUH_HUMS;
      // ── ⑮ EP 채점 ──
      // 화재(ENG1) — 순서대로 다 하면 우수
      let ep = kuhEpStart('fire', 1); S.spd = Math.round((ep.band[0] + ep.band[1]) / 2);
      o.fireSteps = ep.steps.filter(s => s[2] === 'do').map(s => s[0]).join(' ');
      step(1); ovhdSet('pcd1', 'OFF'); step(1); ovhdSet('fire1', 'ARM'); step(1); ovhdSet('fireExtRes', 'MAIN'); step(1); ovhdSet('bp1', 'OFF'); step(0.5);
      let R = kuhEp.last;
      o.fire = { cur: !!kuhEp.cur, score: R.score, grade: R.grade, why: R.why, react: R.react, seq: R.seq, omit: R.omit.length, wrong: R.wrong.length, tImm: R.tImm, keep: R.keep.map(k => k[1]) };
      kuhEpClearFault(); ovBack(); fireReset();
      // 방출을 먼저 하면(레버 전) 그 단계는 안 된 것 — 레버 뒤에 다시 방출해야
      ep = kuhEpStart('fire', 1); S.spd = Math.round((ep.band[0] + ep.band[1]) / 2);
      ovhdSet('fireExtRes', 'MAIN'); ovhdSet('fireExtRes', 'OFF'); ovhdSet('pcd1', 'OFF'); ovhdSet('fire1', 'ARM'); step(0.5);
      o.extEarly = !('ext' in kuhEp.cur.done) && ('arm' in kuhEp.cur.done);
      ovhdSet('fireExtRes', 'RESERVE'); ovhdSet('bp1', 'OFF'); step(0.5);
      o.extLate = kuhEp.last && kuhEp.last.why === '모두 수행' && kuhEp.last.omit.length === 0;
      kuhEpClearFault(); ovBack(); fireReset();
      // 치명적 오조작 — 정상 엔진(ENG2) PCD IDLE → 곧바로 불합격
      kuhEpStart('fire', 1); step(1); ovhdSet('pcd2', 'IDLE');
      R = kuhEp.last; o.fatal = { cur: !!kuhEp.cur, score: R.score, grade: R.grade, fatal: R.fatal };
      kuhEpClearFault(); ovBack(); fireReset();
      // F/FLT(ENG2) — 순서 어긋남 · F5 빠뜨림 · 절차에 없는 GEN1 OFF
      kuhEpStart('fflt', 2);
      ovhdSet('xferSel', 'OFF'); step(0.5); ovhdSet('xFeed', 'ENG2'); step(0.5); ovhdSet('aux1Xfer', 'OFF'); ovhdSet('aux2Xfer', 'OFF'); ovhdSet('gen1', 'OFF'); step(0.5);
      R = kuhEpEnd('교관이 끝냄');
      o.fflt = { score: R.score, grade: R.grade, seq: R.seq, omit: R.omit, wrong: R.wrong.length, pen: R.pen };
      kuhEpClearFault(); ovBack();
      // MGB TOT P — 상태 단계(강하 · 75 KIAS) · GEN2 를 GEN1 보다 먼저(같은 줄 — 순서를 따지지 않는다)
      kuhEpStart('mgb'); S.vs = -500; S.spd = 75; step(0.5); ovhdSet('apuContr', 'ON'); ovhdSet('apuGen', 'APU GEN'); ovhdSet('gen2', 'OFF'); ovhdSet('gen1', 'OFF'); step(0.5);
      R = kuhEp.last; o.mgb = { score: R.score, grade: R.grade, seq: R.seq, why: R.why };
      kuhEpClearFault(); ovBack(); S.vs = keep.vs;
      // 재시동 — PCD FLY 는 OFF 뒤에만
      ep = kuhEpStart('relight', 1); S.spd = Math.round((ep.band[0] + ep.band[1]) / 2);
      ovhdSet('apuContr', 'ON'); ovhdSet('apuGen', 'APU GEN'); ovhdSet('airSour', 'APU'); step(0.5);
      o.flyBefore = !('fly' in kuhEp.cur.done);
      ovhdSet('pcd1', 'OFF'); step(0.5); ovhdSet('pcd1', 'FLY'); step(0.5);
      R = kuhEp.last; o.relight = { score: R.score, grade: R.grade, why: R.why };
      kuhEpClearFault(); ovBack();
      // 1 HYD PUMP — EMERG PUMP ON
      kuhEpStart('hyd'); ovhdSet('emergPump', 'ON'); step(0.5);
      o.hyd = kuhEp.last.grade; kuhEpClearFault(); ovBack();
      // #ENG FUEL P — 아무것도 안 하면 시간 끝 · BP OFF 빠뜨림 −10(Memory Item 이 아니다 — 교범 보완 ⑤)
      ep = kuhEpStart('fuelp', 1); S.spd = Math.round((ep.band[0] + ep.band[1]) / 2); step(181, 1);
      R = kuhEp.last; o.fuelp = { why: R.why, omit: R.omit, pen: R.pen.omit, score: R.score };
      kuhEpClearFault();
      // 한 엔진 고장 — 유지 항목만(60초) · 속도를 구간 밖에 두면 감점
      ep = kuhEpStart('oei', 2); S.spd = Math.round((ep.band[0] + ep.band[1]) / 2); step(61, 1);
      o.oeiIn = { why: kuhEp.last.why, score: kuhEp.last.score, keep: kuhEp.last.keep.map(k => k[1]) };
      kuhEpClearFault();
      ep = kuhEpStart('oei', 2); S.spd = 20; step(61, 1);
      o.oeiOut = { score: kuhEp.last.score, keep: kuhEp.last.keep.map(k => k[1]), pen: kuhEp.last.pen.keep };
      kuhEpClearFault(); S.spd = keep.spd;
      o.hist = (lsJson('kuhEpHist', []) || []).length;
      o.rand = [kuhEpStart('fflt', 0).n, kuhEpEnd('x') && 0][0];
      kuhEpClearFault();

      // ── ⑯ 조건부 고장 ──
      const st = id => (kuhTrig.st[id] || {}).st || '—';
      const before = kuhTrig.log.length;
      o.valid = [kuhTrigValid({ id: 'a', name: 'b', all: [['xx', '>', 1]], act: 'mgb' }), kuhTrigValid({ id: 'a', name: 'b', all: [['agl', '=>', 1]], act: 'mgb' }),
        kuhTrigValid({ id: 'a', name: 'b', all: [['agl', '>', 1]], act: 'boom' }), kuhTrigValid({ id: 'a', name: 'b', all: [['agl', '>', 1]], act: 'mgb' })];
      o.badJson = kuhTrigAdd('{nope');
      // p1 — AGL 300 ft 통과(처음부터 위면 아니다 · 아래로 갔다 올라올 때)
      kuhTrigArm('p1', true);
      kuhTrigStep(0.2, { agl: 500, gnd: 0 }); o.p1a = st('p1');
      kuhTrigStep(0.2, { agl: 100, gnd: 0 }); kuhTrigStep(0.2, { agl: 350, gnd: 0 }); o.p1b = st('p1');
      o.p1eng = kuhEngFltOn(1, 'FLAMEOUT_PMA'); kuhEngFault(1, 'FLAMEOUT_PMA', false);
      kuhTrigArm('p1', false);
      // p2 — 제자리비행 180초 → 꼬리로터
      kuhTrigArm('p2', true);
      for (let i = 0; i < 179; i++) kuhTrigStep(1, { ias: 5, agl: 30, gnd: 0 });
      o.p2a = st('p2'); kuhTrigStep(1, { ias: 5, agl: 30, gnd: 0 }); o.p2b = st('p2');
      try { o.p2tr = typeof simTrFail !== 'undefined' ? simTrFail : null; if (typeof simTrFailSet === 'function') simTrFailSet(null); } catch (e) { o.p2tr = String(e); }
      kuhTrigArm('p2', false);
      // p3 — 외기 2°C 이하 · 구름 속 → 착빙 세기 3
      kuhTrigArm('p3', true); kuhTrigStep(0.2, { oat: 5, cloud: 1 }); o.p3a = st('p3'); kuhTrigStep(0.2, { oat: 1, cloud: 1 }); o.p3b = st('p3'); o.p3ice = env.iceSev;
      envSet({ iceSev: keep.ice }); kuhTrigArm('p3', false);
      // p4 — 이륙 뒤 5초 → FAIL FIX
      kuhTrigArm('p4', true);
      kuhTrigStep(0.2, { gnd: 1 }); kuhTrigStep(0.2, { gnd: 0 }); o.p4a = st('p4');
      for (let i = 0; i < 24; i++) kuhTrigStep(0.2, { gnd: 0 }); o.p4b = st('p4');
      for (let i = 0; i < 3; i++) kuhTrigStep(0.2, { gnd: 0 }); o.p4c = st('p4');
      o.p4ff = kuhEngFltOn(1, 'FAIL_FIX'); kuhEngFault(1, 'FAIL_FIX', false); kuhTrigArm('p4', false);
      // 교관 규칙 — once:false 면 풀렸다 다시 맞을 때 또 · 저장 · 지우기
      o.add = kuhTrigAdd(JSON.stringify({ rules: [{ id: 'u9', name: '시험 규칙', all: [['tq', '>=', 90]], act: 'cas:MGB EM P', once: false, on: true }] }));
      kuhTrigStep(0.2, { tq: 95 }); o.u1 = st('u9'); kuhTrigStep(0.2, { tq: 50 }); o.u2 = st('u9'); kuhTrigStep(0.2, { tq: 95 }); o.u3 = st('u9');
      o.cas = kuhCasFltOn('MGB EM P'); kuhCasFltSet('MGB EM P', false);
      o.saved = ((lsJson('kuhTrig', {}) || {}).user || []).some(u => u.id === 'u9') && (lsJson('kuhTrig', {}) || {}).on.u9 === true;
      o.fires = kuhTrig.log.length - before;
      kuhTrigDel('u9'); o.del = !kuhTrigRules().some(u => u.id === 'u9');
      o.vars = Object.keys(kuhTrigVars(0)).sort().join(' ');

      // ── ⑱ 표준화 평가 ──
      S.hdg = 90; const g0 = radarGroundFt(); S.alt = g0 + 20;
      kuhEvalStart('hover');
      for (let i = 0; i < 95; i++) { S.alt = g0 + 20 + (i % 2 ? 2 : -2); kuhEvalStep(0.1); }
      for (let i = 0; i < 5; i++) { S.alt = g0 + 24; kuhEvalStep(0.1); }
      R = kuhEvalStop();
      o.hover = { grade: R.grade, items: R.items.map(x => `${x.k}:${x.grade}:${x.in1}:${x.max}`).join(' ') };
      S.alt = 2000; S.spd = 100;
      kuhEvalStart('cruise');
      for (let i = 0; i < 100; i++) { S.spd = 100 + (i < 50 ? 7 : 0); S.alt = 2000 + (i < 30 ? 150 : 0); kuhEvalStep(0.1); }
      R = kuhEvalStop();
      o.cruise = { grade: R.grade, items: R.items.map(x => `${x.k}:${x.grade}:${x.in1}:${x.in2}`).join(' ') };
      kuhEvalStart('ils'); for (let i = 0; i < 10; i++) kuhEvalStep(0.1); R = kuhEvalStop();
      o.ils = R.items.map(x => `${x.k}:${x.none ? 'none' : x.grade}`).join(' ');
      // 📋 강평 구간 — 합성 기록 61줄(1초)
      const rows0 = fdr.rows;
      fdr.rows = Array.from({ length: 61 }, (_, i) => ({ t: i, lat: 35, lon: 129, alt: 1000 + (i % 3) * 10, ias: 100 + (i % 2) * 3, hdg: i % 2 ? 359 : 2, vs: 0, tq: 60, nr: 100, bnk: 0, pit: 0, gnd: false }));
      R = kuhEvalFdr('cruise', 0, 60); o.fdr = { grade: R.grade, src: R.src, hdgMax: R.items.find(x => x.k === 'hdg').max, alt: R.items.find(x => x.k === 'alt').tgt };
      R = kuhEvalFdr('hover', 0, 60); o.fdrHover = R.items.map(x => `${x.k}:${x.none ? 'none' : x.grade}`).join(' ');
      fdr.rows = rows0;
      o.noSeg = kuhEvalFdr('cruise', 5, 2);
      // 기준 JSON
      o.cfgBad = [kuhEvalCfgSet('{x'), kuhEvalCfgSet({ prof: { a: { name: 'a', items: [{ k: 'zz', t1: 1, t2: 2, tgt: 0 }] } } }), kuhEvalCfgSet({ prof: { a: { name: 'a', items: [{ k: 'alt', t1: 5, t2: 2, tgt: 0 }] } } })];
      o.cfgOk = kuhEvalCfgSet({ prof: { lvl: { name: '수평', items: [{ k: 'alt', name: '고도', unit: 'ft', tgt: 'start', t1: 200, t2: 300 }] } } });
      kuhEvalStart('lvl'); for (let i = 0; i < 10; i++) { S.alt = 2150; kuhEvalStep(0.1); } o.cfgRes = kuhEvalStop().grade;
      o.cfgStored = !!lsJson('kuhEvalCfg', null);
      kuhEvalCfgSet(null); o.cfgBack = Object.keys(kuhEval.cfg.prof).join(' ') + ' · ' + !lsJson('kuhEvalCfg', null);
      o.evHist = (lsJson('kuhEvalHist', []) || []).length;
      o.cdi = (() => { const v = kuhCdiDots(); return v === null || Number.isFinite(v); })();

      // ── ⑲ 브리핑 ──
      S.hdg = 90; windDir = 180; windSpd = 20;
      let D = kuhBriefData(); o.windR = [D.wx.head, D.wx.cross];
      windDir = 90; D = kuhBriefData(); o.windH = [D.wx.head, D.wx.cross];
      windDir = 270; D = kuhBriefData(); o.windT = [D.wx.head, D.wx.cross];
      const W = kuhWbCalc();
      o.brief = { pa: Number.isFinite(D.wx.pa), oat: Number.isFinite(D.wx.oat), da: Number.isFinite(D.wx.da), tow: D.wb && D.wb.tow === Math.round(W.gw), st: D.wb && D.wb.st,
        sum: D.wb && Math.abs(D.wb.basic + D.wb.crew + D.wb.pax + D.wb.cargo + D.wb.eaft + D.wb.fuel - D.wb.tow) <= 2, eaft: D.wb && D.wb.eaft,
        mta: D.perf && Number.isFinite(D.perf.mta), igeM: D.perf && Math.abs(D.perf.igeM - (D.perf.mta - D.perf.ige)) < 0.2, res: D.fuel.res, vne: D.perf && D.perf.vne, vneOff: D.perf && D.perf.vneOff };
      const H = kuhBriefHtml(D);
      o.html = ['① 기상 · 환경', '② 무게 · 균형(W/B)', '③ 성능 · 한계(PERF)', '④ 연료 계획 · BINGO', '밀도고도', '무연료(ZFW)', 'OEI 상승률', '예비 연료'].every(s => H.includes(s));
      const uo = window.uiOpenExternal, ad = window.appDownload; let opened = null, saved = null;
      window.uiOpenExternal = u => { opened = String(u); }; window.appDownload = (nm, data, ty) => { saved = [nm, ty, String(data).length]; };
      try { kuhBriefPrint(); kuhBriefSave(); } finally { window.uiOpenExternal = uo; window.appDownload = ad; }
      o.print = !!opened && opened.startsWith('blob:'); o.save = saved && /^briefing-\d{8}-\d{4}\.html$/.test(saved[0]) && saved[1] === 'text/html' && saved[2] > 1000;
    } finally {
      uiToast = _ut;
      if (kuhEp.cur) kuhEpEnd('검사 끝');
      kuhEvalStop();
      ['p1', 'p2', 'p3', 'p4'].forEach(id => kuhTrigArm(id, false));
      ovBack(); fireReset();
      Object.assign(S, { spd: keep.spd, alt: keep.alt, vs: keep.vs, hdg: keep.hdg, lat: keep.lat, lon: keep.lon }); windDir = keep.wd; windSpd = keep.ws;
    }
    return o;
  });
  t.ok(r.kuh, '흰수리(aw189) 갈래');
  // ⑮
  t.eq(r.fireSteps, 'pcd arm ext bp', '엔진 화재 — 점검표 순서(PCD OFF → FIRE 레버 → EXTGH → BP OFF)');
  t.ok(!r.fire.cur && r.fire.why === '모두 수행' && r.fire.score >= 90 && r.fire.grade === '우수' && r.fire.seq === 100 && r.fire.omit === 0 && r.fire.wrong === 0,
    `엔진 화재 — 순서대로 다 하면 끝나고 우수 (${JSON.stringify(r.fire)})`);
  t.ok(r.fire.react === 1 && r.fire.tImm === 4, `반응 시간 — 첫 조작 1초 · 즉시 조치(Memory Items — BP OFF 까지) 끝 4초 (${r.fire.react} · ${r.fire.tImm})`);
  t.ok(r.extEarly && r.extLate, 'FIRE 레버 전에 방출한 것은 안 친다 — 레버 뒤 다시 방출해야');
  t.ok(!r.fatal.cur && r.fatal.score === 0 && r.fatal.grade === '불합격' && /ENG2/.test(r.fatal.fatal), `정상 엔진 PCD IDLE — 곧바로 불합격 (${JSON.stringify(r.fatal)})`);
  t.ok(r.fflt.seq === 75 && r.fflt.omit.length === 1 && /F5 XFER/.test(r.fflt.omit[0]) && r.fflt.wrong === 1 && r.fflt.pen.omit === 10 && r.fflt.pen.seq === 4 && r.fflt.pen.wrong === 5 && r.fflt.score === 81 && r.fflt.grade === '만족',
    `F/FLT — 순서 75% · F5 빠뜨림 −10 · GEN1 OFF −5 → 81 만족 (${JSON.stringify(r.fflt)})`);
  t.ok(r.mgb.score === 100 && r.mgb.seq === 100 && r.mgb.why === '모두 수행', `MGB TOT P — 강하 · 75 KIAS · APU · GEN 둘(같은 줄은 순서 무관) (${JSON.stringify(r.mgb)})`);
  t.ok(r.flyBefore && r.relight.why === '모두 수행' && r.relight.grade === '우수', `재시동 — PCD FLY 는 OFF 뒤에만 (${JSON.stringify(r.relight)})`);
  t.eq(r.hyd, '우수', '1 HYD PUMP — EMERG PUMP ON');
  t.ok(r.fuelp.why === '시간 끝' && r.fuelp.omit.length === 1 && /BP1/.test(r.fuelp.omit[0]) && r.fuelp.pen === 10, `#ENG FUEL P — 180초 안에 못 하면 BP OFF 빠뜨림 −10(밑줄 항목 아님) (${JSON.stringify(r.fuelp)})`);
  t.ok(r.oeiIn.why === '모두 수행' && r.oeiIn.score === 100 && r.oeiIn.keep.every(v => v === 100), `한 엔진 고장 — NR · 속도 유지 60초 (${JSON.stringify(r.oeiIn)})`);
  t.ok(r.oeiOut.keep[1] === 0 && r.oeiOut.pen === 15 && r.oeiOut.score === 85, `속도를 구간 밖에 두면 유지 감점 (${JSON.stringify(r.oeiOut)})`);
  t.ok(r.hist >= 9, `채점 기록을 이 기기에 남긴다 (${r.hist})`);
  t.ok(r.rand === 1 || r.rand === 2, '고장 엔진 무작위');
  // ⑯
  t.ok(/모르는 변수/.test(r.valid[0]) && /모르는 비교/.test(r.valid[1]) && /모르는 고장/.test(r.valid[2]) && r.valid[3] === '' && /JSON/.test(r.badJson), `규칙 검사 (${r.valid.join(' / ')})`);
  t.ok(r.p1a === 'arm' && r.p1b === 'fired', `AGL 300 ft — 처음부터 위면 발동 안 함 · 아래에서 올라와 통과하면 발동 (${r.p1a} → ${r.p1b})`);
  t.ok(r.p1eng === true || r.p1eng === false, `엔진 정지 고장을 넣는다 (${r.p1eng})`);
  t.ok(r.p2a === 'hold' && r.p2b === 'fired', `제자리비행 180초 지속 — 179초는 아직 · 180초에 꼬리로터 (${r.p2a} → ${r.p2b} · ${r.p2tr})`);
  t.ok(r.p3a === 'arm' && r.p3b === 'fired' && r.p3ice === 3, `외기 2°C 이하 · 구름 속 → 착빙 세기 3 (${r.p3a} → ${r.p3b} · ${r.p3ice})`);
  t.ok(r.p4a === 'wait' && r.p4b === 'wait' && r.p4c === 'fired', `이륙 뒤 5초 지연 → FAIL FIX (${r.p4a} · ${r.p4b} · ${r.p4c} · ${r.p4ff})`);
  t.ok(r.add === '' && r.u1 === 'fired' && r.u2 === 'arm' && r.u3 === 'fired' && r.cas && r.saved && r.del, `교관 규칙 — once:false 다시 무장 · CAS · 저장 · 지우기 (${r.u1} ${r.u2} ${r.u3})`);
  t.ok(r.fires >= 6, `발동 기록 (${r.fires})`);
  t.eq(r.vars, 'agl air alt cloud gnd hov ias oat tq vs', '상태 변수 — AGL · IAS · TQ · 제자리 시간 · 외기 · 구름 · 지상 · 고도 · 승강률 · 이륙 뒤');
  // ⑱
  t.ok(r.hover.grade === 'S' && /^ra:S:95:4 pos:S:100:0 hdg:S:100:0$/.test(r.hover.items), `제자리비행 — RA ±3 안 95% · 최대 4 ft(±5 안) → S (${r.hover.items})`);
  t.ok(r.cruise.grade === 'Re-check' && /ias:B:50:100/.test(r.cruise.items) && /alt:Re-check:70:70/.test(r.cruise.items) && /hdg:S/.test(r.cruise.items),
    `순항 — IAS 반은 ±5 밖(±10 안) B · 고도 30% 가 ±100 밖 Re-check → 전체 Re-check (${r.cruise.items})`);
  t.ok(/loc:none/.test(r.ils) && /gs:none/.test(r.ils) && /ias:S/.test(r.ils), `ILS — 전파가 없으면 LOC · GS 는 기록 없음 (${r.ils})`);
  t.ok(r.fdr.grade === 'S' && r.fdr.src === '강평 0~60' && r.fdr.hdgMax === 3 && r.fdr.alt === 1000, `📋 강평 구간 — 기수 359/2° 는 3° 차이(북쪽 감김) · S (${JSON.stringify(r.fdr)})`);
  t.ok(/^ra:none pos:S hdg:/.test(r.fdrHover), `강평 기록에는 RA 가 없다 (${r.fdrHover})`);
  t.eq(r.noSeg, null, '구간이 없으면 채점하지 않는다');
  t.ok(/JSON/.test(r.cfgBad[0]) && /모르는 값/.test(r.cfgBad[1]) && /t2/.test(r.cfgBad[2]) && r.cfgOk === '' && r.cfgRes === 'S' && r.cfgStored, `평가 기준 JSON — 검사 · 바꾸면 그 기준으로 (${r.cfgBad.join(' / ')} · ${r.cfgRes})`);
  t.ok(/^hover cruise ils auto · true$/.test(r.cfgBack), `기본값으로 (${r.cfgBack})`);
  t.ok(r.evHist >= 6 && r.cdi, `평가 기록 · CDI 편차 (${r.evHist})`);
  // ⑲
  t.ok(r.windR[0] === 0 && r.windR[1] === 20, `바람 180°/20 kt · 기수 090 — 측풍 20(오른쪽) (${r.windR})`);
  t.ok(r.windH[0] === 20 && r.windH[1] === 0 && r.windT[0] === -20, `바람 090 — 정풍 20 · 270 — 배풍 20 (${r.windH} · ${r.windT})`);
  t.ok(r.brief.pa && r.brief.oat && r.brief.da && r.brief.tow && r.brief.sum && r.brief.mta && r.brief.igeM && ['SAFE', 'CAUTION', 'EXCEED'].includes(r.brief.st), `브리핑 값 — PA · OAT · DA · W/B 합 = TOW · MTA · IGE 여유 (${JSON.stringify(r.brief)})`);
  t.eq(r.brief.res, 340, '예비 연료 340 lb');
  t.ok(r.brief.vne > r.brief.vneOff, `VNE 동력 > 무동력 (${r.brief.vne} · ${r.brief.vneOff})`);
  t.ok(r.html, '브리핑 한 장 — 4블록(기상 · W/B · PERF · 연료)');
  t.ok(r.print && r.save, '인쇄(새 창) · HTML 저장');

  // 창 · 메뉴
  const w = await page.evaluate(async () => {
    const o = {}, vis = id => { const e = document.getElementById(id); return !!e && e.style.display === 'flex'; };
    const click = (sel) => { const b = document.querySelector(sel); if (b) b.click(); return !!b; };
    kuhEpOpen('ep'); o.ep = vis('kuhep-wrap') && !!document.querySelector('#kuhep-wrap [data-k4="go:fire"]');
    click('#kuhep-wrap [data-k4="tab:trig"]'); o.trig = !!document.querySelector('#kuhep-wrap [data-k4="arm:p1"]') && !!document.querySelector('#kuhep-wrap [data-k4v="json"]');
    click('#kuhep-wrap [data-k4="arm:p3"]'); o.armed = !!kuhTrig.on.p3; click('#kuhep-wrap [data-k4="arm:p3"]'); o.unarmed = !kuhTrig.on.p3;
    click('#kuhep-wrap [data-k4="tab:hist"]'); o.hist = /채점|기록/.test(document.getElementById('kuhep-wrap').textContent);
    click('#kuhep-wrap [data-k4="x"]'); o.epClosed = !vis('kuhep-wrap');
    kuhEvalOpen('eval'); o.ev = vis('kuheval-wrap') && !!document.querySelector('#kuheval-wrap [data-k5="go:hover"]');
    click('#kuheval-wrap [data-k5="tab:cfg"]'); o.cfg = !!document.querySelector('#kuheval-wrap [data-k5v="cfg"]');
    click('#kuheval-wrap [data-k5="tab:brief"]'); const f = document.querySelector('#kuheval-wrap iframe'); o.brief = !!f && /비행 전 브리핑/.test(f.srcdoc || '');
    click('#kuheval-wrap [data-k5="x"]'); o.evClosed = !vis('kuheval-wrap');
    kuhBriefOpen(); o.briefOpen = vis('kuheval-wrap') && !!document.querySelector('#kuheval-wrap iframe'); click('#kuheval-wrap [data-k5="x"]');
    o.menu = ['kuhEpOpen', 'kuhEvalOpen'].every(f2 => SCN_EMG.some(x => x[1] === f2)) && ['kuhEpOpen', 'kuhEvalOpen', 'kuhBriefOpen'].every(f2 => FIND_ITEMS.some(x => x[1] === f2));
    return o;
  });
  t.ok(w.ep && w.trig && w.armed && w.unarmed && w.hist && w.epClosed, `🎯 창 — EP · 조건부 고장(ARM 단추) · 기록 탭 (${JSON.stringify(w)})`);
  t.ok(w.ev && w.cfg && w.brief && w.evClosed && w.briefOpen, '📏 창 — 평가 · 기준 JSON · 브리핑(미리 보기)');
  t.ok(w.menu, '🎬 시나리오 🚨 비상절차 · 🔍 기능 찾기에 있다');
}
