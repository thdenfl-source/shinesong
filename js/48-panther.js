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
// ── 오버헤드(엔진 전기 제어반 · 스위치) 상태 — 그리기 · 주의등이 함께 읽는다(오버헤드 화면은 아래 panoBuild) ──
const PANO_KEY = 'panovhd';
const pano = { start: { 1: 'FLT', 2: 'FLT' }, tng: 'FLT', gov: { 1: 'AUTO', 2: 'AUTO' }, nr365: false, sel: 'PRMTR', shut: { 1: false, 2: false }, fireTest: false,
  sw: { sandFlt: 'OFF', cabLt: 'OFF', notices: 'ON', airCond: 'OFF', cabFan: 'OFF', cabFan2: 'OFF', antiCol: 'ON', posLts: 'ON', ice: 'OFF', demist: 'OFF', hotAir: 'OFF',
        hydIso: 'NORM', horn: 'ON', winch: 'OFF', cargo: 'OFF', rotBrk: 'OFF', pitot1: 'ON', pitot2: 'ON', pitot3: 'ON', wipers: 'OFF', baran: 'OFF', atc: 'ON', msHtr: 'OFF', wsIce: 'OFF' },
  lt: { cplt: 6, ohead: 6, plt: 6 }, fuel: { p1: 'ON', p2: 'ON', p3: 'ON', p4: 'ON', xfer: false }, gear: 'DN', hydAux: 'NORM', lgPump: 'NORM' };
try {
  const v = JSON.parse(localStorage.getItem(PANO_KEY) || 'null');
  if (v) for (const k of Object.keys(pano)) if (v[k] !== undefined) pano[k] = (pano[k] && typeof pano[k] === 'object') ? Object.assign(pano[k], v[k]) : v[k];
  pano.fireTest = false;
} catch (e) { _swallow(e); }
function _panoSave() { try { localStorage.setItem(PANO_KEY, JSON.stringify(pano)); } catch (e) { _swallow(e); } }
function pantherVals() {
  let ep = null; try { ep = engParams(); } catch (e) { _swallow(e); }
  const e1 = ep ? ep.e1 : { tq: 0, ng: 0, tgt: 0, np: 0 }, e2 = ep ? ep.e2 : e1, nr = ep ? ep.nr : 0;
  const v = (typeof b206Vals === 'function') ? b206Vals() : {};
  let air = false; try { air = simModeOn ? !_simOnGnd : (S.alt || 0) > 50 && (S.spd || 0) > 20; } catch (e) { _swallow(e); }
  let ap = { apOff: false, fail: false }; try { if (typeof afcsAxes === 'function') ap = afcsAxes(); } catch (e) { _swallow(e); }
  // 연료 — 흰수리 기내 연료(FUEL_MAX)의 비율로 팬더 탱크(1,135L ≈ 1,985lb)를 채운다
  const frac = _pn(() => Math.max(0, Math.min(1, (fuelLeft() + fuelRight()) / FUEL_MAX)), 0.7), fuelLb = frac * 1985;
  const run1 = e1.ng > 50, run2 = e2.ng > 50, hyd = nr > 30 ? 62 + Math.min(10, nr * 0.05) : nr * 2;
  return Object.assign({}, v, {
    e1, e2, nr, air, run1, run2, apOff: !!(ap.apOff || ap.fail), fuelLb, fuelKg: fuelLb * 0.4536,
    ra: _pn(() => radarAltFt(), v.alt || 0),
    mgbP: nr > 20 ? Math.min(2.6, 0.6 + nr * 0.017) : nr * 0.03, mgbT: 40 + Math.max(e1.tq, e2.tq) * 0.45,
    oilT: [e1, e2].map(e => e.ng > 0 ? 45 + e.tq * 0.45 : 15), oilP: [e1, e2].map(e => e.ng > 0 ? 1.5 + e.ng * 0.05 : 0),
    fuelP: [1, 2].map(n => (pano.fuel['p' + n] === 'ON' || pano.fuel['p' + (n + 2)] === 'ON') ? 1.0 : ((n === 1 ? e1 : e2).ng > 0 ? 0.3 : 0)),
    hydP: [hyd, pano.sw.hydIso === 'CUT' ? 0 : hyd], volt: (run1 || run2) ? 28 : 24, amp: (run1 || run2) ? 35 + Math.max(e1.tq, e2.tq) * 0.25 : 0,
  });
}
// 등 하나하나가 켜졌나
function pantherCaution(v = pantherVals()) {
  const on = new Set(), add = (c, k) => { if (c) on.add(k); };
  const lowNr = v.nr < 30, sw = pano.sw;
  add(!v.run1, 'GEN.1'); add(!v.run2, 'GEN.2'); add(!v.run1 && !v.run2, 'SHED BUS');
  add(!v.run1, 'ENG.1'); add(!v.run2, 'ENG.2');
  add(pano.gov[1] === 'MANU', 'GOV.1'); add(pano.gov[2] === 'MANU', 'GOV.2');            // 거버너 수동(MANU)
  add(lowNr, 'MGB.P'); add(lowNr, 'MGB MAIN'); add(lowNr, 'MGB AUX'); add(lowNr, 'HYD.1'); add(lowNr || sw.hydIso === 'CUT', 'HYD.2');
  add(sw.rotBrk === 'ON' || (v.nr < 1 && !v.run1 && !v.run2), 'ROT.BK');                // 로터 브레이크 걸림
  add(v.run1 && v.run2 && Math.abs(v.e1.ng - v.e2.ng) > 8, 'DIFF.NG');
  add(pano.nr365, 'RPM.365');                                                            // NR 365 스위치 ON
  add(pano.tng !== 'FLT', 'TNG');                                                        // 훈련 셀렉터 TNG1 · TNG2
  add(sw.horn === 'OFF' || (v.air && (panRpm(v.nr) < PAN_LIM.nrMin || panRpm(v.nr) > PAN_LIM.nrMax)), 'HORN');   // 경고음 끔 · NR 320 아래 · 395 위
  [1, 2, 3].forEach(n => add((v.run1 || v.run2) && sw['pitot' + n] === 'OFF', 'PITOT ' + n));   // 피토 가열 OFF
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
  // 사진(B514) — 20 이 12시 · 시계 방향으로 190 · 녹색 40~140 · 황색 140~VNE · 빨간 선 = 지금 VNE(150kt 표지)
  let vne = PAN_LIM.vne; try { vne = simVne(); } catch (e) { _swallow(e); }
  b206RoundGauge(g, cx, cy, R, { lo: 20, hi: 190, a0: 0, a1: 330, maj: 20, min: 10, lab: q => q >= 40 && q % 20 === 0 ? String(q) : null, fs: R * 0.16,
    bands: [[40, Math.min(140, vne), B206_COL.green], [Math.min(140, vne), vne, B206_COL.yellow]], redline: [vne], val: _cl(ias, 20, 190), title: ['KNOTS'], ty: 0.42 });
}
function _panRa(g, cx, cy, R, ra) {
  const s = Math.sqrt(_cl(ra, 0, 2500));
  b206RoundGauge(g, cx, cy, R, { lo: 0, hi: 50, maj: 10, min: 5, lab: q => String(q * q), fs: R * 0.15, val: s, title: ['RAD ALT', 'FT'], bands: [[0, Math.sqrt(150), B206_COL.yellow]] });
}
// HSI — 방향지시계 위에 코스 바늘 · 편차 막대(GPS/VOR · 25-b206panel.js b206Cdi)
function _panHsi(g, cx, cy, R, v, win) {
  if (win) { g.save(); g.fillStyle = '#2a1c18'; g.fillRect(cx - R * 1.05, cy - R * 1.08, R * 2.1, R * 2.16); g.restore(); }   // 사진 — 주황빛 HSI 틀(RANGE · COURSE 창)
  b206Dg(g, cx, cy, R, v.hdg, v.hdgBug);
  let c = null; try { c = b206Cdi(); } catch (e) { _swallow(e); }
  if (win) {
    let d = null; try { const nv = navRadios && navRadios.NAV1; if (nv && Number.isFinite(nv.lat)) d = distance(S.lat, S.lon, nv.lat, nv.lon); } catch (e) { _swallow(e); }
    const crs = c && c.ok ? Math.round(normA(typeof toMag === 'function' ? toMag(c.crs) : c.crs)) || 360 : null;
    _panDigi(g, cx - R * 1.0, cy - R * 1.04, R * 0.62, R * 0.22, d === null ? '---' : d.toFixed(0), '#ff6a3a');
    _panDigi(g, cx + R * 0.38, cy - R * 1.04, R * 0.62, R * 0.22, crs === null ? '---' : String(crs).padStart(3, '0'), '#ff6a3a');
    _b206Text(g, 'RANGE', cx - R * 0.69, cy - R * 0.74, R * 0.11, '#c9a', false); _b206Text(g, 'COURSE', cx + R * 0.69, cy - R * 0.74, R * 0.11, '#c9a', false);
  }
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
// 7 Alpha 판 — 계기판 위 가운데(사진 · 배치도) · x, y, 칸 너비 cw, 줄 높이 rh(한 칸 = 위 · 아래 등 둘)
const PAN_CAP_BOX = { x: 346, y: 28, cw: 40, rh: 30 };
function _panCapDraw(g, on) {
  const { x, y, cw, rh } = PAN_CAP_BOX, T = panTest, D = panDim;
  _panFrame(g, x - 4, y - 16, cw * 9 + 8, rh * 3 + 20, 'CAUTION ADVISORY PANEL 7α');
  const hh = rh / 2 - 1;
  const btn = (bx, by, txt, act) => { g.save(); g.fillStyle = act ? '#4a5058' : '#2c3035'; g.fillRect(bx, by, cw - 2, rh - 2); g.strokeStyle = '#6b737b'; g.strokeRect(bx + 0.5, by + 0.5, cw - 3, rh - 3);
    g.fillStyle = '#e8ecef'; g.font = `bold 12px ${B206_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, bx + cw / 2 - 1, by + rh / 2); g.restore(); };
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
// 누를 곳(그림 좌표) — 7α TEST · DIM · 바퀴 레버 · HYD AUX · L.G. PUMP
const PAN_HIT = { test: [PAN_CAP_BOX.x, PAN_CAP_BOX.y, PAN_CAP_BOX.cw, PAN_CAP_BOX.rh], dim: [PAN_CAP_BOX.x, PAN_CAP_BOX.y + PAN_CAP_BOX.rh * 2, PAN_CAP_BOX.cw, PAN_CAP_BOX.rh],
  gear: [452, 420, 64, 70], hydAux: [384, 356, 52, 34], lgPump: [384, 404, 52, 34] };
// 9α 작은 반원 계기 — 위쪽 반원(−115° ~ +115°) · 녹색 · 황색 · 빨강 띠 · 바늘
function _panMini(g, cx, cy, r, o) {
  const map = _lin(o.lo, o.hi, -115, 115);
  g.save(); g.fillStyle = '#0b0b0c'; g.beginPath(); g.arc(cx, cy, r + 3, Math.PI * 0.85, Math.PI * 2.15); g.closePath(); g.fill(); g.restore();
  for (const b of (o.bands || [])) _b206Arc(g, cx, cy, r * 0.88, map(b[0]), map(b[1]), b[2], r * 0.14);
  for (let q = o.lo; q <= o.hi + 1e-6; q += o.maj) { _b206Radial(g, cx, cy, r * 0.72, r * 0.95, map(q), B206_COL.mark, 1.2); if (o.lab) { const t = o.lab(q); if (t) { const [tx, ty] = _pt(cx, cy, r * 0.52, map(q)); _b206Text(g, t, tx, ty, r * 0.26, B206_COL.mark); } } }
  _b206Needle(g, cx, cy, r * 0.9, map(_cl(o.val, o.lo, o.hi)), r * 0.1, B206_COL.needle, 0);
  _b206Hub(g, cx, cy, r * 0.12);
}
// MULTIPLE INDICATOR 9α — T4 · OIL TEMP · OIL PRESS · FUEL PRESS · HYDR PRESS · MGB OIL · V/A%
function _pan9a(g, x, y, w, h, v) {
  g.save(); g.fillStyle = '#303438'; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, 16) : g.rect(x, y, w, h); g.fill(); g.strokeStyle = '#121416'; g.lineWidth = 3; g.stroke(); g.restore();
  const G = B206_COL.green, Y = B206_COL.yellow, R = B206_COL.red, rows = [
    ['T4 °C×100', { lo: 0, hi: 10, maj: 2.5, lab: q => q === 5 || q === 10 ? String(q) : null, bands: [[3, PAN_LIM.t4Cont / 100, G], [PAN_LIM.t4Cont / 100, PAN_LIM.t4Max / 100, Y], [PAN_LIM.t4Max / 100, 10, R]] }, [v.e1.tgt / 100, v.e2.tgt / 100]],
    ['OIL TEMP', { lo: 0, hi: 150, maj: 50, lab: q => q > 0 ? String(q) : null, bands: [[50, 115, G], [115, 150, R]] }, v.oilT],
    ['OIL PRESS', { lo: 0, hi: 10, maj: 5, lab: q => String(q), bands: [[0, 1.5, R], [1.5, 2.5, Y], [2.5, 8, G], [8, 10, R]] }, v.oilP],
    ['FUEL PRESS', { lo: 0, hi: 1.5, maj: 0.5, lab: q => q === 1 ? '1' : q === 0 ? '0' : null, bands: [[0, 0.3, R], [0.5, 1.3, G]] }, v.fuelP],
    ['1 HYDR 2', { lo: 0, hi: 100, maj: 50, lab: q => String(q), bands: [[0, 40, R], [50, 80, G], [80, 100, R]] }, v.hydP],
    ['MGB OIL', null, null],
    ['V   A%', null, null],
  ];
  const rh = (h - 16) / rows.length, cxL = x + w * 0.27, cxR = x + w * 0.73, r = Math.min(rh * 0.5, w * 0.21);
  rows.forEach(([t, o, vals], i) => {
    const cy = y + 10 + rh * i + rh * 0.66;
    if (i < 5) { _panMini(g, cxL, cy, r, Object.assign({}, o, { val: vals[0] })); _panMini(g, cxR, cy, r, Object.assign({}, o, { val: vals[1] })); }
    else if (i === 5) {
      _panMini(g, cxL, cy, r, { lo: 0, hi: 3, maj: 1, lab: q => String(q), bands: [[0, 0.8, R], [1, 2.6, G]], val: v.mgbP });
      _panMini(g, cxR, cy, r, { lo: 0, hi: 150, maj: 50, lab: q => q > 0 ? String(q) : null, bands: [[20, 110, G], [115, 150, R]], val: v.mgbT });
    } else {
      _panMini(g, cxL, cy, r, { lo: 0, hi: 30, maj: 10, lab: q => String(q), bands: [[24, 29, G]], val: v.volt });
      _panMini(g, cxR, cy, r, { lo: 0, hi: 100, maj: 50, lab: q => String(q), bands: [[0, 90, G], [90, 100, R]], val: v.amp });
    }
    _b206Text(g, t, x + w / 2, cy + r * 0.62, 8, PAN_COL.label);
    if (i < rows.length - 1) { g.save(); g.strokeStyle = '#1b1d20'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 8, y + 10 + rh * (i + 1)); g.lineTo(x + w - 8, y + 10 + rh * (i + 1)); g.stroke(); g.restore(); }
  });
}
// 숫자 창(녹색 7세그먼트 느낌)
function _panDigi(g, x, y, w, h, txt, col = '#3cff6a') {
  g.save(); g.fillStyle = '#050806'; g.fillRect(x, y, w, h); g.strokeStyle = '#2a2e32'; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  g.fillStyle = col; g.font = `bold ${Math.round(h * 0.72)}px 'Courier New', monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x + w / 2, y + h / 2 + 1); g.restore();
}
function _panPlacard(g, x, y, w, txt) { g.save(); g.fillStyle = '#e8d9a0'; g.fillRect(x, y, w, 12); g.fillStyle = '#222'; g.font = `bold 7px ${B206_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x + w / 2, y + 6.5); g.restore(); }
// 큰 화면(가운데 왼쪽 · 다기능 표시기) — 항법 요약
function _panMfd(g, x, y, w, h, v) {
  g.save(); g.fillStyle = '#16181a'; g.fillRect(x - 8, y - 8, w + 16, h + 40); g.fillStyle = '#020403'; g.fillRect(x, y, w, h);
  g.fillStyle = '#3cff6a'; g.font = `bold 13px 'Courier New', monospace`; g.textAlign = 'left'; g.textBaseline = 'top';
  let n = null; try { n = _gnsNav(); } catch (e) { _swallow(e); }
  const L = [`HDG ${String(Math.round(v.hdg)).padStart(3, '0')}  GS ${Math.round(S.spd || 0)}kt`, `ALT ${Math.round(v.alt)}ft  RA ${Math.round(v.ra)}`,
    n ? `WPT ${n.wpt}` : 'NO FPL', n ? `DIS ${n.dis}nm  ETE ${n.ete}` : '', n ? `DTK ${n.dtk}  TRK ${n.trk}` : '', `FUEL ${Math.round(v.fuelLb)}lb`];
  L.forEach((t, i) => g.fillText(t, x + 8, y + 8 + i * 20));
  g.fillStyle = '#2a2e32'; for (let i = 0; i < 5; i++) g.fillRect(x + 6 + i * (w - 12) / 5, y + h + 10, (w - 12) / 5 - 6, 16);
  g.restore();
}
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
  g.moveTo(10, 90); g.quadraticCurveTo(14, 8, 140, 6); g.lineTo(PAN_W - 140, 6); g.quadraticCurveTo(PAN_W - 14, 8, PAN_W - 10, 90);
  g.lineTo(PAN_W - 10, PAN_H - 10); g.lineTo(10, PAN_H - 10); g.closePath(); g.fill();
  g.strokeStyle = PAN_COL.edge; g.lineWidth = 4; g.stroke();
  g.fillStyle = PAN_COL.screw; for (const [sx, sy] of [[36, 60], [PAN_W - 36, 60], [26, PAN_H - 26], [PAN_W - 26, PAN_H - 26]]) { g.beginPath(); g.arc(sx, sy, 4, 0, 7); g.fill(); }
  g.restore();
  // ALARM REPEATER 17α a(왼쪽 · 부조종사) · b(오른쪽 · 기장) — LIMIT · ALARM
  [[44, 'ALARM REPEATER 17α a'], [PAN_W - 244, 'ALARM REPEATER 17α b']].forEach(([ax, t]) => {
    g.save(); g.fillStyle = '#121416'; g.fillRect(ax, 14, 200, 30); g.restore();
    _panLamp(g, ax + 6, 18, 90, 22, 'LIMIT', T || M.limit, '#ffb000', panDim);
    _panLamp(g, ax + 104, 18, 90, 22, 'ALARM', T || M.alarm, '#ff3a2a', panDim);
    _b206Text(g, t, ax + 100, 52, 8.5, '#8a9299', false);
  });
  // 비행 계기 — 왼쪽(부조종사) · 오른쪽(기장): 속도계 · 자세계 · 고도계 / 전파고도계 · HSI · 승강계 / 시계(· RMI)
  const side = (ox, pilot) => {
    _panPlacard(g, ox + 8, 60, 104, `VNE LIMITED TO ${_PP.vnePlacard || _PP.vne} kt I.A.S.`);
    _panAsi(g, ox + 60, 128, 48, v.ias);
    b206Attitude(g, ox + 168, 124, 56, v.pit, v.bnk);
    b206Altimeter(g, ox + 276, 128, 48, v.alt, v.baro);
    _panRa(g, ox + 60, 262, 44, v.ra);
    _panHsi(g, ox + 168, 266, 58, v, true);
    b206Vsi(g, ox + 276, 262, 48, v.vs);
    b206Clock(g, ox + 60, 386, 38);
    if (pilot) { let rel = null; try { rel = b206RmiRel(); } catch (e) { _swallow(e); } b206Rmi(g, ox + 276, 390, 42, v.hdg, rel || {}); }
    // HSI 아래 — ADF/TK · VOR/BRG · CRS 셀렉터(겉모양)
    g.save(); g.fillStyle = '#181a1d'; g.fillRect(ox + 112, 338, 112, 32); g.fillStyle = '#5c6268'; [0, 1, 2].forEach(i => { g.beginPath(); g.arc(ox + 130 + i * 38, 354, 8, 0, 7); g.fill(); }); g.restore();
    _b206Text(g, 'ADF/TK   VOR/BRG   CRS', ox + 168, 378, 8, '#8a9299', false);
    // 아래 — 스위치 줄(장식) · 자리 표시
    g.save(); g.fillStyle = '#181a1d'; g.fillRect(ox + 10, 556, 310, 54); g.fillStyle = '#5c6268';
    for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(ox + 36 + i * 52, 580, 10, 0, 7); g.fill(); }
    g.restore(); _b206Text(g, pilot ? 'PILOT' : 'COPILOT', ox + 165, 604, 10, PAN_COL.label);
  };
  side(10, false); side(PAN_W - 342, true);
  // 가운데 위 — 7α · 예비 자세계(+ MARKER O · M · I) · ROTOR RPM(NR · NTL 1 · 2 — rpm)
  _panCapDraw(g, on);
  b206Attitude(g, 740, 68, 36, v.pit, v.bnk); _b206Text(g, 'STBY', 740, 112, 8, PAN_COL.label);
  ['O', 'M', 'I'].forEach((t, i) => _panLamp(g, 780, 30 + i * 22, 18, 18, t, T, ['#3a7bff', '#ffb000', '#f2f2f2'][i], panDim));
  _b206Text(g, 'MARKER', 789, 100, 7, PAN_COL.label);
  _panTwin(g, 832, 72, 36, { lo: 100, hi: 450, maj: 50, min: 25, lab: q => q % 100 === 0 ? String(q) : null, fs: 9,
    bands: [[PAN_LIM.nrMin, PAN_LIM.nrLo, B206_COL.yellow], [PAN_LIM.nrLo, PAN_LIM.nrHi, B206_COL.green], [PAN_LIM.nrHi, PAN_LIM.nrMax, B206_COL.yellow]],
    redline: [PAN_LIM.nrMin, PAN_LIM.nrMax], title: ['ROTOR', 'RPM'], tags: ['R', '1', '2'] }, [panRpm(v.nr), panRpm(v.e1.np), panRpm(v.e2.np)]);
  // 가운데 — 큰 화면 · HYD AUX · L.G. PUMP · 바퀴(표시 · 레버)
  _panMfd(g, 352, 150, 164, 176, v);
  _panFrame(g, 346, 348, 96, 96, '');
  [['HYD AUX', pano.hydAux, 'BY PASS', 356], ['L.G. PUMP', pano.lgPump, 'EMERG', 404]].forEach(([t, st, alt, yy]) => {
    _b206Text(g, t, 394, yy - 2, 8.5, PAN_COL.label);
    g.save(); g.fillStyle = '#0e0f10'; g.beginPath(); g.arc(366, yy + 18, 9, 0, 7); g.fill(); g.fillStyle = st === 'NORM' ? '#c41f1f' : '#ffb000'; g.fillRect(398, yy + 8, 14, 22); g.restore();
    _b206Text(g, st === 'NORM' ? 'NORM' : alt, 424, yy + 30, 7, st === 'NORM' ? '#aaa' : '#ffb000', false);
  });
  _panFrame(g, 452, 348, 64, 150, 'L/G');
  const dn = pano.gear === 'DN';
  [[468, 376], [484, 368], [500, 376]].forEach(([gx, gy]) => { g.save(); g.fillStyle = dn ? '#3cff6a' : '#3a3f44'; g.beginPath(); g.moveTo(gx - 6, gy); g.lineTo(gx + 6, gy); g.lineTo(gx + 6, gy + 10); g.lineTo(gx + 10, gy + 10); g.lineTo(gx, gy + 20); g.lineTo(gx - 10, gy + 10); g.lineTo(gx - 6, gy + 10); g.closePath(); g.fill(); g.restore(); });
  g.save(); g.fillStyle = '#9aa0a6'; g.fillRect(478, 414, 12, 60); g.fillStyle = '#dfe3e6'; g.beginPath(); g.ellipse(484, dn ? 478 : 418, 12, 9, 0, 0, 7); g.fill(); g.restore();
  _b206Text(g, dn ? 'DOWN' : 'UP', 484, 494, 8, PAN_COL.label);
  // MULTIPLE INDICATOR 9α
  _pan9a(g, 528, 140, 118, 466, v);
  _panPlacard(g, 548, 612, 78, 'B514');
  // 오른쪽 가운데 — 토크(겹바늘 · 숫자) · NG(겹바늘 · 숫자) · 연료량(lbs ×100) · DME 42 · 시계
  _panTwin(g, 706, 196, 50, { lo: 0, hi: 120, maj: 10, min: 5, lab: q => q % 20 === 0 ? String(q) : null, fs: 10,
    bands: [[0, PAN_LIM.tqCont, B206_COL.green], [PAN_LIM.tqCont, PAN_LIM.tqMax, B206_COL.yellow]], redline: [PAN_LIM.tqMax], title: ['TORQUE %'], ty: 0.62, tags: ['1', '2'] }, [v.e1.tq, v.e2.tq]);
  _panDigi(g, 682, 230, 48, 16, Math.max(v.e1.tq, v.e2.tq).toFixed(1));
  _panTwin(g, 814, 196, 44, { lo: 0, hi: 110, maj: 10, min: 5, lab: q => q % 20 === 0 ? String(q) : null, fs: 9,
    bands: [[60, 100, B206_COL.green], [100, PAN_LIM.ngMax, B206_COL.yellow]], redline: [PAN_LIM.ngMax], title: ['NG %'], ty: 0.62, tags: ['1', '2'] }, [v.e1.ng, v.e2.ng]);
  _panDigi(g, 792, 226, 44, 16, Math.max(v.e1.ng, v.e2.ng).toFixed(1));
  b206RoundGauge(g, 706, 322, 46, { lo: 0, hi: 10, maj: 1, min: 0.5, lab: q => Number.isInteger(q) && q % 2 === 0 ? String(q) : null, fs: 9,
    bands: [[0, 2.6, B206_COL.yellow]], val: _cl(v.fuelLb / 100, 0, 10), title: ['lbs ×100', 'FUEL QUANTITY'], ty: 0.36 });
  _panFrame(g, 768, 282, 92, 52, 'DME 42');
  { let d = null; try { const nv = navRadios && navRadios.NAV1; if (nv && Number.isFinite(nv.lat)) d = distance(S.lat, S.lon, nv.lat, nv.lon); } catch (e) { _swallow(e); }
    _panDigi(g, 774, 302, 80, 24, d === null ? '---.-' : d.toFixed(1), '#ff5a2a'); }
  _panFrame(g, 662, 386, 100, 48, 'FUEL FLOW kg/h');
  _panDigi(g, 668, 406, 88, 22, String(Math.round(_pn(() => (v.e1.ng > 0 ? 60 + v.e1.tq * 1.1 : 0) + (v.e2.ng > 0 ? 60 + v.e2.tq * 1.1 : 0), 0))), '#ff8a3a');
  b206Clock(g, 818, 418, 34);
  // HARPOON(갑판 고정 — 함정 갑판에 앉아 있으면 황색) · 아래 전기판(겉모양)
  let deck = false; try { deck = typeof _simOnDeck !== 'undefined' && _simOnDeck; } catch (e) { _swallow(e); }
  _panLamp(g, 676, 456, 90, 22, 'HARPOON', T || deck, '#ffb000', panDim);
  _panFrame(g, 352, 520, 172, 90, 'EMER RESET · ALT · SHED BUS');
  _panFrame(g, 660, 488, 200, 122, 'DC GEN 1 · GEN 2 · AC');
  g.save(); g.fillStyle = '#5c6268'; [372, 410, 448, 486].forEach(sx => { g.beginPath(); g.arc(sx, 572, 9, 0, 7); g.fill(); }); [690, 730, 770, 810].forEach(sx => { g.beginPath(); g.arc(sx, 530, 9, 0, 7); g.fill(); });
  for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#111' : '#f2c418'; g.fillRect(690 + i * 22, 566, 22, 22); } g.restore();
  _b206Text(g, 'EMERGENCY CUT OFF', 756, 600, 8, PAN_COL.label);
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
    else if (h === 'gear') { pano.gear = pano.gear === 'DN' ? 'UP' : 'DN'; try { uiToast(`LANDING GEAR ${pano.gear === 'DN' ? 'DOWN' : 'UP'}`, '', 1500); } catch (e) { _swallow(e); } _panoSave(); }
    else if (h === 'hydAux') { pano.hydAux = pano.hydAux === 'NORM' ? 'BYPASS' : 'NORM'; _panoSave(); }
    else if (h === 'lgPump') { pano.lgPump = pano.lgPump === 'NORM' ? 'EMERG' : 'NORM'; _panoSave(); }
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
const panr = { vhf: { on: true, f: [118.85, 124.6] }, hf: { on: false, f: 8.364, mode: 'USB' }, tdr: { mode: 'ALT', code: '1200', idt: 0 }, elt: 'ARM', float: 'OFF',
  gps: { on: true, page: 'NAV', i: 0 }, dop: { pwr: 'ON', sea: true, test: 'OFF' }, lane: { test: 0 } };
const PANR_GPS_PAGES = ['NAV', 'WPT', 'NRST', 'DTO', 'FPL', 'CALC', 'AUX', 'MSG'];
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
  else if (a.startsWith('flt:')) { panr.float = a.slice(4); if (panr.float !== 'ARMED') panr.floatInfl = false; try { if (typeof ovhdSet === 'function') ovhdSet('fltArmSw', panr.float === 'ARMED' ? 'ARMED' : 'OFF'); } catch (e) { _swallow(e); } if (panr.float === 'ARMED') { try { uiToast('EMER FLOAT ARMED — VNE 90kt', 'warn', 2000); } catch (e) { _swallow(e); } } }
  else if (a.startsWith('gps:')) {
    const G = panr.gps, k = a.slice(4);
    if (k === 'pwr') G.on = !G.on;
    else if (PANR_GPS_PAGES.includes(k)) { G.page = k; G.i = 0; }
    else if (k === 'up' || k === 'dn') { G.i = Math.max(0, G.i + (k === 'up' ? 1 : -1)); }
    else if (k === 'ent' && G.page === 'DTO') { try { const near = gnsNearest('APT', 9), c = near[Math.min(near.length - 1, G.i)]; if (c && gnsDirectTo(c)) { G.page = 'NAV'; uiToast(`GPS 2101 — DIRECT TO ${c.id}`, 'ok', 1800); } } catch (e) { _swallow(e); } }
  }
  else if (a === 'dop:pwr') { const M = ['ON', 'SIL', 'OFF']; panr.dop.pwr = M[(M.indexOf(panr.dop.pwr) + 1) % 3]; }
  else if (a === 'dop:sea') panr.dop.sea = !panr.dop.sea;
  else if (a === 'dop:test') { const M = ['OFF', 'FLIGHT', 'GROUND']; panr.dop.test = M[(M.indexOf(panr.dop.test) + 1) % 3]; }
  else if (a === 'lane:test') panr.lane.test = performance.now() + 3000;
  else if (a.startsWith('fuel:')) { const k = a.slice(5); if (k === 'xfer') pano.fuel.xfer = !pano.fuel.xfer; else pano.fuel[k] = pano.fuel[k] === 'ON' ? 'OFF' : 'ON'; _panoSave(); }
  else if (a === 'ap:nav') { try { toggleNavAp(); } catch (e) { _swallow(e); } }
  else if (a === 'ap:ga') { try { gaEngage(); } catch (e) { _swallow(e); } }
  _panrSave(); _panrSync(); panrRender();
}
// GPS 2101 I/O PLUS — 두 줄 표시(FreeFlight · 20자) · 쪽마다 · MENU 노브로 넘긴다 · ENT
function panrGpsText() {
  const G = panr.gps, pad = t => String(t).toUpperCase().slice(0, 20).padEnd(20, ' ');
  if (!G.on) return ['', ''];
  let n = null; try { n = _gnsNav(); } catch (e) { _swallow(e); }
  const near = (() => { try { return gnsNearest('APT', 9); } catch (e) { return []; } })();
  const W = S.wps || [];
  if (G.page === 'NAV') return n && n.wpt && !/^_/.test(n.wpt) ? [pad(`${n.wpt} ${n.dis}NM ${n.ete}`), pad(`DTK${n.dtk} TRK${n.trk} ${n.gs}KT`)] : [pad('NO ACTIVE WPT'), pad(`TRK${n ? n.trk : '___'} GS${n ? n.gs : '___'}KT`)];
  if (G.page === 'WPT' || G.page === 'NRST') {
    const a = near[Math.max(0, Math.min(near.length - 1, G.i))]; if (!a) return [pad('NO DATA'), pad('')];
    const b = Math.round(normA(toMag(bearing(S.lat, S.lon, a.lat, a.lon)))) || 360;
    return G.page === 'NRST' ? [pad(`NRST APT ${G.i + 1} ${a.id}`), pad(`BRG${String(b).padStart(3, '0')} ${a.d.toFixed(1)}NM`)] : [pad(`${a.id} ${a.name || ''}`), pad(`${a.lat.toFixed(3)} ${a.lon.toFixed(3)}`)];
  }
  if (G.page === 'DTO') { const a = near[Math.max(0, Math.min(near.length - 1, G.i))]; return [pad('-D-> DIRECT TO'), pad(a ? `${a.id}  ENT=ACTIVATE` : '---')]; }
  if (G.page === 'FPL') { if (!W.length) return [pad('FPL EMPTY'), pad('')]; const i = Math.max(0, Math.min(W.length - 1, G.i)), w = W[i], p = i > 0 ? W[i - 1] : null;
    return [pad(`FPL ${i + 1}/${W.length} ${i === S.awp ? '>' : ' '}${w.ident || 'WPT'}`), pad(p ? `DTK${String(Math.round(normA(toMag(bearing(p.lat, p.lon, w.lat, w.lon)))) || 360).padStart(3, '0')} ${distance(p.lat, p.lon, w.lat, w.lon).toFixed(1)}NM` : 'ORIGIN')]; }
  if (G.page === 'CALC') { let d = 0; for (let i = Math.max(0, S.awp); i < W.length; i++) d += i === S.awp ? distance(S.lat, S.lon, W[i].lat, W[i].lon) : distance(W[i - 1].lat, W[i - 1].lon, W[i].lat, W[i].lon);
    const gs = Math.max(1, S.spd || 0), m = Math.round(d / gs * 60); return [pad(`CALC DEST ${d.toFixed(1)}NM`), pad(`ETE ${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} GS${Math.round(S.spd || 0)}`)]; }
  if (G.page === 'AUX') { const t = new Date(); return [pad('AUX  TIME UTC'), pad(`${String(t.getUTCHours()).padStart(2, '0')}:${String(t.getUTCMinutes()).padStart(2, '0')}:${String(t.getUTCSeconds()).padStart(2, '0')}`)]; }
  return panr.dop.pwr === 'OFF' ? [pad('DEAD RECKONING'), pad('ENTER GS & TRACK')] : [pad('NO MESSAGES'), pad('')];
}
function panrRender() {
  const host = document.getElementById('panrad'); if (!host || !host.dataset.built) return;
  const set = (id, html) => { const e = host.querySelector(`[data-pr="${id}"]`); if (e && e.innerHTML !== html) e.innerHTML = html; };
  // GPS 2101 — 활성 지점 · 거리 · DTK · GS · ETE(26-b206radio.js _gnsNav 셈)
  let n = null; try { n = _gnsNav(); } catch (e) { _swallow(e); }
  { const [l1, l2] = panrGpsText(); set('gps', panr.gps.on ? `<b>${l1.replace(/ /g, '&nbsp;')}</b><b>${l2.replace(/ /g, '&nbsp;')}</b><i>MSG GPS RAIM · APR HLD PTK</i>` : ''); }
  host.querySelectorAll('[data-pg]').forEach(b => b.classList.toggle('on', panr.gps.page === b.dataset.pg));
  // DOPPLER · AFCS LANE(P · R · Yd — 오토파일럿 축이 걸려 있으면 주황) · 연료 관리반 등
  set('dop', `${panr.dop.pwr} · ${panr.dop.sea ? 'SEA' : 'LAND'}${panr.dop.test !== 'OFF' ? ' · ' + panr.dop.test + ' TEST' : ''}`);
  { let ax = null; try { ax = typeof afcsAxes === 'function' ? afcsAxes() : null; } catch (e) { _swallow(e); }
    const lit = !!ax && !ax.apOff && !ax.fail, tst = performance.now() < panr.lane.test;
    host.querySelectorAll('[data-lane]').forEach(e => e.classList.toggle('on', lit || tst)); set('lanet', tst ? '8' : ''); }
  { let v = null; try { v = pantherVals(); } catch (e) { _swallow(e); }
    const F = pano.fuel, lamp = (id, on) => { const e = host.querySelector(`[data-fl="${id}"]`); if (e) e.classList.toggle('on', !!on); };
    lamp('q1', v && v.fuelKg < 120); lamp('q2', v && v.fuelKg < 120); lamp('p1', F.p1 !== 'ON' && F.p3 !== 'ON'); lamp('p2', F.p2 !== 'ON' && F.p4 !== 'ON'); lamp('xf', F.xfer); }
  set('vhf', panr.vhf.on ? `<b>${panr.vhf.f[0].toFixed(3)}</b><span>${panr.vhf.f[1].toFixed(3)}</span>` : '');
  set('hf', panr.hf.on ? `<b>${panr.hf.f.toFixed(4)}</b><span>${panr.hf.mode}</span>` : '');
  const reply = panr.tdr.mode !== 'STBY' && (performance.now() < panr.tdr.idt ? Math.floor(performance.now() / 300) % 2 === 0 : Math.floor(performance.now() / 1500) % 2 === 0);
  let fl = '---'; try { fl = String(Math.max(0, Math.round(S.alt / 100))).padStart(3, '0'); } catch (e) { _swallow(e); }
  set('tdr', `<b>${panr.tdr.code}</b><span>${panr.tdr.mode}${panr.tdr.mode === 'ALT' ? ' FL' + fl : ''}${reply ? ' ◆R' : ''}</span>`);
  set('ap', (() => { let s = ''; try { s = `${navApOn ? 'NAV ' : ''}${typeof gaOn !== 'undefined' && gaOn ? 'G/A' : ''}`; } catch (e) { _swallow(e); } return s || '—'; })());
  host.querySelectorAll('[data-pa]').forEach(b => {
    const a = b.dataset.pa;
    const on = a === 'vhf:pwr' ? panr.vhf.on : a === 'hf:pwr' ? panr.hf.on : a.startsWith('tdr:m:') ? panr.tdr.mode === a.slice(6) : a.startsWith('elt:') ? panr.elt === a.slice(4) : a.startsWith('flt:') ? panr.float === a.slice(4) : a === 'gps:pwr' ? panr.gps.on : a === 'dop:sea' ? panr.dop.sea : a.startsWith('fuel:') ? (a === 'fuel:xfer' ? pano.fuel.xfer : pano.fuel[a.slice(5)] === 'ON') : false;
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
      `<div class="pr-u"><em>DOPPLER</em>${btn('dop:pwr', 'ON/SIL/OFF')}${btn('dop:sea', 'SEA/LAND')}${btn('dop:test', 'TEST')}<div class="pr-disp sm" data-pr="dop"></div></div>` +
      `<div class="pr-u pr-gps"><em>FreeFlight GPS 2101 <small>I/O PLUS</small></em>${btn('gps:pwr', 'ON')}<div class="pr-disp pr-vfd" data-pr="gps"></div>` +
        `<div class="pr-gk">${['NAV', 'WPT', 'NRST', 'DTO', 'FPL', 'CALC', 'AUX', 'MSG'].map(p => `<button class="pr-b" data-pa="gps:${p}" data-pg="${p}">${p === 'DTO' ? '-D->' : p}</button>`).join('')}</div>` +
        `${btn('gps:dn', '◀ MENU')}${btn('gps:up', 'MENU ▶')}${btn('gps:ent', 'ENT')}</div>` +
      `<div class="pr-u"><em>AFCS <small>LANE 1</small></em>${['P', 'R', 'Yd'].map(t => `<span class="pr-lane" data-lane="${t}">${t}</span>`).join('')}${btn('lane:test', 'TEST')}<span class="pr-seg" data-pr="lanet"></span></div>` +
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
      `<div class="pr-u pr-fuel"><em>FUEL MANAGEMENT PANEL 3Q</em>` +
        `<div class="pr-row"><span class="pr-fl" data-fl="q1">FUEL Q</span><span class="pr-fl" data-fl="xf">⇐ ⇒</span><span class="pr-fl" data-fl="q2">FUEL Q</span></div>` +
        `<div class="pr-row"><span class="pr-fl" data-fl="p1">FUEL P</span><span class="pr-fl">FILT</span><span class="pr-fl" data-fl="p2">FUEL P</span></div>` +
        `<div class="pr-row">${btn('fuel:p1', 'PUMP 1')}${btn('fuel:xfer', 'TRANSFER')}${btn('fuel:p2', 'PUMP 2')}</div>` +
        `<div class="pr-row">${btn('fuel:p3', 'PUMP 3')}${btn('fuel:p4', 'PUMP 4')}</div></div>` +
      `<div class="pr-u pr-blank"><em>BREAKER PANEL 5 ALPHA</em><span>(차단기 — 표시만)</span></div>` +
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
  try { if (typeof arcMount === 'function') host.querySelectorAll('[data-arc-host]').forEach(arcMount); } catch (e) { _swallow(e); }   // ARC-210 자리를 곧바로 채운다(49-arc210.js)
  _panrSync(); panrRender();
}
if (PAN_ON) { panrBuild(); setInterval(() => { try { panrBuild(); panrRender(); } catch (e) { _swallow(e); } }, 500); }

// ══════════════════════════════════════════════════════
// 오버헤드(UPPER · 사진) — 왼쪽 조명 · 객실 스위치 / 가운데 엔진 전기 제어반(DECU) · 화재 SHUT/FAIL · 제어 사분면 / 오른쪽 유압 · 혼 · 피토 · 와이퍼 …
//   엔진 전기 제어반 — 판독창 둘(회전 셀렉터 MEM · FAULT · PRMTR · PWR CHK) · 거버너 AUTO/MANU(빨간 덮개) · NR 365 OFF/ON ·
//                      시동 셀렉터 OFF · IDLE(N1 68%) · FLT(자동 시동 → 정격) · 훈련 셀렉터 TNG1 · FLT · TNG2
//   흰수리 엔진 계통(17-upper.js 의 pcd · trng · fuel · fire 스위치 상태 → 14-simmode.js simEngApply · 36-kuhsys.js 시동 순서)에 그대로 잇는다:
//     시동 셀렉터 → pcd(OFF · IDLE · FLY) · TNG1/2 → trng1/2(TRNG) · 연료 차단 코크 → fuel(OPEN/CLOSE) · SHUT → fire(ARM)
//   NR 365 ON — 거버너 NR(03-pfd.js NR_GOV) 104.3%(365rpm) · RPM.365 등 · VNE 135kt(14-simmode.js simVne)
//   ANTI COL · POS LTS — 3D 외부 등화(15-heli3d.js extLightState 가 읽는 acolMode · posMode)
// ══════════════════════════════════════════════════════
const PANO_SEL = ['MEM', 'FAULT', 'PRMTR', 'PWR CHK'];
const _povSet = (id, v) => { try { if (typeof ovhdGet === 'function' && ovhdGet(id) !== v && typeof ovhdSet === 'function') ovhdSet(id, v); } catch (e) { _swallow(e); } };
// 오버헤드 상태 → 흰수리 엔진 계통 · 등화
function panoApply() {
  [1, 2].forEach(n => {
    _povSet('pcd' + n, { OFF: 'OFF', IDLE: 'IDLE', FLT: 'FLY' }[pano.start[n]] || 'FLY');
    _povSet('fire' + n, pano.shut[n] ? 'ARM' : 'UNARMED');
    _povSet('fuel' + n, (pano.cock || {})[n] === 'SHUT' ? 'CLOSE' : 'OPEN');
    _povSet('trng' + n, pano.tng === 'TNG' + n ? 'TRNG' : 'NORM');
  });
  _povSet('acolMode', pano.sw.antiCol === 'ON' ? 'BRT' : 'OFF');
  _povSet('posMode', pano.sw.posLts === 'ON' ? 'STEADY' : 'OFF');
  _povSet('wiper', pano.sw.wipers === 'ON' ? 'LOW' : 'OFF');
  try { if (typeof NR_GOV !== 'undefined') NR_GOV = pano.nr365 ? 365 / _PP.nr100 * 100 : 100; } catch (e) { _swallow(e); }
}
// 처음 — 흰수리 스위치에 남은 엔진 상태를 셀렉터로 옮긴다(저장된 상태와 엇갈리지 않게)
function panoSyncIn() {
  const g = id => { try { return typeof ovhdGet === 'function' ? ovhdGet(id) : undefined; } catch (e) { return undefined; } };
  if (!pano.cock) pano.cock = { 1: 'OPEN', 2: 'OPEN' };
  [1, 2].forEach(n => { const p = g('pcd' + n); if (p) pano.start[n] = p === 'OFF' ? 'OFF' : p === 'IDLE' ? 'IDLE' : 'FLT'; });
}
// 엔진이 멎었나(FLT 인데 NG 50% 아래 · 자동 시동 중은 빼고)
function panEngFail(n, e) {
  if (!e) { try { e = engParams()['e' + n]; } catch (er) { return false; } }
  let starting = false; try { starting = ['CRANK', 'IGN', 'MOTOR'].includes(fadec.e[n].ph); } catch (er) { _swallow(er); }   // 자동 시동 중(36-kuhsys.js FADEC)
  return pano.start[n] === 'FLT' && e.ng < 50 && !starting;
}
// 판독창 — 회전 셀렉터대로(엔진 1 · 엔진 2)
function panoReadout(n) {
  let ep = null; try { ep = engParams(); } catch (e) { _swallow(e); }
  const e = ep ? ep['e' + n] : { ng: 0, tq: 0, tgt: 0 };
  const failed = panEngFail(n, e);
  if (pano.sel === 'PRMTR') return e.ng > 0 ? `${n === 1 ? 'Y' : 'Y'} ${e.ng.toFixed(1)}` : 'Y  0.0';
  if (pano.sel === 'PWR CHK') { const m = (PAN_LIM.t4Cont - e.tgt) / 10; return e.ng > 50 ? `P ${m >= 0 ? '+' : '-'}${Math.abs(m).toFixed(1)}` : 'P ---'; }
  if (pano.sel === 'FAULT') return pano.gov[n] === 'MANU' ? 'F MANU' : failed ? 'F FAIL' : 'F NONE';
  return 'M  000';                                                  // MEM — 기록된 한계 넘음 없음
}
function panoAct(a) {
  const [k, x, y] = a.split(':');
  if (k === 'start') pano.start[x] = y;
  else if (k === 'tng') pano.tng = x;
  else if (k === 'gov') pano.gov[x] = pano.gov[x] === 'AUTO' ? 'MANU' : 'AUTO';
  else if (k === 'nr365') { pano.nr365 = !pano.nr365; try { uiToast(pano.nr365 ? 'NR 365 ON — 365rpm(이착륙 · 갑판) · VNE 135kt' : 'NR 365 OFF — 가변 NR(345~360rpm)', '', 2000); } catch (e) { _swallow(e); } }
  else if (k === 'sel') pano.sel = PANO_SEL[(PANO_SEL.indexOf(pano.sel) + (+x || 1) + PANO_SEL.length) % PANO_SEL.length];
  else if (k === 'shut') pano.shut[x] = !pano.shut[x];
  else if (k === 'cock') { if (!pano.cock) pano.cock = { 1: 'OPEN', 2: 'OPEN' }; pano.cock[x] = pano.cock[x] === 'SHUT' ? 'OPEN' : 'SHUT'; }
  else if (k === 'sw') pano.sw[x] = y || (pano.sw[x] === 'ON' ? 'OFF' : pano.sw[x] === 'OFF' ? 'ON' : pano.sw[x] === 'NORM' ? 'CUT' : 'NORM');
  else if (k === 'lt') pano.lt[x] = Math.max(0, Math.min(10, pano.lt[x] + (+y || 0)));
  if (k === 'sw' && x === 'rotBrk' && pano.sw.rotBrk === 'ON') { try { if ((engParams().nr || 0) > 49) uiToast('ROTOR BRAKE — NR 170rpm(49%) 넘어서는 걸지 않습니다', 'warn', 2500); } catch (e) { _swallow(e); } }
  _panoSave(); panoApply(); panoRender();
}
function panoRender() {
  const host = document.getElementById('panovhd'); if (!host || !host.dataset.built) return;
  const set = (id, t) => { const e = host.querySelector(`[data-pv="${id}"]`); if (e && e.textContent !== t) e.textContent = t; };
  set('ro1', panoReadout(1)); set('ro2', panoReadout(2)); set('sel', pano.sel);
  let ep = null; try { ep = engParams(); } catch (e) { _swallow(e); }
  host.querySelectorAll('[data-po]').forEach(b => {
    const [k, x, y] = b.dataset.po.split(':');
    let on = false, txt = null;
    if (k === 'start') on = pano.start[x] === y;
    else if (k === 'tng') on = pano.tng === x;
    else if (k === 'gov') { on = pano.gov[x] === 'MANU'; txt = pano.gov[x]; }
    else if (k === 'nr365') { on = pano.nr365; txt = pano.nr365 ? 'ON' : 'OFF'; }
    else if (k === 'shut') on = pano.shut[x] || pano.fireTest;
    else if (k === 'fail') on = pano.fireTest || panEngFail(+x, ep ? ep['e' + x] : null);
    else if (k === 'cock') { on = (pano.cock || {})[x] === 'SHUT'; txt = on ? 'SHUT' : 'OPEN'; }
    else if (k === 'sw') { const v = pano.sw[x]; on = y ? v === y : (v === 'ON' || v === 'CUT'); if (!y) txt = v; }
    else if (k === 'lt') { const e = host.querySelector(`[data-pv="lt-${x}"]`); if (e) e.textContent = String(pano.lt[x]); }
    b.classList.toggle('on', !!on);
    if (txt !== null) { const s = b.querySelector('b'); if (s && s.textContent !== txt) s.textContent = txt; }
  });
}
function panoBuild() {
  const host = document.getElementById('panovhd'); if (!host || host.dataset.built) return;
  host.dataset.built = '1';
  const tg = (key, label, title = '') => `<button class="po-tg" data-po="sw:${key}" title="${title}"><span>${label}</span><b></b></button>`;
  const lt = (key, label) => `<div class="po-lt"><button data-po="lt:${key}:-1">−</button><div><span>${label}</span><b data-pv="lt-${key}"></b></div><button data-po="lt:${key}:1">+</button></div>`;
  const sel3 = (n) => `<div class="po-start"><em>ENG ${n}</em>${['OFF', 'IDLE', 'FLT'].map(p => `<button data-po="start:${n}:${p}">${p}</button>`).join('')}</div>`;
  host.innerHTML =
    `<div class="po-sec po-left"><em class="po-h">LIGHTING</em><div class="po-row">${lt('cplt', 'PNL CPLT')}${lt('ohead', 'O/HEAD CONSOLE')}${lt('plt', 'PNL PLT')}</div>` +
      `<div class="po-grid">${tg('sandFlt', 'SAND FLT')}${tg('cabLt', 'CAB LT')}${tg('notices', 'NOTICES')}${tg('airCond', 'AIR COND')}${tg('cabFan', 'CAB FAN')}${tg('cabFan2', 'CAB FAN')}` +
      `${tg('antiCol', 'ANTI COL', '충돌방지등 — 3D 외부 등화')}${tg('posLts', 'POS LTS', '위치표시등 — 3D 외부 등화')}${tg('ice', 'ICE')}${tg('demist', 'DEMISTING')}${tg('hotAir', 'HOT AIR')}</div></div>` +
    `<div class="po-sec po-ctr"><em class="po-h">ENGINE ELECTRIC CONTROLS</em>` +
      `<div class="po-row"><div class="po-ro" data-pv="ro1"></div><div class="po-ro" data-pv="ro2"></div></div>` +
      `<div class="po-row po-mid"><button class="po-guard" data-po="gov:1" title="거버너 — AUTO(정상) · MANU(컴퓨터 고장 때 · 빨간 덮개)"><span>GOV 1</span><b></b></button>` +
        `<div class="po-rot"><button data-po="sel:-1">◀</button><div><span>MEM · FAULT · PRMTR · PWR CHK</span><b data-pv="sel"></b></div><button data-po="sel:1">▶</button></div>` +
        `<button class="po-tg" data-po="nr365" title="NR 365 — ON: 365rpm(이착륙 · 갑판) · OFF: 가변 NR 345~360rpm"><span>RPM 365</span><b></b></button>` +
        `<button class="po-guard" data-po="gov:2"><span>GOV 2</span><b></b></button></div>` +
      `<div class="po-row po-mid">${sel3(1)}<div class="po-tng"><em>TNG</em>${['TNG1', 'FLT', 'TNG2'].map(p => `<button data-po="tng:${p}">${p}</button>`).join('')}</div>${sel3(2)}</div>` +
      `<div class="po-row po-fire">${[1, 2].map(n => `<div><em>ENG ${n}</em><button class="po-shut" data-po="shut:${n}" title="SHUT — 연료 차단 · 소화 준비">SHUT</button><button class="po-fail" data-po="fail:${n}">FAIL</button></div>`).join('')}` +
        `<button class="po-tg" data-pfire="1" title="FIRE TEST — 누르는 동안 SHUT · FAIL 등"><span>FIRE TEST</span><b>PUSH</b></button></div>` +
      `<em class="po-h">CONTROL QUADRANT</em><div class="po-row">` +
        `<button class="po-tg" data-po="cock:1" title="엔진 1 연료 차단 코크"><span>ENG 1 FUEL</span><b></b></button>` +
        `<button class="po-tg" data-po="sw:rotBrk" title="로터 브레이크 레버 — 170rpm 아래에서만"><span>ROTOR BRAKE</span><b></b></button>` +
        `<button class="po-tg" data-po="cock:2" title="엔진 2 연료 차단 코크"><span>ENG 2 FUEL</span><b></b></button></div></div>` +
    `<div class="po-sec po-right"><em class="po-h">SYSTEMS</em><div class="po-grid">${tg('hydIso', 'HYD ISOLATE', 'NORM · CUT(2번 계통)')}${tg('horn', 'HORN', 'OFF 면 HORN 주의등')}${tg('winch', 'WINCH')}${tg('cargo', 'CARGO')}` +
      `${tg('pitot1', 'PITOT 1')}${tg('pitot2', 'PITOT 2')}${tg('pitot3', 'PITOT 3')}${tg('wipers', 'WIPERS')}${tg('baran', 'BARAN')}${tg('atc', 'ATC')}${tg('msHtr', 'M/S HTR')}${tg('wsIce', 'W/S ANTI ICE')}</div></div>`;
  host.addEventListener('click', e => { const b = e.target.closest('[data-po]'); if (!b) return; e.stopPropagation(); const a = b.dataset.po; if (a.startsWith('fail:')) return; panoAct(a); });
  const ft = host.querySelector('[data-pfire]');
  if (ft) { ft.addEventListener('pointerdown', e => { e.preventDefault(); pano.fireTest = true; panoRender(); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => ft.addEventListener(ev, () => { if (pano.fireTest) { pano.fireTest = false; panoRender(); } })); }
  panoRender();
}
if (PAN_ON) {
  panoSyncIn(); panoApply();
  window.EXTRA_WRAPS = Object.assign(window.EXTRA_WRAPS || {}, { povhd: 'povhd-wrap' });
  const R = document.getElementById('right-panel');
  if (R && !document.getElementById('povhd-wrap')) {
    const d = document.createElement('div'); d.id = 'povhd-wrap'; d.className = 'page-content page-hidden povhd-wrap';
    d.innerHTML = '<div id="panovhd"></div>'; R.appendChild(d);
  }
  [['left-tabs', 'left'], ['mid-tabs', 'mid'], ['page-tabs', 'right'], ['bot-tabs', 'bot']].forEach(([id, side]) => {
    const row = document.getElementById(id); if (!row || row.querySelector('.page-tab[data-sel="povhd"]')) return;
    const b = document.createElement('button'); b.className = 'page-tab'; b.dataset.sel = 'povhd'; b.dataset.short = 'UPR';
    b.dataset.act = 'selectPanel'; b.dataset.arg = JSON.stringify([side, 'povhd']); b.textContent = 'UPPER'; b.title = '팬더 오버헤드 — 엔진 전기 제어반 · 조명 · 계통 스위치';
    row.insertBefore(b, row.querySelector('.tab-act') || null);
  });
  try { if (typeof SIMPLE_SCREENS !== 'undefined' && !SIMPLE_SCREENS.some(x => x[0] === 'povhd')) SIMPLE_SCREENS.push(['povhd', 'UPPER']); } catch (e) { _swallow(e); }
  try { if (typeof applyPanels === 'function') applyPanels(); } catch (e) { _swallow(e); }
  panoBuild();
  setInterval(() => { try { panoBuild(); panoRender(); } catch (e) { _swallow(e); } }, 500);
}

// ══════════════════════════════════════════════════════
// 조종간(창 탭 CONTROL · 35-kuhgrip.js gripPanelRender 가 부른다) — 사진 · 교범 19.2.4
//   사이클릭: 1 외부 하중 투하 · 2 AP 끊기 · 3 AP BEEP TRIM(4방향) · 4 인공 감각 해제(TRIM REL) · 5 커플러 해제(CPL REL) · 6 무전 PTT(빨간 방아쇠) · 7 속도 유지(IAS)
//   컬렉티브: FLOAT(빨간 단추 — 비상 플로트 · 콘솔 EMER FLOAT ARMED 일 때) · COLL REL · OEI HI-LO · OEI CONT
//   단추는 흰수리 손잡이와 같은 동작(kgPress — 35-kuhgrip.js)으로 이어진다
// ══════════════════════════════════════════════════════
function panGripHtml() {
  const hot = k => { try { return _kgOnK(k); } catch (e) { return false; } };
  const btn = (k, cx, cy, r, fill, lab, lx, ly, anchor = 'middle') => `<g data-kg="${k}" style="cursor:pointer"><circle cx="${cx}" cy="${cy}" r="${r}" fill="${hot(k) ? '#7dff3a' : fill}" stroke="#000" stroke-width="1.5"/></g>` +
    (lab ? `<text x="${lx}" y="${ly}" font-size="8" font-family="Arial" font-weight="bold" fill="#dfe3e6" text-anchor="${anchor}">${lab}</text>` : '');
  const beep = (k, pts) => `<polygon data-kg="${k}" points="${pts}" fill="${hot(k) ? '#7dff3a' : '#cfd4d9'}" style="cursor:pointer"/>`;
  let oei = ''; try { if (typeof simEng !== 'undefined' && simEng === 1) oei = `OEI ${simOeiMode}${typeof simOeiInfo === 'function' && (simOeiInfo() || {}).cont ? ' CONT' : ''}`; } catch (e) { _swallow(e); }
  let fl = ''; try { fl = panr.float === 'ARMED' ? (panr.floatInfl ? 'FLOATS INFLATED' : 'FLOAT ARMED') : 'FLOAT OFF'; } catch (e) { _swallow(e); }
  const coll = `<svg viewBox="0 0 220 300" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block">
    <path d="M150 150 C190 160 210 200 214 300 H176 C172 220 160 196 130 186 Z" fill="#2a2d31" stroke="#000"/>
    <path d="M20 40 L130 18 L176 60 L170 150 L120 196 L52 186 L14 120 Z" fill="#33373b" stroke="#000" stroke-width="2"/>
    <text x="100" y="12" font-size="10" font-family="Arial" font-weight="bold" fill="#b9c0c6" text-anchor="middle">COLLECTIVE</text>
    ${btn('float', 70, 160, 13, '#e0505a', 'FLOAT', 70, 186)}
    ${btn('collRel', 150, 120, 9, '#15171a', 'COLL REL', 150, 140)}
    ${btn('oei', 60, 70, 11, '#15171a', 'OEI HI-LO', 60, 94)}
    ${btn('oeiCont', 120, 60, 11, '#15171a', 'OEI CONT', 120, 84)}
    <text x="110" y="236" font-size="10" font-family="Arial" font-weight="bold" fill="${oei ? '#ffd23a' : '#7d858c'}" text-anchor="middle">${oei || 'AEO'}</text>
    <text x="110" y="252" font-size="10" font-family="Arial" font-weight="bold" fill="${/INFL|ARMED/.test(fl) ? '#ffb000' : '#7d858c'}" text-anchor="middle">${fl}</text></svg>`;
  const cyc = `<svg viewBox="0 0 220 300" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block">
    <path d="M70 110 C62 160 70 200 92 230 C110 256 114 280 108 300 H150 C156 280 150 246 140 220 C128 190 134 150 150 104 Z" fill="#2a2d31" stroke="#000"/>
    <path d="M40 20 H170 Q186 20 186 36 L180 104 Q176 120 160 120 H58 Q42 120 40 104 Z" fill="#33373b" stroke="#000" stroke-width="2"/>
    <text x="112" y="14" font-size="10" font-family="Arial" font-weight="bold" fill="#b9c0c6" text-anchor="middle">CYCLIC</text>
    ${btn('jett', 58, 40, 8, '#c41f1f', '1 JETT', 58, 60)}
    ${btn('apCut', 166, 40, 8, '#15171a', '2 AP CUT', 166, 60)}
    <circle cx="112" cy="62" r="20" fill="#15171a" stroke="#000"/>${beep('beepF', '112,44 106,54 118,54')}${beep('beepA', '112,80 106,70 118,70')}${beep('beepL', '94,62 104,56 104,68')}${beep('beepR', '130,62 120,56 120,68')}
    <text x="112" y="96" font-size="8" font-family="Arial" font-weight="bold" fill="#dfe3e6" text-anchor="middle">3 BEEP TRIM</text>
    ${btn('ftr', 150, 100, 8, '#15171a', '4 TRIM REL', 172, 116, 'start')}
    ${btn('apDis', 100, 160, 9, '#15171a', '5 CPL REL', 80, 182, 'end')}
    <g data-kg="ptt" style="cursor:pointer"><path d="M56 128 L74 124 L74 150 L60 150 Z" fill="${hot('ptt') ? '#7dff3a' : '#d8323c'}" stroke="#000"/></g>
    <text x="50" y="164" font-size="8" font-family="Arial" font-weight="bold" fill="#dfe3e6" text-anchor="end">6 PTT</text>
    ${btn('spdHold', 112, 210, 8, '#15171a', '7 SPEED HOLD', 132, 214, 'start')}
    <text x="112" y="290" font-size="9" font-family="Arial" fill="${typeof iasModeOn === 'function' && iasModeOn() ? '#3cff6a' : '#7d858c'}" text-anchor="middle">IAS ${typeof iasModeOn === 'function' && iasModeOn() ? 'HOLD' : 'OFF'}</text></svg>`;
  return `<div class="grip-row"><div class="grip-cell"><div class="grip-t">COLLECTIVE (AS565)</div><div>${coll}</div></div><div class="grip-cell"><div class="grip-t">CYCLIC (AS565)</div><div>${cyc}</div></div></div>`;
}
// 손잡이 단추 중 팬더에만 있는 것(35-kuhgrip.js kgPress 가 먼저 묻는다) — 처리했으면 true
function panGripPress(k) {
  if (k === 'jett') { try { uiToast('EXT LOAD JETTISON — 화물 고리(외부 하중) 투하', 'warn', 2200); if (typeof fdrNote === 'function') fdrNote('외부 하중 투하'); } catch (e) { _swallow(e); } return true; }
  if (k === 'spdHold') { try { simIasToggle(); uiToast(`SPEED HOLD ${iasModeOn() ? 'ON' : 'OFF'}`, '', 1500); } catch (e) { try { uiToast('속도 유지는 SIM 모드에서 씁니다', 'warn', 1800); } catch (er) { _swallow(er); } } return true; }
  if (k === 'oeiCont') {
    try { if (typeof simEng === 'undefined' || simEng !== 1) uiToast('OEI 연속 정격은 한 엔진 상황(OEI)에서만 씁니다', 'warn', 2200); else { simOeiT = simOeiLim(); uiToast('OEI CONT — 연속 정격', '', 2000); } } catch (e) { _swallow(e); }
    return true;
  }
  if (k === 'float') {
    try {
      if (panr.float !== 'ARMED') uiToast('FLOAT — 콘솔 EMER FLOAT 가 ARMED 일 때만 부풀린다', 'warn', 2200);
      else { panr.floatInfl = true; _panrSave(); uiToast('EMERGENCY FLOATS INFLATED — 비상 플로트 팽창', 'warn', 2500); }
    } catch (e) { _swallow(e); }
    return true;
  }
  if (k === 'collRel') { try { uiToast('COLL REL — 컬렉티브 마찰 · 트림 풀림(누르는 동안)', '', 1500); } catch (e) { _swallow(e); } return true; }
  return false;
}
