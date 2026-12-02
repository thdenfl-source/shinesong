'use strict';
// AS565MB 팬더 — 오버헤드(UPPER) 그림 한 장(SVG 1400×700) · 48b-panther-ovhd.js 의 #panovhd 안에 얹는다
// ══════════════════════════════════════════════════════
// 교범 그림 · 사진을 따라
//   왼쪽 : LIGHTING(PNL CPLT · O/HEAD CONSOLE · PNL PLT 노브) · 객실 · 외부등 스위치 · CONTROL QUADRANT(연료 코크 · 로터 브레이크 레버)
//   가운데: ENGINE ELECTRIC CONTROLS — 판독창 둘 · GOV 1 · 2 MANU/AUTO(덮개) · 셀렉터 MEM · FAULT · PRMTR · PWR CHK · RPM 365 OFF/ON ·
//           시동 셀렉터 OFF · IDL · FLT · TNG(TNG1 · FLT · TNG2) / 화재 SHUT · FAIL · FIRE TEST
//   오른쪽: 오버헤드 판(1.3.4) — HYD ISOLATE · HORN · WINCH · S/B HRZ · DIM / TRIM FEEL COLL · CYCL · PITOT 1 · 2 · 3 /
//           SWELL · BARAN · RAD ALT · VG / ATC · WIPERS · M/S HTR · W/S ANTI ICE
//           전기 관리 패널(7.8) — INV · GEN · BAT RLY · EMERG RESET · SHED BUS · DC/AC · EMERGENCY CUT OFF
// 상태는 48-panther.js 의 pano(저장 'panovhd') — 여기는 그림 · 누름만. 그리기 재료는 48d(_lcPlate · _lcTog …)
// 조작: 노브 왼쪽 − · 오른쪽 + · 토글은 레버 위/아래 · 덮개(빨강)는 한 번 열고 누른다 · 손가락은 판을 누르면 크게(◀ 전체)
// ══════════════════════════════════════════════════════
const OC_ON = typeof PAN_ON !== 'undefined' && PAN_ON && typeof _lcPlate === 'function';
const OC_W = 1400, OC_H = 720;   // T 자 — 위 넓은 띠(조명 · 엔진 · 오버헤드) · 가운데 아래로 스로틀 사분면(엔진 판 폭) · 전기 관리는 하부 콘솔(48d)
// 교범에 있지만 시뮬레이터가 아직 쓰지 않는 스위치 — 자리 · 상태만(48-panther.js pano.sw 에 없으면 여기서 넣는다)
if (OC_ON) { const d = { trimColl: 'ON', trimCycl: 'ON', swell: 'NORM', radAlt: 'ON', vg: 'ON', sbHrz: 'ON', dim: 'OFF', ltg: 'ON', vg2: 'ON', wsIceR: 'OFF' }; for (const k of Object.keys(d)) if (pano.sw[k] === undefined) pano.sw[k] = d[k]; if (!['1', '1+2', '2'].includes(pano.sw.baran)) pano.sw.baran = '1'; if (!['BAT', 'NORM'].includes(pano.sw.atc)) pano.sw.atc = 'NORM'; if (!['NORM', 'OFF', 'CUT'].includes(pano.sw.hydIso)) pano.sw.hydIso = 'NORM'; }
const ocUi = { gov1: 0, gov2: 0, shed: 0, cut: 0 };   // 덮개 열린 때(ms)

// ── 그림 조각 ──
// 불 켜지는 누름단추(SHUT 빨강 · FAIL 황색)
const _ocLampBtn = (id, cx, cy, w, h, txt, col, t) => _lcHit(id, 'b', cx, cy, `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="3" class="lc-cap ${col}" data-ll="${id}"/>` + _lcT(0, 4, 11, txt, { c: 'bd' }), { t });
// 레버(제어 사분면) — 위(OPEN/ON) · 아래(SHUT/OFF)
// 스로틀 레버(제어 사분면) — 위 FLIGHT · 가운데 IDLE · 아래 OFF(연료 차단) · 손잡이는 data-thr 로 옮긴다
const _ocThr = (id, cx, cy, name, col, t) => _lcT(cx, cy - 86, 9.5, name, { c: 'bd' }) +
  [['FLIGHT', -60], ['IDLE', 0], ['OFF', 60]].map(([s, dy]) => `<path d="M${cx - 12} ${cy + dy}H${cx - 18}" class="lc-ln"/>` + _lcT(cx - 22, cy + dy + 3, 8, s, { a: 'end', c: 'bd' })).join('') +
  _lcHit(id, 't', cx, cy, `<rect x="-26" y="-72" width="52" height="144" fill="#000" fill-opacity="0"/><rect x="-6" y="-68" width="12" height="136" rx="6" fill="#050506" stroke="#2f2e33"/>` +
    `<g data-thr="${id}"><rect x="-16" y="-15" width="32" height="30" rx="6" fill="${col}" stroke="#111"/><rect x="-12" y="-11" width="24" height="5" rx="2" fill="#fff" opacity=".35"/></g>`, { t });
const _ocLever = (id, cx, cy, name, top, bot, col, t) => _lcT(cx, cy - 86, 9.5, name, { c: 'bd' }) + _lcT(cx + 22, cy - 50, 8.5, top, { a: 'start', c: 'bd' }) + _lcT(cx + 22, cy + 58, 8.5, bot, { a: 'start', c: 'bd' }) +
  _lcHit(id, 'b', cx, cy, `<rect x="-26" y="-70" width="52" height="140" fill="#000" fill-opacity="0"/><rect x="-6" y="-66" width="12" height="132" rx="6" fill="#050506" stroke="#2f2e33"/>` +
    `<g class="lv up"><rect x="-16" y="-68" width="32" height="30" rx="6" fill="${col}" stroke="#111"/><rect x="-12" y="-64" width="24" height="5" rx="2" fill="#fff" opacity=".35"/></g>` +
    `<g class="lv dn"><rect x="-16" y="38" width="32" height="30" rx="6" fill="${col}" stroke="#111"/><rect x="-12" y="42" width="24" height="5" rx="2" fill="#fff" opacity=".35"/></g>`, { t });
// 가로로 눕힌 3자리 토글(TNG — 왼쪽 TNG1 · 가운데 FLT · 오른쪽 TNG2)
const _ocTgH = (id, cx, cy, name, l, m, r, t) => _lcT(cx, cy - 30, 9.5, name, { c: 'bd' }) + `<g transform="translate(${cx} ${cy}) rotate(-90) scale(0.8)">${_lcTog(id, 0, 0, t, { rot: 1 })}</g>` +
  _lcT(cx - 34, cy + 4, 8.5, l, { a: 'end', c: 'bd' }) + _lcT(cx, cy + 32, 8.5, m, { c: 'bd' }) + _lcT(cx + 34, cy + 4, 8.5, r, { a: 'start', c: 'bd' });
// 밝기 노브(조명 · DIM)
const _ocKnob = (id, cx, cy, name, t) => _lcT(cx, cy - 36, 9, name, { c: 'bd' }) + _lcSel(id, cx, cy, 20, t, true) + _lcD(id + 'V', cx, cy + 42, 12, 'lcd', 'middle');

// ── 판 ──
// 사진(실기 오버헤드) — 조명 노브 위의 흰 초승달 표지 · 아래 ▲ · 노브 값은 작게
const _ocArc = (cx, cy) => `<path d="M${cx - 22} ${cy - 22}A31 31 0 0 1 ${cx + 22} ${cy - 22}" fill="none" stroke="#f4f1ef" stroke-width="6" stroke-linecap="butt" opacity=".92"/>` +
  `<path d="M${cx - 5} ${cy + 40}L${cx} ${cy + 33}L${cx + 5} ${cy + 40}Z" fill="#f4f1ef"/>`;
const _ocBlank = (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="16" fill="#060607" stroke="#5c5a5e" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="11" fill="#0e0e10"/>`;   // 빈 구멍(막음 마개)
function _ocLight(x, y) {
  return _lcPlate(x, y, 420, 160, _lcT(210, 20, 12, 'LIGHTING', { c: 'bd', ls: 1 }) +
    [['lt:cplt', 80, 'PNL.CPLT', '부조종사 계기판 조명'], ['lt:ohead', 210, 'O.HEAD.CONSOLE', '오버헤드 · 콘솔 조명'], ['lt:plt', 340, 'PNL.PLT', '기장 계기판 조명']]
      .map(([id, cx, n, t]) => _ocArc(cx, 86) + _ocKnob(id, cx, 86, n, t).replace(/<text class="ld lcd"([^>]*)y="[\d.]+"([^>]*)font-size="[\d.]+"/, (m, a1, a2) => `<text class="ld lcd"${a1}y="148"${a2}font-size="9"`)).join(''), { sr: 6 });
}
// 객실 · 외부등 — 사진의 배치(5 칸 × 3 줄 · 빈 구멍 · LIGHTING 상자)
//   CAR.FAN(화물칸 송풍 — cabFan2) · HOT.MIKE(hotAir) · 3자리 글은 사진대로(AIR COND OFF/FAN/COOL · ICE OFF/ON/TEST · SAND FILT OFF/ON/RST)
const OC_CAB = [['sandFlt', 'SAND FILT'], ['cabLt', 'CAB.LT'], ['notices', 'NOTICES'], ['airCond', 'AIR COND'], ['cabFan', 'CAB.FAN'], ['cabFan2', 'CAR.FAN'], ['antiCol', 'ANTI COL'], ['posLts', 'POS LTS'], ['ice', 'ICE'], ['demist', 'DEMISTING'], ['hotAir', 'HOT.MIKE'], ['ltg', 'LIGHTING']];
const OC_CAB_AT = { sandFlt: [1, 0, 'ON', 'OFF', 'RST'], ltg: [2, 0], cabLt: [3, 0], notices: [4, 0], airCond: [0, 1, 'FAN', 'OFF', 'COOL'], cabFan2: [1, 1], cabFan: [2, 1], antiCol: [3, 1], posLts: [4, 1],
  ice: [1, 2, 'ON', 'OFF', 'TEST'], demist: [2, 2], hotAir: [3, 2] };
function _ocCabin(x, y) {
  const cx = c => 46 + c * 82, cy = r => 82 + r * 96;
  return _lcPlate(x, y, 420, 322, _lcT(210, 20, 11, 'CABIN · EXT LIGHTS', { c: 'bd', ls: 1 }) +
    _ocBlank(cx(0), cy(0)) + _ocBlank(cx(0), cy(2)) + _ocBlank(cx(4), cy(2)) +
    `<rect x="${cx(2) - 30}" y="${cy(0) - 44}" width="60" height="84" fill="none" stroke="#f4f1ef" stroke-width="1.6"/>` +
    OC_CAB.map(([k, t]) => { const [c, r, up = 'ON', dn = 'OFF', mid] = OC_CAB_AT[k];
      return _ocTg('sw:' + k, cx(c) - 4, cy(r), t, up, dn, t + ' — ON / OFF' + (k === 'antiCol' || k === 'posLts' ? ' (3D 외부 등화)' : k === 'ltg' ? ' (조명 전원)' : ''), '', 0.68) +
        (mid ? _lcT(cx(c) + 12, cy(r) + 30, 7.4, mid, { a: 'start', c: 'bd' }) : ''); }).join(''), { sr: 6 });
}
function _ocQuad(x, y) {
  return _lcPlate(x, y, 520, 200, _lcT(260, 17, 10.5, 'ENGINE CONTROL QUADRANT', { c: 'bd', ls: 1 }) +
    _ocThr('thr:1', 110, 124, 'ENG 1 THROTTLE', '#e8c21c', '엔진 1 스로틀 — 위 FLIGHT · IDLE · 아래 OFF(연료 차단) · 휠로도') +
    _ocLever('sw:rotBrk', 260, 124, 'ROTOR BRAKE', 'OFF', 'ON', '#d8312a', '로터 브레이크 — NR 170rpm(49%) 아래에서만') +
    _ocThr('thr:2', 410, 124, 'ENG 2 THROTTLE', '#e8c21c', '엔진 2 스로틀 — 위 FLIGHT · IDLE · 아래 OFF(연료 차단) · 휠로도'), { sr: 6 });
}
function _ocEng(x, y) {
  const w = 520, h = 390;
  const disp = (id, cx) => `<rect x="${cx - 88}" y="34" width="176" height="52" rx="3" fill="#06100a" stroke="#3a3a3e" stroke-width="2"/><rect x="${cx - 88}" y="34" width="176" height="52" fill="url(#lc-glass)"/>` + _lcD(id, cx, 70, 26, 'vfd', 'middle');
  return _lcPlate(x, y, w, h, _lcT(w / 2, 20, 12, 'ENGINE ELECTRIC CONTROLS', { c: 'bd', ls: 1 }) +
    disp('ro1', 130) + disp('ro2', 390) + _lcT(130, 100, 9, 'ENG 1', { c: 'bd' }) + _lcT(390, 100, 9, 'ENG 2', { c: 'bd' }) +
    _ocGd('gov:1', 66, 170, 'GOV 1', 'MANU', 'AUTO', 'GOV 1 — AUTO(정상) · MANU(컴퓨터 고장 때) — 덮개를 열고(한 번) 젖힌다') +
    _ocRot('sel', 214, 176, 34, [['MEM', -70], ['FAULT', -25], ['PRMTR', 25], ['PWR CHK', 70]], 'FADEC 판독 셀렉터 — MEM · FAULT · PRMTR · PWR CHK') +
    _lcBtn('mem', 214, 240, 70, 24, 'MEM — 기록 항목 넘기기(교범 3.3)', _lcT(0, 4, 10, 'MEM &#9654;', { c: 'bd' }), 'gry') +
    _lcT(330, 134, 9, 'RPM', { c: 'bd' }) + _lcT(330, 145, 9, '365', { c: 'bd' }) +
    _lcHit('nr365', 'k', 330, 180, '<circle r="22" fill="#0b0b0c" stroke="#77747a" stroke-width="2"/><circle r="17" fill="url(#lc-screw)"/><g data-lr="nr365"><rect x="-4" y="-15" width="8" height="30" rx="2" fill="#2a2a2d" stroke="#000"/></g>', { t: 'RPM 365 — OFF: 가변 NR · ON: 365rpm(이착륙 · 갑판) · VNE 135kt' }) +
    _lcT(360, 170, 8.5, 'OFF', { a: 'start', c: 'bd' }) + _lcT(352, 208, 8.5, 'ON', { a: 'start', c: 'bd' }) +
    _ocGd('gov:2', 454, 170, 'GOV 2', 'MANU', 'AUTO', 'GOV 2 — AUTO · MANU — 덮개를 열고(한 번) 젖힌다') +
    '<path d="M24 270H496" class="lc-ln" opacity=".5"/>' +
    // 시동 · 훈련 — 토글(위 FLT · 가운데 IDL · 아래 OFF / 왼쪽 TNG1 · 가운데 FLT · 오른쪽 TNG2)
    _ocTg('start:1', 92, 330, 'ENG 1', 'FLT', 'OFF', '엔진 1 — FLT(자동 시동 → 정격) · IDL(N1 68%) · OFF', 'IDL', 0.85) +
    // TNG — 사진처럼 노랑 · 검정 빗금 테
    '<rect x="176" y="282" width="168" height="96" rx="4" fill="none" stroke="#e8c21c" stroke-width="5"/><rect x="176" y="282" width="168" height="96" rx="4" fill="none" stroke="#0b0b0c" stroke-width="5" stroke-dasharray="6 6"/>' +
    _ocTgH('tng', 260, 330, 'TNG (OEI TRAINING)', 'TNG1', 'FLT', 'TNG2', '훈련 셀렉터 — 왼쪽 TNG1 · 가운데 FLT · 오른쪽 TNG2(한 엔진 훈련 아이들)') +
    _ocTg('start:2', 428, 330, 'ENG 2', 'FLT', 'OFF', '엔진 2 — FLT · IDL · OFF', 'IDL', 0.85), { sr: 7 });
}
// 화재 — 사진: 엔진마다 SHOT 1 · 2 (호박색 FAIL 렌즈 누름단추) · 가운데 FIRE TEST 토글(위 TEST · 아래 FAIL)
//   SHOT 1 = 그 엔진 소화 · 연료 차단(shut) · SHOT 2 = 고장 등(fail)
function _ocFire(x, y) {
  const shot = (id, cx, n, t, col) => _lcHit(id, 'b', cx, 54, `<rect x="-24" y="-20" width="48" height="40" rx="3" fill="#060607" stroke="#3a393c" stroke-width="2"/>` +
    `<rect x="-19" y="-15" width="38" height="30" rx="2" class="lc-cap shot ${col}" data-ll="${id}"/><rect x="-17" y="-13" width="34" height="9" rx="1.5" fill="#fff" opacity=".1"/>` + _lcT(0, 9, 10, 'FAIL', { c: 'bd' }), { t }) + _lcT(cx, 26, 9, n, { c: 'bd' });
  const eng = (n, ox) => _lcT(ox + 42, 18, 9, 'SHOT', { c: 'bd' }) + shot('shut:' + n, ox + 14, '1', `SHOT 1 — 엔진 ${n} 소화 · 연료 차단`, 'red') + shot('fail:' + n, ox + 70, '2', `SHOT 2 — 엔진 ${n} 고장 등`, '') + _lcT(ox + 42, 90, 9.5, `ENG ${n}`, { c: 'bd' });
  return _lcPlate(x, y, 520, 96,
    eng(1, 52) + eng(2, 384) +
    _lcT(260, 30, 9.5, 'FIRE', { c: 'bd' }) + _lcT(260, 58, 9.5, 'TEST', { c: 'bd' }) + _lcT(260, 86, 9.5, 'FAIL', { c: 'bd' }) +
    `<g transform="translate(218 58) scale(.7)">` + _lcHit('fireTest', 'm', 0, 0, `<rect x="-20" y="-30" width="40" height="60" fill="#000" fill-opacity="0"/><circle r="13" fill="#1a1a1b" stroke="#aaa6a6" stroke-width="1.6"/><circle r="8" fill="url(#lc-screw)"/><path d="M-4 2L-6 19Q0 26 6 19L4 2Z" fill="url(#lc-lev)" stroke="#111" stroke-width=".8"/>`, { t: 'FIRE TEST — 누르는 동안 SHOT · FAIL 등 시험' }) + '</g>' +
    `<g transform="translate(302 58) scale(.7)"><circle r="13" fill="#1a1a1b" stroke="#aaa6a6" stroke-width="1.6"/><circle r="8" fill="url(#lc-screw)"/><path d="M-4 2L-6 19Q0 26 6 19L4 2Z" fill="url(#lc-lev)" stroke="#111" stroke-width=".8"/></g>`,
    { sr: 5, scr: [[10, 10], [510, 10], [10, 86], [510, 86]] });
}
// OVERHEAD PANEL — 사진 배치(5칸 × 4줄): HYD ISOLATE · HORN · WINCH · JTSN PERM(빈 구멍 둘) / TRIM FEEL COLL · CYCL · PITOT 1 · 2 · 3 /
//   WIPERS · BARAN · SWELL · VG 1 · 2 / ATC · S/B HRZ · W/S ANTI ICE L · R — 맨 아래 줄은 사진 밖의 RAD ALT · M/S HTR · DIM(기능이 있어 남긴다)
function _ocSys(x, y) {
  const w = 420, h = 492, c = i => 46 + i * 82, r = j => [80, 172, 264, 356, 446][j];
  return _lcPlate(x, y, w, h, _lcT(w / 2, 20, 11, 'OVERHEAD PANEL', { c: 'bd', ls: 1 }) +
    _ocTg('sw:hydIso', c(0), r(0), 'HYD ISOLATE', 'CUT', 'NORM', 'HYD ISOLATE — CUT(2번 계통 차단) · OFF · NORM', 'OFF') + _ocTg('sw:horn', c(1), r(0), 'HORN', 'ON', 'OFF', 'HORN — OFF 면 HORN 주의등') +
    _ocRot('winch', c(2), r(0) + 4, 20, [['OFF', -60], ['WINCH', 0], ['CARGO', 60]], 'WINCH / CARGO 전원 셀렉터', 8.5) +
    _lcT((c(3) + c(4)) / 2, r(0) - 44, 9, 'JTSN PERM', { c: 'bd' }) + `<path d="M${c(3) - 18} ${r(0) - 38}H${c(4) + 18}" stroke="#f4f1ef" stroke-width="1.4"/>` + _ocBlank(c(3), r(0)) + _ocBlank(c(4), r(0)) +
    `<path d="M${c(0) - 10} ${r(1) - 44}H${c(1) + 26}" stroke="#f4f1ef" stroke-width="1.4"/>` + _lcT((c(0) + c(1)) / 2 + 8, r(1) - 48, 8.5, 'TRIM FEEL', { c: 'bd' }) +
    _ocTg('sw:trimColl', c(0), r(1), 'COLL', 'ON', 'OFF', 'TRIM FEEL COLL — OFF 면 컬렉티브 트림 감 풀림') + _ocTg('sw:trimCycl', c(1), r(1), 'CYCL', 'ON', 'OFF', 'TRIM FEEL CYCL — OFF 면 사이클릭 트림 감 풀림') +
    _ocTg('sw:pitot1', c(2), r(1), 'PITOT 1', 'ON', 'OFF', '피토 1 가열') + _ocTg('sw:pitot2', c(3), r(1), 'PITOT 2', 'ON', 'OFF', '피토 2 가열') + _ocTg('sw:pitot3', c(4), r(1), 'PITOT 3', 'ON', 'OFF', '피토 3 가열') +
    _ocTg('sw:wipers', c(0), r(2), 'WIPERS', 'ON', 'OFF', '와이퍼') + _ocTg('sw:baran', c(1), r(2), 'BARAN', '1', '2', 'BARAN — 1 · 1+2(비교 · 87-1 로 비행) · 2', '1+2') +
    _ocTg('sw:swell', c(2), r(2), 'SWELL', 'LONG', 'NORM', 'SWELL — 커플러 너울 거름 범위(짧은 너울 NORM · 긴 너울 LONG)') +
    `<path d="M${c(3) - 10} ${r(2) - 44}H${c(4) + 26}" stroke="#f4f1ef" stroke-width="1.4"/>` + _lcT((c(3) + c(4)) / 2 + 8, r(2) - 48, 8.5, 'VG', { c: 'bd' }) +
    _ocTg('sw:vg', c(3), r(2), '1', 'ON', 'RST', '수직 자이로 1 — ON · OFF · RST(재정렬)', 'OFF') + _ocTg('sw:vg2', c(4), r(2), '2', 'ON', 'RST', '수직 자이로 2 — ON · OFF · RST', 'OFF') +
    _ocTg('sw:atc', c(0), r(3), 'ATC', 'BAT', 'NORM', 'ATC(트랜스폰더) 전원 — BAT · NORM') + _ocTg('sw:sbHrz', c(1), r(3), 'S/B HRZ', 'ON', 'OFF', '대기 수평의(S/B HRZ) — ON / OFF') +
    `<path d="M${c(2) + 30} ${r(3) - 44}H${c(4) + 26}" stroke="#f4f1ef" stroke-width="1.4"/>` + _lcT((c(3) + c(4)) / 2, r(3) - 48, 8.5, 'W/S ANTI ICE', { c: 'bd' }) +
    _ocTg('sw:wsIce', c(3), r(3), 'L', 'ON', 'OFF', '앞유리 방빙 왼쪽') + _ocTg('sw:wsIceR', c(4), r(3), 'R', 'ON', 'OFF', '앞유리 방빙 오른쪽') +
    `<path d="M14 ${r(4) - 50}H${w - 14}" class="lc-ln" opacity=".4"/>` +
    _ocTg('sw:radAlt', c(0), r(4), 'RAD ALT', 'ON', 'OFF', '전파고도계') + _ocTg('sw:msHtr', c(1), r(4), 'M/S HTR', 'ON', 'OFF', '정압공 가열') +
    _ocKnob('dim', c(3) + 41, r(4) + 2, 'DIM', '경고등 밝기(DIM)').replace(/<text class="ld lcd"[^>]*><\/text>/, ''), { sr: 6 });
}
function ocSvg() {
  // T 자 — 위 띠: 조명 · 객실(왼쪽) · 엔진 전기 제어반 + 화재(가운데) · 오버헤드 판(오른쪽) / 가운데 아래: 스로틀 사분면(엔진 판과 같은 폭)
  return `<svg class="lc-svg oc-svg" viewBox="0 0 ${OC_W} ${OC_H}" xmlns="http://www.w3.org/2000/svg"><rect class="oc-bg" width="${OC_W}" height="${OC_H}" fill="#0b0b0c"/>` +
    // 사진 — 판 둘레를 감싼 검은 성형 덮개(모서리가 둥글고) · 좌우 같은 폭(420) · 가운데 엔진 판(520) 아래로 사분면(T 자)
    `<path d="M14 14H${OC_W - 14}V494H950V${OC_H - 14}H450V494H14Z" fill="#141416" stroke="#141416" stroke-width="28" stroke-linejoin="round"/>` +
    _ocLight(10, 10) + _ocCabin(10, 180) + _ocEng(440, 10) + _ocFire(440, 404) + _ocSys(970, 10) + _ocQuad(440, 510) + '</svg>';
}

// ── 누름 → 상태(pano) ──
function ocDo(id, d = 1) {
  if (typeof iosFwd === 'function' && iosFwd('ocDo', arguments)) return;   // 교관 창 — 교육생 창에서 한다(31-ios.js)
  const [k, x] = id.split(':'), up = d > 0, now = performance.now(), st = (L, v) => L[Math.max(0, Math.min(L.length - 1, L.indexOf(v) + d))];
  const toast = (m, kd = '', ms = 1800) => { try { uiToast(m, kd, ms); } catch (e) { _swallow(e); } };
  if (k === 'lt') return panoAct(`lt:${x}:${d}`);
  if (k === 'sw') {
    const S2 = { hydIso: ['NORM', 'OFF', 'CUT'], baran: ['2', '1+2', '1'], swell: ['NORM', 'LONG'], atc: ['NORM', 'BAT'], vg: ['RST', 'OFF', 'ON'], vg2: ['RST', 'OFF', 'ON'], rotBrk: null };
    if (x === 'rotBrk') return panoAct('sw:rotBrk');
    let v = S2[x] ? st(S2[x], pano.sw[x]) : (up ? 'ON' : 'OFF');
    if ((x === 'vg' || x === 'vg2') && v === 'RST') { toast('VG RST — 수직 자이로 재정렬', '', 1800); v = 'ON'; }
    if (v !== pano.sw[x]) panoAct(`sw:${x}:${v}`);
    return;
  }
  if (k === 'winch') { const L = ['OFF', 'WINCH', 'CARGO'], cur = pano.sw.cargo === 'ON' ? 'CARGO' : pano.sw.winch === 'ON' ? 'WINCH' : 'OFF', n = st(L, cur); pano.sw.winch = n === 'WINCH' ? 'ON' : 'OFF'; pano.sw.cargo = n === 'CARGO' ? 'ON' : 'OFF'; _panoSave(); return; }
  if (k === 'dim') { pano.sw.dim = up ? 'ON' : 'OFF'; try { panDim = pano.sw.dim === 'ON'; } catch (e) { _swallow(e); } _panoSave(); return; }
  if (k === 'gov') { const cov = 'gov' + x; if (!(ocUi[cov] > now)) { ocUi[cov] = now + 6000; return; } const want = up ? 'MANU' : 'AUTO'; if (pano.gov[x] !== want) panoAct('gov:' + x); return; }
  if (k === 'sel') return panoAct('sel:' + (d > 0 ? 1 : -1));
  if (k === 'mem') return panoAct('mem:1');
  if (k === 'nr365') { if (up !== pano.nr365) panoAct('nr365'); return; }
  if (k === 'start') { const n = st(['OFF', 'IDLE', 'FLT'], pano.start[x]); if (n !== pano.start[x]) panoAct(`start:${x}:${n}`); return; }
  if (k === 'tng') { const n = st(['TNG2', 'FLT', 'TNG1'], pano.tng); if (n !== pano.tng) panoAct('tng:' + n); return; }   // 눕힌 토글 — 왼쪽(+) TNG1
  if (k === 'shut' || k === 'cock') return panoAct(id);
  if (k === 'thr') {   // 스로틀 — 10% 씩 · 0 이면 연료 차단(코크 SHUT) · 올리면 다시 연다
    if (!pano.thr) pano.thr = { 1: 100, 2: 100 };
    const cur = (pano.cock || {})[x] === 'SHUT' ? 0 : pano.thr[x], n = Math.max(0, Math.min(100, cur + d * 10));
    pano.thr[x] = n; const shut = (pano.cock || {})[x] === 'SHUT';
    if ((n <= 0) !== shut) panoAct('cock:' + x); else _panoSave();
    if (n > 0 && n < 100 && pano.gov[x] !== 'MANU' && Math.abs(d) && cur === 100) toast(`ENG ${x} 스로틀 — FADEC AUTO 에서는 FLIGHT 자리에 둔다(MANU 일 때 손으로 연료 조절)`, '', 2500);
    return;
  }
  if (k === 'fireTest') { pano.fireTest = true; return; }
  if (k === 'el') {
    const E = pano.el;
    if (x === 'inv1' || x === 'inv2') E[x] = st(['TRF', 'OFF', 'ON'], E[x]);
    else if (x === 'gen1' || x === 'gen2') { const n = st(['OFF', 'ON', 'RST'], E[x]); if (n === 'RST') { E[x] = 'ON'; toast(`GEN ${x.slice(-1)} RST — 발전기 재설정 · 다시 연결`); } else E[x] = n; }
    else if (x === 'bat1' || x === 'bat2') E[x] = up ? 'ON' : 'OFF';
    else if (x === 'alt') { const n = st(['OFF', 'ON', 'RST'], E.alt || 'ON'); if (n === 'RST') { E.alt = 'ON'; toast('ALT RST — 교류 발전기(MGB 구동) 재설정'); } else E.alt = n; }
    else if (x === 'meter') E.meter = st(PAN_EL_METER, E.meter);
    else if (x === 'shed') { if (!(ocUi.shed > now) && E.shed !== 'SHED') { ocUi.shed = now + 6000; return; } const n = up ? 'SHED' : 'NORM'; if (n !== E.shed) { E.shed = n; if (n === 'SHED') toast('SHED BUS — 필수 아닌 계통 부하 차단', 'warn'); } }
    else if (x === 'cut') { if (E.cut) { E.cut = false; toast('EMERGENCY CUT OFF 해제 — 배터리 · 발전기 다시 연결', '', 2000); } else if (ocUi.cut > now) { E.cut = true; toast('EMERGENCY CUT OFF — 배터리 접촉기 · 발전기 · 인버터 모두 끊김', 'err', 3000); } else { ocUi.cut = now + 6000; return; } }
    else if (x === 'reset') return panoAct('el:reset');
    _panoSave(); try { panoApply(); } catch (e) { _swallow(e); }
  }
}
function ocUp(id) { if (typeof iosFwd === 'function' && iosFwd('ocUp', arguments)) return; if (id === 'fireTest') pano.fireTest = false; }

// ── 그리기(바뀐 것만) ──
let _ocRoot = null, _ocIdx = null;
function _ocIndex() {
  const q = a => { const m = {}; _ocRoot.querySelectorAll(`[data-${a}]`).forEach(e => { const k = e.getAttribute('data-' + a); (m[k] = m[k] || []).push(e); }); return m; };
  _ocIdx = { d: q('ld'), l: q('ll'), r: q('lr'), c: q('lc'), t: q('thr') };
}
function ocRender() {
  if (!_ocRoot || !_ocIdx) return;
  const I = _ocIdx, now = performance.now(), P = pano, E = P.el || {};
  const txt = (k, t) => (I.d[k] || []).forEach(e => { if (e._t !== t) { e._t = t; e.textContent = t; } });
  const lamp = (k, on) => (I.l[k] || []).forEach(e => e.classList.toggle('on', !!on));
  const rot = (k, a) => (I.r[k] || []).forEach(e => { if (e._a !== a) { e._a = a; e.setAttribute('transform', `rotate(${a})`); } });
  const tog = (k, p) => (I.c[k] || []).forEach(e => { if (e.dataset.p !== p) e.dataset.p = p; });
  const on = (k, v) => (I.c[k] || []).forEach(e => e.classList.toggle('on', !!v));
  let pw = true; try { pw = typeof pwrDc !== 'function' || !!pwrDc(); } catch (e) { _swallow(e); }
  // 조명 노브
  ['cplt', 'ohead', 'plt'].forEach(k => { rot('lt:' + k, (P.lt[k] - 5) * 26); txt(`lt:${k}V`, String(P.lt[k])); });
  rot('dim', P.sw.dim === 'ON' ? 40 : -40);
  // 스위치
  OC_CAB.forEach(([k]) => tog('sw:' + k, P.sw[k] === 'ON' ? 'up' : 'dn'));
  ['horn', 'sbHrz', 'trimColl', 'trimCycl', 'pitot1', 'pitot2', 'pitot3', 'radAlt', 'wipers', 'msHtr', 'wsIce', 'wsIceR'].forEach(k => tog('sw:' + k, P.sw[k] === 'ON' ? 'up' : 'dn'));
  tog('sw:hydIso', { CUT: 'up', OFF: 'mid', NORM: 'dn' }[P.sw.hydIso] || 'dn'); tog('sw:baran', { 1: 'up', '1+2': 'mid', 2: 'dn' }[P.sw.baran] || 'up');
  tog('sw:swell', P.sw.swell === 'LONG' ? 'up' : 'dn'); tog('sw:atc', P.sw.atc === 'BAT' ? 'up' : 'dn'); tog('sw:vg', P.sw.vg === 'ON' ? 'up' : 'mid'); tog('sw:vg2', P.sw.vg2 === 'ON' ? 'up' : 'mid');
  rot('winch', P.sw.cargo === 'ON' ? 60 : P.sw.winch === 'ON' ? 0 : -60);
  // 제어 사분면
  tog('sw:rotBrk', P.sw.rotBrk === 'ON' ? 'dn' : 'up');
  // 엔진 전기 제어반
  txt('ro1', pw ? panoReadout(1) : ''); txt('ro2', pw ? panoReadout(2) : '');
  [1, 2].forEach(n => { tog('gov:' + n, P.gov[n] === 'MANU' ? 'up' : 'dn'); on('gov:' + n, ocUi['gov' + n] > now); tog('start:' + n, { OFF: 'dn', IDLE: 'mid', FLT: 'up' }[P.start[n]] || 'up');
    const th = (P.cock || {})[n] === 'SHUT' ? 0 : ((P.thr || {})[n] ?? 100); (_ocIdx.t['thr:' + n] || []).forEach(e => { const y = (60 - th * 1.2).toFixed(1); if (e._y !== y) { e._y = y; e.setAttribute('transform', `translate(0 ${y})`); } }); });
  rot('sel', { MEM: -70, FAULT: -25, PRMTR: 25, 'PWR CHK': 70 }[P.sel] ?? 25); rot('nr365', P.nr365 ? 90 : 0); tog('tng', { TNG1: 'up', FLT: 'mid', TNG2: 'dn' }[P.tng] || 'mid');
  // 화재
  let ep = null; try { ep = engParams(); } catch (e) { _swallow(e); }
  [1, 2].forEach(n => { lamp('shut:' + n, pw && (P.shut[n] || P.fireTest)); lamp('fail:' + n, pw && (P.fireTest || _plcTry(() => panEngFail(n, ep ? ep['e' + n] : null), false))); });
  // 전기 관리
  tog('el:inv1', { ON: 'up', OFF: 'mid', TRF: 'dn' }[E.inv1] || 'up'); tog('el:inv2', { ON: 'up', OFF: 'mid', TRF: 'dn' }[E.inv2] || 'up');
  tog('el:gen1', E.gen1 === 'OFF' ? 'dn' : 'mid'); tog('el:gen2', E.gen2 === 'OFF' ? 'dn' : 'mid'); tog('el:bat1', E.bat1 === 'ON' ? 'up' : 'dn'); tog('el:bat2', E.bat2 === 'ON' ? 'up' : 'dn');
  tog('el:shed', E.shed === 'SHED' ? 'up' : 'dn'); on('el:shed', E.shed === 'SHED' || ocUi.shed > now); tog('el:cut', E.cut ? 'dn' : 'up'); on('el:cut', E.cut || ocUi.cut > now);
  rot('el:meter', PAN_EL_ANG[E.meter] ?? -90); txt('elm', _plcTry(() => panElMeter(), ''));
  // 밤 — 판이 어두워지고 글자만(오버헤드 조명 노브)
  const tod = _plcTry(() => env.tod, 'DAY'), lt = (P.lt.ohead || 0) / 10;
  _ocRoot.parentNode.style.setProperty('--lc-k', tod === 'NIGHT' ? Math.round(16 + lt * 22) + '%' : tod === 'DUSK' ? Math.round(45 + lt * 35) + '%' : '100%');
  _ocRoot.classList.toggle('night', tod === 'NIGHT');
}

// ── 판 확대(하부 콘솔과 같은 방식 — 손가락으로 판을 누르면 크게 · ◀ 전체 · Esc · 판 밖) ──
const OC_ZM = { vb: [0, 0, OC_W, OC_H], cur: null, raf: 0 };
function _ocVbSet(v) { OC_ZM.vb = v; const s = _ocRoot && _ocRoot.querySelector('.lc-svg'); if (s) s.setAttribute('viewBox', v.map(n => +n.toFixed(1)).join(' ')); }
function _ocVbTo(t, ms = 240) {
  cancelAnimationFrame(OC_ZM.raf); const f = OC_ZM.vb.slice(), t0 = performance.now();
  if (!(ms > 0) || document.hidden) { _ocVbSet(t); return; }
  const tok = OC_ZM.tok = (OC_ZM.tok || 0) + 1;
  const step = n => { if (tok !== OC_ZM.tok) return; const k = Math.min(1, (n - t0) / ms), e = 1 - Math.pow(1 - k, 3); _ocVbSet(f.map((v, i) => v + (t[i] - v) * e)); if (k < 1) OC_ZM.raf = requestAnimationFrame(step); else OC_ZM.done = true; };
  OC_ZM.done = false;
  setTimeout(() => { if (tok === OC_ZM.tok && !OC_ZM.done) { cancelAnimationFrame(OC_ZM.raf); _ocVbSet(t); OC_ZM.done = true; } }, ms + 150);   // rAF 가 멈춘 창에서도 끝 자리로
  OC_ZM.raf = requestAnimationFrame(step);
}
function _ocToSvg(cx, cy) {
  const s = _ocRoot.querySelector('.lc-svg'), r = s.getBoundingClientRect(), [vx, vy, vw, vh] = OC_ZM.vb, k = Math.min(r.width / vw, r.height / vh) || 1;
  return [vx + (cx - r.left - (r.width - vw * k) / 2) / k, vy + (cy - r.top - (r.height - vh * k) / 2) / k];
}
function ocZoom(pl, ms, px, py) {
  if (!_ocRoot) return;
  if (typeof pl === 'string') pl = _ocRoot.querySelector(`[data-lc="${pl}"]`)?.closest('.lc-pl') || null;
  if (!pl) { OC_ZM.cur = null; _ocRoot.classList.remove('lc-zoom'); _ocVbTo([0, 0, OC_W, OC_H], ms); return; }
  const r = pl.getBoundingClientRect(), a = _ocToSvg(r.left, r.top), b = _ocToSvg(r.right, r.bottom), pad = 12;
  let x = a[0] - pad, y = a[1] - pad, w = b[0] - a[0] + pad * 2, h = b[1] - a[1] + pad * 2;
  // 큰 판(엔진 전기 제어반 · 오버헤드 판 …)은 판 전체로는 별로 커지지 않는다 — 누른 자리 둘레를 2.4배로
  const zk = 2.4, mw = OC_W / zk, mh = OC_H / zk;
  if ((w > mw * 1.05 || h > mh * 1.05) && Number.isFinite(px)) {
    const [cx, cy] = _ocToSvg(px, py), nw = Math.min(w, mw), nh = Math.min(h, mh);
    x = _plcCl(cx - nw / 2, x, x + w - nw); y = _plcCl(cy - nh / 2, y, y + h - nh); w = nw; h = nh;
  }
  x = w < OC_W ? _plcCl(x, 0, OC_W - w) : x; y = h < OC_H ? _plcCl(y, 0, OC_H - h) : y;
  OC_ZM.cur = pl; _ocRoot.classList.add('lc-zoom'); _ocVbTo([x, y, w, h], ms);
  const bk = _ocRoot.querySelector('.lc-back'), k = _ocRoot.getBoundingClientRect().width / (_ocRoot.offsetWidth || 1);
  if (bk) bk.style.transform = k > 0 && k < 0.95 ? `scale(${Math.min(3, 1 / k).toFixed(3)})` : '';
}
let _ocHold = null, _ocRep = null, _ocMom = null;
function _ocStop() { clearTimeout(_ocHold); clearInterval(_ocRep); _ocHold = _ocRep = null; if (_ocMom) { const id = _ocMom; _ocMom = null; ocUp(id); } }
function _ocDown(e) {
  if (e.button) return;
  const el = e.target.closest('[data-lc]'), pl = e.target.closest('.lc-pl'), touch = !!e.pointerType && e.pointerType !== 'mouse';
  if (OC_ZM.cur && !OC_ZM.cur.isConnected) { OC_ZM.cur = null; OC_ZM.vb = [0, 0, OC_W, OC_H]; }
  // 확대 먼저 — 손가락은 첫 누름이 확대 · 커진 채 옆 판은 그 판으로 · 판 밖은 돌아가기
  if (!OC_ZM.cur ? (pl && (touch || !el)) : pl !== OC_ZM.cur) { e.preventDefault(); e.stopPropagation(); _ocStop(); ocZoom(pl || null, undefined, e.clientX, e.clientY); return; }
  if (!el) return;
  e.preventDefault(); e.stopPropagation(); _ocStop();
  const id = el.dataset.lc, k = el.dataset.lk, p = _plcPos(el, e);
  if (k === 'b') ocDo(id, 1);
  else if (k === 't') { const d = p.dy < 0 ? 1 : -1; ocDo(id, d); if (id.startsWith('thr:')) _ocHold = setTimeout(() => { _ocRep = setInterval(() => { ocDo(id, d); ocRender(); }, 160); }, 420); }
  else if (k === 'm') { ocDo(id, 1); _ocMom = id; }
  else { const d = p.dx < 0 ? -1 : 1; ocDo(id, d); if (id.startsWith('lt:')) _ocHold = setTimeout(() => { _ocRep = setInterval(() => ocDo(id, d), 160); }, 420); }
  ocRender();
}
function _ocWheel(e) {
  const el = e.target.closest('[data-lc]'); if (!el || !(el.dataset.lk === 'k' || el.dataset.lc.startsWith('thr:'))) return;
  e.preventDefault(); e.stopPropagation(); ocDo(el.dataset.lc, e.deltaY > 0 ? -1 : 1); ocRender();
}
function ocMount() {
  const host = document.getElementById('panovhd');
  if (!host || !host.dataset.built || host.querySelector('.oc-root')) return;
  try { lcDefsMount(host.ownerDocument); } catch (e) { _swallow(e); }
  const d = host.ownerDocument.createElement('div'); d.className = 'lc-root oc-root'; d.innerHTML = ocSvg();
  const b = host.ownerDocument.createElement('button'); b.type = 'button'; b.className = 'lc-back'; b.textContent = '◀ 전체 오버헤드'; b.title = '전체로 돌아가기(Esc)'; d.appendChild(b);
  b.addEventListener('pointerdown', e => e.stopPropagation()); b.addEventListener('click', e => { e.stopPropagation(); ocZoom(null); });
  host.innerHTML = ''; host.appendChild(d); host.classList.add('oc-on');
  _ocRoot = d; _ocIndex(); OC_ZM.cur = null; OC_ZM.vb = [0, 0, OC_W, OC_H];
  d.addEventListener('pointerdown', _ocDown); ['pointerup', 'pointercancel', 'pointerleave'].forEach(v => d.addEventListener(v, _ocStop));
  d.addEventListener('wheel', _ocWheel, { passive: false });
  ocRender();
}
if (OC_ON) {
  try { CKPIT_POP_AR.povhd = OC_W / OC_H; } catch (e) { _swallow(e); }   // 조종석 팝아웃 비율(15b)
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && OC_ZM.cur && _ocRoot && _ocRoot.getClientRects().length) ocZoom(null); });
  try { appRegister({ ocZoom }); } catch (e) { _swallow(e); }
  ocMount(); setInterval(() => { try { ocMount(); ocRender(); } catch (e) { _swallow(e); } }, 400);
}
// 교관 창(31-ios.js) — 조작은 교육생 창으로 보낸다(상태 pano 는 48b 가 미러로 받는다)
try { if (typeof iosFnAllow === 'function') iosFnAllow(['ocDo', 'ocUp']); } catch (e) { _swallow(e); }
