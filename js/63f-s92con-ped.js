'use strict';
// ══════════════════════════════════════════════════════
// 63f-s92con-ped.js — S-92A 콘솔 둘째 조각: 센터 페디스털 장비(AFCS · RTU · DCP · 오디오 · NPX · HF) · 사이드 콘솔 ·
//   그리기(렌더) · 확대 · 조종석 콘솔 그림. 63b-s92con.js(상태 · 그림 조각 · 오버헤드)에서 떼어 냈다(묶음 6 · 26).
//   63b 다음에 읽힌다(index.html data-ac="s92") — 63b 가 읽히는 동안 이 파일의 함수를 부르지 않는다.
// ══════════════════════════════════════════════════════
// ═══ 센터 페디스털(그림 자료 5쪽) · 양쪽 사이드 콘솔(6쪽 — 왼쪽 −94 · 오른쪽 +94 옮겨 붙임) ═══
// AFCS MODE SELECTOR — 위 IAS · ALT · HDG · SBY · 화면 위아래 단추가 ALTP · RALT · VS · GA / NAV(왼쪽) · LOC · G/S · DCL · RTN(오른쪽)
function _s9Afcs(ox, sfx, right) {
  const o = [], X = [364, 385, 405, 426].map(v => v + ox), T = _s9Txt;
  o.push(_s9Pnl(314 + ox, 86, 460 + ox, 206, { dzIn: 6, sc: [[322 + ox, 104], [452 + ox, 104], [322 + ox, 188], [452 + ox, 188]] }));
  [['mIas', 'IAS', _s9Fcp(() => fcpSync('ias')), () => iasModeOn()], ['mAlt', 'ALT', _s9Fcp(() => toggleAltHold()), () => altHoldOn],
   ['mHdg', 'HDG', _s9Fcp(() => fcpSync('hdg')), () => hdgSelOn], ['mSby', 'SBY', _s9Fcp(() => { afcsReleaseAll(); _s9cToast('AFCS SBY — 커플러 모드 모두 풀림'); }), null]]
    .forEach(([k, l, act, lit], i) => { o.push(T(X[i], 91, l, { fs: 3.4 })); o.push(_s9Key(X[i], 97, 13, 7, k + sfx, 'ON', { act, lit: lit || (() => false), fs: 3.6, fill: '#202325' })); });
  o.push(_s9Disp(336 + ox, 116, 104, 57, 'afd' + sfx, { text: () => [] }));
  const legs = [['mAltp', 'ALTP', _s9Fcp(() => altaPush()), () => altArmed], ['mRalt', 'RALT', _s9Fcp(() => crhtPush()), () => crhtOn],
    ['mVs', 'VS', _s9Fcp(() => vsPush()), () => vsModeOn], ['mGa', 'GA', _s9Fcp(() => s92TransUp()), () => _s9cT(() => gaOn, false)]];
  const bot = right ? [['mLoc', 'LOC', _s9Fcp(() => navCplPush()), () => navApOn, 'CAP'], ['mGs', 'G/S', _s9Fcp(() => navCplPush()), () => navApOn, 'ARM'],
    ['mDcl', 'DCL', _s9Fcp(() => tdhEngage()), () => tdOn], ['mRtn', 'RTN', _s9Fcp(() => s92RtnPush()), () => _s9cT(() => s92sar.rtn, false)]]
    // 15 SAR — 왼쪽 FCP 아래 줄: NAV · HOV(호버 유지) · TDN(내려가기 80kt/200ft) · MRK(자리 표시 — RTN 이 돌아온다)
    : [['mNav', 'NAV', _s9Fcp(() => navCplPush()), () => navApOn], ['mHov', 'HOV', _s9Fcp(() => s92HovHold()), () => _s9cT(() => s92HovOn(), false)],
      ['mTdn', 'TDN', _s9Fcp(() => s92Tdown()), () => _s9cT(() => crhtOn && !hhtOn && selCrht === TDN_AGL && selSpd === TDN_SPD, false)],
      ['mMrk', 'MRK', () => s92Mark(), () => _s9cT(() => !!s92sar.mk, false)]];
  legs.forEach(([k, l, act, lit], i) => { o.push(_s9Key(X[i], 110, 8, 3.6, k + sfx, '', { act })); o.push(_s9Leg(X[i], 129, 'lg:' + k + sfx, l, lit, S9C.grn, { fs: 5, off: '#eef1f3' })); });
  bot.forEach(([k, l, act, lit, cap], i) => {
    o.push(_s9Key(X[i], 180, 8, 3.6, k + sfx, '', { act })); o.push(_s9Leg(X[i], 169, 'lg:' + k + sfx, l, lit, S9C.grn, { fs: 5, off: '#eef1f3' }));
    if (cap) o.push(_s9Leg(X[i], 163, 'lg:' + k + sfx + 'c', cap, lit, S9C.grn, { fs: 4, off: '#0a0b0c' }));
  });
  for (let i = bot.length; i < 4; i++) o.push(`<rect x="${X[i] - 4}" y="178.2" width="8" height="3.6" rx=".6" fill="#141618" stroke="#7d838a" stroke-width=".5"/>`);
  if (right) o.push(_s9Vert(342 + ox, 140, 'APP', { fs: 4, lh: 4.2, col: '#eef1f3' }), _s9Vert(348 + ox, 140, 'ILS', { fs: 4, lh: 4.2, col: '#eef1f3' }));
  else o.push(_s9Vert(343 + ox, 141, 'CRUS', { fs: 4, lh: 4.2, col: '#eef1f3' }));
  o.push(_s9Key(322 + ox, 132, 10, 7, 'brt' + sfx, '', { act: () => _s9cToast('AFCS 표시 밝게') }), T(322 + ox, 126, 'BRT', { fs: 3.1 }));
  o.push(_s9Key(322 + ox, 155, 10, 7, 'dim' + sfx, '', { act: () => _s9cToast('AFCS 표시 어둡게') }), T(322 + ox, 149, 'DIM', { fs: 3.1 }));
  o.push(T(452 + ox, 144, 'MODE SELECTOR', { fs: 3, rot: 90 }), T(447 + ox, 144, 'PRIMARY', { fs: 3, rot: 90 }));
  [['mCrus', 'CRUS', () => _s9Fcp(() => fcpSync('ias'))()], ['mApp', 'APP', _s9Fcp(() => navCplPush())], ['mTest', 'TEST', () => _s9cToast('AFCS TEST — 정상')]]
    .forEach(([k, l, act], i) => { o.push(_s9Key(X[i + 1], 191, 11, 7.5, k + sfx, '', { act })); o.push(T(X[i + 1], 201, l, { fs: 3.3 })); });
  return o.join('');
}
// Collins RTU — COM · NAV · ATC · ADF 줄 · 왼쪽 줄 단추(누르면 바꾸고 그 줄을 노브로 맞춘다) · 노브(왼쪽 반 − · 오른쪽 반 +)
function _s9Rtu(ox, n) {
  const o = [], T = _s9Txt, com = 'com' + n, nav = 'nav' + n, S = n === 1 ? 'L' : 'R', sk = 'rtuSel' + S, ak = 'adf' + S;
  if (s92c[ak] == null) s92c[ak] = '214.0';
  o.push(_s9Pnl(302 + ox, 209, 437 + ox, 297, { dzIn: 6 }));
  o.push(_s9Disp(330 + ox, 218, 69, 66, 'rad:' + com, { at: [[346 + ox, 236, 'middle', S9C.grn, 6.2], [384 + ox, 236, 'middle', '#ffffff', 6.2]], text: () => { const v = _s9Rad(com); return [v.act, v.stb]; } }));
  o.push(`<rect x="${370 + ox}" y="${229.5}" width="${27}" height="${8.5}" fill="none" stroke="#eef1f3" stroke-width=".5" pointer-events="none"/>`);
  o.push(T(364 + ox, 225, `COM ${n}`, { fs: 3.4 }), T(364 + ox, 246, `NAV ${n}`, { fs: 3.4 }), T(347 + ox, 265, 'ATC 1', { fs: 3.4 }), T(384 + ox, 265, 'ADF', { fs: 3.4 }));
  o.push(`<g data-d="rad:${nav}" data-x="${330 + ox}" data-y="248" data-w="69" data-h="12" pointer-events="none"></g>`);
  _S9C['rad:' + nav] = { disp: true, at: [[346 + ox, 256, 'middle', S9C.grn, 6], [384 + ox, 256, 'middle', '#ffffff', 6]], text: () => { const v = _s9Rad(nav); return [v.act, v.stb]; } };
  o.push(`<rect x="${331}" y="${262}" width="${34}" height="${20}" fill="none" stroke="#6a7075" stroke-width=".4" transform="translate(${ox} 0)"/><rect x="${366 + ox}" y="262" width="32" height="20" fill="none" stroke="#6a7075" stroke-width=".4"/>`);
  o.push(`<g data-d="xp:${S}" data-x="${331 + ox}" data-y="270" data-w="34" data-h="12" pointer-events="none"></g>`);
  _S9C['xp:' + S] = { disp: true, at: [[335 + ox, 277, 'start', S9C.grn, 6.2], [361 + ox, 276, 'middle', '#43d8ff', 2.8]], text: () => [String(_s9cT(() => cduXpdrCode(), '1200') || '1200').padStart(4, '0'), 'RPLY'] };
  o.push(`<g data-d="adf:${S}" data-x="${366 + ox}" data-y="270" data-w="32" data-h="12" pointer-events="none"></g>`);
  _S9C['adf:' + S] = { disp: true, at: [[383 + ox, 277, 'middle', S9C.grn, 6.2]], text: () => [s92c[ak] || '214.0'] };
  // 줄 단추(왼쪽)
  const sel = (line, swap) => () => { s92c[sk] = line; _s9cSave(); if (swap) { const v = _s9cT(() => cduRadio(line), null); if (v) _s9cT(() => cduSetRadio(line, v.stb, v.act)); } };
  [['xf:' + com, 233, sel(com, true)], ['xf:' + nav, 253, sel(nav, true)], ['xs:' + S, 272, () => { s92c[sk] = 'xpdr'; _s9cSave(); _s9cToast('ATC 1 — 노브로 코드(숫자를 누르면 한 자리씩)'); }], ['as:' + S, 281, sel('adf', false)]]
    .forEach(([k, y, act]) => o.push(_s9Key(318 + ox, y, 8, 3.6, k, '', { act, fill: '#d8dcdf', edge: '#30343a' })));
  for (let i = 0; i < 4; i++) {
    const kk = (n === 1 ? 'xd:' : 'xdR:') + i;
    _s9cReg(kk, { act: () => { const c = [...String(_s9cT(() => cduXpdrCode(), '1200') || '1200').padStart(4, '0')]; c[i] = String(((+c[i] || 0) + 1) % 8); _s9cT(() => cduXpdrCode(c.join(''))); } });
    o.push(`<g data-k="${kk}" class="s9-hit"><rect x="${334.5 + ox + i * 3.6}" y="270" width="3.6" height="9" fill="transparent"/></g>`);
  }
  // 오른쪽 단추 · 노브
  o.push(_s9Knob(414 + ox, 217, 'rbrt' + S, '', { def: 7, black: true, lp: false }, 3.6), T(408 + ox, 215, 'BRT', { fs: 2.6, a: 'end' }), T(408 + ox, 220, 'OFF', { fs: 2.6, a: 'end' }));
  o.push(_s9Key(424 + ox, 229, 10, 7, 'id' + S, 'IDENT', { fs: 2.8, fill: '#d8dcdf', col: '#1a1c1e', act: () => _s9cToast('XPDR IDENT — 응답 강조(18초)') }));
  o.push(_s9Key(424 + ox, 241, 10, 7, 'dmeH' + S, 'DME-H', { fs: 2.8, fill: '#d8dcdf', col: '#1a1c1e', act: () => { s92c['dmeH' + S + 'v'] = !s92c['dmeH' + S + 'v']; _s9cSave(); _s9cToast(`DME HOLD ${s92c['dmeH' + S + 'v'] ? 'ON' : 'OFF'}`); } }));
  o.push(_s9Key(424 + ox, 253, 10, 7, 'half' + S, '1/2', { fs: 3, fill: '#d8dcdf', col: '#1a1c1e', act: () => _s9cToast('1/2 — 화면 반쪽(다른 RTU 와 나눠 보기)') }));
  o.push(_s9Knob(420 + ox, 280, 'tn:' + S, '', { lp: false, act: side => {
    const line = s92c[sk] || com;
    if (/^com/.test(line)) _s9RadKnob(line, 118, 136.975, 0.025)(side);
    else if (/^nav/.test(line)) _s9RadKnob(line, 108, 117.95, 0.05)(side);
    else if (line === 'adf') { let f = (+s92c[ak] || 214) + side * 0.5; if (f < 190) f = 1799; if (f > 1799) f = 190; s92c[ak] = f.toFixed(1); _s9cSave(); }
    else { const c = String(_s9cT(() => cduXpdrCode(), '1200') || '1200').padStart(4, '0'); let v = parseInt(c, 8) + side; v = (v + 4096) % 4096; _s9cT(() => cduXpdrCode(v.toString(8).padStart(4, '0'))); }
  } }, 9.5));
  return o.join('');
}
// DCP — 단추 일곱 · BRG1 · REF SET(기압) · RANGE · BRG2
function _s9Dcp(ox, S) {
  const o = [], T = _s9Txt;
  o.push(_s9Pnl(302 + ox, 297, 437 + ox, 355, { dzIn: 5.5 }));
  ['SPARE', 'LBS/KG', 'CP/SC', 'hPa\ninHg', 'PREV', 'NAV', 'LNAV'].forEach((l, i) => o.push(_s9Key(321 + ox + i * 18.2, 305, 15, 8, `dcp${S}:${l.replace('\n', '/')}`, l, {
    fs: 2.9, fill: '#c9cdd1', col: '#1a1c1e', edge: '#30343a', act: () => { const k = `dcp${S}v:${l}`; s92c[k] = !s92c[k]; _s9cSave(); _s9cToast(`DCP ${l.replace('\n', '/')}${l === 'SPARE' ? '' : s92c[k] ? ' — 선택' : ' — 풀림'}`); } })));
  const BRG = ['OFF', 'VOR', 'ADF', 'FMS'];
  o.push(_s9Knob(330 + ox, 329, 'brg1' + S, 'BRG 1', { pos: BRG, ang: [-110, -40, 40, 110], def: 'OFF', black: true, ly: 318 }, 5.2));
  o.push(_s9Knob(414 + ox, 329, 'brg2' + S, 'BRG 2', { pos: BRG, ang: [-110, -40, 40, 110], def: 'OFF', black: true, ly: 318 }, 5.2));
  o.push(_s9Brk(352 + ox, 390 + ox, 315, 'REF SET', { fs: 3.2 }));
  o.push(_s9Knob(371 + ox, 334, S === 'L' ? 'kBaro' : 'kBaro2', '', { black: true, lp: false, act: side => { try { fcpsBaro(side); fcpsSync(); drawPFD(); } catch (e) { _swallow(e); } } }, 7.5));
  o.push(T(371 + ox, 322, 'BARO', { fs: 2.7 }), T(358 + ox, 341, 'RA', { fs: 2.7 }), T(384 + ox, 341, 'MDA', { fs: 2.7 }));
  o.push(_s9Knob(399 + ox, 346, S === 'L' ? 'kRng' : 'kRng2', '', { black: true, lp: false, act: side => { try { leafMap.setZoom(Math.round(leafMap.getZoom()) - side); } catch (e) { _swallow(e); } } }, 4.6));
  o.push(T(399 + ox, 339, 'RANGE', { fs: 2.7 }));
  return o.join('');
}
// 손받침(검은 쿠션 · 빨간 단추 셋)
function _s9Palm(x, y, flip) {
  const f = flip ? -1 : 1, c = x;
  return `<g transform="translate(${c} ${y}) scale(${f} 1)"><path d="M-46 -26C-30 -34 30 -36 44 -28C54 -20 52 26 40 38C24 50 -22 48 -40 36C-52 26 -54 -18 -46 -26Z" fill="#26282b" stroke="#0b0c0d" stroke-width="1"/>` +
    [-24, -6, 12, 30].map(d => `<path d="M${d - 6} -28C${d - 10} 0 ${d - 8} 30 ${d - 2} 44" fill="none" stroke="#1a1b1d" stroke-width="1.2"/>`).join('') +
    `<rect x="-50" y="-26" width="4" height="12" rx="1.5" fill="#c9cdd1" transform="rotate(-12 -48 -20)"/>` +
    [-18, 0, 18].map(d => `<rect x="${d - 4}" y="${-34 + Math.abs(d) * .05}" width="8" height="4" rx="1" fill="#d4241a" stroke="#5a0904" stroke-width=".4" transform="rotate(${-10 + d * .3} ${d} -32)"/>`).join('') + '</g>';
}
// 사이드 콘솔 — 오디오(세로 둥근 단추 세 줄 · 글자는 옆으로 누움)
function _s9Audio(S, cx, rows, rot) {
  const o = [], T = _s9Txt, tx = 'tx' + S, txDef = S === 'L' ? 'COM1' : 'COM2';
  if (!s92c[tx]) s92c[tx] = txDef;
  const [c1, c2, c3] = cx, lx = rot < 0 ? -1 : 1;
  rows.c1.forEach(([n, y]) => {
    if (/^(EMER|RADIO|ICS VOX)$/.test(n)) o.push(_s9Rb(c1, y, 6.5, `au${S}:${n}`, { onCol: '#e7eaec', offCol: '#a3a9af', arrow: lx, def: n === 'ICS VOX' ? 'ON' : 'OFF' }));
    else o.push(_s9Rb(c1, y, 6.5, `tx${S}:${n}`, { onCol: '#3fd35e', offCol: '#1c1e20', get: () => (s92c[tx] === n ? 'ON' : 'OFF'), act: () => { s92c[tx] = n; _s9cSave(); _s9cToast(`${S === 'L' ? '기장' : '부기장'} 송신 ${n}`); } }));
    o.push(T(c1 + (/^(EMER|RADIO|ICS VOX)$/.test(n) ? -10 : 10.5) * (rot < 0 ? 1 : -1), y, n, { fs: 3.3, rot }));
  });
  rows.c2.forEach(([n, y]) => o.push(_s9Rb(c2, y, 6.5, `rx${S}:${n}`, { onCol: '#e7eaec', offCol: '#9ba1a7', arrow: lx, def: /COM|ICS|VOL/.test(n) ? 'ON' : 'OFF' })));
  rows.c3.forEach(([n, y]) => { o.push(_s9Rb(c3, y, 6.5, `nv${S}:${n}`, { onCol: '#e7eaec', offCol: '#9ba1a7', arrow: lx })); o.push(T(c3 + 10.5 * (rot < 0 ? 1 : -1), y, n, { fs: 3.3, rot })); });
  return o.join('');
}
function _s9SideL() {   // 왼쪽(기장) — 그림 자료 6쪽 점 그대로 · 바깥에서 −94 옮긴다
  const o = [], T = _s9Txt, R = -90;
  o.push(_s9Pnl(214, 81, 267, 290, { dzIn: 7 }), _s9Pnl(267, 81, 350, 290, { dzIn: 7 }), _s9Pnl(214, 290, 255, 498, { dzIn: 7 }), _s9Pnl(255, 290, 350, 498, { dzIn: 7 }),
    _s9Pnl(214, 498, 255, 707, { dzIn: 7 }), _s9Pnl(255, 498, 294, 707, { dzIn: 7 }), _s9Pnl(294, 498, 350, 707, { dzIn: 7 }));
  o.push(_s9Knob(243, 135, 'setHdg', '', { black: true, lp: false, act: side => { try { dgAdjust(side); } catch (e) { _swallow(e); } } }, 13));
  for (let i = 0; i < 7; i++) { const a = (-100 + i * 33) * Math.PI / 180; o.push(`<line x1="${(243 + 15 * Math.sin(a)).toFixed(1)}" y1="${(135 - 15 * Math.cos(a)).toFixed(1)}" x2="${(243 + 18 * Math.sin(a)).toFixed(1)}" y2="${(135 - 18 * Math.cos(a)).toFixed(1)}" stroke="#eef1f3" stroke-width=".7"/>`); }
  o.push(T(263, 135, 'SET HDG', { fs: 4, rot: R }), _s9Sc(254, 101, 2), _s9Sc(225, 270, 2));
  _s9cReg('dgSl', { tog: true, name: 'COMPASS', pos: ['DG', 'SLAVED'], get: () => (_s9cT(() => hdgRef, 'MG') === 'DG' ? 'DG' : 'SLAVED'), act: () => { try { toggleHdgRef(); } catch (e) { _swallow(e); } } });
  o.push(_s9Tog(248, 185, 'dgSl', '', { pos: ['DG', 'SLAVED'], h: true, big: true, txt: false }));
  o.push(T(220, 185, 'COMPASS', { fs: 5, rot: R }), T(229, 185, 'DG', { fs: 3.6, rot: R }), T(263, 185, 'SLAVED', { fs: 3.6, rot: R }));
  o.push(`<circle cx="240" cy="235" r="17" fill="url(#s9bk-${_s9P})" stroke="#050606"/><rect x="230" y="233" width="20" height="4" rx="1" fill="#f2f2f2"/>`);
  o.push(_s9Audio('L', [272, 303, 334], {
    c1: [['EMER', 319], ['RADIO', 340], ['ICS VOX', 361], ['PAGE', 383], ['PHONE', 404], ['COM3', 425], ['COM2', 447], ['COM1', 468]],
    c2: [['MB SENS', 319], ['VOL', 340], ['ICS', 361], ['PAGE', 383], ['PHONE', 404], ['COM3', 425], ['COM2', 447], ['COM1', 468]],
    c3: [['ADF2', 319], ['ADF1', 340], ['DME2', 361], ['DME1', 383], ['MB2', 404], ['MB1', 425], ['VOR2', 447], ['VOR1', 468]] }, R));
  o.push(T(261, 425, 'RADIO TRANSMIT', { fs: 3.4, rot: R }), T(318, 425, 'RADIO RECEIVE', { fs: 3.2, rot: R }), T(303, 487, 'PUSH ON/OFF', { fs: 2.8 }), T(303, 301, 'HI  VOL  LO', { fs: 2.8 }));
  o.push(_s9Cvr(274, 'L', [531, 578, 603, 659, 674], R));
  return o.join('');
}
function _s9SideR() {   // 오른쪽(부기장) — PBS-250 · COMPASS · 오디오 · CVR · 바깥에서 +94 옮긴다
  const o = [], T = _s9Txt, R = 90;
  o.push(_s9Pnl(721, 81, 762, 290, { dzIn: 7 }), _s9Pnl(762, 81, 814, 290, { dzIn: 7 }), _s9Pnl(814, 81, 857, 290, { dzIn: 7 }), _s9Pnl(721, 290, 762, 498, { dzIn: 7 }),
    _s9Pnl(762, 290, 857, 498, { dzIn: 7 }), _s9Pnl(721, 498, 817, 707, { dzIn: 7 }), _s9Pnl(817, 498, 857, 707, { dzIn: 7 }));
  o.push(`<circle cx="789" cy="137" r="17" fill="url(#s9bk-${_s9P})" stroke="#050606"/><rect x="779" y="135" width="20" height="4" rx="1" fill="#f2f2f2"/>`, _s9Sc(805, 104, 2), _s9Sc(776, 272, 2));
  o.push(_s9Tog(778, 187, 'dgSl2', '', { pos: ['SLAVED', 'DG'], h: true, big: true, txt: false, def: 'SLAVED' }));
  o.push(T(764, 187, 'SLAVED', { fs: 3.6, rot: R }), T(797, 187, 'DG', { fs: 3.6, rot: R }), T(807, 187, 'COMPASS', { fs: 5, rot: R }));
  o.push(_s9Knob(788, 235, 'setHdg2', '', { black: true, lp: false, act: side => _s9cToast(`부기장 DG ${side > 0 ? '+' : '−'}1° (No.2 AHRS)`) }, 13), T(767, 235, 'SET HDG', { fs: 4, rot: R }));
  // PBS-250 브리핑
  const PBS = ['LNDG', 'TKOF', 'DITCH', 'EVAC', 'HOIST', 'BRACE'];
  if (!s92c.pbs) s92c.pbs = 'LNDG';
  o.push(T(851, 92, 'PBS-250', { fs: 3, rot: R }), `<circle cx="848" cy="127" r="1.6" fill="#ff9a1e"/>`);
  o.push(_s9Key(834, 111, 9, 10, 'pbsOn', 'ON', { fs: 3, act: () => { s92c.pbsOn = !s92c.pbsOn; _s9cSave(); _s9cToast(`PBS-250 ${s92c.pbsOn ? 'ON' : 'OFF'}`); } }));
  o.push(_s9Disp(826, 124, 16, 66, 'pbsTxt', { at: [[834, 157, 'middle', S9C.grn, 8]], rot: 90, text: () => [s92c.pbs || 'LNDG'] }));
  o.push(T(822, 157, 'BRIEFING', { fs: 3.2, rot: R }));
  const step = d => () => { const i = PBS.indexOf(s92c.pbs || 'LNDG'); s92c.pbs = PBS[(i + d + PBS.length) % PBS.length]; _s9cSave(); };
  o.push(_s9Key(825, 206, 8, 11, 'pbsPrev', '<', { fs: 5, act: step(-1) }), _s9Key(846, 206, 8, 11, 'pbsNext', '>', { fs: 5, act: step(1) }));
  o.push(_s9Key(835, 228, 9, 13, 'pbsPlay', 'PLAY', { fs: 2.8, act: () => _s9cToast(`PBS-250 — 승객 브리핑 '${s92c.pbs || 'LNDG'}' 방송`, '', 2200) }));
  o.push(T(840, 255, 'BRIEFING SELECTION', { fs: 3, rot: R }));
  o.push(_s9Audio('R', [837, 807, 775], {
    c1: [['COM1', 319], ['COM2', 340], ['COM3', 361], ['PHONE', 383], ['PAGE', 404], ['ICS VOX', 425], ['RADIO', 447], ['EMER', 468]],
    c2: [['COM1', 319], ['COM2', 340], ['COM3', 361], ['PHONE', 383], ['PAGE', 404], ['ICS', 425], ['VOL', 447], ['MB SENS', 468]],
    c3: [['VOR1', 319], ['VOR2', 340], ['MB1', 361], ['MB2', 383], ['DME1', 404], ['DME2', 425], ['ADF1', 447], ['ADF2', 468]] }, R));
  o.push(T(851, 360, 'RADIO TRANSMIT', { fs: 3.4, rot: R }), T(792, 362, 'RADIO RECEIVE', { fs: 3.2, rot: R }), T(807, 301, 'PUSH ON/OFF', { fs: 2.8 }), T(807, 487, 'HI  VOL  LO', { fs: 2.8 }));
  o.push(_s9Cvr(837, 'R', [674, 628, 603, 546, 532], R));
  return o.join('');
}
// CVR 조각 — ERASE · HEADSET · FDR/RCRD · CVR/FDR 등 · TEST (ys: 지우기 · 이어폰 · 토글 · 등 · 시험)
function _s9Cvr(x, S, ys, rot) {
  const o = [], T = _s9Txt, [yE, yH, yT, yL, yX] = ys, lx = rot < 0 ? 11 : -11;
  o.push(_s9Push(x, yE, 6, 'cvrErase' + S, { act: () => _s9cToast('CVR ERASE — 땅에서 · 주기 브레이크 걸었을 때만 지워집니다', 'warn') }), T(x + lx, yE, 'ERASE', { fs: 3.4, rot }));
  o.push(`<circle cx="${x}" cy="${yH}" r="10" fill="#c9cdd1" stroke="#30343a"/><circle cx="${x}" cy="${yH}" r="7" fill="#2a2c2f"/><circle cx="${x}" cy="${yH}" r="3.2" fill="#050505"/>`, T(x + lx * 1.15, yH, 'HEADSET', { fs: 3.4, rot }));
  o.push(_s9Tog(x, yT, 'cvrRec' + S, '', { pos: rot < 0 ? ['FDR', 'RCRD'] : ['RCRD', 'FDR'], def: 'RCRD', h: true, txt: false }), T(x - 10, yT, rot < 0 ? 'FDR' : 'RCRD', { fs: 3.2, rot }), T(x + 10, yT, rot < 0 ? 'RCRD' : 'FDR', { fs: 3.2, rot }));
  const tst = () => (s92c['cvrT' + S] || 0) > Date.now();
  o.push(_s9Lamp(x - 5.5, yL, 2.4, 'cvrL' + S + ':c', tst), _s9Lamp(x + 5.5, yL, 2.4, 'cvrL' + S + ':f', tst));
  o.push(T(x - 5.5, yL + (rot < 0 ? -6 : 7), 'CVR', { fs: 2.8, rot }), T(x + 5.5, yL + (rot < 0 ? -6 : 7), 'FDR', { fs: 2.8, rot }), T(x + lx, yL - (rot < 0 ? 6 : -6), 'FAIL', { fs: 3, rot }));
  o.push(_s9Push(x, yX, 6.5, 'cvrTst' + S, { act: () => { s92c['cvrT' + S] = Date.now() + 2500; _s9cSave(); _s9cToast('CVR/FDR TEST — 정상(녹음 · 기록)'); } }), T(x + lx, yX, 'TEST', { fs: 3.4, rot }));
  return o.join('');
}
// 크로노미터 숫자 — 초록 필라멘트(팬더 무전기 일곱 조각 꼴)
const S9_CHR_COL = '#5dff7a';
// 숫자창 덮개 유리의 빛(비스듬한 엷은 줄기)
function _s9Glass(x, y, w, h) {
  return `<path d="M${x} ${y}H${x + w}V${y + h * .2}Q${x + w * .5} ${y + h * .44} ${x} ${y + h * .3}Z" fill="#fff" fill-opacity=".07"/><path d="M${x + w * .55} ${y}H${x + w * .72}L${x + w * .4} ${y + h}H${x + w * .23}Z" fill="#e9ecff" fill-opacity=".05"/>`;
}
// FD SELECT — 처음(설정 없음)은 2번 계통 · PFD 윗줄 'FD2' 도 이 값을 따른다
function s92FdSel() { return (typeof s92c !== 'undefined' && s92c.fdSel) || '2'; }
// ── NPX138 FM 무전기 — 흰수리 하부 콘솔 ⑧ 과 같은 기기 · 같은 모양(22-npx138.js 의 npx 상태 · 조작 함수를 그대로 쓴다) ──
//   흰수리 #npx(480 × 120 · 00-style-c.js '.npx-…')의 자리 · 색 · 크기를 그대로 SVG 로 옮겼다 — (ox, oy) 왼쪽 위 · sc 줄임
const _s9NpxOk = () => typeof npx !== 'undefined' && npx && typeof npxLines === 'function';
// LCD — 2줄 × 16자(흰수리 .npx-lcd: 19px 굵은 Courier · 칸 17.4 · 줄 22 · 밝기 0.3 + 0.1 × BRIGHT · 커서는 밑줄)
function _s9NpxLcd(x, y, w, h, L) {
  if (!L.length) return '';
  const cw = 17.4, op = (.3 + (+L[3] || 5) * .1).toFixed(2), cur = L[2] ? L[2].split(',').map(Number) : null, col = '#66e07a';
  let s = `<g opacity="${op}" style="filter:drop-shadow(0 0 1.5px rgba(102,224,122,.5))">`;
  [L[0], L[1]].forEach((line, li) => [...String(line).padEnd(16).slice(0, 16)].forEach((ch, ci) => {
    const cx = x + 5 + cw * (ci + .5), by = y + 18 + li * 22, on = cur && cur[0] === li && ci >= cur[1] && ci < cur[1] + cur[2];
    if (on) s += `<rect x="${(cx - cw / 2 + 1).toFixed(2)}" y="${by + 2}" width="${(cw - 2).toFixed(2)}" height="2" fill="${col}"/>`;
    const t = ch === '§' ? 'sc' : ch === '¶' ? 'P1' : on && ch === ' ' ? '_' : ch;
    if (t.trim()) s += `<text x="${cx.toFixed(2)}" y="${(t.length > 1 ? by - 4 : by).toFixed(2)}" font-size="${t.length > 1 ? 9 : 19}" fill="${col}" text-anchor="middle" font-family="'Courier New', Consolas, monospace" font-weight="bold">${_s9cEsc(t)}</text>`;
  }));
  return s + '</g>';
}
// 흰수리 .npx-tog — 둥근 은색 받침(16) · 흰 공(10)이 자리 쪽으로 6 비껴 선다
const _S9_NPX_OFF = { ID: [-6, 0], CH: [-6, 0], TX: [6, 0], ST: [6, 0], RX: [0, 6], GDTX: [0, 6], GD2: [0, 6], SCAN: [0, -6], GD1: [0, -6] };
const _s9NpxTogArt = P => (v, cx, cy) => { const [dx, dy] = _S9_NPX_OFF[v] || [0, 0];
  return `<circle cx="${cx}" cy="${cy}" r="8" fill="url(#${P}-tb)" stroke="#000" stroke-width="1"/><circle cx="${cx + dx}" cy="${cy + dy}" r="5" fill="url(#${P}-ball)" stroke="#333" stroke-width="1"/>`; };
function _s9Npx(ox, oy, sc) {
  const ok = _s9NpxOk, P = 'npx' + _s9P;
  const run = f => () => { if (ok()) { f(); _s9cT(() => npxRender()); } };
  // 글자 — 흰수리 .npx-l(굵은 7.5px · 가운데) · .s(8px)
  const L = (x, y, t, fs = 7.5) => `<text x="${x}" y="${y + 7}" font-size="${fs}" fill="#ddd" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" pointer-events="none">${t}</text>`;
  const line = (x, y, w) => `<rect x="${x}" y="${y}" width="${w}" height="1" fill="#bbb" pointer-events="none"/>`;
  const art = _s9NpxTogArt(P);
  // 토글 — 누른 쪽으로(가로: 왼쪽 반 · 오른쪽 반 / 세로: 위 반 · 아래 반) · 그림은 흰수리 토글
  const tog = (k, x, y, h, pos, name, get, set) => {
    _s9cReg(k, { tog: true, name, pos, art, get: () => ok() ? get() : (pos.includes('NORM') ? 'NORM' : pos[0]), set: v => run(() => set(v))() });
    return `<g data-k="${k}" class="s9-hit" data-tg="${h ? 'h' : 'v'}"><rect x="${x - 15}" y="${y - 15}" width="30" height="30" fill="transparent"/>` +
      `<g data-d="${k}" data-tog="npx" data-cx="${x}" data-cy="${y}" data-n="${pos.length}" pointer-events="none"></g></g>`;
  };
  // 로커(CHAN · BRIGHT) — 은색 세로 단추 · 왼쪽 반 −, 오른쪽 반 + · 누르고 있으면 되풀이(CHAN 은 빨리)
  const rock = (k, x, y, fn, name, rep) => {
    _s9cReg(k, { name, rep, act: side => run(() => fn(side))() });
    return `<g data-k="${k}" data-knob="1" class="s9-hit"><rect x="${x - 15}" y="${y - 13}" width="30" height="26" fill="transparent"/>` +
      `<rect data-d="${k}" data-btn="1" x="${x - 8}" y="${y - 11}" width="16" height="22" rx="8" fill="url(#${P}-rk)" stroke="#000" stroke-width="1"/>` +
      `<path d="M${x - 2} ${y - 7}V${y + 7}M${x + 2} ${y - 7}V${y + 7}" stroke="#555" stroke-width="1" pointer-events="none"/></g>`;
  };
  // 노브(MN · GD) — 검은 테 · 회색 덮개 · 흰 금 · 글자 · 돌린 만큼 덮개째 돈다(흰수리: −120 + 24 × 값 · MN 꺼짐 −150)
  const knob = (k, x, y, t, name, get, fn) => {
    _s9cReg(k, { name, rep: 160, get, act: side => run(() => fn(side))(), rot: v => -120 + 24 * (+v || 0) });
    return `<g data-k="${k}" data-knob="1" class="s9-hit"><circle cx="${x}" cy="${y}" r="20" fill="transparent"/><circle cx="${x}" cy="${y}" r="19" fill="#050505"/><circle cx="${x}" cy="${y}" r="18" fill="#111"/>` +
      `<g data-d="${k}" data-rot="1" data-cx="${x}" data-cy="${y}" pointer-events="none"><circle cx="${x}" cy="${y}" r="15" fill="url(#${P}-cap)"/><rect x="${x - 1}" y="${y - 14}" width="2" height="7" fill="#fff"/>` +
      `<text x="${x}" y="${y + 3.2}" font-size="9" fill="#eee" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold">${t}</text></g></g>`;
  };
  // 등(RX/TX · GUARD) — 꺼지면 회색 유리 · 켜지면 호박색
  const led = (k, x, y, on) => { _S9C[k] = { lamp: true, on, col: '#ffa000', off: `url(#${P}-led)` };
    return `<circle cx="${x}" cy="${y}" r="10" fill="#888"/><circle cx="${x}" cy="${y}" r="9" fill="#222"/><circle data-d="${k}" cx="${x}" cy="${y}" r="7" fill="url(#${P}-led)"/>`; };
  let s = `<g transform="translate(${ox} ${oy}) scale(${sc})"><defs>` +
    `<linearGradient id="${P}-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2c2f"/><stop offset="1" stop-color="#1b1c1f"/></linearGradient>` +
    `<linearGradient id="${P}-rk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d9095"/><stop offset=".45" stop-color="#e9ebed"/><stop offset="1" stop-color="#8d9095"/></linearGradient>` +
    `<radialGradient id="${P}-tb"><stop offset="0" stop-color="#d8dadc"/><stop offset="1" stop-color="#7d8085"/></radialGradient>` +
    `<radialGradient id="${P}-ball" cx=".35" cy=".35" r=".75"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#a9adb2"/></radialGradient>` +
    `<radialGradient id="${P}-sq" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#c9cbce"/><stop offset="1" stop-color="#8d9095"/></radialGradient>` +
    `<radialGradient id="${P}-cap" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#6a6d72"/><stop offset="1" stop-color="#33363a"/></radialGradient>` +
    `<radialGradient id="${P}-led" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#c7c9cc"/><stop offset="1" stop-color="#6c6f73"/></radialGradient></defs>` +
    // 바탕(위에서 아래로 어두워지는 판 · 안쪽 테 둘) · 제목 · LCD
    `<rect x="0" y="0" width="480" height="120" rx="4" fill="url(#${P}-bg)"/><rect x="1" y="1" width="478" height="118" rx="3.5" fill="none" stroke="#0c0d0f" stroke-width="2"/>` +
    `<rect x="2.5" y="2.5" width="475" height="115" rx="2.5" fill="none" stroke="#3a3e44" stroke-width="1"/>` +
    `<text x="159" y="10" font-size="9" fill="#e8e8e8" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold" letter-spacing=".5">NPX  FM  TRANSCEIVER</text>` +
    `<rect x="15.5" y="13.5" width="287" height="47" rx="3" fill="#08090a"/>` +
    _s9Disp(17, 15, 284, 44, 'npxLcd', { bg: '#0a1a0c', edge: '#08090a', html: (x, y, w, h, Ls) => _s9NpxLcd(x - .5, y + .5, w, h, Ls), text: () => {
      if (!ok() || !npx.on || !_npxPwr()) return [];
      const { l, cur } = npxLines(); return [l[0], l[1], cur ? cur.join(',') : '', String(npx.bright)];
    } });
  // 아래 줄 — 흰수리와 같은 글자 자리
  s += L(38, 64, 'DISP') + L(102, 64, 'CHAN') + L(160, 64, 'BRIGHT') + L(218, 64, 'EDIT') + L(276, 64, 'SQ') +
    L(17, 80, 'ID', 8) + L(60, 80, 'TX', 8) + L(38, 104, 'RX') + L(84, 80, '−', 8) + L(120, 80, '+', 8) + L(142, 80, '−', 8) + L(178, 80, '+', 8) +
    L(196, 80, 'CH', 8) + L(240, 80, 'ST', 8) + L(102, 104, 'SELECT') + L(160, 104, 'NEXT') + L(276, 104, 'HELP') + line(126, 110, 16) + line(180, 110, 76);
  s += tog('npxDisp', 38, 86, true, ['ID', 'RX', 'TX'], 'NPX DISP', () => npx.disp, v => npxDispSw(v));
  s += rock('npxChan', 102, 86, d => npxChanSw(d), 'NPX CHAN/SELECT', 90) + rock('npxBrt', 160, 86, d => npxBrightSw(d), 'NPX BRIGHT/NEXT', 160);
  s += tog('npxEdit', 218, 86, true, ['CH', 'NORM', 'ST'], 'NPX EDIT', () => npx.edit, v => npxEditSw(v));
  // SQ — 큰 흰 둥근 단추 · 누르는 동안 스켈치 열림(편집 중 · 켠 직후에는 HELP)
  _s9cReg('npxSq', { name: 'NPX SQ/HELP', act: () => { if (ok()) npxSq(true); }, up: () => { if (ok() && npx.sq) npxSq(false); } });
  s += `<g data-k="npxSq" class="s9-hit"><circle cx="276" cy="88" r="16" fill="transparent"/><circle cx="276" cy="89.5" r="13.5" fill="#000" opacity=".6"/>` +
    `<circle data-d="npxSq" data-btn="1" cx="276" cy="88" r="13" fill="url(#${P}-sq)" stroke="#000" stroke-width="1"/></g>`;
  // 오른쪽 — MN(전원 겸 주 수신 음량 · 왼쪽 끝 OFF) · GD(가드 음량) · RX/TX · GUARD 등 · SCAN/NORM/GD TX · GD1/GD2 · 로고
  s += knob('npxMn', 330, 30, 'MN', 'NPX MN', () => ok() ? (npx.on ? npx.mn : -1.25) : 0, d => npxMn(d)) +
    knob('npxGd', 330, 88, 'GD', 'NPX GD', () => ok() ? npx.gd : 0, d => npxGd(d)) + L(330, 51, 'OFF') + L(352, 106, 'MIN') +
    line(348, 30, 52) + line(348, 88, 52) +
    led('npxLed', 372, 30, () => ok() && npx.on && npx.sq && _npxPwr()) + led('npxGdLed', 372, 88, () => false);
  s += tog('npxScan', 412, 31, false, ['SCAN', 'NORM', 'GDTX'], 'NPX SCAN', () => npx.scanSw, v => npxScanSw(v)) +
    tog('npxGdSel', 412, 89, false, ['GD1', 'GD2'], 'NPX GD1/GD2', () => npx.gdSel, v => npxGdSel(v)) +
    L(412, 5, 'SCAN') + L(449, 27, 'NORM', 8) + L(412, 49, 'GD TX') + L(412, 63, 'GD1') + L(412, 106, 'GD2');
  return s + `<text x="436" y="110" font-size="14" fill="#eee" font-family="Arial, sans-serif" font-weight="bold" font-style="italic" letter-spacing="-.5" pointer-events="none">✻nat</text></g>`;
}
// ── HF 조절기(크로노미터 오른쪽) — 주파수(2.000 ~ 29.9999 MHz) · 채널 · 변조(USB · LSB · AM) · 바꾸면 안테나 정합(TUNE 2초)
//   실제 송수신은 하지 않는다(조작 연습용) · 값은 콘솔 상태(s92c)에 남는다 · 전원 DC 버스 + VOL 노브(왼쪽 끝 OFF)
const S92_HF_CH = [2182, 4125, 6215, 8291, 8364, 12290];   // kHz — 조난 2182 · 해상 HF 호출 · 국제 조난(8364) …
const S92_HF_STEP = [1000, 100, 10, 1, .1];
const _s9HfChs = () => (Array.isArray(s92c.hfChs) && s92c.hfChs.length === S92_HF_CH.length ? s92c.hfChs : S92_HF_CH.slice());
function s92HfOn() { return (s92c.hfVol != null ? +s92c.hfVol : 5) > 0 && _s9cT(() => (typeof pwrDc === 'function' ? pwrDc() : true), true); }
function s92HfFreq() { return +s92c.hfF || 2182; }
function _s9HfRetune() { s92c.hfTune = Date.now() + 2000; _s9cSave(); setTimeout(() => s92ConRenderAll(true), 2050); }
function _s9HfTurn(side) {
  if (!s92HfOn()) return;
  if (s92c.hfCm === 'CH') { const n = S92_HF_CH.length; s92c.hfCh = (((+s92c.hfCh || 1) - 1 + side + n) % n) + 1; s92c.hfF = _s9HfChs()[s92c.hfCh - 1]; }
  else s92c.hfF = Math.round(Math.max(2000, Math.min(29999.9, s92HfFreq() + side * S92_HF_STEP[+s92c.hfStep || 0])) * 10) / 10;
  _s9HfRetune();
}
function _s9Hf(ox, oy, sc) {
  const T = (x, y, t, fs = 4.2) => _s9Txt(x, y, t, { fs }), on = s92HfOn;
  let s = `<g transform="translate(${ox} ${oy}) scale(${sc})"><rect x="0" y="0" width="122" height="107" rx="3" fill="#151618" stroke="#000" stroke-width="1.2"/>` +
    `<rect x="1.5" y="1.5" width="119" height="104" rx="2.4" fill="none" stroke="#3a3c40" stroke-width=".6"/>` + [[5, 5], [117, 5], [5, 102], [117, 102]].map(([a, b]) => _s9Dz(a, b, 2.3)).join('') +
    T(61, 8.6, 'HF  CONTROL', 4.6) + `<rect x="8" y="11" width="106" height="33" rx="1.5" fill="#050906" stroke="#000" stroke-width=".8"/>` +
    _s9Disp(9.5, 12.5, 103, 30, 'hfDisp', { bg: '#0a160d', lines: true, fs: 7, cols: ['#66e07a', '#66e07a', '#43d8ff'], text: () => {
      if (!on()) return [];
      const cm = s92c.hfCm === 'CH', tune = (s92c.hfTune || 0) > Date.now(), st = S92_HF_STEP[+s92c.hfStep || 0];
      return [`${cm ? 'CH ' + String(+s92c.hfCh || 1).padStart(2, '0') : 'FREQ '} ${s92c.hfMode || 'USB'}${tune ? '  TUNE' : ''}`,
        `${s92HfFreq().toFixed(1)} KHZ`, cm ? 'PRESET' : `STEP ${st >= 1 ? st : '0.1'}`];
    } }) + _s9Glass(9.5, 12.5, 103, 30);
  const K = (x, k, l, act) => _s9Key(x, 55, 23, 9, k, l, { fs: 4, act: () => { if (on()) { act(); _s9cSave(); } } });
  s += K(17, 'hfkMode', 'MODE', () => { const P = ['USB', 'LSB', 'AM']; s92c.hfMode = P[(P.indexOf(s92c.hfMode || 'USB') + 1) % P.length]; });
  s += K(45, 'hfkCm', 'CH/FR', () => { s92c.hfCm = s92c.hfCm === 'CH' ? 'FREQ' : 'CH'; if (s92c.hfCm === 'CH') { s92c.hfF = _s9HfChs()[(+s92c.hfCh || 1) - 1]; _s9HfRetune(); } });
  s += K(73, 'hfkStep', 'STEP', () => { s92c.hfStep = ((+s92c.hfStep || 0) + 1) % S92_HF_STEP.length; });
  s += K(101, 'hfkSto', 'STO', () => {
    if (s92c.hfCm === 'CH') return _s9cToast('HF STO — FREQ 로 맞춘 뒤 누르면 지금 채널에 저장');
    const c = _s9HfChs().slice(), n = +s92c.hfCh || 1; c[n - 1] = s92HfFreq(); s92c.hfChs = c;
    _s9cToast(`HF CH ${String(n).padStart(2, '0')} ← ${s92HfFreq().toFixed(1)} kHz 저장`);
  });
  s += T(20, 72.5, 'OFF/VOL', 3.4) + T(56, 75.5, 'SQL', 3.4) + T(95, 70.5, 'TUNE', 3.6) +
    _s9Knob(20, 86, 'hfVol', '', { def: 5, black: true, name: 'HF VOL' }, 8) +
    _s9Knob(56, 86, 'hfSq', '', { def: 5, black: true, name: 'HF SQL' }, 6) +
    _s9Knob(95, 87, 'hfTn', '', { black: true, name: 'HF TUNE', get: () => Math.round(s92HfFreq() * 10) % 11, act: side => _s9HfTurn(side) }, 11);
  return s + '</g>';
}
function _s92PdSvg() {
  const o = [], T = _s9Txt;
  // ── 사이드 콘솔(양쪽) ──
  o.push(`<g transform="translate(-94 0)">${_s9SideL()}</g>`, `<g transform="translate(94 0)">${_s9SideR()}</g>`);
  // ── 페디스털 바탕(귀 모양 위 · 오른쪽 LDG GEAR 자리) ──
  o.push(`<path d="M272 84H800C784 88 773 100 772 124V362H667V642H302V124C301 100 290 88 272 84Z" fill="#151517" stroke="${S9C.edge}" stroke-width="1"/>`);
  o.push(_s9Afcs(0, '', false), _s9Afcs(293, '2', true));
  // 좌우 FCP 사이 — 위 NPX138 FM 무전기(흰수리와 같은 기기 · 22-npx138.js) · 아래 왼쪽 크로노미터 · 오른쪽 HF 조절기
  // 12 — 두 FCP 사이 칸(x 460~607 · y 86~209)을 장착판 두 장으로 채운다: 위 NPX(4:1 — 위아래 빈틈 없이 판 가운데) · 아래 크로노 · HF
  o.push(_s9Pnl(460, 86, 607, 140, { dz: 0, sc: [[463.4, 98], [463.4, 128], [603.6, 98], [603.6, 128]] }), _s9Pnl(460, 140, 607, 209, { dz: 0, sc: [[463.4, 147], [463.4, 202], [603.6, 147], [603.6, 202]] }));
  o.push(_s9Npx(466.3, 96.2, .28), _s9Hf(530, 142, .6));
  o.push('<g transform="translate(-38 50)">');
  // 크로노미터(디지털 — SELECT 로 UT · LT · FT · ET · CONTROL 로 ET 시작 · 멈춤 · 0)
  o.push(`<rect x="505" y="92" width="57" height="64" rx="5" fill="#2a2c2f" stroke="#0c0d0e" stroke-width=".9"/>` + [[509, 96], [558, 96], [509, 152], [558, 152]].map(([a, b]) => _s9Sc(a, b, 1.6)).join('') +
    T(533.5, 103, 'M850', { fs: 2.4, w: 'normal' }) + T(533.5, 108.5, 'CHRONOMETER', { fs: 3 }));
  o.push(_s9Disp(516, 111, 35, 18, 'chrono', { seg7: S9_CHR_COL, glass: true, bg: '#020a04', text: () => {
    const m = s92c.chrMode || 'UT', u = new Date(), p = v => String(v).padStart(2, '0');
    if (m === 'UT') return [p(u.getUTCHours()) + ':' + p(u.getUTCMinutes())];
    if (m === 'LT') return [p(u.getHours()) + ':' + p(u.getMinutes())];
    const ms = m === 'FT' ? Date.now() - (window.__s92ft0 || (window.__s92ft0 = Date.now())) : (s92c.chrT0 ? (s92c.chrStop || Date.now()) - s92c.chrT0 : 0), sec = Math.floor(ms / 1000);
    return [m === 'FT' ? p(Math.floor(sec / 3600)) + ':' + p(Math.floor(sec / 60) % 60) : p(Math.floor(sec / 60) % 100) + ':' + p(sec % 60)];
  } }));
  ['UT', 'LT', 'FT', 'ET'].forEach((m, i) => o.push(_s9Leg(519 + i * 9.5, 134, 'chm:' + m, m, () => (s92c.chrMode || 'UT') === m, S9_CHR_COL, { fs: 2.8, off: '#8c9298' })));
  o.push(T(525, 139.5, 'SELECT', { fs: 2.4 }), T(543, 139.5, 'CONTROL', { fs: 2.4 }));
  o.push(_s9Key(525, 145, 11, 5.5, 'chrSel', '', { fill: '#d0d4d7', act: () => { const P = ['UT', 'LT', 'FT', 'ET']; s92c.chrMode = P[(P.indexOf(s92c.chrMode || 'UT') + 1) % 4]; _s9cSave(); } }));
  o.push(_s9Key(543, 145, 11, 5.5, 'chrCtl', '', { fill: '#d0d4d7', act: () => {
    s92c.chrMode = 'ET';
    if (s92c.chrT0 && !s92c.chrStop) s92c.chrStop = Date.now();
    else if (s92c.chrStop) { s92c.chrT0 = 0; s92c.chrStop = 0; }
    else { s92c.chrT0 = Date.now(); s92c.chrStop = 0; }
    _s9cSave();
  } }));
  o.push('</g>');
  // RTU · REVERSION · LDG GEAR
  o.push(_s9Rtu(0, 1), _s9Rtu(230, 2));
  o.push(_s9Pnl(437, 209, 532, 287, { dzIn: 5.5 }), T(485, 215, 'REVERSION CONTROL', { fs: 3.6 }), _s9Brk(457, 512, 219, '', {}));
  [['revAhrs', 457, 235, 'AHRS'], ['revDcu', 484, 231, 'DCU'], ['revAdc', 509, 235, 'ADC']].forEach(([k, x, y, l]) => {
    o.push(_s9Tog(x, y, k, l, { pos: ['1', 'NORM', '2'], def: 'NORM', h: true, ly: y - 8.5 }));
  });
  o.push(T(484, 252, 'GUARD', { fs: 3.4 }));
  o.push(_s9Tog(484, 264, 'radGuard', '', { pos: ['GUARD', 'NORM'], def: 'NORM', guard: true, txt: false }), T(484, 277, 'NORM', { fs: 3.6 }), _s9Lbl(505, 263, 'NO.1 RADIO\nGUARD', { fs: 3.2, a: 'start', lh: 4 }));
  _S9C.radGuard.name = 'NO.1 RADIO GUARD';
  o.push(_s9Pnl(683, 228, 765, 322, { dzIn: 5, dzR: 2.8 }), T(716, 235, 'LDG GEAR', { fs: 3.8 }));
  [[697, 242], [733, 240], [739, 266], [717, 283]].forEach(([a, b]) => o.push(`<circle cx="${a}" cy="${b}" r="4" fill="#26282b" stroke="#0a0b0c"/><circle cx="${a}" cy="${b}" r="2.4" fill="#141516"/>`));
  o.push(_s9Lamp(708, 243, 4.2, 'gl:nose', () => s92GearDown()), _s9Lamp(698, 259, 4.2, 'gl:left', () => s92GearDown()), _s9Lamp(718, 259, 4.2, 'gl:right', () => s92GearDown()));
  o.push(_s9Lamp(737, 251, 4.2, 'gl:warn', () => typeof s92GearWarn === 'function' && s92GearWarn(), '#ff2a20'));
  o.push(T(698, 252.5, 'L', { fs: 3.4 }), T(708, 251.5, 'N', { fs: 3.4 }), T(718, 252.5, 'R', { fs: 3.4 }), T(737, 260.5, 'UNLKD', { fs: 3.2 }));
  o.push(_s9Stripe(688, 266, 712, 318, { solid: true }), `<rect x="689" y="267" width="23" height="6" fill="#1b1d1f"/>` + T(695, 271.5, 'EMER', { fs: 3.2 }) + T(707, 271.5, 'DN', { fs: 3.2 }));
  o.push(_s9Tog(700, 292, 'gearEmer', '', { pos: ['DN', 'NORM'], def: 'NORM', big: true, txt: false, set: v => { s92c.gearEmer = v; _s9cSave(); if (v === 'DN') { _s9cT(() => s92GearSet(true)); _s9cToast('EMER GEAR DN — 비상 내림(질소)', 'warn'); } } }));
  _S9C.gearEmer.get = () => s92c.gearEmer || 'NORM';
  o.push(T(731, 270, 'NORMAL', { fs: 3.4 }), `<rect x="725" y="272" width="11" height="44" rx="4" fill="#090a0b" stroke="#000"/>`);
  o.push(`<path d="M742 276l3.2 3.6h-2v2.6h-2.4v-2.6h-2z" fill="none" stroke="#eef1f3" stroke-width=".5"/>` + T(742.5, 287, 'UP', { fs: 3.4 }) + T(742.5, 297, 'DN', { fs: 3.4 }) + `<path d="M742 305l3.2-3.6h-2v-2.6h-2.4v2.6h-2z" fill="none" stroke="#eef1f3" stroke-width=".5"/>`);
  _s9cReg('gear', { get: () => (typeof s92GearDown === 'function' ? (s92GearDown() ? 'DOWN' : 'UP') : 'DOWN'), act: () => { if (typeof s92GearSet === 'function') s92GearSet(!s92GearDown()); } });
  o.push(`<g data-k="gear" class="s9-hit"><rect x="719" y="268" width="32" height="52" fill="transparent"/><g data-d="gear"><rect x="728.5" y="276" width="4" height="10" fill="#9aa0a6"/>` +
    `<path d="M723 282h15l1.2 4-1.2 4h-15l-1.2-4z" fill="url(#s9hd-${_s9P})" stroke="#5d6267" stroke-width=".5"/><rect x="725" y="289" width="11" height="10" rx="2" fill="url(#s9hd-${_s9P})" stroke="#5d6267" stroke-width=".5"/></g></g>`);
  // DCP · FLOTATION ARMING
  o.push(_s9Dcp(0, 'L'), _s9Dcp(230, 'R'));
  o.push(_s9Pnl(437, 287, 532, 340, { dzIn: 5.5 }), _s9Pnl(437, 340, 532, 370, { dzIn: 5.5 }));
  o.push(T(485, 293, 'FLOTATION ARMING PANEL', { fs: 3.3 }), T(485, 299.5, 'FLOTATION', { fs: 3.6 }));
  o.push(_s9Tog(485, 317, 'fltArm', '', { pos: ['ARM', 'SAFE'], guard: true, ov: 'fltArmSw', from: v => v === 'ARMED' ? 'ARM' : 'SAFE', to: v => v === 'ARM' ? 'ARMED' : 'OFF', big: true }));
  _S9C.fltArm.name = 'FLOTATION ARMING';
  // FMS(표시 · 기능 단추 · 글자판)
  o.push(_s9Pnl(302, 355, 437, 505, { dzIn: 6 }), `<rect x="356" y="357" width="26" height="5" rx="1" fill="#2a2c2f"/>` + T(369, 361, 'FMS', { fs: 3, col: '#c9cdd1' }));
  o.push(_s9Disp(318, 364, 104, 64, 'fms', { lines: true, fs: 5.4, cols: ['#4dff7a', '#43d8ff', '#e8ecef', '#ff5ad2', '#e8ecef', '#43d8ff'], text: () => {
    const ll = (v, p, n) => { const a = Math.abs(v), d = Math.floor(a), m = (a - d) * 60; return (v >= 0 ? p : n) + String(d).padStart(p === 'N' ? 2 : 3, '0') + '°' + m.toFixed(1).padStart(4, '0'); };
    const wp = _s9cT(() => S.wps[S.awp], null), u = new Date();
    return [`${s92c.fmsPg || 'NAV'} 1/1      ${String(u.getUTCHours()).padStart(2, '0')}:${String(u.getUTCMinutes()).padStart(2, '0')}Z`,
      `${_s9cT(() => ll(S.lat, 'N', 'S'), '---')} ${_s9cT(() => ll(S.lon, 'E', 'W'), '---')}`,
      `TO ${wp ? (wp.name || wp.id || 'WPT') : '-----'}`,
      `GS ${Math.round(_s9cT(() => (Number.isFinite(S.gs) ? S.gs : S.spd), 0))}KT HDG ${String(_s9Hdg()).padStart(3, '0')}°`,
      `FUEL ${Math.round(_s9cT(() => fuelLeft() + fuelRight(), 0))}`];
  } }));
  [379, 390, 401, 412].forEach(y => o.push(`<rect x="306" y="${y - 1.6}" width="8" height="3.2" rx=".6" fill="#d8dcdf"/><rect x="426" y="${y - 1.6}" width="8" height="3.2" rx=".6" fill="#d8dcdf"/>`));
  [['DATA', 'NAV', 'VNAV', 'DTO', 'LIST', 'PREV'], ['FUEL', 'FPL', 'PERF', 'TUNE', 'MENU', 'NEXT']].forEach((row, j) => row.forEach((l, i) => o.push(_s9Key(315 + i * 13.4, 436 + j * 11, 11.5, 8.5, 'fk:' + l, l, { fs: 2.8, act: () => {
    if (l === 'DTO' || l === 'FPL') { try { if (typeof toggleConsolePop === 'function' && typeof ckConPop !== 'undefined') toggleConsolePop('cdu'); } catch (e) { _swallow(e); } }
    else _s9Cfms(l);
  } }))));
  { let kb = ''; const K = (x, y, w, t) => { kb += `<rect x="${x - w / 2}" y="${y - 4.3}" width="${w}" height="8.6" rx="1" fill="#141618" stroke="#7d838a" stroke-width=".5"/>` + T(x, y + 1.4, t, { fs: 3.8 }); };
    [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['BACK', '0', 'MSG']].forEach((r, j) => r.forEach((t, i) => K(400 + i * 13, 436 + j * 11.2, 11.5, t)));
    ['ABCDEFG', 'HIJKLMN', 'OPQRST', 'UVWXYZ'].forEach((r, j) => [...r].forEach((t, i) => K(314 + i * 11, 460 + j * 11.2, 9.6, t)));
    K(402, 482, 11.5, '+/-'); K(413, 493.6, 24, 'ENTER'); o.push(kb); }
  // FD · AP · SAS · TRIM · RESET
  o.push(_s9Pnl(437, 370, 532, 487, { dzIn: 5.5, sc: [[443, 420], [527, 420], [443, 465], [527, 465]] }));
  o.push(_s9Brk(450, 520, 376, 'FD'), T(460, 383, 'COUPLE', { fs: 3.2 }), T(512, 383, 'SELECT', { fs: 3.2 }));
  const loc = (k, d = 'ON') => ({ lit: () => (s92c[k] || d) === 'ON', act: () => { s92c[k] = (s92c[k] || d) === 'ON' ? 'OFF' : 'ON'; _s9cSave(); } });
  o.push(_s9Key(460, 391, 15, 9, 'fdCpl', 'ON', { fs: 3.4, lit: () => _s9cT(() => navApOn || altHoldOn || hdgSelOn || iasModeOn(), false), act: () => { try { afcsReleaseAll(); _s9cToast('FD COUPLE 풀림 — AFCS 모드 모두 해제'); } catch (e) { _swallow(e); } } }));
  o.push(_s9Key(512, 391, 15, 9, 'fdSel', '2', { def: '2', pos: ['1', '2'], fs: 4.4, legTxt: () => s92FdSel(), lit: () => true, act: () => { s92c.fdSel = s92FdSel() === '1' ? '2' : '1'; _s9cSave(); _s9cToast(`FD SELECT ${s92c.fdSel} — 비행지시 ${s92c.fdSel}번 계통`); } }));
  o.push(_s9Txt(444, 418, 'AFCS', { fs: 4, rot: -90, ls: 1.2 }));
  const lpb = ov => ({ ov, act: () => { try { ovhdSet(ov, ovhdGet(ov) === 'IN' ? 'OUT' : 'IN'); } catch (e) { _swallow(e); } }, lit: () => _s9cT(() => ovhdGet(ov) === 'IN', false) });
  o.push(T(459, 403, 'AP 1', { fs: 3.4 }), T(512, 403, 'AP 2', { fs: 3.4 }));
  o.push(_s9Key(459, 413, 16, 12, 'ap1', 'ON', Object.assign({ fs: 3.6 }, lpb('ap1'))), _s9Key(485.5, 413, 16, 12, 'att', 'ATT', Object.assign({ fs: 3.4 }, loc('att', 'OFF'))), _s9Key(512, 413, 16, 12, 'ap2', 'ON', Object.assign({ fs: 3.6 }, lpb('ap2'))));
  o.push(_s9Brk(451, 482, 426, 'SAS 1', { fs: 3.2 }), _s9Brk(489, 520, 426, 'SAS 2', { fs: 3.2 }));
  [['sas1', 459, 'ON'], ['sas1p', 476, 'PRI'], ['sas2p', 495, 'PRI'], ['sas2', 512, 'ON']].forEach(([k, x, l]) => o.push(_s9Key(x, 440, 15, 11, k, l, Object.assign({ fs: 3.3 }, loc(k)))));
  o.push(_s9Brk(451, 504, 454, 'TRIM', { fs: 3.2 }), T(459, 461, 'YAW', { fs: 3 }), T(477, 461, 'CYCLIC', { fs: 3 }), T(495, 461, 'COLL', { fs: 3 }), T(514, 462, 'RESET', { fs: 3 }));
  [['trY', 459], ['trC', 477], ['trK', 495]].forEach(([k, x]) => o.push(_s9Key(x, 472, 15, 10, k, 'ON', Object.assign({ fs: 3.3 }, loc(k)))));
  o.push(_s9Push(514, 472, 4.5, 'afcsRst', { fill: `url(#s9rd-${_s9P})`, act: () => _s9cToast('AFCS RESET — SAS · 트림 고장 표시 지움') }));
  // OEI TRAIN
  o.push(_s9Pnl(437, 487, 532, 552, { dzIn: 5.5, sc: [[443, 497], [525, 520], [443, 545]] }));
  o.push(T(480, 497, 'OEI TRAIN', { fs: 3.8 }));
  o.push(_s9Tog(480, 508, 'oeiSel', '', { pos: ['#1', 'TRNG IDLE', '#2'], def: 'TRNG IDLE', h: true, txt: false }), T(470, 509.4, '#1', { fs: 3.4, a: 'end' }), T(490, 509.4, '#2', { fs: 3.4, a: 'start' }), _s9Lbl(480, 524, 'TRNG\nIDLE', { fs: 3.2, lh: 3.8 }));
  o.push(_s9Tog(499, 533, 'oeiTrn', '', { pos: ['DUAL TRAIN', 'OFF'], ov: 'trng1', from: v => v === 'TRNG' ? 'DUAL TRAIN' : 'OFF', txt: false,
    set: v => { const t = v === 'DUAL TRAIN' ? 'TRNG' : 'NORM'; ovhdSet('trng1', t); ovhdSet('trng2', t); _s9cToast(t === 'TRNG' ? 'OEI TRAINING — 한쪽 엔진 고장 연습(출력 제한)' : 'OEI TRAINING 끔', t === 'TRNG' ? 'warn' : ''); } }));
  o.push(_s9Lbl(510, 524, 'DUAL\nTRAIN', { fs: 3.2, a: 'start', lh: 3.8 }), T(507, 545, 'OFF', { fs: 3.2, a: 'start' }));
  o.push(_s9Pnl(437, 552, 532, 642, { dzIn: 5.5 }));
  // COURSE · HEADING · WX RADAR · CPI
  o.push(_s9Pnl(532, 355, 667, 393, { dzIn: 5 }));
  [['kCrs', 560, 'COURSE 1', _s9Rot('crs', 1)], ['kHdg', 600, 'HEADING', _s9Rot('hdg', 1)], ['kCrs2', 640, 'COURSE 2', _s9Rot('crs', 1)]].forEach(([k, x, l, act]) => {
    o.push(_s9Knob(x, 378, k, l, { act, black: true, lp: false, ly: 365.5, lfs: 3.2 }, 6.5)); o.push(T(x, 377, 'PUSH', { fs: 1.9, col: '#c9cdd1' }), T(x, 380, x === 600 ? 'SYNC' : 'DIR', { fs: 1.9, col: '#c9cdd1' }));
  });
  o.push(_s9Pnl(532, 393, 667, 440, { dzIn: 5 }));
  ['CR', 'TRB', 'TGT', 'SECT'].forEach((l, i) => o.push(_s9Key(571 + i * 19, 405, 15, 9, 'wx:' + l, l, Object.assign({ fs: 3.2 }, loc('wx:' + l, 'OFF')))));
  o.push(_s9Knob(555, 425, 'wxGain', '', { def: 5, black: true, lp: false }, 4.6), T(555, 434.5, 'GAIN', { fs: 2.8 }), T(547, 420, 'PRE', { fs: 2.2, a: 'end' }));
  o.push(_s9Knob(586, 425, 'wxMode', '', { pos: ['OFF', 'SBY', 'WX', 'GMAP', 'FP', 'TST'], ang: [-115, -70, -25, 25, 70, 115], def: 'OFF', black: true }, 4.6), T(586, 436.5, 'MODE', { fs: 2.8 }));
  o.push(_s9Knob(645, 425, 'wxTilt', '', { def: 5, black: true, lp: false }, 5.2), T(645, 414.5, 'TILT', { fs: 2.8 }), T(633, 425, '0', { fs: 2.6 }), T(656, 421, '+', { fs: 2.8 }), T(656, 431, '−', { fs: 2.8 }));
  o.push(_s9Pnl(532, 440, 667, 474, { dzIn: 5 }), `<rect x="570" y="444" width="62" height="28" rx="1" fill="#2c2f33" stroke="#111"/>`, T(600, 471, 'CPI CONTROLLER', { fs: 2.8 }));
  o.push(`<rect x="543" y="452" width="17" height="15" rx="1.5" fill="#1e7a35" stroke="#0b3a17"/>`, _s9Tog(551.5, 460, 'cpiTx', '', { pos: ['OFF', 'TRANSMIT'], guard: true, gcol: 'rgba(60,200,90,.55)', gedge: '#0b3a17', txt: false }), T(565, 460, 'TRANSMIT', { fs: 2.8, rot: -90 }));
  o.push(T(583, 449, 'TX/TEST', { fs: 2.6 }), _s9Lamp(583, 457.5, 3.4, 'cpi:tx', () => (s92c.cpiTstT || 0) > Date.now() || s92ConGet('cpiTx') === 'TRANSMIT'));
  o.push(T(600, 448, 'TEST/', { fs: 2.6 }), T(600, 451, 'RESET', { fs: 2.6 }), _s9Key(600, 459, 10, 10, 'cpiRst', '', { fill: '#3fd35e', edge: '#0b3a17', act: () => { s92c.cpiTstT = Date.now() + 2500; _s9cSave(); _s9cToast('CPI TEST/RESET — 비컨 정상'); } }));
  o.push(T(619, 448, 'BEACON', { fs: 2.4 }), T(619, 451, 'GONE', { fs: 2.4 }), _s9Lamp(619, 457.5, 3.4, 'cpi:gone', () => s92ConGet('cpiDep') === 'DEPLOY', '#3a8cff'));
  o.push(`<rect x="640" y="452" width="17" height="15" rx="1.5" fill="#a8160e" stroke="#4a0703"/>`, _s9Tog(648.5, 460, 'cpiDep', '', { pos: ['ARM', 'DEPLOY'], def: 'ARM', guard: true, txt: false }), T(637, 460, 'DEPLOY', { fs: 2.8, rot: -90 }));
  _S9C.cpiTx.name = 'CPI TRANSMIT'; _S9C.cpiDep.name = 'CPI DEPLOY';
  o.push(_s9Pnl(532, 474, 667, 512, { dzIn: 5 }), _s9Pnl(532, 512, 667, 642, { dzIn: 5 }), _s9Pnl(302, 505, 437, 642, { dzIn: 5 }));
  o.push(_s9Palm(370, 560, false), _s9Palm(600, 566, true));
  // CARGO HOOK RELEASE(줄무늬 손잡이) · PARKING BRAKE(마름모 손잡이)
  _s9cReg('hookRel', { act: () => { _s9cToast('CARGO HOOK RELEASE — 화물 고리 풀림', 'warn', 2000); try { if (typeof fdrNote === 'function') fdrNote('화물 고리 풀림'); } catch (e) { _swallow(e); } } });
  o.push(`<g data-k="hookRel" class="s9-hit"><path d="M286 222L293 234V278L286 290L279 278V234Z" fill="url(#s9st-${_s9P})" stroke="#111" stroke-width=".6"/><path data-d="hookRel" data-btn="1" d="M286 226L290.5 235V277L286 286L281.5 277V235Z" fill="none"/>` +
    `<rect x="282.5" y="236" width="7" height="40" fill="#1b1d1f"/>` + T(286, 256, 'CARGO HOOK RELEASE', { fs: 2.8, rot: -90 }) + '</g>');
  _s9cReg('pkBrk', { pos: ['SET', 'RELEASE'], ov: 'parkBrake', act: () => { const v = _s9cT(() => ovhdGet('parkBrake'), 'RELEASE') === 'SET' ? 'RELEASE' : 'SET'; _s9cT(() => ovhdSet('parkBrake', v)); _s9cToast(`PARKING BRAKE ${v}`); } });
  o.push(`<g data-k="pkBrk" class="s9-hit"><rect x="676" y="526" width="24" height="76" fill="transparent"/><g data-d="pkBrk"><path d="M688 530L695 542V586L688 598L681 586V542Z" fill="#3a3d41" stroke="#0d0e0f" stroke-width=".8"/>` +
    `<path d="M688 534L692 543V585L688 594L684 585V543Z" fill="#55595e"/>` + T(688, 564, 'PARKING BRAKE', { fs: 3, rot: -90 }) + '</g></g>');
  return o.join('');
}
// FMS 기능 단추 — 쪽 이름만 바꿔 보인다(표시창 첫 줄)
function _s9Cfms(l) { s92c.fmsPg = l; _s9cSave(); _s9cToast(`FMS ${l}`); }
_s9Sheet('S92PD', 110, 76, 850, 638, {
  scLc: [120, 81, 136, 209], scLa: [120, 290, 136, 208], scLv: [120, 498, 136, 209], scRc: [815, 81, 136, 209], scRa: [815, 290, 136, 208], scRv: [815, 498, 136, 209],
  afcsL: [314, 86, 146, 120], npx: [462, 86, 143, 54], chr: [465, 140, 61, 68], hf: [528, 140, 77, 68], afcsR: [607, 86, 146, 120], rtuL: [302, 209, 135, 88], rev: [437, 209, 95, 78], rtuR: [532, 209, 135, 88],
  gear: [683, 228, 82, 94], dcpL: [302, 297, 135, 58], flt: [437, 287, 95, 53], dcpR: [532, 297, 135, 58], fms: [302, 355, 135, 150], afcs: [437, 370, 95, 117],
  oei: [437, 487, 95, 65], knob: [532, 355, 135, 38], wx: [532, 393, 135, 47], cpi: [532, 440, 135, 34], hook: [276, 218, 22, 76], pkb: [674, 524, 28, 80],
}, _s92PdSvg);

// ═══ 사이드 콘솔 한 짝씩(조종석 모드에서 눌러 크게 · 'S92SL' · 'S92SR') ═══
//   실기 사이드 콘솔은 좌석 옆에 길게 누운 판이다 — 앉아서 옆을 내려다본 대로 돌려(왼쪽은 앞이 오른쪽 · 오른쪽은 앞이 왼쪽)
//   글자가 바로 서게 하고, 길이가 길어 두 줄로 나눠 놓는다(앞쪽 두 판 · 뒤쪽 한 판). 스위치 · 값은 S92PD 와 같다
const _S9ROW = {
  L: { f: () => _s9SideL(), rot: 90, x0: 214, x1: 350, t: [[508, -204], [717, -58]] },
  R: { f: () => _s9SideR(), rot: -90, x0: 721, x1: 857, t: [[-71, 867], [-488, 1013]] },
};
function _s9SideRow(S) {
  const R = _S9ROW[S], art = R.f(), id = `s9cl${S}${_s9P}`;
  return [[81, 498], [498, 707]].map(([y1, y2], i) =>
    `<clipPath id="${id}${i}"><rect x="${R.x0}" y="${y1}" width="${R.x1 - R.x0}" height="${y2 - y1}"/></clipPath>` +
    `<g transform="translate(${R.t[i][0]} ${R.t[i][1]}) rotate(${R.rot})" clip-path="url(#${id}${i})">${art}</g>`).join('');
}
_s9Sheet('S92SL', 0, 0, 437, 302, {}, () => _s9SideRow('L')); S9_SHEETS.S92SL.rot = 90;
_s9Sheet('S92SR', 0, 0, 437, 302, {}, () => _s9SideRow('R')); S9_SHEETS.S92SR.rot = -90;
// 그 판을 담는 화면(07a-panels.js applyPanels — EXTRA_WRAPS) · 조종석 팝아웃(15b-ckpit.js CKPIT_POP)
window.EXTRA_WRAPS = Object.assign(window.EXTRA_WRAPS || {}, { s92sl: 's92sl-wrap', s92sr: 's92sr-wrap' });
{ const RP = document.getElementById('right-panel');
  for (const [k, hid] of [['s92sl', 'S92SL'], ['s92sr', 'S92SR']]) if (RP && !document.getElementById(k + '-wrap')) {
    const d = document.createElement('div'); d.id = k + '-wrap'; d.className = 'page-content page-hidden'; d.innerHTML = `<div id="${hid}"></div>`; RP.appendChild(d);
  } }

// ── 바뀌는 곳 그리기 ──
const _s9ElY = { STOP: 517, IDLE: 529, FLY: 564 };
// 필라멘트 일곱 조각(팬더 무전기 60-seg7.js 와 같은 조각 꼴 · 꺼진 조각이 엷게 비친다 · 5° 기울임) — SVG 안에 그린다 · 색은 받는다
function _s9Seg7(x, y, w, h, txt, col) {
  const t = String(txt == null ? '' : txt), U = typeof _seg7Units === 'function' ? _seg7Units(t) : t.length * 16;
  if (typeof SEG7S === 'undefined' || typeof _seg7Of !== 'function') return _s9Txt(x + w / 2, y + h * .72, t, { fs: h * .62, col, w: 'bold' });
  const k = Math.min((h * .8) / 21, (w * .9) / (U + 2)), sk = Math.tan(5 * Math.PI / 180), x0 = x + (w - U * k) / 2, y0 = y + (h - 20 * k) / 2;
  const P = (cx, ax, ay) => `${(x0 + (cx + ax) * k + (20 - ay) * k * sk).toFixed(2)} ${(y0 + ay * k).toFixed(2)}`;
  let cx = 0, off = '', on = '', dot = '';
  for (const ch of t) {
    if (ch === '.' || ch === ':') {
      (ch === '.' ? [18.6] : [6, 14]).forEach(yy => { const [a, b] = P(cx, 1.2, yy).split(' '); dot += `<rect x="${a}" y="${b}" width="${(2.4 * k).toFixed(2)}" height="${(2.4 * k).toFixed(2)}" rx="${(.6 * k).toFixed(2)}"/>`; });
      cx += 7; continue;
    }
    const lit = _seg7Of(ch);
    for (const [q, [[ax, ay], [bx, by]]] of Object.entries(SEG7S)) { const d = `M${P(cx, ax, ay)}L${P(cx, bx, by)}`; if (lit.includes(q)) on += d; else off += d; }
    cx += 16;
  }
  const sw = (2.3 * k).toFixed(2);
  return `<path d="${off}" fill="none" stroke="${col}" stroke-opacity=".08" stroke-width="${sw}" stroke-linecap="round"/>` +
    `<g style="filter:drop-shadow(0 0 ${(1.4 * k).toFixed(2)}px ${col})"><path d="${on}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round"/><g fill="${col}">${dot}</g>` +
    `<path d="${on}" fill="none" stroke="#d6ffdc" stroke-opacity=".4" stroke-width="${(.55 * k).toFixed(2)}" stroke-linecap="round"/></g>` +
    `<text x="${x + w / 2}" y="${y + h / 2}" opacity="0" font-size="1">${t.replace(/[&<>]/g, '')}</text>`;
}
function _s9DispHtml(s, el, L) {
  const x = +el.dataset.x, y = +el.dataset.y, w = +el.dataset.w, h = +el.dataset.h, fs = s.fs || 6;
  if (s.html) return s.html(x, y, w, h, L);
  if (s.seg7) return _s9Seg7(x, y, w, h, L[0], s.seg7) + (s.glass ? _s9Glass(x, y, w, h) : '');
  if (s.at) return L.map((t, i) => { const a = s.at[i] || s.at[s.at.length - 1]; return _s9Txt(a[0], a[1], t, { fs: a[4] || fs, col: a[3] || s.col || S9C.grn, a: a[2] || 'middle', w: 'bold', rot: s.rot }); }).join('');
  if (s.lines) return L.map((t, i) => _s9Txt(x + fs * .55, y + fs * 1.35 + i * fs * 1.28, t, { fs, col: (s.cols && s.cols[i]) || s.col || S9C.grn, a: 'start', w: 'bold' })).join('');
  return L.map((t, i) => _s9Txt(x + w / 2, y + h / 2 + fs * .36 + (i - (L.length - 1) / 2) * fs * 1.1, t, { fs, col: s.col || S9C.grn, w: 'normal' })).join('');
}
// 판 하나를 그리는 곳 — 창 안의 판 + 조종석 안의 작은 그림(s92CkViewHtml · 무늬 이름이 따로)
function s92ConRender(hid, force) {
  const SH = S9_SHEETS[hid], host = document.getElementById(hid); if (!SH) return;
  const p0 = _s9P;
  if (host && host.dataset.built && (force || host.getClientRects().length)) { const r = host.querySelector('.s9-svg'); if (r) _s9RenderRoot(r, _s9Pfx(hid)); }
  document.querySelectorAll(`svg.s9-ckv[data-h="${hid}"]`).forEach(r => { if (force || r.getClientRects().length) _s9RenderRoot(r, r.dataset.p); });
  _s9P = p0;
}
const _s9Pfx = hid => hid === 'S92OV' ? 'o' : hid === 'S92PD' ? 'p' : hid === 'S92SL' ? 'l' : 'r';
function _s9RenderRoot(root, pfx) {
  const now = Date.now(), test = (s92c.lampTestT || 0) > now;
  _s9P = pfx;
  const setA = (el, a, v) => { if (el.getAttribute(a) !== v) el.setAttribute(a, v); };
  root.querySelectorAll('[data-d]').forEach(el => {
    const d = el.dataset.d;
    if (d.endsWith(':lit') || d.endsWith(':leg')) {
      const s = _S9C[d.slice(0, -4)]; if (!s) return;
      if (s.legTxt) { const t = String(_s9cT(s.legTxt, '')); if (el.textContent !== t) el.textContent = t; }
      setA(el, 'fill', test || (s.lit && _s9cT(s.lit, false)) ? '#5dff7e' : '#3d5240'); return;
    }
    if (d === 'dome:lens') { setA(el, 'fill', s92c.dome === 'ON' ? '#fff6d6' : '#d7dadc'); return; }
    if (d === 'raftJ:h') { setA(el, 'transform', s92c.raftJ === 'JETT' ? 'translate(0 -10)' : ''); return; }
    const s = _S9C[d]; if (!s) return;
    if (s.lamp) { setA(el, 'fill', test || _s9cT(s.on, false) ? s.col : (s.off || '#1a1d20')); return; }
    if (s.leg) { setA(el, 'fill', test || _s9cT(s.on, false) ? s.col : s.off); return; }
    if (s.disp) {
      const L = _s9cT(s.text, []) || [], key = L.join('|');
      if (el.dataset.v === key) return; el.dataset.v = key;
      el.innerHTML = _s9DispHtml(s, el, L);
      return;
    }
    if (s.cmp) { setA(el, 'transform', `rotate(${-_s9Hdg()} 535.5 664)`); return; }
    const v = s92ConGet(d);
    if (el.dataset.tog) {
      const art = el.dataset.tog, n = +el.dataset.n, cx = +el.dataset.cx, cy = +el.dataset.cy;
      let html;
      if (art === 'rock') { const on = v === 'ON'; html = `<rect x="${cx - 6}" y="${cy - 12}" width="12" height="24" rx="1.5" fill="url(#s9rd-${_s9P})" stroke="#4a0703" stroke-width=".6"/>` +
        `<rect x="${cx - 6}" y="${on ? cy - 12 : cy}" width="12" height="12" rx="1.5" fill="rgba(0,0,0,.35)"/><line x1="${cx - 6}" y1="${cy}" x2="${cx + 6}" y2="${cy}" stroke="#4a0703" stroke-width=".6"/>`; }
      else if (s.art) html = s.art(v, cx, cy, n);
      else html = _s9TogArt(art, cx, cy, Math.max(0, (s.pos || ['OFF', 'ON']).indexOf(v)), n);
      if (el.dataset.v !== html) { el.dataset.v = html; el.innerHTML = html; }
      return;
    }
    if (el.dataset.rot && s.rot) { setA(el, 'transform', `rotate(${(+s.rot(v) || 0).toFixed(1)} ${el.dataset.cx} ${el.dataset.cy})`); return; }
    if (el.tagName === 'line' && el.dataset.r) {   // 노브 — 숫자는 7시 반(0) … 4시 반(10) · 위치 목록은 ang(없으면 고르게)
      const r = +el.dataset.r, cx = +el.dataset.cx, cy = +el.dataset.cy, i = s.pos ? Math.max(0, s.pos.indexOf(v)) : 0;
      const a = (s.pos ? (s.ang ? s.ang[i] : -120 + 240 * i / Math.max(1, s.pos.length - 1)) : (s.knob ? -135 + 27 * (+v || 0) : 0)) * Math.PI / 180;
      setA(el, 'x2', (cx + r * Math.sin(a)).toFixed(2)); setA(el, 'y2', (cy - r * Math.cos(a)).toFixed(2));
      return;
    }
    if (el.dataset.guard) { const open = (_s9cGuardT[d] || 0) > now, y = +el.dataset.y, h = +el.dataset.h; setA(el, 'height', String(open ? 2.5 : h)); setA(el, 'y', String(open ? y - 2.5 : y)); return; }
    if (el.dataset.rb) { setA(el, 'fill', test || v === 'ON' ? el.dataset.on : el.dataset.off); return; }
    if (el.dataset.btn) { el.classList.toggle('s9-flash', _s9cFlash.k === d && now < _s9cFlash.until); return; }
    if (/^ecl\d$/.test(d)) {
      const x = +el.dataset.x, hx = +el.dataset.hx, y = _s9ElY[v] || _s9ElY.FLY;
      const h = `<rect x="${x - 2.4}" y="${y - 4}" width="4.8" height="${y - 4 < 570 ? 570 - y + 4 : 2}" fill="#5b6066"/><path d="M${x - 2.6} ${y + 1}V${y + 37}H${x + 2.6}V${y + 1}Z" fill="#202224" stroke="#0a0b0c" stroke-width=".5"/>` +
        `<rect x="${x + hx - 14}" y="${y + 37}" width="28" height="26" rx="2" fill="url(#s9hd-${_s9P})" stroke="#5d6267" stroke-width=".7"/><rect x="${x + hx - 14}" y="${y + 37}" width="28" height="5" fill="rgba(0,0,0,.12)"/>` +
        `<rect x="${x - 3.6}" y="${y - 3}" width="7.2" height="6" rx="1" fill="#c9cdd1" stroke="#444" stroke-width=".4"/>`;
      if (el.dataset.v !== h) { el.dataset.v = h; el.innerHTML = h; } return;
    }
    if (d === 'rbPsi') { const p = s92ConGet('rotBrk') === 'ON' ? 680 : 0; setA(el, 'transform', `rotate(${-135 + p * .27} 915 334)`); return; }
    if (d === 'rotBrk') { setA(el, 'transform', v === 'ON' ? 'translate(0 12)' : ''); return; }
    if (d === 'gear') { setA(el, 'transform', v === 'UP' ? '' : 'translate(0 19)'); return; }
    if (d === 'pkBrk') { setA(el, 'transform', v === 'SET' ? 'translate(0 5)' : ''); return; }
  });
  root.querySelectorAll('[data-dim]').forEach(el => setA(el, 'fill-opacity', (1 - s92LtFactor(el.dataset.dim)).toFixed(2)));
  root.classList.toggle('s9-test', test);
}
function s92ConRenderAll(force) { Object.keys(S9_SHEETS).forEach(h => s92ConRender(h, force)); }

// ── 확대(판 하나를 창 가득) ──
function _s9Svg(hid) { const h = document.getElementById(hid); return h && h.querySelector('.s9-svg'); }
function _s9VbSet(SH, v) { SH.zm.vb = v; const r = _s9Svg(SH.hid); if (r) r.setAttribute('viewBox', v.map(n => +n.toFixed(2)).join(' ')); }
function _s9VbTo(SH, t, ms = 240) {
  const Z = SH.zm; cancelAnimationFrame(Z.raf);
  const f = Z.vb.slice(), t0 = performance.now(), tok = ++Z.tok;
  if (ms <= 0 || document.hidden) { _s9VbSet(SH, t); return; }
  const step = now => { if (tok !== Z.tok) return; const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3); _s9VbSet(SH, f.map((v, i) => v + (t[i] - v) * e)); if (k < 1) Z.raf = requestAnimationFrame(step); };
  setTimeout(() => { if (tok === Z.tok) _s9VbSet(SH, t); }, ms + 150);
  Z.raf = requestAnimationFrame(step);
}
function s92ConZoom(hid, sec, ms, rect) {
  const SH = S9_SHEETS[hid], host = document.getElementById(hid), r = _s9Svg(hid); if (!SH || !host || !r) return;
  SH.zm.reg = !!rect;                // 조종석에서 고른 콘솔 자리(판 여럿) — 스위치는 바로 누르고 빈 곳은 그 판을 확대
  if (!rect && (!sec || !SH.secs[sec])) { SH.zm.cur = null; host.classList.remove('s9-zoom'); _s9VbTo(SH, [SH.x0, SH.y0, SH.W, SH.H], ms); return; }
  let [x, y, w, h] = rect || SH.secs[sec]; const pad = 5; x -= pad; y -= pad; w += 2 * pad; h += 2 * pad;
  const b = r.getBoundingClientRect(), ar = b.width > 0 && b.height > 0 ? b.width / b.height : SH.W / SH.H;
  if (w / h < ar) { const nw = h * ar; x -= (nw - w) / 2; w = nw; } else { const nh = w / ar; y -= (nh - h) / 2; h = nh; }
  // 판 밖(빈 곳)이 보이지 않게 판 안으로 민다 — 창 비율 때문에 늘어난 쪽은 판의 이웃 장비로 채운다(판보다 크면 가운데)
  const inb = (v, n, a, A) => (n >= A ? a + (A - n) / 2 : Math.max(a, Math.min(a + A - n, v)));
  x = inb(x, w, SH.x0, SH.W); y = inb(y, h, SH.y0, SH.H);
  SH.zm.cur = sec; host.classList.add('s9-zoom'); _s9VbTo(SH, [x, y, w, h], ms);
}
function s92ConZoomed(hid) { const SH = S9_SHEETS[hid]; return SH ? SH.zm.cur : null; }
function _s9SecAt(SH, cx, cy) {
  const r = _s9Svg(SH.hid); if (!r) return null;
  const b = r.getBoundingClientRect(), [vx, vy, vw, vh] = SH.zm.vb, k = Math.min(b.width / vw, b.height / vh); if (!(k > 0)) return null;
  const px = vx + (cx - b.left - (b.width - vw * k) / 2) / k, py = vy + (cy - b.top - (b.height - vh * k) / 2) / k;
  for (const [s, [x, y, w, h]] of Object.entries(SH.secs)) if (px >= x && px <= x + w && py >= y && py <= y + h) return s;
  return null;
}
function _s9Down(SH, e) {
  if (e.target.closest && e.target.closest('.s9-back')) return;
  const g = e.target.closest && e.target.closest('.s9-svg [data-k]');
  const sec = _s9SecAt(SH, e.clientX, e.clientY), touch = !!e.pointerType && e.pointerType !== 'mouse';
  // 확대 — 손가락은 처음 누름이 확대 · 마우스는 빈 곳을 누르면 확대(스위치는 바로)
  if (SH.zm.reg) { if (!g) { if (sec) { e.preventDefault(); e.stopPropagation(); s92ConZoom(SH.hid, sec); } return; } }
  else if (!SH.zm.cur) { if (sec && (touch || !g)) { e.preventDefault(); e.stopPropagation(); s92ConZoom(SH.hid, sec); return; } }
  else if (sec !== SH.zm.cur && !(g && !sec)) { e.preventDefault(); e.stopPropagation(); s92ConZoom(SH.hid, sec || null); return; }
  if (!g) return;
  e.preventDefault(); e.stopPropagation();
  let side = 1;
  const b = g.getBoundingClientRect(), L = e.clientX < b.left + b.width / 2 ? -1 : 1, U = e.clientY < b.top + b.height / 2 ? -1 : 1;
  // 돌려 놓은 판(사이드 콘솔 한 짝 · SH.rot) — 그림의 가로 토글이 세로로, 세로 토글이 가로로 보인다(움직이는 쪽을 보이는 대로)
  const tg = g.dataset.tg, rot = SH.rot || 0;
  if (g.dataset.knob) side = L;
  else if (tg === 'h') side = rot === 90 ? U : rot === -90 ? -U : L;
  else if (tg === 'v') side = rot === 90 ? -L : rot === -90 ? L : U;
  s92ConAct(g.dataset.k, side);
  // 누르고 있는 동안 — spec.rep(ms 마다 되풀이 · 0.45초 뒤부터) · spec.up(놓을 때 할 일 — NPX SQ)
  const sp = _S9C[g.dataset.k];
  if (sp && (sp.rep || sp.up)) {
    const k = g.dataset.k; let t0 = 0, rep = 0;
    if (sp.rep) t0 = setTimeout(() => { rep = setInterval(() => s92ConAct(k, side), sp.rep); }, 450);
    const stop = () => { clearTimeout(t0); clearInterval(rep); ['pointerup', 'pointercancel', 'blur'].forEach(ev => window.removeEventListener(ev, stop));
      if (sp.up) { try { sp.up(); } catch (er) { _swallow(er); } s92ConRenderAll(true); } };
    ['pointerup', 'pointercancel', 'blur'].forEach(ev => window.addEventListener(ev, stop));
  }
}
function s92ConBuild() {
  Object.values(S9_SHEETS).forEach(SH => {
    const host = document.getElementById(SH.hid);
    if (!host || host.dataset.built) return;
    host.dataset.built = '1'; host.classList.add('s9-host');
    _s9P = _s9Pfx(SH.hid);
    host.innerHTML = `<svg class="s9-svg" viewBox="${SH.x0} ${SH.y0} ${SH.W} ${SH.H}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">` +
      _s9cDefs() + `<rect x="${SH.x0}" y="${SH.y0}" width="${SH.W}" height="${SH.H}" fill="${S9C.bg}"/>` + SH.svg() + _s9DimRects(SH.hid) + '</svg>' +
      '<button type="button" class="s9-back" title="전체 콘솔로 돌아가기(Esc)">◀ 전체 콘솔</button>';
    _s9cSave();
    host.addEventListener('pointerdown', e => _s9Down(SH, e));
    host.querySelector('.s9-back').addEventListener('click', e => { e.stopPropagation(); s92ConZoom(SH.hid, null); });
    SH.zm.cur = null; SH.zm.vb = [SH.x0, SH.y0, SH.W, SH.H];
    s92ConRender(SH.hid, true);
  });
}
function s92ConReset() {
  Object.keys(s92c).forEach(k => delete s92c[k]);
  Object.entries(_S9C).forEach(([k, s]) => { if (!s.ov && !s.get && !s.act && !s.disp && !s.lamp && !s.leg && !s.cmp) s92c[k] = _s9cDef(s); });
  s92c.txL = 'COM1'; s92c.txR = 'COM2'; s92c.pbs = 'LNDG'; s92c.adfL = s92c.adfR = '214.0';
  _s9cSave(); s92ConRenderAll(true);
}
try { appRegister({ s92ConZoom, s92ConReset }); } catch (e) { _swallow(e); }
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; Object.values(S9_SHEETS).forEach(SH => { const r = _s9Svg(SH.hid); if (SH.zm.cur && r && r.getClientRects().length) s92ConZoom(SH.hid, null); }); });
// RESET 단추(콘솔 창 아래) — S-92 판의 제 스위치도 처음으로
['ovhd-reset', 'lcon-reset'].forEach(id => { const rs = document.getElementById(id); if (rs && !rs.dataset.s9) { rs.dataset.s9 = '1'; rs.addEventListener('click', () => s92ConReset()); } });
s92ConBuild();
setInterval(() => { try { s92ConBuild(); s92ConRenderAll(); } catch (e) { _swallow(e); } }, 400);

// ═══ 조종석(칵핏 모드 · 15b-ckpit.js) 안의 콘솔 — 실기 자리에 판 그림을 비춘다 ═══
//   오버헤드(앞유리 위 가운데) · 센터 페디스털(계기판 아래 가운데) · 왼쪽 · 오른쪽 사이드 콘솔(좌석 옆 아래)
//   그림은 같은 판 SVG(무늬 이름만 따로) · 바뀌는 곳은 s92ConRender 가 함께 그린다(스위치를 움직이면 여기도 움직인다)
//   누르면 그 콘솔을 크게 띄워(팝아웃) 조작한다 — 페디스털은 판 가운데로 확대 · 사이드 콘솔은 한 짝짜리 판('S92SL' · 'S92SR')
const S92_CKV = {
  ov: { hid: 'S92OV', pop: 'ovhd', vb: [108, 60, 852, 655], name: 'OVERHEAD CONSOLE' },
  ped: { hid: 'S92PD', pop: 'lcon', vb: [268, 80, 536, 566], name: 'CENTER PEDESTAL', zoom: true },
  sL: { hid: 'S92PD', pop: 's92sl', vb: [22, 77, 144, 634], name: 'LH SIDE CONSOLE' },
  sR: { hid: 'S92PD', pop: 's92sr', vb: [905, 77, 144, 634], name: 'RH SIDE CONSOLE' },
};
function s92CkViewHtml(k, style) {
  const V = S92_CKV[k], SH = V && S9_SHEETS[V.hid]; if (!SH) return '';
  const p0 = _s9P; _s9P = 'v' + k;
  const svg = `<svg class="s9-svg s9-ckv" data-h="${V.hid}" data-p="${_s9P}" viewBox="${V.vb.join(' ')}" preserveAspectRatio="xMidYMin meet" xmlns="http://www.w3.org/2000/svg">` +
    _s9cDefs() + SH.svg() + _s9DimRects(SH.hid) + '</svg>';
  _s9P = p0;
  return `<div class="ck-con s9-ckc" id="ck-s9-${k}" data-act="ckS92Open" data-arg='["${k}"]' title="${V.name} — 눌러 크게(조작)" style="${style}">${svg}</div>`;
}
function s92CkOpen(k) {
  const V = S92_CKV[k]; if (!V) return;
  try { if (typeof ckConPop === 'undefined' || ckConPop !== V.pop) toggleConsolePop(V.pop); } catch (e) { _swallow(e); }
  try { if (typeof CKPIT_POP !== 'undefined') { const t = document.getElementById('ck-pop-title'); if (t) t.textContent = V.name; } } catch (e) { _swallow(e); }
  if (!S9_SHEETS[V.hid] || V.pop === 's92sl' || V.pop === 's92sr') return;
  const go = () => { try { s92ConBuild(); s92ConZoom(V.hid, null, 0, V.zoom ? V.vb : null); s92ConRender(V.hid, true); } catch (e) { _swallow(e); } };
  setTimeout(go, 60); setTimeout(go, 320);
}
// 조종석 팝아웃 이름 · 비율 — 판 비율대로(오버헤드 · 하부 판은 가로로 길다)
try {
  if (typeof CKPIT_POP !== 'undefined') Object.assign(CKPIT_POP, { s92sl: 'LH SIDE CONSOLE', s92sr: 'RH SIDE CONSOLE' });
  if (typeof CKPIT_POP_AR !== 'undefined') Object.assign(CKPIT_POP_AR, { ovhd: 1724 / 1330, lcon: 1720 / 1296, s92sl: 437 / 302, s92sr: 437 / 302 });
} catch (e) { _swallow(e); }
