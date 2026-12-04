'use strict';
// ══════════════════════════════════════════════════════
// Ka-32C(해양경찰) 계기판 — 사진(시뮬레이터 조종석) 배치대로 한 장(KA_W × KA_H)
//   왼쪽(기장)   1열 속도계(km/h · US-350) · 전파고도계(m · RV) · DISS 호버 지시계(청록 · 앞뒤 · 좌우 지상속도 km/h)
//                2열 자세계(AGB · 네모 테) · HSI(PNP · 코스 바늘 · 편차)
//                3열 승강계(m/s · VR-30) · 기압고도계(m · VD-10 바늘 둘) · 예비 자세계
//                4열 주로터 회전계(NR %) · 엔진 회전계 둘(NG 1 · 2 %) · 배기 온도 둘(T4 1 · 2 °C)
//   가운데      EFIS PFD(흰수리 PFD 를 그대로 — 속도 · 고도 테이프 · 자세 · HSI · FMA) · 위 주의등 넷 · 엔진 막대 화면 둘(EDU)
//                아래 작은 계기 줄(유압 · MGB · 연료 압력) · 연료량(kg)
//   오른쪽(부조종사) 속도계 · 승강계 · DISS / 자세계 · HSI / 고도계 · 전파고도계 · 시계
//   비행 모델 · 엔진 · AFCS · 항법은 흰수리 것(갈래 없음 — 00-aircraft.js) · 판은 그림만 — 가운데 판(EFIS · EDU · 작은 계기 · 연료)을 누르면
//   그 판을 칸 가득 확대(kaZoom · 다시 누르면 닫는다 — PFD 창 · 조종석 계기판 · 팝아웃 모두)
//   03-pfd.js drawPFD 가 KA-32 면 ka32Draw 로 넘긴다 · 3D 겹친 계기(계기 ON)는 ka32OverlayDraw · 조종석(15b)은 ka32DrawTo
// ══════════════════════════════════════════════════════
// 기종 전용 꾸밈(00-style-c.js appStyleAdd) — KA-32 센터 콘솔(62b-ka32con.js) · 이 기종일 때만 붙는다(CSS 안에 역따옴표 · 역빗금 · '$'+'{' 금지)
try { if (typeof appStyleAdd === 'function') appStyleAdd('ka32', String.raw`#kacon { display: block; position: relative; height: 100%; background: #2c3237; overflow: hidden; }
#kacon .kc-svg { display: block; width: 100%; height: 100%; user-select: none; -webkit-user-select: none; touch-action: none; }
#kacon .kc-hit { cursor: pointer; }
#kacon .kc-lbl { fill-opacity: var(--kc-lit, 0.7); }
#kacon .kc-test .kc-lbl, #kacon .kc-svg.kc-test .kc-lbl { fill-opacity: 1; }
#kacon .kc-flash { fill: #5a6a74 !important; }
#kacon .kc-sel { stroke: #4dff7a; stroke-width: 3; }
#kacon:not(.kc-zoom) .kc-svg { cursor: zoom-in; }
#kacon .kc-back { display: none; position: absolute; left: 8px; top: 8px; z-index: 3; min-height: 44px; padding: 0 16px; background: rgba(12,12,14,.88); border: 1.5px solid var(--c-accent); border-radius: var(--r-md, 8px); color: #e8f7ff; font: bold 15px var(--f-ui); cursor: pointer; box-shadow: 0 2px 10px rgba(0,0,0,.6); }
#kacon.kc-zoom .kc-back { display: block; }
`); } catch (e) { _swallow(e); }
const KA_W = 1400, KA_H = 600;
const KA_COL = { panel: '#1c1f22', edge: '#3c4248', label: '#c9ced3', beige: '#b9b2a2', lcd: '#04120a', bar: '#2fe05a', amber: '#ffb000', red: '#ff3a2a' };
const _kn = (f, d) => { try { const v = f(); return Number.isFinite(v) ? v : d; } catch (e) { return d; } };
let ka32PfdInner = false;   // 가운데 EFIS 를 그리는 동안(03-pfd.js 가 흰수리 PFD 로 그리게)
let _kaPfdOff = null;
let kaZoom = false;         // 가운데 판 확대(누르면 켜고 · 다시 누르면 닫는다)

// ── 값 ──
function ka32Vals() {
  let ep = null; try { ep = engParams(); } catch (e) { _swallow(e); }
  const e1 = ep ? ep.e1 : { tq: 0, ng: 0, tgt: 0, np: 0 }, e2 = ep ? ep.e2 : e1, nr = ep ? ep.nr : 0;
  const v = (typeof b206Vals === 'function') ? b206Vals() : {};
  const P = (typeof TUNE !== 'undefined' && TUNE.ka32Perf) || { fuelKg: 2500 };
  const frac = _kn(() => Math.max(0, Math.min(1, (fuelLeft() + fuelRight()) / FUEL_MAX)), 0.7);
  const run1 = e1.ng > 50, run2 = e2.ng > 50;
  let ap = { apOff: false, fail: false }; try { if (typeof afcsAxes === 'function') ap = afcsAxes(); } catch (e) { _swallow(e); }
  // DISS — 지상속도를 기체 축(앞 · 오른쪽)으로 나눈다(바람이 있으면 기수와 항적이 다르다)
  const gs = _kn(() => (Number.isFinite(S.gs) ? S.gs : S.spd), 0), drift = _kn(() => (Number.isFinite(S.trk) ? normAS(S.trk - S.hdg) : 0), 0);
  return Object.assign({}, v, {
    e1, e2, nr, run1, run2, apOff: !!(ap.apOff || ap.fail),
    fuelKg: frac * (P.fuelKg || 2500),
    ra: _kn(() => radarAltFt(), v.alt || 0),
    fwd: gs * Math.cos(drift * Math.PI / 180), lat: gs * Math.sin(drift * Math.PI / 180),
    t4: [e1, e2].map(e => e.ng > 0 ? (e.tgt || 0) : 20),
    oilP: [e1, e2].map(e => e.ng > 0 ? 2.0 + e.ng * 0.022 : 0), oilT: [e1, e2].map(e => e.ng > 0 ? 50 + e.tq * 0.5 : 15),
    mgbP: nr > 20 ? Math.min(4.2, 1.2 + nr * 0.028) : nr * 0.05, mgbT: 40 + Math.max(e1.tq, e2.tq) * 0.5,
    hydP: [nr > 30 ? 65 + Math.min(10, nr * 0.05) : nr * 2, nr > 30 ? 64 + Math.min(10, nr * 0.05) : nr * 2],
    fuelP: [run1 ? 1.2 : 0, run2 ? 1.2 : 0],
  });
}

// ── 그리기 도우미 ──
function _kaText(g, s, x, y, size, col = KA_COL.label, align = 'center') { _b206Text(g, s, x, y, size, col, true, align); }
function _kaPlate(g, x, y, w, h) {
  g.save(); g.fillStyle = KA_COL.panel; g.strokeStyle = KA_COL.edge; g.lineWidth = 3;
  g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, 14) : g.rect(x, y, w, h); g.fill(); g.stroke();
  g.fillStyle = '#4a5056'; for (const [sx, sy] of [[x + 12, y + 12], [x + w - 12, y + 12], [x + 12, y + h - 12], [x + w - 12, y + h - 12]]) { g.beginPath(); g.arc(sx, sy, 3.5, 0, 7); g.fill(); }
  g.restore();
}
// 네모 테(자세계 · HSI — 사진의 회색/베이지 테)
function _kaFrame(g, cx, cy, R, col) {
  g.save(); g.fillStyle = col; g.strokeStyle = '#111'; g.lineWidth = 2;
  g.beginPath(); g.roundRect ? g.roundRect(cx - R * 1.18, cy - R * 1.18, R * 2.36, R * 2.36, R * 0.16) : g.rect(cx - R * 1.18, cy - R * 1.18, R * 2.36, R * 2.36); g.fill(); g.stroke();
  g.fillStyle = '#2b2b2b'; for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.arc(cx + dx * R * 1.04, cy + dy * R * 1.04, R * 0.05, 0, 7); g.fill(); }
  g.restore();
}
// 속도계(km/h · US-350) — 0~350, 숫자는 ×10
function kaAsi(g, cx, cy, R, iasKt) {
  b206RoundGauge(g, cx, cy, R, { lo: 0, hi: 350, a0: -150, a1: 150, maj: 50, min: 10, fs: R * 0.2, lab: q => q > 0 ? String(q / 10) : null,
    bands: [[50, 230, B206_COL.green]], redline: [260], title: ['KM/H'], ty: 0.34, val: _cl(iasKt * 1.852, 0, 360) });
}
// 승강계(m/s · VR-30) — 0 이 9시, 오름이 위(시계 방향). 10m/s 까지 넓게 · 그 위는 좁게
const _kaVsA = vms => { const a = Math.abs(vms), d = a <= 10 ? a * 9 : 90 + Math.min(20, a - 10) * 4; return -90 + Math.sign(vms) * Math.min(170, d); };
function kaVsi(g, cx, cy, R, vsFpm) {
  _gFace(g, cx, cy, R, 'KAVS', h => {
    _b206Case(h, cx, cy, R);
    for (const s of [1, -1]) {
      for (let q = 0; q <= 30; q += q < 10 ? 1 : 5) { const big = q % 5 === 0; _b206Radial(h, cx, cy, R * (big ? 0.72 : 0.80), R * 0.90, _kaVsA(s * q), B206_COL.mark, big ? 2.4 : 1.2); }
      for (const q of [5, 10, 20, 30]) { const [x, y] = _pt(cx, cy, R * 0.58, _kaVsA(s * q)); _b206Text(h, String(q), x, y, R * 0.17); }
    }
    _b206Text(h, '0', cx - R * 0.58, cy, R * 0.17);
    _b206Text(h, '↑', cx - R * 0.1, cy - R * 0.36, R * 0.16); _b206Text(h, '↓', cx - R * 0.1, cy + R * 0.36, R * 0.16);
    _b206Text(h, 'm/s', cx + R * 0.22, cy + R * 0.02, R * 0.13);
  });
  _b206Needle(g, cx, cy, R * 0.84, _kaVsA(_cl(vsFpm * 0.00508, -35, 35)), R * 0.065);
  _b206Hub(g, cx, cy, R * 0.08);
}
// 기압고도계(m · VD-10) — 긴 바늘 1,000m 한 바퀴 · 짧은 바늘 10,000m 한 바퀴 · 기압 창(hPa)
function kaAlt(g, cx, cy, R, altFt, baroInHg) {
  _gFace(g, cx, cy, R, 'KAALT', h => {
    _b206Case(h, cx, cy, R);
    for (let q = 0; q < 50; q++) { const big = q % 5 === 0; _b206Radial(h, cx, cy, R * (big ? 0.72 : 0.82), R * 0.90, q * 7.2, B206_COL.mark, big ? 2.4 : 1.1); }
    for (let q = 0; q < 10; q++) { const [x, y] = _pt(cx, cy, R * 0.58, q * 36); _b206Text(h, String(q), x, y, R * 0.19); }
    _b206Text(h, 'M', cx, cy - R * 0.3, R * 0.13);
  });
  const m = Math.max(0, altFt * 0.3048);
  const hpa = Math.round(_kn(() => baroInHg * 33.8639, 1013));
  g.save(); g.fillStyle = '#000'; g.fillRect(cx - R * 0.26, cy + R * 0.22, R * 0.52, R * 0.2); g.restore();
  _b206Text(g, String(hpa), cx, cy + R * 0.32, R * 0.15, '#fff');
  _b206Needle(g, cx, cy, R * 0.56, (m % 10000) / 10000 * 360, R * 0.09);
  _b206Needle(g, cx, cy, R * 0.86, (m % 1000) / 1000 * 360, R * 0.055);
  _b206Hub(g, cx, cy, R * 0.08);
}
// 전파고도계(m) — 0~750m 를 제곱근 눈금으로(낮을수록 넓게) · 750m 넘으면 바늘이 끝에 멎고 깃발
const _kaRaA = m => -150 + Math.sqrt(_cl(m, 0, 750) / 750) * 300;
function kaRalt(g, cx, cy, R, raFt) {
  _gFace(g, cx, cy, R, 'KARA', h => {
    _b206Case(h, cx, cy, R);
    _b206Arc(h, cx, cy, R * 0.86, _kaRaA(0), _kaRaA(10), B206_COL.yellow, R * 0.08);
    for (const q of [0, 5, 10, 20, 30, 40, 50, 100, 150, 200, 300, 400, 500, 600, 750]) _b206Radial(h, cx, cy, R * 0.74, R * 0.90, _kaRaA(q), B206_COL.mark, 2);
    for (const q of [0, 10, 20, 50, 100, 200, 300, 500, 750]) { const [x, y] = _pt(cx, cy, R * 0.56, _kaRaA(q)); _b206Text(h, String(q), x, y, R * (q >= 100 ? 0.13 : 0.16)); }
    _b206Text(h, 'RV  m', cx, cy + R * 0.36, R * 0.13);
  });
  const m = raFt * 0.3048;
  if (m > 750) { g.save(); g.fillStyle = '#e8231c'; g.fillRect(cx - R * 0.2, cy - R * 0.42, R * 0.4, R * 0.16); g.restore(); _b206Text(g, 'OFF', cx, cy - R * 0.34, R * 0.11, '#fff'); }
  _b206Needle(g, cx, cy, R * 0.84, _kaRaA(m), R * 0.065);
  _b206Hub(g, cx, cy, R * 0.08);
}
// DISS 호버 지시계(청록) — 세로 바늘 = 좌우 지상속도 · 가로 바늘 = 앞뒤 지상속도(km/h · 눈금 ±40) · 가운데 네모가 제자리
function kaDiss(g, cx, cy, R, fwdKt, latKt) {
  _gFace(g, cx, cy, R, 'KADISS', h => {
    _b206Case(h, cx, cy, R);
    const gr = h.createRadialGradient(cx, cy - R * 0.2, R * 0.1, cx, cy, R * 0.94); gr.addColorStop(0, '#3fb4b0'); gr.addColorStop(1, '#14706c');
    h.fillStyle = gr; h.beginPath(); h.arc(cx, cy, R * 0.92, 0, 7); h.fill();
    h.strokeStyle = '#eafcff'; h.lineWidth = 1.2;
    for (let q = -40; q <= 40; q += 10) { const d = q / 40 * R * 0.72;
      h.beginPath(); h.moveTo(cx + d, cy - R * 0.05); h.lineTo(cx + d, cy + R * 0.05); h.moveTo(cx - R * 0.05, cy + d); h.lineTo(cx + R * 0.05, cy + d); h.stroke(); }
    h.lineWidth = 1; h.beginPath(); h.moveTo(cx - R * 0.78, cy); h.lineTo(cx + R * 0.78, cy); h.moveTo(cx, cy - R * 0.78); h.lineTo(cx, cy + R * 0.78); h.stroke();
    h.strokeRect(cx - R * 0.09, cy - R * 0.09, R * 0.18, R * 0.18);
    _b206Text(h, 'DISS  km/h', cx, cy + R * 0.66, R * 0.11, '#eafcff');
  });
  const k = R * 0.72 / 40, fx = _cl(fwdKt * 1.852, -44, 44), lx = _cl(latKt * 1.852, -44, 44);
  g.save(); g.strokeStyle = '#ffffff'; g.lineWidth = R * 0.05; g.lineCap = 'round';
  g.beginPath(); g.moveTo(cx - R * 0.6, cy - fx * k); g.lineTo(cx + R * 0.6, cy - fx * k); g.stroke();   // 앞으로 가면 가로 바늘이 위로
  g.strokeStyle = '#ffd23a'; g.beginPath(); g.moveTo(cx + lx * k, cy - R * 0.6); g.lineTo(cx + lx * k, cy + R * 0.6); g.stroke();   // 오른쪽으로 흐르면 세로 바늘이 오른쪽
  g.restore();
}
// HSI(PNP) — 방위 카드 · HDG 버그 · 코스 바늘(노랑) · 편차 막대 · TO/FR · 깃발
function kaHsi(g, cx, cy, R, v) {
  b206Dg(g, cx, cy, R, v.hdg, v.hdgBug);
  let c = null; try { c = b206Cdi(); } catch (e) { _swallow(e); }
  if (!c) return;
  g.save(); g.translate(cx, cy); g.rotate((c.crs - v.hdg) * Math.PI / 180);
  g.strokeStyle = '#ffd23a'; g.fillStyle = '#ffd23a'; g.lineWidth = R * 0.05;
  g.beginPath(); g.moveTo(0, -R * 0.82); g.lineTo(0, -R * 0.46); g.moveTo(0, R * 0.46); g.lineTo(0, R * 0.82); g.stroke();
  g.beginPath(); g.moveTo(0, -R * 0.86); g.lineTo(-R * 0.08, -R * 0.7); g.lineTo(R * 0.08, -R * 0.7); g.closePath(); g.fill();
  for (let i = -2; i <= 2; i++) if (i) { g.fillStyle = '#fff'; g.beginPath(); g.arc(i * R * 0.17, 0, R * 0.03, 0, 7); g.fill(); }
  g.strokeStyle = c.ok ? '#ffd23a' : '#777'; g.lineWidth = R * 0.05;
  const dx = (c.ok ? c.dev : 0) * R * 0.34; g.beginPath(); g.moveTo(dx, -R * 0.42); g.lineTo(dx, R * 0.42); g.stroke();
  g.restore();
  if (c.ok) _b206Text(g, c.to ? 'TO' : 'FR', cx + R * 0.36, cy + R * 0.2, R * 0.11, '#fff');
  else { g.save(); g.fillStyle = '#e8231c'; g.fillRect(cx - R * 0.5, cy - R * 0.5, R * 0.28, R * 0.14); g.restore(); _b206Text(g, 'NAV', cx - R * 0.36, cy - R * 0.43, R * 0.1, '#fff'); }
  _b206Text(g, c.src || '', cx, cy + R * 0.62, R * 0.1, '#9ad');
}
// 두 바늘 계기(1 · 2) — NG · T4
function kaTwin(g, cx, cy, R, o, vals) {
  b206RoundGauge(g, cx, cy, R, Object.assign({}, o, { val: vals[0] }));
  const map = _lin(o.lo, o.hi, o.a0 != null ? o.a0 : -135, o.a1 != null ? o.a1 : 135);
  _b206Needle(g, cx, cy, R * 0.72, map(vals[1]), R * 0.06, '#ffd23a');
  _b206Text(g, '1', cx - R * 0.3, cy + R * 0.62, R * 0.13, '#fff'); _b206Text(g, '2', cx + R * 0.3, cy + R * 0.62, R * 0.13, '#ffd23a');
  _b206Hub(g, cx, cy, R * 0.08);
}
function kaMini(g, cx, cy, R, title, lo, hi, val, green, red) {
  b206RoundGauge(g, cx, cy, R, { lo, hi, maj: (hi - lo) / 4, min: (hi - lo) / 8, fs: R * 0.26, lab: q => Math.abs(q - Math.round(q)) < 1e-6 ? String(Math.round(q)) : null,
    bands: green ? [[green[0], green[1], B206_COL.green]] : [], redline: red != null ? [red] : [], title: [title], ty: 0.42, val: _cl(val, lo, hi) });
}
function kaLamp(g, x, y, w, h, txt, on, col) {
  g.save(); g.fillStyle = on ? col : '#2a2c2e'; g.strokeStyle = '#000'; g.lineWidth = 1.5; g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); g.restore();
  _kaText(g, txt, x + w / 2, y + h / 2 + 1, Math.min(10, h * 0.55), on ? '#111' : '#777');
}
// 엔진 막대 화면(EDU) — 이름 · 값 · 막대(녹색 · 노랑 · 빨강 띠)
function kaEdu(g, x, y, w, h, title, items) {
  g.save(); g.fillStyle = '#0c0d0e'; g.fillRect(x - 6, y - 6, w + 12, h + 12); g.fillStyle = KA_COL.lcd; g.fillRect(x, y, w, h);
  g.strokeStyle = '#3a4046'; g.lineWidth = 2; g.strokeRect(x - 6, y - 6, w + 12, h + 12); g.restore();
  _kaText(g, title, x + w / 2, y + 10, 9, '#9fd');
  const n = items.length, cw = w / n, top = y + 34, bh = h - 62;
  items.forEach((it, i) => {
    const bx = x + i * cw + cw * 0.3, bw = cw * 0.4, f = _cl((it.v - it.lo) / (it.hi - it.lo), 0, 1);
    const col = it.red != null && it.v >= it.red ? KA_COL.red : it.amber != null && it.v >= it.amber ? KA_COL.amber : KA_COL.bar;
    g.save(); g.strokeStyle = '#3d5a46'; g.lineWidth = 1; g.strokeRect(bx, top, bw, bh);
    g.fillStyle = col; g.fillRect(bx + 1, top + bh * (1 - f), bw - 2, bh * f);
    if (it.red != null) { const ry = top + bh * (1 - (it.red - it.lo) / (it.hi - it.lo)); g.strokeStyle = KA_COL.red; g.lineWidth = 2; g.beginPath(); g.moveTo(bx - 3, ry); g.lineTo(bx + bw + 3, ry); g.stroke(); }
    g.restore();
    _kaText(g, it.n, x + i * cw + cw / 2, y + 24, 8.5, '#dff');
    _kaText(g, it.t, x + i * cw + cw / 2, y + h - 14, 9, col);
  });
}

// ── 판 한 장 ──
const KA_SIDE_L = { x: 6, y: 6, w: 536, h: 470 }, KA_CTR = { x: 548, y: 6, w: 384, h: 588 }, KA_SIDE_R = { x: 938, y: 6, w: 456, h: 470 };
const KA_EFIS = { x: 566, y: 30, w: 196, h: 318 };
function ka32Draw(g, x, y, w, h, noZoom) {
  if (!(w > 40 && h > 40)) return;
  const v = ka32Vals(), zm = kaZoom && !noZoom;
  g.save();
  g.fillStyle = '#0b0c0d'; g.fillRect(x, y, w, h);
  // 확대 — 가운데 판(KA_CTR)만 칸 가득(나머지는 칸 밖으로 잘린다)
  const Z = zm ? KA_CTR : { x: 0, y: 0, w: KA_W, h: KA_H };
  const k = Math.min(w / Z.w, h / Z.h);
  if (zm) { g.beginPath(); g.rect(x, y, w, h); g.clip(); }
  g.translate(x + (w - Z.w * k) / 2 - Z.x * k, y + (h - Z.h * k) / 2 - Z.y * k); g.scale(k, k);
  try { const m = g.getTransform(); g.canvas._ka = { a: m.a, e: m.e, f: m.f, box: [x, y, w, h], zoom: zm }; } catch (e) { _swallow(e); }
  [KA_SIDE_L, KA_CTR, KA_SIDE_R].forEach(p => _kaPlate(g, p.x, p.y, p.w, p.h));
  // 왼쪽(기장)
  kaAsi(g, 78, 92, 58, v.ias);
  kaRalt(g, 78, 232, 58, v.ra);
  kaDiss(g, 78, 380, 62, v.fwd, v.lat);
  _kaFrame(g, 222, 100, 70, '#8f9296'); b206Attitude(g, 222, 100, 66, v.pit, v.bnk);
  _kaFrame(g, 222, 335, 78, '#8f9296'); kaHsi(g, 222, 335, 74, v);
  kaVsi(g, 362, 92, 58, v.vs);
  kaAlt(g, 362, 232, 58, v.alt, v.baro);
  b206Attitude(g, 362, 380, 52, v.pit, v.bnk); _kaText(g, 'STBY', 362, 442, 9);
  b206RoundGauge(g, 474, 92, 52, { lo: 0, hi: 110, maj: 10, min: 5, fs: 9.5, lab: q => q % 20 === 0 ? String(q) : null,
    bands: [[95, 105, B206_COL.green]], redline: [110], title: ['NR %'], ty: 0.38, val: _cl(v.nr, 0, 115) });
  kaTwin(g, 474, 232, 52, { lo: 0, hi: 110, maj: 10, min: 5, fs: 9.5, lab: q => q % 20 === 0 ? String(q) : null, bands: [[60, 101, B206_COL.green]], redline: [103], title: ['NG %'], ty: 0.3 }, [v.e1.ng, v.e2.ng]);
  kaTwin(g, 474, 372, 52, { lo: 0, hi: 1000, maj: 100, min: 50, fs: 9, lab: q => q % 200 === 0 ? String(q / 100) : null, bands: [[300, 870, B206_COL.green], [870, 955, B206_COL.yellow]], redline: [990], title: ['T4 ×100°C'], ty: 0.3 }, v.t4);
  _kaText(g, 'PILOT', 270, 466, 9);
  // 가운데 — EFIS PFD(흰수리 PFD 를 그대로) · 주의등 · EDU 둘 · 아래 작은 계기 · 연료량
  kaEfis(g, KA_EFIS.x, KA_EFIS.y, KA_EFIS.w, KA_EFIS.h);
  const air = _kn(() => (simModeOn ? !_simOnGnd : (S.alt || 0) > 50 && (S.spd || 0) > 20), 0);
  kaLamp(g, 780, 22, 66, 18, 'ENG 1 OUT', !v.run1, KA_COL.red); kaLamp(g, 852, 22, 66, 18, 'ENG 2 OUT', !v.run2, KA_COL.red);
  kaLamp(g, 780, 44, 66, 18, 'FUEL LOW', v.fuelKg < 300, KA_COL.amber); kaLamp(g, 852, 44, 66, 18, 'ROTOR RPM', air && (v.nr < 90 || v.nr > 108), KA_COL.amber);
  kaLamp(g, 780, 66, 138, 16, v.apOff ? 'AP OFF' : 'AP', true, v.apOff ? KA_COL.amber : '#3cff6a');
  kaEdu(g, 784, 96, 130, 120, 'ENGINE', [
    { n: 'NG1', v: v.e1.ng, lo: 0, hi: 110, amber: 101, red: 103, t: Math.round(v.e1.ng) }, { n: 'NG2', v: v.e2.ng, lo: 0, hi: 110, amber: 101, red: 103, t: Math.round(v.e2.ng) },
    { n: 'T4 1', v: v.t4[0], lo: 0, hi: 1000, amber: 870, red: 990, t: Math.round(v.t4[0]) }, { n: 'T4 2', v: v.t4[1], lo: 0, hi: 1000, amber: 870, red: 990, t: Math.round(v.t4[1]) },
    { n: 'TQ1', v: v.e1.tq, lo: 0, hi: 120, amber: 100, red: 110, t: Math.round(v.e1.tq) }, { n: 'TQ2', v: v.e2.tq, lo: 0, hi: 120, amber: 100, red: 110, t: Math.round(v.e2.tq) },
  ]);
  kaEdu(g, 784, 236, 130, 112, 'OIL · MGB', [
    { n: 'OP1', v: v.oilP[0], lo: 0, hi: 6, t: v.oilP[0].toFixed(1) }, { n: 'OP2', v: v.oilP[1], lo: 0, hi: 6, t: v.oilP[1].toFixed(1) },
    { n: 'OT1', v: v.oilT[0], lo: 0, hi: 160, amber: 125, red: 150, t: Math.round(v.oilT[0]) }, { n: 'OT2', v: v.oilT[1], lo: 0, hi: 160, amber: 125, red: 150, t: Math.round(v.oilT[1]) },
    { n: 'GB P', v: v.mgbP, lo: 0, hi: 6, t: v.mgbP.toFixed(1) }, { n: 'GB T', v: v.mgbT, lo: 0, hi: 120, amber: 90, red: 105, t: Math.round(v.mgbT) },
  ]);
  [['HYD 1', 0, 100, v.hydP[0], [55, 80], 90], ['HYD 2', 0, 100, v.hydP[1], [55, 80], 90], ['FUEL P1', 0, 2, v.fuelP[0], [0.8, 1.6], null], ['FUEL P2', 0, 2, v.fuelP[1], [0.8, 1.6], null],
   ['MGB P', 0, 6, v.mgbP, [2.5, 4.5], null], ['MGB T', 0, 120, v.mgbT, [30, 90], 105]].forEach(([t, lo, hi, val, gr, rd], i) =>
    kaMini(g, 588 + i * 54, 398, 24, t, lo, hi, val, gr, rd));
  b206RoundGauge(g, 868, 412, 40, { lo: 0, hi: 3000, maj: 500, min: 250, fs: 8.5, lab: q => q % 1000 === 0 ? String(q / 1000) : null,
    bands: [[300, 3000, B206_COL.green]], redline: [300], title: ['FUEL', '×1000kg'], ty: 0.3, val: _cl(v.fuelKg, 0, 3000) });
  _kaText(g, `FUEL ${Math.round(v.fuelKg)} kg`, 868, 470, 9, '#dff');
  // 아래 — 모델 표지
  _kaText(g, 'Ka-32C  KOREA COAST GUARD', 740, 560, 10, '#8c949b');
  _kaText(g, `VNE ${Math.round(((typeof TUNE !== 'undefined' && TUNE.ka32Perf) || { vne: 140 }).vne * 1.852 / 10) * 10} km/h`, 740, 578, 9, '#e8d9a0');
  // 오른쪽(부조종사)
  kaAsi(g, 1000, 92, 52, v.ias);
  kaVsi(g, 1000, 226, 52, v.vs);
  kaDiss(g, 1000, 366, 56, v.fwd, v.lat);
  _kaFrame(g, 1140, 104, 64, KA_COL.beige); b206Attitude(g, 1140, 104, 60, v.pit, v.bnk);
  _kaFrame(g, 1140, 330, 70, KA_COL.beige); kaHsi(g, 1140, 330, 66, v);
  kaAlt(g, 1290, 92, 52, v.alt, v.baro);
  kaRalt(g, 1290, 226, 52, v.ra);
  b206Clock(g, 1290, 366, 48);
  _kaText(g, 'COPILOT', 1166, 466, 9);
  if (zm) _kaText(g, '눌러 닫기', KA_CTR.x + KA_CTR.w / 2, KA_CTR.y + KA_CTR.h - 34, 11, '#cfd6dc');   // 모델 표지(560) 위
  else _kaText(g, '🔍 눌러 확대', KA_CTR.x + KA_CTR.w / 2, KA_CTR.y + KA_CTR.h - 4, 8, '#6f777e');
  g.restore();
}
// ── 누르기 — 가운데 판을 누르면 확대 · 확대 중에는 어디를 눌러도 닫는다(ka32Draw 가 캔버스에 적어 둔 변환 _ka 로 판 좌표를 되짚는다) ──
function ka32PanelHit(ev) {
  const c = ev.target; if (!c || c.tagName !== 'CANVAS' || !c._ka || !(typeof acIs === 'function' && acIs('ka32'))) return null;
  const r = c.getBoundingClientRect(); if (!(r.width > 0)) return null;
  const px = (ev.clientX - r.left) * c.width / r.width, py = (ev.clientY - r.top) * c.height / r.height;
  const [bx, by, bw, bh] = c._ka.box || [0, 0, c.width, c.height];
  if (px < bx || px > bx + bw || py < by || py > by + bh) return null;          // 판 밖(PFD 창 아래 FCP 등)
  if (c._ka.zoom) return 'close';
  const x = (px - c._ka.e) / c._ka.a, y = (py - c._ka.f) / c._ka.a;
  return x >= KA_CTR.x && x <= KA_CTR.x + KA_CTR.w && y >= KA_CTR.y && y <= KA_CTR.y + KA_CTR.h ? 'zoom' : null;
}
function ka32SetZoom(on) {
  kaZoom = !!on;
  try { drawPFD(); } catch (e) { _swallow(e); }
  try { if (typeof ckpitDraw === 'function') ckpitDraw(); } catch (e) { _swallow(e); }
}
document.addEventListener('pointerdown', ev => {
  if (ev.target && ev.target.classList && ev.target.classList.contains('ck-scr')) {   // 조종석 — 판은 그대로 · 뒤따르는 click 이 PFD 팝아웃을 연다(가운데면 확대해서)
    ka32SetZoom(ka32PanelHit(ev) === 'zoom');
    return;
  }
  const h = ka32PanelHit(ev); if (!h) return;
  ev.stopPropagation(); ev.preventDefault();
  ka32SetZoom(h === 'zoom');
}, true);
document.addEventListener('click', ev => { if (ev.target && ev.target.classList && ev.target.classList.contains('ck-scr')) return; if (ka32PanelHit(ev)) { ev.stopPropagation(); ev.preventDefault(); } }, true);   // 따라오는 click 은 팝아웃 등으로 가지 않게
document.addEventListener('keydown', e => { if (e.key === 'Escape' && kaZoom) ka32SetZoom(false); });
// 가운데 EFIS — 흰수리 PFD 를 따로 그려(03-pfd.js drawPfdTo · FCP 없이) 칸에 옮긴다
function kaEfis(g, x, y, w, h) {
  g.save(); g.fillStyle = '#0c0d0e'; g.fillRect(x - 8, y - 8, w + 16, h + 16); g.strokeStyle = '#3a4046'; g.lineWidth = 2; g.strokeRect(x - 8, y - 8, w + 16, h + 16); g.restore();
  if (typeof drawPfdTo !== 'function') return;
  if (!_kaPfdOff) { _kaPfdOff = document.createElement('canvas'); _kaPfdOff.dataset.noFcp = '1'; }
  let s = 2; try { s = Math.max(2, Math.min(6, Math.abs(g.getTransform().a))); } catch (e) { _swallow(e); }   // 확대(kaZoom)면 더 곱게
  const W = Math.round(w * s), H = Math.round(h * s);
  if (_kaPfdOff.width !== W || _kaPfdOff.height !== H) { _kaPfdOff.width = W; _kaPfdOff.height = H; }
  ka32PfdInner = true;
  try { drawPfdTo(_kaPfdOff); } catch (e) { _swallow(e); } finally { ka32PfdInner = false; }
  try { g.drawImage(_kaPfdOff, x, y, w, h); } catch (e) { _swallow(e); }
}
// 조종석 계기판 칸(ck-scr)은 가로로 길어 확대해도 커지지 않는다 — 늘 판 한 장 그대로 · 가운데를 누르면 PFD 팝아웃(15b CKPIT_SCR_POP)에 확대해 띄운다
function ka32DrawTo(canvas) { const g = canvas.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); ka32Draw(g, 0, 0, canvas.width, canvas.height, canvas.classList.contains('ck-scr')); }
// 3D 화면에 겹친 계기(계기 ON) — 여섯: 속도계(km/h) · 자세계 · 고도계(m) / 전파고도계(m) · HSI · 승강계(m/s)
function ka32OverlayDraw(g, x, y, w, h) {
  if (!(w > 40 && h > 40)) return;
  const v = ka32Vals(), W = 600, H = 420;
  g.save(); g.clearRect(x, y, w, h);
  const k = Math.min(w / W, h / H);
  g.translate(x + (w - W * k) / 2, y + (h - H * k) / 2); g.scale(k, k);
  g.fillStyle = 'rgba(30,33,36,0.82)'; g.beginPath(); g.roundRect ? g.roundRect(0, 0, W, H, 14) : g.rect(0, 0, W, H); g.fill();
  const R = 88;
  kaAsi(g, 104, 108, R, v.ias);
  b206Attitude(g, 300, 108, R, v.pit, v.bnk);
  kaAlt(g, 496, 108, R, v.alt, v.baro);
  kaRalt(g, 104, 318, R * 0.98, v.ra);
  kaHsi(g, 300, 318, R * 0.98, v);
  kaVsi(g, 496, 318, R * 0.98, v.vs);
  g.restore();
}

// ── KA-32 고유 비상 — 방향 조종 고장(위 · 아래 로터 차동 피치 · 페달이 굳는다 — 14-simmode.js simTrFailSet('coax')) ──
//   꼬리로터가 없으므로 꼬리로터 고장 대신 이것을 건다. 🧰 도구 → ⚠ 방향 조종 고장 · 기능 찾기 · 점검표 비상 절차(09c CDU_CL_AC.ka32)
function ka32DirFail(on) {
  if (typeof simTrFailSet !== 'function') return false;
  const want = on === undefined ? !(typeof simTrFail !== 'undefined' && simTrFail === 'coax') : !!on;
  simTrFailSet(want ? 'coax' : null);
  return typeof simTrFail !== 'undefined' && simTrFail === 'coax';
}
try { appRegister({ ka32DirFail }); } catch (e) { _swallow(e); }
try { if (typeof TOOLS !== 'undefined' && acIs('ka32')) { const i = TOOLS.findIndex(t => t[1] === 'toggleFirePanel'); TOOLS.splice(i < 0 ? TOOLS.length : i + 1, 0, ['⚠ 방향 조종 고장(KA-32)', 'ka32DirFail']); } } catch (e) { _swallow(e); }
// 기능 찾기(65-find.js)는 이 파일보다 뒤에 읽힌다 — 먼저 읽히면 window.FIND_ITEMS_AC 에 두고 65-find 가 합친다
try { if (acIs('ka32')) (typeof FIND_ITEMS !== 'undefined' ? FIND_ITEMS : (window.FIND_ITEMS_AC = window.FIND_ITEMS_AC || [])).push(['⚠ 방향 조종 고장(KA-32)', 'ka32DirFail', 'KA-32 동축 페달 차동 피치 방향 조종 고장 비상 요 yaw']); } catch (e) { _swallow(e); }
