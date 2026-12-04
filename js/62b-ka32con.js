'use strict';
// ══════════════════════════════════════════════════════
// Ka-32C 센터 콘솔(LOWER CONSOLE 창 · 조종석 LOWER CONSOLE) — 사진대로 SVG 한 장(KC_W × KC_H · 앞이 위)
//   앞쪽   엔진 조종 레버 둘(빨간 손잡이 · ENG SHUT OFF) | CDU 화면(파란 LCD) · QWERTY 자판 | LIGHT CONTROL 판(토글 · 밝기 노브)
//   가운데 HDG SYS(MAG/GYRO — 방향 기준 MG/DG · SET −/+) | 트랙볼 | 계기 · 콘솔 밝기 노브
//          조명판(검은 판 · 녹색 글자 — LAND-HOVER · SRCH · NAV · ANTI COLL …) | COM 헤드(빨간 7-seg 둘 — COM1 주 · 예비) | XPDR 헤드(파란 LCD)
//   뒤쪽   엔진 · 연료판 — 화재(빨간 덮개 셋) · MAIN/RESERV · 연료량 LED 막대 · 차단 밸브(빨강 둘 · 흰 X FEED · 노란 APU)
//          ROTOR EMERG DISCONN(노랑 · 검정 줄무늬 레버) · 펌프(TANK 1 · FWD · AFT · TANK 2 · FUEL START) · START/STOP/CRANK(ENG 1 · 2 · APU)
//          시동 횟수(빨간 7-seg) · 시계
//   MG/DG 는 KA-32 에서 이 판의 HDG SYS 스위치로 정한다(3D 창 버튼은 없앴다 — 07-sim.js toggleHdgRef · dgAdjust)
//   COM · XPDR 은 CDU 무전 값(09b cduRadio · cduSetRadio · cduXpdrCode)을 그대로 쓴다 · 나머지 스위치는 위치만 기억(kaConState)
//   판(구역)을 누르면 그 판을 창 가득 확대(viewBox) — 커진 채로 다른 판을 누르면 그 판으로 · 판 밖 · ◀ 전체 콘솔 · Esc 로 돌아온다
//     (마우스는 스위치를 바로 누를 수 있고 빈 곳을 누르면 확대 · 손가락은 처음 누름이 확대 — 작은 스위치를 잘못 누르지 않게)
//   19-lower.js 가 KA-32 면 LOWER CONSOLE 자리에 'kacon' 한 칸을 만들고, 이 파일이 그 안을 그린다(data-ac="ka32" 로 KA-32 만 읽는다)
// ══════════════════════════════════════════════════════
const KC_W = 980, KC_H = 1380;
const KC_KEY = 'kaConState';
const KC_COL = { plate: '#1b1f22', edge: '#060607', grn: '#4dff7a', red: '#ff3020', lcd: '#1b2fbf', lcdTxt: '#e8f0ff' };
// 스위치 위치(처음 값) — 위치 글자 목록의 하나
const KC_DEF = {
  eng1: 'OPEN', eng2: 'OPEN',
  ltPos: 'ON', ltAnti: 'ON', ltForm: 'OFF', ltDay: 'NIGHT', ltTest: 'OFF', ltWiper: 'OFF',
  ltLand: 'OFF', ltSrch: 'OFF', ltHov: 'OFF', ltNav: 'ON', ltCab: 'OFF', ltFlood: 'OFF', ltStby: 'OFF', ltCompas: 'ON', ltBeacon: 'ON', ltHoist: 'OFF',
  instLt: 6, consLt: 6,
  fire1: 'OFF', fire2: 'OFF', fireApu: 'OFF', fuelMain: 'MAIN',
  shut1: 'OPEN', shut2: 'OPEN', xfeed: 'CLOSE', apuFuel: 'CLOSE', rotDisc: 'ENGAGED',
  pT1: 'ON', pFwd: 'ON', pAft: 'ON', pT2: 'ON', fStart: 'OFF',
  stSel: 'ENG 1', starts: 0,
};
// 토글 위치(누를 때마다 다음으로)
const KC_POS = {
  eng1: ['OPEN', 'SHUT OFF'], eng2: ['OPEN', 'SHUT OFF'],
  ltLand: ['OFF', 'LAND', 'HOVER'], ltDay: ['DAY', 'NIGHT'],
  fuelMain: ['MAIN', 'RESERV'], shut1: ['OPEN', 'CLOSE'], shut2: ['OPEN', 'CLOSE'], xfeed: ['CLOSE', 'OPEN'], apuFuel: ['CLOSE', 'OPEN'],
  rotDisc: ['ENGAGED', 'DISCONN'],
};
let kaCon = Object.assign({}, KC_DEF);
try { const s = JSON.parse(localStorage.getItem(KC_KEY) || 'null'); if (s && typeof s === 'object') for (const k in KC_DEF) if (k in s) kaCon[k] = s[k]; } catch (e) { _swallow(e); }
// 확대할 판(그림 좌표 — kaConSvg 의 판과 같다)
const KC_SECS = {
  eng: [15, 15, 220, 455], cdu: [250, 15, 495, 455], light: [760, 15, 205, 455],
  hdg: [15, 485, 220, 215], ball: [250, 485, 360, 215], inst: [625, 485, 340, 215],
  lt: [15, 715, 590, 245], com: [620, 715, 170, 245], xpdr: [800, 715, 165, 245], aft: [15, 975, 950, 390],
};
const KC_ZM = { cur: null, vb: [0, 0, KC_W, KC_H], raf: 0, tok: 0, busy: false };
let _kcFlash = { k: '', until: 0 };   // 막 누른 자판 · 단추(잠깐 밝게)
function _kcSave() { try { localStorage.setItem(KC_KEY, JSON.stringify(kaCon)); } catch (e) { _swallow(e); } }
function kaConReset() { kaCon = Object.assign({}, KC_DEF); _kcSave(); kaConRender(true); }
const _kcT = (f, d) => { try { const v = f(); return v == null ? d : v; } catch (e) { return d; } };
const _kcEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ── 그림 조각 ──
function _kcTxt(x, y, s, o = {}) {
  return `<text x="${x}" y="${y}" font-size="${o.fs || 11}" fill="${o.col || KC_COL.grn}" text-anchor="${o.a || 'middle'}"${o.cls ? ` class="${o.cls}"` : ''}${o.id ? ` data-d="${o.id}"` : ''} font-family="Arial, Helvetica, sans-serif" font-weight="${o.w || 'bold'}"${o.ls ? ` letter-spacing="${o.ls}"` : ''}>${_kcEsc(s)}</text>`;
}
// 판 — 팬더 하부 패널 색감(48d lc-gry · lc-blk): 밝은 판은 진회색 · 어두운 판은 검정 그라디언트 · 위 가장자리 빛 · 검은 받침 · 은빛 홈 나사
function _kcPlate(x, y, w, h, o = {}) {
  const f = o.fill || KC_COL.plate, lum = parseInt(f.slice(1, 3), 16) + parseInt(f.slice(3, 5), 16) + parseInt(f.slice(5, 7), 16);
  const g = /^#[0-9a-f]{6}$/i.test(f) ? (lum > 200 ? 'url(#kc-gry)' : 'url(#kc-blk)') : f;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx || 6}" fill="${g}" stroke="${o.st || KC_COL.edge}" stroke-width="3"/>` +
    `<path d="M${x + 5} ${y + 2.5}H${x + w - 5}" stroke="rgba(255,255,255,.16)" stroke-width="1.5"/>` +
    [[x + 8, y + 8], [x + w - 8, y + 8], [x + 8, y + h - 8], [x + w - 8, y + h - 8]].map(([a, b]) =>
      `<circle cx="${a}" cy="${b}" r="3.6" fill="url(#kc-scr)" stroke="#2a2827"/><path d="M${a - 2.6} ${b}H${a + 2.6}" stroke="#2a2827" stroke-width="1"/>`).join('');
}
// 토글(레버) — 위면 처음 위치 · 아래면 다음 위치(셋이면 가운데)
function _kcTog(x, y, k, label, o = {}) {
  return `<g data-k="${k}" class="kc-hit"><rect x="${x - 26}" y="${y - 30}" width="52" height="66" fill="transparent"/>` +
    _kcTxt(x, y - 18, label, { fs: o.fs || 10, cls: 'kc-lbl' }) +
    `<circle cx="${x}" cy="${y + 6}" r="10" fill="#2b3035" stroke="#9aa3aa" stroke-width="1.5"/><circle cx="${x}" cy="${y + 6}" r="5" fill="#11161a"/>` +
    `<path data-d="${k}" d="" stroke="#e7ebee" stroke-width="5" stroke-linecap="round"/>` +
    _kcTxt(x, y + 32, '', { fs: 8, id: k + ':t', col: '#9fb4a6', w: 'normal' }) + '</g>';
}
// 덮개 달린 스위치(빨강 · 흰 · 노랑) — 덮개를 열면(ON · OPEN) 들어 올린 모양
function _kcGuard(x, y, k, label, col, o = {}) {
  return `<g data-k="${k}" data-guard="1" class="kc-hit"><rect x="${x - 34}" y="${y - 30}" width="68" height="74" fill="transparent"/>` +
    _kcTxt(x, y - 18, label, { fs: o.fs || 9, cls: 'kc-lbl' }) +
    `<rect x="${x - 20}" y="${y - 8}" width="40" height="44" rx="3" fill="#24292d" stroke="#000"/>` +
    `<rect data-d="${k}" x="${x - 24}" y="${y - 10}" width="48" height="40" rx="5" fill="${col}" stroke="rgba(0,0,0,.6)" stroke-width="1.5"/>` +
    _kcTxt(x, y + 52, '', { fs: 8, id: k + ':t', col: '#9fb4a6', w: 'normal' }) + '</g>';
}
// 돌림 노브(0 … 10) — 왼쪽 반을 누르면 −1 · 오른쪽 반 +1
function _kcKnob(x, y, k, label, r = 22) {
  return `<g data-k="${k}" data-knob="1" class="kc-hit"><rect x="${x - r - 10}" y="${y - r - 26}" width="${2 * r + 20}" height="${2 * r + 40}" fill="transparent"/>` +
    _kcTxt(x, y - r - 10, label, { fs: 10, cls: 'kc-lbl' }) +
    `<circle cx="${x}" cy="${y}" r="${r + 4}" fill="#101315"/><circle cx="${x}" cy="${y}" r="${r}" fill="#3a4045" stroke="#888" stroke-width="1.5"/>` +
    `<line data-d="${k}" x1="${x}" y1="${y}" x2="${x}" y2="${y - r + 3}" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` +
    _kcTxt(x - r - 2, y + r + 12, 'OFF', { fs: 7, col: '#8fa395', w: 'normal' }) + _kcTxt(x + r + 2, y + r + 12, 'BRT', { fs: 7, col: '#8fa395', w: 'normal' }) + '</g>';
}
// 단추(누르는 동안 잠깐 밝다)
function _kcBtn(x, y, w, h, k, label, o = {}) {
  return `<g data-k="${k}" class="kc-hit"><rect data-d="${k}" x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${o.fill || '#2a3036'}" stroke="#0a0c0e" stroke-width="1.5"/>` +
    _kcTxt(x + w / 2, y + h / 2 + (o.fs || 11) * 0.36, label, { fs: o.fs || 11, col: o.col || '#e6ecef', cls: o.lit ? 'kc-lbl' : '' }) + '</g>';
}
// 7-seg 숫자(60-seg7.js 의 획 표를 그대로) — 한 칸 너비 16 · 높이 22 단위를 h 에 맞춘다
function _kcSeg(x, y, h, txt, col) {
  const k = h / 22, s = String(txt);
  if (typeof SEG7S === 'undefined' || typeof _seg7Of !== 'function') return _kcTxt(x, y + h * 0.85, s, { fs: h, col, a: 'start', w: 'normal' });
  let px = 0, all = '', lit = '';
  const seg = (ax, ay, bx, by) => `M${(ax + px) * k + x} ${ay * k + y}L${(bx + px) * k + x} ${by * k + y}`;
  for (const ch of s) {
    if (ch === '.') { lit += `M${(px + 2.4) * k + x} ${19.6 * k + y}l0.01 0`; px += 7; continue; }
    const on = _seg7Of(ch);
    for (const q in SEG7S) { const [[a, b], [c, d]] = SEG7S[q]; all += seg(a, b, c, d); if (on.includes(q)) lit += seg(a, b, c, d); }
    px += 16;
  }
  return `<path d="${all}" stroke="${col}" stroke-opacity=".08" stroke-width="${2.3 * k}" stroke-linecap="round" fill="none"/>` +
    `<path d="${lit}" stroke="${col}" stroke-width="${2.3 * k}" stroke-linecap="round" fill="none" style="filter:drop-shadow(0 0 ${1.6 * k}px ${col})"/>`;
}

// ── 판 전체(움직이지 않는 부분) — 바뀌는 곳은 data-d 로 표시해 kaConRender 가 고친다 ──
function kaConSvg() {
  const o = [];
  o.push(`<defs><linearGradient id="kc-gry" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#57555a"/><stop offset=".5" stop-color="#4b4a4e"/><stop offset="1" stop-color="#424145"/></linearGradient>` +
    `<linearGradient id="kc-blk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#26262a"/><stop offset=".5" stop-color="#1c1c1f"/><stop offset="1" stop-color="#151517"/></linearGradient>` +
    `<radialGradient id="kc-scr" cx=".4" cy=".32" r=".8"><stop offset="0" stop-color="#c9c5c2"/><stop offset=".6" stop-color="#827e7c"/><stop offset="1" stop-color="#484543"/></radialGradient>` +
    `<radialGradient id="kc-ball" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#9aa0a6"/><stop offset=".35" stop-color="#2a2d30"/><stop offset="1" stop-color="#050607"/></radialGradient>` +
    `<radialGradient id="kc-red" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ff8a7a"/><stop offset=".45" stop-color="#e01b10"/><stop offset="1" stop-color="#6a0500"/></radialGradient>` +
    `<pattern id="kc-hz" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="28" height="28" fill="#f2c200"/><rect width="14" height="28" fill="#141414"/></pattern></defs>`);
  o.push(`<rect x="0" y="0" width="${KC_W}" height="${KC_H}" rx="10" fill="#09090a"/>`);   // 판 사이 검은 틈(팬더처럼)
  for (const [k, [x, y, w, h]] of Object.entries(KC_SECS)) o.push(`<rect class="kc-sec" data-sec="${k}" x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent"/>`);

  // ── 앞: 엔진 조종 레버(왼쪽) ──
  o.push(_kcPlate(15, 15, 220, 455, { fill: '#59636c' }));
  o.push(_kcTxt(125, 40, 'ENG CONTROL', { fs: 12, col: '#e8ecef' }));
  for (const [i, x] of [[1, 80], [2, 170]]) {
    o.push(`<rect x="${x - 7}" y="60" width="14" height="300" rx="7" fill="#15191c" stroke="#000"/>`);
    o.push(`<path d="M${x - 34} 380 a34 34 0 0 1 68 0 v40 h-68 z" fill="#e8a020" stroke="#3a2a00"/>`);   // 노란 · 주황 사분면
    o.push(`<g data-k="eng${i}" class="kc-hit"><rect x="${x - 34}" y="55" width="68" height="330" fill="transparent"/>` +
      `<g data-d="eng${i}"><rect x="${x - 5}" y="0" width="10" height="150" fill="#a9b2b9" stroke="#333"/><ellipse cx="${x}" cy="0" rx="24" ry="20" fill="url(#kc-red)" stroke="#400"/></g></g>`);
    o.push(_kcTxt(x, 448, 'ENG ' + i, { fs: 11, col: '#e8ecef' }));
  }
  o.push(_kcTxt(125, 462, 'SHUT OFF ▼', { fs: 9, col: '#ffd0c8' }));

  // ── 앞: CDU 화면 · 자판(가운데) ──
  o.push(_kcPlate(250, 15, 495, 455, { fill: '#202528' }));
  o.push(`<rect x="285" y="34" width="425" height="200" rx="4" fill="${KC_COL.lcd}" stroke="#000" stroke-width="3"/>`);
  o.push(`<g data-d="cdu"></g>`);
  const rows = ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
  rows.forEach((r, ri) => {
    const kw = 36, gap = 4, x0 = 498 - (r.length * (kw + gap) - gap) / 2 + ri * 6;
    [...r].forEach((c, ci) => o.push(_kcBtn(x0 + ci * (kw + gap), 250 + ri * 42, kw, 36, 'key:' + c, c, { fs: 13, lit: true, fill: '#15191c' })));
  });
  o.push(_kcBtn(300, 418, 90, 36, 'key:CLR', 'CLR', { fs: 11, lit: true, fill: '#15191c' }));
  o.push(_kcBtn(400, 418, 196, 36, 'key: ', 'SPACE', { fs: 11, lit: true, fill: '#15191c' }));
  o.push(_kcBtn(606, 418, 90, 36, 'key:ENT', 'ENT', { fs: 11, lit: true, fill: '#15191c' }));

  // ── 앞: LIGHT CONTROL 판(오른쪽) ──
  o.push(_kcPlate(760, 15, 205, 455));
  o.push(_kcTxt(862, 42, 'LIGHT CONTROL', { fs: 12, cls: 'kc-lbl' }));
  [['ltPos', 'POS LT'], ['ltAnti', 'ANTI COLL'], ['ltForm', 'FORM LT'], ['ltBeacon', 'BEACON'], ['ltDay', 'DAY/NT'], ['ltTest', 'LT TEST']]
    .forEach(([k, l], i) => o.push(_kcTog(812 + (i % 2) * 100, 95 + Math.floor(i / 2) * 92, k, l)));
  o.push(_kcKnob(862, 400, 'consLt', 'CONSOLE LT', 24));

  // ── 가운데: HDG SYS(왼쪽) — MAG(=MG Slaved) / GYRO(=DG) · SET −/+ · 자기 나침반 값 ──
  o.push(_kcPlate(15, 485, 220, 215));
  o.push(_kcTxt(125, 510, 'HDG SYS', { fs: 13, cls: 'kc-lbl' }));
  o.push(`<g data-k="hdgSys" class="kc-hit"><rect x="35" y="520" width="180" height="70" fill="transparent"/>` +
    _kcTxt(75, 540, 'MAG', { fs: 11, cls: 'kc-lbl' }) + _kcTxt(175, 540, 'GYRO', { fs: 11, cls: 'kc-lbl' }) +
    `<circle cx="125" cy="565" r="13" fill="#2b3035" stroke="#9aa3aa" stroke-width="1.5"/><circle cx="125" cy="565" r="6" fill="#11161a"/>` +
    `<path data-d="hdgSys" d="" stroke="#e7ebee" stroke-width="6" stroke-linecap="round"/></g>`);
  o.push(_kcBtn(35, 600, 60, 40, 'dgM', '−', { fs: 22 }));
  o.push(_kcTxt(125, 626, 'SET', { fs: 11, cls: 'kc-lbl' }));
  o.push(_kcBtn(155, 600, 60, 40, 'dgP', '+', { fs: 22 }));
  o.push(`<rect x="35" y="652" width="180" height="34" rx="3" fill="#050807" stroke="#000"/>`);
  o.push(_kcTxt(125, 675, '', { fs: 15, id: 'hdgTxt', col: KC_COL.grn }));

  // ── 가운데: 트랙볼 ──
  o.push(_kcPlate(250, 485, 360, 215, { fill: '#2a2f33' }));
  o.push(`<rect x="290" y="500" width="280" height="185" rx="14" fill="#16191b" stroke="#000"/>`);
  o.push(`<rect x="305" y="512" width="60" height="160" rx="10" fill="#22272a"/><rect x="495" y="512" width="60" height="160" rx="10" fill="#22272a"/>`);
  o.push(`<g data-k="ball" class="kc-hit"><circle cx="430" cy="592" r="58" fill="url(#kc-ball)" stroke="#000" stroke-width="2"/></g>`);

  // ── 가운데: 계기 밝기 · 와이퍼(오른쪽) ──
  o.push(_kcPlate(625, 485, 340, 215));
  o.push(_kcKnob(700, 570, 'instLt', 'INST LT', 26));
  o.push(_kcTog(800, 565, 'ltWiper', 'WIPER'));
  o.push(_kcTog(890, 565, 'ltCompas', 'COMPASS LT'));
  o.push(_kcTxt(795, 680, 'LIGHT CONTROL', { fs: 10, cls: 'kc-lbl' }));

  // ── 조명판(검은 판 · 녹색 글자) ──
  o.push(_kcPlate(15, 715, 590, 245, { fill: '#121517' }));
  [['ltLand', 'LAND-HOVER'], ['ltSrch', 'SRCH LT'], ['ltHov', 'HOVER LT'], ['ltNav', 'NAV LT'], ['ltHoist', 'HOIST LT'],
   ['ltCab', 'CABIN LT'], ['ltFlood', 'FLOOD LT'], ['ltStby', 'STBY LT']].forEach(([k, l], i) =>
    o.push(_kcTog(70 + (i % 4) * 140, 770 + Math.floor(i / 4) * 105, k, l)));

  // ── COM 헤드(빨간 7-seg 두 줄 — COM1 주 · 예비) ──
  o.push(_kcPlate(620, 715, 170, 245, { fill: '#202427' }));
  o.push(_kcTxt(705, 740, 'COM 1', { fs: 11, cls: 'kc-lbl' }));
  o.push(`<rect x="636" y="748" width="138" height="104" rx="3" fill="#120403" stroke="#000"/>`);
  o.push(`<g data-d="com"></g>`);
  o.push(_kcBtn(636, 862, 60, 30, 'comXfr', '⇅', { fs: 16 }));
  o.push(`<g data-k="comKn" data-knob="1" class="kc-hit"><rect x="700" y="856" width="80" height="90" fill="transparent"/>` +
    `<circle cx="740" cy="905" r="30" fill="#101315"/><circle cx="740" cy="905" r="24" fill="#3a4045" stroke="#888"/><circle cx="740" cy="905" r="13" fill="#4a5056" stroke="#999"/></g>`);
  o.push(_kcTxt(666, 920, '−   +', { fs: 9, col: '#9fb4a6', w: 'normal' }));

  // ── XPDR 헤드(파란 LCD) ──
  o.push(_kcPlate(800, 715, 165, 245, { fill: '#202427' }));
  o.push(_kcTxt(882, 740, 'XPDR', { fs: 11, cls: 'kc-lbl' }));
  o.push(`<rect x="814" y="748" width="138" height="104" rx="3" fill="#3d4fd6" stroke="#000"/>`);
  o.push(`<g data-d="xpdr"></g>`);
  for (let i = 0; i < 4; i++) o.push(`<g data-k="xd:${i}" class="kc-hit"><rect x="${822 + i * 32}" y="785" width="30" height="50" fill="transparent"/></g>`);
  o.push(_kcBtn(814, 862, 66, 30, 'xIdent', 'IDENT', { fs: 10 }));
  o.push(_kcBtn(886, 862, 66, 30, 'xVfr', 'VFR', { fs: 10 }));
  o.push(_kcTxt(882, 920, '숫자 누름 = +1', { fs: 9, col: '#9fb4a6', w: 'normal' }));

  // ── 뒤: 엔진 · 연료판 ──
  o.push(_kcPlate(15, 975, 950, 390, { fill: '#5b656e' }));
  // 연료량 LED 막대(녹색) · MAIN/RESERV · 화재(빨간 덮개 셋)
  o.push(_kcTxt(150, 1000, 'FUEL QTY', { fs: 10, col: '#f0f3f5' }));
  o.push(`<rect x="35" y="1008" width="232" height="26" rx="3" fill="#060807" stroke="#000"/>`);
  for (let i = 0; i < 20; i++) o.push(`<rect data-d="led:${i}" x="${40 + i * 11.2}" y="1012" width="8" height="18" fill="#0b2a12"/>`);
  o.push(_kcTog(330, 1040, 'fuelMain', 'MAIN/RESERV'));
  [['fire1', 'FIRE ENG 1'], ['fire2', 'FIRE ENG 2'], ['fireApu', 'FIRE APU']].forEach(([k, l], i) => o.push(_kcGuard(470 + i * 85, 1030, k, l, '#d6281c')));
  o.push(_kcTxt(800, 1000, 'EXTING', { fs: 10, col: '#f0f3f5' }));
  // 차단 밸브(빨강 둘 · 흰 X FEED · 노란 APU)
  [['shut1', 'SHUT VLV 1', '#d6281c'], ['shut2', 'SHUT VLV 2', '#d6281c'], ['xfeed', 'X FEED', '#e8e8e8'], ['apuFuel', 'APU FUEL', '#f0c020']]
    .forEach(([k, l, c], i) => o.push(_kcGuard(70 + i * 90, 1130, k, l, c)));
  // ROTOR EMERG DISCONN — 노랑 · 검정 줄무늬 레버
  o.push(`<g data-k="rotDisc" class="kc-hit"><rect x="420" y="1095" width="530" height="90" fill="transparent"/>` +
    `<rect x="430" y="1110" width="510" height="56" rx="6" fill="#2a2f33" stroke="#000"/>` +
    `<rect data-d="rotDisc" x="440" y="1118" width="300" height="40" rx="5" fill="url(#kc-hz)" stroke="#000" stroke-width="2"/>` +
    _kcTxt(590, 1105, 'ROTOR EMERG DISCONN', { fs: 11, col: '#ffe066' }) + _kcTxt(860, 1180, '', { fs: 9, id: 'rotDisc:t', col: '#ffe9a0', w: 'normal' }) + '</g>');
  // 펌프 · 시동
  [['pT1', 'TANK 1 PUMP'], ['pFwd', 'FWD PUMP'], ['pAft', 'AFT PUMP'], ['pT2', 'TANK 2 PUMP'], ['fStart', 'FUEL START']]
    .forEach(([k, l], i) => o.push(_kcTog(65 + i * 92, 1235, k, l, { fs: 9 })));
  o.push(_kcTxt(745, 1210, 'START', { fs: 11, col: '#f0f3f5' }));
  ['ENG 1', 'ENG 2', 'APU'].forEach((s, i) => o.push(_kcBtn(500 + i * 82, 1218, 76, 30, 'stSel:' + s, s, { fs: 11 })));
  ['START', 'STOP', 'CRANK'].forEach((s, i) => o.push(_kcBtn(500 + i * 82, 1256, 76, 30, 'st:' + s, s, { fs: 11, fill: s === 'START' ? '#1f4a2a' : s === 'STOP' ? '#4a1f1f' : '#2a3036' })));
  o.push(_kcTxt(870, 1236, '', { fs: 10, id: 'stTxt', col: '#e6ecef', w: 'normal' }));
  // 시동 횟수(빨간 7-seg) · 시계
  o.push(`<rect x="35" y="1290" width="110" height="56" rx="4" fill="#120403" stroke="#000"/>`);
  o.push(`<g data-d="cnt"></g>`);
  o.push(_kcTxt(90, 1360, 'STARTS', { fs: 8, col: '#f0f3f5', w: 'normal' }));
  o.push(`<circle cx="210" cy="1318" r="38" fill="#0d0f10" stroke="#9aa3aa" stroke-width="3"/>`);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; o.push(`<line x1="${210 + 31 * Math.sin(a)}" y1="${1318 - 31 * Math.cos(a)}" x2="${210 + 35 * Math.sin(a)}" y2="${1318 - 35 * Math.cos(a)}" stroke="#eee" stroke-width="2"/>`); }
  o.push(`<g data-d="clk"></g>`);
  o.push(_kcTxt(620, 1330, 'KA-32C · 해양경찰', { fs: 13, col: '#d9dee2' }));
  return `<svg class="kc-svg" viewBox="0 0 ${KC_W} ${KC_H}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">${o.join('')}</svg>`;
}

// ── 바뀌는 곳 ──
function _kcSet(root, sel, f) { root.querySelectorAll(`[data-d="${sel}"]`).forEach(f); }
function _kcLever(x, y, up, mid) {   // 토글 막대 — 위 · 가운데 · 아래
  const dy = mid ? 0 : up ? -18 : 18, dx = mid ? 18 : 0;
  return `M${x} ${y}L${x + dx} ${y + dy}`;
}
function kaConRender(force) {
  const host = document.getElementById('kacon');
  if (!host || !host.dataset.built) return;
  const root = host.querySelector('.kc-svg'); if (!root) return;
  if (!force && !host.getClientRects().length) return;
  const now = Date.now();
  // 밝기 — CONSOLE LT 노브가 녹색 글자 밝기 · DAY 면 조금 밝은 바탕
  root.style.setProperty('--kc-lit', String(0.25 + 0.075 * kaCon.consLt));
  root.classList.toggle('kc-test', kaCon.ltTest === 'ON');
  // 토글 · 덮개 · 노브
  root.querySelectorAll('[data-k]').forEach(g => {
    const k = g.dataset.k;
    if (k === 'hdgSys') return;
    const v = kaCon[k], el = g.querySelector(`[data-d="${k}"]`), t = g.querySelector(`[data-d="${k}:t"]`);
    if (el && el.tagName === 'path' && v !== undefined) {
      const c = el.previousElementSibling, x = +c.getAttribute('cx'), y = +c.getAttribute('cy');
      const pos = KC_POS[k] || ['OFF', 'ON'], i = pos.indexOf(v);
      // 둘 — OFF 로 시작하면 ON 이 위(그 밖은 처음 위치가 위) · 셋 — 처음(OFF)이 가운데 · 둘째 위 · 셋째 아래
      el.setAttribute('d', pos.length === 3 ? _kcLever(x, y, i === 1, i <= 0) : _kcLever(x, y, pos[0] === 'OFF' ? i === 1 : i <= 0));
    }
    if (el && el.tagName === 'line') {                     // 노브 — 0 이면 7시 반 · 10 이면 4시 반
      const c = el.previousElementSibling, x = +c.getAttribute('cx'), y = +c.getAttribute('cy'), r = +c.getAttribute('r') - 3;
      const a = (-135 + 27 * (+v || 0)) * Math.PI / 180;
      el.setAttribute('x2', (x + r * Math.sin(a)).toFixed(1)); el.setAttribute('y2', (y - r * Math.cos(a)).toFixed(1));
    }
    if (el && g.dataset.guard) {   // 덮개 — 열면 위로 들린다
      const open = v === 'ON' || (KC_POS[k] && v === KC_POS[k][1]);
      el.setAttribute('height', open ? '16' : '40'); el.setAttribute('opacity', open ? '0.85' : '1');
    }
    if (el && el.tagName === 'g' && /^eng\d$/.test(k)) el.setAttribute('transform', v === 'SHUT OFF' ? 'translate(0,290)' : 'translate(0,85)');
    if (k === 'rotDisc' && el) el.setAttribute('x', v === 'DISCONN' ? '630' : '440');
    if (t) t.textContent = v === undefined ? '' : String(v);
    if (/^(key|st|x|dg|com)/.test(k) && el && el.tagName === 'rect') el.classList.toggle('kc-flash', _kcFlash.k === k && now < _kcFlash.until);
    if (k.startsWith('stSel:') && el) el.classList.toggle('kc-sel', kaCon.stSel === k.slice(6));
  });
  // HDG SYS — 방향 기준(MG = MAG · DG = GYRO)
  const dg = _kcT(() => hdgRef === 'DG', false);
  _kcSet(root, 'hdgSys', el => el.setAttribute('d', `M125 565L${dg ? 147 : 103} 552`));
  const hdgT = dg ? 'GYRO ' + _kcT(() => fmtA(toMag(hdgInd())), '---') + '°' : 'MAG ' + _kcT(() => fmtA(toMag(S.hdg)), '---') + '°';
  _kcSet(root, 'hdgTxt', el => { if (el.textContent !== hdgT) el.textContent = hdgT; el.setAttribute('fill', dg ? '#ffb000' : KC_COL.grn); });
  root.querySelectorAll('[data-k="dgM"] rect, [data-k="dgP"] rect').forEach(r => r.setAttribute('opacity', dg ? '1' : '0.4'));
  // CDU 화면
  const ll = (v, p, n) => { const a = Math.abs(v), d = Math.floor(a), m = (a - d) * 60; return (v >= 0 ? p : n) + String(d).padStart(p === 'N' ? 2 : 3, '0') + '°' + m.toFixed(2).padStart(5, '0') + "'"; };
  const ut = new Date(), hh = String(ut.getUTCHours()).padStart(2, '0') + ':' + String(ut.getUTCMinutes()).padStart(2, '0');
  const c1 = _kcT(() => cduRadio('com1'), null) || { act: '---.---', stb: '---.---' };
  const lines = [
    ['NAV  POS', hh + 'Z'],
    [_kcT(() => ll(S.lat, 'N', 'S'), '---'), _kcT(() => ll(S.lon, 'E', 'W'), '---')],
    ['HDG ' + _kcT(() => fmtA(toMag(hdgInd())), '---') + '°' + (dg ? ' DG' : ''), 'GS ' + Math.round(_kcT(() => Number.isFinite(S.gs) ? S.gs : S.spd, 0)) + ' KT'],
    ['ALT ' + Math.round(_kcT(() => S.alt * 0.3048, 0)) + ' M', 'IAS ' + Math.round(_kcT(() => S.spd * 1.852, 0)) + ' KM/H'],
    ['COM1 ' + c1.act, 'SBY ' + c1.stb],
    ['XPDR ' + _kcT(() => cduXpdrCode(), '----'), _kcT(() => (typeof simModeOn !== 'undefined' && simModeOn ? 'SIM' : 'PROC'), '')],
  ];
  const cduKey = lines.map(l => l.join('|')).join('/') + _kcFlash.k;
  _kcSet(root, 'cdu', el => {
    if (el.dataset.v === cduKey) return; el.dataset.v = cduKey;
    el.innerHTML = lines.map(([a, b], i) => _kcTxt(300, 62 + i * 31, a, { fs: 17, col: KC_COL.lcdTxt, a: 'start', w: 'normal' }) + _kcTxt(696, 62 + i * 31, b, { fs: 17, col: i === 0 ? '#7fe0ff' : KC_COL.lcdTxt, a: 'end', w: 'normal' })).join('');
  });
  // COM 헤드
  const comKey = c1.act + c1.stb;
  _kcSet(root, 'com', el => { if (el.dataset.v === comKey) return; el.dataset.v = comKey; el.innerHTML = _kcSeg(644, 760, 32, c1.act.slice(0, 7), KC_COL.red) + _kcSeg(644, 808, 32, c1.stb.slice(0, 7), KC_COL.red); });
  // XPDR 헤드
  const code = String(_kcT(() => cduXpdrCode(), '1200') || '1200');
  const xKey = code + (_kcFlash.k === 'xIdent' && now < _kcFlash.until ? 'I' : '');
  _kcSet(root, 'xpdr', el => {
    if (el.dataset.v === xKey) return; el.dataset.v = xKey;
    el.innerHTML = _kcTxt(822, 770, 'ALT', { fs: 12, col: '#e8f0ff', a: 'start' }) + (xKey.endsWith('I') ? _kcTxt(944, 770, 'IDT', { fs: 12, col: '#fff', a: 'end' }) : '') +
      [...code].map((c, i) => _kcTxt(838 + i * 32, 828, c, { fs: 40, col: '#f4f7ff', w: 'normal' })).join('');
  });
  // 연료량 LED
  const frac = _kcT(() => Math.max(0, Math.min(1, (fuelLeft() + fuelRight()) / FUEL_MAX)), 0.7);
  const nLit = Math.round(frac * 20);
  for (let i = 0; i < 20; i++) _kcSet(root, 'led:' + i, el => { const f = i < nLit ? (i < 3 ? '#ffb000' : '#38ff6a') : '#0b2a12'; if (el.getAttribute('fill') !== f) el.setAttribute('fill', f); });
  // 시동
  _kcSet(root, 'stTxt', el => { const s = kaCon.stSel; if (el.textContent !== s) el.textContent = s; });
  const cnt = String(Math.min(999, kaCon.starts | 0)).padStart(3, '0');
  _kcSet(root, 'cnt', el => { if (el.dataset.v === cnt) return; el.dataset.v = cnt; el.innerHTML = _kcSeg(46, 1299, 36, cnt, KC_COL.red); });
  // 시계(지역 시각)
  const lt = new Date(), hA = ((lt.getHours() % 12) + lt.getMinutes() / 60) * Math.PI / 6, mA = (lt.getMinutes() + lt.getSeconds() / 60) * Math.PI / 30;
  const ck = lt.getHours() + ':' + lt.getMinutes();
  _kcSet(root, 'clk', el => {
    if (el.dataset.v === ck) return; el.dataset.v = ck;
    el.innerHTML = `<line x1="210" y1="1318" x2="${(210 + 18 * Math.sin(hA)).toFixed(1)}" y2="${(1318 - 18 * Math.cos(hA)).toFixed(1)}" stroke="#fff" stroke-width="4" stroke-linecap="round"/>` +
      `<line x1="210" y1="1318" x2="${(210 + 28 * Math.sin(mA)).toFixed(1)}" y2="${(1318 - 28 * Math.cos(mA)).toFixed(1)}" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><circle cx="210" cy="1318" r="3" fill="#fff"/>`;
  });
}

// ── 누름 ──
function kaConAct(k, side) {
  const flash = () => { _kcFlash = { k, until: Date.now() + 250 }; };
  if (k === 'hdgSys') { try { toggleHdgRef(); } catch (e) { _swallow(e); } }
  else if (k === 'dgM' || k === 'dgP') { flash(); try { dgAdjust(k === 'dgM' ? -1 : 1); } catch (e) { _swallow(e); } }
  else if (k === 'comXfr') { flash(); const r = _kcT(() => cduRadio('com1'), null); if (r) _kcT(() => cduSetRadio('com1', r.stb, r.act)); }
  else if (k === 'comKn') {                                  // 예비 주파수 ±25 kHz(118.000 … 136.975)
    const r = _kcT(() => cduRadio('com1'), null);
    if (r) { let f = +r.stb + (side < 0 ? -0.025 : 0.025); if (f < 118) f = 136.975; if (f > 136.98) f = 118; _kcT(() => cduSetRadio('com1', r.act, f)); }
  }
  else if (k.startsWith('xd:')) {                            // 트랜스폰더 숫자 하나 +1(0 … 7)
    const i = +k.slice(3), c = [...String(_kcT(() => cduXpdrCode(), '1200') || '1200').padStart(4, '0')];
    c[i] = String(((+c[i] || 0) + 1) % 8); _kcT(() => cduXpdrCode(c.join('')));
  }
  else if (k === 'xVfr') { flash(); _kcT(() => cduXpdrCode('7000')); }
  else if (k === 'xIdent') flash();
  else if (k.startsWith('stSel:')) { kaCon.stSel = k.slice(6); flash(); }
  else if (k.startsWith('st:')) { flash(); if (k === 'st:START' || k === 'st:CRANK') kaCon.starts = (kaCon.starts | 0) + 1; }
  else if (k.startsWith('key:') || k === 'ball') flash();
  else if (k in KC_DEF && typeof KC_DEF[k] === 'number') kaCon[k] = Math.max(0, Math.min(10, (+kaCon[k] || 0) + (side < 0 ? -1 : 1)));
  else if (k in KC_DEF) { const pos = KC_POS[k] || ['OFF', 'ON']; kaCon[k] = pos[(pos.indexOf(kaCon[k]) + 1) % pos.length]; }
  _kcSave();
  kaConRender(true);
}
// ── 확대 ──
function _kcSvg() { const h = document.getElementById('kacon'); return h && h.querySelector('.kc-svg'); }
function _kcVbSet(v) { KC_ZM.vb = v; const r = _kcSvg(); if (r) r.setAttribute('viewBox', v.map(n => +n.toFixed(2)).join(' ')); }
function _kcVbTo(t, ms = 240) {
  cancelAnimationFrame(KC_ZM.raf);
  const f = KC_ZM.vb.slice(), t0 = performance.now(), tok = ++KC_ZM.tok;
  if (ms <= 0 || document.hidden) { _kcVbSet(t); KC_ZM.busy = false; return; }
  KC_ZM.busy = true;
  const step = now => { if (tok !== KC_ZM.tok) return; const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3); _kcVbSet(f.map((v, i) => v + (t[i] - v) * e)); if (k < 1) KC_ZM.raf = requestAnimationFrame(step); else KC_ZM.busy = false; };
  setTimeout(() => { if (tok === KC_ZM.tok && KC_ZM.busy) { cancelAnimationFrame(KC_ZM.raf); _kcVbSet(t); KC_ZM.busy = false; } }, ms + 150);   // 그리기 신호가 멈춘 창
  KC_ZM.raf = requestAnimationFrame(step);
}
// 판 하나를 창 가득(가로세로 비는 창에 맞춰 둘레를 넓힌다) · null 이면 전체
function kaConZoom(sec, ms) {
  const host = document.getElementById('kacon'), r = _kcSvg(); if (!host || !r) return;
  if (!sec || !KC_SECS[sec]) { KC_ZM.cur = null; host.classList.remove('kc-zoom'); _kcVbTo([0, 0, KC_W, KC_H], ms); return; }
  let [x, y, w, h] = KC_SECS[sec]; const pad = 10; x -= pad; y -= pad; w += 2 * pad; h += 2 * pad;
  const b = r.getBoundingClientRect(), ar = b.width > 0 && b.height > 0 ? b.width / b.height : KC_W / KC_H;
  if (w / h < ar) { const nw = h * ar; x -= (nw - w) / 2; w = nw; } else { const nh = w / ar; y -= (nh - h) / 2; h = nh; }
  KC_ZM.cur = sec; host.classList.add('kc-zoom'); _kcVbTo([x, y, w, h], ms);
}
function kaConZoomed() { return KC_ZM.cur; }
// 화면 좌표 → 그림 좌표(지금 viewBox · 가운데 맞춤 meet)
function _kcToSvg(cx, cy) {
  const r = _kcSvg(); if (!r) return null;
  const b = r.getBoundingClientRect(), [vx, vy, vw, vh] = KC_ZM.vb, k = Math.min(b.width / vw, b.height / vh);
  if (!(k > 0)) return null;
  return [vx + (cx - b.left - (b.width - vw * k) / 2) / k, vy + (cy - b.top - (b.height - vh * k) / 2) / k];
}
function _kcSecAt(cx, cy) {
  const p = _kcToSvg(cx, cy); if (!p) return null;
  for (const [k, [x, y, w, h]] of Object.entries(KC_SECS)) if (p[0] >= x && p[0] <= x + w && p[1] >= y && p[1] <= y + h) return k;
  return null;
}
// 누르기 앞 — 확대를 먼저 가린다. true 면 이 누름은 확대에만 쓴다
function _kcZoomTap(e, g) {
  if (e.target.closest && e.target.closest('.kc-back')) return true;
  const sec = _kcSecAt(e.clientX, e.clientY), touch = !!e.pointerType && e.pointerType !== 'mouse';
  if (!KC_ZM.cur) { if (sec && (touch || !g)) { kaConZoom(sec); return true; } return false; }
  if (sec === KC_ZM.cur) return false;
  kaConZoom(sec || null); return true;              // 옆 판이면 그 판으로 · 판 밖이면 전체로
}
function _kcDown(e) {
  // 콘솔 안의 누를 자리만(조종석 팝아웃 창 #ck-pop 도 data-k 를 쓴다 — 그것까지 잡으면 빈 곳 누름이 확대가 안 된다)
  const g = e.target.closest && e.target.closest('.kc-svg [data-k]');
  if (_kcZoomTap(e, g)) { e.preventDefault(); e.stopPropagation(); return; }
  if (!g) return;
  e.preventDefault(); e.stopPropagation();
  let side = 1;
  if (g.dataset.knob) { const b = g.getBoundingClientRect(); side = e.clientX < b.left + b.width / 2 ? -1 : 1; }
  kaConAct(g.dataset.k, side);
}
function kaConBuild() {
  const host = document.getElementById('kacon');
  if (!host || host.dataset.built) return;
  host.dataset.built = '1';
  host.classList.add('kc-host');
  host.innerHTML = kaConSvg() + '<button type="button" class="kc-back" title="전체 콘솔로 돌아가기(Esc)">◀ 전체 콘솔</button>';
  host.addEventListener('pointerdown', _kcDown);
  host.querySelector('.kc-back').addEventListener('click', e => { e.stopPropagation(); kaConZoom(null); });
  KC_ZM.cur = null; KC_ZM.vb = [0, 0, KC_W, KC_H];
  const rs = document.getElementById('lcon-reset');
  if (rs && !rs.dataset.kc) { rs.dataset.kc = '1'; rs.addEventListener('click', () => kaConReset()); }
  kaConRender(true);
}
try { appRegister({ kaConReset, kaConZoom }); } catch (e) { _swallow(e); }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && KC_ZM.cur) { const r = _kcSvg(); if (r && r.getClientRects().length) kaConZoom(null); } });
kaConBuild();
setInterval(() => { try { kaConBuild(); kaConRender(); } catch (e) { _swallow(e); } }, 500);
