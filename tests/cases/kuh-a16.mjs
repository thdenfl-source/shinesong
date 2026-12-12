// 흰수리 교범 보완 16 주제 A부(1~4) — 사용자가 올린 '16대 핵심 주제 1페이지 기술 요약서'와 맞춰 본다
//   1 무동력 VNE — FLM 1.2.1 그림 1(기압고도 · 외기 · 기본 120 · EAFT 110) · SIM 속도 한계
//   2 MGB EM P — (메인 ≥ 50 · 비상 ≤ 32) 또는 (메인 ≤ 50 · 비상 ≤ 14.5) · MAIN P ≤ 50 · TOT P ≤ 6 · 자동회전 급강하 중 MAIN P 처짐
//   3 1 · 2 F/L PRES — 경사 30° · 기압고도 5,000 ft 초과 기록 / FUEL LOW — 착륙 피치 10° / AUX-C — 주 연료 1,800 · 보조 100 · 30초
//   4 한계 DB 출처 — 절마다 쪽 범위 · 개정(FLM Rev.006 · CL Rev.006 · AWL/SDS 2024-08-30)
export const name = '흰수리 교범 보완 A';

export async function run(page, t) {
  const r = await page.evaluate(() => {
    const o = {};
    const so = simModeOn; if (!simModeOn) toggleSimMode(true);
    frameOff('kuhLim');                                                   // 박자가 끼어들지 않게 — 아래에서 kuhLimStep 으로 시간을 넣는다
    const keep = { spd: S.spd, tq: S.tq, alt: S.alt, pit: S.pit, bnk: S.bnk, vs: S.vs, gnd: _simOnGnd, oat: window._oatSurfaceC,
                   bp1: ovhdGet('bp1'), ax1: ovhdGet('aux1Xfer'), ax2: ovhdGet('aux2Xfer'), eaux: fuelCfg.eaux };
    // ── 1 무동력 VNE ──
    if (fuelCfg.eaux) fuelEauxToggle();
    window._oatSurfaceC = 9.8; S.alt = 10000; S.spd = 80; S.vs = 0; _simOnGnd = false;   // 10,000 ft 에서 −10°C
    o.oat10k = +oatNowC().toFixed(1);
    S.tq = 5; o.simOff = +simVneLim().toFixed(1);
    S.tq = 60; o.simOn = +simVneLim().toFixed(1);
    fuelEauxToggle(); S.tq = 5; o.simOffE = +simVneLim().toFixed(1); fuelEauxToggle();
    window._oatSurfaceC = keep.oat; S.alt = 500;
    // ── 2 MGB EM P — 경계값(같으면 뜬다) ──
    o.mgbB = [{ main: 50, em: 32, tot: 30 }, { main: 51, em: 32.5, tot: 30 }, { main: 49, em: 15, tot: 30 }, { main: 49, em: 14.5, tot: 30 },
              { main: 60, em: 32, tot: 30 }, { main: 60, em: 45, tot: 6 }].map(m => kuhMgbCas(Object.assign({ rot: true }, m)).join('+'));
    const casTxt = k => (KUH_CAS.find(x => x[0] === k) || [])[2] || '';
    o.emTxt = casTxt('MGB EM P'); o.mainTxt = casTxt('MGB MAIN P');
    // 자동회전 급강하 — MAIN P 만 잠깐 50 아래(TOT P 는 6 위)
    S.tq = 5; S.vs = -2000; _simOnGnd = false;
    const d = kuhMgbP();
    o.dip = { main: d.main, tot: Math.round(d.tot), cas: kuhMgbCas(d).join('+'), msgs: kuhCasMsgs().map(m => m.t).filter(x => /MGB/.test(x)).join('+') };
    S.vs = -500; o.noDip = kuhMgbCas().join('+');
    S.tq = 60; S.vs = -2000; o.pwrDip = kuhMgbCas().join('+');
    S.tq = 60; S.vs = 0;
    // ── 3 F/L PRES — 경사 30° · 기압고도 5,000 ft ──
    kuhExcClear();
    const row = k => { const c = kuhLimChecks().find(x => x[0] === k); return c ? (c[4] ? c[4].id : 'ok') : null; };
    S.spd = 80; S.alt = 500; S.pit = 0; S.bnk = 0; _simOnGnd = false;
    o.flpNone = row('FLP1B');                                               // 승압 펌프가 돌면 칸이 없다
    ovhdSet('bp1', 'OFF'); fuelSysTick(2, 0);
    o.flpLow = [fuelPresLow(1), fuelPresLow(2), fuelCas().map(x => x.t).includes('1 F/L PRES')];
    S.bnk = 25; o.flpB25 = row('FLP1B'); S.bnk = 35; o.flpB35 = row('FLP1B'); o.flp2 = row('FLP2B');
    kuhLimStep(0.5); S.bnk = 0; kuhLimStep(0.1);
    S.alt = 3500; o.flpA35 = row('FLP1A'); S.alt = 7000; o.flpA70 = row('FLP1A');
    kuhLimStep(0.5); S.alt = 500; kuhLimStep(0.1);
    o.flpExc = kuhExc.list.map(e => `${e.key}:${e.id}`).join(',');
    ovhdSet('bp1', keep.bp1); fuelSysTick(2, 0); o.flpBack = row('FLP1A');
    // ── FUEL LOW — 착륙(전파고도 100 ft 아래)에서 피치 10° ──
    const ft1 = fuel.ft1, gnd = S.alt - radarAltFt();
    fuel.ft1 = fuelUnusable('ft1') + 100;
    o.fl = [fuelLow(1), fuelCas().map(x => x.t).includes('1 FUEL LOW')];
    S.alt = gnd + 50; S.pit = 8; o.flp8 = row('FLOWP'); S.pit = 12; o.flp12 = row('FLOWP');
    S.alt = gnd + 300; o.flHigh = row('FLOWP');
    S.alt = 500; S.pit = 0; fuel.ft1 = ft1; o.flBack = row('FLOWP');
    kuhExcClear();
    // ── AUX-C — EAFT · 주 연료 1,800 이하 · 보조 100 이상 · 30초 ──
    if (!fuelCfg.eaux) fuelEauxToggle();
    fuelReset(); ovhdSet('aux1Xfer', 'OFF'); ovhdSet('aux2Xfer', 'OFF');
    fuel.fwd = 200; fuel.aft = 200; fuel.f5 = 0;
    const inner = fuelLeft() + fuelRight();
    o.auxSet = { inner: Math.round(inner), aux: Math.round(fuelAux()) };
    fuelSysTick(1, 20); o.auxC20 = fuelCas().some(x => x.t === 'AUX-C');
    fuelSysTick(1, 11); o.auxC31 = fuelCas().some(x => x.t === 'AUX-C'); o.auxCMsg = pfdMsgs().some(m => m.t === 'AUX-C');
    fuel.auxL = fuelUnusable('auxL') + 40; fuel.auxR = fuelUnusable('auxR') + 40; fuelSysTick(1, 1);
    o.auxCGone = !fuelCas().some(x => x.t === 'AUX-C');
    o.auxRow = (KUH_CAS.find(x => x[0] === 'AUX-C') || [])[3];
    fuelReset(); if (fuelCfg.eaux !== keep.eaux) fuelEauxToggle();
    ovhdSet('aux1Xfer', keep.ax1); ovhdSet('aux2Xfer', keep.ax2);
    // ── 4 한계 DB 출처 ──
    o.src = { oei: kuhLimSrc('vOei'), pit: kuhLimSrc('pitMax'), em: kuhLimSrc('mgbEmP'), eis: kuhLimSrc('tqAeo'), sds: kuhLimSrc('battV'), cl: kuhLimSrc('fixTq'), ff: kuhLimSrc('ffIdleSl'), gw: kuhLimSrc('gwMax'), pa: kuhLimSrc('paMax') };
    o.noRev = Object.keys(KUH_LIM).filter(id => /개정 —/.test(kuhLimSrc(id)));
    o.newRows = [kuhLimV('paBp'), kuhLimV('pitFuelLow')];
    kuhLimOpen();
    document.querySelector('#kuhlim-wrap [data-kl="tab:db"]').click();
    const box = document.getElementById('kuhlim-wrap');
    o.win = { rev: /Rev\.001\(2019-11-27\)/.test(box.textContent) && /Rev\.006\(2025-09-30\)/.test(box.textContent), page: /쪽 1\.\d+-1/.test(box.textContent) };
    box.querySelector('[data-kl="x"]').click();
    Object.assign(S, { spd: keep.spd, tq: keep.tq, alt: keep.alt, pit: keep.pit, bnk: keep.bnk, vs: keep.vs });
    _simOnGnd = keep.gnd;
    frameOn('kuhLim', kuhLimTick, 10);
    if (!so) toggleSimMode(false);
    return o;
  });
  const near = (a, b, e) => Math.abs(a - b) <= e;
  // 1
  t.ok(near(r.oat10k, -10, 0.05) && near(r.simOff, 117.5, 0.3) && r.simOn > r.simOff + 10 && r.simOffE === 110,
    `무동력 VNE — 10,000 ft · ${r.oat10k}°C 에서 토크 10% 아래 ${r.simOff} KIAS(그림 1 약 117.5) · 동력 ${r.simOn} · EAFT ${r.simOffE}`);
  // 2
  t.eq(r.mgbB.join(' | '), 'MGB MAIN P+MGB EM P |  | MGB MAIN P | MGB MAIN P+MGB EM P | MGB EM P | MGB TOT P',
    'MGB 압력 경계 — 메인 50 · 비상 32 둘 다 · 51/32.5 없음 · 49/15 MAIN · 49/14.5 MAIN+EM · 60/32 EM · TOT 6 경고');
  t.ok(/32 psi 이하/.test(r.emTxt) && /14\.5 psi 이하/.test(r.emTxt) && !/37|15 psi/.test(r.emTxt) && /50 psi 이하/.test(r.mainTxt),
    `CAS 글 — EM P 32 · 14.5(예전 37/15 지움) · MAIN P 50 이하 · 자동회전 처짐 안내`);
  t.ok(r.dip.main < 50 && r.dip.tot > 6 && r.dip.cas === 'MGB MAIN P' && r.dip.msgs === 'MGB MAIN P' && r.noDip === '' && r.pwrDip === '',
    `자동회전 급강하 — MAIN P ${r.dip.main} psi 로 잠깐(TOT ${r.dip.tot} psi · CAS ${r.dip.msgs}) · 덜 내려가거나 동력이면 없음`);
  // 3
  t.ok(r.flpNone === null && r.flpLow[0] && !r.flpLow[1] && r.flpLow[2], `BP1 OFF — 1 F/L PRES(라인 압력 5 psi 아래) · 2 는 그대로 (${r.flpLow})`);
  t.ok(r.flpB25 === 'ok' && r.flpB35 === 'bnkSys' && r.flp2 === null && r.flpA35 === 'ok' && r.flpA70 === 'paBp' && r.flpBack === null,
    `1 F/L PRES — 경사 25° 괜찮음 · 35° 초과 · 기압고도 3,500 괜찮음 · 7,000 초과 · 펌프를 켜면 칸이 없다`);
  t.ok(/FLP1B:bnkSys/.test(r.flpExc) && /FLP1A:paBp/.test(r.flpExc), `초과 기록 — ${r.flpExc}`);
  t.ok(r.fl[0] && r.fl[1] && r.flp8 === 'ok' && r.flp12 === 'pitFuelLow' && r.flHigh === null && r.flBack === null,
    `1 FUEL LOW — 착륙(50 ft) 피치 8° 괜찮음 · 12° 초과 · 300 ft 위 · 연료를 채우면 재지 않는다`);
  t.ok(r.auxSet.inner <= 1800 && r.auxSet.aux >= 100 && !r.auxC20 && r.auxC31 && r.auxCMsg && r.auxCGone && r.auxRow === 'auto',
    `AUX-C — 주 ${r.auxSet.inner} lb · 보조 ${r.auxSet.aux} lb 가 30초 넘으면 뜬다(20초 없음) · 보조가 100 아래면 사라진다 · 계통이 띄운다(${r.auxRow})`);
  // 4
  const S = r.src;
  t.ok(/FLM 1\.2\.3 · 쪽 1\.2-1~3 · 개정 FLM Rev\.006\(2025-09-30\)/.test(S.oei) && /FLM 1\.3 · 쪽 1\.3-1~6/.test(S.pit) && /쪽 SDS 63-40-00 p\.7/.test(S.em) &&
       /1\.10 EIS · 쪽 1\.10-1~13/.test(S.eis) && /개정 AWL · SDS 2024-08-30/.test(S.sds) && /개정 CL Rev\.006/.test(S.cl) && /4\.8 표 4\.8-1 · 쪽 — · 개정 FLM Rev\.006/.test(S.ff) &&
       /FLM 1\.4 · Part 2 6\.1~6\.6 · 쪽 1\.4-1~3/.test(S.gw) && /FLM 1\.8 · 쪽 1\.8-1~2/.test(S.pa),
    `한계 DB 출처 — 절 · 쪽 범위 · 개정 (${S.oei} / ${S.em} / ${S.sds})`);
  t.eq(r.noRev.length, 0, `개정이 빈 줄이 없다${r.noRev.length ? ' — ' + r.noRev.join(',') : ''}`);
  t.ok(r.newRows[0] === 5000 && r.newRows[1] === 10, `새 줄 — F/L PRES 기압고도 ${r.newRows[0]} ft · FUEL LOW 착륙 피치 ${r.newRows[1]}°`);
  t.ok(r.win.rev && r.win.page, '📖 교범 한계 · 출처 탭 — 개정 이력(Rev.001 → Rev.006) · 쪽 범위');
}
