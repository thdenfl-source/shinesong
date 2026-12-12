// 흰수리 교범 한계(36f-kuhlim.js) — 사용자가 올린 '20대 주제 1페이지 기술 요약서'의 1 · 2 · 4 · 17 · 20 과 맞춰 본다
//   한계 DB(값 · 출처) · 토크 띠(AEO 70 KIAS 위/아래 · OEI · 훈련 · 눈금) · EIS 띠(TGT · NG · NP · NR 동력/무동력 · EOP · HYD) ·
//   시간 한계(5분 · 20초) · 곧바로 넘음(빨강) · 측방 비행 · 롤(착빙 30°) · OEI · 착빙 VNE 120 · 📖 창 · 🧰 도구 메뉴
export const name = '흰수리 교범 한계';

export async function run(page, t) {
  const r = await page.evaluate(() => {
    const o = {};
    o.kuh = !!KUH_HUMS;
    // ── 한계 DB — 줄마다 값 · 단위 · 절 ──
    const rows = Object.values(KUH_LIM);
    o.db = { n: rows.length, bad: rows.filter(x => !Number.isFinite(x.v) || !x.unit || !x.sec).map(x => x.id), src: kuhLimSrc('vOei'), side: kuhLimV('vSide') };
    // ── 토크 띠 ──
    const so = simModeOn; if (!simModeOn) toggleSimMode(true);
    frameOff('kuhLim');                                                   // 박자가 끼어들지 않게 — 아래에서 kuhLimStep 으로 시간을 넣는다
    const keep = { spd: S.spd, tq: S.tq, alt: S.alt, pit: S.pit, bnk: S.bnk, lat: simLat, gnd: _simOnGnd, eng: simEng, trng: simEngTrng, mode: simOeiMode, ice: envIce.cond, vs: S.vs };
    const lims = () => [tqLimitCont(), tqLimitRed(), tqScaleMax()];
    S.spd = 80; o.fast = { l: lims(), b: [tqBand(99), tqBand(101)] };
    S.spd = 40; o.slow = { l: lims(), b: [tqBand(99), tqBand(105), tqBand(115)] };
    simEng = 1; simEngTrng = false; simOeiMode = 'HI';
    o.oei = { mode: kuhEngMode(), l: lims(), b: [tqBand(140), tqBand(150), tqBand(170)], vne: simVneLim() };
    simEngTrng = true; o.trn = { mode: kuhEngMode(), l: lims() };
    simOeiMode = 'LOW'; o.trnLo = kuhEngMode();
    simEng = keep.eng; simEngTrng = keep.trng; simOeiMode = keep.mode;
    // ── EIS 띠 ──
    const P = (np, nr) => ({ e1: { np }, e2: { np }, nr });
    o.tgt = [kuhEisBand('tgt', 880), kuhEisBand('tgt', 900), kuhEisBand('tgt', 960)];
    simEng = 1; simEngTrng = false; simOeiMode = 'HI';
    o.tgtOei = [kuhEisBand('tgt', 960), kuhEisBand('tgt', 980)];
    simEng = keep.eng; simEngTrng = keep.trng; simOeiMode = keep.mode;
    o.ng = [kuhEisBand('ng', 103), kuhEisBand('ng', 104.5), kuhEisBand('ng', 105.5)];
    o.np = [kuhEisBand('np', 100), kuhEisBand('np', 110), kuhEisBand('np', 120)];
    o.nrOn = [kuhEisBand('nr', 100, P(100, 100)), kuhEisBand('nr', 95, P(95, 95)), kuhEisBand('nr', 105, P(105, 105))];
    o.nrOff = [kuhEisBand('nr', 106, P(100, 106)), kuhEisBand('nr', 112, P(100, 112)), kuhEisBand('nr', 116, P(100, 116)), kuhEisBand('nr', 86, P(70, 86))];
    o.eop = [kuhEisBand('eop', 68), kuhEisBand('eop', 25), kuhEisBand('eop', 15), kuhEisBand('eop', 150)];
    o.hyd = [kuhEisBand('hyd', 3000), kuhEisBand('hyd', 2500), kuhEisBand('hyd', 2000), kuhEisBand('hyd', 3700)];
    o.sc = kuhEisScale('np').lines.map(x => x[0]);
    // ── 시간 한계 · 초과 기록 ──
    kuhExcClear();
    const setF = (spd, tq) => { S.spd = spd; S.tq = tq; S.alt = 500; S.pit = 0; S.bnk = 0; simLat = 0; S.vs = 0; _simOnGnd = false; envIce.cond = false; };
    const keys = () => kuhExc.list.map(e => e.key + ':' + e.z).join(',');
    setF(40, 105); kuhLimStep(299); o.t299 = keys();                       // 101~113% — 5분 안
    kuhLimStep(2); o.t301 = keys();                                       // 5분 넘음 → TQ1 · TQ2
    o.lim5 = (kuhExc.list[0] || {}).lim;
    o.fdrOn = typeof fdr !== 'undefined' && fdr.on;
    o.fdrNotes = o.fdrOn ? fdr.ev.filter(e => /한계 넘음 — TQ1/.test(e.txt)).length : -1;
    setF(40, 60); kuhLimStep(0.1); o.closed = Object.keys(kuhExc.open).length;
    kuhExcClear();
    setF(30, 120); kuhLimStep(19); o.tr19 = keys(); kuhLimStep(2); o.tr21 = keys();   // 35 KIAS 이하 114~125% — 20초
    setF(40, 60); kuhLimStep(0.1); kuhExcClear();
    setF(40, 116); kuhLimStep(0.1); o.red40 = keys();                     // 35 KIAS 넘어 114% 위 — 곧바로
    setF(40, 60); kuhLimStep(0.1); kuhExcClear();
    setF(80, 101); kuhLimStep(0.1); o.red80 = keys();                     // 70 KIAS 위 100% 넘음 — 곧바로
    const e80 = kuhExc.list[0] || {}; o.src80 = e80.src;
    setF(80, 104); kuhLimStep(1); o.peak = e80.peak; o.dur = +e80.dur.toFixed(1);
    o.sum = kuhExcSummary().map(s => s.key + ':' + s.n).join(',');
    setF(40, 60); kuhLimStep(0.1); kuhExcClear();
    // ── 측방 · 롤 · 착빙 ──
    setF(10, 60); simLat = 40; kuhLimStep(0.1); o.side = keys();
    setF(80, 60); kuhLimStep(0.1); kuhExcClear();
    setF(80, 60); S.bnk = 35; kuhLimStep(0.1); o.bnk35 = keys();
    envIce.cond = true; o.vneIce = simVneLim(); kuhLimStep(0.1); o.bnkIce = keys();
    setF(80, 60); kuhLimStep(0.1);
    // ── 📖 창 ──
    kuhLimOpen('exc');
    const w = document.getElementById('kuhlim-wrap');
    o.win = { open: w && w.style.display === 'flex', exc: /초과 기록/.test(w.textContent) && /롤/.test(w.textContent) };
    w.querySelector('[data-kl="tab:db"]').click();
    w.querySelector('[data-kl="grp:속도"]').click();
    o.win.db = /FLM 1\.2\.3/.test(w.textContent) && /측방/.test(w.textContent);
    w.querySelector('[data-kl="x"]').click(); o.win.closed = w.style.display !== 'flex';
    o.tools = TOOLS.some(x => x[1] === 'kuhLimOpen') && FIND_ITEMS.some(x => x[1] === 'kuhLimOpen');
    // 되돌리기
    kuhExcClear();
    Object.assign(S, { spd: keep.spd, tq: keep.tq, alt: keep.alt, pit: keep.pit, bnk: keep.bnk, vs: keep.vs });
    simLat = keep.lat; _simOnGnd = keep.gnd; envIce.cond = keep.ice;
    frameOn('kuhLim', kuhLimTick, 10);
    if (!so) toggleSimMode(false);
    return o;
  });
  t.ok(r.kuh, '흰수리(aw189)');
  t.ok(r.db.n >= 70 && !r.db.bad.length && /1\.2\.3/.test(r.db.src) && r.db.side === 35, `한계 DB — ${r.db.n}줄 모두 값 · 단위 · 절 (빠짐 ${r.db.bad.join(',')}) · 출처 '${r.db.src}'`);
  t.eq(JSON.stringify(r.fast), JSON.stringify({ l: [100, 100, 140], b: ['green', 'red'] }), 'TQ AEO 70 KIAS 위 — 100% 넘으면 곧 빨강(노랑 없음)');
  t.eq(JSON.stringify(r.slow), JSON.stringify({ l: [100, 114, 140], b: ['green', 'yellow', 'red'] }), 'TQ AEO 70 KIAS 아래 — 노랑 100~114 · 빨강 >114');
  t.ok(r.oei.mode === 'OEI_HI' && JSON.stringify(r.oei.l) === '[145,165,180]' && JSON.stringify(r.oei.b) === '["green","yellow","red"]', `TQ OEI — 녹 ~145 · 노 ~165 · 빨 · 눈금 180 (${JSON.stringify(r.oei)})`);
  t.ok(r.oei.vne <= 120, `OEI VNE 120 KIAS(FLM 1.2.3) — ${r.oei.vne}`);
  t.ok(r.trn.mode === 'TRN_HI' && JSON.stringify(r.trn.l) === '[127,145,180]' && r.trnLo === 'TRN_LO', `TQ 훈련 — 127 · 145 (${JSON.stringify(r.trn)} · ${r.trnLo})`);
  t.eq(r.tgt.join(''), 'gyr', 'TGT AEO — ≤892 녹 · 892~951 노 · >951 빨');
  t.eq(r.tgtOei.join(''), 'yr', 'TGT OEI HI — 951~974 노 · >974 빨');
  t.eq([r.ng.join(''), r.np.join('')].join(' '), 'gyr gyr', 'NG 104/105 · NP 104/119');
  t.eq(r.nrOn.join(''), 'grr', 'NR 동력 — 96~104 녹 · 밖은 빨강');
  t.eq(r.nrOff.join(''), 'gyry', 'NR 무동력(NR ≥ NP+2) — 88~110 녹 · 110~114 노 · >114 빨 · 84~88 노');
  t.eq([r.eop.join(''), r.hyd.join('')].join(' '), 'gyry gyrr', 'EOP 20/31/100/200 · HYD P 2,200/2,700/3,200/3,600');
  t.eq(JSON.stringify(r.sc), '[119,104]', 'NP 계기 선 — 119 빨 · 104 노');
  t.ok(r.t299 === '' && /TQ1:yel/.test(r.t301) && /TQ2:yel/.test(r.t301) && /5분/.test(r.lim5), `TQ 101~113% 5분 — 299초는 괜찮고 301초에 넘음 (${r.t299} → ${r.t301} · ${r.lim5})`);
  t.ok(!r.fdrOn || r.fdrNotes >= 1, `시간 한계 넘음은 강평 사건에도 (${r.fdrNotes})`);
  t.eq(r.closed, 0, '녹색으로 돌아오면 넘음을 닫는다');
  t.ok(r.tr19 === '' && /TQ1:tr/.test(r.tr21), `35 KIAS 이하 114~125% — 20초 (${r.tr19} → ${r.tr21})`);
  t.ok(/TQ1:red/.test(r.red40), `35 KIAS 넘어 114% 위는 곧바로 (${r.red40})`);
  t.ok(/TQ1:red/.test(r.red80) && /1\.10 EIS · 쪽 1\.10-1~13 · 개정 FLM Rev\.006/.test(r.src80), `70 KIAS 위 101% 곧바로 · 출처 — 절 · 쪽 · 개정 (${r.red80} · ${r.src80})`);
  t.ok(r.peak === 104 && r.dur >= 1, `넘음 — 최고값 · 길이 (${r.peak} · ${r.dur}s)`);
  t.ok(/TQ1:1/.test(r.sum), `칸마다 모아 보기 (${r.sum})`);
  t.ok(/SIDE:red/.test(r.side), `측방 비행 35 kt (${r.side})`);
  t.ok(r.bnk35 === '' && /BNK:red/.test(r.bnkIce) && r.vneIce <= 120, `롤 — 평소 60° · 착빙 30° · 착빙 VNE 120 (${r.bnk35} → ${r.bnkIce} · ${r.vneIce})`);
  t.ok(r.win.open && r.win.exc && r.win.db && r.win.closed, `📖 창 — 초과 기록 · 교범 한계 · 출처 (${JSON.stringify(r.win)})`);
  t.ok(r.tools, '🧰 도구 메뉴 · 🔍 기능 찾기에 있다');
}
