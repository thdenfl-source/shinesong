'use strict';
// ══════════════════════════════════════════════════════
// AS565MB 팬더(00-aircraft.js 'as565') — 아날로그 계기판 · CAUTION ADVISORY PANEL 7 Alpha
//   계기판(그림 좌표 1200×640) — 사진 · 배치도(Instrument panel)를 따랐다:
//     왼쪽(부조종사)  : 위 EMI 300 ANNUNCIATOR(LIMIT · ALARM) · 속도계 · 자세계(401) · 고도계 / 시계 · HSI · 승강계 / 전파고도계
//     가운데          : NR TACHY ROTOR(NR + NTL 1 · 2) · DME 42 · 예비 자세계 / CAUTION ADVISORY PANEL 7 Alpha /
//                       T4 겹바늘 · COUPLEMETRE(토크 겹바늘) · NG 겹바늘(VALEUR DOUBLE) · MGB 기름(압력 · 온도) · 연료
//     오른쪽(기장)    : 위 ANNUNCIATOR · 속도계 · 자세계 · 고도계 / RMI · HSI · 승강계 / 시계 · 전파고도계
//   계기 그림은 Bell 206 판의 것(25-b206panel.js 바늘 · 눈금 · 자세계 · 고도계 · 승강계 · RMI)을 같이 쓴다.
//   값은 흰수리 비행 모델(03-pfd.js engParams — 엔진 둘의 TQ · NG · TGT(=T4) · NP(=NTL) · NR)에서 온다.
//   7 Alpha — TEST(누르는 동안 모두 켠다) · DIM(밝기 반) · 등은 계통 상태로 켜진다(엔진 · 발전기 · MGB · 유압 · NR · 연료 · AP).
// ══════════════════════════════════════════════════════
const PAN_ON = typeof acIs === 'function' && acIs('as565');
const PAN_W = 1200, PAN_H = 640;
// CAUTION ADVISORY PANEL 7 Alpha — [위 글자, 아래 글자] · 첫 칸(TEST · LAND LT · DIM) · 마지막 줄 끝(AP)
const PAN_CAP = [
  [['INV', 'FUEL'], ['GEN.1', 'BAT.SW1'], ['BUS CPL', 'SHED BUS'], ['GEN.2', 'BAT.SW2'], ['ALT', 'ROT.BK'], ['ENG.1', 'GOV.1'], ['MGB.P', 'DIFF.NG'], ['ENG.2', 'GOV.2']],
  [['CARGO FAN', 'PITOT 3'], ['PITOT 1', 'CHIP 1'], ['MGB MAIN', 'MGB AUX'], ['PITOT 2', 'CHIP 2'], ['HORN', 'O/HEAT'], ['OIL TEMP', 'CARGO F'], ['ENG.F', 'LG PUMP'], ['BAT.TEMP', 'FUEL Q']],
  [['EXT.LH', 'HYD.LEV'], ['GOV', 'HYD.1'], ['TNG', 'AUX.HYD'], ['RPM.365', 'HYD.2'], ['EXT.RH', 'SERVO'], ['DEICING1', 'DEICING2'], ['', 'DOP'], ['AP', '']],
];
const PAN_ADVISORY = new Set(['LAND LT', 'DEICING1', 'DEICING2', 'CARGO FAN', 'AP']);   // 녹색(알림) — 나머지는 황색(주의)
const _PP = TUNE.as565Perf;
// 한계 — VNE · NR(rpm)은 비행교범(00-params.js as565Perf) · 토크 · T4 · NG 는 연습용 근사(실기 값으로 바꿔 쓴다)
const PAN_LIM = { vne: _PP.vne, tqCont: 100, tqMax: 106, t4Cont: 775, t4Max: 865, ngMax: 103,
  nrLo: _PP.nrLo, nrHi: _PP.nrHi, nrMin: _PP.nrMin, nrMax: _PP.nrMax };
const panRpm = pct => pct * _PP.nr100 / 100;                // NR % → rpm(100% = 350rpm)
let panTest = false, panDim = false;
const _pn = (f, d) => { try { const v = f(); return Number.isFinite(v) ? v : d; } catch (e) { return d; } };
function pantherVals() {
  let ep = null; try { ep = engParams(); } catch (e) { _swallow(e); }
  const e1 = ep ? ep.e1 : { tq: 0, ng: 0, tgt: 0, np: 0 }, e2 = ep ? ep.e2 : e1, nr = ep ? ep.nr : 0;
  const v = (typeof b206Vals === 'function') ? b206Vals() : {};
  let air = false; try { air = simModeOn ? !_simOnGnd : (S.alt || 0) > 50 && (S.spd || 0) > 20; } catch (e) { _swallow(e); }
  let ap = { apOff: false, fail: false }; try { if (typeof afcsAxes === 'function') ap = afcsAxes(); } catch (e) { _swallow(e); }
  return Object.assign({}, v, {
    e1, e2, nr, air, run1: e1.ng > 50, run2: e2.ng > 50, apOff: !!(ap.apOff || ap.fail),
    ra: _pn(() => radarAltFt(), v.alt || 0), fuelKg: _pn(() => fuelTotal() * 0.4536, 0),
    mgbP: nr > 20 ? Math.min(5.5, 1 + nr * 0.035) : nr * 0.05, mgbT: 40 + Math.max(e1.tq, e2.tq) * 0.45,
  });
}
// 등 하나하나가 켜졌나
function pantherCaution(v = pantherVals()) {
  const on = new Set(), add = (c, k) => { if (c) on.add(k); };
  const lowNr = v.nr < 30;
  add(!v.run1, 'GEN.1'); add(!v.run2, 'GEN.2'); add(!v.run1 && !v.run2, 'SHED BUS');
  add(!v.run1, 'ENG.1'); add(!v.run2, 'ENG.2');
  add(lowNr, 'MGB.P'); add(lowNr, 'MGB MAIN'); add(lowNr, 'MGB AUX'); add(lowNr, 'HYD.1'); add(lowNr, 'HYD.2');
  add(v.nr < 1 && !v.run1 && !v.run2, 'ROT.BK');
  add(v.run1 && v.run2 && Math.abs(v.e1.ng - v.e2.ng) > 8, 'DIFF.NG');
  // RPM.365 — NR 365 모드(높은 NR)가 걸렸다는 알림 · 이 시뮬레이터에는 그 모드가 없어 TEST 에만 켜진다
  add(v.air && (panRpm(v.nr) < PAN_LIM.nrMin || panRpm(v.nr) > PAN_LIM.nrMax), 'HORN');   // NR 경고음 — 320rpm 아래 · 395rpm 위
  add(v.fuelKg < 120, 'FUEL');
  add(v.apOff, 'AP');
  return on;
}
// 마스터 — ALARM(빨강 · 엔진 멎음 · NR 낮음) · LIMIT(황색 · 토크 · T4 · NG 한계)
function pantherMaster(v = pantherVals()) {
  const alarm = (v.air && (!v.run1 || !v.run2)) || (v.air && panRpm(v.nr) < PAN_LIM.nrMin);
  const limit = [v.e1, v.e2].some(e => e.tq > PAN_LIM.tqCont || e.tgt > PAN_LIM.t4Cont || e.ng > PAN_LIM.ngMax);
  return { alarm, limit };
}

// ── 그리기 조각 ──
const PAN_COL = { panel: '#26292c', edge: '#141618', screw: '#4a4f54', label: '#d8dcdf' };
function _panLamp(g, x, y, w, h, txt, lit, col, dim) {
  g.save();
  g.fillStyle = lit ? col : '#16181a'; g.globalAlpha = lit && dim ? 0.55 : 1; g.fillRect(x, y, w, h); g.globalAlpha = 1;
  g.strokeStyle = '#3a3f44'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  if (txt) {
    g.fillStyle = lit ? '#111' : '#7d858c'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = Math.min(h * 0.62, 12); g.font = `bold ${fs}px ${B206_FONT}`;
    while (fs > 6 && g.measureText(txt).width > w - 4) { fs -= 0.5; g.font = `bold ${fs}px ${B206_FONT}`; }
    g.fillText(txt, x + w / 2, y + h / 2 + 0.5);
  }
  g.restore();
}
// 겹바늘 원형 계기(T4 · 토크 · NG · NR+NTL) — 바늘 1(흰) · 2(노랑) · 끝에 번호
function _panTwin(g, cx, cy, R, o, vals) {
  b206RoundGauge(g, cx, cy, R, Object.assign({}, o, { val: vals[0] }));
  const map = _lin(o.lo, o.hi, o.a0 != null ? o.a0 : -135, o.a1 != null ? o.a1 : 135);
  const cols = ['#f6f6f0', '#ffd23a', '#7fd0ff'];
  vals.forEach((val, i) => {
    if (i === 0 && !o.tags) return;
    const a = map(_cl(val, o.lo, o.hi)), len = R * (i === 0 ? 0.84 : i === 1 ? 0.74 : 0.62);
    if (i > 0) _b206Needle(g, cx, cy, len, a, R * 0.06, cols[i], 0.12);
    if (o.tags) { const [tx, ty] = _pt(cx, cy, len * 0.62, a); g.save(); g.fillStyle = '#000'; g.beginPath(); g.arc(tx, ty, R * 0.09, 0, 7); g.fill(); g.restore(); _b206Text(g, o.tags[i], tx, ty + R * 0.01, R * 0.12, cols[i]); }
  });
  _b206Hub(g, cx, cy, R * 0.08);
}
function _panAsi(g, cx, cy, R, ias) {
  let vne = PAN_LIM.vne; try { vne = simVne(); } catch (e) { _swallow(e); }   // 빨간 선 — 지금 고도 · 출력 · 플로트의 VNE
  b206RoundGauge(g, cx, cy, R, { lo: 0, hi: 200, a0: -150, a1: 150, maj: 20, min: 10, lab: q => q > 0 && q % 40 === 0 ? String(q) : null, fs: R * 0.17,
    bands: [[40, Math.min(150, vne), B206_COL.green], [Math.min(150, vne), vne, B206_COL.yellow]], redline: [vne], val: _cl(ias, 0, 200), title: ['KNOTS'] });
}
function _panRa(g, cx, cy, R, ra) {
  const s = Math.sqrt(_cl(ra, 0, 2500));
  b206RoundGauge(g, cx, cy, R, { lo: 0, hi: 50, maj: 10, min: 5, lab: q => String(q * q), fs: R * 0.15, val: s, title: ['RAD ALT', 'FT'], bands: [[0, Math.sqrt(150), B206_COL.yellow]] });
}
// HSI — 방향지시계 위에 코스 바늘 · 편차 막대(GPS/VOR · 25-b206panel.js b206Cdi)
function _panHsi(g, cx, cy, R, v) {
  b206Dg(g, cx, cy, R, v.hdg, v.hdgBug);
  let c = null; try { c = b206Cdi(); } catch (e) { _swallow(e); }
  if (!c || !c.ok) { _b206Text(g, 'NAV', cx, cy + R * 0.42, R * 0.13, '#e8231c'); return; }
  const crsM = typeof toMag === 'function' ? toMag(c.crs) : c.crs;
  g.save(); g.translate(cx, cy); g.rotate((crsM - v.hdg) * Math.PI / 180);
  g.strokeStyle = '#ffd23a'; g.fillStyle = '#ffd23a'; g.lineWidth = R * 0.05;
  g.beginPath(); g.moveTo(0, -R * 0.62); g.lineTo(0, -R * 0.30); g.moveTo(0, R * 0.30); g.lineTo(0, R * 0.62); g.stroke();
  g.beginPath(); g.moveTo(0, -R * 0.72); g.lineTo(-R * 0.07, -R * 0.60); g.lineTo(R * 0.07, -R * 0.60); g.closePath(); g.fill();
  g.strokeStyle = '#ff5ad8'; g.lineWidth = R * 0.05; const dx = _cl(c.dev, -1, 1) * R * 0.30;
  g.beginPath(); g.moveTo(dx, -R * 0.28); g.lineTo(dx, R * 0.28); g.stroke();
  g.fillStyle = '#ddd'; for (const k of [-2, -1, 1, 2]) { g.beginPath(); g.arc(k * R * 0.15, 0, R * 0.025, 0, 7); g.fill(); }
  g.restore();
  _b206Text(g, c.src || 'NAV', cx, cy + R * 0.82, R * 0.11, '#7fd0ff');
}
function _panFrame(g, x, y, w, h, title) {
  g.save(); g.fillStyle = '#1b1d20'; g.fillRect(x, y, w, h); g.strokeStyle = '#3a3f44'; g.lineWidth = 2; g.strokeRect(x, y, w, h);
  if (title) { g.fillStyle = PAN_COL.label; g.font = `bold 11px ${B206_FONT}`; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(title, x + 4, y + 3); }
  g.restore();
}
// 7 Alpha 판 — x, y, 칸 너비 cw, 줄 높이 rh(한 칸 = 위 · 아래 등 둘)
const PAN_CAP_BOX = { x: 384, y: 214, cw: 48, rh: 36 };
function _panCapDraw(g, on) {
  const { x, y, cw, rh } = PAN_CAP_BOX, T = panTest, D = panDim;
  _panFrame(g, x - 6, y - 20, cw * 9 + 12, rh * 3 + 26, 'CAUTION ADVISORY PANEL 7 Alpha');
  const hh = rh / 2 - 1;
  // 첫 칸 — TEST(버튼) · LAND LT(등) · DIM(버튼)
  const btn = (bx, by, txt, act) => { g.save(); g.fillStyle = act ? '#4a5058' : '#2c3035'; g.fillRect(bx, by, cw - 2, rh - 2); g.strokeStyle = '#6b737b'; g.strokeRect(bx + 0.5, by + 0.5, cw - 3, rh - 3);
    g.fillStyle = '#e8ecef'; g.font = `bold 14px ${B206_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, bx + cw / 2 - 1, by + rh / 2); g.restore(); };
  btn(x, y, 'TEST', T);
  _panLamp(g, x, y + rh, cw - 2, hh, '', false, '#3cff6a', D);
  _panLamp(g, x, y + rh + hh + 1, cw - 2, hh, 'LAND LT', T, '#3cff6a', D);
  btn(x, y + rh * 2, 'DIM', D);
  PAN_CAP.forEach((row, r) => row.forEach(([a, b], c) => {
    const lx = x + (c + 1) * cw, ly = y + r * rh;
    const col = t => PAN_ADVISORY.has(t) ? '#3cff6a' : '#ffb000';
    if (a === 'AP' && !b) { _panLamp(g, lx, ly, cw - 2, rh - 2, 'AP', T || on.has('AP'), col('AP'), D); return; }
    _panLamp(g, lx, ly, cw - 2, hh, a, !!a && (T || on.has(a)), col(a), D);
    _panLamp(g, lx, ly + hh + 1, cw - 2, hh, b, !!b && (T || on.has(b)), col(b), D);
  }));
}
// 누를 곳(그림 좌표)
const PAN_HIT = { test: [PAN_CAP_BOX.x, PAN_CAP_BOX.y, PAN_CAP_BOX.cw, PAN_CAP_BOX.rh], dim: [PAN_CAP_BOX.x, PAN_CAP_BOX.y + PAN_CAP_BOX.rh * 2, PAN_CAP_BOX.cw, PAN_CAP_BOX.rh] };

function pantherDraw(g, x, y, w, h) {
  if (!(w > 40 && h > 40)) return;
  const v = pantherVals(), on = pantherCaution(v), M = pantherMaster(v), T = panTest;
  g.save();
  g.fillStyle = '#101214'; g.fillRect(x, y, w, h);
  const k = Math.min(w / PAN_W, h / PAN_H);
  g.translate(x + (w - PAN_W * k) / 2, y + (h - PAN_H * k) / 2); g.scale(k, k);
  try { const m = g.getTransform(); g.canvas._pan = { a: m.a, e: m.e, f: m.f }; } catch (e) { _swallow(e); }
  // 판 — 위가 둥근 검은 판 · 나사
  g.save(); g.fillStyle = PAN_COL.panel; g.beginPath();
  g.moveTo(14, 70); g.quadraticCurveTo(20, 14, 120, 12); g.lineTo(PAN_W - 120, 12); g.quadraticCurveTo(PAN_W - 20, 14, PAN_W - 14, 70);
  g.lineTo(PAN_W - 14, PAN_H - 14); g.lineTo(14, PAN_H - 14); g.closePath(); g.fill();
  g.strokeStyle = PAN_COL.edge; g.lineWidth = 4; g.stroke();
  g.fillStyle = PAN_COL.screw; for (const [sx, sy] of [[40, 40], [PAN_W - 40, 40], [30, PAN_H - 30], [PAN_W - 30, PAN_H - 30], [372, 30], [PAN_W - 372, 30]]) { g.beginPath(); g.arc(sx, sy, 4, 0, 7); g.fill(); }
  g.restore();
  // 좌우 위 — EMI 300 ANNUNCIATOR(LIMIT · ALARM)
  [[46, 'EMI 300 ANNUNCIATOR'], [PAN_W - 266, 'EMI 300 ANNUNCIATOR']].forEach(([ax, t]) => {
    g.save(); g.fillStyle = '#121416'; g.fillRect(ax, 20, 220, 44); g.restore();
    _panLamp(g, ax + 6, 24, 100, 22, 'LIMIT', T || M.limit, '#ffb000', panDim);
    _panLamp(g, ax + 114, 24, 100, 22, 'ALARM', T || M.alarm, '#ff3a2a', panDim);
    _b206Text(g, t, ax + 110, 56, 10, PAN_COL.label);
  });
  // 왼쪽(부조종사) · 오른쪽(기장) 비행 계기
  const side = (ox, pilot) => {
    _panAsi(g, ox + 62, 140, 56, v.ias);
    b206Attitude(g, ox + 186, 140, 62, v.pit, v.bnk);
    b206Altimeter(g, ox + 310, 140, 56, v.alt, v.baro);
    if (pilot) { let rel = null; try { rel = b206RmiRel(); } catch (e) { _swallow(e); } b206Rmi(g, ox + 62, 290, 54, v.hdg, rel || {}); }
    else b206Clock(g, ox + 62, 290, 50);
    _panHsi(g, ox + 186, 300, 64, v);
    b206Vsi(g, ox + 310, 290, 54, v.vs);
    _panRa(g, ox + (pilot ? 310 : 62), 440, 50, v.ra);
    if (pilot) b206Clock(g, ox + 62, 440, 46);
    // 아래 — 스위치 줄(장식) · 기종 표
    g.save(); g.fillStyle = '#181a1d'; g.fillRect(ox + 10, 540, 350, 70); g.fillStyle = '#5c6268';
    for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(ox + 40 + i * 56, 575, 11, 0, 7); g.fill(); }
    g.restore(); _b206Text(g, pilot ? 'PILOT' : 'COPILOT', ox + 185, 604, 11, PAN_COL.label);
  };
  side(16, false); side(PAN_W - 386, true);
  // 가운데 위 — NR TACHY ROTOR(NR · NTL 1 · NTL 2) · DME 42 · 예비 자세계
  // NR TACHY ROTOR — rpm 눈금(정상 345~360 녹색 · 320 아래 · 395 위 빨강) · NTL 1 · 2 도 같은 눈금(100% = 350)
  _panTwin(g, 448, 112, 74, { lo: 0, hi: 450, maj: 50, min: 25, lab: q => q % 100 === 0 ? String(q) : null, fs: 12,
    bands: [[PAN_LIM.nrMin, PAN_LIM.nrLo, B206_COL.yellow], [PAN_LIM.nrLo, PAN_LIM.nrHi, B206_COL.green], [PAN_LIM.nrHi, PAN_LIM.nrMax, B206_COL.yellow]],
    redline: [PAN_LIM.nrMin, PAN_LIM.nrMax], title: ['NR rpm', 'TACHY ROTOR', '+ 2 NTL'], tags: ['R', '1', '2'] }, [panRpm(v.nr), panRpm(v.e1.np), panRpm(v.e2.np)]);
  _panFrame(g, 538, 46, 124, 62, 'DME 42');
  { let d = null; try { const nv = navRadios && navRadios.NAV1; if (nv && Number.isFinite(nv.lat)) d = distance(S.lat, S.lon, nv.lat, nv.lon); } catch (e) { _swallow(e); }
    g.save(); g.fillStyle = '#ff5a2a'; g.font = `bold 24px ${B206_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(d === null ? '- - -' : d.toFixed(1), 600, 84); g.font = `bold 10px ${B206_FONT}`; g.fillStyle = PAN_COL.label; g.fillText('NM', 645, 98); g.restore(); }
  b206Attitude(g, 600, 156, 40, v.pit, v.bnk);
  _b206Text(g, 'STBY', 600, 204, 10, PAN_COL.label);
  // 연료
  _panFrame(g, 676, 46, 124, 62, 'FUEL kg');
  { g.save(); g.fillStyle = v.fuelKg < 120 ? '#ffb000' : '#3cff6a'; g.font = `bold 24px ${B206_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(Math.round(v.fuelKg)), 738, 84); g.restore(); }
  b206DualGauge(g, 752, 150, 46, { lo: 0, hi: 6, maj: 1, min: 0.5, lab: q => Number.isInteger(q) && q % 2 === 0 ? String(q) : null, bands: [[2.5, 5.5, B206_COL.green]], val: _cl(v.mgbP, 0, 6), unit: 'BAR' },
    { lo: 0, hi: 150, maj: 25, min: 12.5, lab: q => q % 50 === 0 ? String(q) : null, bands: [[20, 110, B206_COL.green]], redline: [115], val: _cl(v.mgbT, 0, 150), unit: '°C' }, ['MGB']);
  // 7 Alpha
  _panCapDraw(g, on);
  // 가운데 아래 — 엔진 계기(겹바늘)
  _panTwin(g, 470, 420, 70, { lo: 0, hi: 1000, maj: 100, min: 50, lab: q => q % 200 === 0 ? String(q / 100) : null, fs: 12,
    bands: [[300, PAN_LIM.t4Cont, B206_COL.green], [PAN_LIM.t4Cont, PAN_LIM.t4Max, B206_COL.yellow]], redline: [PAN_LIM.t4Max], title: ['T4', '°C ×100'], tags: ['1', '2'] }, [v.e1.tgt, v.e2.tgt]);
  _panTwin(g, 730, 420, 70, { lo: 0, hi: 120, maj: 10, min: 5, lab: q => q % 20 === 0 ? String(q) : null, fs: 12,
    bands: [[0, PAN_LIM.tqCont, B206_COL.green], [PAN_LIM.tqCont, PAN_LIM.tqMax, B206_COL.yellow]], redline: [PAN_LIM.tqMax], title: ['COUPLEMETRE', 'TQ %'], tags: ['1', '2'] }, [v.e1.tq, v.e2.tq]);
  _panTwin(g, 600, 545, 62, { lo: 0, hi: 110, maj: 10, min: 5, lab: q => q % 20 === 0 ? String(q) : null, fs: 11,
    bands: [[60, 100, B206_COL.green], [100, PAN_LIM.ngMax, B206_COL.yellow]], redline: [PAN_LIM.ngMax], title: ['NG %', 'VALEUR DOUBLE'], tags: ['1', '2'] }, [v.e1.ng, v.e2.ng]);
  g.restore();
}
// 3D 화면에 겹친 계기(계기 ON) — 여섯: 속도계 · 자세계 · 고도계 / 토크(겹바늘) · HSI · 승강계
function pantherOverlayDraw(g, x, y, w, h) {
  if (!(w > 40 && h > 40)) return;
  const v = pantherVals(), W = 600, H = 420;
  g.save(); g.clearRect(x, y, w, h);
  const k = Math.min(w / W, h / H);
  g.translate(x + (w - W * k) / 2, y + (h - H * k) / 2); g.scale(k, k);
  g.fillStyle = 'rgba(38,41,44,0.82)'; g.beginPath(); g.roundRect ? g.roundRect(0, 0, W, H, 14) : g.rect(0, 0, W, H); g.fill();
  const R = 88;
  _panAsi(g, 104, 108, R, v.ias);
  b206Attitude(g, 300, 108, R, v.pit, v.bnk);
  b206Altimeter(g, 496, 108, R, v.alt, v.baro);
  _panTwin(g, 104, 318, R * 0.98, { lo: 0, hi: 120, maj: 10, min: 5, lab: q => q % 20 === 0 ? String(q) : null, fs: R * 0.17,
    bands: [[0, PAN_LIM.tqCont, B206_COL.green], [PAN_LIM.tqCont, PAN_LIM.tqMax, B206_COL.yellow]], redline: [PAN_LIM.tqMax], title: ['TQ %'], tags: ['1', '2'] }, [v.e1.tq, v.e2.tq]);
  _panHsi(g, 300, 318, R * 0.98, v);
  b206Vsi(g, 496, 318, R * 0.98, v.vs);
  g.restore();
}
function pantherDrawTo(canvas) { const g = canvas.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); pantherDraw(g, 0, 0, canvas.width, canvas.height); }

// ── 판을 누르면 — TEST(누르는 동안) · DIM ──
function pantherPanelHit(ev) {
  const c = ev.target; if (!PAN_ON || !c || c.tagName !== 'CANVAS' || !c._pan) return null;
  const r = c.getBoundingClientRect(); if (!(r.width > 0)) return null;
  const px = (ev.clientX - r.left) * c.width / r.width, py = (ev.clientY - r.top) * c.height / r.height;
  const x = (px - c._pan.e) / c._pan.a, y = (py - c._pan.f) / c._pan.a;
  for (const [n, [bx, by, bw, bh]] of Object.entries(PAN_HIT)) if (x >= bx && x <= bx + bw && y >= by && y <= by + bh) return n;
  return null;
}
function _panRedraw() { try { drawPFD(); } catch (e) { _swallow(e); } }
if (PAN_ON) {
  document.addEventListener('pointerdown', ev => {
    const h = pantherPanelHit(ev); if (!h) return;
    ev.stopPropagation(); ev.preventDefault();
    if (h === 'test') panTest = true; else if (h === 'dim') panDim = !panDim;
    _panRedraw();
  }, true);
  document.addEventListener('click', ev => { if (pantherPanelHit(ev)) { ev.stopPropagation(); ev.preventDefault(); } }, true);
  ['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, () => { if (panTest) { panTest = false; _panRedraw(); } }, true));
}

// ══════════════════════════════════════════════════════
// 하부 콘솔(무전 · 항법 스택 — 배치도 왼쪽 · 오른쪽 두 줄) — 19-lower.js 가 만든 자리 #panrad
//   왼쪽: GPS 2101 I/O Approach(항법 표시) · AP 155(NAV · G/A) · VHF 22(COM1 — 사용/예비 · 노브 · ⇄) · ARC 210(49-arc210.js) · HF 9100 · BALISE DETRESSE KANNAD(ELT)
//   오른쪽: TDR(트랜스폰더 — CDU XPDR 코드와 같다) · FDC 155 · BREAKER PANEL 5 ALPHA
// 상태는 이 기기(localStorage 'panrad')에 남는다.
// ══════════════════════════════════════════════════════
const PANR_KEY = 'panrad';
const panr = { vhf: { on: true, f: [118.85, 124.6] }, hf: { on: false, f: 8.364, mode: 'USB' }, tdr: { mode: 'ALT', code: '1200', idt: 0 }, elt: 'ARM', float: 'OFF' };
try { const v = JSON.parse(localStorage.getItem(PANR_KEY) || 'null'); if (v) for (const k of Object.keys(panr)) if (v[k] !== undefined) panr[k] = typeof panr[k] === 'object' ? Object.assign(panr[k], v[k]) : v[k]; } catch (e) { _swallow(e); }
function _panrSave() { try { localStorage.setItem(PANR_KEY, JSON.stringify(panr)); } catch (e) { _swallow(e); } }
function _panrSync() {
  try { if (typeof window.cduSetRadio === 'function') window.cduSetRadio('com1', panr.vhf.f[0], panr.vhf.f[1]); } catch (e) { _swallow(e); }
  try { if (typeof window.cduXpdrCode === 'function') window.cduXpdrCode(panr.tdr.code); } catch (e) { _swallow(e); }
}
function panrKnob(k, d, outer) {
  if (k === 'vhf') { if (!panr.vhf.on) return; panr.vhf.f[1] = typeof _comTune === 'function' ? _comTune(panr.vhf.f[1], outer, d) : panr.vhf.f[1]; }
  else if (k === 'hf') { if (!panr.hf.on) return; panr.hf.f = Math.max(2, Math.min(29.9999, +(panr.hf.f + d * (outer ? 1 : 0.001)).toFixed(4))); }
  else if (/^td[0-3]$/.test(k)) { const i = +k[2], c = panr.tdr.code.split(''); c[i] = String(((+c[i] + d) % 8 + 8) % 8); panr.tdr.code = c.join(''); }
  _panrSave(); _panrSync(); panrRender();
}
function panrAct(a) {
  if (a === 'vhf:flip') { if (panr.vhf.on) panr.vhf.f.reverse(); }
  else if (a === 'vhf:pwr') panr.vhf.on = !panr.vhf.on;
  else if (a === 'hf:pwr') panr.hf.on = !panr.hf.on;
  else if (a === 'hf:mode') { const M = ['USB', 'LSB', 'AM']; panr.hf.mode = M[(M.indexOf(panr.hf.mode) + 1) % M.length]; }
  else if (a.startsWith('tdr:m:')) panr.tdr.mode = a.slice(6);
  else if (a === 'tdr:idt') { if (panr.tdr.mode !== 'STBY') panr.tdr.idt = performance.now() + 18000; }
  else if (a === 'tdr:vfr') panr.tdr.code = '1200';
  else if (a.startsWith('elt:')) { panr.elt = a.slice(4); if (panr.elt === 'ON') { try { uiToast('KANNAD ELT ON — 406 MHz · 121.5 MHz 비상 신호 송신 중', 'warn', 2500); } catch (e) { _swallow(e); } } }
  else if (a.startsWith('flt:')) { panr.float = a.slice(4); if (panr.float === 'ARMED') { try { uiToast('EMER FLOAT ARMED — VNE 90kt', 'warn', 2000); } catch (e) { _swallow(e); } } }
  else if (a === 'ap:nav') { try { toggleNavAp(); } catch (e) { _swallow(e); } }
  else if (a === 'ap:ga') { try { gaEngage(); } catch (e) { _swallow(e); } }
  _panrSave(); _panrSync(); panrRender();
}
function panrRender() {
  const host = document.getElementById('panrad'); if (!host || !host.dataset.built) return;
  const set = (id, html) => { const e = host.querySelector(`[data-pr="${id}"]`); if (e && e.innerHTML !== html) e.innerHTML = html; };
  // GPS 2101 — 활성 지점 · 거리 · DTK · GS · ETE(26-b206radio.js _gnsNav 셈)
  let n = null; try { n = _gnsNav(); } catch (e) { _swallow(e); }
  set('gps', n ? `<b>${n.wpt}</b> <span>DIS ${n.dis}nm</span><span>DTK ${n.dtk}°</span><span>GS ${n.gs}kt</span><span>ETE ${n.ete}</span>` : 'NO FPL');
  set('vhf', panr.vhf.on ? `<b>${panr.vhf.f[0].toFixed(3)}</b><span>${panr.vhf.f[1].toFixed(3)}</span>` : '');
  set('hf', panr.hf.on ? `<b>${panr.hf.f.toFixed(4)}</b><span>${panr.hf.mode}</span>` : '');
  const reply = panr.tdr.mode !== 'STBY' && (performance.now() < panr.tdr.idt ? Math.floor(performance.now() / 300) % 2 === 0 : Math.floor(performance.now() / 1500) % 2 === 0);
  let fl = '---'; try { fl = String(Math.max(0, Math.round(S.alt / 100))).padStart(3, '0'); } catch (e) { _swallow(e); }
  set('tdr', `<b>${panr.tdr.code}</b><span>${panr.tdr.mode}${panr.tdr.mode === 'ALT' ? ' FL' + fl : ''}${reply ? ' ◆R' : ''}</span>`);
  set('ap', (() => { let s = ''; try { s = `${navApOn ? 'NAV ' : ''}${typeof gaOn !== 'undefined' && gaOn ? 'G/A' : ''}`; } catch (e) { _swallow(e); } return s || '—'; })());
  host.querySelectorAll('[data-pa]').forEach(b => {
    const a = b.dataset.pa;
    const on = a === 'vhf:pwr' ? panr.vhf.on : a === 'hf:pwr' ? panr.hf.on : a.startsWith('tdr:m:') ? panr.tdr.mode === a.slice(6) : a.startsWith('elt:') ? panr.elt === a.slice(4) : a.startsWith('flt:') ? panr.float === a.slice(4) : false;
    b.classList.toggle('on', !!on);
  });
}
function panrBuild() {
  const host = document.getElementById('panrad'); if (!host || host.dataset.built) return;
  host.dataset.built = '1';
  const kn = (k, t, cls = '') => `<div class="pr-knob ${cls}" data-pk="${k}" title="${t} — 왼쪽 − · 오른쪽 +(안쪽 = 작은 칸) · 휠"><i></i></div>`;
  const btn = (a, t, title = '') => `<button class="pr-b" data-pa="${a}" title="${title}">${t}</button>`;
  host.innerHTML =
    `<div class="pr-col">` +
      `<div class="pr-u pr-gps"><em>GPS 2101 <small>I/O Approach</small></em><div class="pr-disp" data-pr="gps"></div></div>` +
      `<div class="pr-u"><em>AP 155</em><div class="pr-disp sm" data-pr="ap"></div>${btn('ap:nav', 'NAV', 'NAV 결합(01-state.js)')}${btn('ap:ga', 'G/A', '복행')}</div>` +
      `<div class="pr-u"><em>VHF 22 <small>COM1</small></em>${btn('vhf:pwr', 'PWR')}<div class="pr-disp" data-pr="vhf"></div>${kn('vhf', 'COM1 예비 주파수 — 바깥 MHz · 안 25kHz', 'big')}${btn('vhf:flip', '⇄', '사용 ⇄ 예비')}</div>` +
      `<div class="pr-u pr-arc"><em>ARC 210 <small>V/UHF · MIC U/VHF</small></em><div data-arc-host data-arc-units="u1"></div></div>` +
      `<div class="pr-u"><em>HF 9100</em>${btn('hf:pwr', 'PWR')}<div class="pr-disp" data-pr="hf"></div>${kn('hf', 'HF 주파수 — 바깥 1MHz · 안 1kHz', 'big')}${btn('hf:mode', 'MODE')}</div>` +
      `<div class="pr-u"><em>BALISE DETRESSE KANNAD <small>ELT</small></em>${btn('elt:OFF', 'OFF')}${btn('elt:ARM', 'ARM')}${btn('elt:ON', 'ON', '비상 신호 송신')}</div>` +
    `</div><div class="pr-col">` +
      `<div class="pr-u"><em>TDR <small>XPDR</small></em><div class="pr-disp" data-pr="tdr"></div><div class="pr-row">${[0, 1, 2, 3].map(i => kn('td' + i, `코드 ${i + 1}째 자리`)).join('')}</div>` +
        `<div class="pr-row">${['STBY', 'ON', 'ALT'].map(m => btn('tdr:m:' + m, m)).join('')}${btn('tdr:idt', 'IDT')}${btn('tdr:vfr', 'VFR')}</div></div>` +
      `<div class="pr-u"><em>EMER FLOAT <small>비상 플로트 — ARMED 면 VNE 90kt</small></em>${btn('flt:OFF', 'OFF')}${btn('flt:ARMED', 'ARMED')}</div>` +
      `<div class="pr-u pr-blank"><em>FDC 155</em><span>FLIGHT DIRECTOR COMPUTER</span></div>` +
      `<div class="pr-u pr-blank tall"><em>BREAKER PANEL 5 ALPHA</em><span>(차단기 — 표시만)</span></div>` +
    `</div>`;
  host.addEventListener('click', e => { const b = e.target.closest('[data-pa]'); if (!b) return; e.stopPropagation(); panrAct(b.dataset.pa); });
  host.querySelectorAll('[data-pk]').forEach(k => {
    let t0 = null, rep = null;
    const z = e => { const r = k.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); return { d: dx < 0 ? -1 : 1, outer: Math.hypot(dx, dy) / (r.width / 2) >= 0.55 }; };
    const stop = () => { clearTimeout(t0); clearInterval(rep); t0 = rep = null; };
    k.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const q = z(e), id = k.dataset.pk; panrKnob(id, q.d, q.outer); t0 = setTimeout(() => { rep = setInterval(() => panrKnob(id, q.d, q.outer), 140); }, 400); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => k.addEventListener(ev, stop));
    k.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); const q = z(e); panrKnob(k.dataset.pk, e.deltaY > 0 ? -1 : 1, q.outer); }, { passive: false });
  });
  _panrSync(); panrRender();
}
if (PAN_ON) { panrBuild(); setInterval(() => { try { panrBuild(); panrRender(); } catch (e) { _swallow(e); } }, 500); }
