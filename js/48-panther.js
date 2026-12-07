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
// 기종 전용 꾸밈(00-style-c.js appStyleAdd) — 팬더 오버헤드 · 하부 콘솔(48-panther.js · 48b · 48d) · 이 기종일 때만 붙는다(CSS 안에 역따옴표 · 역빗금 · '$'+'{' 금지)
try { appStyleAdd('as565', String.raw`#panovhd { display: block; position: relative; height: 100%; min-height: 240px; margin: 0; padding: 0; background: #0b0b0c; overflow: hidden; }
#panovhd .oc-root { display: block; position: absolute; inset: 0; } #panovhd .lc-back { display: none; position: absolute; left: 8px; top: 8px; z-index: 3; transform-origin: 0 0; min-height: 44px; padding: 0 16px; background: rgba(12,12,14,.88); border: 1.5px solid var(--c-accent); border-radius: var(--r-md, 8px); color: #e8f7ff; font: bold 15px var(--f-ui); cursor: pointer; } #panovhd .oc-root.lc-zoom .lc-back { display: block; }
.pan-part { background: #101214; overflow: hidden; } .pan-part-cv { display: block; width: 100%; height: 100%; touch-action: none; }   /* 팬더 계기판 부분 팝아웃(48-panther.js PAN_PARTS) */
#panrad { display: block; position: relative; padding: 0; box-sizing: border-box; height: 100%; background: #0b0b0c; font-family: Arial, sans-serif; color: #dfe3e6; overflow: hidden; }
#panrad .lc-root { display: block; position: absolute; inset: 0; }
#panrad .lc-back { display: none; position: absolute; left: 8px; top: 8px; z-index: 3; transform-origin: 0 0; min-height: 44px; padding: 0 16px; background: rgba(12,12,14,.88); border: 1.5px solid var(--c-accent); border-radius: var(--r-md, 8px); color: #e8f7ff; font: bold 15px var(--f-ui); cursor: pointer; box-shadow: 0 2px 10px rgba(0,0,0,.6); }
#panrad .lc-root.lc-zoom .lc-back { display: block; }
#panrad .lc-svg { display: block; width: 100%; height: 100%; user-select: none; -webkit-user-select: none; touch-action: none; }
`); } catch (e) { _swallow(e); }
const PAN_ON = acIs('as565');
const PAN_W = 1200, PAN_H = 456;   // 배치도(Instrument panel) — 넓고 납작한 판: 좌우 계기판 · 가운데 콘솔 키 372 · 그 아래 전기판(PAN_SH ~ PAN_H)
const PAN_SH = 372;   // 아래 104 — 가운데 전기 관리 패널(교범 7.8)
// CAUTION ADVISORY PANEL 7 Alpha — [위 글자, 아래 글자] · 첫 칸(TEST · LAND LT · DIM) · 마지막 줄 끝(AP)
const PAN_CAP = [
  [['INV', 'FUEL'], ['GEN.1', 'BAT.SW1'], ['BUS CPL', 'SHED BUS'], ['GEN.2', 'BAT.SW2'], ['ALT', 'ROT.BK'], ['ENG.1', 'GOV.1'], ['MGB.P', 'DIFF.NG'], ['ENG.2', 'GOV.2']],
  [['CARGO FAN', 'PITOT 3'], ['PITOT 1', 'CHIP 1'], ['MGB MAIN', 'MGB AUX'], ['PITOT 2', 'CHIP 2'], ['HORN', 'O/HEAT'], ['OIL TEMP', 'CARGO F'], ['ENG.F', 'LG PUMP'], ['BAT.TEMP', 'FUEL Q']],
  [['EXT.LH', 'HYD.LEV'], ['GOV', 'HYD.1'], ['TNG', 'AUX.HYD'], ['RPM.365', 'HYD.2'], ['EXT.RH', 'SERVO'], ['DEICING1', 'DEICING2'], ['FLOAT', 'DOP'], ['AP', '']],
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
  lt: { cplt: 6, ohead: 6, plt: 6 }, fuel: { p1: 'ON', p2: 'ON', p3: 'ON', p4: 'ON', xfer: 'OFF', jet1: 'OFF', jet2: 'OFF', add: 'OFF' }, gear: 'DN',
  nav: { L: { b1: 'ADF', b2: 'VOR', crs: 'NAV' }, R: { b1: 'ADF', b2: 'VOR', crs: 'NAV' } },
  el: { inv1: 'ON', inv2: 'ON', gen1: 'ON', gen2: 'ON', bat1: 'ON', bat2: 'ON', alt: 'ON', shed: 'NORM', meter: 'BAT', cut: false }, memI: 0, ldgLt: 'OFF', hydAux: 'NORM', lgPump: 'NORM' };
try {
  const v = JSON.parse(localStorage.getItem(PANO_KEY) || 'null');
  if (v) for (const k of Object.keys(pano)) if (v[k] !== undefined) pano[k] = (pano[k] && typeof pano[k] === 'object') ? Object.assign(pano[k], v[k]) : v[k];
  pano.fireTest = false;
  if (!pano.nav || !pano.nav.L || !pano.nav.R) pano.nav = { L: { b1: 'ADF', b2: 'VOR', crs: 'NAV' }, R: { b1: 'ADF', b2: 'VOR', crs: 'NAV' } };
  if (!['L', 'OFF', 'R'].includes(pano.fuel.xfer)) pano.fuel.xfer = 'OFF';   // 예전 저장(켜기/끄기)
} catch (e) { _swallow(e); }
function _panoSave() { lsSetJson(PANO_KEY, pano); }
// 가운데 지도 칸 · 바퀴/유압 묶음 자리 — 지도를 키우려고 HYD AUX · L.G. PUMP · L/G 를 오른쪽 아래(x 662 ~ · y 486 ~)로 옮겼다
const PAN_MAP = { x: 352, y: 146, w: 180, h: 186 };
const PAN_LG = { dx: 0, dy: 0 };   // (예전 옮김 — 이제 배치도대로 지도 오른쪽 좁은 칸에 바로 그린다)
// ROTOR RPM 자리(대기 자세계와 같은 반지름 36) · 넓은 판에서 판 그림에서 뺄 때 panNoRpm
const PAN_RPM = { x: 396, y: 78, r: 38 };   // 배치도 — 가운데 묶음 맨 위 왼쪽(NR TACHY ROTOR) · 7α 오른쪽은 예비 자세계
let panNoRpm = false;
function panRpmDraw(g, cx, cy, R, v) {
  _panTwin(g, cx, cy, R, { lo: 100, hi: 450, maj: 50, min: 25, lab: q => q % 100 === 0 ? String(q) : null, fs: 9 * R / 36,
    bands: [[PAN_LIM.nrMin, PAN_LIM.nrLo, B206_COL.yellow], [PAN_LIM.nrLo, PAN_LIM.nrHi, B206_COL.green], [PAN_LIM.nrHi, PAN_LIM.nrMax, B206_COL.yellow]],
    redline: [PAN_LIM.nrMin, PAN_LIM.nrMax], title: ['ROTOR', 'RPM'], tags: ['R', '1', '2'] }, [panRpm(v.nr), panRpm(v.e1.np), panRpm(v.e2.np)]);
}
// 태엽시계 크로노 상태(시계마다 L · R · C) · 5시 노브 각 — 계기판이 파일을 읽는 도중에도 그려지므로 맨 앞에 둔다(_panClock)
const panClk = {};
const PAN_CLK_KNOB = 150;   // 5시 방향(12시에서 시계 방향 150°)
function pantherVals() {
  let ep = null; try { ep = engParams(); } catch (e) { _swallow(e); }
  const e1 = ep ? ep.e1 : { tq: 0, ng: 0, tgt: 0, np: 0 }, e2 = ep ? ep.e2 : e1, nr = ep ? ep.nr : 0;
  const v = b206Vals();
  let air = false; try { air = simModeOn ? !_simOnGnd : (S.alt || 0) > 50 && (S.spd || 0) > 20; } catch (e) { _swallow(e); }
  let ap = { apOff: false, fail: false }; try { ap = afcsAxes(); } catch (e) { _swallow(e); }
  // 연료 — 흰수리 기내 연료(FUEL_MAX)의 비율로 팬더 탱크(1,135L ≈ 1,985lb)를 채운다
  const frac = _pn(() => clamp((fuelLeft() + fuelRight()) / FUEL_MAX, 0, 1), 0.7), fuelLb = frac * 1985;
  const run1 = e1.ng > 50, run2 = e2.ng > 50, hyd = nr > 30 ? 62 + Math.min(10, nr * 0.05) : nr * 2;
  return Object.assign({}, v, {
    e1, e2, nr, air, run1, run2, apOff: !!(ap.apOff || ap.fail), fuelLb, fuelKg: fuelLb * 0.4536,
    ra: _pn(() => radarAltFt(), v.alt || 0),
    mgbP: nr > 20 ? Math.min(2.6, 0.6 + nr * 0.017) : nr * 0.03, mgbT: 40 + Math.max(e1.tq, e2.tq) * 0.45,
    oilT: [e1, e2].map(e => e.ng > 0 ? 45 + e.tq * 0.45 : 15), oilP: [e1, e2].map(e => e.ng > 0 ? 1.5 + e.ng * 0.05 : 0),
    fuelP: [1, 2].map(n => (pano.fuel['p' + n] === 'ON' || pano.fuel['p' + (n + 2)] === 'ON') ? 1.0 : ((n === 1 ? e1 : e2).ng > 0 ? 0.3 : 0)),
    hydP: [hyd, pano.sw.hydIso === 'CUT' ? 0 : hyd], volt: (run1 || run2) ? 28 : 24, amp: (run1 || run2) ? 35 + Math.max(e1.tq, e2.tq) * 0.25 : 0,
  }, (() => { try { return typeof panSysPatch === 'function' ? panSysPatch({ e1, e2, nr, run1, run2 }) : {}; } catch (e) { _swallow(e); return {}; } })());   // 계통 값(48c-panther-sys.js)
}
// 등 하나하나가 켜졌나
function pantherCaution(v = pantherVals()) {
  const on = new Set(), add = (c, k) => { if (c) on.add(k); };
  const lowNr = v.nr < 30, sw = pano.sw;
  // 전기 관리 패널(교범 7.8 · 48b) — GEN · BAT RLY · INV · SHED BUS · EMERGENCY CUT OFF
  const el = pano.el || {}, g1 = v.run1 && el.gen1 === 'ON' && !el.cut, g2 = v.run2 && el.gen2 === 'ON' && !el.cut;
  add(!g1, 'GEN.1'); add(!g2, 'GEN.2'); add((!g1 && !g2) || el.shed === 'SHED', 'SHED BUS'); add(g1 !== g2, 'BUS CPL');
  add(el.bat1 !== 'ON' || el.cut, 'BAT.SW1'); add(el.bat2 !== 'ON' || el.cut, 'BAT.SW2'); add(el.inv1 === 'OFF' || el.inv2 === 'OFF' || el.cut, 'INV');
  add((el.alt || 'ON') !== 'ON' || el.cut || !(v.nr >= 85), 'ALT');   // ALT — MGB 로 도는 교류 발전기(선택 장비) · NR 낮으면 꺼짐
  add(!v.run1, 'ENG.1'); add(!v.run2, 'ENG.2');
  add(pano.gov[1] === 'MANU', 'GOV.1'); add(pano.gov[2] === 'MANU', 'GOV.2');            // 거버너 수동(MANU)
  add(lowNr, 'MGB.P'); add(lowNr, 'MGB MAIN'); add(lowNr, 'MGB AUX'); add(lowNr, 'HYD.1'); add(lowNr || sw.hydIso === 'CUT', 'HYD.2');
  add(sw.rotBrk === 'ON' || (v.nr < 1 && !v.run1 && !v.run2), 'ROT.BK');                // 로터 브레이크 걸림
  add(v.run1 && v.run2 && Math.abs(v.e1.ng - v.e2.ng) > 8, 'DIFF.NG');
  add(pano.nr365, 'RPM.365');                                                            // NR 365 스위치 ON
  add(pano.tng !== 'FLT', 'TNG');                                                        // 훈련 셀렉터 TNG1 · TNG2
  add(sw.horn === 'OFF' || (v.air && (panRpm(v.nr) < PAN_LIM.nrMin || panRpm(v.nr) > PAN_LIM.nrMax)), 'HORN');   // 경고음 끔 · NR 320 아래 · 395 위
  [1, 2, 3].forEach(n => add((v.run1 || v.run2) && sw['pitot' + n] === 'OFF', 'PITOT ' + n));   // 피토 가열 OFF
  add(sw.ice === 'ON' && v.run1, 'DEICING1'); add(sw.ice === 'ON' && v.run2, 'DEICING2');           // 흡입구 방빙(오버헤드 ICE) — 녹색 알림(29-env.js 엔진 착빙을 막는다)
  add(v.fuelKg < 120, 'FUEL');
  add(v.apOff, 'AP');
  try { add(typeof panr !== 'undefined' && panr.float === 'ARMED', 'FLOAT'); } catch (e) { _swallow(e); }   // EMERG FLOAT 1 · 2 등을 되풀이(교범)
  try { if (typeof panSysCaution === 'function') panSysCaution(v, add); } catch (e) { _swallow(e); }   // 연료 묶음 · HYD AUX · L.G. PUMP · 차단기(48c)
  return on;
}
// 마스터 — ALARM(빨강 · 엔진 멎음 · NR 낮음) · LIMIT(황색 · 토크 · T4 · NG 한계)
function pantherMaster(v = pantherVals()) {
  const alarm = (v.air && (!v.run1 || !v.run2)) || (v.air && panRpm(v.nr) < PAN_LIM.nrMin);
  const limit = [v.e1, v.e2].some(e => e.tq > PAN_LIM.tqCont || e.tgt > PAN_LIM.t4Cont || e.ng > PAN_LIM.ngMax);
  return { alarm, limit };
}

// ── HSI 아래 셀렉터(사진) — 방위 지침 1(◆ ADF · TK) · 지침 2(▲ VOR · BRG) · CRS(VOR · NAV) · FAULT ──
//    지침 1: ADF = ADF 국 · TK = 지상 항적 / 지침 2: VOR = VOR(NAV2) 국 · BRG = GPS 활성 지점 / CRS: VOR = NAV1(VOR/LOC) · NAV = GPS(FMS)
// 좌우 계기판 줄(배치도) — 위 줄 속도계 · 자세계 · 고도계 / 가운데 줄 전파고도계 · HSI · 승강계 / 아래 시계(· 기장 RMI) · 셀렉터 판
const PAN_SIDE = { r1: 130, r2: 218, hsiY: 248, hsiR: 50, adiR: 50, sr: 40, clkX: 50, clkY: 300, clkR: 28 };
const PAN_NAVSEL = { b1: 106, b2: 144, crs: 202 };   // 판 안 x(ox 더함) — HSI 아래 좁은 셀렉터 판 ox+84 ~ ox+262(배치도)   // 판 안 x(ox 더함) — 아래 FCP 자리 판 ox+10 ~ ox+320(가운데 ox+165)
function _panNavSel(g, ox, sd) {
  const N = (pano.nav && pano.nav[sd]) || { b1: 'ADF', b2: 'VOR', crs: 'NAV' }, y = 330, X0 = ox + 80, W = 172, T1 = 318, T2 = 343;   // 글 두 줄(위 T1 · 아래 T2) · 노브 줄 y
  g.save(); g.fillStyle = '#141618'; g.fillRect(X0, 304, W, 46); g.strokeStyle = '#3a3f44'; g.strokeRect(X0 + 0.5, 304.5, W - 1, 45); g.restore();
  const knob = (x, pos) => { g.save(); g.fillStyle = '#0b0c0d'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.fillStyle = '#4a4f54'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill();
    g.strokeStyle = '#f2f2f2'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(pos) * 8, y - Math.cos(pos) * 8); g.stroke(); g.restore(); };
  const lab = (x, a, b) => { _b206Text(g, a, x - 11, T1, 6, '#cfd4d9', true, 'right'); _b206Text(g, b, x - 11, T2, 6, '#cfd4d9', true, 'right'); };
  lab(ox + PAN_NAVSEL.b1, 'ADF', 'TK'); _b206Text(g, '◆', ox + PAN_NAVSEL.b1 + 11, T1, 6.5, '#cfd4d9'); knob(ox + PAN_NAVSEL.b1, N.b1 === 'ADF' ? -0.7 : -2.4);
  lab(ox + PAN_NAVSEL.b2, 'VOR', 'BRG'); _b206Text(g, '▲', ox + PAN_NAVSEL.b2 + 11, T1, 6.5, '#cfd4d9'); knob(ox + PAN_NAVSEL.b2, N.b2 === 'VOR' ? -0.7 : -2.4);
  g.save(); g.fillStyle = '#060707'; g.fillRect(ox + 164, y - 8, 12, 16); g.restore();   // 가운데 작은 창(사진)
  lab(ox + PAN_NAVSEL.crs, 'VOR', 'NAV'); knob(ox + PAN_NAVSEL.crs, N.crs === 'VOR' ? -0.7 : -2.4);
  _b206Text(g, 'CRS', ox + PAN_NAVSEL.crs - 4, 310, 6, '#cfd4d9');   // CRS 머리글(VOR/NAV 묶음 가운데)
  g.save(); g.strokeStyle = '#cfd4d9'; g.beginPath(); g.moveTo(ox + PAN_NAVSEL.crs - 26, 310); g.lineTo(ox + PAN_NAVSEL.crs - 14, 310); g.moveTo(ox + PAN_NAVSEL.crs + 6, 310); g.lineTo(ox + PAN_NAVSEL.crs + 18, 310); g.stroke(); g.restore();
  let c = null; try { c = b206Cdi(); } catch (e) { _swallow(e); }
  _panLamp(g, ox + 228, y - 7, 14, 13, '', panTest || !(c && c.ok), '#ffb000', panDim); _b206Text(g, 'FAULT', ox + 235, T2, 5.5, '#cfd4d9');
}
// HSI 위 방위 지침(◆ 1 · ▲ 2) — 셀렉터가 고른 곳의 상대 방위(°) · 없으면 null
function panBrgPtrs(sd) {
  const N = (pano.nav && pano.nav[sd]) || {}, out = { p1: null, p2: null };
  let r = {}; try { r = b206RmiRel() || {}; } catch (e) { _swallow(e); }
  try { out.p1 = N.b1 === 'TK' ? (Number.isFinite(S.trk) ? normAS(S.trk - S.hdg) : 0) : r.adf; } catch (e) { _swallow(e); }
  try {
    if (N.b2 === 'BRG') { const w = S.wps && S.wps[S.awp]; out.p2 = w ? normAS(bearing(S.lat, S.lon, w.lat, w.lon) - S.hdg) : null; }
    else out.p2 = r.nav;
  } catch (e) { _swallow(e); }
  return out;
}
function _panBrgDraw(g, cx, cy, R, sd) {
  const p = panBrgPtrs(sd);
  [[p.p1, '#ffd23a', 1], [p.p2, '#7fd0ff', 2]].forEach(([a, col, n]) => {
    if (a == null || !Number.isFinite(a)) return;
    g.save(); g.translate(cx, cy); g.rotate(a * D2R); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = n === 1 ? R * 0.035 : R * 0.025;
    if (n === 1) { g.beginPath(); g.moveTo(0, -R * 0.86); g.lineTo(0, R * 0.86); g.stroke(); g.beginPath(); g.moveTo(0, -R * 0.9); g.lineTo(-R * 0.06, -R * 0.76); g.lineTo(R * 0.06, -R * 0.76); g.closePath(); g.fill(); }
    else { [-1, 1].forEach(s => { g.beginPath(); g.moveTo(s * R * 0.03, -R * 0.84); g.lineTo(s * R * 0.03, R * 0.84); g.stroke(); }); g.beginPath(); g.moveTo(0, -R * 0.92); g.lineTo(-R * 0.07, -R * 0.78); g.lineTo(R * 0.07, -R * 0.78); g.closePath(); g.stroke(); }
    g.restore();
  });
}
// ── AP 주의등(교범 1.3.6 Annunciator lights) — 위 줄 FUP · FD/HOIST · TDN · C · R · P · D/GA · PWR /
//    아래 줄 GSPD/CRHT · HOV · H.HT · V/S·ALT · NAV·HDG · AS · VORa·B/C · G/S·LOC — 칸마다 위 · 아래 두 글(녹색 = 걸림 · 황색 = 주의 · 빨강 = FUP)
function panApState() {
  const ok = f => { try { return !!f(); } catch (e) { return false; } };
  const m = ok(() => typeof plcCdvOn === 'function') ? plcCdvOn() : {};
  let ax = null; try { ax = afcsAxes(); } catch (e) { _swallow(e); }
  const apOn = !!ax && !ax.apOff && !ax.fail, fail = !!ax && !!ax.fail;
  const coll = ok(() => plc.cpl.coll) && ['hht', 'crht', 'tdn', 'tup', 'alt', 'vs', 'gs'].some(k => m[k]);
  const lim = ok(() => pantherMaster().limit), fd = ok(() => pans.fd.on), cpl = Object.values(m).some(Boolean);
  const hoist = ok(() => typeof hoistFt !== 'undefined' && hoistFt > 0);
  const ra = ok(() => radarAltFt() < 30) && ok(() => crhtOn);
  return {
    FUP: [ra && ok(() => (S.vs || 0) < -300), null], FDH: [fd && !cpl, hoist], TDN: [m.tdn && ok(() => navApOn), m.tdn], C: [coll, fail], R: [apOn, fail], P: [apOn, fail],
    DGA: [lim && cpl, m.tup], PWR: [lim, null], GC: [m.gspd, m.crht], HOV: [m.hov, null], HHT: [m.hht, null], VA: [m.vs, m.alt], NH: [m.nav || m.loc || m.vora, m.hdg],
    AS: [false, m.as], VB: [m.vora, m.bc], GL: [m.gs, m.loc],
  };
}
const PAN_AP_ANN = [
  [['FUP', '', 'FUP', '#ff3a2a', 1], ['FDH', 'FD', 'HOIST', '#f2f2f2', 0, '#4aa3ff'], ['TDN', '▽', 'TDN', '#ffb000', 0, '#3cff6a'], ['C', 'C', '>\\', '#3cff6a', 0, '#ffb000'],
   ['R', 'R', '>\\', '#3cff6a', 0, '#ffb000'], ['P', 'P', '>\\', '#3cff6a', 0, '#ffb000'], ['DGA', 'D', 'GA', '#ffb000', 0, '#3cff6a'], ['PWR', '', 'PWR', '#ffb000', 1]],
  [['GC', 'GSPD', 'CRHT', '#3cff6a'], ['HOV', '', 'HOV', '#3cff6a', 1], ['HHT', '', 'H.HT', '#3cff6a', 1], ['VA', 'V/S', 'ALT', '#3cff6a'],
   ['NH', 'NAV', 'HDG', '#3cff6a'], ['AS', '⊥', 'AS', '#ffb000', 0, '#3cff6a'], ['VB', 'VORa', 'B/C', '#3cff6a'], ['GL', 'G/S', 'LOC', '#3cff6a']],
];
function _panApAnn(g, x, y, w, h) {
  const st = panApState(), T = panTest, cw = w / 8, hd = h >= 60 ? 12 : 2, rh = (h - hd - 2) / 2, fs = Math.min(8.5, rh * 0.42, cw * 0.2);   // 작은 판(사진 — 자세계 위)에서는 이름 없이
  g.save(); g.fillStyle = '#121416'; g.fillRect(x - 3, y - 3, w + 6, h + 6); g.strokeStyle = '#c9b64a'; g.lineWidth = 1; g.strokeRect(x - 2.5, y - 2.5, w + 5, h + 5); g.restore();
  if (hd > 2) _b206Text(g, 'AP ANNUNCIATOR', x + w / 2, y + 6, 7.5, '#8a9299', false);
  PAN_AP_ANN.forEach((row, r) => row.forEach(([k, a, b, c1, one, c2], i) => {
    const cx = x + i * cw + 1, cy = y + hd + r * (rh + 2), s = st[k] || [], top = T || !!s[0], bot = T || !!(one ? s[0] : s[1]);
    g.save(); g.fillStyle = '#0b0c0d'; g.fillRect(cx, cy, cw - 2, rh); g.strokeStyle = '#3a3f44'; g.lineWidth = 1; g.strokeRect(cx + 0.5, cy + 0.5, cw - 3, rh - 1); g.restore();
    const lit = (on, col) => on ? col : '#3e454b', dimA = panDim ? 0.6 : 1;
    g.save(); g.globalAlpha = dimA;
    if (one) { if (top) { g.fillStyle = c1 === '#ff3a2a' ? '#ff3a2a' : 'rgba(0,0,0,0)'; if (c1 === '#ff3a2a') g.fillRect(cx + 2, cy + 2, cw - 6, rh - 4); }
      _b206Text(g, b, cx + cw / 2 - 1, cy + rh / 2 + 0.5, fs * 1.08, top && c1 === '#ff3a2a' ? '#fff' : lit(top, c1), true); }
    else {
      g.strokeStyle = '#2a2e32'; g.setLineDash([3, 2]); g.beginPath(); g.moveTo(cx + 3, cy + rh / 2); g.lineTo(cx + cw - 5, cy + rh / 2); g.stroke(); g.setLineDash([]);
      _b206Text(g, a, cx + cw / 2 - 1, cy + rh / 4 + 1, fs, lit(top, c1), true);
      _b206Text(g, b, cx + cw / 2 - 1, cy + rh * 3 / 4, fs, lit(bot, c2 || c1), true);
    }
    g.restore();
  }));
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
    const a = map(clamp(val, o.lo, o.hi)), len = R * (i === 0 ? 0.84 : i === 1 ? 0.74 : 0.62);
    if (i > 0) _b206Needle(g, cx, cy, len, a, R * 0.06, cols[i], 0.12);
    if (o.tags) { const [tx, ty] = _pt(cx, cy, len * 0.62, a); g.save(); g.fillStyle = '#000'; g.beginPath(); g.arc(tx, ty, R * 0.09, 0, 7); g.fill(); g.restore(); _b206Text(g, o.tags[i], tx, ty + R * 0.01, R * 0.12, cols[i]); }
  });
  _b206Hub(g, cx, cy, R * 0.08);
}
// ── 일곱 조각 숫자 창(하부 콘솔 무전기 표시창과 같은 주황 숫자 · 꺼진 조각이 엷게 비친다 · 살짝 기울임) ──
//   cx · cy 는 창 가운데 · h 는 창 높이. 글자 수만큼 칸을 잡는다('-' · ' ' 도 한 칸)
const PAN7 = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', ' ': '' };
const PAN7S = { a: [[0.15, 0], [0.85, 0]], b: [[1, 0.08], [1, 0.46]], c: [[1, 0.54], [1, 0.92]], d: [[0.15, 1], [0.85, 1]], e: [[0, 0.54], [0, 0.92]], f: [[0, 0.08], [0, 0.46]], g: [[0.15, 0.5], [0.85, 0.5]] };
function _pan7(g, cx, cy, h, txt, col = '#ff7a33') {
  const s = String(txt), dh = h * 0.62, dw = dh * 0.52, gap = dw * 0.55, w = s.length * dw + (s.length - 1) * gap + h * 0.5;
  g.save();
  g.fillStyle = '#0a0304'; g.fillRect(cx - w / 2, cy - h / 2, w, h);                 // 검은 유리
  g.strokeStyle = '#2a2e32'; g.lineWidth = 1; g.strokeRect(cx - w / 2 + 0.5, cy - h / 2 + 0.5, w - 1, h - 1);
  g.lineCap = 'round'; g.lineWidth = Math.max(1, dh * 0.13);
  let x = cx - w / 2 + h * 0.25;
  const y0 = cy - dh / 2, sk = Math.tan(5 * D2R);
  for (const ch of s) {
    const on = PAN7[ch] === undefined ? '' : PAN7[ch];
    for (const [k, [[ax, ay], [bx, by]]] of Object.entries(PAN7S)) {
      g.strokeStyle = col; g.globalAlpha = on.includes(k) ? 1 : 0.08;
      g.beginPath(); g.moveTo(x + ax * dw + (1 - ay) * dh * sk, y0 + ay * dh); g.lineTo(x + bx * dw + (1 - by) * dh * sk, y0 + by * dh); g.stroke();
    }
    x += dw + gap;
  }
  g.restore();
}
// 선택 속도(A/S 커플러 기준) · 선택 헤딩 — 창에 보일 글
// 선택 속도는 AIRSPEED(A/S)를 걸었을 때만 보인다 — 꺼져 있으면 창이 빈다(꺼진 조각만 엷게)
function panSelSpdTxt() { try { return iasModeOn() ? String(Math.round(selSpd)).padStart(3, ' ') : '   '; } catch (e) { return '   '; } }
// ── 좌(부조종사) · 우(기장) 계기의 고르기 — HSI HDG 버그 · 승강계 VS 버그 ──
//   하부 콘솔 AFCS MASTER(48d plc.master — COP 왼쪽 · PIL 오른쪽) 쪽 값이 커플러(selHdg · selVS)로 간다.
//   다른 쪽은 제 값만 가지고 있다가, MASTER 를 그쪽으로 돌리면 그 값이 커플러로 넘어간다. (CRS 는 NAV 수신기 하나라 함께 쓴다)
const panSel = { L: { hdg: 360, vs: 500 }, R: { hdg: 360, vs: 500 }, init: false };
function panMasterSd() { try { return (typeof plc !== 'undefined' && plc.master === 'COP') ? 'L' : 'R'; } catch (e) { return 'R'; } }
let _panMasterPrev = null;
function panSelSync() {
  const m = panMasterSd();
  try {
    if (!panSel.init) { panSel.init = true; ['L', 'R'].forEach(k => { panSel[k].hdg = ((Math.round(selHdg) + 359) % 360) + 1; panSel[k].vs = Math.round(selVS); }); }
    if (_panMasterPrev && m !== _panMasterPrev) { selHdg = panSel[m].hdg; selVS = panSel[m].vs; try { uiToast(`AFCS MASTER — ${m === 'L' ? 'CO-PILOT(왼쪽)' : 'PILOT(오른쪽)'} 계기의 HDG ${_panHdgMagTxt(panSel[m].hdg)} · V/S ${panSel[m].vs}ft/min 을 커플러로`, '', 2200); } catch (e) { _swallow(e); } }
    else { panSel[m].hdg = ((Math.round(selHdg) + 359) % 360) + 1; panSel[m].vs = Math.round(selVS); }
  } catch (e) { _swallow(e); }
  _panMasterPrev = m;
}
function panSelOf(sd, k) { panSelSync(); return panSel[sd === 'L' ? 'L' : 'R'][k]; }
// 노브 한 칸 — HDG 1° · V/S 100ft/min(±3,000). MASTER 쪽이면 커플러 값(selHdg · selVS)을 바로 옮긴다
function panSelStep(sd, k, d) {
  const m = panMasterSd(), P = panSel[sd === 'L' ? 'L' : 'R'];
  if (k === 'hdg') { if (sd === m) applyDelta('hdg', d); else P.hdg = normA(P.hdg - 1 + d) + 1; }
  else if (k === 'vs') { if (sd === m) selVS = clamp(Math.round((selVS + d * 100) / 100) * 100, -3000, 3000); else P.vs = clamp(P.vs + d * 100, -3000, 3000); }
  if (sd !== m && (k === 'hdg' || k === 'vs')) panSideHint(sd, k);
  panSelSync();
}
// MASTER 가 아닌 쪽 노브 — 그 버그만 움직이고 커플러는 그대로다(실기대로). 왜 돌지 않는지 알린다(5초에 한 번 · 누르고 있어도 한 번)
let _panSideHintT = -1e9;
function panSideHint(sd, k) {
  const now = performance.now(); if (now - _panSideHintT < 5000) return; _panSideHintT = now;
  const me = sd === 'L' ? '부조종사(왼쪽)' : '기장(오른쪽)', mm = panMasterSd() === 'L' ? 'COP(왼쪽)' : 'PIL(오른쪽)';
  const cur = k === 'hdg' ? `HDG ${panSelHdgTxt()}` : `V/S ${Math.round(selVS)}ft/min`;
  try { uiToast(`${me} ${k === 'hdg' ? 'HSI HDG' : '승강계 V/S'} — AFCS MASTER 가 ${mm} 라 커플러로 가지 않습니다(커플러 ${cur}) · 하부 콘솔 AFCS MASTER 를 ${sd === 'L' ? 'COP' : 'PIL'} 로 돌리면 이 값으로`, 'warn', 4000); } catch (e) { _swallow(e); }
}
if (typeof PAN_ON !== 'undefined' && PAN_ON) setInterval(() => { try { panSelSync(); } catch (e) { _swallow(e); } }, 300);   // 판이 안 보여도 MASTER 를 돌리면 커플러로
// 창에는 자북(selHdg · panSel 은 진방위 — 07-sim.js HDG SEL 이 hdgInd 와 견준다) — PFD · FCP 의 HDG 칸과 같게
const _panHdgMagTxt = h => String(((Math.round(toMag(h)) + 359) % 360) + 1).padStart(3, '0');   // (panSelSync 안에서도 — panSelOf 를 다시 부르지 않는다)
function panSelHdgTxt(sd) { try { return _panHdgMagTxt(sd ? panSelOf(sd, 'hdg') : selHdg); } catch (e) { return '---'; } }
// 승강계 — 흰 VS 버그(노브로 고른 승강률) · 5시 노브
const _panVsMap = v => -90 + clamp(v, -2000, 2000) / 2000 * 170;
function _panVsBug(g, cx, cy, R, bug) {
  const a = _panVsMap(bug);
  g.save(); g.translate(cx, cy); g.rotate(a * D2R);
  g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(1.2, R * 0.035); g.globalAlpha = 0.9;
  g.beginPath(); g.moveTo(0, -R * 0.2); g.lineTo(0, -R * 0.8); g.stroke();
  g.globalAlpha = 1; g.fillStyle = '#ffffff'; g.strokeStyle = '#000'; g.lineWidth = 0.8;
  g.beginPath(); g.moveTo(0, -R * 0.8); g.lineTo(-R * 0.09, -R * 0.98); g.lineTo(R * 0.09, -R * 0.98); g.closePath(); g.fill(); g.stroke();
  g.restore();
}
function _panVsKnob(g, cx, cy, R) {
  const [kx, ky] = _pt(cx, cy, R * 1.06, 150);
  g.save(); g.fillStyle = '#0b0c0d'; g.beginPath(); g.arc(kx, ky, R * 0.2, 0, 7); g.fill(); g.fillStyle = '#2c2f33'; g.beginPath(); g.arc(kx, ky, R * 0.15, 0, 7); g.fill();
  g.strokeStyle = '#555a60'; g.lineWidth = 1; for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6; g.beginPath(); g.moveTo(kx + Math.cos(t) * R * 0.15, ky + Math.sin(t) * R * 0.15); g.lineTo(kx + Math.cos(t) * R * 0.2, ky + Math.sin(t) * R * 0.2); g.stroke(); }
  g.fillStyle = '#f2f2f2'; g.beginPath(); g.arc(kx, ky - R * 0.09, R * 0.025 + 0.6, 0, 7); g.fill(); g.restore();
  return [kx, ky];
}
function panVsi(g, cx, cy, R, vs, bug) { b206Vsi(g, cx, cy, R, vs); _panVsBug(g, cx, cy, R, bug); _panVsKnob(g, cx, cy, R); _b206Hub(g, cx, cy, R * 0.08); }
function _panAsi(g, cx, cy, R, ias) {
  // 사진(B514) — 20 이 12시 · 시계 방향으로 190 · 녹색 40~140 · 황색 140~VNE · 빨간 선 = 지금 VNE(150kt 표지)
  //   테 안 12시에 선택 속도 창(A/S 커플러를 걸 때의 속도 · 사이클릭 전후 BEEP 트림으로 1kt) — 바늘 아래에 그린다
  let vne = PAN_LIM.vne; try { vne = simVne(); } catch (e) { _swallow(e); }
  b206RoundGauge(g, cx, cy, R, { lo: 20, hi: 190, a0: 0, a1: 330, maj: 20, min: 10, lab: q => q >= 40 && q % 20 === 0 ? String(q) : null, fs: R * 0.16,
    bands: [[40, Math.min(140, vne), B206_COL.green], [Math.min(140, vne), vne, B206_COL.yellow]], redline: [vne], val: clamp(ias, 20, 190), title: ['KNOTS'], ty: 0.42,
    under: h => _pan7(h, cx, cy - R * 0.42, R * 0.22, panSelSpdTxt()) });
}
function _panRa(g, cx, cy, R, ra) {
  const s = Math.sqrt(clamp(ra, 0, 2500));
  // 사진 — 위 숫자 창(Ft) · 오른쪽 위 DH 노브. 숫자 창은 속도계 · HSI 와 같은 주황 일곱 조각(필라멘트 등 느낌) — 판 위 · 바늘 아래. 끄면 빈다
  const on = (typeof pano === 'undefined' || !pano.sw || pano.sw.radAlt !== 'OFF');
  b206RoundGauge(g, cx, cy, R, { lo: 0, hi: 50, maj: 10, min: 5, lab: q => String(q * q), fs: R * 0.15, val: s, title: ['RAD ALT', 'FT'], bands: [[0, Math.sqrt(150), B206_COL.yellow]],
    under: h => { _pan7(h, cx - R * 0.06, cy - R * 0.37, R * 0.24, on ? String(Math.round(clamp(ra, 0, 2500))).padStart(4, ' ') : '    '); _b206Text(h, 'Ft', cx + R * 0.33, cy - R * 0.37, R * 0.11, '#9aa0a6'); } });
  g.save(); g.fillStyle = '#0b0c0d'; g.beginPath(); g.arc(cx + R * 0.86, cy - R * 0.86, R * 0.13, 0, 7); g.fill(); g.fillStyle = '#4a4f54'; g.beginPath(); g.arc(cx + R * 0.86, cy - R * 0.86, R * 0.09, 0, 7); g.fill(); g.restore();
  _b206Text(g, 'DH', cx + R * 0.86, cy - R * 1.08, R * 0.11, '#9aa0a6');
}
// HSI — 방향지시계 위에 코스 바늘 · 편차 막대(GPS/VOR · 25-b206panel.js b206Cdi)
function _panHsi(g, cx, cy, R, v, win, sd) {
  if (win) { g.save(); g.fillStyle = '#2a1c18'; g.fillRect(cx - R * 1.05, cy - R * 1.08, R * 2.1, R * 2.16); g.restore(); }   // 사진 — 주황빛 HSI 틀(RANGE · COURSE 창)
  const H = sd === 'L' ? v.hdg : v.hdgI;   // 카드 — 기장은 GYRO 1(hdgInd · DG 오차 포함 — HDG 모드가 맞추는 값) · 부조종사는 자기 헤딩(모두 자북)
  b206Dg(g, cx, cy, R, H, sd ? toMag(panSelOf(sd, 'hdg')) : v.hdgBug);   // 그 쪽 HDG 버그(AFCS MASTER 쪽이 커플러) — 선택 헤딩은 진방위로 지니고 자북으로 그린다
  if (sd) _pan7(g, cx, cy - R * 1.08 - R * 0.13, R * 0.24, panSelHdgTxt(sd));   // 12시 — HDG 노브로 고른 헤딩(1° · 누르고 있으면 빨라진다)
  let c = null; try { c = b206Cdi(); } catch (e) { _swallow(e); }
  if (win) {
    let d = null; try { const nv = navRadios && navRadios.NAV1; if (nv && Number.isFinite(nv.lat)) d = distance(S.lat, S.lon, nv.lat, nv.lon); } catch (e) { _swallow(e); }
    const crs = c && c.ok ? Math.round(normA(typeof toMag === 'function' ? toMag(c.crs) : c.crs)) || 360 : null;
    _panDigi(g, cx - R * 1.0, cy - R * 1.04, R * 0.62, R * 0.22, d === null ? '---' : d.toFixed(0), '#ff6a3a');
    _panDigi(g, cx + R * 0.38, cy - R * 1.04, R * 0.62, R * 0.22, crs === null ? '---' : String(crs).padStart(3, '0'), '#ff6a3a');
    _b206Text(g, 'RANGE', cx - R * 0.69, cy - R * 0.74, R * 0.11, '#c9a', false); _b206Text(g, 'COURSE', cx + R * 0.69, cy - R * 0.74, R * 0.11, '#c9a', false);
  }
  if (sd) {   // 사진 — 아래 양쪽 HDG · CRS 노브 · 방위 지침
    _panBrgDraw(g, cx, cy, R, sd);
    [[-1, 'HDG'], [1, 'CRS']].forEach(([s, t]) => { const kx = cx + s * R * 0.86, ky = cy + R * 0.86;   // HSI 틀 아래 두 귀퉁이 안
      g.save(); g.fillStyle = '#0b0c0d'; g.beginPath(); g.arc(kx, ky, R * 0.17, 0, 7); g.fill(); g.fillStyle = '#2c2f33'; g.beginPath(); g.arc(kx, ky, R * 0.13, 0, 7); g.fill(); g.restore();
      _b206Text(g, t, kx, ky, R * 0.1, '#f2f2f2'); });
  }
  if (!c || !c.ok) { _b206Text(g, 'NAV', cx, cy + R * 0.42, R * 0.13, '#e8231c'); return; }
  const crsM = typeof toMag === 'function' ? toMag(c.crs) : c.crs;
  g.save(); g.translate(cx, cy); g.rotate((crsM - H) * D2R);
  g.strokeStyle = '#ffd23a'; g.fillStyle = '#ffd23a'; g.lineWidth = R * 0.05;
  g.beginPath(); g.moveTo(0, -R * 0.62); g.lineTo(0, -R * 0.30); g.moveTo(0, R * 0.30); g.lineTo(0, R * 0.62); g.stroke();
  g.beginPath(); g.moveTo(0, -R * 0.72); g.lineTo(-R * 0.07, -R * 0.60); g.lineTo(R * 0.07, -R * 0.60); g.closePath(); g.fill();
  g.strokeStyle = '#ff5ad8'; g.lineWidth = R * 0.05; const dx = clamp(c.dev, -1, 1) * R * 0.30;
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
const PAN_CAP_BOX = { x: 452, y: 50, cw: 33, rh: 24 };   // 배치도 — NR(왼쪽) · 예비 자세계(오른쪽) 사이 가운데
function _panCapDraw(g, on) {
  const { x, y, cw, rh } = PAN_CAP_BOX, T = panTest, D = panDim;
  _panFrame(g, x - 4, y - 16, cw * 9 + 8, rh * 3 + 20, 'CAUTION ADVISORY PANEL 7α');
  const hh = rh / 2 - 1;
  const btn = (bx, by, txt, act) => { g.save(); g.fillStyle = act ? '#4a5058' : '#2c3035'; g.fillRect(bx, by, cw - 2, rh - 2); g.strokeStyle = '#6b737b'; g.strokeRect(bx + 0.5, by + 0.5, cw - 3, rh - 3);
    g.fillStyle = '#e8ecef'; g.font = `bold 12px ${B206_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, bx + cw / 2 - 1, by + rh / 2); g.restore(); };
  btn(x, y, 'TEST', T);
  _panLamp(g, x, y + rh, cw - 2, hh, '', false, '#3cff6a', D);
  _panLamp(g, x, y + rh + hh + 1, cw - 2, hh, 'LAND LT', T || pano.ldgLt !== 'OFF', '#3cff6a', D);   // 착륙등(컬렉티브)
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
// ── 전기 관리 패널(교범 7.8 Figure 5 · 6) — 계기판 가운데 아래 · 누르면 48e ocDo · 상태는 pano.el ──
const PAN_EL = { x: 296, y: 640, w: 608, h: 98, cy: 698 };   // 전기판의 제 좌표(그릴 때 PAN_EL_T 로 옮겨 줄인다)
const PAN_EL_T = { x: 378, y: 376, k: 0.73 };   // 배치도 — 가운데 콘솔 바로 아래 · 콘솔 폭의 9할
const _panElMap = r => [PAN_EL_T.x + (r[0] - PAN_EL.x) * PAN_EL_T.k, PAN_EL_T.y + (r[1] - PAN_EL.y) * PAN_EL_T.k, r[2] * PAN_EL_T.k, r[3] * PAN_EL_T.k];
const PAN_EL_SW = [['inv1', 'INV 1', ['ON', 'OFF', 'TRF']], ['gen1', 'GEN 1', ['RST', 'ON', 'OFF']], ['bat1', 'BAT RLY1', ['ON', '', 'OFF']], ['bat2', 'BAT RLY2', ['ON', '', 'OFF']],
  ['gen2', 'GEN 2', ['RST', 'ON', 'OFF']], ['inv2', 'INV 2', ['ON', 'OFF', 'TRF']], ['alt', 'ALT', ['RST', 'ON', 'OFF']]];
const _panElX = i => 330 + i * 50;
function _panElPos(k, v) {   // 레버 자리 −1 위 · 0 가운데 · 1 아래
  if (k === 'inv1' || k === 'inv2') return { ON: -1, OFF: 0, TRF: 1 }[v] ?? -1;
  if (k === 'bat1' || k === 'bat2') return v === 'ON' ? -1 : 1;
  return (v || 'ON') === 'OFF' ? 1 : 0;   // GEN · ALT — RST(위)는 눌렀다 놓는 자리
}
function _panTog(g, cx, cy, pos, col = '#d9dcdf') {
  g.save(); g.fillStyle = '#0e0f10'; g.beginPath(); g.arc(cx, cy, 9, 0, 7); g.fill(); g.fillStyle = '#5c6268'; g.beginPath(); g.arc(cx, cy, 6, 0, 7); g.fill();
  g.strokeStyle = col; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy + pos * 17 + (pos ? 0 : -3)); g.stroke();
  g.fillStyle = col; g.beginPath(); g.arc(cx, cy + pos * 17 + (pos ? 0 : -3), 3.6, 0, 7); g.fill(); g.restore();
}
function _panElecDraw(g) {
  const E = (typeof pano !== 'undefined' && pano.el) || {}, now = performance.now(), U = (() => { try { return ocUi; } catch (e) { return {}; } })(), { x, y, w, h, cy } = PAN_EL;
  _panFrame(g, x, y, w, h, 'ELECTRICAL MANAGEMENT');
  PAN_EL_SW.forEach(([k, t, L], i) => {
    const cx = _panElX(i); _b206Text(g, t, cx, cy - 30, 7.5, PAN_COL.label);
    L.forEach((s, j) => { if (s) _b206Text(g, s, cx + 12, cy - 15 + j * 15, 6.2, '#8a9299', false, 'left'); });
    _panTog(g, cx, cy, _panElPos(k, E[k]));
  });
  // EMERG RESET · SHED BUS(덮개) · DC/AC 셀렉터 + 측정 창 · EMERGENCY CUT OFF(덮개)
  _b206Text(g, 'EMERG', 680, cy - 34, 7, PAN_COL.label); _b206Text(g, 'RESET', 680, cy - 26, 7, PAN_COL.label);
  g.save(); g.fillStyle = '#0e0f10'; g.beginPath(); g.arc(680, cy, 10, 0, 7); g.fill(); g.fillStyle = '#9aa0a6'; g.beginPath(); g.arc(680, cy, 7, 0, 7); g.fill(); g.restore();
  _b206Text(g, 'SHED BUS', 728, cy - 30, 7.5, PAN_COL.label); _b206Text(g, 'SHED', 740, cy - 15, 6.2, '#8a9299', false, 'left'); _b206Text(g, 'NORM', 740, cy + 15, 6.2, '#8a9299', false, 'left');
  _panTog(g, 728, cy, E.shed === 'SHED' ? -1 : 1);
  if (E.shed !== 'SHED') { const open = (U.shed || 0) > now; g.save(); g.globalAlpha = open ? 0.35 : 0.85; g.fillStyle = '#c22a1c'; g.fillRect(719, open ? cy - 34 : cy - 22, 18, open ? 10 : 44); g.restore(); }
  const ang = ((typeof PAN_EL_ANG !== 'undefined' && PAN_EL_ANG[E.meter]) ?? -90) * D2R;
  _b206Text(g, 'DC · AC', 790, cy - 34, 7.5, PAN_COL.label);
  g.save(); g.fillStyle = '#0e0f10'; g.beginPath(); g.arc(790, cy - 6, 14, 0, 7); g.fill(); g.strokeStyle = '#f2f2f2'; g.lineWidth = 3; g.beginPath(); g.moveTo(790, cy - 6); g.lineTo(790 + Math.sin(ang) * 11, cy - 6 - Math.cos(ang) * 11); g.stroke();
  g.fillStyle = '#071a0c'; g.fillRect(752, cy + 14, 76, 18); g.restore();
  let m = ''; try { m = panElMeter(); } catch (e) { _swallow(e); }
  _b206Text(g, m, 790, cy + 23, 8.5, '#c8ff9a', true);
  _b206Text(g, 'EMERGENCY', 866, cy - 34, 7, PAN_COL.label); _b206Text(g, 'CUT OFF', 866, cy - 26, 7, PAN_COL.label);
  g.save(); g.fillStyle = '#1a1a1b'; g.fillRect(842, cy - 9, 48, 18); g.fillStyle = E.cut ? '#c22a1c' : '#d9dcdf'; g.fillRect(E.cut ? 860 : 845, cy - 6, E.cut ? 12 : 42, 12);
  if (!E.cut) { const open = (U.cut || 0) > now; g.globalAlpha = open ? 0.35 : 0.85; g.fillStyle = '#c22a1c'; g.fillRect(840, open ? cy - 22 : cy - 13, 52, open ? 8 : 26); } g.restore();
}
const PAN_HIT = { test: [PAN_CAP_BOX.x, PAN_CAP_BOX.y, PAN_CAP_BOX.cw, PAN_CAP_BOX.rh], dim: [PAN_CAP_BOX.x, PAN_CAP_BOX.y + PAN_CAP_BOX.rh * 2, PAN_CAP_BOX.cw, PAN_CAP_BOX.rh],
  gear: [540, 290, 62, 78], hydAux: [540, 140, 62, 48], lgPump: [540, 188, 62, 48], harpoon: [PAN_W - 342 + 96, 66, 40, 13],
  zcap: [PAN_CAP_BOX.x + PAN_CAP_BOX.cw, PAN_CAP_BOX.y, PAN_CAP_BOX.cw * 8, PAN_CAP_BOX.rh * 3], z9a: [608, 138, 92, 232] };   // 7α · 9α 를 누르면 크게(48c)
PAN_EL_SW.forEach(([k], i) => { PAN_HIT['el:' + k] = _panElMap([_panElX(i) - 16, PAN_EL.cy - 24, 32, 48]); });
[[10, 'L'], [PAN_W - 342, 'R']].forEach(([ox, sd]) => {   // HSI 아래 셀렉터 · HSI HDG · CRS 노브(좌우 반쪽 = − · +)
  ['b1', 'b2', 'crs'].forEach(k => { PAN_HIT[`nav:${k}:${sd}`] = [ox + PAN_NAVSEL[k] - 12, 318, 24, 24]; });
  { const [kx, ky] = _pt(ox + 284, PAN_SIDE.r2, PAN_SIDE.sr * 1.06, 150); PAN_HIT['vsi:vs:' + sd] = [kx - 10, ky - 10, 20, 20]; }   // 승강계 5시 노브
  PAN_HIT['hsi:hdg:' + sd] = [ox + 168 - PAN_SIDE.hsiR * 0.86 - 11, PAN_SIDE.hsiY + PAN_SIDE.hsiR * 0.86 - 11, 22, 22]; PAN_HIT['hsi:crs:' + sd] = [ox + 168 + PAN_SIDE.hsiR * 0.86 - 11, PAN_SIDE.hsiY + PAN_SIDE.hsiR * 0.86 - 11, 22, 22];
});
// 시계 5시 노브(_panClkHit 은 _panClock 아래 — 함수 선언이라 여기서 부를 수 있다)
_panClkHit('L', 10 + PAN_SIDE.clkX, PAN_SIDE.clkY, PAN_SIDE.clkR); _panClkHit('R', PAN_W - 342 + PAN_SIDE.clkX, PAN_SIDE.clkY, PAN_SIDE.clkR);   // (가운데 시계는 배치도에 없어 뺐다)
Object.assign(PAN_HIT, { 'el:reset': _panElMap([666, PAN_EL.cy - 14, 28, 28]), 'el:shed': _panElMap([712, PAN_EL.cy - 24, 32, 48]), 'el:meter': _panElMap([772, PAN_EL.cy - 22, 36, 32]), 'el:cut': _panElMap([838, PAN_EL.cy - 16, 56, 32]) });
// 9α 작은 반원 계기 — 위쪽 반원(−115° ~ +115°) · 녹색 · 황색 · 빨강 띠 · 바늘
function _panMini(g, cx, cy, r, o) {
  const map = _lin(o.lo, o.hi, -115, 115);
  g.save(); g.fillStyle = '#0b0b0c'; g.beginPath(); g.arc(cx, cy, r + 3, Math.PI * 0.85, Math.PI * 2.15); g.closePath(); g.fill(); g.restore();
  for (const b of (o.bands || [])) _b206Arc(g, cx, cy, r * 0.88, map(b[0]), map(b[1]), b[2], r * 0.14);
  for (let q = o.lo; q <= o.hi + 1e-6; q += o.maj) { _b206Radial(g, cx, cy, r * 0.72, r * 0.95, map(q), B206_COL.mark, 1.2); if (o.lab) { const t = o.lab(q); if (t) { const [tx, ty] = _pt(cx, cy, r * 0.52, map(q)); _b206Text(g, t, tx, ty, r * 0.26, B206_COL.mark); } } }
  _b206Needle(g, cx, cy, r * 0.9, map(clamp(o.val, o.lo, o.hi)), r * 0.1, B206_COL.needle, 0);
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
    _b206Text(g, t, x + w / 2, cy + r * 0.62, Math.min(8, rh * 0.21), PAN_COL.label);
    if (i < rows.length - 1) { g.save(); g.strokeStyle = '#1b1d20'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 8, y + 10 + rh * (i + 1)); g.lineTo(x + w - 8, y + 10 + rh * (i + 1)); g.stroke(); g.restore(); }
  });
}
// 숫자 창(녹색 7세그먼트 느낌)
let panDmeTxt = { id: '', d: null };
const SEG7_COL_PAN = '#ff7a33';   // 무전기 필라멘트 주황(60-seg7.js SEG7_COL 과 같다)   // DME 42 창에 지금 쓴 것(검사가 읽는다)
function _panDigi(g, x, y, w, h, txt, col = '#3cff6a') {
  g.save(); g.fillStyle = '#050806'; g.fillRect(x, y, w, h); g.strokeStyle = '#2a2e32'; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  g.fillStyle = col; g.font = `bold ${Math.round(h * 0.72)}px 'Courier New', monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x + w / 2, y + h / 2 + 1); g.restore();
}
function _panPlacard(g, x, y, w, txt) { g.save(); g.fillStyle = '#e8d9a0'; g.fillRect(x, y, w, 12); g.fillStyle = '#222'; let fs = 7; g.font = `bold ${fs}px ${B206_FONT}`; while (fs > 4.5 && g.measureText(txt).width > w - 4) { fs -= 0.25; g.font = `bold ${fs}px ${B206_FONT}`; } g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x + w / 2, y + 6.5); g.restore(); }   // 글이 길면 판 폭에 맞게 줄인다
// 큰 화면(가운데 왼쪽 · 다기능 표시기) — 항법 요약
// 가운데 왼쪽 화면 — 흰수리 MAP 창과 같은 지도(15b-ckpit.js ckMapDraw — 위성 사진 · 기수 위 · 비행계획 · 내 기체)
//   지도를 그릴 수 없는 곳(조종석 파일이 없을 때)에서만 예전의 항법 글자
function _panMfd(g, x, y, w, h, v) {
  g.save(); g.fillStyle = '#16181a'; g.fillRect(x - 8, y - 8, w + 16, h + 40); g.fillStyle = '#020403'; g.fillRect(x, y, w, h);
  let drew = false;
  if (typeof ckMapDraw === 'function') { try { ckMapDraw(g, x, y, w, h, { cors: true }); drew = true; } catch (e) { _swallow(e); } }   // CORS 타일만 — 판 캔버스의 픽셀을 읽는 곳(검사 · 확대)이 막히지 않게
  if (!drew) {
    g.fillStyle = '#3cff6a'; g.font = `bold 13px 'Courier New', monospace`; g.textAlign = 'left'; g.textBaseline = 'top';
    let n = null; try { n = _gnsNav(); } catch (e) { _swallow(e); }
    const L = [`HDG ${String(Math.round(v.hdg)).padStart(3, '0')}  GS ${Math.round(S.spd || 0)}kt`, `ALT ${Math.round(v.alt)}ft  RA ${Math.round(v.ra)}`,
      n ? `WPT ${n.wpt}` : 'NO FPL', n ? `DIS ${n.dis}nm  ETE ${n.ete}` : '', n ? `DTK ${n.dtk}  TRK ${n.trk}` : '', `FUEL ${Math.round(v.fuelLb)}lb`];
    L.forEach((t, i) => g.fillText(t, x + 8, y + 8 + i * 20));
  }
  g.fillStyle = '#2a2e32'; for (let i = 0; i < 5; i++) g.fillRect(x + 6 + i * (w - 12) / 5, y + h + 10, (w - 12) / 5 - 6, 16);
  // AFCS STRIP(APM 2010) — 위: 축마다 걸린 모드(COLL · LAT · PIT) / 아래: 무장(ARM) · 기본 모드(ATT · SAS) · 선회 조화(CT)
  try {
    if (typeof panAfcsStrip === 'function') {
      const A = panAfcsStrip(), sh = 26, cw = w / 3;
      g.fillStyle = 'rgba(0,0,0,0.72)'; g.fillRect(x, y, w, sh); g.strokeStyle = '#3a4048'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, sh - 1);
      g.beginPath(); g.moveTo(x + cw, y); g.lineTo(x + cw, y + sh); g.moveTo(x + cw * 2, y); g.lineTo(x + cw * 2, y + sh); g.stroke();
      const cell = (i, top, bot, col) => { g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = `bold ${clamp(cw / 6, 7, 10)}px 'Courier New', monospace`; g.fillStyle = top ? col : '#556066'; g.fillText(top || '----', x + cw * i + cw / 2, y + 9);
        g.font = `bold ${clamp(cw / 7.5, 6, 8)}px 'Courier New', monospace`; g.fillStyle = '#e8eaec'; g.fillText(bot, x + cw * i + cw / 2, y + 20); };
      cell(0, A.coll, A.armC ? A.armC : 'COLL', A.coll === 'FLY-UP' ? '#ff3a2a' : '#3cff6a');
      cell(1, A.lat, A.armL ? A.armL : 'LAT', '#3cff6a');
      cell(2, A.pit, (A.basic === 'SAS' ? 'SAS' : 'ATT') + (A.coord ? ' CT' : ''), A.pit === 'SAS' ? '#ffb000' : '#3cff6a');
    }
  } catch (e) { _swallow(e); }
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
  // 판(배치도) — 좌우 계기판은 바깥 위 · 아래 모서리를 비스듬히 깎고, 가운데 콘솔은 제 테(나사 줄)로 한 단 올라선다 ·
  //   아래 가운데로 전기 관리 판이 내려오고 그 양옆에 둥근 환기구
  g.save(); g.fillStyle = PAN_COL.panel; g.beginPath();
  g.moveTo(10, 96); g.lineTo(78, 8); g.lineTo(PAN_W - 78, 8); g.lineTo(PAN_W - 10, 96);
  g.lineTo(PAN_W - 10, 318); g.lineTo(PAN_W - 62, 370); g.lineTo(884, 370); g.quadraticCurveTo(884, PAN_H - 4, 840, PAN_H - 4);
  g.lineTo(360, PAN_H - 4); g.quadraticCurveTo(316, PAN_H - 4, 316, 370); g.lineTo(62, 370); g.lineTo(10, 318); g.closePath(); g.fill();
  g.strokeStyle = PAN_COL.edge; g.lineWidth = 4; g.stroke();
  g.fillStyle = PAN_COL.screw; for (const [sx, sy] of [[40, 80], [PAN_W - 40, 80], [36, 330], [PAN_W - 36, 330]]) { g.beginPath(); g.arc(sx, sy, 4, 0, 7); g.fill(); }
  // 가운데 콘솔 — 한 단 밝은 테 · 테 둘레 나사 줄(배치도의 점선)
  g.fillStyle = '#23262a'; g.beginPath(); g.roundRect ? g.roundRect(342, 2, 516, 370, 10) : g.rect(342, 2, 516, 370); g.fill();
  g.strokeStyle = '#4a5056'; g.lineWidth = 3; g.stroke();
  g.fillStyle = '#6b7178'; for (let sx = 362; sx <= 840; sx += 40) for (const sy of [6, 368]) { g.beginPath(); g.arc(sx, sy, 2, 0, 7); g.fill(); }
  for (let sy = 30; sy <= 350; sy += 40) for (const sx of [346, 854]) { g.beginPath(); g.arc(sx, sy, 2, 0, 7); g.fill(); }
  // 환기구(둥근 — 배치도 아래 양옆)
  for (const vx of [348, 852]) { const vy = 412; g.fillStyle = '#060708'; g.beginPath(); g.arc(vx, vy, 26, 0, 7); g.fill(); g.strokeStyle = '#3a3f44'; g.lineWidth = 3; g.stroke();
    g.strokeStyle = '#25292d'; g.lineWidth = 2; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(vx - 20, vy + i * 8); g.lineTo(vx + 20, vy + i * 8); g.stroke(); }
    g.fillStyle = '#2c3035'; g.beginPath(); g.arc(vx, vy, 7, 0, 7); g.fill(); }
  g.restore();
  // ALARM REPEATER 17α a(왼쪽 · 부조종사) · b(오른쪽 · 기장) — LIMIT · ALARM
  // 비행 계기 — 왼쪽(부조종사) · 오른쪽(기장): 속도계 · 자세계 · 고도계 / 전파고도계 · HSI · 승강계 / 시계(· RMI)
  const side = (ox, pilot) => {
    // 사진(부조종사석) — 자세계 위에 LIMIT · ALARM(17α 되풀이) 과 AP 주의등 · 속도계 위 VNE 표지
    // 배치도 — 위 가운데 LIMIT · ALARM · AP ANNUNCIATOR(FDC 155) · 기장은 왼쪽 위 TACHY ROTOR TRIPLE(NR + 2 NTL) · HRPN
    const P = PAN_SIDE;
    _panLamp(g, ox + 120, 4, 44, 13, 'LIMIT', T || M.limit, '#ffb000', panDim); _panLamp(g, ox + 172, 4, 44, 13, 'ALARM', T || M.alarm, '#ff3a2a', panDim);
    _panApAnn(g, ox + 96, 22, 150, 40);
    if (pilot) { panRpmDraw(g, ox + 50, 44, 34, v); _panPlacard(g, ox + 236, 66, 90, `VNE LIMITED TO ${_PP.vnePlacard || _PP.vne} kt I.A.S.`); }
    else _panPlacard(g, ox + 6, 66, 88, `VNE LIMITED TO ${_PP.vnePlacard || _PP.vne} kt I.A.S.`);
    _panAsi(g, ox + 50, P.r1, P.sr, v.ias);
    b206Attitude(g, ox + 168, P.r1, P.adiR, v.pit, v.bnk);
    try { if (typeof panFdDraw === 'function') panFdDraw(g, ox + 168, P.r1, P.adiR); } catch (e) { _swallow(e); }   // FDC 155 비행지시 막대(48c)
    b206Altimeter(g, ox + 284, P.r1, P.sr, v.alt, v.baro);
    _panRa(g, ox + 50, P.r2, P.sr * 0.92, v.ra);
    _panHsi(g, ox + 168, P.hsiY, P.hsiR, v, true, pilot ? 'R' : 'L');
    panVsi(g, ox + 284, P.r2, P.sr, v.vs, panSelOf(pilot ? 'R' : 'L', 'vs'));   // 흰 VS 버그 · 5시 노브
    _panClock(g, ox + P.clkX, P.clkY, P.clkR, pilot ? 'R' : 'L');
    if (pilot) { let rel = null; try { rel = b206RmiRel(); } catch (e) { _swallow(e); } b206Rmi(g, ox + 290, 298, 34, v.hdg, rel || {}); }
    _panPlacard(g, ox + 6, 334, 72, '시계태엽을감지마시오');
    // HSI 아래 — 방위 지침 · 코스 소스 셀렉터 판(좁게)
    _panNavSel(g, ox, pilot ? 'R' : 'L');
    _b206Text(g, pilot ? 'PILOT' : 'COPILOT', ox + 165, 362, 8, PAN_COL.label);
  };
  side(10, false); side(PAN_W - 342, true);
  // 가운데 위 — 7α · 예비 자세계(+ MARKER O · M · I) · ROTOR RPM(NR · NTL 1 · 2 — rpm)
  // ── 가운데 콘솔(배치도 · Instrument panel) ──
  //   위 줄: NR TACHY ROTOR(네모 테) · PITCH · ROLL · YAW 작은 계기 셋 / CAUTION ADVISORY 7α(TEST · DIM) · 예비 자세계(네모 테 · 노브) · MARKER(세로 띠)
  //   가로 나사 띠 · 아래: 큰 화면 · HYD AUX · L.G. PUMP(등 · 스위치) · 바퀴 위치(둥근 창) · 바퀴 레버 · 9α · NG 1 · NG 2(숫자 창) · JAUGEUR DOUBLE · COUPLE METRE · DME 42
  const bezel = (bx, by, bw, bh) => { g.save(); g.fillStyle = '#17191c'; g.fillRect(bx, by, bw, bh); g.strokeStyle = '#4a5056'; g.lineWidth = 2; g.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
    g.fillStyle = '#7a8087'; for (const [sx, sy] of [[bx + 7, by + 7], [bx + bw - 7, by + 7], [bx + 7, by + bh - 7], [bx + bw - 7, by + bh - 7]]) { g.beginPath(); g.arc(sx, sy, 2.6, 0, 7); g.fill(); } g.restore(); };
  bezel(350, 32, 92, 92);
  if (!panNoRpm) panRpmDraw(g, PAN_RPM.x, PAN_RPM.y, PAN_RPM.r, v);
  // PITCH · ROLL · YAW — 자동비행 작동기(트림) 자리 계기 셋(7α 위)
  _panFrame(g, 500, 2, 204, 28, '');
  { let tp = 0, tr = 0, ty = 0; try { tp = simTrim.pitch; tr = simTrim.roll; } catch (e) { _swallow(e); } try { ty = typeof simYawRate === 'number' ? simYawRate / 20 : 0; } catch (e) { _swallow(e); }
    [['PITCH', 548, -tp * 4], ['ROLL', 614, tr * 4], ['YAW', 680, ty]].forEach(([t, cx, val]) => {
      g.save(); g.fillStyle = '#0b0b0c'; g.beginPath(); g.arc(cx, 16, 11, 0, 7); g.fill(); g.strokeStyle = '#5a6066'; g.lineWidth = 1.5; g.stroke(); g.restore();
      _b206Radial(g, cx, 16, 7, 10, 0, B206_COL.mark, 1.2); _b206Needle(g, cx, 16, 9, clamp(val, -1, 1) * 70, 1.4, B206_COL.needle, 0); _b206Hub(g, cx, 16, 1.6);
      _b206Text(g, t, cx - 14, 17, 6, PAN_COL.label, true, 'right'); });
  }
  _panCapDraw(g, on);
  // 예비 자세계 — 네모 테 · 오른쪽 아래 맞춤 노브
  bezel(754, 32, 80, 92);
  b206Attitude(g, 794, 74, 32, v.pit, v.bnk);
  g.save(); g.fillStyle = '#2c3035'; g.beginPath(); g.arc(823, 113, 6, 0, 7); g.fill(); g.strokeStyle = '#6b737b'; g.stroke(); g.restore();
  _b206Text(g, 'STBY', 794, 26, 7, PAN_COL.label);
  // MARKER — 세로 띠(글자 세로 · 등 O · M · I)
  _panFrame(g, 836, 32, 18, 92, '');
  [...'MARKER'].forEach((c, i) => _b206Text(g, c, 845, 39 + i * 6.6, 6, PAN_COL.label));
  ['O', 'M', 'I'].forEach((t, i) => _panLamp(g, 838, 80 + i * 14, 14, 12, t, T, ['#3a7bff', '#ffb000', '#f2f2f2'][i], panDim));
  // 가로 나사 띠(위 줄 · 아래 칸 사이)
  g.save(); g.fillStyle = '#2b2f33'; g.fillRect(346, 128, 508, 8); g.fillStyle = '#6b7178'; for (let sx = 366; sx <= 840; sx += 36) { g.beginPath(); g.arc(sx, 132, 2, 0, 7); g.fill(); } g.restore();
  // 아래 칸 — 큰 화면(왼쪽)
  _panMfd(g, PAN_MAP.x, PAN_MAP.y, PAN_MAP.w, PAN_MAP.h, v);
  // HYD AUX · L.G. PUMP — 한 판에 둘(둥근 등 · 토글: 위 NORM · 아래 BY PASS / EMERG)
  _panFrame(g, 540, 138, 62, 98, '');
  [['HYD AUX', pano.hydAux, 'BY PASS', 140], ['L.G. PUMP', pano.lgPump, 'EMERG', 188]].forEach(([t, st, alt, yy]) => {
    _b206Text(g, t, 571, yy + 6, 6.5, PAN_COL.label);
    const lit = st !== 'NORM';
    g.save(); g.fillStyle = lit ? '#ffb000' : '#0e0f10'; g.beginPath(); g.arc(556, yy + 24, 7, 0, 7); g.fill(); g.strokeStyle = '#5a6066'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = '#9aa0a6'; g.beginPath(); g.arc(586, yy + 24, 5, 0, 7); g.fill();
    g.strokeStyle = '#dfe3e6'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(586, yy + 24); g.lineTo(586, yy + (lit ? 35 : 13)); g.stroke(); g.restore();
    _b206Text(g, lit ? alt : 'NORM', 571, yy + 42, 6, lit ? '#ffb000' : '#aaa');
  });
  // 바퀴 위치 — 둥근 창 셋(내려 잠기면 녹색)
  const dn = pano.gear === 'DN';
  g.save(); g.fillStyle = '#17191c'; g.beginPath(); g.arc(571, 262, 22, 0, 7); g.fill(); g.strokeStyle = '#4a5056'; g.lineWidth = 2; g.stroke(); g.restore();
  [[560, 257], [571, 252], [582, 257]].forEach(([gx, gy]) => { g.save(); g.fillStyle = dn ? '#3cff6a' : '#3a3f44'; g.beginPath(); g.moveTo(gx - 3, gy - 5); g.lineTo(gx + 3, gy - 5); g.lineTo(gx + 3, gy + 1); g.lineTo(gx + 6, gy + 1); g.lineTo(gx, gy + 8); g.lineTo(gx - 6, gy + 1); g.lineTo(gx - 3, gy + 1); g.closePath(); g.fill(); g.restore(); });
  _b206Text(g, dn ? 'DOWN' : 'UP', 571, 276, 6, PAN_COL.label);
  // 바퀴 레버 — 네모 상자(배치도)
  _panFrame(g, 540, 288, 62, 80, '');
  _b206Text(g, 'L/G', 550, 296, 6.5, PAN_COL.label, true, 'left');
  g.save(); g.fillStyle = '#0b0b0c'; g.fillRect(566, 300, 10, 62); g.fillStyle = '#9aa0a6'; g.fillRect(568, dn ? 326 : 302, 6, 34); g.fillStyle = '#dfe3e6'; g.beginPath(); g.ellipse(571, dn ? 358 : 304, 11, 7, 0, 0, 7); g.fill(); g.restore();
  // MULTIPLE INDICATOR 9α(작은 계기 줄)
  _pan9a(g, 608, 138, 92, 232, v);
  // 오른쪽 — NG 1 · NG 2(숫자 창) / JAUGEUR DOUBLE(연료량) · COUPLE METRE(토크) / DME 42
  [[1, 742], [2, 818]].forEach(([n, cx]) => {
    _panTwin(g, cx, 172, 32, { lo: 0, hi: 110, maj: 10, min: 5, lab: q => q % 20 === 0 ? String(q) : null, fs: 7,
      bands: [[60, 100, B206_COL.green], [100, PAN_LIM.ngMax, B206_COL.yellow]], redline: [PAN_LIM.ngMax], title: [`NG ${n} %`], ty: 0.62 }, [v['e' + n].ng]);
    _panDigi(g, cx - 16, 184, 32, 11, v['e' + n].ng.toFixed(1));
  });
  // 연료량 — 1번 바늘 = 1 묶음(앞 탱크 + 왼쪽 탱크 · 엔진 1) · 2번 바늘 = 2 묶음(뒤 탱크 + 오른쪽 탱크 · 엔진 2) · 묶음마다 454kg(≈1,000lb)
  const fq = (k, all) => { const kg = Number.isFinite(v[k]) ? v[k] : (v.fuelLb || 0) * 0.4536 / 2; return clamp(kg / 0.4536 / 100, 0, 10); };
  _panTwin(g, 742, 246, 34, { lo: 0, hi: 10, maj: 1, min: 0.5, lab: q => Number.isInteger(q) && q % 2 === 0 ? String(q) : null, fs: 7,
    bands: [[0, 1.3, B206_COL.yellow]], title: ['lbs ×100', 'FUEL QUANTITY'], ty: 0.36, tags: ['1', '2'] }, [fq('fuelFwd'), fq('fuelAft')]);
  _panTwin(g, 818, 246, 34, { lo: 0, hi: 120, maj: 10, min: 5, lab: q => q % 20 === 0 ? String(q) : null, fs: 7,
    bands: [[0, PAN_LIM.tqCont, B206_COL.green], [PAN_LIM.tqCont, PAN_LIM.tqMax, B206_COL.yellow]], redline: [PAN_LIM.tqMax], title: ['TORQUE %'], ty: 0.62, tags: ['1', '2'] }, [v.e1.tq, v.e2.tq]);
  _panDigi(g, 802, 258, 32, 11, Math.max(v.e1.tq, v.e2.tq).toFixed(1));
  // DME 42 — 팔각 테 · 아래 작은 단추 셋
  g.save(); g.fillStyle = '#1b1d20'; g.strokeStyle = '#4a5056'; g.lineWidth = 2; g.beginPath();
  [[726, 290], [834, 290], [846, 300], [846, 352], [834, 362], [726, 362], [714, 352], [714, 300]].forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath(); g.fill(); g.stroke(); g.restore();
  _b206Text(g, 'DME 42', 780, 299, 7.5, PAN_COL.label);
  // 숫자 왼쪽 — NAV1 에 맞춘 국 이름(YAG 등 · 01b-state-nav.js navRadios) · 오른쪽 — 거리(NM). 국을 못 찾으면 이름 없이 '---.-'
  { let d = null, id = ''; try { const nv = navRadios && navRadios.NAV1; if (nv && Number.isFinite(nv.lat)) { id = String(nv.id || '').toUpperCase().slice(0, 4); d = distance(S.lat, S.lon, nv.lat, nv.lon); } } catch (e) { _swallow(e); }
    // 무전기 주파수와 같은 주황 필라멘트 — 거리는 일곱 조각(60-seg7.js seg7Draw) · 국 이름(글자)은 같은 주황 빛 글자
    const dTxt = d === null ? '---.-' : (d >= 1000 ? '999.9' : d.toFixed(1));
    if (typeof seg7Draw === 'function') {
      seg7Draw(g, 734, 307, 92, 26, '', { glare: false });                                  // 검은 유리 창
      seg7Draw(g, 770, 309, 54, 22, dTxt, { glass: false, align: 'right', pad: 2 });
    } else { _panDigi(g, 734, 308, 92, 22, dTxt, '#ff7a33'); }
    if (id) { g.save(); g.fillStyle = SEG7_COL_PAN; g.shadowColor = 'rgba(255,122,51,0.85)'; g.shadowBlur = 3; g.textBaseline = 'middle'; g.textAlign = 'left';
      g.font = `bold 12px 'DIN Condensed', 'Arial Narrow', 'Roboto Condensed', sans-serif`; g.fillText(id, 739, 321); g.restore(); }
    if (typeof seg7Draw === 'function') seg7Draw(g, 734, 307, 92, 26, '', { bg: false });   // 덮개 유리 빛(숫자 위)
    panDmeTxt = { id, d: d === null ? null : +d.toFixed(1) }; }
  [752, 780, 808].forEach(bx => { g.save(); g.fillStyle = '#2c3035'; g.beginPath(); g.arc(bx, 346, 4.5, 0, 7); g.fill(); g.strokeStyle = '#6b737b'; g.stroke(); g.restore(); });
  // HARPOON — 배치도대로 기장 계기판 왼쪽 위(HRPN) · ARMED(녹색) · 갑판에 걸림 LOCKED(황색) · 누르면 ARMED ⇄ 풀림(48c)
  { const hp = typeof pans !== 'undefined' ? pans.harp : 'OFF', hb = PAN_HIT.harpoon;
    _panLamp(g, hb[0], hb[1], hb[2], hb[3], hp === 'LOCKED' ? 'HRPN LK' : 'HRPN', T || hp !== 'OFF', hp === 'ARMED' ? '#3cff6a' : '#ffb000', panDim); }
  g.save(); g.translate(PAN_EL_T.x, PAN_EL_T.y); g.scale(PAN_EL_T.k, PAN_EL_T.k); g.translate(-PAN_EL.x, -PAN_EL.y); _panElecDraw(g); g.restore();   // 가운데 아래(배치도 — 콘솔 폭 안으로 줄여) — 전기 관리 패널(INV · GEN · BAT RLY · ALT · EMERG RESET · SHED BUS · DC/AC · EMERGENCY CUT OFF)
  try { if (typeof panLightDim === 'function') panLightDim(g); } catch (e) { _swallow(e); }        // 계기 조명 노브(48c)
  try { if (typeof panZoomDraw === 'function') panZoomDraw(g, v, on); } catch (e) { _swallow(e); }   // 7α · 9α 확대(48c)
  g.restore();
}
// 3D 화면에 겹친 계기(계기 ON) — 여섯: 속도계 · 자세계 · 고도계 / 토크(겹바늘) · HSI · 승강계
function pantherOverlayDraw(g, x, y, w, h) {
  if (!(w > 40 && h > 40)) return;
  const v = pantherVals(), W = 600, H = 420;
  g.save(); g.clearRect(x, y, w, h);
  const k = Math.min(w / W, h / H);
  g.translate(x + (w - W * k) / 2, y + (h - H * k) / 2); g.scale(k, k);
  try { const m = g.getTransform(); g.canvas._panOv = { a: m.a, e: m.e, f: m.f }; } catch (e) { _swallow(e); }   // 노브 누르기(panOvHit)
  g.fillStyle = 'rgba(38,41,44,0.82)'; g.beginPath(); g.roundRect ? g.roundRect(0, 0, W, H, 14) : g.rect(0, 0, W, H); g.fill();
  const R = 88;
  _panAsi(g, 104, 108, R, v.ias);
  b206Attitude(g, 300, 108, R, v.pit, v.bnk);
  b206Altimeter(g, 496, 108, R, v.alt, v.baro);
  _panTwin(g, 104, 318, R * 0.98, { lo: 0, hi: 120, maj: 10, min: 5, lab: q => q % 20 === 0 ? String(q) : null, fs: R * 0.17,
    bands: [[0, PAN_LIM.tqCont, B206_COL.green], [PAN_LIM.tqCont, PAN_LIM.tqMax, B206_COL.yellow]], redline: [PAN_LIM.tqMax], title: ['TQ %'], tags: ['1', '2'] }, [v.e1.tq, v.e2.tq]);
  _panHsi(g, 300, 318, R * 0.98, v, false, panMasterSd());   // 12시 선택 헤딩 창 · HDG · CRS 노브(1° · 누르고 있으면 빨라진다 — panOvHit) — 노브가 돌리는 AFCS MASTER 쪽 버그
  panVsi(g, 496, 318, R * 0.98, v.vs, panSelOf(panMasterSd(), 'vs'));   // 칵핏 겹친 계기 — AFCS MASTER 쪽 VS 버그 · 5시 노브
  g.restore();
}
// 겹친 계기(칵핏 '계기 ON' · #pfd-ov-cvs)의 노브 — 그 칸은 누르기를 3D 화면으로 흘려보내므로(pointer-events: none)
//   문서에서 누른 자리를 캔버스 자리로 바꿔 HSI 의 HDG · CRS 노브 위면 잡는다. 노브 왼쪽 반 = −1 · 오른쪽 반 = +1
const PAN_OV_HSI = { cx: 300, cy: 318, R: 88 * 0.98 };
function panOvHit(ev) {
  const c = document.getElementById('pfd-ov-cvs'); if (!c || !c._panOv || !c.getClientRects().length) return null;
  const r = c.getBoundingClientRect(); if (!(r.width > 0) || ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) return null;
  const [px, py] = canvasPx(c, ev, r);
  const x = (px - c._panOv.e) / c._panOv.a, y = (py - c._panOv.f) / c._panOv.a, { cx, cy, R } = PAN_OV_HSI;
  for (const [k, s] of [['hdg', -1], ['crs', 1]]) {
    const kx = cx + s * R * 0.86, ky = cy + R * 0.86;
    if (Math.hypot(x - kx, y - ky) < R * 0.24) return { k, d: x < kx ? -1 : 1, sd: k === 'hdg' ? panMasterSd() : undefined };
  }
  { const [kx, ky] = _pt(496, 318, R * 1.06, 150); if (Math.hypot(x - kx, y - ky) < R * 0.26) return { k: 'vs', d: x < kx ? -1 : 1, sd: panMasterSd() }; }   // 승강계 5시 노브
  return null;
}
// ── 조종석(15b · 칸 760×312 — 판보다 훨씬 넓다) — 판을 좌(부조종사) · 가운데 · 우(기장) 묶음과 아래 전기판으로 나눠 칸에 가득 펼친다 ──
//   판 한 장(1200×744)을 그대로 줄이면 높이에 맞춰져 좌우가 검게 남았다. 좌우 묶음은 키 634(전기판 위까지)에 맞춰 더 크게,
//   가운데 묶음 + 전기판은 키 744 에 맞추고, 남는 너비는 묶음 사이 · 양끝 간격으로 고르게 나눈다(비율은 그대로 — 계기가 찌그러지지 않는다).
//   판은 한 번 그려(_panWideOff) 묶음마다 옮겨 찍는다. 누른 자리 → 어느 묶음인지는 canvas._panWide(아래 pointerdown)
const PAN_WIDE_BLK = [ { part: 'panfl', r: [10, 0, 334, PAN_SH] }, { part: 'panmid', r: [344, 0, 514, PAN_SH] }, { part: 'panfr', r: [858, 0, 332, PAN_SH] }, { part: 'panel', r: [374, PAN_SH, 452, PAN_H - PAN_SH] } ];
let _panWideOff = null;
function pantherDrawWide(canvas) {
  const W = canvas.width, H = canvas.height, g = canvas.getContext('2d');
  if (!(W > 40 && H > 40)) return;
  if (W / H < PAN_W / PAN_H * 1.05) { canvas._panWide = null; pantherDrawTo(canvas); return; }   // 넓지 않으면 예전처럼 한 장
  let sS = H / PAN_SH, sC = H / PAN_H;                                    // 좌우 묶음 · 가운데(+전기판) 배율
  const SW = PAN_WIDE_BLK[0].r[2], SR = PAN_WIDE_BLK[2].r[2], CW = PAN_WIDE_BLK[1].r[2], need = (SW + SR) * sS + CW * sC;
  if (need > W * 0.97) { const f = W * 0.97 / need; sS *= f; sC *= f; }
  const free = W - ((SW + SR) * sS + CW * sC), edge = Math.min(free / 4, W * 0.008), gap = (free - edge * 2) / 2;   // 양끝은 얇게 · 남는 너비는 묶음 사이 둘로
  const xL = edge, xC = xL + SW * sS + gap, xR = W - edge - SR * sS;
  const yS = (H - PAN_SH * sS) / 2, yC = (H - PAN_H * sC) / 2;
  // 판 한 장(더 큰 배율로 — 좌우 묶음이 또렷하게)
  const s = Math.max(sS, sC), OW = Math.ceil(PAN_W * s), OH = Math.ceil(PAN_H * s);
  if (!_panWideOff) _panWideOff = document.createElement('canvas');
  const off = _panWideOff; if (off.width !== OW || off.height !== OH) { off.width = OW; off.height = OH; }
  const og = off.getContext('2d'); og.setTransform(1, 0, 0, 1, 0, 0);
  pantherDraw(og, 0, 0, OW, OH);   // ROTOR RPM 은 이제 가운데 묶음 안(맨 위 왼쪽 · 배치도) — 따로 그리지 않는다
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = PAN_COL.panel; g.fillRect(0, 0, W, H);
  const put = (r, dx, dy, k) => { g.drawImage(off, r[0] * s, r[1] * s, r[2] * s, r[3] * s, dx, dy, r[2] * k, r[3] * k); return [dx, dy, r[2] * k, r[3] * k]; };
  const B = PAN_WIDE_BLK, cxC = xC + CW * sC / 2;
  const boxes = [put(B[0].r, xL, yS, sS), put(B[1].r, cxC - B[1].r[2] * sC / 2, yC, sC), put(B[2].r, xR, yS, sS), put(B[3].r, cxC - B[3].r[2] * sC / 2, yC + PAN_SH * sC, sC)];
  canvas._panWide = B.map((b, i) => ({ part: b.part, box: boxes[i] }));
  // ROTOR RPM — 가운데 묶음 안(맨 위 왼쪽 · 배치도)에 그려진 자리(검사가 읽는다)
  try {
    const cb = boxes[1], ox = cb[0] - 344 * sC, Rr = PAN_RPM.r * sC, gapR = boxes[2][0] - (cb[0] + cb[2]);
    const rx = ox + PAN_RPM.x * sC, ry = cb[1] + PAN_RPM.y * sC;
    canvas._panWideRpm = [rx, ry, Rr];
  } catch (e) { _swallow(e); }
  // 가운데 지도 — 넓은 칸에서는 왼쪽 묶음과 가운데 묶음 사이 빈 곳까지 넓혀 크게(같은 높이 · 지도는 칸 픽셀로 다시 그린다)
  try {
    const cb = boxes[1], ox = cb[0] - 344 * sC, oy = cb[1];
    const right = ox + (PAN_MAP.x + PAN_MAP.w) * sC, top = oy + PAN_MAP.y * sC, bot = oy + (PAN_MAP.y + PAN_MAP.h) * sC;
    const left = Math.min(ox + PAN_MAP.x * sC, boxes[0][0] + boxes[0][2] + 12);
    if (right - left > 20) { _panMfd(g, left, top, right - left, bot - top, pantherVals()); canvas._panWideMap = [left, top, right - left, bot - top]; }
  } catch (e) { _swallow(e); }
  canvas._pan = { a: 1, e: 0, f: 0 };   // (조종석 누름 처리가 '그린 판이 있다' 로 알아보게 — 자리는 _panWide 로)
}
// 넓게 펼친 조종석 판에서 누른 자리(캔버스 픽셀) → 그 부분(PAN_PARTS)
function panWidePartAt(c, px, py) {
  const L = c && c._panWide; if (!L) return null;
  for (const b of L) { const [x, y, w, h] = b.box; if (px >= x && px <= x + w && py >= y && py <= y + h) return b.part; }
  let best = null, bd = Infinity;   // 묶음 사이 빈 곳 — 가장 가까운 묶음
  for (const b of L) { const [x, y, w, h] = b.box, dx = Math.max(x - px, 0, px - x - w), dy = Math.max(y - py, 0, py - y - h), d = dx * dx + dy * dy; if (d < bd) { bd = d; best = b.part; } }
  return best;
}
function pantherDrawTo(canvas) { const g = canvas.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); pantherDraw(g, 0, 0, canvas.width, canvas.height); }

// ── 판을 누르면 — TEST(누르는 동안) · DIM ──
let panHitAt = { fx: 0.5, fy: 0.5 };
// 셀렉터 돌리기 — 방위 지침 1 · 2 · 코스 소스(VOR = NAV1 · NAV = GPS)
function panNavSel(sd, k) {
  const N = pano.nav[sd]; if (!N) return;
  if (k === 'b1') N.b1 = N.b1 === 'ADF' ? 'TK' : 'ADF';
  else if (k === 'b2') N.b2 = N.b2 === 'VOR' ? 'BRG' : 'VOR';
  else if (k === 'crs') { N.crs = N.crs === 'VOR' ? 'NAV' : 'VOR'; try { setNavSrc(N.crs === 'VOR' ? 'NAV1' : 'FMS'); } catch (e) { _swallow(e); } }
  _panoSave();
}   // 누른 자리(그 칸 안의 비율) — 토글 위/아래 · 셀렉터 왼쪽/오른쪽
function pantherPanelHit(ev) {
  const c = ev.target; if (!PAN_ON || !c || c.tagName !== 'CANVAS' || !c._pan) return null;
  const r = c.getBoundingClientRect(); if (!(r.width > 0)) return null;
  const [px, py] = canvasPx(c, ev, r);
  const x = (px - c._pan.e) / c._pan.a, y = (py - c._pan.f) / c._pan.a;
  if (x < 0 || y < 0 || x > PAN_W || y > PAN_H) return null;
  if (typeof panZoom !== 'undefined' && panZoom) return 'zoomClose';                    // 확대 중 — 어디를 눌러도 닫는다
  for (const [n, [bx, by, bw, bh]] of Object.entries(PAN_HIT)) if (x >= bx && x <= bx + bw && y >= by && y <= by + bh) { panHitAt = { fx: (x - bx) / bw, fy: (y - by) / bh }; return n; }
  return null;
}
function _panRedraw() { try { drawPFD(); } catch (e) { _swallow(e); } }
// ── 태엽시계 · 크로노(초시계) — 5시 노브를 누를 때마다 시작 → 멈춤 → 처음으로(초침 · 경과 분침이 12시로) ──
//   시침 · 분침은 지금 시각. 빨간 초침과 주황 경과 분침(한 바퀴 60분)은 크로노 — 함께 돈다. 시계마다 따로(L · R · C)
function _panClkSt(id) { return panClk[id] || (panClk[id] = { st: 'reset', t0: 0, acc: 0 }); }
function panClockElapsed(id) { const c = _panClkSt(id); return (c.acc + (c.st === 'run' ? performance.now() - c.t0 : 0)) / 1000; }
function panClockPress(id) {
  const c = _panClkSt(id), now = performance.now();
  if (c.st === 'reset') { c.st = 'run'; c.t0 = now; c.acc = 0; }
  else if (c.st === 'run') { c.acc += now - c.t0; c.st = 'stop'; }
  else { c.st = 'reset'; c.acc = 0; }
  _panRedraw();
  return c.st;
}
function _panClock(g, cx, cy, R, id) {
  _b206Case(g, cx, cy, R);
  const map = v => v * 30;
  for (let i = 0; i < 60; i++) _b206Radial(g, cx, cy, R * (i % 5 ? 0.82 : 0.72), R * 0.9, i * 6, B206_COL.mark, i % 5 ? 1 : 2.2);
  for (let h = 1; h <= 12; h++) { const [x, y] = _pt(cx, cy, R * 0.58, map(h)); _b206Text(g, String(h), x, y, R * 0.18); }
  const d = new Date(), m = d.getMinutes() + d.getSeconds() / 60, h = (d.getHours() % 12) + m / 60;
  const el = panClockElapsed(id), es = el % 60, em = (el / 60) % 60;
  _b206Needle(g, cx, cy, R * 0.5, map(h), R * 0.08);
  _b206Needle(g, cx, cy, R * 0.8, m * 6, R * 0.06);
  _b206Needle(g, cx, cy, R * 0.74, em * 6, R * 0.035, '#ff9a2a', 0.12);   // 경과 분침(주황 · 크로노)
  _b206Needle(g, cx, cy, R * 0.86, es * 6, R * 0.02, '#ff5a3a', 0.2);     // 초침(빨강 · 크로노)
  _b206Hub(g, cx, cy, R * 0.07);
  // 5시 노브(크로노 단추)
  const [kx, ky] = _pt(cx, cy, R * 1.08, PAN_CLK_KNOB), st = _panClkSt(id).st;
  g.save(); g.fillStyle = '#0b0c0d'; g.beginPath(); g.arc(kx, ky, R * 0.15, 0, 7); g.fill();
  g.fillStyle = st === 'run' ? '#5a6168' : '#3a3f44'; g.beginPath(); g.arc(kx, ky, R * 0.11, 0, 7); g.fill(); g.restore();
}
function _panClkHit(id, cx, cy, R) { const [kx, ky] = _pt(cx, cy, R * 1.08, PAN_CLK_KNOB); PAN_HIT['clk:' + id] = [kx - 11, ky - 11, 22, 22]; }
// ── 누르고 있으면 빨라지는 한 단위 조절(HDG · CRS 노브 · 사이클릭 BEEP 트림 → 선택 속도) ──
//   딸깍 한 번이 1(° · kt). 0.4초 넘게 누르고 있으면 되풀이하고, 되풀이 간격이 0.18초에서 0.03초까지 점점 짧아진다
//   (2초쯤 지나면 초당 30 남짓). alive() 가 false 가 되면(손을 떼면) 멎는다
//   걸음 시각은 누른 때부터 정해 둔다(due) — 박자가 늦게 오면(그리기가 무거운 태블릿 · 바쁜 PC) 밀린 걸음을 한 박자에
//   (10걸음까지) 따라잡는다. 예전에는 박자 수로 빨라져, 그리기에 0.1초 걸리는 기기에서는 누르고 있어도 초당 10 에 머물렀다
const PAN_ACC = { first: 400, gap0: 180, gapMin: 30, k: 0.85, catchUp: 10 };
function panAccel(step, alive) {
  step();
  let n = 0, t = null, due = performance.now() + PAN_ACC.first;
  const gap = () => Math.max(PAN_ACC.gapMin, PAN_ACC.gap0 * Math.pow(PAN_ACC.k, n));
  const tick = () => {
    if (!alive()) return;
    const now = performance.now(); let c = 0;
    while (now >= due && c < PAN_ACC.catchUp) { step(); n++; c++; due += gap(); }
    if (now >= due) due = now + gap();   // 너무 밀렸으면(숨은 탭 등) 거기서 다시 센다
    if (c) _panRedraw();
    t = setTimeout(tick, Math.max(4, due - performance.now()));
  };
  t = setTimeout(tick, PAN_ACC.first);
  return () => { if (t) clearTimeout(t); t = null; };
}
let _panKnobStop = null;
function panKnobHold(k, d, sd) {
  if (_panKnobStop) _panKnobStop();
  let on = true; const t0 = performance.now();
  const stop = panAccel(() => { try { if (sd && (k === 'hdg' || k === 'vs')) panSelStep(sd, k, d); else applyDelta(k, d); } catch (e) { _swallow(e); } }, () => on && performance.now() - t0 < 15000);   // 손 떼는 것을 놓쳐도(새 창 등) 15초면 멎는다
  _panKnobStop = () => { on = false; stop(); _panKnobStop = null; };
}
// 사이클릭 BEEP 트림 전후 — A/S(속도 유지)가 걸려 있으면 선택 속도를 1kt 씩(누르고 있으면 빨라진다 · 01-state.js startTrimHold 가 먼저 묻는다)
//   손을 떼면(stopTrimHold · _trimDir 이 바뀌면) 멎는다. 걸려 있지 않으면 false — 평소 트림 그대로
let _panBeepGen = 0;
function panBeepSpd(dir) {
  if (!PAN_ON || (dir !== 'F' && dir !== 'A')) return false;
  let on = false; try { on = iasModeOn(); } catch (e) { on = false; }
  if (!on) return false;
  const d = dir === 'F' ? 1 : -1;
  const step = () => {
    try {
      if (simModeOn) { if (typeof simIasStep === 'function') simIasStep(d); }
      else { selSpd = clamp(Math.round(selSpd) + d, 0, 320); S.spd = selSpd; S.pit = pitchFromSpd(S.spd); }   // SIM 밖 — 속도가 곧 기준(1kt 단위로 맞춘다)
    } catch (e) { _swallow(e); }
    try { if (typeof _plcVne === 'function') selSpd = Math.min(selSpd, _plcVne()); } catch (e) { _swallow(e); }   // IAS 목표는 VNE 까지(48d AFCS)
  };
  const gen = ++_panBeepGen;   // 떼었다 곧바로 같은 쪽을 다시 누르면 앞의 되풀이는 멎는다(둘이 함께 돌지 않게)
  panAccel(step, () => _trimDir === dir && gen === _panBeepGen);
  return true;
}
if (PAN_ON) {
  document.addEventListener('pointerdown', ev => {
    if (ev.target && ev.target.classList && ev.target.classList.contains('ck-scr')) return;   // 조종석 작은 계기판 — 누른 부분을 크게(아래)
    const ov = panOvHit(ev); if (ov) { ev.stopPropagation(); ev.preventDefault(); panKnobHold(ov.k, ov.d, ov.sd); _panRedraw(); return; }   // 칵핏 겹친 계기의 HDG · CRS 노브
    const h = pantherPanelHit(ev); if (!h) return;
    ev.stopPropagation(); ev.preventDefault();
    if (h === 'test') panTest = true; else if (h === 'dim') panDim = !panDim;
    else if (typeof panSysHit === 'function' && ['gear', 'harpoon', 'z9a', 'zcap', 'zoomClose'].includes(h)) panSysHit(h);   // 바퀴 · HARPOON · 확대(48c)
    else if (h === 'hydAux') { pano.hydAux = pano.hydAux === 'NORM' ? 'BYPASS' : 'NORM'; _panoSave(); }
    else if (h === 'lgPump') { pano.lgPump = pano.lgPump === 'NORM' ? 'EMERG' : 'NORM'; _panoSave(); }
    else if (h.startsWith('nav:')) { const [, k, sd] = h.split(':'); panNavSel(sd, k); }
    else if (h.startsWith('clk:')) panClockPress(h.slice(4));   // 시계 5시 노브 — 시작 · 멈춤 · 처음으로
    else if (h.startsWith('hsi:') || h.startsWith('vsi:')) { const [, k, sd] = h.split(':'), d = panHitAt.fx < 0.5 ? -1 : 1; panKnobHold(k, d, sd); }   // 1° · 100ft/min · 누르고 있으면 빨라진다 — 그 쪽 계기의 값   // 1° · 누르고 있으면 빨라진다
    else if (h.startsWith('el:') && typeof ocDo === 'function') {   // 전기 관리(48e ocDo) — 토글은 위/아래 · DC/AC 는 왼쪽/오른쪽 · 단추는 누름
      const d = h === 'el:meter' ? (panHitAt.fx < 0.5 ? -1 : 1) : (h === 'el:reset' || h === 'el:cut') ? 1 : (panHitAt.fy < 0.5 ? 1 : -1);
      ocDo(h, d);
    }
    _panRedraw();
  }, true);
  document.addEventListener('click', ev => { if (!(ev.target && ev.target.classList && ev.target.classList.contains('ck-scr')) && (pantherPanelHit(ev) || panOvHit(ev))) { ev.stopPropagation(); ev.preventDefault(); } }, true);
  ['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, () => { if (_panKnobStop) _panKnobStop(); if (panTest) { panTest = false; _panRedraw(); } }, true));
}
// ── 조종석(15b) 계기판을 누르면 — 판 전체는 너무 커서, 누른 부분만 따로 크게(팝아웃) ──
//   부조종사 비행계기(왼쪽) · 기장 비행계기(오른쪽) · 가운데 계통 계기(7α · 9α · 토크 · NG …) · 아래 전기 관리 패널
const PAN_PARTS = { panfl: { t: 'FLIGHT INSTRUMENTS (COPILOT)', r: [0, 0, 350, PAN_SH + 2] }, panfr: { t: 'FLIGHT INSTRUMENTS (PILOT)', r: [850, 0, 350, PAN_SH + 2] },
  panmid: { t: 'CENTER — CAUTION · ENGINE · SYSTEMS', r: [338, 0, 524, PAN_SH + 2] }, panel: { t: 'ELECTRICAL MANAGEMENT', r: [370, PAN_SH, 460, PAN_H - PAN_SH] } };
function panPartAt(x, y) { return y > PAN_SH ? 'panel' : x < 346 ? 'panfl' : x > 854 ? 'panfr' : 'panmid'; }
function _panPartDraw(c, k) {
  const P = PAN_PARTS[k], [rx, ry, rw, rh] = P.r, g = c.getContext('2d'), W = c.width, H = c.height, s = Math.min(W / rw, H / rh);
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#101214'; g.fillRect(0, 0, W, H);
  g.save(); g.translate((W - rw * s) / 2, (H - rh * s) / 2); g.scale(s, s); g.translate(-rx, -ry);
  g.beginPath(); g.rect(rx, ry, rw, rh); g.clip();
  pantherDraw(g, 0, 0, PAN_W, PAN_H);   // 그린 변환을 c._pan 에 남긴다 — 누름은 위 pointerdown 이 그대로 받는다
  g.restore();
}
if (PAN_ON) {
  window.EXTRA_WRAPS = Object.assign(window.EXTRA_WRAPS || {});
  const R = document.getElementById('right-panel');
  Object.keys(PAN_PARTS).forEach(k => {
    window.EXTRA_WRAPS[k] = k + '-wrap';
    if (R && !document.getElementById(k + '-wrap')) { const d = document.createElement('div'); d.id = k + '-wrap'; d.className = 'page-content page-hidden pan-part'; d.innerHTML = `<canvas class="pan-part-cv" data-part="${k}"></canvas>`; R.appendChild(d); }
    try { CKPIT_POP[k] = PAN_PARTS[k].t; CKPIT_POP_AR[k] = PAN_PARTS[k].r[2] / PAN_PARTS[k].r[3]; } catch (e) { _swallow(e); }
  });
  setInterval(() => {
    document.querySelectorAll('canvas.pan-part-cv').forEach(c => {
      const w = c.parentElement; if (!w || w.classList.contains('page-hidden') || !c.getClientRects().length) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(c.clientWidth * dpr), H = Math.round(c.clientHeight * dpr);
      if (!(W > 4 && H > 4)) return; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
      try { _panPartDraw(c, c.dataset.part); } catch (e) { _swallow(e); }
    });
  }, 120);
  // 조종석 계기판 칸(ck-scr) — 너무 작아 단추를 누르기 어렵다: 어디를 누르든 그 부분을 크게 띄우고, 조작은 크게 뜬 창에서
  let _panPopClick = false;
  document.addEventListener('pointerdown', ev => {
    const c = ev.target; if (!c || !c.classList || !c.classList.contains('ck-scr') || !c._pan || typeof toggleConsolePop !== 'function') return;
    const [px, py] = canvasPx(c, ev);
    let part = c._panWide ? panWidePartAt(c, px, py) : null;
    if (!part) { const x = (px - c._pan.e) / c._pan.a, y = (py - c._pan.f) / c._pan.a; if (x < 0 || y < 0 || x > PAN_W || y > PAN_H) return; part = panPartAt(x, y); }
    ev.stopPropagation(); ev.preventDefault(); _panPopClick = true;
    toggleConsolePop(part);
  }, true);
  document.addEventListener('click', ev => { if (_panPopClick) { _panPopClick = false; ev.stopPropagation(); ev.preventDefault(); } }, true);
  try { appRegister({ panPartAt }); } catch (e) { _swallow(e); }
}
