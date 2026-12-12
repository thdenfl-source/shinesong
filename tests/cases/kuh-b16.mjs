// 흰수리 교범 보완 16 주제 B부(5~10) — 사용자가 올린 '16대 핵심 주제 1페이지 기술 요약서'와 맞춰 본다
//   5 Memory Items — 교범 3.1.2 밑줄 항목만 즉시 조치(❗) · 매크로(EMER ENG SHUTDOWN · EMER APU START) · CDU 점검표 MEM 표시
//   6 꼬리로터 — 좌 페달 고정(낮은 피치) · 우 페달 고정(높은 피치) · T/R CABLE(25~110 KIAS 기수 우 · 25 아래 · 125 위 기수 좌)
//   7 · 8 두 엔진 고장 · 불시착수 · 화재(지상 · 공중 · APU · 전기) · 연기 · BATT TEMP · 구동축 — EP 채점 절차
//   9 AFCS — FMA 적색 10초 점멸 → 황색(OFF · 축 상실) · COLL LINK 는 AP2 OFF→ON 으로 풀림(지속이면 남음) · 130 KIAS
//   10 전기 — 배터리 단독이면 DC-DIRECT 만 · APU 단독이면 AC/DC NON-ESS 차단
//   값은 모두 만든 숫자(합성) — 실제 비행 기록은 쓰지 않는다
export const name = '흰수리 교범 보완 B';

export async function run(page, t) {
  const r = await page.evaluate(() => {
    const o = {}, _ut = uiToast;
    const so = simModeOn; if (!simModeOn) toggleSimMode(true);
    const OV = ['pcd1', 'pcd2', 'fuel1', 'fuel2', 'fire1', 'fire2', 'fireExtRes', 'bp1', 'bp2', 'gen1', 'gen2', 'batt', 'tru1', 'tru2', 'apuContr', 'apuGen', 'apuFire',
      'airSour', 'emergPump', 'ecsMode', 'airSel', 'wiper', 'floatArm', 'ap1', 'ap2'], ov0 = {};
    OV.forEach(k => { ov0[k] = ovhdState[k]; });
    const ovBack = () => OV.forEach(k => { if (ovhdState[k] !== ov0[k]) ovhdSet(k, ov0[k]); });
    const keep = { spd: S.spd, tq: S.tq, alt: S.alt, vs: S.vs, gnd: _simOnGnd };
    const step = (s, d = 0.5) => { for (let i = 0; i < Math.round(s / d); i++) kuhEpStep(d); };
    try {
      uiToast = () => {};
      o.kuh = !!KUH_HUMS;
      // ── ⑥ 꼬리로터 ──
      const T = TUNE.trFail;
      simTrFailSet('fixedL'); o.fixL = _trFailTq; simTrFailSet('fixedR'); o.fixR = _trFailTq;
      simTrFailSet('cable'); o.cableCas = kuhCasFltOn('T/R CABLE');
      o.side = [10, T.cableLo, 60, T.cableHi, (T.cableHi + T.cableHi2) / 2, T.cableHi2, 140].map(v => Math.round(simTrCableSide(v) * 100) / 100);
      simTrFailSet(null); o.cableOff = !kuhCasFltOn('T/R CABLE');
      simTrFailSet('xx'); o.unknown = simTrFail;
      // ── ⑩ 전기 버스 ──
      o.busRows = KUH_BUS.map(b => b[0]).join(' ');
      ovhdSet('gen1', 'OFF'); ovhdSet('gen2', 'OFF');
      const E = elecState();
      o.batt = { only: E.battOnly, dir: kuhBusOn('dcDir1') && kuhBusOn('dcDir2'), ess: kuhBusOn('dcEss1') || kuhBusOn('dcEss2'), sec: kuhBusOn('dcSec'), ness: kuhBusOn('dcNess'),
        egpws: kuhEquipOn('EGPWS'), tcas: kuhEquipOn('TCAS'), eoir: kuhEquipOn('EO/IR') };
      // APU GEN 단독 — 주 발전기 없음 · APU 가 돈다고 친다
      const ag = window.apuGenOn; window.apuGenOn = () => true;
      try { o.apu = { conn: elecState().apuConn, acNess: kuhBusOn('acNess'), dcNess: kuhBusOn('dcNess'), ess: kuhBusOn('dcEss1') && kuhBusOn('dcEss2') && kuhBusOn('dcSec'), ac: kuhBusOn('acEss1') }; }
      finally { window.apuGenOn = ag; }
      ovBack();
      // ── ⑨ AFCS ──
      const fma = () => {
        const proto = CanvasRenderingContext2D.prototype, orig = proto.fillText, seen = [];
        proto.fillText = function (x, ...a) { seen.push([String(x), this.fillStyle]); return orig.call(this, x, ...a); };
        try { drawPFD(); } finally { proto.fillText = orig; }
        return seen.filter(([x]) => x === 'SAS' || x === 'OFF');
      };
      kuhAfcsFault('semaBoth:P', true);
      let A = afcsAxes(); o.sema = { lost: A.lost.join(','), vne: A.vne130, lim: Math.round(simVneLim()) };
      o.semaFma = fma().map(([x, c]) => x + ':' + c).join(' ');
      _fmaWarnT[2] = performance.now() - 11000; o.semaFmaLate = fma().map(([x, c]) => x + ':' + c).join(' ');
      kuhAfcsFault('semaBoth:P', false);
      kuhAfcsFault('apm1', true); kuhAfcsFault('apm2', true);
      o.failFma = fma().map(([x, c]) => x + ':' + c).join(' ');
      kuhAfcsFault('apm1', false); kuhAfcsFault('apm2', false);
      o.okFma = fma().length;
      // COLL LINK — AP2 OFF → ON 이면 풀린다 · 지속이면 남는다
      kuhAfcsFault('coll', true); afcsCollStep(); ovhdSet('ap2', 'IN'); afcsCollStep(); ovhdSet('ap2', 'OUT'); afcsCollStep();
      o.collSoft = afcsFault.collLink;
      kuhAfcsFault('collHard', true); ovhdSet('ap2', 'IN'); afcsCollStep(); ovhdSet('ap2', 'OUT'); afcsCollStep();
      o.collHard = afcsFault.collLink && afcsAxes().vne130;
      kuhAfcsFault('collHard', false); ovBack();
      o.sema2 = (kuhAfcsFault('sema2:YR', true), afcsAxes().vne130 && !afcsAxes().lost.some(Boolean));
      kuhAfcsFault('sema2:YR', false);
      // ── ⑤ Memory Items — 점검표 MEM 표시 ──
      const leaves = []; (function walk(n) { (n.children || []).forEach(walk); if (n.items) leaves.push(n); })(CDU_CL.emerg);
      const memN = leaves.filter(n => Array.isArray(n.mem));
      o.memNodes = memN.length;
      o.memBad = memN.filter(n => n.mem.some(i => !n.items[i] || n.items[i].startsWith('› '))).map(n => n.name);
      const nd = nm => leaves.find(n => n.name === nm) || {};
      o.memDual = (nd('두 엔진 고장').mem || []).map(i => nd('두 엔진 고장').items[i]).join('|');
      o.memFire = (nd('비행 중 엔진 화재').mem || []).length;
      o.batTemp = nd('BATT TEMP 주의').items.join('|');
      o.macro = !!leaves.find(n => /매크로/.test(n.name));
      // 두 엔진 고장 — 엔진이 돌 때 넣는다(먼저 — 뒤 절차들이 엔진을 멈춰 둔다)
      let ep = kuhEpStart('dual'); o.dual = ep.steps.map(s => s[0] + ':' + s[2]).join(' '); o.dualOut = [1, 2].map(n => kuhEngFltOn(n, 'FLAMEOUT_PMA')).join(',');
      kuhEpEnd('x'); kuhEpClearFault();
      // 즉시 조치 표시(❗) — 교범 3.1.2 밑줄 항목만
      const imm = id => { const ep = kuhEpStart(id, 1); const s = ep.steps.filter(x => x[2] === 'do').map(x => x[0] + (x[3] ? '!' : '')).join(' '); kuhEpEnd('x'); kuhEpClearFault(); ovBack(); return s; };
      o.immFire = imm('fire'); o.immFuelp = imm('fuelp'); o.immHyd = imm('hyd'); o.immRelight = imm('relight'); o.immShaft = imm('shaft'); o.immDitch = imm('ditch');
      fireReset();
      // ── ⑦ ⑧ 새 EP 채점 ──
      S.spd = 90; S.vs = -500; _simOnGnd = false;
      ep = kuhEpStart('shaft', 1); S.spd = Math.round((ep.band[0] + ep.band[1]) / 2);
      step(1); ovhdSet('pcd1', 'OFF'); step(0.5); ovhdSet('fuel1', 'CLOSE'); step(0.5); ovhdSet('bp1', 'OFF'); step(0.5);
      let R = kuhEp.last; o.shaft = { why: R.why, grade: R.grade, seq: R.seq, omit: R.omit.length };
      kuhEpClearFault(); ovBack();
      // 순서 어긋남 — BP 를 먼저 내리면 FUEL 뒤가 아니라 안 친다
      kuhEpStart('shaft', 2); ovhdSet('bp2', 'OFF'); ovhdSet('pcd2', 'OFF'); step(0.5); o.shaftBpEarly = !('bp2' in kuhEp.cur.done);
      kuhEpEnd('x'); kuhEpClearFault(); ovBack();
      kuhEpStart('ditch'); S.spd = 80;
      ovhdSet('floatArm', 'IN'); ovhdSet('wiper', 'HI'); step(0.5);
      ['pcd1', 'pcd2'].forEach(k => ovhdSet(k, 'OFF')); step(0.5); ['fuel2', 'fuel1'].forEach(k => ovhdSet(k, 'CLOSE')); step(0.5); ['bp1', 'bp2'].forEach(k => ovhdSet(k, 'OFF')); step(0.5);
      R = kuhEp.last; o.ditch = { why: R.why, omit: R.omit.length, seq: R.seq, wrong: R.wrong.length };
      kuhEpClearFault(); ovBack();
      _simOnGnd = true;
      kuhEpStart('gndFire', 2); ovhdSet('pcd2', 'OFF'); ovhdSet('pcd1', 'OFF'); step(0.5); ovhdSet('fire2', 'ARM'); step(0.5); ovhdSet('fireExtRes', 'MAIN'); step(0.5);
      ovhdSet('bp1', 'OFF'); ovhdSet('bp2', 'OFF'); ovhdSet('apuContr', 'OFF'); step(0.5);
      R = kuhEp.last; o.gnd = { why: R.why, grade: R.grade, fatal: R.fatal };
      kuhEpClearFault(); ovBack(); fireReset(); _simOnGnd = false;
      kuhEpStart('apuFire'); ovhdSet('fireExtRes', 'MAIN'); ovhdSet('fireExtRes', 'OFF'); step(0.5); ovhdSet('apuFire', 'PULLED'); step(0.5); ovhdSet('fireExtRes', 'RESERVE'); step(0.5);
      R = kuhEp.last; o.apuFire = { why: R.why, omit: R.omit.length };
      kuhEpClearFault(); ovBack(); fireReset();
      kuhEpStart('elecFire'); ovhdSet('gen2', 'OFF'); ovhdSet('gen1', 'OFF'); step(0.5);
      o.elecFire = kuhEp.last.why; kuhEpClearFault(); ovBack();
      kuhEpStart('battTemp'); o.battTempCas = elecState().bat.t > 71; ovhdSet('batt', 'OFF'); step(0.5);
      o.battTemp = kuhEp.last.grade; kuhEpClearFault(); ovBack();
      kuhEpStart('smoke'); ovhdSet('ecsMode', 'VENT'); ovhdSet('airSel', 'CABIN AIR'); ovhdSet('airSel', 'EXT AIR'); step(0.5);
      o.smoke = kuhEp.last.why; kuhEpClearFault(); ovBack();
      kuhEpStart('afcs'); o.afcsFail = afcsAxes().fail; S.spd = 110; step(61, 1);
      R = kuhEp.last; o.afcsEp = { why: R.why, keep: R.keep.map(k => k[1]) }; kuhEpClearFault(); o.afcsClr = !afcsAxes().fail;
      ep = kuhEpStart('trHover'); o.trHover = ep.steps.filter(s => s[2] === 'do').map(s => s[0] + (s[3] ? '!' : '')).join(' '); o.trHoverInj = simTrFail;
      kuhEpEnd('x'); kuhEpClearFault(); o.trHoverClr = simTrFail;
      // 조건부 고장 — 꼬리로터 다섯 갈래 · AFCS
      o.trig = [kuhTrigValid({ id: 'a', name: 'b', all: [['ias', '>', 1]], act: 'tr:cable' }), kuhTrigValid({ id: 'a', name: 'b', all: [['ias', '>', 1]], act: 'afcs:semaBoth:P' })];
      // 고장 창 — AFCS 단추
      kuhSys2Open('flt'); const w = document.getElementById('kuhsys2-wrap');
      o.winBtns = ['afcs:apm1', 'afcs:semaBoth:P', 'afcs:coll', 'afcs:collHard', 'tr:fixedL', 'tr:fixedR', 'tr:cable'].filter(k => w.querySelector(`[data-k2="${k}"]`)).length;
      w.querySelector('[data-k2="afcs:semaBoth:YR"]').click(); o.winOn = afcsFault.semaBoth.YR;
      w.querySelector('[data-k2="clear"]').click(); o.winClr = !afcsFault.semaBoth.YR;
      kuhSys2Open(); document.querySelector('#kuhsys2-wrap [data-k2="x"]').click();
    } finally {
      uiToast = _ut; ovBack(); fireReset(); simTrFailSet(null);
      ['apm1', 'apm2'].forEach(k => { afcsFault[k] = false; }); afcsFault.collLink = false; afcsFault.collHard = false;
      Object.assign(S, { spd: keep.spd, tq: keep.tq, alt: keep.alt, vs: keep.vs }); _simOnGnd = keep.gnd;
      if (!so) toggleSimMode(false);
    }
    return o;
  });
  t.ok(r.kuh, '흰수리(aw189) 갈래');
  // ⑥
  t.ok(r.fixL === 35 && r.fixR === 85, `좌 페달 고정 = 낮은 피치(TQ ${r.fixL}) · 우 페달 고정 = 높은 피치(TQ ${r.fixR})에 맞춘 꼬리로터`);
  t.eq(r.side.join(','), '1,1,-1,-1,0,1,1', 'T/R CABLE — 25 KIAS 아래 기수 좌(+1) · 25~110 우(−1) · 110~125 이어서 · 125 위 좌');
  t.ok(r.cableCas && r.cableOff, 'T/R CABLE 주의 — 고장을 넣으면 뜨고 풀면 사라진다');
  t.eq(r.unknown, null, '모르는 꼬리로터 고장 이름은 넣지 않는다');
  // ⑩
  t.ok(/acNess dcNess dcEss1 dcEss2 dcSec dcDir1 dcDir2 battUtil/.test(r.busRows), `버스 줄 — DC-NON ESS · DC-ESS 1 · DC-SEC 를 더했다 (${r.busRows})`);
  t.ok(r.batt.only && r.batt.dir && !r.batt.ess && !r.batt.sec && !r.batt.ness && r.batt.egpws && !r.batt.tcas && !r.batt.eoir,
    `배터리 단독 — DC-DIRECT(EGPWS)만 · DC-ESS(TCAS) · DC-SEC(EO/IR) · DC-NON ESS 차단 (${JSON.stringify(r.batt)})`);
  t.ok(r.apu.conn && !r.apu.acNess && !r.apu.dcNess && r.apu.ess && r.apu.ac, `APU GEN 단독 — AC/DC NON-ESS 만 차단 · 필수 버스는 산다 (${JSON.stringify(r.apu)})`);
  // ⑨
  t.ok(r.sema.lost === 'false,false,true' && r.sema.vne && r.sema.lim <= 130, `피치 SEMA 둘 — 피치 축 상실 · 130 KIAS (${JSON.stringify(r.sema)})`);
  t.ok(/SAS:#ff3030/.test(r.semaFma) && /SAS:#ffb000/.test(r.semaFmaLate) && !/#ff3030/.test(r.semaFmaLate), `축 상실 — FMA 적색으로 시작 · 10초 뒤 황색 (${r.semaFma} → ${r.semaFmaLate})`);
  t.ok(/^(OFF:#ff3030 ?){1,3}$/.test(r.failFma), `AFCS FAIL(전원 있음) — FMA 세 칸 OFF 적색 점멸 (${r.failFma})`);
  t.eq(r.okFma, 0, '고장을 풀면 SAS · OFF 가 없다');
  t.ok(r.collSoft === false && r.collHard, 'COLL LINK — AP2 OFF→ON 으로 풀린다 · 지속(하드)은 남아 130 KIAS');
  t.ok(r.sema2, 'SEMA2 하나 — 축은 남고(황색 저하) 130 KIAS');
  // ⑤
  t.ok(r.memNodes >= 25 && !r.memBad.length, `점검표 MEM 표시 ${r.memNodes}곳 — 조건 줄('›')에는 붙지 않는다 (${r.memBad.join(' · ')})`);
  t.eq(r.memDual, 'AUTOROTATE', '두 엔진 고장 — AUTOROTATE 만 밑줄');
  t.eq(r.memFire, 6, '비행 중 엔진 화재 — 속도 유지 · PCD · FIRE 레버 · EXTGH · BP · POSSIBLE 밑줄');
  t.ok(/BATT – OFF\|LAND AS SOON AS POSSIBLE/.test(r.batTemp) && r.macro, `BATT TEMP — BATT OFF → POSSIBLE · 매크로 줄 (${r.batTemp})`);
  t.eq(r.immFire, 'pcd! arm! ext! bp!', '엔진 화재 — PCD · FIRE 레버 · EXTGH · BP 모두 즉시 조치');
  t.ok(!/!/.test(r.immFuelp) && !/!/.test(r.immHyd) && !/!/.test(r.immRelight), `밑줄이 없는 절차(FUEL P · HYD PUMP · 재시동)는 즉시 조치가 없다 (${r.immFuelp} / ${r.immHyd} / ${r.immRelight})`);
  t.ok(/apu apug air off fly/.test(r.immRelight), `재시동 — EMER APU START(APU CONTR → APU GEN) 매크로 (${r.immRelight})`);
  t.eq(r.immShaft, 'pcd1! fuel1! bp1!', '구동축 — EMER ENG SHUTDOWN(PCD → FUEL → BP) 즉시 조치');
  t.ok(/pcd1! pcd2! fuel1! fuel2! bp1! bp2!$/.test(r.immDitch) && /^arm wiper/.test(r.immDitch), `불시착수 — FLOAT ARM · WIPER 뒤 EMER ENG SHUTDOWN 둘 (${r.immDitch})`);
  // ⑦ ⑧
  t.ok(r.shaft.why === '모두 수행' && r.shaft.grade === '우수' && r.shaft.seq === 100 && r.shaft.omit === 0, `구동축 — 매크로 순서대로 우수 (${JSON.stringify(r.shaft)})`);
  t.ok(r.shaftBpEarly, 'EMER ENG SHUTDOWN — FUEL 전에 내린 BP 는 안 친다');
  t.ok(r.ditch.why === '모두 수행' && r.ditch.omit === 0 && r.ditch.seq === 100 && r.ditch.wrong === 0, `불시착수 — 엔진 둘은 같은 줄(1 · 2 순서 무관) (${JSON.stringify(r.ditch)})`);
  t.ok(r.gnd.why === '모두 수행' && !r.gnd.fatal && r.gnd.grade === '우수', `지상 화재 — PCD 둘 → FIRE 레버 → EXTGH → BP → APU CONTR OFF (${JSON.stringify(r.gnd)})`);
  t.ok(r.apuFire.why === '모두 수행' && r.apuFire.omit === 0, `APU 화재 — T-핸들 뒤의 방출만 친다 (${JSON.stringify(r.apuFire)})`);
  t.eq(r.elecFire, '모두 수행', '전기 화재 — GEN1 · GEN2 OFF');
  t.ok(r.battTempCas && r.battTemp === '우수', 'BATT TEMP — 71°C 넘음 · BATT OFF');
  t.eq(r.smoke, '모두 수행', '연기 — ECS VENT · AIR SEL EXT AIR');
  t.ok(r.afcsFail && r.afcsEp.why === '모두 수행' && r.afcsEp.keep[0] === 100 && r.afcsClr, `AFCS FAIL — 130 KIAS 이내 유지 (${JSON.stringify(r.afcsEp)})`);
  t.ok(r.trHover === 'col! pcd1! pcd2!' && r.trHoverInj === 'drive' && r.trHoverClr === null, `제자리 꼬리로터 추력 상실 — 컬렉티브 감소 → PCD OFF (${r.trHover})`);
  t.ok(/^nr:keep spd:keep ep:do apu:do apug:do land:info$/.test(r.dual) && r.dualOut === 'true,true', `두 엔진 고장 — AUTOROTATE(NR 88~110) · EMERG PUMP · EMER APU START (${r.dual} · ${r.dualOut})`);
  t.ok(r.trig.every(x => x === ''), `조건부 고장 — tr:cable · afcs 규칙 (${r.trig.join(' / ')})`);
  t.ok(r.winBtns === 7 && r.winOn && r.winClr, `🛠 고장 창 — AFCS · 꼬리로터 단추 (${r.winBtns}) · 모두 풀기`);
}
