// BARO · 기압고도계(01-state.js altInd · altTrue · pressAltFt · 09-cdu.js metarApply · 07b-fcp.js fcpsBaro)
//   고도계는 BARO 로 읽은 높이 — BARO = 실제 QNH 면 참고도(활주로 위 = 공항 표고) · 1 hPa ≈ 27ft · STD = 기압고도
//   METAR 는 실제 기압과(조종사가 안 돌렸으면) BARO 를 맞추고 · 손으로 돌린 BARO 는 덮지 않는다 · ALT 기준은 계기 고도
//   (숫자는 모두 지어낸 값 — 바깥 인터넷은 쓰지 않는다)
export const name = 'BARO · 기압고도계';

export async function run(page, t) {
  const r = await page.evaluate(() => {
    const o = {};
    const keep = { q: window._qnhHpa, qa: window._qnhAct, man: baroManual, alt: S.alt, lat: S.lat, lon: S.lon, spd: S.spd, vs: S.vs, run: S.running,
      ah: altHoldOn, sa: selAlt, svs: selVS, unit: pfdBaroUnit };
    try { if (typeof simModeOn !== 'undefined' && simModeOn) toggleSimMode(false); } catch (e) { /* 절차 훈련판 */ }
    const seen = () => { const out = [], f = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (x, ...a) { out.push(String(x)); return f.call(this, x, ...a); };
      try { drawPFD(); } finally { CanvasRenderingContext2D.prototype.fillText = f; } return out; };
    try {
      pfdBaroUnit = 'HPA'; altHoldOn = false;
      // ① 셈 — 같으면 참고도 그대로 · BARO 1 hPa 올리면 약 27ft 높게 · 되돌리기(altTrue)는 정확히 · STD = 기압고도
      window._qnhAct = 1000; window._qnhHpa = 1000; S.alt = 1537;
      o.same = altInd() === 1537;
      window._qnhHpa = 1001; o.d1 = altInd() - 1537;
      o.back = Math.abs(altTrue(altInd()) - 1537) < 1e-6;
      o.std = Math.abs(pressAltFt() - altInd(1537, 1013.25)) < 1e-9 && pressAltFt() > 1537 + 13 * 26;   // 낮은 기압 — 기압고도가 더 높다
      o.gauge = Math.abs(gaugeVals().alt - altInd()) < 1e-9;                      // 아날로그 고도계(Bell 206 · 팬더 · KA-32)도 같은 값
      // ② 땅 위 — 가까운 공항 METAR QNH 로 실제 기압 · BARO 가 함께 맞춰져 고도계 = 그 자리 높이(공항 표고)
      const ap = WX_AIRPORTS.find(a => AIRPORTS.some(x => x.ident === a.icao)); S.lat = ap.lat; S.lon = ap.lon; S.alt = 123; baroManual = false;
      metarApply(metarParse(`${ap.icao} 010000Z 00000KT 9999 FEW030 10/05 Q1002`), ap.icao);
      o.gnd = { act: window._qnhAct, set: window._qnhHpa, ind: altInd() };
      o.pfdGnd = seen().includes('123');
      // ③ BARO 노브 — 고도계가 움직이고(PFD 숫자) · 손으로 돌린 BARO 는 METAR 가 덮지 않는다
      fcpsBaro(3); o.man = { set: window._qnhHpa, manual: baroManual, ind: altInd() };
      o.pfdKnob = seen().includes(String(Math.round(altInd())));
      metarApply(metarParse(`${ap.icao} 010030Z 00000KT 9999 FEW030 10/05 Q0998`), ap.icao);
      o.keep = { act: window._qnhAct, set: window._qnhHpa, err: altInd() - S.alt };
      fcpsBaro(-7); o.match = { set: window._qnhHpa, manual: baroManual, ind: altInd() };   // 실제 QNH 와 같게 맞추면 — 다시 METAR 를 따라간다
      metarApply(metarParse(`${ap.icao} 010100Z 00000KT 9999 FEW030 10/05 Q1006`), ap.icao); o.follow = [window._qnhAct, window._qnhHpa];
      // STD — 기압고도 · 다시 누르면 앞의 QNH
      fcpsBaroStd(); o.stdKnob = { set: window._qnhHpa, ind: Math.round(altInd()), pa: Math.round(pressAltFt()) };
      fcpsBaroStd(); o.stdBack = window._qnhHpa;
      // ④ 먼 공항(60NM 넘게)의 METAR — 실제 기압은 그대로
      const far = WX_AIRPORTS.map(a => ({ a, d: distance(S.lat, S.lon, a.lat, a.lon) })).sort((x, y) => y.d - x.d)[0];
      o.farD = far.d;
      metarApply(metarParse(`${far.a.icao} 010000Z 00000KT 9999 FEW030 10/05 Q0980`), far.a.icao); o.far = [window._qnhAct, window._qnhHpa];
      // ⑤ 관제 altimeter = 실제 QNH · 기압고도(트랜스폰더 · 성능)는 BARO 와 상관없다
      o.atc = typeof atcAltimeter === 'function' ? atcAltimeter() : null;
      const pa0 = pressAltFt(); window._qnhHpa = 1020; o.paSame = pressAltFt() === pa0; window._qnhHpa = 1006;
      o.kuhPa = typeof kuhPressAltFt === 'function' ? Math.abs(kuhPressAltFt() - pressAltFt()) < 1e-9 : null;
      // ⑥ ALT — 누른 순간의 계기 고도를 지키고 · 비행은 그 계기 고도의 참고도로 간다 · BARO 를 돌리면 그 고도계 값을 지키려 오르내린다
      window._qnhAct = 1000; window._qnhHpa = 1013; baroManual = true; S.alt = 2043; S.spd = 0; S.vs = 0;
      toggleAltHold(); o.hold = { on: altHoldOn, sel: selAlt, ind: Math.round(altInd()), tgtT: altTrue(selAlt) };
      fcpsBaro(-2); o.hold2 = { sel: selAlt, tgtT: altTrue(selAlt) };
      o.tape = (() => { const s = seen(); return s.includes(String(Math.round(altInd()))) && s.includes(String(Math.round(selAlt))); })();
      // ALT.A — 목표는 계기 고도
      altHoldOn = false; altaSel = null; o.alta = altaSelGet() === Math.round(altInd() / 100) * 100;
      // ⑦ 시작 자리를 새로 고르면 — 다시 METAR 가 BARO 를 맞춘다(손으로 돌린 표시가 풀린다)
      baroManual = true; startAirportSet(ap.icao, { quiet: true }); o.reset = baroManual === false;
    } finally {
      Object.assign(S, { alt: keep.alt, lat: keep.lat, lon: keep.lon, spd: keep.spd, vs: keep.vs, running: keep.run });
      window._qnhHpa = keep.q; window._qnhAct = keep.qa; baroManual = keep.man; altHoldOn = keep.ah; selAlt = keep.sa; selVS = keep.svs; pfdBaroUnit = keep.unit; altaSel = null;
    }
    return o;
  });
  t.ok(r.same && r.back, '고도계 셈 — BARO = 실제 기압이면 참고도 그대로 · 되돌리기(altTrue)는 정확히');
  t.ok(r.d1 > 26 && r.d1 < 28.5, `BARO 1 hPa 올리면 고도계 약 27ft 높게 (${r.d1.toFixed(2)}ft)`);
  t.ok(r.std, 'STD(1013.25) 로 읽으면 기압고도 — 실제 기압이 낮으면 더 높게');
  t.ok(r.gauge, '아날로그 고도계(gaugeVals)도 같은 계기 고도');
  t.ok(r.gnd.act === 1002 && r.gnd.set === 1002 && r.gnd.ind === 123 && r.pfdGnd,
    `땅 위 — 가까운 공항 METAR QNH 로 실제 기압 · BARO 가 함께 맞춰져 고도계 = 그 자리 높이(공항 표고) (${r.gnd.act} · ${r.gnd.set} · ${r.gnd.ind}ft)`);
  t.ok(r.man.set === 1005 && r.man.manual && Math.abs(r.man.ind - 123 - 3 * 27.3) < 3 && r.pfdKnob,
    `BARO 노브 +3 hPa — 고도계가 약 82ft 올라가고 PFD 숫자도 (${r.man.set} · ${Math.round(r.man.ind)}ft)`);
  t.ok(r.keep.act === 998 && r.keep.set === 1005 && Math.abs(r.keep.err - 7 * 27.3) < 6,
    `손으로 돌린 BARO 는 새 METAR 가 덮지 않는다 — 실제 998 · BARO 1005 → 고도계가 약 ${Math.round(r.keep.err)}ft 높게`);
  t.ok(r.match.set === 998 && !r.match.manual && Math.abs(r.match.ind - 123) < 1e-6 && r.follow[0] === 1006 && r.follow[1] === 1006,
    `실제 QNH 와 같게 맞추면 다시 METAR 를 따라간다 (${r.match.set} → ${r.follow.join('/')})`);
  t.ok(r.stdKnob.set === 1013.25 && r.stdKnob.ind === r.stdKnob.pa && r.stdBack === 1006, `BARO 누름 — STD 면 고도계 = 기압고도(${r.stdKnob.ind}ft) · 다시 누르면 ${r.stdBack}`);
  t.ok(r.farD > 60 && r.far[0] === 1006 && r.far[1] === 1006, `먼 공항(${Math.round(r.farD)}NM)의 METAR 는 실제 기압 · BARO 를 건드리지 않는다`);
  t.ok(r.atc === null || r.atc === String(Math.round(1006 * 2.953)).padStart(4, '0'), `관제 altimeter 는 그 지역 실제 QNH (${r.atc})`);
  t.ok(r.paSame && r.kuhPa !== false, '기압고도(트랜스폰더 · 성능)는 BARO 노브와 상관없다');
  t.ok(r.hold.on && r.hold.sel === r.hold.ind && Math.abs(r.hold.tgtT - 2043) < 1 && r.tape,
    `ALT — 누른 순간의 계기 고도(${r.hold.sel}ft)를 기준으로 · 비행은 그 참고도(${Math.round(r.hold.tgtT)}ft)로 · PFD 테이프에 둘 다`);
  t.ok(r.hold2.sel === r.hold.sel && r.hold2.tgtT - r.hold.tgtT > 50 && r.hold2.tgtT - r.hold.tgtT < 60,
    `ALT 중 BARO −2 hPa — 기준(계기 고도)은 그대로 · 고도계가 낮게 읽으므로 지킬 참고도가 약 ${Math.round(r.hold2.tgtT - r.hold.tgtT)}ft 올라간다`);
  t.ok(r.alta, 'ALT.A 목표도 계기 고도(100ft 단위)');
  t.ok(r.reset, '시작 자리를 새로 고르면 손으로 돌린 표시가 풀린다 — METAR 가 다시 BARO 를 맞춘다');
}
