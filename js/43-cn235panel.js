'use strict';
// ══════════════════════════════════════════════════════
// CN-235 조종석 — 해양경찰 CN235-110 비행교범(AOM) 그림의 배치를 따른다(42-cn235.js 가 비행 모델)
//   그림 1-1-8  LH 계기판 : 위 BETA MODE ×2 · STALL · WARNING · CAUTION · AHS · 대기 속도계 · HSI · AOA
//                           가운데 Universal PFD(속도 띠 · 자세 · 고도 띠 · 헤딩 · FMA) · TAWS · 대기 자세계 · 고도계 · 승강계
//   그림 1-1-8  가운데 계기판 : TORQUE · ITT · NP · NG · FF(좌우) · PROP OIL · ENG OIL · TRIM · AIR TEMP · FLAP ·
//                           EXT DOORS · Universal MFD(지도 · 비행계획 상태) · FLAPS · 착륙장치 등 · 레버
//   그림 1-1-9  글레어실드 : 경고 패널(A · E) · FEATHER SYS(B) · 오토파일럿 모드 선택(C) · AP 조종(D)
//   그림 1-1-10 페데스탈 : CONSTANT TORQUE · APR · 무전 · CDU · 파워 레버 · 컨디션 레버 · 플랩 레버 · 착륙장치 비상 ·
//                           EMER & PARK BR · GUST LOCK · RUDDER TRIM · EMER TRIMS · ANTISKID
//   그림 1-1-14 조종간 : AP(끊기) · GA(복행) · SYN · PTT · 승강타 트림 · 도움날개 트림 — 키 · 조이스틱 단추
// PFD 창(03-pfd.js)이 cnDraw 를 부른다 — 창이 넓으면 셋(글레어실드 위 · LH · 가운데)을 함께, 좁으면 하나씩(위 탭으로 고른다)
// ══════════════════════════════════════════════════════
const CNP_BG = '#4b4a4e', CNP_EDGE = '#0b0b0c', CNP_DARK = '#1c1c1f';   // 팬더 하부 패널 색감(회색 판 · 검은 테 · 검은 기기)
const CNP_SIZE = { LH: [1000, 640], CTR: [1000, 660], GLR: [2000, 260], ALL: [2000, 920], OVHD: [1400, 800], CB: [1400, 560], CONS: [1400, 720], PERF: [1000, 640], FMS: [700, 960], RTU: [1000, 640], PED: [700, 1000], CONSL: [700, 720], CONSR: [700, 720] };
let cnPage = (() => { try { return localStorage.getItem('cnPage') || 'AUTO'; } catch (e) { return 'AUTO'; } })();
function cnPageSet(p) { cnPage = p; lsSet('cnPage', p); _cnRedraw(); }

// ── 누를 자리(그림 좌표) — 그리면서 적고, 캔버스에 붙여 둔다 ──
let _cnHits = null, _cnOX = 0, _cnOY = 0;
function _cnHit(x, y, w, h, fn, drag) { if (_cnHits) _cnHits.push({ x: x + _cnOX, y: y + _cnOY, w, h, fn, drag, ox: _cnOX, oy: _cnOY }); }

// ── 그리기 도구 ──
function _cnT(g, s, x, y, size, col, bold = true, align = 'center') { _b206Text(g, s, x, y, size, col || '#fff', bold, align); }
// 판 결 — 팬더 하부 패널처럼 위가 밝고(#57555a → #424145) 왼쪽 위에서 비스듬히 빛이 비친다(CNP_BG 로 칠한 판 위에)
function _cnSheen(g, x, y, w, h) {
  g.save();
  const v = g.createLinearGradient(0, y, 0, y + h); v.addColorStop(0, 'rgba(255,255,255,0.07)'); v.addColorStop(0.5, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.09)');
  g.fillStyle = v; g.fillRect(x, y, w, h);
  const d = g.createLinearGradient(x, y, x + Math.min(w, h) * 1.2, y + Math.min(w, h) * 1.2); d.addColorStop(0, 'rgba(255,255,255,0.07)'); d.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = d; g.fillRect(x, y, w, h);
  g.restore();
}
function _cnScrew(g, x, y, r = 5) {
  if (typeof pnlScrew === 'function') { pnlScrew(g, x, y, r); return; }   // 팬더 은빛 나사(60-seg7.js)
  g.save(); g.fillStyle = '#827e7c'; g.strokeStyle = '#2a2827'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); g.restore();
}
// 팔각 테(AOM 계기의 회색 테 · 나사 넷)
function _cnOct(g, cx, cy, R) {
  const r = R * 1.22, c = r * 0.42;
  g.save();
  const gr = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r); gr.addColorStop(0, '#8d999f'); gr.addColorStop(1, '#4f5a60');
  g.fillStyle = gr; g.strokeStyle = '#3a4246'; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(cx - r + c, cy - r); g.lineTo(cx + r - c, cy - r); g.lineTo(cx + r, cy - r + c); g.lineTo(cx + r, cy + r - c);
  g.lineTo(cx + r - c, cy + r); g.lineTo(cx - r + c, cy + r); g.lineTo(cx - r, cy + r - c); g.lineTo(cx - r, cy - r + c); g.closePath(); g.fill(); g.stroke();
  g.restore();
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dy]) => _cnScrew(g, cx + dx * r * 0.80, cy + dy * r * 0.80, R * 0.07));
}
// 숫자창 — 팬더 무전기와 같은 주황 필라멘트 일곱 조각(60-seg7.js seg7Draw) · 기억 채널 등 따로 밝힐 때만 색을 받는다(SEG7_HI)
const SEG7_HI = '#ffb43a';
function _cnDig(g, x, y, w, h, s, col) {
  if (typeof seg7Draw === 'function') { seg7Draw(g, x, y, w, h, s, { col: col === SEG7_HI ? SEG7_HI : undefined }); return; }
  g.save(); g.fillStyle = '#0b0b0b'; g.strokeStyle = '#555'; g.lineWidth = 1; g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h);
  g.font = `bold ${Math.round(h * 0.82)}px "Courier New", monospace`; g.fillStyle = '#ff7a33'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x + w / 2, y + h / 2 + 1); g.restore();
}
// 알림등 — 켜지면 그 색으로 밝게 · 꺼지면 어두운 같은 색
function _cnLamp(g, x, y, w, h, txt, on, col, fs) {
  g.save();
  g.fillStyle = '#151617'; g.fillRect(x - 3, y - 3, w + 6, h + 6);
  if (on && cn.ov && cn.ov.annLt === 'DIM') g.globalAlpha = 0.6;   // ANN LT DIM(RH 콘솔)
  if (on) { g.shadowColor = col; g.shadowBlur = 10; }
  g.fillStyle = on ? col : _cnDim(col); g.fillRect(x, y, w, h); g.shadowBlur = 0;
  const L = String(txt).split('\n'), f = fs || Math.min(h * 0.42 / Math.max(1, L.length * 0.8), 15);
  L.forEach((t, i) => _cnT(g, t, x + w / 2, y + h / 2 + (i - (L.length - 1) / 2) * f * 1.05, f, on ? (col === '#ffd21a' || col === '#f39a1f' ? '#2a1600' : '#fff') : 'rgba(255,255,255,0.28)'));
  g.restore();
}
function _cnDim(col) { return { '#e8231c': '#4a1210', '#f39a1f': '#4d3410', '#ffd21a': '#4a4010', '#28e04a': '#11331a', '#3cf': '#123040' }[col] || '#2a2a2a'; }
function _cnBtn(g, x, y, w, h, txt, on, fs) {
  g.save(); g.fillStyle = '#0f1011'; g.fillRect(x - 2, y - 2, w + 4, h + 4);
  g.fillStyle = on ? '#25512f' : '#232526'; g.fillRect(x, y, w, h); g.strokeStyle = on ? '#3cff6a' : '#555'; g.lineWidth = 1.2; g.strokeRect(x, y, w, h); g.restore();
  _cnT(g, txt, x + w / 2, y + h / 2, fs || Math.min(16, h * 0.42), on ? '#cfffd8' : '#e6e6e6');
}
function _cnBlackPanel(g, x, y, w, h, title) {
  g.save();                                               // 팬더 검은 기기(lc-blk) — 위가 밝은 결 · 비스듬한 빛
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#26262a'); gr.addColorStop(0.5, '#1c1c1f'); gr.addColorStop(1, '#151517');
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  const gl = g.createLinearGradient(x, y, x + w * 0.6, y + h * 0.6); gl.addColorStop(0, 'rgba(255,255,255,0.06)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gl; g.fillRect(x, y, w, h);
  g.strokeStyle = '#0b0b0c'; g.lineWidth = 2; g.strokeRect(x, y, w, h);
  g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 2, y + 2.5); g.lineTo(x + w - 2, y + 2.5); g.stroke();
  g.restore();
  [[x + 8, y + 8], [x + w - 8, y + 8], [x + 8, y + h - 8], [x + w - 8, y + h - 8]].forEach(([a, b]) => _cnScrew(g, a, b, 4));
  if (title) _cnT(g, title, x + w / 2, y + 16, 13, '#e6e6e6');
}

// ── 값 ──
function cnPanelVals() {
  const e = cn.eng, v = {
    ias: Math.max(0, S.spd || 0), alt: S.alt || 0, vs: S.vs || 0, pit: S.pit || 0, bnk: S.bnk || 0,
    hdg: (typeof toMag === 'function' ? toMag(S.hdg) : S.hdg), bug: (typeof selHdg !== 'undefined' ? (typeof toMag === 'function' ? toMag(selHdg) : selHdg) : 0),   // selHdg 는 진방위 — 카드(자북)와 같게
    tq: e.map(x => x.tq), itt: e.map(x => x.itt), np: e.map(x => x.np), ng: e.map(x => x.ng), ff: e.map(x => x.ff * 2.2046),
    oilP: e.map(x => x.ng > 50 ? 70 + x.tq * 0.3 : x.ng), oilT: e.map(x => x.ng > 50 ? 60 + x.tq * 0.25 : 20),
    pOilP: e.map(x => x.np > 30 ? 120 + x.tq * 0.4 : x.np), pOilT: e.map(x => x.np > 30 ? 55 + x.tq * 0.2 : 20),
    alpha: cn.alpha, as: cnAlphaStall(), flap: cn.flap, flapSel: cn.flapSel, gear: cn.gearPos, gearDn: cn.gearDn,
    fuel: cn.fuelKg, baro: (typeof window._qnhHpa === 'number' && Number.isFinite(window._qnhHpa) ? window._qnhHpa : 1013.25),
    vmo: cnVmo(), ra: (() => { try { return radarAltFt(); } catch (er) { return 9999; } })(),
    oat: (typeof _oatSurfaceC === 'number' ? _oatSurfaceC : 15) - 2 * (S.alt || 0) / 1000,
  };
  return v;
}

// ── 경고 패널(그림 1-1-9 A · E) — 글자 · 색 · 켜지는 때 ──
const _CNR = '#e8231c', _CNA = '#f39a1f';
function _cnW(fn) { return () => { try { return !!fn(); } catch (e) { return false; } }; }
const CN_ANN_A = [
  [['#1 ENG\nFIRE DET', _CNA], ['#1AC\nGEN', _CNA, _cnW(() => !cn.eng[0].run)], ['#1\nINVERTER', _CNA], ['STBY\nINVERTER', _CNA]],
  [['#1 ENG\nCHIP', _CNA], ['#1 INLET\nANTI ICE', _CNA], ['#1 PITOT\nHEATING', _CNA, _cnW(() => cn.ov && !cn.ov.pitotL)], ['AUX\nPITOT', _CNA, _cnW(() => cn.ov && !cn.ov.pitotAux)]],
  [['#1 ENG\nOIL FLTR', _CNA], ['#1 WSHLD\nHEATING', _CNA], ['#1 HYD\nPRESS', _CNA, _cnW(() => !cn.eng[0].run || (cn.ov && !cn.ov.hyd1))], ['HOT\nHYD OIL', _CNA]],
  [['#1 ENG\nFUEL FLTR', _CNA], ['#1 FUEL\nCOLD', _CNA], ['#1 FUEL\nLEVEL', _CNA, _cnW(() => cn.tank && cn.tank.mL < 200)], ['FLAP\nFAIL', _CNA, _cnW(() => typeof cnHydOk === 'function' && (!cnHydOk() || !cnCbOk('FLAPS SYS')) && Math.abs(cn.flapSel - cn.flap) > 0.5)]],
  [['—', _CNA], ['—', _CNA], ['—', _CNA], ['—', _CNA]],
];
const CN_ANN_A2 = [
  [['ELEVATOR\nFWD DISC', _CNA], ['AUTO\nFEATHER', _CNR], ['#1 DC\nGEN', _CNR, _cnW(() => !cn.eng[0].run || (cn.ov && !cn.ov.gen1))], ['#1 ENG\nFIRE', _CNR]],
  [['ELEVATOR\nREAR DISC', _CNA], ['FLAP\nASYM', _CNR], ['#1 DC\nGEN HOT', _CNR], ['#1 ENG\nFUEL PRESS', _CNR, _cnW(() => cn.cond[0] === 'OFF' || (cn.ov && (!cn.ov.fpL || !cn.ov.sovL)))]],
  [['AILERON\nFWD DISC', _CNA], ['WING\nOVERHEAT', _CNR], ['#1 BLEED\nHOT', _CNR], ['#1 ENG\nOIL PRESS', _CNR, _cnW(() => cn.eng[0].ng < 40)]],
  [['AILERON\nREAR DISC', _CNA], ['DOOR\nUNLOCKED', _CNR, _cnW(() => cn.ov && cn.ov.cargo === 'OPEN')], ['CABIN\nALTITUDE', _CNR, _cnW(() => (cn.cabAlt || 0) > 10000)], ['#1 PROP\nOIL PRESS', _CNR, _cnW(() => cn.eng[0].np < 30)]],
  [['#1 TRU', _CNA], ['—', _CNR], ['—', _CNR], ['LAVATORY\nFIRE', _CNR]],
];
const CN_ANN_E = [
  [['#2 ENG\nFIRE', _CNR], ['#2 DC\nGEN', _CNR, _cnW(() => !cn.eng[1].run || (cn.ov && !cn.ov.gen2))], ['BAT HOT', _CNR], ['FRONT\nANTISKID', _CNA, _cnW(() => !cn.antiskid)]],
  [['#2 ENG\nFUEL PRESS', _CNR, _cnW(() => cn.cond[1] === 'OFF' || (cn.ov && (!cn.ov.fpR || !cn.ov.sovR)))], ['#2 DC\nGEN HOT', _CNR], ['BAT-GEN\nUNTIE', _CNR], ['REAR\nANTISKID', _CNA, _cnW(() => !cn.antiskid)]],
  [['#2 ENG\nOIL PRESS', _CNR, _cnW(() => cn.eng[1].ng < 40)], ['#2 BLEED\nHOT', _CNR], ['GEAR UP', _CNR, _cnW(() => cnPanelAnn().gear)], ['EMER LTS', _CNA]],
  [['#2 PROP\nOIL PRESS', _CNR, _cnW(() => cn.eng[1].np < 30)], ['PROP\nBRAKE', _CNR], ['AUTO\nPILOT', _CNR, _cnW(() => cn.apWarn > 0)], ['—', _CNA]],
  [['CARGO\nFIRE', _CNR], ['—', _CNR], ['—', _CNR], ['—', _CNA]],
];
const CN_ANN_E2 = [
  [['ICE\nFORM', _CNA, _cnW(() => cn.ov && cn.ov.iceDet && typeof envIce !== 'undefined' && envIce.cond)], ['#2\nINVERTER', _CNA], ['#2 AC\nGEN', _CNA, _cnW(() => !cn.eng[1].run)], ['#2 ENG\nFIRE DET', _CNA]],
  [['HIGH PRESS\nDEICING', _CNA], ['#2 PITOT\nHEATING', _CNA, _cnW(() => cn.ov && !cn.ov.pitotR)], ['#2 INLET\nANTI ICE', _CNA], ['#2 ENG\nCHIP', _CNA]],
  [['WING/TAIL\nDEICING', _CNA, _cnW(() => (cn.ice || 0) > 0.2 && cn.ov && !cn.ov.wingTail)], ['#2 HYD\nPRESS', _CNA, _cnW(() => !cn.eng[1].run || (cn.ov && !cn.ov.hyd2))], ['#2 WSHLD\nHEATING', _CNA], ['#2 ENG\nOIL FLTR', _CNA]],
  [['—', _CNA], ['#2 FUEL\nLEVEL', _CNA, _cnW(() => cn.tank && cn.tank.mR < 200)], ['#2 FUEL\nCOLD', _CNA], ['#2 ENG\nFUEL FLTR', _CNA]],
  [['#2 TRU', _CNA], ['—', _CNA], ['—', _CNA], ['—', _CNA]],
];
let _cnAnnTest = 0;
const _cnAck = new Set();
function cnAnnLit() {
  const lit = [];
  [CN_ANN_A, CN_ANN_A2, CN_ANN_E, CN_ANN_E2].forEach(T => T.forEach(r => r.forEach(([t, c, f]) => { if (f && f()) lit.push([t, c]); })));
  return lit;
}
function cnMaster() {
  const lit = cnAnnLit();
  ['W', 'C'].forEach(k => { for (const key of [..._cnAck]) if (key[0] === k && !lit.some(([t]) => k + t === key)) _cnAck.delete(key); });
  return { warn: lit.some(([t, c]) => c === _CNR && !_cnAck.has('W' + t)), caut: lit.some(([t, c]) => c === _CNA && !_cnAck.has('C' + t)) };
}
function cnMasterAck(k) { cnAnnLit().forEach(([t, c]) => { if ((k === 'W') === (c === _CNR)) _cnAck.add(k + t); }); _cnRedraw(); }
function cnPanelAnn() {
  const v = cnPanelVals(), air = !cn.onGnd;
  return {
    stall: cn.stallWarn, gear: air && v.gear < 0.99 && v.ra < 1000 && cn.pl < 0.25 && !cn.mute,
    ovspd: v.ias > v.vmo + 1 || (v.flap > 0.5 && v.ias > 162) || (v.gear > 0.01 && v.ias > CN_P.vle + 2),
    pullUp: air && v.ra < 1500 && v.vs < -Math.max(1500, v.ra * 2.2),
  };
}

// ══ Universal PFD(그림 1-1-8 가운데) — 속도 띠 · 자세 · 고도 띠 · 승강 · 헤딩 띠 · FMA ══
function cnPfd(g, x, y, w, h, v) {
  if (typeof cnEfisOk === 'function' && !cnEfisOk('PFD')) { g.save(); g.fillStyle = '#5d676c'; g.fillRect(x - 22, y - 26, w + 44, h + 74); g.fillStyle = '#000'; g.fillRect(x - 4, y - 4, w + 8, h + 8); g.restore(); return; }   // 전원 · 회로차단기
  g.save();
  g.fillStyle = '#5d676c'; g.fillRect(x - 22, y - 26, w + 44, h + 74);           // 테(UNIVERSAL)
  _cnT(g, 'UNIVERSAL', x + w / 2, y - 13, 10, '#e8e8e8', false);
  g.fillStyle = '#000'; g.fillRect(x - 4, y - 4, w + 8, h + 8);
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  const cx = x + w / 2, cy = y + h * 0.48, ppd = h / 52;
  // 자세
  g.save(); g.translate(cx, cy); g.rotate(-v.bnk * D2R); g.translate(0, v.pit * ppd);
  g.fillStyle = '#2f6cb8'; g.fillRect(-w * 2, -h * 4, w * 4, h * 4); g.fillStyle = '#8a6a44'; g.fillRect(-w * 2, 0, w * 4, h * 4);
  g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(-w * 2, 0); g.lineTo(w * 2, 0); g.stroke();
  for (let p = -30; p <= 30; p += 5) {
    if (!p) continue;
    const yy = -p * ppd, half = p % 10 === 0 ? w * 0.11 : w * 0.05;
    g.lineWidth = 1.5; g.beginPath(); g.moveTo(-half, yy); g.lineTo(half, yy); g.stroke();
    if (p % 10 === 0) { _cnT(g, String(Math.abs(p)), -half - 14, yy, 13, '#fff', false); _cnT(g, String(Math.abs(p)), half + 14, yy, 13, '#fff', false); }
  }
  g.restore();
  // 뱅크 눈금 · 지시(흰 삼각)
  g.save(); g.translate(cx, cy); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 2; const r = h * 0.36;
  for (const b of [-60, -45, -30, -20, -10, 10, 20, 30, 45, 60]) { const a = (b - 90) * D2R, l = Math.abs(b) % 30 === 0 ? 12 : 7; g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a) * (r + l), Math.sin(a) * (r + l)); g.stroke(); }
  g.beginPath(); g.moveTo(0, -r); g.lineTo(-7, -r - 11); g.lineTo(7, -r - 11); g.closePath(); g.fill();
  g.rotate(-v.bnk * D2R); g.beginPath(); g.moveTo(0, -r + 1); g.lineTo(-8, -r + 13); g.lineTo(8, -r + 13); g.closePath(); g.fill();
  // 미끄럼(볼 대신 사다리꼴 — 방향타 트림 · 한 엔진)
  g.fillRect(-8 + (cn.slip || 0) * 14, -r + 15, 16, 4);
  g.restore();
  // FD(마젠타) — 원하는 자세 · 뱅크
  if (cn.fd.on) {
    g.save(); g.translate(cx, cy); g.rotate(-(cn.fd.roll - v.bnk) * D2R); g.translate(0, -(cn.fd.pitch - v.pit) * ppd);
    g.fillStyle = '#ff3fd0'; g.strokeStyle = '#000'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(-w * 0.2, 16); g.lineTo(-w * 0.2, 10); g.lineTo(0, -4); g.lineTo(w * 0.2, 10); g.lineTo(w * 0.2, 16); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  // 비행기 표지(검은 V · 노랑 테)
  g.save(); g.fillStyle = '#111'; g.strokeStyle = '#ffd21a'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx - w * 0.17, cy + 14); g.lineTo(cx - w * 0.07, cy + 14); g.lineTo(cx, cy + 6); g.lineTo(cx + w * 0.07, cy + 14); g.lineTo(cx + w * 0.17, cy + 14); g.closePath(); g.fill(); g.stroke();
  g.fillRect(cx - w * 0.30, cy - 3, w * 0.07, 6); g.strokeRect(cx - w * 0.30, cy - 3, w * 0.07, 6); g.fillRect(cx + w * 0.23, cy - 3, w * 0.07, 6); g.strokeRect(cx + w * 0.23, cy - 3, w * 0.07, 6); g.restore();
  // 속도 띠(왼쪽) — 10kt 당 h/14 · VMO 빨강 · 실속 빨강/노랑 · VREF
  const tx = x + 6, tw = w * 0.13, tt = y + h * 0.10, tb = y + h * 0.86, pk = (tb - tt) / 90;
  g.fillStyle = 'rgba(70,78,88,0.75)'; g.fillRect(tx, tt, tw, tb - tt);
  g.save(); g.beginPath(); g.rect(tx, tt, tw + 10, tb - tt); g.clip();
  for (let s = Math.floor((v.ias - 50) / 10) * 10; s <= v.ias + 50; s += 10) {
    if (s < 0) continue; const yy = cy - (s - v.ias) * pk;
    g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(tx + tw - 10, yy); g.lineTo(tx + tw, yy); g.stroke();
    if (s % 20 === 0) _cnT(g, String(s), tx + tw * 0.42, yy, 15, '#fff', false);
  }
  const band = (a, b, col, off) => { const y0 = cy - (b - v.ias) * pk, y1 = cy - (a - v.ias) * pk; g.fillStyle = col; g.fillRect(tx + tw + (off || 0), Math.min(y0, y1), 5, Math.abs(y1 - y0)); };
  const vs1 = cnVs(1);
  band(v.vmo, v.vmo + 60, '#e8231c'); band(0, vs1, '#e8231c'); band(vs1, vs1 * 1.13, '#ffd21a');
  g.restore();
  g.fillStyle = '#000'; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.fillRect(tx, cy - 15, tw + 4, 30); g.strokeRect(tx, cy - 15, tw + 4, 30);
  _cnT(g, String(Math.round(v.ias)), tx + tw / 2 + 2, cy, 20, v.ias > v.vmo ? '#ff4a3a' : '#fff');
  let sel = null; try { sel = (simModeOn ? simIasOn : iasNsOn) ? selSpd : null; } catch (e) { _swallow(e); }
  _cnT(g, sel != null ? String(Math.round(sel)) : '', tx + tw / 2, tt - 12, 15, '#3cff6a');
  // 고도 띠(오른쪽) — 100ft 당 · 고른 고도(청록)
  const ax = x + w - w * 0.17 - 6, aw = w * 0.17, ak = (tb - tt) / 1000;
  g.fillStyle = 'rgba(70,78,88,0.75)'; g.fillRect(ax, tt, aw, tb - tt);
  g.save(); g.beginPath(); g.rect(ax, tt, aw, tb - tt); g.clip();
  for (let a = Math.floor((v.alt - 600) / 100) * 100; a <= v.alt + 600; a += 100) {
    const yy = cy - (a - v.alt) * ak; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(ax, yy); g.lineTo(ax + 9, yy); g.stroke();
    if (a % 500 === 0) _cnT(g, String(a), ax + aw * 0.58, yy, 14, '#fff', false);
  }
  g.restore();
  g.fillStyle = '#000'; g.strokeStyle = '#fff'; g.fillRect(ax - 4, cy - 15, aw + 4, 30); g.strokeRect(ax - 4, cy - 15, aw + 4, 30);
  _cnT(g, String(Math.round(v.alt / 20) * 20), ax + aw / 2, cy, 18, '#fff');
  let selA = null; try { selA = altHoldOn ? selAlt : (typeof altaSel !== 'undefined' && altArmed ? altaSel : null); } catch (e) { _swallow(e); }
  _cnT(g, selA != null ? String(selA) : '', ax + aw / 2, tt - 12, 15, '#3cf');
  _cnT(g, `${(v.baro / 33.8639).toFixed(2)} IN`, ax + aw / 2, tb + 12, 12, '#3cf', false);
  // 승강(오른쪽 끝 바늘)
  const vsx = x + w - 4, vsk = clamp(v.vs / 2000, -1, 1);
  g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(vsx + 20, cy); g.lineTo(vsx - 4, cy - vsk * h * 0.32); g.stroke();
  if (Math.abs(v.vs) > 90) _cnT(g, String(Math.round(v.vs / 50) * 50), ax - 26, cy + h * 0.26 * -Math.sign(v.vs), 12, '#fff', false);
  // 전파고도
  if (v.ra < 2500) _cnT(g, `RA ${Math.round(v.ra / 10) * 10}`, cx + w * 0.18, cy + h * 0.24, 14, '#fff');
  // 헤딩 띠(아래)
  const hy = y + h - 26, hw = w * 0.56, hx = cx - hw / 2;
  g.fillStyle = 'rgba(70,78,88,0.75)'; g.fillRect(hx, hy, hw, 24);
  g.save(); g.beginPath(); g.rect(hx, hy, hw, 24); g.clip();
  for (let d = Math.floor((v.hdg - 40) / 5) * 5; d <= v.hdg + 40; d += 5) {
    const xx = cx + (d - v.hdg) * hw / 80, dd = normA(d);
    g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(xx, hy); g.lineTo(xx, hy + (d % 10 === 0 ? 8 : 4)); g.stroke();
    if (d % 30 === 0) _cnT(g, dd === 0 ? 'N' : dd === 90 ? 'E' : dd === 180 ? 'S' : dd === 270 ? 'W' : String(dd / 10), xx, hy + 16, 13, '#fff', false);
  }
  const bx = cx + normAS(v.bug - v.hdg) * hw / 80; g.fillStyle = '#3cf'; g.fillRect(bx - 6, hy, 12, 5);
  g.restore();
  g.fillStyle = '#000'; g.strokeStyle = '#fff'; g.fillRect(cx - 24, hy - 4, 48, 24); g.strokeRect(cx - 24, hy - 4, 48, 24);
  _cnT(g, String(Math.round(v.hdg) % 360 || 360).padStart(3, '0'), cx, hy + 8, 16, '#fff');
  // FMA(위) — 옆 · AP/YD · 아래위
  let lat = '', ver = '', arm = '';
  try {
    lat = navApOn ? (navSrc === 'FMS' ? 'FMS' : 'LOC') : hdgSelOn ? 'HDG' : cn.ga ? 'GA' : 'ROLL';
    ver = cn.ga ? 'GA' : gsOn ? 'GS' : altHoldOn ? 'ALT' : vsModeOn ? (selVS >= 1200 ? 'CLM' : selVS <= -1200 ? 'DSC' : 'VS') : (simModeOn ? simIasOn : iasNsOn) ? 'IAS' : 'PIT';
    arm = (gsArmed ? 'GS ' : '') + (altArmed ? 'ASEL' : '');
  } catch (e) { _swallow(e); }
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, y, w, 40);
  _cnT(g, lat, x + 44, y + 13, 16, '#3cff6a'); _cnT(g, ver, x + w - 44, y + 13, 16, '#3cff6a');
  _cnT(g, `${cn.ap ? 'AP1' : ''}${cn.ap && cn.yd ? ' / ' : ''}${cn.yd ? 'YD1' : ''}`, cx, y + 13, 15, cn.ap ? '#3cff6a' : cn.apWarn > 0 && (performance.now() / 300 | 0) % 2 ? '#ff3a2a' : '#ffd21a');
  _cnT(g, arm, x + w - 44, y + 31, 12, '#fff', false);
  if (cn.stallWarn) _cnT(g, 'STALL', cx, cy - h * 0.22, 24, (performance.now() / 250 | 0) % 2 ? '#ff3a2a' : '#fff');
  if (cnPanelAnn().pullUp) _cnT(g, 'PULL UP', cx, cy + h * 0.16, 22, '#ff3a2a');
  g.restore();
  // 아래 테 — TEST · 밝기
  g.save(); g.fillStyle = '#868f94'; g.fillRect(x - 22, y + h + 6, w + 44, 42); g.restore();
  _cnBtn(g, x + 60, y + h + 18, 52, 20, 'TEST', false, 11);
}
// ══ Universal MFD(그림 1-1-8 가운데 아래) — 비행계획 상태 · 지도(기수 위 원) ══
function cnNd(g, x, y, w, h, v) {
  if (typeof cnEfisOk === 'function' && !cnEfisOk('MFD/ND')) { g.save(); g.fillStyle = '#5d676c'; g.fillRect(x - 22, y - 20, w + 44, h + 62); g.fillStyle = '#000'; g.fillRect(x - 4, y - 4, w + 8, h + 8); g.restore(); return; }
  g.save();
  g.fillStyle = '#5d676c'; g.fillRect(x - 22, y - 20, w + 44, h + 62);
  g.fillStyle = '#000'; g.fillRect(x - 4, y - 4, w + 8, h + 8);
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  // 비행계획 상태(위 표)
  const wps = (typeof S !== 'undefined' && S.wps) || [], i0 = Math.max(0, S.awp || 0);
  _cnT(g, 'FLIGHT PLAN STATUS', x + 84, y + 14, 12, '#3cff6a', false, 'center');
  _cnT(g, 'FUEL', x + w * 0.66, y + 14, 12, '#3cff6a', false); _cnT(g, 'WEIGHT', x + w * 0.86, y + 14, 12, '#3cff6a', false);
  let gs = 140; try { gs = Math.max(60, groundSpdKt()); } catch (e) { _swallow(e); }
  let acc = 0; const rows = [['TO', i0], ['NX', i0 + 1], ['DEST', wps.length - 1]];
  rows.forEach(([lab, i], r) => {
    const wp = wps[i]; if (!wp || i < 0) return;
    let d = 0; try { d = r === 0 ? (S.dtw || 0) : distance(S.lat, S.lon, wp.lat, wp.lon); } catch (e) { _swallow(e); }
    const t = d / gs, fu = Math.max(0, cn.fuelKg * 2.2046 - (cn.eng[0].ff + cn.eng[1].ff) * 2.2046 * t);
    const yy = y + 36 + r * 19;
    _cnT(g, lab, x + 18, yy, 12, '#ff5aa8', false); _cnT(g, (wp.name || wp.id || 'WPT').slice(0, 6), x + 62, yy, 14, '#fff', false);
    _cnT(g, `${d.toFixed(1)}NM`, x + 150, yy, 14, '#fff', false); _cnT(g, `${Math.floor(t)}+${String(Math.round(t * 60 % 60)).padStart(2, '0')}`, x + 220, yy, 14, '#fff', false);
    _cnT(g, String(Math.round(fu)), x + w * 0.66, yy, 13, '#fff', false); _cnT(g, String(Math.round(cnMassKg() * 2.2046 - (cn.fuelKg * 2.2046 - fu))), x + w * 0.86, yy, 13, '#fff', false);
    acc += d;
  });
  let tas = v.ias; try { tas = v.ias * tasRatio(); } catch (e) { _swallow(e); }
  _cnT(g, `TAS ${Math.round(tas)}`, x + 50, y + 104, 15, '#fff', false); _cnT(g, `GS ${Math.round(gs)}`, x + 50, y + 122, 15, '#fff', false);
  try { _cnT(g, `W ${Math.round(normA(windDir))}/${Math.round(windSpd)}`, x + 50, y + 140, 12, '#fff', false); } catch (e) { _swallow(e); }
  _cnT(g, 'MENU', x + w - 50, y + 104, 12, '#3cff6a', false);
  // 원형 지도(기수 위)
  const cx = x + w / 2, cy = y + h * 0.66, R = Math.min(w * 0.36, h * 0.31);
  g.save(); g.translate(cx, cy);
  g.save(); g.rotate(-v.hdg * D2R);
  g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke();
  for (let d = 0; d < 360; d += 5) { const a = (d - 90) * D2R, l = d % 10 === 0 ? 10 : 5; g.beginPath(); g.moveTo(Math.cos(a) * R, Math.sin(a) * R); g.lineTo(Math.cos(a) * (R - l), Math.sin(a) * (R - l)); g.stroke(); }
  for (let d = 0; d < 360; d += 30) { g.save(); g.rotate(d * D2R); _cnT(g, d === 0 ? 'N' : d === 90 ? 'E' : d === 180 ? 'S' : d === 270 ? 'W' : String(d / 10), 0, -R + 20, 15, '#fff', false); g.restore(); }
  g.save(); g.rotate(v.bug * D2R); g.fillStyle = '#3cf'; g.fillRect(-8, -R - 6, 16, 6); g.restore();
  g.restore();
  // 비행계획 선(마젠타) — 50NM 범위
  const rng = 25, k = R / rng;
  const pt = wp => { const b = (bearing(S.lat, S.lon, wp.lat, wp.lon) - S.hdg) * D2R, d = distance(S.lat, S.lon, wp.lat, wp.lon) * k; return [Math.sin(b) * d, -Math.cos(b) * d]; };
  g.save(); g.beginPath(); g.arc(0, 0, R, 0, 7); g.clip();
  try {
    g.strokeStyle = '#ff3fd0'; g.lineWidth = 2; g.beginPath();
    wps.forEach((wp, i) => { const [px, py] = pt(wp); if (i === 0) g.moveTo(px, py); else g.lineTo(px, py); }); g.stroke();
    wps.forEach((wp, i) => { const [px, py] = pt(wp); g.fillStyle = i === S.awp ? '#ff3fd0' : '#fff'; g.beginPath(); g.arc(px, py, 4, 0, 7); g.fill(); _cnT(g, (wp.name || '').slice(0, 6), px + 22, py - 8, 11, '#fff', false); });
  } catch (e) { _swallow(e); }
  g.restore();
  // 기체
  g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -12); g.lineTo(0, 12); g.moveTo(-11, 0); g.lineTo(11, 0); g.moveTo(-5, 10); g.lineTo(5, 10); g.stroke();
  g.restore();
  _cnT(g, String(Math.round(v.hdg) % 360 || 360).padStart(3, '0'), cx, cy - R - 22, 16, '#fff');
  _cnT(g, `${rng}NM`, x + 30, y + h - 40, 12, '#3cf', false);
  try { if (S.awp >= 0 && S.wps[S.awp]) _cnT(g, `FMS1  ${S.wps[S.awp].name || ''}`, x + 70, y + h - 18, 13, '#ff3fd0', false); } catch (e) { _swallow(e); }
  try { const r2 = navRadios.NAV2; if (r2 && r2.id) _cnT(g, `VOR 2  ${r2.id}`, x + w - 70, y + h - 18, 13, '#fff', false); } catch (e) { _swallow(e); }
  g.restore();
}

// ══ 대기 계기 ══
function cnStbyAsi(g, cx, cy, R, v) {
  _cnOct(g, cx, cy, R); _b206Case(g, cx, cy, R);
  const map = s => 20 + (clamp(s, 50, 350) - 50) / 300 * 310;
  for (let s = 50; s <= 350; s += 10) { const big = s % 50 === 0; _b206Radial(g, cx, cy, R * (big ? 0.72 : 0.80), R * 0.9, map(s), '#fff', big ? 2 : 1); if (big) { const [tx, ty] = _pt(cx, cy, R * 0.56, map(s)); _cnT(g, String(s), tx, ty, R * 0.15, '#fff'); } }
  _cnT(g, 'AIRSPEED', cx, cy - R * 0.18, R * 0.11, '#fff'); _cnT(g, 'KNOTS', cx, cy + R * 0.22, R * 0.11, '#fff');
  // VMO 바늘(빨강 · 흰 줄무늬)
  g.save(); g.translate(cx, cy); g.rotate(map(v.vmo) * D2R); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#fff' : '#d22'; g.fillRect(-2.5, -R * 0.82 + i * R * 0.12, 5, R * 0.12); } g.restore();
  _b206Needle(g, cx, cy, R * 0.85, map(v.ias), R * 0.07); _b206Hub(g, cx, cy, R * 0.07);
}
function cnStbyHsi(g, cx, cy, R, v) {
  g.save(); g.fillStyle = '#4c565b'; g.fillRect(cx - R * 1.2, cy - R * 1.2, R * 2.4, R * 2.4); g.fillStyle = '#060606'; g.beginPath(); g.arc(cx, cy, R * 1.05, 0, 7); g.fill(); g.restore();
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => _cnScrew(g, cx + a * R * 1.08, cy + b * R * 1.08, R * 0.08));
  g.save(); g.translate(cx, cy); g.rotate(-v.hdg * D2R);
  for (let d = 0; d < 360; d += 5) { const a = (d - 90) * D2R, l = d % 10 === 0 ? R * 0.13 : R * 0.07; g.strokeStyle = '#fff'; g.lineWidth = d % 10 === 0 ? 2 : 1; g.beginPath(); g.moveTo(Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.95); g.lineTo(Math.cos(a) * (R * 0.95 - l), Math.sin(a) * (R * 0.95 - l)); g.stroke(); }
  for (let d = 0; d < 360; d += 30) { g.save(); g.rotate(d * D2R); _cnT(g, String(d / 10), 0, -R * 0.68, R * 0.15, '#fff'); g.restore(); }
  g.restore();
  // RMI 바늘 — 노랑(NAV 1 · VOR/FMS 쪽) · 초록(코스 · CDI)
  let c = { ok: false, dev: 0, crs: 0 }; try { c = b206Cdi(); } catch (e) { _swallow(e); }
  const crs = typeof toMag === 'function' ? toMag(c.crs) : c.crs;
  g.save(); g.translate(cx, cy); g.rotate((crs - v.hdg) * D2R); g.strokeStyle = '#59d35c'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(-R * 0.6, 0); g.lineTo(R * 0.6, 0); g.stroke(); g.restore();
  let brg = null; try { if (S.awp >= 0 && S.wps[S.awp]) brg = bearing(S.lat, S.lon, S.wps[S.awp].lat, S.wps[S.awp].lon) - S.hdg; } catch (e) { _swallow(e); }
  if (brg != null) { g.save(); g.translate(cx, cy); g.rotate(brg * D2R); g.strokeStyle = '#ffd21a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, R * 0.8); g.lineTo(0, -R * 0.8); g.stroke(); g.fillStyle = '#ffd21a'; g.beginPath(); g.moveTo(0, -R * 0.88); g.lineTo(-7, -R * 0.72); g.lineTo(7, -R * 0.72); g.closePath(); g.fill(); g.restore(); }
  g.save(); g.fillStyle = '#ffd21a'; g.beginPath(); g.moveTo(cx, cy - R * 0.96); g.lineTo(cx - 6, cy - R * 1.08); g.lineTo(cx + 6, cy - R * 1.08); g.closePath(); g.fill(); g.restore();
  g.save(); g.translate(cx, cy); g.rotate((v.bug - v.hdg) * D2R); g.fillStyle = '#e8231c'; g.beginPath(); g.moveTo(0, -R * 0.95); g.lineTo(-9, -R * 1.1); g.lineTo(9, -R * 1.1); g.closePath(); g.fill(); g.restore();
}
function cnAoaGauge(g, cx, cy, R, v) {
  _b206Case(g, cx, cy, R);
  const u = clamp(5 + v.alpha * 2.3, 0, 55), map = q => -150 + q / 50 * 270;
  _b206Arc(g, cx, cy, R * 0.84, map(10), map(28), '#18c23a', R * 0.12); _b206Arc(g, cx, cy, R * 0.84, map(28), map(36), '#f2c418', R * 0.12); _b206Arc(g, cx, cy, R * 0.84, map(36), map(50), '#e8231c', R * 0.12);
  [10, 20, 30, 40, 50].forEach(q => { const [tx, ty] = _pt(cx, cy, R * 0.58, map(q)); _cnT(g, String(q), tx, ty, R * 0.15, '#fff'); });
  _cnT(g, 'ANGLE', cx - R * 0.25, cy - R * 0.25, R * 0.12, '#fff'); _cnT(g, 'OF', cx - R * 0.25, cy - R * 0.12, R * 0.12, '#fff'); _cnT(g, 'ATTACK', cx - R * 0.25, cy + R * 0.01, R * 0.12, '#fff');
  _b206Needle(g, cx, cy, R * 0.8, map(u), R * 0.07); _b206Hub(g, cx, cy, R * 0.07);
}

// ══ LH 계기판(그림 1-1-8 · 1000×640) ══
function cnLhDraw(g, v) {
  const W = 1000, H = 640;
  g.save(); g.fillStyle = CNP_BG; g.strokeStyle = CNP_EDGE; g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, 92); g.lineTo(205, 92); g.bezierCurveTo(300, 92, 350, 4, 440, 4); g.lineTo(W, 4); g.lineTo(W, H - 40); g.lineTo(W - 22, H - 40); g.lineTo(W - 22, H); g.lineTo(0, H); g.closePath(); g.fill(); g.save(); g.clip(); _cnSheen(g, 0, 0, W, H); g.restore(); g.stroke(); g.restore();
  [[38, 120], [38, 265], [38, 410], [38, 555]].forEach(([a, b]) => _cnScrew(g, a, b, 7));
  const an = cnPanelAnn(), M = cnMaster();
  // 위 등
  _cnLamp(g, 398, 30, 48, 34, 'BETA\nMODE', cn.pl < 0 && cn.eng[0].run, '#f39a1f', 11);
  _cnLamp(g, 543, 30, 48, 34, 'BETA\nMODE', cn.pl < 0 && cn.eng[1].run, '#f39a1f', 11);
  _cnLamp(g, 625, 28, 62, 34, 'STALL', an.stall || (cn.stallTest || 0) > performance.now(), '#e8231c', 15);
  _cnLamp(g, 733, 28, 62, 34, 'WARNING', M.warn && (performance.now() / 400 | 0) % 2 === 0, '#e8231c', 13); _cnHit(733, 28, 62, 34, () => cnMasterAck('W'));
  _cnLamp(g, 840, 28, 62, 34, 'CAUTION', M.caut, '#f39a1f', 13); _cnHit(840, 28, 62, 34, () => cnMasterAck('C'));
  // AHS(◀ ▶ DG)
  _cnBlackPanel(g, 95, 112, 148, 54); _cnT(g, 'AHS', 169, 122, 10, '#ddd'); _cnT(g, 'SLEW     MODE', 169, 132, 8, '#bbb', false);
  let dg = false; try { dg = hdgRef === 'DG'; } catch (e) { _swallow(e); }
  _cnBtn(g, 108, 138, 30, 22, '◀', false, 12); _cnBtn(g, 142, 138, 30, 22, '▶', false, 12); _cnBtn(g, 178, 138, 40, 22, 'D G', dg, 11);
  _cnHit(108, 138, 30, 22, () => { try { dgAdjust(-1); } catch (e) { _swallow(e); } }); _cnHit(142, 138, 30, 22, () => { try { dgAdjust(1); } catch (e) { _swallow(e); } });
  _cnHit(178, 138, 40, 22, () => { try { toggleHdgRef(); } catch (e) { _swallow(e); } });
  // 왼쪽 열 — 대기 속도계 · HSI · AOA
  cnStbyAsi(g, 166, 252, 60, v);
  cnStbyHsi(g, 172, 412, 62, v);
  cnAoaGauge(g, 166, 560, 46, v);
  _cnLamp(g, 236, 548, 40, 26, 'AOA\nICE', false, '#f39a1f', 9);
  // Universal PFD
  cnPfd(g, 352, 98, 272, 270, v);
  // STANDBY ATT PWR · LH HOT BUS · TAWS
  _cnLamp(g, 668, 100, 58, 28, 'STANDBY\nATT PWR', false, '#f39a1f', 9);
  _cnLamp(g, 736, 102, 34, 24, 'LH HOT\nBUS', false, '#e8231c', 7);
  _cnBlackPanel(g, 784, 82, 184, 58); _cnT(g, 'TAWS', 876, 92, 10, '#ddd');
  _cnLamp(g, 798, 104, 36, 28, 'PULL\nUP', an.pullUp, '#e8231c', 9); _cnLamp(g, 838, 104, 36, 28, 'BELOW\nG/S', false, '#f39a1f', 7);
  _cnLamp(g, 878, 104, 36, 28, 'GPWS\nINOP', false, '#f39a1f', 8); _cnLamp(g, 918, 104, 36, 28, 'TERR\nINHB', false, '#f39a1f', 8);
  // 오른쪽 — 대기 자세계 · 고도계 · 승강계
  _cnOct(g, 729, 228, 56); b206Attitude(g, 729, 228, 56, v.pit, v.bnk);
  _cnOct(g, 900, 228, 56); b206Altimeter(g, 900, 228, 56, v.alt, v.baro / 33.8639);
  _cnOct(g, 900, 366, 56); b206Vsi(g, 900, 366, 56, v.vs);
  // LAUNCHER INDICATION · 속도 한계표
  _cnBlackPanel(g, 845, 438, 108, 104); _cnT(g, 'LAUNCHER', 899, 456, 10, '#eee', false); _cnT(g, 'INDICATION', 899, 468, 10, '#eee', false);
  _cnT(g, 'FLARE', 899, 482, 9, '#eee', false); _cnBtn(g, 875, 490, 48, 16, 'OPEN', false, 9); _cnBtn(g, 875, 508, 48, 16, 'OPEN', false, 9); _cnT(g, 'MARINE MARKER', 899, 532, 8, '#eee', false);
  g.save(); g.fillStyle = '#121314'; g.fillRect(760, 556, 200, 66); g.restore();
  _cnT(g, 'AIRSPEED LIMITS (I A S)', 860, 566, 9, '#fff', false);
  ['VMO  SL 230 · 20000FT 200 · 25000FT 180 KT', 'VA (MANEUVERING) 160 KT', 'VFE  T/OFF 10 · APPR 15 · LNDG 23  160 KT', 'VLE (LANDING GEAR EXTENDED) 150 KT'].forEach((t, i) => _cnT(g, t, 860, 580 + i * 11, 7.5, '#ddd', false));
}

// ══ 가운데 계기판(그림 1-1-8 · 1000×660) ══
function cnCtrDraw(g, v) {
  const W = 1000, H = 660;
  g.save(); g.fillStyle = CNP_BG; g.strokeStyle = CNP_EDGE; g.lineWidth = 3; g.fillRect(2, 2, W - 4, H - 4); _cnSheen(g, 2, 2, W - 4, H - 4); g.strokeRect(2, 2, W - 4, H - 4); g.restore();
  const R = 44;
  const pair = (y, title, vals, o, dig) => [0, 1].forEach(i => {
    const cx = 146 + i * 108; _cnOct(g, cx, y, R);
    b206RoundGauge(g, cx, y, R, Object.assign({ fs: R * 0.18 }, o, { val: clamp(vals[i], o.lo, o.hi * 1.04), title: title, ty: -0.12 }));
    if (dig) _cnDig(g, cx - 22, y + R * 0.42, 44, 15, dig(vals[i]));
  });
  pair(80, ['TORQUE', 'X 100 FT/LB'], v.tq.map(q => q * 0.0424), { lo: 0, hi: 5, maj: 1, min: 0.5, bands: [[0.4, 4.24, '#18c23a'], [4.24, 4.53, '#f2c418']], redline: [4.53], lab: q => q ? String(q) : null });   // 424 = 이륙 · 453 = APR(1,870SHP)
  pair(196, ['ITT', 'X 100 °C'], v.itt.map(t => t / 100), { lo: 2, hi: 10, maj: 1, min: 0.5, bands: [[4, 9.21, '#18c23a'], [9.21, 9.5, '#f2c418']], redline: [9.5], lab: q => q % 2 === 0 ? String(q) : null }, t => String(Math.round(t * 100)));   // ITT 921~950°C(5분)
  pair(312, ['NP', '% RPM'], v.np, { lo: 15, hi: 125, maj: 20, min: 10, bands: [[84, 102, '#18c23a'], [40, 84, '#f2c418']], redline: [102], lab: q => (q === 15 || q === 45 || q === 65 || q === 85 || q === 105 || q === 125) ? String(q) : null }, n => n.toFixed(1));
  pair(428, ['NG', '% RPM'], v.ng, { lo: 0, hi: 110, maj: 20, min: 10, bands: [[60, 101, '#18c23a']], redline: [101], lab: q => q % 20 === 0 ? String(q) : null }, n => n.toFixed(1));
  pair(544, ['FF', 'PPH X 100'], v.ff.map(f => f / 100), { lo: 0, hi: 10, maj: 2, min: 1, bands: [[1, 8, '#18c23a']], lab: q => String(q) }, f => (f * 10).toFixed(1));
  // PROP OIL · ENG OIL(겹 계기)
  [0, 1].forEach(i => {
    const cx = 372 + i * 120;
    _cnOct(g, cx, 80, R); b206DualGauge(g, cx, 80, R, { lo: 0, hi: 125, maj: 25, min: 25, val: v.pOilT[i], bands: [[50, 100, '#18c23a'], [100, 125, '#f2c418']], unit: '°C', lab: q => q % 50 === 0 ? String(q) : null }, { lo: 0, hi: 200, maj: 50, min: 50, val: v.pOilP[i], bands: [[100, 180, '#18c23a']], unit: 'PSI', lab: q => q % 100 === 0 ? String(q) : null }, ['PROP OIL']);
    _cnOct(g, cx, 196, R); b206DualGauge(g, cx, 196, R, { lo: 0, hi: 150, maj: 50, min: 25, val: v.oilT[i], bands: [[50, 120, '#18c23a'], [120, 150, '#f2c418']], unit: '°C', lab: q => q % 50 === 0 ? String(q) : null }, { lo: 0, hi: 200, maj: 50, min: 50, val: v.oilP[i], bands: [[60, 160, '#18c23a']], unit: 'PSI', lab: q => q % 100 === 0 ? String(q) : null }, ['ENG OIL']);
  });
  // TRIM(도움날개 · 승강타 · 방향타)
  {
    const x0 = 576, y0 = 28; g.save(); g.fillStyle = '#5e6a70'; g.fillRect(x0, y0, 118, 214); g.fillStyle = '#0b0b0b'; g.fillRect(x0 + 10, y0 + 10, 98, 194); g.restore();
    _cnT(g, 'TRIM', x0 + 59, y0 + 22, 12, '#fff');
    const ail = typeof simTrim !== 'undefined' ? simTrim.roll : 0, ele = typeof simTrim !== 'undefined' ? -simTrim.pitch : 0;
    const arc = (cx, cy, r, val, lab) => { _b206Arc(g, cx, cy, r, -60, 60, '#666', 2); _b206Needle(g, cx, cy + 0, r, clamp(val, -1, 1) * 55, 3, '#fff', 0.1); _cnT(g, lab, cx, cy + 14, 9, '#fff'); };
    arc(x0 + 40, y0 + 80, 30, ail / 10, '10 AILERON 10');
    arc(x0 + 40, y0 + 170, 30, cn.rudTrim, 'L RUDDER R');
    g.save(); g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(x0 + 84, y0 + 44, 14, 140); g.fillStyle = '#3cff6a'; g.fillRect(x0 + 82, y0 + 112 - clamp(ele / 20, -1, 1) * 64, 18, 5); g.restore();
    _cnT(g, 'NOSE', x0 + 92, y0 + 36, 7, '#fff'); _cnT(g, 'UP', x0 + 92, y0 + 42, 6, '#fff'); _cnT(g, 'NOSE DN', x0 + 92, y0 + 192, 6, '#fff');
  }
  // AIR TEMP · FLAP(UP · TO · APP · DN) · EXT DOORS
  {
    _cnOct(g, 760, 82, 46); _b206Case(g, 760, 82, 46);
    const map = t => -135 + (t + 60) / 120 * 270; [-40, -20, 0, 20, 40, 60].forEach(t => { const [tx, ty] = _pt(760, 82, 46 * 0.6, map(t)); _cnT(g, String(t), tx, ty, 9, '#fff'); });
    _cnT(g, 'AIR °C', 778, 70, 8, '#fff'); _cnT(g, 'TEMP', 778, 80, 8, '#fff'); _b206Needle(g, 760, 82, 40, map(v.oat), 3); _b206Hub(g, 760, 82, 4);
    _cnOct(g, 760, 206, 46); _b206Case(g, 760, 206, 46);
    const fm = f => f <= 10 ? f / 10 * 60 : f <= 15 ? 60 + (f - 10) / 5 * 60 : 120 + (f - 15) / 8 * 60;
    [['UP', 0], ['TO', 10], ['APP', 15], ['DN', 23]].forEach(([t, f]) => { const [tx, ty] = _pt(760, 206, 46 * 0.6, fm(f)); _cnT(g, t, tx, ty, 9, '#fff'); _b206Radial(g, 760, 206, 46 * 0.78, 46 * 0.9, fm(f), '#fff', 1.5); });
    _cnT(g, 'FLAP', 738, 214, 10, '#fff'); _b206Needle(g, 760, 206, 38, fm(v.flap), 4); _b206Hub(g, 760, 206, 4);
    _cnHit(714, 160, 92, 92, () => { const F = CN_P.flaps, i = F.indexOf(cn.flapSel); cnFlapSet(F[(i + 1) % F.length]); });
    _cnBlackPanel(g, 820, 32, 104, 190, null); _cnT(g, 'EXT DOORS', 872, 46, 11, '#fff'); _cnT(g, 'TEST', 896, 58, 8, '#ccc');
    g.save(); g.strokeStyle = '#ddd'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(872, 70); g.quadraticCurveTo(882, 80, 882, 110); g.lineTo(906, 120); g.lineTo(906, 128); g.lineTo(882, 128); g.lineTo(880, 190); g.lineTo(894, 200); g.lineTo(850, 200); g.lineTo(864, 190); g.lineTo(862, 128); g.lineTo(838, 128); g.lineTo(838, 120); g.lineTo(862, 110); g.quadraticCurveTo(862, 80, 872, 70); g.stroke(); g.restore();
    [[862, 104], [882, 104], [862, 150], [882, 150], [872, 184]].forEach(([a, b]) => { g.save(); g.fillStyle = '#4a1210'; g.beginPath(); g.arc(a, b, 6, 0, 7); g.fill(); g.restore(); });
  }
  // Universal MFD
  cnNd(g, 360, 296, 314, 302, v);
  // FLAPS(ASYM · RESET · BITE) · STALL/FLAP JOE MODE
  _cnBlackPanel(g, 744, 290, 118, 112); _cnT(g, 'FLAPS', 803, 302, 10, '#ddd'); _cnLamp(g, 768, 312, 70, 18, 'ASYM / FLAPS', false, '#e8231c', 7);
  g.save(); g.fillStyle = '#111'; g.beginPath(); g.arc(780, 366, 13, 0, 7); g.fill(); g.restore(); _cnT(g, 'RESET', 780, 345, 8, '#ddd'); _cnBtn(g, 812, 356, 36, 22, 'BITE', false, 8);
  g.save(); g.fillStyle = '#6a7a80'; g.fillRect(868, 284, 62, 26); g.restore(); _cnT(g, 'STALL/FLAP', 899, 292, 7, '#fff'); _cnT(g, 'JOE MODE', 899, 302, 7, '#fff');
  _cnBtn(g, 876, 318, 46, 28, 'ENABLE', false, 8); _cnBtn(g, 876, 358, 46, 28, 'FLAP 23 DIS', false, 7);
  // 착륙장치 — 세 초록등 · 레버(빨간 바퀴 손잡이)
  const tr = v.gear > 0.01 && v.gear < 0.99;
  [[796, 436], [767, 468], [826, 468]].forEach(([a, b]) => { g.save(); g.fillStyle = '#1a1c1e'; g.fillRect(a - 14, b - 14, 28, 28); g.fillStyle = v.gear > 0.99 ? '#28e04a' : tr ? '#e8231c' : '#183020'; if (v.gear > 0.99) { g.shadowColor = '#28e04a'; g.shadowBlur = 8; } g.fillRect(a - 11, b - 11, 22, 22); g.restore(); });
  g.save(); g.fillStyle = '#2a2d30'; g.fillRect(752, 508, 80, 124); g.fillStyle = '#0c0d0e'; g.fillRect(784, 520, 16, 100); g.restore();
  _cnT(g, 'UP', 766, 530, 9, '#ddd'); _cnT(g, 'UP', 818, 530, 9, '#ddd'); _cnT(g, 'DOWN', 766, 590, 7, '#ddd'); _cnT(g, 'DOWN', 818, 590, 7, '#ddd');
  const ly = v.gearDn ? 604 : 534;
  g.save(); g.fillStyle = '#c0c4c8'; g.fillRect(788, Math.min(ly, 560), 8, Math.abs(ly - 560) + 6); g.fillStyle = '#d42020'; g.beginPath(); g.ellipse(792, ly, 13, 17, 0, 0, 7); g.fill(); g.restore();
  _cnHit(752, 508, 80, 124, () => cnGearToggle());
  // 연료 · 무게(가운데 아래 작은 판)
  g.save(); g.fillStyle = '#121314'; g.fillRect(864, 420, 120, 84); g.restore();
  _cnT(g, 'FUEL QTY', 924, 432, 9, '#9fd'); _cnT(g, `${Math.round(v.fuel * 2.2046)} LB`, 924, 450, 14, cn.fuelKg < 400 ? '#ffd21a' : '#3cff6a');
  _cnT(g, `GW ${Math.round(cnMassKg() * 2.2046)}`, 924, 470, 11, '#cfd'); _cnT(g, `VS1 ${Math.round(cnVs(1))} KT`, 924, 488, 11, '#cfd');
}

// ══ 글레어실드(그림 1-1-9 · 2000×260) — A · B · C · D · E ══
function _cnAnnGrid(g, x, y, T, cw, ch) {
  T.forEach((row, r) => row.forEach(([t, c, f], i) => {
    const on = _cnAnnTest > performance.now() || (f && f());
    _cnLamp(g, x + i * (cw + 6), y + r * (ch + 5), cw, ch, t, on, c, Math.min(10.5, ch * 0.3));
  }));
}
function cnGlareDraw(g, v) {
  const W = 2000, H = 260;
  g.save(); g.fillStyle = '#4a4d51'; g.beginPath(); g.moveTo(0, H); g.lineTo(140, 6); g.lineTo(W - 140, 6); g.lineTo(W, H); g.closePath(); g.fill(); g.restore();
  // 양 끝 시계
  [60, W - 60].forEach(cx => { _b206Case(g, cx, 110, 34); const d = new Date(); _b206Needle(g, cx, 110, 28, (d.getHours() % 12) * 30 + d.getMinutes() * 0.5, 3); _b206Needle(g, cx, 110, 32, d.getMinutes() * 6, 2); _b206Hub(g, cx, 110, 3); });
  // A(왼쪽) — 주황 4×5 · 빨강/주황 4×5 · TEST/BRIGHT
  g.save(); g.fillStyle = '#1b1c1e'; g.fillRect(104, 14, 640, 236); g.restore();
  _cnAnnGrid(g, 112, 22, CN_ANN_A, 64, 40); _cnAnnGrid(g, 396, 22, CN_ANN_A2, 64, 40);
  _cnT(g, 'TEST', 712, 40, 11, '#ddd'); _cnBtn(g, 695, 52, 34, 34, '◉', _cnAnnTest > performance.now(), 14); _cnHit(695, 52, 34, 34, () => { _cnAnnTest = performance.now() + 3000; _cnRedraw(); });
  _cnT(g, 'BRIGHT', 712, 120, 9, '#ddd'); _cnT(g, 'DIM', 712, 200, 9, '#ddd');
  g.save(); g.translate(-96, 0); const _ox0 = _cnOX; _cnOX -= 96;
  // B — FEATHER SYS
  _cnBlackPanel(g, 852, 14, 150, 236, 'FEATHER SYS');
  const arm = cn.apr && cn.eng[0].run && cn.eng[1].run && cn.pl > 0.6;
  _cnLamp(g, 900, 50, 56, 22, 'ARM', arm, '#28e04a', 12); _cnLamp(g, 900, 76, 56, 22, 'FAIL', !cn.eng[0].run || !cn.eng[1].run, '#e8231c', 12);
  _cnT(g, 'AUTO', 880, 120, 10, '#ddd'); _cnT(g, 'MAN', 960, 120, 10, '#ddd'); _cnT(g, 'CONTROL', 927, 222, 9, '#ddd');
  pnlKnob(g, 927, 180, 15, 0);   // 팬더 검은 노브(60-seg7.js)
  // C — 오토파일럿 모드 선택(위 표시 · 단추 열)
  const md = cnApModes();
  _cnBlackPanel(g, 1014, 14, 380, 120);
  g.save(); g.fillStyle = '#060606'; g.fillRect(1030, 24, 348, 30); g.restore();
  [['TRIM', md.trim, '#ffd21a'], ['HDG', md.HDG], ['NAV', md.NAV], ['APPR', md.APPR], ['B/C', md.BC], ['CLM', md.CLIMB], ['ALT', md.ALT], ['VS', md.VS], ['GS', md.GS], ['IAS', md.IAS], ['GA', md.GA], ['DSC', md.DSC], ['AP', cn.ap]].forEach(([t, on, col], i) => _cnT(g, t, 1044 + i * 26.5, 39, 10, on ? (col || '#3cff6a') : '#2c3a30'));
  const bc = [['HDG', 'HDG'], ['NAV', 'NAV'], ['APPR', 'APPR'], ['B/C', 'BC'], ['CLIMB', 'CLIMB'], ['ALT', 'ALT'], ['ALT SEL', 'ASEL'], ['VS', 'VS'], ['IAS', 'IAS'], ['DSC', 'DSC']];
  bc.forEach(([t, k], i) => { const bx = 1034 + (i % 5) * 70, by = 62 + (i / 5 | 0) * 34; _cnBtn(g, bx, by, 60, 26, t, md[k], 12); _cnHit(bx, by, 60, 26, () => cnApMode(k)); });
  // D — YAW ENG · AP ENG · 선회 노브 · SR · 1/2φ · 피치 휠
  _cnBlackPanel(g, 1014, 138, 380, 112);
  g.save(); g.fillStyle = '#060606'; g.fillRect(1030, 146, 348, 22); g.restore();
  _cnT(g, `YAW ${cn.yd ? '' : 'DIS'}   AP ${cn.ap ? '' : 'DIS'}   ${cn.sr ? 'SR' : ''} ${cn.half ? '1/2Ø' : ''}`, 1204, 157, 11, cn.ap ? '#3cff6a' : '#ffd21a');
  _cnBtn(g, 1032, 178, 40, 54, 'YAW\nENG', cn.yd, 9); _cnHit(1032, 178, 40, 54, () => { cn.yd = !cn.yd; _cnRedraw(); });
  _cnBtn(g, 1080, 178, 40, 54, 'AP\nENG', cn.ap, 9); _cnHit(1080, 178, 40, 54, () => cnApEng());
  pnlKnob(g, 1190, 204, 25, 0);
  _cnT(g, 'L', 1150, 182, 10, '#ddd'); _cnT(g, 'R', 1230, 182, 10, '#ddd');
  _cnHit(1158, 174, 32, 60, () => applyDelta('hdg', -10)); _cnHit(1190, 174, 32, 60, () => applyDelta('hdg', 10));
  _cnBtn(g, 1248, 176, 32, 24, 'SR', cn.sr, 9); _cnHit(1248, 176, 32, 24, () => { cn.sr = !cn.sr; _cnRedraw(); });
  _cnBtn(g, 1248, 208, 32, 24, '1/2Ø', cn.half, 8); _cnHit(1248, 208, 32, 24, () => { cn.half = !cn.half; _cnRedraw(); });
  g.save(); g.fillStyle = '#7d8388'; g.fillRect(1296, 172, 66, 68); g.strokeStyle = '#444'; for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(1300, 180 + i * 6); g.lineTo(1358, 180 + i * 6); g.stroke(); } g.restore();
  _cnT(g, '▲DN', 1329, 168, 9, '#fff'); _cnT(g, '▼UP', 1329, 248, 9, '#fff');
  _cnHit(1296, 172, 66, 34, () => cnPitchWheel(-1)); _cnHit(1296, 206, 66, 34, () => cnPitchWheel(1));
  _cnOX = _ox0; g.restore();
  // E(오른쪽)
  g.save(); g.fillStyle = '#1b1c1e'; g.fillRect(1310, 14, 590, 236); g.restore();
  _cnAnnGrid(g, 1318, 22, CN_ANN_E, 64, 40); _cnAnnGrid(g, 1610, 22, CN_ANN_E2, 64, 40);
}
// 오토파일럿 모드(그림 1-1-9 C) — 이 앱의 상위모드에 잇는다
function cnApModes() {
  const o = {};
  try {
    o.HDG = hdgSelOn && !navApOn; o.NAV = navApOn && !gsOn && !gsArmed && !navBcOn; o.APPR = navApOn && (gsOn || gsArmed); o.BC = navApOn && navBcOn;
    o.CLIMB = vsModeOn && selVS >= 1200; o.DSC = vsModeOn && selVS <= -1200; o.VS = vsModeOn && !o.CLIMB && !o.DSC;
    o.ALT = altHoldOn; o.ASEL = !!altArmed; o.GS = gsOn; o.IAS = simModeOn ? simIasOn : iasNsOn; o.GA = cn.ga;
    o.trim = Math.abs(simTrim.pitch || 0) > 15;
  } catch (e) { _swallow(e); }
  return o;
}
function cnApMode(k) {
  try {
    afcsCmd();
    const vsOff = () => { vsModeOn = false; };
    if (k === 'HDG') fcpSync('hdg');
    else if (k === 'NAV') toggleNavAp();
    else if (k === 'APPR') { navBcOn = false; if (!navApOn) toggleNavAp(); if (!gsOn && !gsArmed) toggleGs(); }
    else if (k === 'BC') {   // 백코스 — NAV1 LOC 뒤쪽 코스(01b-state-nav.js navApBankTarget) · 걸려 있으면 푼다 · G/S 는 쓰지 않는다
      if (navApOn && navBcOn) toggleNavAp();
      else if (!(navRadios.NAV1 && navRadios.NAV1.loc)) uiToast('B/C — NAV1 에 LOC 주파수를 넣으십시오', 'warn');
      else { if (navSrc !== 'NAV1') setNavSrc('NAV1'); if (!navApOn) toggleNavAp(); navBcOn = true; if (gsOn || gsArmed) toggleGs(); }
    }
    else if (k === 'CLIMB' || k === 'DSC') {
      const on = cnApModes()[k];
      if (altHoldOn) toggleAltHold();
      if (on) vsOff(); else { selVS = k === 'CLIMB' ? 1500 : -1500; vsModeOn = true; }
    }
    else if (k === 'VS') { if (altHoldOn) toggleAltHold(); if (vsModeOn) vsOff(); else { selVS = Math.round((S.vs || 0) / 100) * 100; vsModeOn = true; } }
    else if (k === 'ALT') { vsOff(); toggleAltHold(); }
    else if (k === 'ASEL') { altaPush(); }
    else if (k === 'IAS') { vsOff(); fcpSync('ias'); }
    cn.ga = false;
  } catch (e) { _swallow(e); }
  _cnRedraw();
}
// VERTICAL TRIM(피치 휠 · AOM) — ALT 25ft · IAS 1kt · VS 200fpm(그 밖은 VS 로)
function cnPitchWheel(d) {
  try {
    if (altHoldOn) { selAlt = Math.max(0, selAlt + (d < 0 ? -25 : 25)); }
    else if (simModeOn ? simIasOn : iasNsOn) { selSpd = Math.max(80, selSpd + (d < 0 ? 1 : -1)); }
    else { if (!vsModeOn) { selVS = Math.round((S.vs || 0) / 100) * 100; vsModeOn = true; } selVS = clamp(selVS + (d < 0 ? -200 : 200), -3000, 3000); }
  } catch (e) { _swallow(e); }
  _cnRedraw();
}

// ══ 판 한 장(PFD 창 · Cockpit 모드) — 넓으면 셋을 함께, 좁으면 위 탭으로 고른 하나 ══
// PFD 창 = LH 계기판 — 다른 판(CENTER · GLARE · OVHD · C/B · CONSOLE · W&B · FMS · RTU · PED)은 위 창 탭의 제 화면(아래 CN_SCREENS)
function cnDraw(g, x, y, w, h) {
  if (!(w > 40 && h > 40)) return;
  cnDrawPage(g, x, y, w, h, 'LH', false);
}
// fill — 칸에 꽉 차게 늘여 그린다(Cockpit 모드 조종석 칸 · 누를 자리는 쓰지 않는다)
function cnDrawPage(g, x, y, w, h, page, tabs, fill) {
  const v = cnPanelVals(), [PW, PH] = CNP_SIZE[page] || CNP_SIZE.LH;
  _cnHits = [];
  g.save(); g.fillStyle = '#20262a'; g.fillRect(x, y, w, h);
  const k = Math.min(w / PW, h / PH), tx = fill ? x : x + (w - PW * k) / 2, ty = fill ? y : y + (h - PH * k) / 2;
  g.translate(tx, ty); if (fill) g.scale(w / PW, h / PH); else g.scale(k, k);
  g.beginPath(); g.rect(0, 0, PW, PH); g.clip();
  const sub = (ox, oy, fn) => { g.save(); g.translate(ox, oy); _cnOX = ox; _cnOY = oy; fn(g, v); g.restore(); _cnOX = 0; _cnOY = 0; };
  if (page === 'ALL') { sub(0, 0, cnGlareDraw); sub(0, 270, cnLhDraw); sub(1000, 260, cnCtrDraw); }
  else if (page === 'GLR') sub(0, 0, cnGlareDraw);
  else if (page === 'CTR') sub(0, 0, cnCtrDraw);
  else if (page === 'OVHD') sub(0, 0, cnOvhdDraw);
  else if (page === 'CB') sub(0, 0, cnCbDraw);
  else if (page === 'CONS') sub(0, 0, cnConsDraw);
  else if (page === 'CONSL') sub(0, 0, cnConsDraw);       // 조종석 왼쪽 콘솔 칸 — LH 반쪽
  else if (page === 'CONSR') sub(-700, 0, cnConsDraw);    // 오른쪽 콘솔 칸 — RH 반쪽
  else if (page === 'PERF') sub(0, 0, cnPerfDraw);
  else if (page === 'FMS') sub(0, 0, cnFmsDraw);
  else if (page === 'RTU') sub(0, 0, cnRtuPage);
  else if (page === 'PED') sub(0, 0, cnPedDraw);
  else sub(0, 0, cnLhDraw);
  g.restore();
  // 고르는 탭(위 왼쪽 · 화면 픽셀)
  if (tabs) {
    const T = [['AUTO', 'AUTO'], ['ALL', 'ALL'], ['LH', 'LH'], ['CTR', 'CTR'], ['GLR', 'GLARE'], ['OVHD', 'OVHD'], ['CB', 'C/B'], ['CONS', 'CONSOLE'], ['PERF', 'W&B'], ['FMS', 'FMS'], ['RTU', 'RTU'], ['PED', 'PED ▸']];
    const bw = clamp((w - 40) / 12.5, 28, 60), bh = clamp(h / 22, 16, 24);
    T.forEach(([kk, t], i) => {
      const bx = x + 4 + i * (bw + 3), by = y + 3, on = kk === cnPage || (kk === 'PED' && _cnPedShown());
      g.save(); g.fillStyle = on ? '#1d6b34' : 'rgba(20,24,28,0.85)'; g.strokeStyle = on ? '#3cff6a' : '#667'; g.lineWidth = 1; g.fillRect(bx, by, bw, bh); g.strokeRect(bx, by, bw, bh); g.restore();
      _cnT(g, t, bx + bw / 2, by + bh / 2, Math.max(9, bh * 0.5), '#e6e9ec');
      (_cnHits.tabs = _cnHits.tabs || []).push({ x: bx, y: by, w: bw, h: bh, fn: () => kk === 'PED' ? cnPedToggle() : cnPageSet(kk) });
    });
  }
  try { g.canvas._cnHit = { hits: _cnHits, tabs: _cnHits.tabs || [], k, tx, ty }; } catch (e) { _swallow(e); }
  _cnHits = null;
}
function cnDrawTo(canvas, page, fill) { const g = canvas.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); if (page) cnDrawPage(g, 0, 0, canvas.width, canvas.height, page, false, fill); else cnDraw(g, 0, 0, canvas.width, canvas.height); }
// 3D 화면에 겹친 계기(계기 ON) — PFD 하나 · 토크 둘
function cnOverlayDraw(g, x, y, w, h) {
  if (!(w > 40 && h > 40)) return;
  const v = cnPanelVals();
  g.save(); g.clearRect(x, y, w, h);
  const W0 = 600, H0 = 360, k = Math.min(w / W0, h / H0);
  g.translate(x + (w - W0 * k) / 2, y + (h - H0 * k) / 2); g.scale(k, k);
  g.fillStyle = 'rgba(151,170,177,0.82)'; g.fillRect(0, 0, W0, H0);
  cnPfd(g, 40, 40, 300, 270, v);
  [0, 1].forEach(i => { _cnOct(g, 450 + i * 100, 90, 40); b206RoundGauge(g, 450 + i * 100, 90, 40, { lo: 0, hi: 5, maj: 1, min: 0.5, bands: [[0.4, 4.2, '#18c23a'], [4.2, 4.45, '#f2c418']], redline: [4.45], lab: q => q ? String(q) : null, val: v.tq[i] * 0.042, title: ['TORQUE'], ty: -0.1, fs: 8 }); });
  [0, 1].forEach(i => { _cnOct(g, 450 + i * 100, 230, 40); b206RoundGauge(g, 450 + i * 100, 230, 40, { lo: 2, hi: 10, maj: 1, min: 0.5, bands: [[4, 8.2, '#18c23a']], redline: [8.7], lab: q => q % 2 === 0 ? String(q) : null, val: v.itt[i] / 100, title: ['ITT'], ty: -0.1, fs: 8 }); });
  g.restore();
}
let _cnDrag = null;
// 판을 누르면 — 판 그림 좌표로 되짚어 그 자리 일을 한다(누름은 여기서 끝낸다)
function _cnCanvasHit(ev, c) {
  const H = c && c._cnHit; if (!H) return null;
  const r = c.getBoundingClientRect(); if (!(r.width > 0)) return null;
  const [px, py] = canvasPx(c, ev, r);
  for (const t of H.tabs) if (px >= t.x && px <= t.x + t.w && py >= t.y && py <= t.y + t.h) return t;
  const x = (px - H.tx) / H.k, y = (py - H.ty) / H.k;
  for (let i = H.hits.length - 1; i >= 0; i--) { const t = H.hits[i]; if (x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) return Object.assign({ lx: x - t.ox, ly: y - t.oy }, t); }
  return null;
}
if (CN_ON) {
  document.addEventListener('pointerdown', ev => {
    const c = ev.target; if (!c || c.tagName !== 'CANVAS' || !c._cnHit || c.classList.contains('ck-scr')) return;   // 조종석 작은 칸은 누르면 크게(15-heli3d.js)
    const h = _cnCanvasHit(ev, c); if (!h) return;
    ev.stopPropagation(); ev.preventDefault();
    try { if (h.drag) { h.drag(h.lx, h.ly); _cnDrag = { c, h }; } else if (h.fn) h.fn(ev, h.lx, h.ly); } catch (e) { _swallow(e); }
    _cnRedraw(); cnScreensDraw(true);
  }, true);
  // 끌기(페데스탈 파워 · 컨디션 레버) — 누른 칸 안에서 손가락을 따라
  document.addEventListener('pointermove', ev => {
    if (!_cnDrag) return;
    const H = _cnDrag.c._cnHit, r = _cnDrag.c.getBoundingClientRect(); if (!H || !(r.width > 0)) return;
    const [px, py] = canvasPx(_cnDrag.c, ev, r);
    try { _cnDrag.h.drag((px - H.tx) / H.k - _cnDrag.h.ox, (py - H.ty) / H.k - _cnDrag.h.oy); } catch (e) { _swallow(e); }
    cnScreensDraw(true);
  }, true);
  ['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, () => { _cnDrag = null; }, true));
  document.addEventListener('click', ev => { const c = ev.target; if (c && c.tagName === 'CANVAS' && c._cnHit && !c.classList.contains('ck-scr') && _cnCanvasHit(ev, c)) { ev.stopPropagation(); ev.preventDefault(); } }, true);
}

