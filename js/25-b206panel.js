'use strict';
// ══════════════════════════════════════════════════════
// Bell 206B-3 아날로그 계기판 — 기종이 b206 일 때(00-aircraft.js) PFD 창 · Cockpit 모드 계기판 자리에 그린다.
// 배치는 실제 훈련 장치 사진을 따른다(5열):
//   1열 ENG OIL · XMSN OIL · FUEL QTY · LOAD/FUEL PSI   2열 TORQUE · TOT · N1 · 시계
//   3열 속도계 · 이중 회전계(ROTOR / POWER TURBINE) · RMI(ADF · NAV 2)   4열 자세계 · CDI(VOR) · 방향지시계(DG)
//   5열 고도계 · 승강계 · 선회경사계(2 MIN TURN)   위: 경고등(ENG OUT · RPM) · 주의등 줄 · 오른쪽 FUEL VALVE
// 그림 좌표는 1000×600(B206_W×B206_H) — 칸에 맞춰 줄이고 남는 곳은 판 색으로 채운다.
// 값은 다른 파일의 것을 '있으면' 읽는다(엔진 03-pfd.js engParams · 연료 18-system.js · 항법 03-pfd.js 와 같은 셈).
// 계기 한계(206B-3 RFM 기준, 연습용 근사): TQ 연속 85% · 이륙 100%(5분) / TOT 738°C 연속 · 810°C 한계 /
//   N1 105% / N2 97~100% / NR 90~107% / VNE 130 KIAS(해면)
// 이 파일과 27-b206coll.js 는 Bell 206 · R22 일 때만 읽는다(index.html data-ac="b206" · 00-acload.js — 단순화 14).
//   여러 기종이 함께 쓰는 원형 계기 그리기(b206RoundGauge · b206Attitude · _b206Text …) · 값 읽기(gaugeVals · b206Cdi)는
//   02b-gauges.js(늘 읽는다)에 있다 — 여기는 Bell 206 · R22 판 · 연료 · W&B · 경고음 · 이 기종만의 계기(속도계 · 회전계 · N1 · 선회경사계 · CDI)
// ══════════════════════════════════════════════════════
const B206_W = 1000, B206_H = 600;
const _R22 = acR22();   // R22(00-aircraft.js) — 같은 엔진 갈래, 한계 · 연료 · 무게 · 판 배치만 다르다
const _MD5 = acExact('md500');   // 500MD 디펜더 — 같은 엔진 갈래(Allison 250-C20B) · 한계 · 연료 · 무게 · 판(MFD 조종석 · 75-md500.js md500Draw)만 다르다
const B206_LIM = _MD5 ? {
  tqCont: 85, tqMax: 100, totCont: 738, totMax: 810, n1Max: 105, n1Idle: 64, n2Lo: 97, n2Hi: 103, nrLo: 90, nrHi: 107,
  vne: 152,                        // KIAS(해면)
  fuelCap: 64, fuelLow: 10,        // 갤런(쓸 수 있는 연료 약 62)
} : _R22 ? {
  tqCont: 85, tqMax: 100, totCont: 738, totMax: 810, n1Max: 105, n1Idle: 62, n2Lo: 97, n2Hi: 100, nrLo: 90, nrHi: 107,
  vne: 100,                        // KIAS(계기판 위 VNE 표)
  fuelCap: 69, fuelLow: 12,        // 갤런
} : {
  tqCont: 85, tqMax: 100,          // 토크(%)
  totCont: 738, totMax: 810,       // TOT(°C)
  n1Max: 105, n1Idle: 62,          // N1(%)
  n2Lo: 97, n2Hi: 100,             // N2(%)
  nrLo: 90, nrHi: 107,             // NR(%)
  vne: 130,                        // KIAS
  fuelCap: 91, fuelLow: 20,        // 갤런
};
// 비행 모델이 206 눈금(연속 85 · 한계 100 · 01-state.js B206P)으로 셈하므로 그대로 보인다
const B206_TQ_K = 1;

// ── 값 읽기 ──
function b206Vals() {
  let ep = null;
  try { ep = engParams(); } catch (e) { _swallow(e); /* 없으면 아래 기본 */ }
  const e1 = ep ? ep.e1 : { tq: 60, ng: 82, tgt: 620, np: 100 };
  const nr = ep ? ep.nr : 100;
  const tq = Math.max(0, e1.tq * B206_TQ_K);
  const run = e1.ng > 50;
  const n1 = e1.ng > 0 ? Math.min(108, e1.ng + (e1.tq > 0 ? 2 : 0)) : 0;
  const tot = e1.ng > 0 ? (run && e1.tq > 0 ? 400 + 3.6 * tq : 420) : 30;
  const gal = b206FuelGal();
  // 시동 중(27-b206coll.js 시동 절차)에는 그 N1 · TOT · N2
  const sv = (typeof b206cStartVals === 'function') ? b206cStartVals() : null;
  const on = e1.ng > 0 || !!(sv && sv.lit);
  if (sv) return Object.assign(_b206ValsRest(on, tq, nr, gal, sv.n1), { tq: 0, n1: sv.n1, tot: sv.tot, nr: Math.max(nr, sv.n2 * 0.95), n2: sv.n2, run: on && sv.n1 > 50 });
  return Object.assign(_b206ValsRest(on, tq, nr, gal, n1), {
    tq, n1, tot, nr, n2: e1.np, run: on });
}
function _b206ValsRest(on, tq, nr, gal, n1) {
  return Object.assign({
    engOilP: on ? Math.min(130, 50 + n1 * 0.85) : 0, engOilT: on ? 72 + tq * 0.12 : 20,
    xmsnP: nr > 30 ? 30 + nr * 0.22 : nr * 0.5, xmsnT: 60 + tq * 0.18,
    gal, fuelP: on ? 12 : 0, load: on ? 32 : 0,
  }, gaugeVals());   // 비행 계기 값(속도 · 고도 · 자세 · 헤딩 · 볼 · 기압)은 02b-gauges.js
}
// ── 연료(91 갤런 · Jet-A) — 흰수리 연료 계통과 따로 셈한다 ──
// 흐름(gph) = IDLE 약 9 · 토크 1% 당 0.21 더(85% 에서 약 27gph) · 시동 중 점화되면 6. 20 갤런 아래 LOW FUEL, 0 이면 엔진이 멎는다.
// 처음엔 76 갤런. 계기판의 FUEL QTY 계기를 누르면 바꿀 수 있다(재급유).
const B206_FUEL = _MD5 ? { start: 54, idleGph: 8, perTq: 0.2 } : _R22 ? { start: 55, idleGph: 8, perTq: 0.17 } : { start: 76, idleGph: 9, perTq: 0.21 };
let _b206Gal = B206_FUEL.start, _b206FuelT = 0;
function b206FuelGal() { return _b206Gal; }
function b206FuelSet(g) { _b206Gal = clamp(+g || 0, 0, B206_LIM.fuelCap); }
function b206FuelGph() {
  let ep = null; try { ep = engParams(); } catch (e) { _swallow(e); /* 없으면 0 */ }
  const sv = (typeof b206cStartVals === 'function') ? b206cStartVals() : null;
  if (ep && ep.e1.ng > 0) return B206_FUEL.idleGph + B206_FUEL.perTq * Math.max(0, ep.e1.tq);
  return sv && sv.lit ? 6 : 0;
}
// 흐른 시간(s)만큼 태운다 — 멈춰 있으면(PAUSE) 그대로 · 배속이면 그만큼
function b206FuelStep(dt) { if (dt > 0) _b206Gal = Math.max(0, _b206Gal - b206FuelGph() * dt / 3600); }
// 선회율(°/s) — 헤딩이 바뀌는 빠르기를 매끄럽게
let _b206Turn = { h: null, t: 0, r: 0 };
function _b206TurnRate(hdg) {
  const now = performance.now();
  if (_b206Turn.h === null) { _b206Turn = { h: hdg, t: now, r: 0 }; return 0; }
  const dt = (now - _b206Turn.t) / 1000;
  if (dt > 0.05) {
    let d = hdg - _b206Turn.h; if (d > 180) d -= 360; if (d < -180) d += 360;
    const r = dt < 2 ? d / dt : 0;
    _b206Turn.r += (r - _b206Turn.r) * Math.min(1, dt * 2.5);
    _b206Turn.h = hdg; _b206Turn.t = now;
  }
  return _b206Turn.r;
}

// ── 이 기종만의 계기(번호는 판의 차례 — 1 · 2 · 4 · 5 · 8 · 9 · 11 · 13 과 그리기 도구는 02b-gauges.js) ──
// 3) 속도계 — 20kt 가 12시, 시계 방향으로 150kt 까지(330°)
function b206Airspeed(g, cx, cy, R, ias) {
  _b206Case(g, cx, cy, R);
  const map = v => v <= 20 ? (v / 20) * 8 - 8 : (v - 20) / 130 * 322;
  _b206Arc(g, cx, cy, R * 0.86, map(20), map(B206_LIM.vne), B206_COL.green, R * 0.09);
  _b206Radial(g, cx, cy, R * 0.68, R * 0.93, map(B206_LIM.vne), B206_COL.red, R * 0.07);
  for (let v = 20; v <= 150; v += 5) {
    const big = v % 10 === 0;
    _b206Radial(g, cx, cy, R * (big ? 0.72 : 0.80), R * 0.90, map(v), B206_COL.mark, big ? 2.4 : 1.2);
    if (v % 20 === 0 || v === 150) { const [x, y] = _pt(cx, cy, R * 0.57, map(v)); _b206Text(g, String(v), x, y, R * 0.17); }
  }
  _b206Text(g, 'AIRSPEED', cx, cy - R * 0.22, R * 0.12);
  _b206Text(g, 'KNOTS', cx, cy + R * 0.26, R * 0.12);
  _b206Needle(g, cx, cy, R * 0.86, map(clamp(ias, 0, 160)), R * 0.065);
  _b206Hub(g, cx, cy, R * 0.08);
}
// 6) 이중 회전계 — 바깥 눈금 0~120%. 긴 바늘 T(POWER TURBINE · N2) · 짧은 바늘 R(ROTOR · NR)
function b206Tach(g, cx, cy, R, nr, n2) {
  _b206Case(g, cx, cy, R);
  const map = _lin(0, 120, -150, 150);
  _b206Arc(g, cx, cy, R * 0.88, map(B206_LIM.n2Lo), map(B206_LIM.n2Hi), B206_COL.green, R * 0.08);
  _b206Radial(g, cx, cy, R * 0.80, R * 0.94, map(B206_LIM.n2Lo), B206_COL.red, R * 0.05);
  _b206Arc(g, cx, cy, R * 0.88, map(B206_LIM.n2Hi), map(105), B206_COL.yellow, R * 0.08);   // 100~105% 잠깐(transient)
  _b206Radial(g, cx, cy, R * 0.80, R * 0.94, map(105), B206_COL.red, R * 0.05);
  _b206Arc(g, cx, cy, R * 0.66, map(B206_LIM.nrLo), map(B206_LIM.nrHi), B206_COL.green, R * 0.07);
  _b206Radial(g, cx, cy, R * 0.60, R * 0.72, map(B206_LIM.nrLo), B206_COL.red, R * 0.05);
  _b206Radial(g, cx, cy, R * 0.60, R * 0.72, map(B206_LIM.nrHi), B206_COL.red, R * 0.05);
  for (let v = 0; v <= 120; v += 5) {
    const big = v % 10 === 0;
    _b206Radial(g, cx, cy, R * (big ? 0.76 : 0.82), R * 0.90, map(v), B206_COL.mark, big ? 2.2 : 1.1);
    if (v % 20 === 0) { const [x, y] = _pt(cx, cy, R * 0.52, map(v)); _b206Text(g, String(v), x, y, R * 0.15); }
  }
  _b206Text(g, 'ROTOR', cx, cy - R * 0.2, R * 0.11);
  _b206Text(g, 'POWER TURBINE', cx, cy + R * 0.22, R * 0.09);
  _b206Text(g, 'PERCENT RPM', cx, cy + R * 0.34, R * 0.09);
  _b206Needle(g, cx, cy, R * 0.9, map(clamp(n2, 0, 125)), R * 0.06);
  _b206Needle(g, cx, cy, R * 0.66, map(clamp(nr, 0, 125)), R * 0.08, '#ffffff', 0.1);
  const [tx, ty] = _pt(cx, cy, R * 0.78, map(clamp(n2, 0, 125))); _b206Text(g, 'T', tx, ty, R * 0.1, '#000');
  const [rx, ry] = _pt(cx, cy, R * 0.52, map(clamp(nr, 0, 125))); _b206Text(g, 'R', rx, ry, R * 0.1, '#000');
  _b206Hub(g, cx, cy, R * 0.08);
}
// 7) N1(GAS PRODUCER) — 큰 바늘 0~110% · 작은 창 바늘이 1의 자리(0~10)
function b206N1(g, cx, cy, R, n1) {
  b206RoundGauge(g, cx, cy, R, {
    lo: 0, hi: 110, maj: 10, min: 2, lab: v => v % 20 === 0 ? String(v) : null, fs: R * 0.98 * 0.17,
    bands: [[B206_LIM.n1Idle, B206_LIM.n1Max, B206_COL.green]], redline: [B206_LIM.n1Max], val: clamp(n1, 0, 112),
    title: ['GAS PROD', '% RPM'], ty: -0.32,
  });
  const sx = cx, sy = cy + R * 0.46, sr = R * 0.2;
  g.save(); g.strokeStyle = '#888'; g.lineWidth = 1; g.beginPath(); g.arc(sx, sy, sr, 0, 7); g.stroke(); g.restore();
  for (let i = 0; i < 10; i++) _b206Radial(g, sx, sy, sr * 0.75, sr, i * 36, B206_COL.mark, 1);
  _b206Needle(g, sx, sy, sr * 0.9, (n1 % 10) * 36, R * 0.035, B206_COL.needle, 0);
}
// 10) 선회경사계 — 표준 선회(3°/s)에 날개가 L · R 표에 닿는다 + 볼
function b206Turn(g, cx, cy, R, rate, slip) {
  _b206Case(g, cx, cy, R);
  for (const a of [-90 - 20, -90, 90, 90 + 20]) _b206Radial(g, cx, cy, R * 0.72, R * 0.88, a, '#fff', 3);
  _b206Text(g, 'L', cx - R * 0.6, cy + R * 0.32, R * 0.16); _b206Text(g, 'R', cx + R * 0.6, cy + R * 0.32, R * 0.16);
  _b206Text(g, '2 MIN TURN', cx, cy + R * 0.72, R * 0.1);
  g.save(); g.translate(cx, cy); g.rotate(clamp(rate / 3, -1.5, 1.5) * 20 * D2R);
  g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = R * 0.07; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-R * 0.62, 0); g.lineTo(R * 0.62, 0); g.stroke();
  g.beginPath(); g.arc(0, 0, R * 0.12, 0, 7); g.fill();
  g.beginPath(); g.moveTo(0, -R * 0.12); g.lineTo(0, -R * 0.3); g.stroke();
  g.restore();
  // 볼 관(아래로 휜 관)
  const by = cy + R * 0.42, bw = R * 0.5;
  g.save(); g.fillStyle = '#d8d0b0'; g.beginPath(); g.ellipse(cx, by, bw, R * 0.1, 0, 0, 7); g.fill();
  g.strokeStyle = '#000'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx - R * 0.1, by - R * 0.1); g.lineTo(cx - R * 0.1, by + R * 0.1); g.moveTo(cx + R * 0.1, by - R * 0.1); g.lineTo(cx + R * 0.1, by + R * 0.1); g.stroke();
  g.fillStyle = '#111'; g.beginPath(); g.arc(cx + clamp(slip, -1, 1) * (bw - R * 0.09), by, R * 0.085, 0, 7); g.fill();
  g.restore();
}
// 11-1) DG 조작부 — 왼쪽 아래 노브(누르면 왼쪽 반 −1° · 오른쪽 반 +1° — FREE 일 때만) · 오른쪽 아래 SLAVE/FREE 스위치(방향 기준 MG/DG)
//   3D 창의 MG/DG 버튼을 없앤 뒤(기종마다 제 패널에서) Bell 206 · R22 는 여기서 정한다 — 누를 자리는 B206_HIT · R22_HIT 의 dgM · dgP · dgSw
function b206DgCtl(g, cx, cy, R) {
  const dg = typeof hdgRef !== 'undefined' && hdgRef === 'DG', o = R * 0.94, kr = Math.max(12, R * 0.21);
  const kx = cx - o, ky = cy + o, sx = cx + o, sy = cy + o;
  g.save();
  // 노브(PUSH TO SET 꼴 — 홈 · 화살표)
  g.fillStyle = '#0c0d0e'; g.beginPath(); g.arc(kx, ky, kr + 3, 0, 7); g.fill();
  const gr = g.createRadialGradient(kx - kr * 0.3, ky - kr * 0.3, 1, kx, ky, kr);
  gr.addColorStop(0, '#6b7178'); gr.addColorStop(1, '#22262a');
  g.fillStyle = gr; g.beginPath(); g.arc(kx, ky, kr, 0, 7); g.fill();
  g.strokeStyle = '#999'; g.lineWidth = 1; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(kx + kr * 0.72 * Math.cos(a), ky + kr * 0.72 * Math.sin(a)); g.lineTo(kx + kr * 0.95 * Math.cos(a), ky + kr * 0.95 * Math.sin(a)); g.stroke(); }
  g.fillStyle = dg ? '#fff' : '#777'; g.font = `bold ${Math.round(kr * 0.75)}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('↺↻', kx, ky + 1);
  // SLAVE / FREE 스위치 — 검은 바탕판(밝은 206 판에서도 글자가 보이게)
  g.fillStyle = '#141618'; g.fillRect(sx - kr * 0.8, sy - kr * 1.2, kr * 3.9, kr * 2.4);
  g.fillStyle = '#000'; g.fillRect(sx - kr * 0.55, sy - kr, kr * 1.1, kr * 2);
  g.fillStyle = '#d8dcdf'; g.fillRect(sx - kr * 0.45, dg ? sy : sy - kr * 0.9, kr * 0.9, kr * 0.9);
  g.font = `bold ${Math.round(kr * 0.55)}px Arial`; g.textAlign = 'left';
  g.fillStyle = dg ? '#888' : '#e8e8e8'; g.fillText('SLAVE', sx + kr * 0.7, sy - kr * 0.55);
  g.fillStyle = dg ? '#ffb000' : '#888'; g.fillText('FREE', sx + kr * 0.7, sy + kr * 0.55);
  g.restore();
}
// 12) CDI(VOR · GPS) — 네모 케이스 · OBS 카드(CRS 가 위) · 세로 바늘 · TO/FROM · 깃발
function b206CdiGauge(g, cx, cy, R, c) {
  _b206Case(g, cx, cy, R, true);
  _b206Card(g, cx, cy, R * 0.88, c.crs, R * 0.15);
  g.save(); g.fillStyle = '#ffd23a'; g.beginPath(); g.moveTo(cx, cy - R * 0.92); g.lineTo(cx - R * 0.06, cy - R * 1.02); g.lineTo(cx + R * 0.06, cy - R * 1.02); g.closePath(); g.fill(); g.restore();
  for (let i = -5; i <= 5; i++) if (i) { g.save(); g.fillStyle = '#fff'; g.beginPath(); g.arc(cx + i * R * 0.11, cy, R * 0.025, 0, 7); g.fill(); g.restore(); }
  g.save(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.strokeRect(cx - R * 0.04, cy - R * 0.04, R * 0.08, R * 0.08); g.restore();
  g.save(); g.strokeStyle = '#f0d000'; g.lineWidth = R * 0.05;
  const nx = cx + c.dev * R * 0.55;
  g.beginPath(); g.moveTo(nx, cy - R * 0.55); g.lineTo(nx, cy + R * 0.55); g.stroke(); g.restore();
  if (c.ok) _b206Text(g, c.to ? 'TO' : 'FR', cx + R * 0.3, cy - R * 0.28, R * 0.12, '#fff');
  else { g.save(); g.fillStyle = '#e8231c'; g.fillRect(cx - R * 0.45, cy - R * 0.36, R * 0.24, R * 0.13); g.restore(); _b206Text(g, 'NAV', cx - R * 0.33, cy - R * 0.295, R * 0.09, '#fff'); }
  _b206Text(g, c.src || '', cx, cy + R * 0.7, R * 0.1, '#9ad');
}
// 경고 · 주의등 — 켜지면 밝게, 꺼지면 어둡게
const B206_LAMP = { off: '#2a1d16', line: ['#111', 2], fs: h => Math.min(h * 0.5, 13), ink: ['#1a0a00', '#5a4434'] };   // 경고등 꼴(00-console.js lampDraw)
function _b206Lamp(g, x, y, w, h, txt, on, col) { lampDraw(g, x, y, w, h, txt, on, col, B206_LAMP); }
// 지금 켜진 경고 · 주의등
// RPM 경고등은 로터가 처질 때(NR 90% 아래)만 — 넘침(107% 위)은 회전계의 빨간 선으로 본다(실기와 같다)
function b206Annun(v) {
  return {
    engOut: v.run ? v.n1 < 55 : true,
    rpm: v.nr < B206_LIM.nrLo,
    lowFuel: v.gal < B206_LIM.fuelLow,
    xmsnOil: v.xmsnP < 30,
    engOil: v.run && v.engOilP < 50,
  };
}
// ── 주의등 줄 · MASTER CAUTION · CAUTION LT TEST ──
// 새 주의등이 켜지면 MASTER CAUTION 이 깜빡인다 — 누르면 지금 켜진 것을 알았다고 치고 끈다(새 것이 켜지면 다시).
// CAUTION LT TEST 를 누르고 있는 동안 경고 · 주의등이 다 켜지고 경고음이 난다(전구 · 경고음 점검).
let b206TestOn = false; const _b206Ack = lampAck();   // 승인 기억(00-console.js lampAck)
function b206Cautions(v, an) {
  return [['HYD PRESS', !b206HydOn()], ['GEN FAIL', !v.run], ['ENG CHIP', typeof b206c !== 'undefined' && !!b206c.chip], ['XMSN OIL', an.xmsnOil], ['ENG OIL', an.engOil], ['T/R CHIP', false], ['FUEL FILT', false], ['LOW FUEL', an.lowFuel]];
}
function b206MasterCaution(v, an) {
  return _b206Ack.pending(b206Cautions(v, an).filter(c => c[1]).map(c => c[0]));   // 꺼진 것은 잊는다 — 다시 켜지면 새 것
}
function b206MasterAck() {
  const v = b206Vals(), an = b206Annun(v);
  _b206Ack.ack(b206Cautions(v, an).filter(c => c[1]).map(c => c[0]));
}
// 판 그림 좌표의 단추 — CAUTION LT TEST · MASTER CAUTION · FUEL QTY(재급유)
const B206_HIT = { test: [888, 22, 52, 52], master: [810, 26, 70, 36], fuel: [94, 340, 112, 112], mute: [12, 24, 44, 40], hyd: [890, 108, 80, 100],
  dgM: [530, 538, 24, 40], dgP: [554, 538, 24, 40], dgSw: [672, 538, 56, 40] };   // DG 노브(왼쪽 반 · 오른쪽 반) · SLAVE/FREE(b206DgCtl — DG 620,492 R72)

// ── 판 전체 — g 에 (x, y, w, h) 칸으로 그린다 ──
function b206Draw(g, x, y, w, h) {
  if (!(w > 40 && h > 40)) return;
  if (_MD5 && typeof md500Draw === 'function') return md500Draw(g, x, y, w, h);   // 75-md500.js(그 기종일 때만 읽힌다)
  if (_R22) return r22Draw(g, x, y, w, h);
  const v = b206Vals(), cdi = b206Cdi(), an = b206Annun(v);
  const rate = _b206TurnRate(v.hdg);
  g.save();
  g.fillStyle = B206_COL.panel; g.fillRect(x, y, w, h);
  const k = Math.min(w / B206_W, h / B206_H);
  g.translate(x + (w - B206_W * k) / 2, y + (h - B206_H * k) / 2); g.scale(k, k);
  // 판 테두리 · 나사
  g.save(); g.strokeStyle = B206_COL.panelEdge; g.lineWidth = 3; g.strokeRect(6, 6, B206_W - 12, B206_H - 12);
  g.fillStyle = '#4e565d'; for (const [sx, sy] of [[18, 18], [B206_W - 18, 18], [18, B206_H - 18], [B206_W - 18, B206_H - 18]]) { g.beginPath(); g.arc(sx, sy, 4, 0, 7); g.fill(); }
  g.restore();
  // 위 — 경고등(ENG OUT · RPM) · 주의등 줄 · CAUTION LT TEST
  g.save(); g.fillStyle = '#121212'; g.fillRect(60, 24, 150, 40); g.fillRect(240, 24, 560, 40); g.restore();
  const T = b206TestOn;
  _b206Lamp(g, 66, 30, 66, 28, 'ENG OUT', T || an.engOut, '#ff3a2a');
  _b206Lamp(g, 138, 30, 66, 28, 'RPM', T || an.rpm, '#ff3a2a');
  const cau = b206Cautions(v, an);
  cau.forEach(([t, on], i) => _b206Lamp(g, 246 + i * 69, 30, 65, 28, t, T || on, '#ffb21a'));
  // MASTER CAUTION — 새 주의등이면 깜빡인다(누르면 끈다)
  { const m = T || (b206MasterCaution(v, an) && lampBlink(1000, 0.6));
    g.save(); g.fillStyle = '#121212'; g.fillRect(806, 24, 78, 40); g.restore();
    _b206Lamp(g, 810, 28, 70, 32, '', m, '#ffb21a');
    _b206Text(g, 'MASTER', 845, 38, 10, m ? '#1a0a00' : '#5a4434'); _b206Text(g, 'CAUTION', 845, 51, 10, m ? '#1a0a00' : '#5a4434'); }
  g.save(); g.fillStyle = '#1a1a1a'; g.fillRect(888, 22, 52, 52); g.fillStyle = T ? '#ff3a2a' : '#7a0d0d'; g.beginPath(); g.arc(914, 46, T ? 9 : 11, 0, 7); g.fill(); g.restore();
  // HORN MUTE — 울리는 경고음을 끈다(경고가 풀리면 다시 산다)
  { const m = _b206HornMuted; g.save(); g.fillStyle = '#1a1a1a'; g.fillRect(12, 24, 44, 40); g.strokeStyle = m ? '#ffb21a' : '#444'; g.lineWidth = 2; g.strokeRect(13, 25, 42, 38); g.restore();
    _b206Text(g, 'HORN', 34, 38, 9, m ? '#ffb21a' : '#aaa'); _b206Text(g, 'MUTE', 34, 50, 9, m ? '#ffb21a' : '#aaa'); }
  // HYD SYS(유압 BOOST) 스위치 — 누를 때마다 ON · OFF(OFF 면 조종이 무겁고 굼뜨다 · HYD PRESS 주의등)
  { const on = b206Hyd.sw; g.save(); g.fillStyle = '#1a1a1a'; g.fillRect(890, 108, 80, 100);
    g.fillStyle = '#555'; g.fillRect(922, 128, 16, 60); g.fillStyle = '#ddd'; g.fillRect(918, on ? 128 : 160, 24, 28); g.restore();
    _b206Text(g, 'HYD SYS', 930, 120, 10, '#ddd'); _b206Text(g, 'ON', 956, 136, 9, '#ccc'); _b206Text(g, 'OFF', 956, 184, 9, '#ccc');
    if (b206Hyd.fail) _b206Text(g, 'FAIL', 930, 200, 9, '#ff5252'); }
  // 누를 자리를 캔버스에 적어 둔다(아래 b206PanelHit)
  try { const m = g.getTransform(); g.canvas._b206 = { a: m.a, e: m.e, f: m.f }; } catch (e) { _swallow(e); }
  _b206Text(g, 'CAUTION', 914, 16, 9, '#222'); _b206Text(g, 'LT TEST', 914, 84, 9, '#222');
  // 1열 — 엔진 · 변속기 오일 · 연료 · 전기
  const c1 = 150, c2 = 282, Re = 56;
  b206DualGauge(g, c1, 140, Re,
    { lo: 0, hi: 150, maj: 50, min: 10, lab: v => String(v / 10), bands: [[115, 130, B206_COL.green]], redline: [50, 130], val: v.engOilP, unit: 'PSI' },
    { lo: 0, hi: 150, maj: 50, min: 10, lab: v => String(v / 10), bands: [[0, 107, B206_COL.green]], redline: [107], val: v.engOilT, unit: '°C' },
    ['ENG', 'OIL']);
  b206DualGauge(g, c1, 268, Re,
    { lo: 0, hi: 100, maj: 50, min: 10, lab: v => String(v / 10), bands: [[30, 70, B206_COL.green]], redline: [30, 70], val: v.xmsnP, unit: 'PSI' },
    { lo: 0, hi: 150, maj: 50, min: 10, lab: v => String(v / 10), bands: [[15, 110, B206_COL.green]], redline: [110], val: v.xmsnT, unit: '°C' },
    ['XMSN', 'OIL']);
  b206RoundGauge(g, c1, 396, Re, { lo: 0, hi: 100, maj: 20, min: 5, lab: v => v === 0 ? 'E' : String(v), bands: [[0, B206_LIM.fuelLow, B206_COL.yellow], [B206_LIM.fuelLow, 100, B206_COL.green]], val: v.gal, title: ['FUEL', 'QTY GALS'], a0: -120, a1: 120 });
  b206DualGauge(g, c1, 524, Re,
    { lo: 0, hi: 100, maj: 50, min: 10, lab: v => String(v / 10), bands: [[0, 70, B206_COL.green]], redline: [100], val: v.load, unit: 'DC' },
    { lo: 0, hi: 30, maj: 10, min: 5, lab: v => String(v), bands: [[4, 25, B206_COL.green]], redline: [4, 25], val: v.fuelP, unit: 'PSI' },
    ['LOAD', 'FUEL']);
  // 2열 — 토크 · TOT · N1 · 시계
  b206RoundGauge(g, c2, 140, Re, { lo: 0, hi: 120, maj: 10, min: 5, lab: v => v % 20 === 0 ? String(v) : null, fs: Re * 0.17,
    bands: [[0, B206_LIM.tqCont, B206_COL.green], [B206_LIM.tqCont, B206_LIM.tqMax, B206_COL.yellow]], redline: [B206_LIM.tqMax], val: clamp(v.tq, 0, 125), title: ['TORQUE', 'PERCENT'] });
  b206RoundGauge(g, c2, 268, Re, { lo: 0, hi: 900, maj: 100, min: 50, lab: v => v % 200 === 0 ? String(v / 100) : null, fs: Re * 0.19,
    bands: [[100, B206_LIM.totCont, B206_COL.green], [B206_LIM.totCont, B206_LIM.totMax, B206_COL.yellow]], redline: [B206_LIM.totMax], val: clamp(v.tot, 0, 920), title: ['TURB OUT', 'TEMP °C×100'] });
  b206N1(g, c2, 396, Re, v.n1);
  b206Clock(g, c2, 524, Re * 0.92);
  // 3 · 4 · 5열 — 비행 계기
  const c3 = 446, c4 = 620, c5 = 790, Rf = 72, Rs = 58;
  b206Airspeed(g, c3, 156, Rf, v.ias);
  b206Tach(g, c3, 324, Rf, v.nr, v.n2);
  b206Rmi(g, c3, 492, Rf, v.hdg, b206RmiRel());
  b206Attitude(g, c4, 156, Rf, v.pit, v.bnk);
  b206CdiGauge(g, c4, 324, Rf * 0.94, cdi);
  b206Dg(g, c4, 492, Rf, v.hdgI, v.hdgBug); b206DgCtl(g, c4, 492, Rf);
  b206Altimeter(g, c5, 156, Rf, v.alt, v.baro);
  b206Vsi(g, c5, 316, Rs, v.vs);
  b206Turn(g, c5, 450, Rs, rate, v.slip);
  // 오른쪽 아래 — FUEL VALVE(빨간 덮개 스위치 · ON)
  g.save(); g.fillStyle = '#151515'; g.fillRect(888, 500, 64, 80);
  g.fillStyle = '#c4161c'; g.fillRect(902, 512, 22, 44); g.fillStyle = '#ddd'; g.fillRect(908, 506, 10, 16); g.restore();
  _b206Text(g, 'ON', 940, 512, 10, '#ddd'); _b206Text(g, 'FUEL', 940, 532, 10, '#ddd'); _b206Text(g, 'VALVE', 940, 546, 10, '#ddd'); _b206Text(g, 'OFF', 940, 568, 10, '#ddd');
  // 판 이름
  _b206Text(g, 'BELL 206B-3', 918, 300, 12, '#33393f'); _b206Text(g, 'JETRANGER III', 918, 316, 10, '#33393f');
  g.restore();
}
// ══ R22 계기판 — 한서대 훈련기 사진(HL9169 · HL9175)의 배치 ══
//   위 왼쪽: 경고등 ENGINE OUT · FIRE · ROTOR RPM(빨강)   위 오른쪽(판 오른쪽 칸): 주의등 묶음 · MASTER CAUTION · CAUTION TEST · HYD SYS
//   비행 계기 3열 —  1열 이중 회전계(NR/N2) · 속도계 · RMI · 디지털 시계
//                    2열 (등록 표) · 자세계(+볼) · 방향지시계(DG) · CDI
//                    3열 (빈칸) · 고도계 · 승강계 · ELT
//   엔진 계기 2열 —  TORQUE · ENG OIL / TOT · XMSN OIL / N1 · FUEL QTY / FUEL SHUT OFF(빨간 손잡이) · LOAD/FUEL PSI
//   그림 좌표는 Bell 판과 같은 1000×600
const R22_HIT = { test: [930, 26, 52, 44], master: [848, 26, 76, 44], fuel: [590, 340, 104, 104], mute: [12, 24, 44, 40], hyd: [906, 300, 76, 100],
  dgM: [169, 427, 18, 32], dgP: [187, 427, 18, 32], dgSw: [282, 427, 44, 32] };   // DG 노브 · SLAVE/FREE(DG 240,390 R56)
function _r22Ball(g, cx, cy, w, slip) {
  g.save(); g.fillStyle = '#d8d0b0'; g.beginPath(); g.ellipse(cx, cy, w, 7, 0, 0, 7); g.fill();
  g.strokeStyle = '#000'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx - 7, cy - 7); g.lineTo(cx - 7, cy + 7); g.moveTo(cx + 7, cy - 7); g.lineTo(cx + 7, cy + 7); g.stroke();
  g.fillStyle = '#111'; g.beginPath(); g.arc(cx + clamp(slip, -1, 1) * (w - 6), cy, 5.5, 0, 7); g.fill(); g.restore();
}
function _r22Clock(g, cx, cy) {
  g.save(); g.fillStyle = '#1a1a1a'; g.fillRect(cx - 52, cy - 34, 104, 68); g.strokeStyle = '#444'; g.lineWidth = 2; g.strokeRect(cx - 52, cy - 34, 104, 68);
  g.fillStyle = '#9fae8c'; g.fillRect(cx - 40, cy - 20, 80, 26); g.restore();
  const d = new Date(), z = n => String(n).padStart(2, '0');
  _b206Text(g, `${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}`, cx, cy - 7, 17, '#1d2218');
  _b206Text(g, 'QUARTZ CHRONOMETER', cx, cy - 27, 7, '#bbb'); _b206Text(g, 'TIMER   MODE   ST/SP', cx, cy + 20, 7, '#bbb');
}
function r22Draw(g, x, y, w, h) {
  const v = b206Vals(), cdi = b206Cdi(), an = b206Annun(v), T = b206TestOn;
  _b206TurnRate(v.hdg);
  g.save();
  g.fillStyle = '#1c1f22'; g.fillRect(x, y, w, h);                                  // 검은 판(사진)
  const k = Math.min(w / B206_W, h / B206_H);
  g.translate(x + (w - B206_W * k) / 2, y + (h - B206_H * k) / 2); g.scale(k, k);
  g.save(); g.fillStyle = '#232629'; g.fillRect(4, 4, B206_W - 8, B206_H - 8); g.strokeStyle = '#3a3f44'; g.lineWidth = 3; g.strokeRect(4, 4, B206_W - 8, B206_H - 8);
  g.fillStyle = '#4e565d'; for (const [sx, sy] of [[16, 16], [B206_W - 16, 16], [16, B206_H - 16], [B206_W - 16, B206_H - 16]]) { g.beginPath(); g.arc(sx, sy, 4, 0, 7); g.fill(); }
  g.fillStyle = '#16181a'; g.fillRect(746, 14, 240, 572); g.restore();             // 오른쪽 칸(주의등 · 스위치)
  try { const m = g.getTransform(); g.canvas._b206 = { a: m.a, e: m.e, f: m.f }; } catch (e) { _swallow(e); }
  // HORN MUTE · 경고등(빨강)
  { const m = _b206HornMuted; g.save(); g.fillStyle = '#111'; g.fillRect(12, 24, 44, 40); g.strokeStyle = m ? '#ffb21a' : '#444'; g.lineWidth = 2; g.strokeRect(13, 25, 42, 38); g.restore();
    _b206Text(g, 'HORN', 34, 38, 9, m ? '#ffb21a' : '#aaa'); _b206Text(g, 'MUTE', 34, 50, 9, m ? '#ffb21a' : '#aaa'); }
  g.save(); g.fillStyle = '#0d0d0d'; g.fillRect(62, 22, 250, 46); g.restore();
  _b206Lamp(g, 68, 28, 76, 34, 'ENGINE OUT', T || an.engOut, '#ff3a2a');
  _b206Lamp(g, 150, 28, 76, 34, 'FIRE', T, '#ff3a2a');
  _b206Lamp(g, 232, 28, 76, 34, 'ROTOR RPM', T || an.rpm, '#ff3a2a');
  // 등록 표 — 2 · 3열 위
  g.save(); g.fillStyle = '#e9e4d2'; g.fillRect(268, 100, 132, 64); g.strokeStyle = '#555'; g.strokeRect(268, 100, 132, 64); g.restore();
  _b206Text(g, 'R22', 334, 122, 22, '#222'); _b206Text(g, 'GPS NOT APVD FOR IFR', 334, 150, 8, '#444');
  // 비행 계기
  const x1 = 110, x2 = 240, x3 = 370, y1 = 150, y2 = 270, y3 = 390, y4 = 510, Rf = 56;
  b206Tach(g, x1, y1, Rf, v.nr, v.n2);
  b206Airspeed(g, x1, y2, Rf, v.ias);
  b206Rmi(g, x1, y3, Rf, v.hdg, b206RmiRel());
  _r22Clock(g, x1, y4);
  b206Attitude(g, x2, y2, Rf, v.pit, v.bnk);
  _r22Ball(g, x2, y2 + Rf * 0.66, 26, v.slip);                // 볼 — 자세계 안 아래(계기 사이가 좁다)
  b206Dg(g, x2, y3, Rf, v.hdgI, v.hdgBug); b206DgCtl(g, x2, y3, Rf);
  b206CdiGauge(g, x2, y4, Rf * 0.94, cdi);
  b206Altimeter(g, x3, y2, Rf, v.alt, v.baro);
  b206Vsi(g, x3, y3, Rf, v.vs);
  // ELT
  g.save(); g.fillStyle = '#111'; g.fillRect(x3 - 40, y4 - 40, 80, 80); g.fillStyle = '#c4161c'; g.fillRect(x3 - 8, y4 - 22, 16, 30); g.fillStyle = '#ddd'; g.fillRect(x3 - 5, y4 - 26, 10, 12); g.restore();
  _b206Text(g, 'ELT', x3, y4 - 32, 10, '#ddd'); _b206Text(g, 'ARM', x3 + 26, y4 - 14, 8, '#ccc'); _b206Text(g, 'ON', x3 + 26, y4 + 6, 8, '#ccc'); _b206Text(g, 'RESET', x3, y4 + 26, 8, '#ccc');
  // 엔진 계기
  const e1 = 520, e2 = 640, Re = 52;
  b206RoundGauge(g, e1, y1, Re, { lo: 0, hi: 120, maj: 10, min: 5, lab: q => q % 20 === 0 ? String(q) : null, fs: Re * 0.17,
    bands: [[0, B206_LIM.tqCont, B206_COL.green], [B206_LIM.tqCont, B206_LIM.tqMax, B206_COL.yellow]], redline: [B206_LIM.tqMax], val: clamp(v.tq, 0, 125), title: ['TRQ', '%'] });
  b206DualGauge(g, e2, y1, Re,
    { lo: 0, hi: 150, maj: 50, min: 10, lab: q => String(q / 10), bands: [[115, 130, B206_COL.green]], redline: [50, 130], val: v.engOilP, unit: 'PSI' },
    { lo: 0, hi: 150, maj: 50, min: 10, lab: q => String(q / 10), bands: [[0, 107, B206_COL.green]], redline: [107], val: v.engOilT, unit: '°C' }, ['ENG', 'OIL']);
  b206RoundGauge(g, e1, y2, Re, { lo: 0, hi: 900, maj: 100, min: 50, lab: q => q % 200 === 0 ? String(q / 100) : null, fs: Re * 0.19,
    bands: [[100, B206_LIM.totCont, B206_COL.green], [B206_LIM.totCont, B206_LIM.totMax, B206_COL.yellow]], redline: [B206_LIM.totMax], val: clamp(v.tot, 0, 920), title: ['TOT', '°C×100'] });
  b206DualGauge(g, e2, y2, Re,
    { lo: 0, hi: 100, maj: 50, min: 10, lab: q => String(q / 10), bands: [[30, 70, B206_COL.green]], redline: [30, 70], val: v.xmsnP, unit: 'PSI' },
    { lo: 0, hi: 150, maj: 50, min: 10, lab: q => String(q / 10), bands: [[15, 110, B206_COL.green]], redline: [110], val: v.xmsnT, unit: '°C' }, ['XMSN', 'OIL']);
  b206N1(g, e1, y3, Re, v.n1);
  b206RoundGauge(g, e2, y3, Re, { lo: 0, hi: 70, maj: 10, min: 5, lab: q => q === 0 ? 'E' : q % 20 === 0 ? String(q) : null, bands: [[0, B206_LIM.fuelLow, B206_COL.yellow], [B206_LIM.fuelLow, B206_LIM.fuelCap, B206_COL.green]], val: v.gal, title: ['FUEL', 'QTY GAL'], a0: -120, a1: 120 });
  // FUEL SHUT OFF — 빨간 당김 손잡이(PULL OFF)
  g.save(); g.fillStyle = '#c4161c'; g.fillRect(e1 - 28, y4 - 34, 56, 68); g.fillStyle = '#7a0d0d'; g.beginPath(); g.arc(e1, y4 + 6, 15, 0, 7); g.fill();
  g.fillStyle = '#d9d9d9'; g.beginPath(); g.arc(e1, y4 + 6, 9, 0, 7); g.fill(); g.restore();
  _b206Text(g, 'FUEL', e1, y4 - 26, 9, '#fff'); _b206Text(g, 'SHUT OFF', e1, y4 - 15, 8, '#fff'); _b206Text(g, 'PULL OFF', e1, y4 + 28, 7, '#fff');
  b206DualGauge(g, e2, y4, Re,
    { lo: 0, hi: 100, maj: 50, min: 10, lab: q => String(q / 10), bands: [[0, 70, B206_COL.green]], redline: [100], val: v.load, unit: 'AMP' },
    { lo: 0, hi: 30, maj: 10, min: 5, lab: q => String(q), bands: [[4, 25, B206_COL.green]], redline: [4, 25], val: v.fuelP, unit: 'PSI' }, ['VOLT', 'AMP']);
  // 오른쪽 칸 — MASTER CAUTION · CAUTION TEST · 주의등 묶음 · HYD SYS · 이름
  { const m = T || (b206MasterCaution(v, an) && lampBlink(1000, 0.6));
    _b206Lamp(g, 852, 30, 68, 36, '', m, '#ffb21a');
    _b206Text(g, 'MASTER', 886, 42, 10, m ? '#1a0a00' : '#5a4434'); _b206Text(g, 'CAUTION', 886, 55, 10, m ? '#1a0a00' : '#5a4434'); }
  g.save(); g.fillStyle = '#0d0d0d'; g.fillRect(930, 26, 52, 44); g.fillStyle = T ? '#ff3a2a' : '#7a0d0d'; g.beginPath(); g.arc(956, 48, T ? 8 : 10, 0, 7); g.fill(); g.restore();
  _b206Text(g, 'TEST', 956, 80, 9, '#bbb');
  b206Cautions(v, an).forEach(([t, on], i) => _b206Lamp(g, 760 + (i % 2) * 112, 100 + Math.floor(i / 2) * 44, 104, 36, t, T || on, '#ffb21a'));
  { const on = b206Hyd.sw; g.save(); g.fillStyle = '#0d0d0d'; g.fillRect(906, 300, 76, 100);
    g.fillStyle = '#555'; g.fillRect(936, 318, 16, 60); g.fillStyle = '#ddd'; g.fillRect(932, on ? 318 : 350, 24, 28); g.restore();
    _b206Text(g, 'HYD SYS', 944, 310, 10, '#ddd'); _b206Text(g, 'ON', 970, 326, 9, '#ccc'); _b206Text(g, 'OFF', 970, 374, 9, '#ccc');
    if (b206Hyd.fail) _b206Text(g, 'FAIL', 944, 392, 9, '#ff5252'); }
  _b206Text(g, 'R22', 820, 340, 26, '#5f6870'); _b206Text(g, 'TURBINE TRAINER', 820, 366, 9, '#4d555c');
  _b206Text(g, 'THIS AIRCRAFT IS EQUIPPED WITH AN', 866, 520, 8, '#7d868e'); _b206Text(g, 'ALTITUDE REPORTING SYSTEM', 866, 534, 8, '#7d868e');
  g.restore();
}
// ── 3D 화면에 겹친 계기(계기 ON · 07-sim.js pfdOverlayDraw) — 비행에 꼭 필요한 여섯만 ──
//   위 왼쪽 속도계 · 아래 왼쪽 TORQUE · 위 가운데 자세계(+ 아래 볼) · 위 오른쪽 고도계 · 아래 가운데 방향지시계(DG) · 아래 오른쪽 승강계
//   그림 좌표 600×420(B206_OV_W×B206_OV_H) — 칸에 맞춰 줄인다. 판은 살짝 비쳐 3D 가 보인다
const B206_OV_W = 600, B206_OV_H = 420;
function b206OverlayDraw(g, x, y, w, h) {
  if (!(w > 40 && h > 40)) return;
  const v = b206Vals(), rate = _b206TurnRate(v.hdg);
  g.save();
  g.clearRect(x, y, w, h);
  const k = Math.min(w / B206_OV_W, h / B206_OV_H);
  g.translate(x + (w - B206_OV_W * k) / 2, y + (h - B206_OV_H * k) / 2); g.scale(k, k);
  g.fillStyle = 'rgba(127,138,147,0.82)';                               // 판(살짝 비침)
  g.beginPath(); g.roundRect ? g.roundRect(0, 0, B206_OV_W, B206_OV_H, 14) : g.rect(0, 0, B206_OV_W, B206_OV_H); g.fill();
  const R = 88;
  b206Airspeed(g, 104, 108, R, v.ias);                                  // 속도계 — 토크 위
  b206RoundGauge(g, 104, 318, R * 0.98, { lo: 0, hi: 120, maj: 10, min: 5, lab: q => q % 20 === 0 ? String(q) : null, fs: R * 0.98 * 0.17,
    bands: [[0, B206_LIM.tqCont, B206_COL.green], [B206_LIM.tqCont, B206_LIM.tqMax, B206_COL.yellow]], redline: [B206_LIM.tqMax], val: clamp(v.tq, 0, 125), title: ['TORQUE', 'PERCENT'] });
  b206Attitude(g, 300, 108, R, v.pit, v.bnk);
  // 볼 — 자세계 아래(미끄럼 · 외활)
  const by = 214, bw = 46;
  g.save(); g.fillStyle = '#d8d0b0'; g.beginPath(); g.ellipse(300, by, bw, 9, 0, 0, 7); g.fill();
  g.strokeStyle = '#000'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(291, by - 9); g.lineTo(291, by + 9); g.moveTo(309, by - 9); g.lineTo(309, by + 9); g.stroke();
  g.fillStyle = '#111'; g.beginPath(); g.arc(300 + clamp(v.slip, -1, 1) * (bw - 8), by, 7.5, 0, 7); g.fill(); g.restore();
  b206Altimeter(g, 496, 108, R, v.alt, v.baro);
  b206Dg(g, 300, 318, R * 0.98, v.hdgI, v.hdgBug);
  b206Vsi(g, 496, 318, R * 0.98, v.vs);
  g.restore();
  return rate;
}
// 아무 캔버스에 판을 가득 그린다(Cockpit 모드 계기판 자리 · 팝아웃)
function b206DrawTo(canvas) {
  const g = canvas.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  b206Draw(g, 0, 0, canvas.width, canvas.height);
}

// ── 계기판을 누르면 — CAUTION LT TEST(누르는 동안) · MASTER CAUTION(알았음) · FUEL QTY(재급유) ──
// b206Draw 가 캔버스에 적어 둔 변환(_b206)으로 판 그림 좌표를 되짚는다. 맞으면 그 누름은 여기서 끝낸다(팝아웃이 열리지 않게).
function b206PanelHit(ev) {
  const c = ev.target; if (!c || c.tagName !== 'CANVAS' || !c._b206 || !acB206()) return null;
  const r = c.getBoundingClientRect(); if (!(r.width > 0)) return null;
  const [px, py] = canvasPx(c, ev, r);
  const k = c._b206.a, x = (px - c._b206.e) / k, y = (py - c._b206.f) / k;
  for (const [n, [bx, by, bw, bh]] of Object.entries(_MD5 && typeof md500Hits === 'function' ? md500Hits() : _R22 ? R22_HIT : B206_HIT)) if (x >= bx && x <= bx + bw && y >= by && y <= by + bh) return n;
  return null;
}
function _b206TestEnd() { if (b206TestOn) { b206TestOn = false; try { drawPFD(); } catch (e) { _swallow(e); } } }
panelHitReg(b206PanelHit, h => {
  if (_MD5 && typeof md500Press === 'function' && md500Press(h)) { try { drawPFD(); } catch (e) { _swallow(e); } return; }   // 500MD MFD 단추 · 노브 · 접기
  if (h === 'test') { b206TestOn = true; b206HornAudio(true); }
  else if (h === 'master') b206MasterAck();
  else if (h === 'mute') { if (b206HornCond()) _b206HornMuted = true; }
  else if (h === 'hyd') b206HydSet(!b206Hyd.sw);
  else if (h === 'fuel') b206WbOpen();
  else if (h === 'dgSw') { try { toggleHdgRef(); } catch (e) { _swallow(e); } }
  else if (h === 'dgM' || h === 'dgP') { try { dgAdjust(h === 'dgM' ? -1 : 1); } catch (e) { _swallow(e); } }
  try { drawPFD(); } catch (e) { _swallow(e); }
});
['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, _b206TestEnd, true));

// ── 경고음(ENG OUT · 낮은 로터 RPM) — 공중에서 N1 55% 아래 · NR 90% 아래면 울린다 ──
// 소리 장치는 처음 누를 때 연다(브라우저 규칙). 같은 음(약 700Hz)을 0.25초마다 끊어 낸다.
// HORN MUTE(계기판 왼쪽 위)로 끌 수 있다 — 경고가 풀리면 다시 산다(다음 경고에는 울린다).
// 경고음이 울리는 동안은 다른 소리가 비킨다(소리 우선순위: 경고음 > ADF 식별음 · 로터 소리는 반으로 · 16-sound.js · 26-b206radio.js)
let _b206Horn = null, _b206HornMuted = false;
function b206HornCond() {
  let air = false;
  try { air = typeof sndOnGround === 'function' ? !sndOnGround() : S.alt > 5; } catch (e) { air = false; }
  if (!air) return false;
  const v = b206Vals(), an = b206Annun(v);
  return an.engOut || an.rpm;
}
function b206HornWant() {
  if (b206TestOn) return true;
  const c = b206HornCond();
  if (!c) { _b206HornMuted = false; return false; }
  return !_b206HornMuted;
}
function b206HornAudio(on) {
  try {
    if (on && !_b206Horn) {
      const ctx = appAudioCtx(); if (!ctx) return;
      const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain();
      // 경고음 — 700Hz 삼각파(네모파는 높은 배음이 날카로워 귀가 아프다) · 1.2kHz 위는 덜어 낸다
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1200; lp.Q.value = 0.7;
      o.type = 'triangle'; o.frequency.value = 700;
      lfo.type = 'square'; lfo.frequency.value = 4; lg.gain.value = 0.06; g.gain.value = 0.06;   // 0.25초 끊음
      lfo.connect(lg); lg.connect(g.gain); o.connect(lp); lp.connect(g); g.connect(ctx.destination); o.start(); lfo.start();
      _b206Horn = { o, lfo, g };
    } else if (!on && _b206Horn) {
      const h = _b206Horn; _b206Horn = null;
      try { h.o.stop(); h.lfo.stop(); h.g.disconnect(); } catch (e) { _swallow(e); }   // 공용 소리 장치는 닫지 않는다
    }
  } catch (e) { _swallow(e); }
}
function b206HornOn() { return !!_b206Horn; }
// 연료 · 경고음 — 0.25초마다(Bell 일 때만)
let _b206TickT = 0;
setInterval(() => {
  if (!acB206()) { if (_b206Horn) b206HornAudio(false); return; }
  const now = performance.now(), dt = _b206TickT ? Math.min(2, (now - _b206TickT) / 1000) : 0; _b206TickT = now;
  const k = simRate();
  b206FuelStep(dt * k);
  if (k > 0) b206ExceedStep(dt * k);
  const want = b206HornWant();
  if (want !== !!_b206Horn) b206HornAudio(want);
}, 250);

// ── 무게 · 연료(W&B) — 자중 · 사람 · 화물 · 연료(갤런 × 6.7lb)로 총중량을 셈한다. 성능(09-cdu.js Bell PERF)이 이 무게를 쓴다 ──
// 최대 총중량 3,200lb. 연료는 타는 만큼 무게가 준다. 계기판 FUEL QTY 를 누르거나 컬렉티브 창의 W&B 단추로 연다.
const B206_WB = _MD5 ? { empty: 1600, pilot: 170, copilot: 170, rear: 0, cargo: 0, max: 3000, lbPerGal: 6.7 }
                     : _R22 ? { empty: 1250, pilot: 170, copilot: 170, rear: 0, cargo: 0, max: 2550, lbPerGal: 6.7 }
                     : { empty: 1950, pilot: 170, copilot: 170, rear: 0, cargo: 0, max: 3200, lbPerGal: 6.7 };
const b206Wb = { empty: B206_WB.empty, pilot: B206_WB.pilot, copilot: B206_WB.copilot, rear: B206_WB.rear, cargo: B206_WB.cargo };
function b206GrossWt() { return b206Wb.empty + b206Wb.pilot + b206Wb.copilot + b206Wb.rear + b206Wb.cargo + b206FuelGal() * B206_WB.lbPerGal; }
function b206WbSet(o) {
  for (const k of ['empty', 'pilot', 'copilot', 'rear', 'cargo']) if (Number.isFinite(+o[k])) b206Wb[k] = Math.max(0, +o[k]);
  if (Number.isFinite(+o.gal)) b206FuelSet(+o.gal);
}
const _b206WbWin = appModal('wb-wrap', {
  attr: 'wbx', backdrop: false,   // 예전처럼 배경을 눌러도 닫지 않는다(✕ · Esc 로 닫는다)
  init(w) {
    const row = (k, t, u) => `<label><span>${t}</span><input type="number" inputmode="decimal" data-wb="${k}"><em>${u}</em></label>`;
    w.innerHTML = `<div class="wb-box"><div class="wb-bar"><b>${_MD5 ? '500MD' : _R22 ? 'R22' : 'Bell 206B-3'} 무게 · 연료 (W&amp;B)</b><button class="sim-btn" data-wbx="close">✕</button></div>` +
      row('empty', '기본 자중', 'lb') + row('pilot', '조종사', 'lb') + row('copilot', '부조종사 · 교관', 'lb') + row('rear', _R22 ? '가운데 좌석' : _MD5 ? '뒤 칸(사람 · 장비)' : '뒷좌석(3석 합)', 'lb') + row('cargo', '화물', 'lb') +
      row('gal', '연료', `gal (최대 ${B206_LIM.fuelCap})`) +
      `<div class="wb-sum" data-wbv="sum"></div><div class="wb-btns"><button class="sim-btn" data-wbx="full">연료 가득</button><button class="sim-btn on" data-wbx="ok">적용</button></div></div>`;
    const sum = () => {
      const o = _b206WbRead(w), gal = clamp(o.gal || 0, 0, B206_LIM.fuelCap);
      const gw = ['empty', 'pilot', 'copilot', 'rear', 'cargo'].reduce((a, k) => a + (o[k] || 0), 0) + gal * B206_WB.lbPerGal;
      const over = gw > B206_WB.max;
      const cg = b206Cg(o, gal), cgOk = b206CgOk(cg);
      // 무게중심 막대 — 앞 106 ~ 뒤 114.2
      const lo = B206_CG.fwd - 3, hi = B206_CG.aft + 3, pct = v => clamp((v - lo) / (hi - lo) * 100, 0, 100);
      let hv = '';
      try { const w0 = Object.assign({}, b206Wb), g0 = b206FuelGal(); b206WbSet(Object.assign({}, o, { gal })); const h = b206HoverCheck(); b206WbSet(Object.assign(w0, { gal: g0 }));
        hv = `<div class="wb-hv">호버(지금 고도 ${Math.round(S.alt)}ft) — HIGE <b class="${h.igeOk ? '' : 'over'}">${h.ige.toFixed(0)}%</b> · HOGE <b class="${h.ogeOk ? '' : 'over'}">${h.oge.toFixed(0)}%</b> / 가용 ${h.mta.toFixed(0)}%` +
          ` · 여유 OGE <b class="${h.ogeOk ? '' : 'over'}">${h.ogeMargin.toFixed(0)}%</b>${h.ogeOk ? '' : ' — <b class="over">제자리 호버(OGE) 불가</b>'}</div>`; } catch (er) { _swallow(er); }
      w.querySelector('[data-wbv="sum"]').innerHTML = `총중량 <b class="${over ? 'over' : ''}">${gw.toFixed(0)} lb</b> / 최대 ${B206_WB.max} lb` + (over ? ' — <b class="over">최대 총중량 초과</b>' : ` · 여유 ${(B206_WB.max - gw).toFixed(0)} lb`) +
        `<div class="wb-cg">무게중심 <b class="${cgOk ? '' : 'over'}">${cg.toFixed(1)} in</b> (허용 ${B206_CG.fwd} ~ ${B206_CG.aft})${cgOk ? '' : ' — <b class="over">범위 밖</b>'}` +
        `<div class="wb-cgbar"><i style="left:${pct(B206_CG.fwd)}%;width:${pct(B206_CG.aft) - pct(B206_CG.fwd)}%"></i><b style="left:${pct(cg)}%" class="${cgOk ? '' : 'over'}"></b></div></div>` + hv;
    };
    w.addEventListener('input', sum);
    w._sum = sum;
  },
  onClick(k, b, e, w) {
    if (k === 'close') _b206WbWin.close();
    else if (k === 'full') { w.querySelector('[data-wb="gal"]').value = B206_LIM.fuelCap; w._sum(); }
    else if (k === 'ok') {
      b206WbSet(_b206WbRead(w)); _b206WbWin.close();
      const gw = b206GrossWt();
      const cgOk = b206CgOk();
      uiToast(`총중량 ${gw.toFixed(0)} lb · 무게중심 ${b206Cg().toFixed(1)} in · 연료 ${b206FuelGal().toFixed(0)} gal${gw > B206_WB.max ? ' — 최대 총중량 초과!' : ''}${cgOk ? '' : ' — 무게중심 범위 밖!'}`, gw > B206_WB.max || !cgOk ? 'err' : '');
    }
  },
  onOpen(w) {
    w.querySelectorAll('[data-wb]').forEach(i => { i.value = i.dataset.wb === 'gal' ? Math.round(b206FuelGal()) : b206Wb[i.dataset.wb]; });
    w._sum();
  },
});
function _b206WbRead(w) { const o = {}; w.querySelectorAll('[data-wb]').forEach(i => { o[i.dataset.wb] = parseFloat(i.value); }); return o; }
function b206WbOpen() { _b206WbWin.open(); }

// ── 엔진 · 로터 한계 넘음 기록(점검 필요) — 넘을 때마다 알림 · 비행 기록(28-debrief.js) 사건 ──
//   TOT 시동 927°C 10초 넘게 · 1,093°C · 비행 810°C(빨강) · 738~810°C 5분 넘게 · TQ 100% · N1 105% · N2 105% · NR 107%
const b206Exceed = [];
const _b206Ex = {};
function _b206ExHit(key, on, txt, val, dt, minS = 0) {
  const e = _b206Ex[key] || (_b206Ex[key] = { t: 0, max: 0, logged: false });
  if (on) {
    e.t += dt; e.max = Math.max(e.max, val);
    if (!e.logged && e.t >= minS) {
      e.logged = true;
      const m = `${txt} (${val.toFixed(0)})`;
      b206Exceed.push({ key, txt: m, at: Date.now() });
      uiToast(`한계 넘음 — ${m} · 엔진 점검 필요`, 'err', 3500);
      try { if (typeof fdrNote === 'function') fdrNote(`한계 넘음 — ${m}`, 'err'); } catch (er) { _swallow(er); }
    }
  } else { e.t = 0; e.max = 0; e.logged = false; }
}
function b206ExceedStep(dt) {
  if (!(dt > 0)) return;
  const v = b206Vals(), sv = (typeof b206cStartVals === 'function') ? b206cStartVals() : null;
  if (sv) {
    _b206ExHit('totStart', v.tot > 927, 'TOT 시동 한계 927°C 10초 넘게', v.tot, dt, 10);
    _b206ExHit('totStartMax', v.tot > 1093, 'TOT 1,093°C 넘음', v.tot, dt);
    return;
  }
  if (!v.run) return;
  _b206ExHit('tot', v.tot > 810, 'TOT 810°C 넘음', v.tot, dt);
  _b206ExHit('tot5', v.tot > 738 && v.tot <= 810, 'TOT 738~810°C 5분 넘게', v.tot, dt, 300);
  _b206ExHit('tq', v.tq > 100, 'TORQUE 100% 넘음', v.tq, dt);
  _b206ExHit('n1', v.n1 > 105, 'N1 105% 넘음', v.n1, dt);
  _b206ExHit('n2', v.n2 > 105, 'N2 105% 넘음', v.n2, dt);
  _b206ExHit('nr', v.nr > 107, 'NR 107% 넘음', v.nr, dt);
}

// ── 유압(HYD SYS · BOOST) — 주 기어박스 펌프(NR 50% 넘게)가 돌고 스위치가 ON 이고 고장이 아니면 선다 ──
// 없으면 사이클릭 · 페달이 무겁고 굼뜨다(14-simmode.js simHydK) · HYD PRESS 주의등. 고장은 시나리오가 건다.
const b206Hyd = { sw: true, fail: false };
function b206HydOn() {
  if (!b206Hyd.sw || b206Hyd.fail) return false;
  let nr = 100; try { nr = engParams().nr; } catch (e) { _swallow(e); }
  return nr > 50;
}
function b206HydSet(on) { b206Hyd.sw = !!on; uiToast(on ? 'HYD SYS ON' : 'HYD SYS OFF — 조종이 무거워진다', on ? '' : 'warn'); try { drawPFD(); } catch (e) { _swallow(e); } }

// ── 무게중심(CG · 세로, 기준선에서 in) — 206B-3 대략 팔 길이 ──
//   자중 1,950lb @116.5 · 조종석 65 · 뒷좌석 104 · 화물칸 148 · 연료 110.3
//   허용 — 앞 106.0 · 뒤 114.2(총중량 3,200lb 까지) · 벗어나면 W&B 창에 빨갛게
const B206_ARM = _MD5 ? TUNE.md500Arm : _R22 ? TUNE.r22Arm : TUNE.b206Arm, B206_CG = _MD5 ? TUNE.md500Cg : _R22 ? TUNE.r22Cg : TUNE.b206Cg;   // 값은 00-params.js
function b206Cg(w = b206Wb, gal = b206FuelGal()) {
  let m = 0, wt = 0;
  for (const k of ['empty', 'pilot', 'copilot', 'rear', 'cargo']) { m += w[k] * B206_ARM[k]; wt += w[k]; }
  const fw = gal * B206_WB.lbPerGal; m += fw * B206_ARM.fuel; wt += fw;
  return wt > 0 ? m / wt : 110;
}
function b206CgOk(cg = b206Cg()) { return cg >= B206_CG.fwd && cg <= B206_CG.aft; }
// ── 호버 성능 — 지금 고도 · 기온 · 무게에서 HIGE / HOGE 에 드는 토크와 MTA(여유) ──
function b206HoverCheck() {
  const p = perfHoverTq(), m = mtaNow();
  return { ige: p.ige, oge: p.oge, mta: m, igeOk: p.ige <= m, ogeOk: p.oge <= m, igeMargin: m - p.ige, ogeMargin: m - p.oge };
}
