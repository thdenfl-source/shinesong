'use strict';
// ══════════════════════════════════════════════════════
// AS565MB 팬더 — 계통(48-panther.js 의 판 · 48a 콘솔 · 48b 오버헤드가 '있으면 부른다')
//   ① 9α 실제 값 — 엔진 기름 온도 · MGB 기름 온도는 바깥 기온(OAT)에서 출력을 따라 천천히 오르내린다(1차 지연) ·
//      기름 압력은 NG · 연료 압력은 승압 펌프와 탱크 · 유압은 NR · HYD AUX · 차단기 · 전압/전류는 발전기
//   ② 연료 — 앞(엔진 1 · PUMP 1 · 3) · 뒤(엔진 2 · PUMP 2 · 4) 두 묶음(1,135L ≈ 908kg) · TRANSFER 로 서로 나눈다 ·
//      한 묶음이 비면(TRANSFER 닫힘) 그 엔진이 멎는다 · 펌프 둘 다 끄고 8,000ft 위면 흡입 공급이 끊겨 멎는다
//   ③ W&B — 빈 무게 2,850kg · 승무원 · 승객(85kg) · 화물 · 연료 → 총중량(MTOW 4,300kg) · 무게중심(연습용 근사 팔 길이)
//   ⑤ 경사(10°) · 고온 제자리비행 경고   ⑥ 바퀴 — 땅에서는 올라가지 않는다 · 내리면 끌림(토크) · 올린 채 내려앉으면 경고 · 3D 바퀴
//   ⑦ HYD AUX · L.G. PUMP · BREAKER PANEL 5α   ⑧ HF 9100(ATU 맞춤 · 채널 · 송신) · FDC 155(비행지시 — 모드 단추 · 자세계 지시 막대)
//   ㉓ 무게에 따른 성능 — SIM 의 호버 토크 · 상승률(perfHoverTq · perfWeightLb)을 팬더 총중량으로
//   ㉖ HARPOON — 갑판에 닿으면 걸린다(ARMED) · 걸린 채로는 뜨지 않는다   ㉗ 7α · 9α 확대   ㉚ 계기 조명 노브 → 판 밝기
// 상태는 이 기기(localStorage 'pansys')에 남는다.
// ══════════════════════════════════════════════════════
const PANS_KEY = 'pansys';
const PAN_FUEL_CAP = { fwd: 454, aft: 454 };                       // kg — 앞 · 뒤 묶음
const PAN_WB = { empty: 2850, person: 85, mtow: TUNE.as565Perf.mtowKg || 4300, arm: { empty: 3.98, crew: 2.05, pax: 3.55, cargo: 4.45, fuel: 4.10 }, cgFwd: 3.82, cgAft: 4.22 };
const PAN_BRK = ['GEN 1', 'GEN 2', 'AP', 'PITOT 1', 'PITOT 2', 'GPS', 'VHF', 'ARC 210', 'HF', 'TDR', 'DOPPLER', 'L/G CTRL', 'FLOAT', 'FDC'];
const PAN_HF_CH = [2.182, 4.125, 6.215, 8.291, 8.364, 12.290];   // 조난 2182kHz · 해상 HF 호출 · 국제 조난(8364) …
const pans = { fuel: { fwd: PAN_FUEL_CAP.fwd, aft: PAN_FUEL_CAP.aft }, wb: { crew: 2, pax: 0, cargo: 0 }, brk: {}, harp: 'OFF',
  hf: { tune: 0, ch: -1 }, fd: { on: false } };
try {
  const v = JSON.parse(localStorage.getItem(PANS_KEY) || 'null');
  if (v) for (const k of Object.keys(pans)) if (v[k] !== undefined) pans[k] = (pans[k] && typeof pans[k] === 'object') ? Object.assign(pans[k], v[k]) : v[k];
  pans.hf.tune = 0;
} catch (e) { _swallow(e); }
function _pansSave() { try { localStorage.setItem(PANS_KEY, JSON.stringify(pans)); } catch (e) { _swallow(e); } }
// 차단기 — 당겨 두었으면(true) 그 계통이 꺼진다
function panBrkOn(n) { return !PAN_ON || !pans.brk[n]; }
function panFuelKg() { return pans.fuel.fwd + pans.fuel.aft; }
// 총중량 · 무게중심(m)
function panWb() {
  const W = PAN_WB, A = W.arm, f = panFuelKg(), crew = pans.wb.crew * W.person, pax = pans.wb.pax * W.person, cargo = pans.wb.cargo;
  const gw = W.empty + crew + pax + cargo + f;
  const cg = (W.empty * A.empty + crew * A.crew + pax * A.pax + cargo * A.cargo + f * A.fuel) / gw;
  return { gw, cg, fuel: f, over: gw > W.mtow, cgOk: cg >= W.cgFwd && cg <= W.cgAft };
}
function panGearDown() { return !PAN_ON || (typeof pano === 'undefined') || pano.gear !== 'UP'; }

// ── 9α 실제 값 — 천천히 따라가는 온도 · 계통에서 나온 압력 ──
const panSt = { oilT: [null, null], mgbT: null, t: 0, hotT: 0, t4T: 0, slopeT: 0, lgT: 0, harpT: 0, fuelOutT: 0, warn: {} };
function _panOat() { try { return typeof _sysOatC === 'function' ? _sysOatC() : 15; } catch (e) { return 15; } }
// pantherVals(48-panther.js)가 마지막에 부른다 — 근사값을 계통 값으로 바꾼다
function panSysPatch(v) {
  const oat = _panOat();
  const tgtOil = e => e.ng > 0 ? oat + 35 + e.tq * 0.42 : oat;
  const oilT = [0, 1].map(i => Number.isFinite(panSt.oilT[i]) ? panSt.oilT[i] : tgtOil(i ? v.e2 : v.e1));
  const mgbT = Number.isFinite(panSt.mgbT) ? panSt.mgbT : (v.nr > 20 ? oat + 30 + Math.max(v.e1.tq, v.e2.tq) * 0.4 : oat);
  // 연료 압력(bar) — 펌프 하나라도 돌면 1.0 · 둘 다 꺼지면 흡입(0.3) · 그 묶음이 비면 0
  const grp = n => n === 1 ? pans.fuel.fwd : pans.fuel.aft, xf = pano.fuel.xfer;
  const fuelP = [1, 2].map(n => {
    const e = n === 1 ? v.e1 : v.e2, have = grp(n) > 0.5 || (xf && grp(3 - n) > 0.5);
    if (!have) return 0;
    return (pano.fuel['p' + n] === 'ON' || pano.fuel['p' + (n + 2)] === 'ON') ? 1.0 : (e.ng > 0 ? 0.3 : 0);
  });
  // 유압(bar) — NR 을 따라 · 2 계통은 HYD ISO CUT 이면 0 · HYD AUX BY PASS 면 보조 펌프가 2 계통을 잇는다
  const hyd = v.nr > 30 ? 62 + Math.min(10, v.nr * 0.05) : v.nr * 2;
  const hydP = [hyd, pano.sw.hydIso === 'CUT' ? (pano.hydAux === 'BYPASS' ? 45 : 0) : hyd];
  // 전기 — 발전기 차단기를 당기면 그 발전기 몫이 빠진다(둘 다 없으면 배터리 24V · 전류 0)
  const g1 = v.run1 && panBrkOn('GEN 1'), g2 = v.run2 && panBrkOn('GEN 2');
  const volt = (g1 || g2) ? 28 : 24, amp = (g1 || g2) ? (35 + Math.max(v.e1.tq, v.e2.tq) * 0.25) * (g1 && g2 ? 1 : 1.7) : 0;
  const fk = panFuelKg();
  return { oilT, mgbT, fuelP, hydP, volt, amp, gen: [g1, g2], fuelKg: fk, fuelLb: fk / 0.4536, fuelFwd: pans.fuel.fwd, fuelAft: pans.fuel.aft, oat };
}
// 7α 에 더하는 등(pantherCaution 이 부른다)
function panSysCaution(v, add) {
  add(pano.hydAux === 'BYPASS', 'AUX.HYD');
  add(pano.lgPump === 'EMERG', 'LG PUMP');
  add(pans.fuel.fwd < 60 || pans.fuel.aft < 60, 'FUEL Q');
  add(v.hydP && v.hydP[0] < 40 && v.hydP[1] < 40 && v.nr > 30, 'SERVO');
  add(!panBrkOn('PITOT 1') && (v.run1 || v.run2), 'PITOT 1'); add(!panBrkOn('PITOT 2') && (v.run1 || v.run2), 'PITOT 2');
  add(!panBrkOn('AP'), 'AP');
  if (v.gen) { add(!v.gen[0], 'GEN.1'); add(!v.gen[1], 'GEN.2'); }
}
function _panWarn(k, msg, kind = 'warn', ms = 3500, gap = 8000) {
  const now = performance.now(); if (panSt.warn[k] !== undefined && now - panSt.warn[k] < gap) return;
  panSt.warn[k] = now; try { uiToast(msg, kind, ms); } catch (e) { _swallow(e); }
  try { if (typeof fdrNote === 'function') fdrNote('팬더 — ' + msg, kind === 'err' ? 'err' : ''); } catch (e) { _swallow(e); }
}

// ── 주기(0.25초) — 연료 · 온도 · 경고 · 차단기 ──
function panSysTick(dt) {
  if (!PAN_ON || !(dt > 0)) return;
  let v = null; try { v = pantherVals(); } catch (e) { return; }
  const run = typeof S === 'object' && S.running;
  const oat = _panOat();
  // 온도 — 엔진 기름(τ 90초) · MGB 기름(τ 150초)
  [v.e1, v.e2].forEach((e, i) => { const tg = e.ng > 0 ? oat + 35 + e.tq * 0.42 : oat; const c = panSt.oilT[i]; panSt.oilT[i] = Number.isFinite(c) ? c + (tg - c) * Math.min(1, dt / 90) : tg; });
  { const tg = v.nr > 20 ? oat + 30 + Math.max(v.e1.tq, v.e2.tq) * 0.4 : oat; const c = panSt.mgbT; panSt.mgbT = Number.isFinite(c) ? c + (tg - c) * Math.min(1, dt / 150) : tg; }
  if (!run) return;
  // 연료 — 엔진마다 kg/h(계기판 FUEL FLOW 와 같은 식) · 앞 = 엔진 1 · 뒤 = 엔진 2
  const ff = e => e.ng > 0 ? 60 + e.tq * 1.1 : 0, F = pans.fuel, xf = pano.fuel.xfer;
  const burn = (n, kg) => { const k = n === 1 ? 'fwd' : 'aft', o = n === 1 ? 'aft' : 'fwd';
    if (F[k] >= kg) F[k] -= kg; else { const rest = kg - F[k]; F[k] = 0; if (xf) F[o] = Math.max(0, F[o] - rest); } };
  burn(1, ff(v.e1) * dt / 3600); burn(2, ff(v.e2) * dt / 3600);
  if (xf) { const d = (F.fwd - F.aft) / 2, mv = Math.sign(d) * Math.min(Math.abs(d), 300 * dt / 3600); F.fwd -= mv; F.aft += mv; }   // TRANSFER — 300kg/h 로 고르게
  // 연료가 끊긴 엔진 — 그 묶음이 비었고(TRANSFER 닫힘) · 또는 펌프 둘 다 꺼진 채 8,000ft 위
  [1, 2].forEach(n => {
    const e = n === 1 ? v.e1 : v.e2; if (!(e.ng > 50)) return;
    const empty = (n === 1 ? F.fwd : F.aft) <= 0 && !(xf && (n === 1 ? F.aft : F.fwd) > 0);
    const noPump = pano.fuel['p' + n] !== 'ON' && pano.fuel['p' + (n + 2)] !== 'ON' && (S.alt || 0) > 8000;
    if (empty || noPump) {
      try { if (typeof ovhdSet === 'function') ovhdSet('fuel' + n, 'CLOSE'); } catch (er) { _swallow(er); }
      _panWarn('flame' + n, `ENGINE ${n} FLAME OUT — ${empty ? '연료 묶음이 비었습니다(TRANSFER 를 여십시오)' : '승압 펌프가 모두 꺼져 고도에서 흡입 공급이 끊겼습니다'}`, 'err', 6000, 20000);
    }
  });
  // 흰수리 연료(18-system.js — SIM 이 무게 · 연료 바닥을 읽는다)도 같은 비율로 맞춰 둔다(엇갈려 먼저 바닥나지 않게)
  try { const tgt = panFuelKg() / (PAN_FUEL_CAP.fwd + PAN_FUEL_CAP.aft) * FUEL_MAX, cur = fuelLeft() + fuelRight(); if (Math.abs(tgt - cur) > 15 && typeof fuelSetTotal === 'function') { _panFuelSync = true; fuelSetTotal(tgt); _panFuelSync = false; } } catch (e) { _swallow(e); }
  // 고온 제자리비행 — 공중 · 15kt 아래 · T4 가 최대 연속(775°C) 넘게 10초 / 바깥 35°C 넘게 60초
  const hover = v.air && (S.spd || 0) < 15;
  const t4hi = Math.max(v.e1.tgt, v.e2.tgt) > PAN_LIM.t4Cont;
  panSt.t4T = hover && t4hi ? panSt.t4T + dt : 0;
  panSt.hotT = hover && oat >= 35 ? panSt.hotT + dt : 0;
  if (panSt.t4T > 10) _panWarn('t4', `HOT HOVER — T4 ${Math.round(Math.max(v.e1.tgt, v.e2.tgt))}°C · 최대 연속 ${PAN_LIM.t4Cont}°C 넘음 — 전진 비행으로 바꾸십시오`, 'err');
  if (panSt.hotT > 60) _panWarn('hot', `HOT HOVER — 바깥 ${oat}°C · 제자리비행 ${Math.round(panSt.hotT)}초 — MGB 기름 온도 ${Math.round(panSt.mgbT)}°C 를 지켜보십시오`, 'warn', 4000, 30000);
  // 경사 — 땅(또는 갑판)에 앉아 10° 넘게 기울었다
  let onG = false; try { onG = !v.air && typeof _simOnGnd !== 'undefined' && _simOnGnd; } catch (e) { _swallow(e); }
  if (onG) {
    const sl = panSlopeDeg();
    panSt.slopeT = sl > 10 ? panSt.slopeT + dt : 0;
    if (panSt.slopeT > 1) _panWarn('slope', `SLOPE ${sl.toFixed(1)}° — 경사 착륙 한계 10° 를 넘었습니다`, 'err');
  } else panSt.slopeT = 0;
  // 바퀴 — 올린 채 전파고도 100ft 아래 · 60kt 아래로 내려가면 경고
  if (pano.gear === 'UP' && v.air && v.ra < 100 && (S.spd || 0) < 60) _panWarn('gearup', 'LANDING GEAR UP — 바퀴를 내리십시오', 'err', 3000, 6000);
  // HARPOON — ARMED 로 갑판에 닿으면 LOCKED · 걸린 채 뜨려고(호버 출력) 하면 알린다
  let deck = false; try { deck = typeof _simOnDeck !== 'undefined' && _simOnDeck; } catch (e) { _swallow(e); }
  if (pans.harp === 'ARMED' && deck) { pans.harp = 'LOCKED'; _pansSave(); _panWarn('harpL', 'HARPOON LOCKED — 갑판 격자에 걸렸습니다', 'ok', 2500, 2000); }
  if (pans.harp === 'LOCKED' && !deck) { pans.harp = 'OFF'; _pansSave(); }
  if (pans.harp === 'LOCKED') { let hp = 999; try { hp = hoverPowerTq(); } catch (e) { _swallow(e); } if ((S.tq || 0) > hp * 0.9) _panWarn('harpT', 'HARPOON LOCKED — 이륙 전에 HARPOON 을 푸십시오(계기판 HARPOON 단추)', 'err', 3500, 5000); }
  // 차단기 — AP 를 당기면 상위 모드가 풀린다
  if (!panBrkOn('AP')) { try { if (navApOn || hdgSelOn || altHoldOn) afcsReleaseAll(); } catch (e) { _swallow(e); } }
  // 무게 — MTOW 넘김
  const wb = panWb(); if (wb.over && !v.air) _panWarn('mtow', `총중량 ${Math.round(wb.gw)}kg — MTOW ${PAN_WB.mtow}kg 를 넘었습니다`, 'err', 4000, 30000);
}
let _panFuelSync = false;
// 경사(°) — 갑판이면 갑판 자세, 땅이면 발밑 지형을 앞뒤 · 좌우 15m 로 잰다
function panSlopeDeg() {
  try {
    if (typeof _simOnDeck !== 'undefined' && _simOnDeck && typeof shipDeckAttitude === 'function') { const a = shipDeckAttitude(S.hdg); return Math.max(Math.abs(a.pitch), Math.abs(a.bank)); }
    if (typeof terrainFtAt !== 'function') return 0;
    const d = 15, la = d / 111320, lo = d / (111320 * Math.cos(S.lat * D2R)), h = S.hdg * D2R;
    const at = (f, r) => terrainFtAt(S.lat + la * (f * Math.cos(h) - r * Math.sin(h)), S.lon + lo * (f * Math.sin(h) + r * Math.cos(h)));
    const a = at(1, 0), b = at(-1, 0), c = at(0, 1), e = at(0, -1);
    if ([a, b, c, e].some(x => x == null)) return 0;
    return Math.atan2(Math.hypot(a - b, c - e) * 0.3048, 2 * d) / D2R;   // 가장 가파른 쪽(기울기 크기)
  } catch (e) { return 0; }
}
// 바퀴 내림의 끌림 — 01-state.js tqRequired 가 곱한다(140kt 에서 +4%)
function panGearTqK(spd) { if (!PAN_ON || pano.gear === 'UP') return 1; const r = Math.min(1.3, Math.abs(spd || 0) / 140); return 1 + 0.04 * r * r; }
// HARPOON 이 걸려 있나 — 14-simmode.js 가 갑판에 붙잡아 둔다
function panHarpoonLocked() { return PAN_ON && pans.harp === 'LOCKED'; }

// ── 계기판을 누르면(48-panther.js pantherPanelHit 다음) ──
let panZoom = null;                                                // null · 'cap'(7α) · '9a'
function panGearLever() {
  if (!panBrkOn('L/G CTRL')) { _panWarn('lgc', 'L/G CTRL 차단기가 당겨져 있습니다', 'warn', 2000, 1500); return; }
  let onG = false; try { onG = typeof _simOnGnd !== 'undefined' && _simOnGnd && simModeOn; } catch (e) { _swallow(e); }
  if (!onG) try { onG = (S.alt || 0) < 5 && (S.spd || 0) < 5; } catch (e) { _swallow(e); }
  if (pano.gear === 'DN' && onG) { _panWarn('wow', 'GEAR — 땅에 앉아 있으면 올라가지 않습니다(바퀴 하중)', 'warn', 2200, 1500); return; }
  let v = null; try { v = pantherVals(); } catch (e) { _swallow(e); }
  const hydOk = v && (v.hydP[0] > 40 || v.hydP[1] > 40);
  if (!hydOk && pano.lgPump !== 'EMERG') { _panWarn('lgh', 'GEAR — 유압이 없습니다(L.G. PUMP EMERG 로 내리십시오)', 'warn', 2500, 1500); return; }
  if (!hydOk && pano.gear === 'DN') { _panWarn('lgh2', 'GEAR — 비상 펌프로는 내리기만 됩니다', 'warn', 2200, 1500); return; }
  pano.gear = pano.gear === 'DN' ? 'UP' : 'DN';
  try { uiToast(`LANDING GEAR ${pano.gear === 'DN' ? 'DOWN' : 'UP'}`, '', 1500); } catch (e) { _swallow(e); }
  _panoSave();
}
function panSysHit(h) {
  if (typeof iosFwd === 'function' && iosFwd('panSysHit', arguments)) return;
  if (h === 'gear') panGearLever();
  else if (h === 'harpoon') { pans.harp = pans.harp === 'OFF' ? 'ARMED' : 'OFF'; try { uiToast(`HARPOON ${pans.harp === 'ARMED' ? 'ARMED — 갑판에 닿으면 걸립니다' : '풀림'}`, '', 1800); } catch (e) { _swallow(e); } _pansSave(); }
  else if (h === 'z9a') panZoom = '9a';
  else if (h === 'zcap') panZoom = 'cap';
  else if (h === 'zoomClose') panZoom = null;
}
// 확대 — 판 위에 크게(그림 좌표 1200×640 안)
function panZoomDraw(g, v, on) {
  if (!panZoom) return;
  g.save(); g.fillStyle = 'rgba(0,0,0,0.78)'; g.fillRect(0, 0, PAN_W, PAN_H);
  if (panZoom === '9a') { g.translate(PAN_W / 2 - 118 * 1.3 / 2, 12); g.scale(1.3, 1.3); _pan9a(g, 0, 0, 118, 466, v); }
  else { const k = 2.3, { x, y, cw, rh } = PAN_CAP_BOX; g.translate(PAN_W / 2 - (cw * 9 * k) / 2 - (x - 4) * k, 140 - (y - 16) * k); g.scale(k, k); _panCapDraw(g, on); }
  g.restore();
  _b206Text(g, '눌러 닫기', PAN_W / 2, PAN_H - 16, 12, '#cfd6dc', false);
}
// 계기 조명 노브(오버헤드 PLT · CPLT 0~10) — 낮에는 조금 · 밤에는 크게 어두워진다
function panLightDim(g) {
  if (!PAN_ON) return;
  let night = false; try { night = env.tod === 'NIGHT' || env.tod === 'DUSK'; } catch (e) { _swallow(e); }
  const k = night ? 0.8 : 0.3, L = pano.lt || {};
  const a = n => Math.max(0, Math.min(1, 1 - (Number.isFinite(+n) ? +n : 6) / 10)) * k;
  g.save();
  [[10, 332, L.cplt], [PAN_W - 342, 332, L.plt], [342, PAN_W - 684, ((+L.cplt || 0) + (+L.plt || 0)) / 2]].forEach(([x, w, n]) => { const al = a(n); if (al > 0.01) { g.fillStyle = `rgba(0,0,0,${al.toFixed(3)})`; g.fillRect(x, 0, w, PAN_H); } });
  g.restore();
}
// FDC 155 — 비행지시 막대(자홍) · 켜져 있고 상위 모드가 걸려 있으면
function panFdDraw(g, cx, cy, R) {
  if (!PAN_ON || !pans.fd.on || !panBrkOn('FDC')) return;
  let roll = null, pitch = null;
  try {
    if (hdgSelOn || navApOn || rollApOn) roll = Math.max(-1, Math.min(1, ((typeof bankTarget !== 'undefined' ? bankTarget : 0) - S.bnk) / 20));
    if (altHoldOn) pitch = Math.max(-1, Math.min(1, (selAlt - S.alt) / 300));
    else if (typeof vsModeOn !== 'undefined' && vsModeOn) pitch = Math.max(-1, Math.min(1, ((typeof selVS !== 'undefined' ? selVS : 0) - (S.vs || 0)) / 1000));
  } catch (e) { _swallow(e); }
  if (roll === null && pitch === null) return;
  g.save(); g.strokeStyle = '#ff4fd8'; g.lineWidth = Math.max(2, R * 0.05); g.beginPath();
  if (roll !== null) { const x = cx + roll * R * 0.5; g.moveTo(x, cy - R * 0.55); g.lineTo(x, cy + R * 0.55); }
  if (pitch !== null) { const y = cy - pitch * R * 0.4; g.moveTo(cx - R * 0.55, y); g.lineTo(cx + R * 0.55, y); }
  g.stroke(); g.restore();
}

// ── 콘솔(48a)의 칸 — HF 9100 · FDC 155 · W&B · BREAKER PANEL 5α ──
function pansAct(a) {
  if (typeof iosFwd === 'function' && iosFwd('pansAct', arguments)) return;
  const [k, x] = a.split(':');
  if (k === 'brk') { pans.brk[x] = !pans.brk[x]; try { uiToast(`차단기 ${x} ${pans.brk[x] ? '당김(꺼짐)' : '밀어 넣음'}`, pans.brk[x] ? 'warn' : '', 1500); } catch (e) { _swallow(e); } }
  else if (k === 'hfch') { if (typeof panr !== 'undefined' && panr.hf.on && panBrkOn('HF')) { pans.hf.ch = (pans.hf.ch + 1) % PAN_HF_CH.length; panr.hf.f = PAN_HF_CH[pans.hf.ch]; panHfRetune(); } }
  else if (k === 'fd') pans.fd.on = !pans.fd.on;
  else if (k === 'fdm') {
    try {
      if (x === 'HDG') fcpSync('hdg'); else if (x === 'NAV') toggleNavAp(); else if (x === 'ALT') toggleAltHold();
      else if (x === 'IAS') fcpSync('ias'); else if (x === 'GA') gaEngage();
    } catch (e) { _swallow(e); }
    if (!pans.fd.on) pans.fd.on = true;
  }
  else if (k === 'wb') {
    const W = pans.wb;
    if (x === 'crew+') W.crew = Math.min(3, W.crew + 1); else if (x === 'crew-') W.crew = Math.max(1, W.crew - 1);
    else if (x === 'pax+') W.pax = Math.min(10, W.pax + 1); else if (x === 'pax-') W.pax = Math.max(0, W.pax - 1);
    else if (x === 'cargo+') W.cargo = Math.min(1000, W.cargo + 50); else if (x === 'cargo-') W.cargo = Math.max(0, W.cargo - 50);
    else if (x === 'full') { pans.fuel.fwd = PAN_FUEL_CAP.fwd; pans.fuel.aft = PAN_FUEL_CAP.aft; }
  }
  _pansSave(); try { panrRender(); panSysRender(); } catch (e) { _swallow(e); }
}
// HF 주파수를 바꾸면 안테나 정합기(ATU)가 2초 맞춘다 — 그동안 송신 안 됨
function panHfRetune() { pans.hf.tune = performance.now() + 2000; }
// 송신 대상(32-callout.js kuhTxTarget — MIC 'HF')
function panHfTxTarget() {
  if (!PAN_ON || typeof panr === 'undefined') return null;
  if (!panr.hf.on || !panBrkOn('HF')) return { name: 'HF 9100', ok: false, why: 'HF 9100 전원이 꺼져 있습니다' };
  if (performance.now() < pans.hf.tune) return { name: 'HF 9100', ok: false, why: 'HF — 안테나 정합(TUNE) 중입니다' };
  return { name: 'HF 9100', f: panr.hf.f, ok: true, noAtc: true };
}
function _panBox(t, body) { return `<div class="pr-u pr-sys"><em>${t}</em>${body}</div>`; }
function panSysHtml() {
  const b = (a, t, title = '') => `<button class="pr-b" data-psa="${a}" title="${title}">${t}</button>`;
  return _panBox('FDC 155 <small>FLIGHT DIRECTOR</small>', `${b('fd', 'FD', '비행지시 막대 켜기/끄기')}${['HDG', 'NAV', 'ALT', 'IAS', 'GA'].map(m => b('fdm:' + m, m)).join('')}<div class="pr-disp sm" data-ps="fd"></div>`) +
    _panBox('W&B <small>총중량 · 무게중심</small>', `<div class="pr-row">${b('wb:crew-', '−')}<span data-ps="crew"></span>${b('wb:crew+', '+')}${b('wb:pax-', '−')}<span data-ps="pax"></span>${b('wb:pax+', '+')}</div>` +
      `<div class="pr-row">${b('wb:cargo-', '−')}<span data-ps="cargo"></span>${b('wb:cargo+', '+')}${b('wb:full', 'FUEL FULL', '연료 가득(908kg)')}</div><div class="pr-disp sm" data-ps="wb"></div>`) +
    _panBox('BREAKER PANEL 5α <small>당기면 꺼진다</small>', `<div class="pr-brk">${PAN_BRK.map(n => `<button class="pr-cb" data-psa="brk:${n}" data-cb="${n}" title="${n} 차단기">${n}</button>`).join('')}</div>`);
}
function panSysRender() {
  const host = document.getElementById('panrad'); if (!host) return;
  const set = (k, t) => { const e = host.querySelector(`[data-ps="${k}"]`); if (e && e.textContent !== t) e.textContent = t; };
  const wb = panWb();
  set('crew', `승무원 ${pans.wb.crew}`); set('pax', `승객 ${pans.wb.pax}`); set('cargo', `화물 ${pans.wb.cargo}kg`);
  set('wb', `GW ${Math.round(wb.gw)}kg${wb.over ? ' ▲MTOW' : ''} · CG ${wb.cg.toFixed(2)}m${wb.cgOk ? '' : ' ▲한계'} · 연료 앞 ${Math.round(pans.fuel.fwd)} 뒤 ${Math.round(pans.fuel.aft)}kg`);
  let m = []; try { if (hdgSelOn) m.push('HDG'); if (navApOn) m.push('NAV'); if (altHoldOn) m.push('ALT'); if (simIasOn || iasNsOn) m.push('IAS'); if (gaOn) m.push('GA'); } catch (e) { _swallow(e); }
  set('fd', !panBrkOn('FDC') ? 'FDC — 차단기' : pans.fd.on ? `FD ON ${m.join(' ') || '—'}` : 'FD OFF');
  host.querySelectorAll('[data-cb]').forEach(e => e.classList.toggle('out', !!pans.brk[e.dataset.cb]));
  host.querySelectorAll('[data-psa="fd"]').forEach(e => e.classList.toggle('on', pans.fd.on));
}
function panSysMount() {
  const host = document.getElementById('panrad'); if (!host || !host.dataset.built || host.dataset.sys) return;
  host.dataset.sys = '1';
  const col = host.querySelectorAll('.pr-col')[1]; if (!col) return;
  col.querySelectorAll('.pr-blank').forEach(e => e.remove());       // 겉모양만이던 FDC 155 · BREAKER 자리
  col.insertAdjacentHTML('beforeend', panSysHtml());
  host.addEventListener('click', e => { const b = e.target.closest('[data-psa]'); if (!b) return; e.stopPropagation(); pansAct(b.dataset.psa); });
  panSysRender();
}

// ── 성능 — SIM 의 무게 보정(perfWeightLb) · 호버 토크(perfHoverTq)를 팬더 총중량으로(기준 3,900kg = 흰수리 16,000lb 몫) ──
const PAN_GW_REF = 3900;
function _panPerfWrap() {
  if (!PAN_ON || window._panPerfWrapped || typeof window.perfHoverTq !== 'function') return;
  window._panPerfWrapped = true;
  const h0 = window.perfHoverTq;
  window.perfHoverTq = function () {
    const p = h0.apply(this, arguments); if (!p) return p;
    const k = Math.pow(panWb().gw / PAN_GW_REF, 1.5);
    return { oge: Number.isFinite(p.oge) ? p.oge * k : p.oge, ige: Number.isFinite(p.ige) ? p.ige * k : p.ige, wt: 16000 * panWb().gw / PAN_GW_REF };
  };
  window.perfWeightLb = function () { return 16000 * panWb().gw / PAN_GW_REF; };
}

if (PAN_ON) {
  let last = performance.now();
  setInterval(() => { const now = performance.now(), dt = Math.min(1, (now - last) / 1000) * (typeof simSpeed === 'number' && simSpeed > 0 ? simSpeed : 1); last = now; try { panSysTick(dt); } catch (e) { _swallow(e); } }, 250);
  setInterval(() => { try { panSysMount(); panSysRender(); } catch (e) { _swallow(e); } }, 500);
  // 흰수리 연료 화면 · 교관이 연료를 바꾸면(fuelSetTotal) 팬더 탱크도 같은 비율로
  try {
    if (typeof fuelSetTotal === 'function') {
      const f0 = fuelSetTotal;
      fuelSetTotal = function (lbs) { f0(lbs); if (!_panFuelSync) { const fr = Math.max(0, Math.min(1, (Number(lbs) || 0) / FUEL_MAX)); pans.fuel.fwd = PAN_FUEL_CAP.fwd * fr; pans.fuel.aft = PAN_FUEL_CAP.aft * fr; _pansSave(); } };
    }
  } catch (e) { _swallow(e); }
  const wrap = () => { try { _panPerfWrap(); } catch (e) { _swallow(e); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(wrap, 0)); else setTimeout(wrap, 0);
  setTimeout(wrap, 1500);
}
// 교관 창(31-ios.js) — 미러 · 조작 전달
try { if (typeof iosMirrorAdd === 'function') iosMirrorAdd(['pans']); if (typeof iosFnAllow === 'function') iosFnAllow(['pansAct', 'panSysHit']); } catch (e) { _swallow(e); }
