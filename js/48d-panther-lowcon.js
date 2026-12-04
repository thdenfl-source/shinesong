'use strict';
// AS565MB 팬더 — 하부 콘솔 실기 배치(사진) · 그림은 SVG 한 장(980×1400) · 48a-panther-con.js 의 #panrad 안에 얹는다
// ══════════════════════════════════════════════════════
// 사진 그대로 세 줄
//   왼쪽  : DOPPLER · FreeFlight GPS 2101 · AFCS(LANE 1 · 2 / SAS) · COM(CTL-22) | NAV(CTL-32) · COPILOT 오디오 · ARC-210 · V/UHF ATTEN · HF
//   가운데: AFCS MASTER · ADF(CTL-62) · ATC(CTL-92) · PILOT 오디오(세로) · EMERG FLOAT · HOOK 레버 · ARMED/OPEN
//   오른쪽: AFCS 커플러(H.HT · CR.HT …) · 빈 상자 · (사진 밖 장비) · BREAKER PANEL 5α   (그 앞의 컬렉티브는 CONTROL 창 48b 에 있다)
// 사진에 없는 FUEL 3Q · ELT 는 컬렉티브에 가린 자리에 작은 판으로, W&B 는 사진의 빈 상자 자리에 둔다(예전 목록 화면은 없앴다).
// 값은 있던 것을 그대로 읽고 쓴다(panr · pans · arc · CDU 무전기 · AFCS 모드) — 여기서 새로 갖는 것은 plc(노브 · 스위치 자리)뿐.
// 사진에서 글자를 읽지 못한 것은 LC_GUESS 에 모아 두었다(실기 확인 뒤 여기만 고친다).
// 조작: 노브 왼쪽 − · 오른쪽 + · 휠(두 겹 노브는 바깥 고리/안 원판) · 토글은 레버 위/아래 · 덮개는 한 번 열고 누른다
// 확대: 손가락으로 기기(판)를 누르면 그 판이 창에 꽉 차게 커진다 — 커진 채로 조작 · '◀ 전체'(또는 Esc · 판 밖 누르기)로 돌아온다.
//       마우스는 컨트롤을 곧바로 누르고, 판의 빈 곳을 누르면 커진다.
// ══════════════════════════════════════════════════════
const PLC_ON = typeof PAN_ON !== 'undefined' && PAN_ON;
const PLC_KEY = 'panlowcon';
try { localStorage.removeItem('panlowconView'); } catch (e) { _swallow(e); }   // 예전 '목록 ⇄ 실기 배치' 고름(없앴다)
const LC_W = 980, LC_H = 1600;   // 맨 아래 줄 — DIRECT GYRO 1·2 · PARKING(사진)
// 사진 해상도로 또렷이 읽히지 않는 글자
const LC_GUESS = { audVor: 'VOR/ILS', sasUp: 'ATT', hook: 'HOOK', hookLeg: ['ARMED', 'OPEN'], spareSw: '', cdvL: '', norm: 'NORM', placard: 'USING GPS FOR INSTRUMENT APPROACHES ARE PROHIBITED' };
const plc = {
  master: 'PIL', turb: 'NORM', spare: 'OFF', atten: 'AUTO', atc2: 0, fltMode: 'OFF', cpl: { coll: true, cycl: true }, fdx: { coll: false, cycl: false }, hook: 'L', hookArm: false, gyro: { m2: 'MG', e2: 0 }, leftLt: 'PIL', nwLock: false,
  hf: { cur: 1, vol: 6, sql: 4, pwr: 2 }, adf: { tone: false },
  // Collins CTL 기억 채널 10개(XFR/MEM 스위치를 아래로 — 예비 줄에 차례로) · STO 로 예비 주파수를 그 채널에 넣는다
  mem: { com: [118.85, 124.6, 121.5, 123.45, 126.2, 118.1, 119.1, 120.1, 122.8, 129.05], nav: [113.6, 110.5, 108.1, 109.9, 110.3, 115.5, 116.1, 112.8, 114.4, 117.2],
         adf: [338, 375, 220, 279, 305, 350, 400, 415, 500, 1000] },
  memI: { com: -1, nav: -1, adf: -1 },
  aud: { cop: _plcAud('COM1'), pil: _plcAud('COM1') },
};
function _plcAud(mic) { return { mic, sel: 'N', vol: { ics: 7, vhf: 7, spare: 0, hf: 5, uhf: 7 }, lis: { sp: false, adf: false, vor: true, dme: false } }; }
try {
  const v = JSON.parse(localStorage.getItem(PLC_KEY) || 'null');
  const merge = (o, n) => { for (const k of Object.keys(o)) if (n && n[k] !== undefined && typeof n[k] === typeof o[k]) { if (o[k] && typeof o[k] === 'object') merge(o[k], n[k]); else o[k] = n[k]; } };
  if (v) merge(plc, v);
} catch (e) { _swallow(e); }
// EMERG FLOAT 스위치 자리(OFF · AUTO · MAN) — 예전 저장은 '무장 아니면 OFF'
if (!PLC_FLT_OK(plc.fltMode) || (typeof panr !== 'undefined' && panr.float !== 'ARMED' && plc.fltMode === 'MAN')) plc.fltMode = 'OFF';
function PLC_FLT_OK(m) { return ['OFF', 'AUTO', 'MAN'].includes(m); }
function _plcSave() { try { localStorage.setItem(PLC_KEY, JSON.stringify(plc)); } catch (e) { _swallow(e); } }
const _plcTry = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch (e) { return d; } };
const _plcToast = (m, k = '', ms = 1800) => { try { uiToast(m, k, ms); } catch (e) { _swallow(e); } };
const _plcCl = (v, a, b) => Math.max(a, Math.min(b, v));
const _plcBrk = n => _plcTry(() => typeof panBrkOn !== 'function' || panBrkOn(n), true);
const _plcPwr = () => _plcTry(() => typeof pwrDc !== 'function' || pwrDc(), true);
// AFCS 판이 쓰는 스위치(흰수리 AFCAU ⑯ 와 같은 이름) — 팬더는 흰수리 하부 콘솔을 등록하지 않으므로 여기서 이름만 등록한다(그림 없음)
//   ap1 · ap2 = LANE 1 · 2 · tfCyc = SAS · atPitch/atRoll/atYaw = PITCH · ROLL · YAW 트림 → 23-afcs.js afcsAxes · 14-simmode.js aseAutoTrim 이 읽는다
const PLC_OV = ['ap1', 'ap2', 'tfCyc', 'atPitch', 'atRoll', 'atYaw'];
if (PLC_ON) { try { if (typeof _ovhdAddPlates === 'function' && ovhdGet('ap1') === undefined) { _ovhdAddPlates([{ items: PLC_OV.map(id => ({ t: 'lpb', id })) }]); PLC_OV.forEach(id => { ovhdState[id] = 'OUT'; }); } } catch (e) { _swallow(e); } }   // 흰수리에서 저장된 자리를 이어 받지 않는다(모두 ON 으로 시작)
// 공항에서 새로 시작(09a-start.js)하면 흰수리는 AUTO TRIM 을 끄지만 팬더는 종전대로 켜 둔다(HOVER FOLLOW 가 달라지지 않게)
if (PLC_ON && typeof startStateApply === 'function') { const f0 = startStateApply; startStateApply = function () { const r = f0.apply(this, arguments); try { ['atPitch', 'atRoll', 'atYaw'].forEach(id => ovhdSet(id, 'OUT')); } catch (e) { _swallow(e); } return r; }; }
const _plcOv = id => _plcTry(() => ovhdGet(id), 'OUT') === 'IN';
const _plcOvFlip = id => { try { ovhdSet(id, _plcOv(id) ? 'OUT' : 'IN'); } catch (e) { _swallow(e); } };

// ── 그림 조각 ──
const _lcT = (x, y, s, t, o = {}) => `<text class="lt ${o.c || ''}" x="${x}" y="${y}" font-size="${s}" text-anchor="${o.a || 'middle'}"${o.r ? ` transform="rotate(${o.r} ${x} ${y})"` : ''}${o.ls != null ? ` letter-spacing="${o.ls}"` : ''}${o.w ? ` textLength="${o.w}" lengthAdjust="spacingAndGlyphs"` : ''}>${t}</text>`;
const _lcScrew = (x, y, r = 8, a = 20) => `<g transform="translate(${x} ${y})"><circle r="${r + 1.6}" fill="#0a0a0b"/><circle r="${r}" fill="url(#lc-screw)"/><path d="M${-r * 0.72} 0H${r * 0.72}" stroke="#1b1b1c" stroke-width="${r * 0.3}" transform="rotate(${a})"/></g>`;
// 흰 마개 나사(오디오 판)
const _lcCap = (x, y) => `<g transform="translate(${x} ${y})"><ellipse cy="2" rx="14" ry="13" fill="#000" opacity=".5"/><circle r="12.5" fill="url(#lc-white)"/><path d="M-7 0H7" stroke="#b7b2b3" stroke-width="2.4"/></g>`;
const _lcPlate = (x, y, w, h, body, o = {}) => `<g class="lc-pl" transform="translate(${x} ${y})"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="${o.rx || 4}" fill="url(#${o.blk ? 'lc-blk' : 'lc-gry'})" stroke="#060607" stroke-width="2"/>` +
  `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="${o.rx || 4}" fill="url(#lc-grain)"/><path d="M4 2.8H${w - 4}" stroke="#fff" stroke-opacity="${o.blk ? 0.13 : 0.24}" stroke-width="1.2"/><path d="M4 ${h - 2.6}H${w - 4}" stroke="#000" stroke-opacity=".55" stroke-width="1.6"/>` +
  (o.scr === false ? '' : (o.scr || [[15, 16], [15, h - 16], [w - 15, 16], [w - 15, h - 16]]).map(([sx, sy], i) => _lcScrew(sx, sy, o.sr || 8, 25 + i * 37)).join('')) + body + '</g>';
// 움켜 돌리는 조각 — data-lr 은 그리기 때 돌린다
const _lcKnurl = (r, n = 30, c = '#0b0b0c') => `<circle r="${r}" fill="none" stroke="${c}" stroke-width="5" stroke-dasharray="${(2 * Math.PI * r / n * 0.5).toFixed(2)}"/>`;
const _lcHit = (id, kind, x, y, body, o = {}) => `<g class="lc-c" data-lc="${id}" data-lk="${kind}"${o.in ? ` data-lin="${o.in}"` : ''}${o.rot ? ` data-lrot="${o.rot}"` : ''} transform="translate(${x} ${y})"><title>${o.t || ''}</title>${body}</g>`;
// 두 겹 노브(Collins CTL · GPS MENU)
const _lcConc = (id, x, y, R, t, blk) => _lcHit(id, 'k', x, y, `<ellipse cx="2" cy="6" rx="${R + 3}" ry="${R + 2}" fill="#000" opacity=".5"/><circle r="${R}" fill="url(#${blk ? 'lc-kblk' : 'lc-kgry'})"/>${_lcKnurl(R - 2.5, 40, blk ? '#000' : '#3a393b')}` +
  `<circle r="${R * 0.64}" cy="-1" fill="${blk ? '#0c0c0d' : '#6d6a6c'}" stroke="#e9e6e6" stroke-width="2.2"/><circle r="${R * 0.52}" cy="-3" fill="url(#${blk ? 'lc-kblk' : 'lc-kgry'})"/><circle r="${R * 0.34}" cy="-4" fill="url(#lc-cup)" stroke="${blk ? '#8d8a88' : '#d8d4d4'}" stroke-width="1.6"/>`, { in: 0.6, t });
// 작은 회전 선택 노브(Collins 왼쪽)
const _lcSel = (id, x, y, R, t, blk) => _lcHit(id, 'k', x, y, `<ellipse cx="1" cy="4" rx="${R + 3}" ry="${R + 2}" fill="#000" opacity=".45"/><circle r="${R}" fill="url(#${blk ? 'lc-kblk' : 'lc-kgry'})"/>${_lcKnurl(R - 2, 26, blk ? '#000' : '#403f41')}<g data-lr="${id}"><circle r="${R * 0.62}" fill="url(#lc-cup)" stroke="#dcd8d7" stroke-width="1.8"/><path d="M0 ${-R * 0.5}V${-R * 0.98}" stroke="#fff" stroke-width="2.6"/></g>`, { t });
// 흰 머리 음량 노브(누르면 송신 선택)
const _lcVol = (id, x, y, t, rot) => _lcHit(id, 'v', x, y, `<circle r="23" fill="#000" fill-opacity="0" stroke="#c9c5c5" stroke-opacity=".55" stroke-width="1.4" stroke-dasharray="90 60" stroke-dashoffset="-52"/><ellipse cx="1" cy="5" rx="20" ry="19" fill="#000" opacity=".5"/><circle r="18" fill="url(#lc-kblk)"/>${_lcKnurl(16, 24)}<g data-lr="${id}"><path d="M0 -13V-18.5" stroke="#fff" stroke-width="3"/></g><circle class="lc-vcap" r="11.5" cy="-1.5" fill="url(#lc-white)"/>`, { in: 0.5, t, rot });
// 검은 당김 노브(듣기)
const _lcPull = (id, x, y, t, rot) => _lcHit(id, 'b', x, y, `<ellipse cx="1" cy="6" rx="17" ry="16" fill="#000" opacity=".55"/><circle r="15.5" fill="#0c0c0d" stroke="#303033" stroke-width="1.5"/><g class="lc-pullh"><circle r="12.5" fill="url(#lc-kblk)" stroke="#4a4a4e" stroke-width="1"/><ellipse cx="-3" cy="-5" rx="5" ry="3" fill="#fff" opacity=".35"/><path d="M0 -4V-11" stroke="#fff" stroke-width="2.4"/></g>`, { t, rot });
// 토글 — 위(up) · 가운데(mid) · 아래(dn)
const _lcTog = (id, x, y, t, o = {}) => _lcHit(id, o.mom ? 'tm' : 't', x, y, `<rect x="-20" y="-30" width="40" height="60" fill="#000" fill-opacity="0"/><circle r="13" fill="#1a1a1b" stroke="#aaa6a6" stroke-width="1.6"/><circle r="8" fill="url(#lc-screw)"/>` +
  `<g class="lv up"><path d="M-4 2L-6 -19Q0 -26 6 -19L4 2Z" fill="url(#lc-lev)" stroke="#111" stroke-width=".8"/></g><g class="lv mid"><circle r="7.5" cy="-1" fill="url(#lc-lev)" stroke="#111" stroke-width=".8"/></g><g class="lv dn"><path d="M-4 -2L-6 19Q0 26 6 19L4 -2Z" fill="url(#lc-lev)" stroke="#111" stroke-width=".8"/></g>`, { t, rot: o.rot });
const _lcBtn = (id, x, y, w, h, t, body = '', cls = '') => _lcHit(id, 'b', x, y, `<rect class="lc-btn ${cls}" x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="3"/>${body}`, { t });
const _lcDot = (id, x, y, t) => _lcHit(id, 'b', x, y, `<rect x="-11" y="-12" width="22" height="24" fill="#000" fill-opacity="0"/><rect x="-6" y="-7" width="12" height="14" rx="2" fill="url(#lc-white)" stroke="#111" stroke-width="1"/>`, { t });
const _lcLamp = (id, x, y, r = 9) => `<g transform="translate(${x} ${y})"><circle r="${r + 4}" fill="#18181a" stroke="#000"/><circle r="${r}" class="lc-lamp" data-ll="${id}"/><path d="M0 ${-r * 0.7}V${r * 0.7}" stroke="#6a4300" stroke-width="1.2" opacity=".5"/></g>`;
// 글자창 — x · y 는 왼쪽 밑 · data-ld 에 글을 넣는다
const _lcD = (id, x, y, s, cls = '', a = 'start') => `<text class="ld ${cls}" data-ld="${id}" x="${x}" y="${y}" font-size="${s}" text-anchor="${a}" xml:space="preserve"></text>`;
// 일곱 조각 숫자(Collins CTL 주황 숫자) — data-l7 자리에 길(path)을 넣는다
const _LC7 = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', A: 'abcefg', F: 'aefg', L: 'def', b: 'cdefg', t: 'defg', n: 'ceg', o: 'cdeg', P: 'abefg', d: 'bcdeg', E: 'adefg', C: 'adef', H: 'bcefg', U: 'bcdef', r: 'eg', S: 'afgcd', '-': 'g', '_': 'd', ' ': '' };
const _LC7S = { a: 'M2 0H10', b: 'M11 1V9', c: 'M11 11V19', d: 'M2 20H10', e: 'M1 11V19', f: 'M1 1V9', g: 'M2 10H10' };
function _lc7(txt) {
  let x = 0, d = '';
  for (const ch of String(txt)) {
    if (ch === '.') { d += `<rect x="${x - 2.6}" y="19" width="2.6" height="2.6" class="l7dot"/>`; x += 2; continue; }
    const on = _LC7[ch] === undefined ? '' : _LC7[ch];
    const P = on.split('').map(k => _LC7S[k]).join('');
    d += `<g transform="translate(${x} 0)"><path d="${Object.values(_LC7S).join('')}" class="l7off"/>${P ? `<path d="${P}" class="l7on"/>` : ''}</g>`; x += 16;
  }
  return d;
}
// 숫자 글자창(필라멘트 일곱 조각 — 무전기 주파수와 같은 주황) — 일곱 조각으로 그릴 수 없는 글이면 같은 자리에 주황 글자로(글자는 늘 들어 있다 — 조각일 때는 감춘다)
//   x · y 는 글자창 _lcD 와 같다(y 는 밑줄) · 숫자 높이 = s × 0.78
const _lcD7 = (id, x, y, s, a = 'start') => { const k = s * 0.78 / 20;
  return `<g class="ld7" data-ld7="${id}" data-a="${a}" transform="translate(${x} ${(y - 20 * k).toFixed(2)}) scale(${k.toFixed(4)})"></g>` + _lcD(id, x, y, s, 'fil', a); };
// 커서(<tspan class="cur">) 가 섞인 글 → [글자, 커서?] 들
function _lc7Parts(t) {
  const out = []; String(t).split(/(<tspan class="cur">[^<]*<\/tspan>)/).forEach(p => {
    const m = /^<tspan class="cur">([^<]*)<\/tspan>$/.exec(p);
    for (const ch of (m ? m[1] : p)) out.push([ch, !!m]);
  });
  return out;
}
// 일곱 조각으로 그릴 수 있나(숫자 · 점 · 아는 글자만)
const _lc7Ok = t => _lc7Parts(t).every(([c]) => c === '.' || _LC7[c] !== undefined);
// 글자창 안에 그릴 일곱 조각(정렬 a) — 커서 자리는 노랑(l7cur)
function _lc7Txt(t, a) {
  const P = _lc7Parts(t); let u = 0; P.forEach(([c]) => { u += c === '.' ? 2 : 16; });
  const w = Math.max(0, u - 4), dx = a === 'end' ? -w : a === 'middle' ? -w / 2 : 0;
  let x = 0, d = '';
  P.forEach(([c, cur]) => {
    if (c === '.') { d += `<rect x="${x - 2.6}" y="19" width="2.6" height="2.6" class="l7dot${cur ? ' l7cur' : ''}"/>`; x += 2; return; }
    d += `<g transform="translate(${x} 0)"${cur ? ' class="l7cur"' : ''}>${_lc7(c)}</g>`; x += 16;
  });
  return `<g transform="translate(${dx} 0) skewX(-5)">${d}</g>`;
}
const _lc7At = (id, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k}) skewX(-5)" data-l7="${id}"></g>`;

// ── 왼쪽 줄 ──
function _lcDoppler(x, y) {
  const w = 400, h = 88;
  return _lcPlate(x, y, w, h,
    _lcT(200, 17, 12, 'DOPPLER') +
    `<ellipse cx="82" cy="48" rx="31" ry="26" class="lc-ln"/>` + _lcTog('dopPwr', 82, 48, 'DOPPLER ON · OFF · SIL') + _lcT(108, 20, 9, 'ON') + _lcT(38, 51, 9, 'OFF') + _lcT(82, 84, 9, 'SIL') +
    `<rect x="118" y="24" width="62" height="48" class="lc-ln"/>` + _lcBtn('dopSea', 149, 45, 50, 34, 'SEA / LAND', '<text class="lt cap" data-lcap="sea" y="-3" font-size="11" text-anchor="middle">SEA</text><text class="lt cap" data-lcap="land" y="12" font-size="11" text-anchor="middle">LAND</text>', 'blk') + '<rect x="130" y="64" width="38" height="4" rx="2" style="fill:color-mix(in srgb, #d9d5d4 var(--lc-k, 100%), #000)"/>' +
    `<circle cx="200" cy="47" r="17" class="lc-ln"/>` + _lcSel('dopCal', 200, 47, 11, 'C.SEA — 잔잔한 바다 보정', true) + _lcT(200, 78, 9, 'C.SEA') +
    `<rect x="220" y="24" width="62" height="48" class="lc-ln"/><rect x="226" y="28" width="50" height="34" fill="#050506"/><text class="lt cap" data-lcap="dopmem" x="251" y="49" font-size="11" text-anchor="middle">MEM</text><rect x="232" y="64" width="38" height="4" rx="2" style="fill:color-mix(in srgb, #d9d5d4 var(--lc-k, 100%), #000)"/>` +
    `<ellipse cx="324" cy="48" rx="33" ry="26" class="lc-ln"/>` + _lcTog('dopTest', 324, 48, 'TEST — FLIGHT · OFF · GROUND') + _lcT(355, 22, 9, 'F') + _lcT(324, 84, 9, 'GROUND'),
    { blk: true, sr: 7, scr: [[17, 24], [17, 66], [383, 24], [383, 66]] });
}
function _lcGps(x, y) {
  const w = 400, h = 206, K = ['NAV', 'WPT', 'NRST', 'DTO', 'FPL', 'CALC', 'AUX', 'MSG'];
  return _lcPlate(x, y, w, h,
    '<text class="lt" x="44" y="21" font-size="13" font-style="italic" font-weight="700">FreeFlight</text>' +
    `<path d="M30 62L44 30H292L306 62V72L292 112H44L30 72Z" fill="#0c0c0d" stroke="#9c989a" stroke-width="3" stroke-linejoin="round"/><path d="M44 30H292" stroke="#f3efef" stroke-width="3"/><rect x="50" y="38" width="236" height="66" fill="#030604"/><rect x="50" y="38" width="236" height="66" fill="url(#lc-glass)"/>` +
    _lcD('gps1', 59, 65, 18.4, 'vfd') + _lcD('gps2', 59, 93, 18.4, 'vfd') +
    K.map((k, i) => { const cx = 72 + (i % 4) * 64, cy = 134 + (i >> 2) * 32; return _lcBtn('gps:' + k, cx, cy, 60, 27, 'GPS 2101 — ' + k, `<path d="M-23 0H-16" stroke="#fff" stroke-width="2.2" class="lc-dash"/>` + (k === 'DTO' ? '<path d="M-8 0H14M14 0L8 -4M14 0L8 4" stroke="#fff" stroke-width="2" fill="none"/><text class="lt" x="0" y="4.5" font-size="13" text-anchor="middle" font-weight="700">D</text>' : _lcT(6, 5, 13.5, k, { c: 'bd' })), 'gk'); }).join('') +
    `<rect x="40" y="184" width="150" height="10" rx="3" fill="#050506" stroke="#2c2c2e"/>` +
    _lcSel('gpsOn', 344, 46, 15, 'GPS 2101 전원 · 밝기', true) + '<path d="M368 34A26 26 0 0 1 368 60" fill="none" stroke="#fff" stroke-width="5" opacity=".85"/>' + _lcT(344, 84, 12, 'DIM', { c: 'bd' }) +
    _lcT(344, 24, 9, 'ON') +
    _lcConc('gpsMenu', 344, 126, 31, 'MENU — 바깥·안 돌리기 = 앞뒤 · 가운데 누르기 = ENT', true) + _lcBtn('gps:ent', 344, 122, 20, 20, 'ENT — 가운데 누르기', '', 'ghost') +
    _lcT(344, 178, 15, 'MENU', { c: 'bd', ls: 1 }) + _lcT(344, 193, 8.5, '2101 I/O PLUS'),
    { blk: true, sr: 7, scr: [[17, 24], [17, 186], [384, 100], [384, 188]] });
}
function _lcAfcs(x, y) {
  const w = 400, h = 190, cell = (id, l, cx, cy) => `<g transform="translate(${cx} ${cy})"><rect x="-29" y="-20" width="58" height="40" rx="2" fill="#0a0a0b" stroke="#c9c5c5" stroke-width="1.6"/><rect x="-24" y="-16" width="48" height="32" fill="#020202"/><text class="lt bd" x="-12" y="-1" font-size="14" text-anchor="middle">${l}</text><rect x="8" y="-13" width="9" height="13" fill="#f4f1ee"/><rect x="-24" y="2" width="24" height="14" class="lc-sq amb" data-ll="an${id}a"/><rect x="0" y="2" width="24" height="14" class="lc-sq grn" data-ll="an${id}g"/></g>`;
  return _lcPlate(x, y, w, h,
    _lcT(190, 15, 9.6, LC_GUESS.placard, { w: 290 }) +
    '<path d="M82 22V180M146 22V130M206 22V130M266 22V180M30 76H372M30 130H372M318 76V130" class="lc-ln"/>' +
    _lcBtn('lane1', 54, 42, 30, 26, 'LANE 1 — AFCS 1 계통', '<circle r="11" fill="url(#lc-kblk)" stroke="#8f8b8b"/><path class="lc-ptr" d="M0 0L7 -6" stroke="#fff" stroke-width="2.5"/>', 'ghost') + _lcT(54, 70, 10, 'LANE 1') +
    _lcBtn('lane2', 54, 96, 30, 26, 'LANE 2 — AFCS 2 계통', '<circle r="11" fill="url(#lc-kblk)" stroke="#8f8b8b"/><path class="lc-ptr" d="M0 0L7 -6" stroke="#fff" stroke-width="2.5"/>', 'ghost') + _lcT(54, 123, 10, 'LANE 2') +
    cell('1P', 'P', 114, 50) + cell('1R', 'R', 176, 50) + cell('1Y', 'Yd', 236, 50) + cell('2P', 'P', 114, 103) + cell('2R', 'R', 176, 103) + cell('2Y', 'Y', 236, 103) +
    `<rect x="278" y="32" width="32" height="38" fill="#180403" stroke="#000"/>` + _lc7At('afcs', 286, 38, 1.25) +
    _lcT(325, 34, 10, 'TEST') + _lcTog('laneTest', 349, 48, 'TEST / RUN', { mom: true }) + _lcT(372, 70, 10, 'RUN') +
    _lcT(269, 94, 8, LC_GUESS.norm, { a: 'start', w: 23 }) + _lcTog('turb', 304, 104, 'NORM / TURB') + _lcT(269, 123, 8, 'TURB', { a: 'start', w: 23 }) +
    _lcBtn('lanePush', 345, 103, 42, 30, '자체 점검(PUSH TO TEST)', _lcT(0, -2, 8.5, 'PUSH TO') + _lcT(0, 9, 8.5, 'TEST'), 'gry') +
    _lcT(27, 146, 9, LC_GUESS.sasUp, { a: 'middle' }) + _lcTog('sas', 54, 152, 'SAS — 자세 유지를 풀고 안정(SAS)만') + _lcT(26, 168, 10, 'SAS') +
    _lcLamp('lmP', 97, 144) + _lcTog('trP', 128, 150, 'PITCH 트림 ON / OFF') + _lcT(112, 182, 11, 'PITCH') +
    _lcTog('trR', 164, 150, 'ROLL 트림 ON / OFF') + _lcLamp('lmR', 194, 144) + _lcT(182, 182, 11, 'ROLL') + _lcT(146, 174, 9.5, 'OFF') +
    '<path d="M206 130V180" class="lc-ln"/>' + _lcTog('trY', 224, 150, 'YAW 트림 ON / RELEASE') + _lcLamp('lmY', 250, 144) + _lcT(236, 170, 8.2, 'RELEASE', { a: 'start', w: 28 }) + _lcT(236, 183, 11, 'YAW') +
    _lcLamp('lmC', 292, 144) + _lcTog('spareSw', 345, 152, '(글자 판독 불가)') + _lcT(345, 187, 9, 'OFF'),
    { scr: [[15, 18], [15, 44], [15, 116], [385, 18], [385, 100], [385, 170]], sr: 7 });
}
function _lcCtlPair(x, y) {
  const w = 400, h = 188;
  const unit = (k, ox, lb, sel) => `<g transform="translate(${ox} 0)"><rect x="0" y="10" width="168" height="168" fill="#0a0a0b"/><rect x="2" y="12" width="164" height="72" fill="#0a0304"/><rect x="2" y="12" width="164" height="72" fill="url(#lc-glass)"/><rect x="2" y="86" width="164" height="90" fill="url(#lc-gry2)"/><path d="M2 86.6H166" stroke="#fff" stroke-opacity=".3"/>` +
    `<rect x="22" y="13" width="30" height="3.4" style="fill:color-mix(in srgb, #e9e5e5 var(--lc-k, 100%), #000)" opacity=".85"/>` + _lc7At(k + 'A', 14, 22, 1.12) + _lc7At(k + 'B', 14, 54, 1.0) + _lcD(k + 'M', 128, 78, 9, 'led') +
    `<g transform="translate(140 46)">` + _lcHit(k + ':xfr', 'tm', 0, 0, '<rect x="-14" y="-28" width="28" height="56" fill="#000" fill-opacity="0"/><path d="M-6 -20H6L4 -4H-4Z" fill="url(#lc-white)"/><circle r="9" fill="url(#lc-screw)" stroke="#000"/><path d="M-6 8H6L5 22H-5Z" style="fill:color-mix(in srgb, #e7b196 var(--lc-k, 100%), #000)"/><g class="lv up"><path d="M-3 1L-4.5 -15Q0 -20 4.5 -15L3 1Z" fill="url(#lc-lev)" stroke="#111" stroke-width=".8"/></g><g class="lv mid"><circle r="5.5" fill="url(#lc-lev)" stroke="#111" stroke-width=".8"/></g><g class="lv dn"><path d="M-3 -1L-4.5 15Q0 20 4.5 15L3 -1Z" fill="url(#lc-lev)" stroke="#111" stroke-width=".8"/></g>', { t: 'XFR / MEM — 위: 예비 → 사용(XFR) · 아래: 기억 채널 10개 차례로(MEM)' }) + '</g>' +
    _lcSel(k + 'Sel', 30, 120, 16, sel.t) + sel.l.map(([tx, ty, t, a]) => _lcT(tx, ty, 8.5, t, { a })).join('') +
    _lcT(77, 106, 8.5, 'STO') + _lcDot(k + ':sto', 77, 118, 'STO — 아래(예비) 주파수를 지금 기억 채널에 넣기') + _lcT(72, 146, 8.5, 'TEST') + _lcDot(k + ':test', 72, 159, 'TEST') +
    _lcConc(k, 124, 124, 30, `${lb} 예비 주파수 — 바깥 MHz · 안 ${k === 'com' ? '25' : '50'}kHz`) + _lcT(160, 98, 9.5, lb, { a: 'end' }) + _lcDot(k + ':act', 98, 166, 'ACT — 지금 주파수를 곧바로 고치기') + _lcT(118, 170, 8.5, 'ACT') +
    '<circle cx="46" cy="162" r="5" style="fill:color-mix(in srgb, #e8e5e4 var(--lc-k, 100%), #000)" stroke="#222"/><circle cx="16" cy="164" r="2.4" fill="#0b0b0c"/><circle cx="156" cy="168" r="2.4" fill="#0b0b0c"/></g>';
  const lbl = (tx, t) => `<rect x="${tx - 9}" y="66" width="18" height="54" fill="#0c0c0d" stroke="#e6e2e2" stroke-width="1.5"/>` + _lcT(tx + 4, 93, 12, t, { r: -90, c: 'bd' });
  return _lcPlate(x, y, w, h,
    lbl(16, 'VHF') + lbl(384, 'NAV') +
    unit('com', 31, 'COM', { t: 'OFF · ON · SQ OFF', l: [[13, 100, 'OFF', 'middle'], [33, 99, 'ON', 'middle'], [48, 108, 'SQ', 'start'], [49, 117, 'OFF', 'start']] }) +
    unit('nav', 201, 'NAV', { t: 'OFF · ON', l: [[13, 100, 'OFF', 'middle'], [33, 99, 'ON', 'middle']] }),
    { blk: true, scr: [[16, 24], [16, 164], [384, 24], [384, 164]], sr: 8 });
}
// 오디오 판 — 가로(400×190) 그림 하나를 부조종사는 그대로 · 기장은 왼쪽으로 눕혀(−90°) 쓴다
const PLC_AUD = [['ics', 'ICS', null], ['vhf', 'VHF/AM', 'COM1'], ['spare', 'SPARE', null], ['hf', 'HF/SSB', 'HF'], ['uhf', 'V/UHF', 'U/VHF']];
function _lcAudio(x, y, who, rot) {
  const w = 400, h = 190, X = [66, 134, 202, 270, 338];
  const lab = (cx, cy, t, bw) => `<rect x="${cx - bw / 2}" y="${cy - 9}" width="${bw}" height="13" fill="none" stroke="#0d0d0e" stroke-width="1.5"/>` + _lcT(cx, cy + 1.6, 10, t, { c: 'bd' });
  const L = [['sp', 'SPARE', 62, 112, 88, 88], ['adf', 'ADF', 120, 136, 138, 112], ['vor', LC_GUESS.audVor, 262, 110, 262, 86], ['dme', 'DME', 338, 110, 338, 86]];
  const body =
    PLC_AUD.map(([k, t], i) => lab(X[i], 17, t, 56) + _lcVol(`${who}:v:${k}`, X[i], 46, `${t} — 왼쪽/오른쪽 = 음량 · 가운데 누르기 = 송신 선택`, rot)).join('') +
    L.map(([k, t, kx, ky, tx, ty]) => lab(tx, ty, t, t.length > 5 ? 56 : 40) + _lcPull(`${who}:l:${k}`, kx, ky, `${t} — 당기면 듣는다`, rot) + `<circle class="lc-ldot" data-ll="${who}l${k}" cx="${kx - 8}" cy="${ky + 24}" r="2.6"/>`).join('') +
    _lcScrew(160, 90, 6) + _lcScrew(302, 92, 6) +
    _lcHit(`${who}:sel`, 'b', 204, 122, `<rect x="-26" y="-32" width="52" height="64" fill="#000" fill-opacity="0"/><g data-lr="${who}:sel"><ellipse cx="2" cy="4" rx="13" ry="28" fill="#000" opacity=".45"/><rect x="-9" y="-28" width="18" height="56" rx="3" fill="url(#lc-kblk)" stroke="#3c3c40"/><path d="M0 -26V26" stroke="#fff" stroke-width="2.6"/></g>`, { t: 'EMER / N', rot }) +
    _lcT(186, 168, 11, 'EMER', { c: 'bd' }) + _lcT(222, 168, 11, 'N', { c: 'bd' }) + '<circle cx="196" cy="155" r="2" fill="#fff"/><circle cx="216" cy="155" r="2" fill="#fff"/>' +
    _lcT(300, 124, 10, 'ICS', { c: 'bd' }) + _lcT(264, 154, 10.5, 'ALT', { c: 'bd' }) + _lcT(338, 154, 10.5, 'PTT', { c: 'bd' }) + _lcT(300, 184, 10, 'RAD', { c: 'bd' }) + _lcTog(`${who}:ptt`, 300, 150, 'ICS · RAD — 아래(RAD)를 누르는 동안 송신', { mom: true, rot }) +
    (rot ? `<rect x="22" y="152" width="56" height="26" fill="none" stroke="#a35243" stroke-width="2"/>` + _lcT(50, 171, 16, 'PILOT', { c: 'bd' }) : `<rect x="14" y="156" width="78" height="26" style="fill:color-mix(in srgb, #8d4f42 var(--lc-k, 100%), #000)" stroke="#b5796b"/>` + _lcT(53, 175, 17, 'COPILOT', { c: 'bd', w: 70 })) +
    [[16, 40], [16, 132], [384, 40], [384, 150]].map(([a, b]) => _lcCap(a, b)).join('');
  if (!rot) return _lcPlate(x, y, w, h, body, { scr: false });
  return `<g transform="translate(${x} ${y + w}) rotate(-90)">${_lcPlate(0, 0, w, h, body, { scr: false })}</g>`;
}
function _lcArc(x, y) {
  const w = 400, h = 252;
  const big = (id, cx, cy, t) => _lcHit(id, 'k', cx, cy, `<ellipse cx="2" cy="6" rx="36" ry="34" fill="#000" opacity=".45"/><circle r="33" fill="url(#lc-white)"/><circle r="33" fill="none" stroke="#b9b4b4" stroke-width="2"/><g data-lr="${id}"><path d="M-13 12L-9 -27Q0 -38 9 -27L13 12Q0 24 -13 12Z" style="fill:color-mix(in srgb, #fffdfb var(--lc-k, 100%), #000)" stroke="#c3bebd" stroke-width="1.6"/><path d="M0 -20V-31" stroke="#222" stroke-width="3"/></g>`, { t });
  const around = (cx, cy, L) => L.map(([t, a, t2], i) => { const r = 47, s = Math.sin(a * Math.PI / 180), c = -Math.cos(a * Math.PI / 180), ax = Math.abs(s) < 0.25 ? 'middle' : s < 0 ? 'end' : 'start', tx = cx + s * r, ty = cy + c * r + 3.5; return _lcT(tx.toFixed(1), ty.toFixed(1), 9.6, t, { a: ax, c: 'bd' }) + (t2 ? _lcT(tx.toFixed(1), (ty + 10.5).toFixed(1), 8.6, t2, { a: ax }) : ''); }).join('');
  return _lcPlate(x, y, w, h,
    _lcHit('arcVol', 'k', 66, 40, '<ellipse cx="2" cy="6" rx="21" ry="20" fill="#000" opacity=".45"/><circle r="18" fill="url(#lc-white)"/><circle r="18" fill="none" stroke="#c0bbbb" stroke-width="3" stroke-dasharray="3 3"/><g data-lr="arcVol"><path d="M0 -6V-16" stroke="#222" stroke-width="3"/></g>', { t: 'VOL' }) +
    _lcBtn('arcSq', 66, 76, 60, 24, 'SQ OFF (PULL)', _lcT(0, -1, 9.6, 'SQ OFF', { c: 'bd' }) + _lcT(0, 9, 8.6, '(PULL)'), 'ghost') +
    '<rect x="108" y="10" width="204" height="84" fill="#19191b" stroke="#6c696a" stroke-width="2"/><path d="M108 10L118 26H302L312 10M108 94L118 86M312 94L302 86" stroke="#000" fill="none"/>' + _lcT(142, 22, 11, 'CHAN', { c: 'bd' }) + _lcT(228, 22, 11, 'FREQ/NET/TIME', { c: 'bd' }) +
    '<rect x="118" y="27" width="184" height="60" fill="url(#lc-fil)"/>' + _lcD('arcCh', 124, 55, 22, 'wht') + _lcD('arcF', 296, 55, 24, 'wht', 'end') + _lcD('arcS', 124, 78, 11.5, 'wht') +
    _lcConc2('arcCrs', 350, 40, 32) + _lcBtn('arcPush', 350, 38, 34, 24, 'PUSH — 커서 다음 자리', _lcT(0, -2, 6.6, 'CHAN/FREQ', { c: 'dk' }) + _lcT(0, 7, 6.6, 'CRS·PUSH', { c: 'dk' }), 'ghost') +
    _lcBtn('arc:load', 362, 100, 48, 36, 'LOAD / OFST', _lcT(0, -5, 11, 'LOAD', { c: 'bd' }) + '<path d="M-18 1H18" stroke="#fff" stroke-width="1.4"/>' + _lcT(0, 13, 11, 'OFST', { c: 'bd' }), 'gry') +
    _lcT(20, 94, 11, 'V/U', { c: 'bd' }) + _lcT(20, 107, 11, 'H', { c: 'bd' }) + _lcT(20, 120, 11, 'F', { c: 'bd' }) + '<circle cx="44" cy="106" r="4" fill="#1b1b1c" stroke="#000"/>' +
    big('arcOp', 94, 180, '작동 모드(OFF · TEST · TR+G · TR · ADF · CHNG PRST · ZRO)') + around(94, 180, [['OFF', -84], ['TEST', -48], ['TR+G', -14], ['TR', 26], ['ADF', 62], ['CHNG', 104, 'PRST'], ['ZRO', -120, '(PULL)']]) + _lcBtn('arcPullOp', 94, 238, 46, 16, 'ZRO 는 당겨야(PULL) 들어간다', _lcT(0, 4, 8.6, 'PULL'), 'pl') +
    _lcBtn('arc:curL', 192, 190, 44, 38, '커서 −', '<path d="M-16 0H16" stroke="#fff" stroke-width="4"/>', 'gry') + _lcBtn('arc:curR', 239, 190, 44, 38, '선택 ▶', '<path d="M-7 -10L10 0L-7 10Z" fill="#fff"/>', 'gry') +
    big('arcFrq', 328, 180, '주파수 모드(AJ/M · AJ · MAR · PRST · MAN · 243 · 121)') + around(328, 180, [['AJ/M', -126], ['AJ', -84], ['MAR', -46], ['PRST', 4], ['MAN', 42], ['243', 78], ['121', 116, '(PULL)']]) + _lcBtn('arcPullFrq', 322, 238, 46, 16, '121 은 당겨야(PULL) 들어간다', _lcT(0, 4, 8.6, 'PULL'), 'pl'),
    { scr: [[16, 58], [16, 142], [388, 72], [386, 232], [16, 234]] });
}
const _lcConc2 = (id, x, y, R) => _lcHit(id, 'k', x, y, `<ellipse cx="2" cy="6" rx="${R + 2}" ry="${R + 1}" fill="#000" opacity=".45"/><circle r="${R}" fill="url(#lc-white)"/><circle r="${R - 3}" fill="none" stroke="#c5c0bf" stroke-width="6" stroke-dasharray="2.4 2.4"/><circle r="${R - 8}" style="fill:color-mix(in srgb, #f7f3f2 var(--lc-k, 100%), #000)" stroke="#cfcaca"/>`, { t: 'CHAN/FREQ CRS — 돌리면 커서 자리 숫자 · 채널' });
function _lcAtten(x, y) {
  return _lcPlate(x, y, 400, 78,
    _lcScrew(52, 42, 9, 70) + _lcT(192, 13, 12, 'ATTEN', { c: 'bd' }) + '<ellipse cx="192" cy="44" rx="33" ry="27" class="lc-ln"/>' + _lcTog('atten', 192, 44, 'ATTEN — SEVERE · AUTO · OFF') +
    _lcT(236, 25, 12, 'SEVERE', { a: 'start', c: 'bd' }) + _lcT(236, 48, 12, 'AUTO', { a: 'start', c: 'bd' }) + _lcT(236, 71, 12, 'OFF', { a: 'start', c: 'bd' }) + _lcLamp('atten', 318, 26, 11) + _lcT(332, 66, 15, 'V/UHF', { c: 'bd' }),
    { scr: [[16, 22], [384, 22], [352, 18], [384, 60]] });
}
function _lcHf(x, y) {
  const w = 400, h = 182;
  const wk = (id, cx, t, inn) => _lcHit(id, 'k', cx, 130, '<ellipse cx="3" cy="6" rx="27" ry="26" fill="#000" opacity=".45"/><circle r="25" style="fill:color-mix(in srgb, #d6d1d3 var(--lc-k, 100%), #000)"/><circle r="22" fill="none" stroke="#a39da0" stroke-width="5" stroke-dasharray="2.4 2.4"/><circle r="15" cx="-2" cy="-3" fill="url(#lc-white)" stroke="#bdb8b8"/><g data-lr="' + id + '"><path d="M-2 -8V-17" stroke="#666" stroke-width="2.4"/></g>', { t, in: inn });
  return _lcPlate(x, y, w, h,
    _lcT(92, 18, 11.5, 'OPR', { c: 'bd' }) + _lcT(156, 18, 11.5, 'MODE', { c: 'bd' }) + _lcT(252, 18, 11.5, 'FREQ/CHAN', { c: 'bd' }) + _lcT(326, 18, 11.5, 'PWR', { c: 'bd' }) +
    '<rect x="52" y="24" width="300" height="60" rx="8" fill="#4c4a4d" stroke="#2c2b2d" stroke-width="2"/><rect x="62" y="32" width="280" height="44" rx="4" fill="#2a2a2c"/><rect x="68" y="36" width="126" height="36" rx="3" fill="url(#lc-fil)"/><rect x="202" y="36" width="134" height="36" rx="3" fill="url(#lc-fil)"/>' +
    _lcD('hfO', 74, 61, 17, 'wht') + _lcD('hfM', 188, 61, 19, 'wht', 'end') + _lcD('hfF', 206, 61, 20, 'wht') + _lcD('hfP', 332, 61, 14, 'wht', 'end') +
    _lcT(18, 84, 13, 'H', { c: 'bd' }) + _lcT(18, 98, 13, 'F', { c: 'bd' }) + '<circle cx="42" cy="100" r="6" fill="#5a585a" stroke="#222"/><circle cx="364" cy="100" r="6" fill="#5a585a" stroke="#222"/>' +
    _lcT(92, 100, 11, 'VOL', { c: 'bd' }) + wk('hfVol', 84, '안 = VOL(0 이면 꺼짐) · 바깥 = SQL', 0.6) + _lcT(76, 174, 11, 'SQL', { c: 'bd' }) + '<path d="M92 170H146V158" class="lc-ln"/>' +
    _lcT(150, 100, 11, 'DSBL', { c: 'bd' }) + _lcHit('hfDsbl', 'b', 150, 126, '<path d="M-13 -6L-5 -13H5L13 -6V6L5 13H-5L-13 6Z" fill="url(#lc-white)" stroke="#bbb"/>', { t: 'DSBL — 스켈치 풀기' }) +
    _lcHit('hfChan', 'k', 198, 128, '<ellipse cx="2" cy="6" rx="24" ry="22" fill="#000" opacity=".4"/><circle r="22" fill="url(#lc-white)" stroke="#c4bebe" stroke-width="2"/>', { t: 'CHAN — HF 채널(2182 · 4125 · 6215 · 8291 · 8364 · 12290kHz)' }) + _lcT(198, 172, 12, 'CHAN', { c: 'bd' }) +
    _lcT(250, 100, 11, 'FREQ/LD', { c: 'bd' }) + _lcHit('hfLd', 'b', 250, 126, '<path d="M-13 -6L-5 -13H5L13 -6V6L5 13H-5L-13 6Z" fill="url(#lc-white)" stroke="#bbb"/>', { t: 'FREQ/LD — 커서를 주파수로 · 안테나 정합' }) +
    _lcT(330, 100, 11, 'CURSOR', { c: 'bd' }) + wk('hfCur', 316, '바깥 = CURSOR(칸 고르기) · 안 = VALUE(값)', 0.6) + _lcT(316, 174, 12, 'VALUE', { c: 'bd' }) +
    [[50, 1], [362, 2]].map(([ax]) => `<g transform="translate(${ax} 132)" fill="#fff"><circle r="8" fill="none" stroke="#fff" stroke-width="2"/><circle r="3.4"/><path d="M-5 -13H5L0 -22ZM-5 13H5L0 22Z"/></g>`).join(''),
    { scr: [[16, 24], [16, 160], [384, 24], [384, 160]] });
}
// ── 가운데 줄 ──
function _lcMaster(x, y) {
  return _lcPlate(x, y, 190, 60, _lcT(95, 17, 11.5, 'AFCS MASTER', { c: 'bd' }) + _lcT(38, 44, 12, 'COP', { c: 'bd' }) + _lcT(152, 44, 12, 'PIL', { c: 'bd' }) + '<ellipse cx="95" cy="40" rx="32" ry="17" class="lc-ln"/>' +
    _lcHit('master', 'b', 95, 40, '<rect x="-30" y="-16" width="60" height="32" fill="#000" fill-opacity="0"/><g data-lr="master"><rect x="-16" y="-5" width="32" height="10" rx="3" fill="#0a0a0b" stroke="#77757a"/><path d="M6 0H15" stroke="#fff" stroke-width="2.4"/></g>', { t: 'AFCS MASTER — COP / PIL' }) + '<path d="M172 30V58M168 30H176" stroke="#b8b4b4" stroke-width="3"/><circle cx="172" cy="57" r="3.4" fill="#b1452e"/>', { blk: true, scr: [[14, 16], [14, 46], [176, 16]], sr: 6 });
}
function _lcCtl(x, y, k, lb, sel, btns) {
  const w = 190, h = 172;
  return _lcPlate(x, y, w, h,
    `<rect x="10" y="8" width="170" height="156" rx="3" fill="#0a0a0b"/><rect x="12" y="10" width="166" height="66" fill="#0a0406"/><rect x="12" y="10" width="166" height="66" fill="url(#lc-glass)"/><rect x="12" y="80" width="166" height="82" fill="url(#lc-gry3)"/><path d="M12 78.4H178" stroke="#e8e4e6" stroke-opacity=".75" stroke-width="2"/>` +
    '<rect x="32" y="11" width="30" height="3.4" style="fill:color-mix(in srgb, #e9e5e5 var(--lc-k, 100%), #000)" opacity=".85"/>' + _lc7At(k + 'A', 22, 22, 1.15) + _lc7At(k + 'B', 22, 52, 0.95) + _lcD(k + 'M', 112, 72, 9, 'led') +
    (k === 'adf' ? `<g transform="translate(152 46)">` + _lcHit('adf:xfr', 'tm', 0, 0, '<rect x="-14" y="-26" width="28" height="48" fill="#000" fill-opacity="0"/><path d="M-6 -20H6L4 -4H-4Z" fill="url(#lc-white)"/><circle r="8" fill="url(#lc-screw)" stroke="#000"/><g class="lv up"><path d="M-3 1L-4.5 -15Q0 -20 4.5 -15L3 1Z" fill="url(#lc-lev)" stroke="#111" stroke-width=".8"/></g><g class="lv mid"><circle r="5.5" fill="url(#lc-lev)" stroke="#111" stroke-width=".8"/></g><g class="lv dn"><path d="M-3 -1L-4.5 15Q0 20 4.5 15L3 -1Z" fill="url(#lc-lev)" stroke="#111" stroke-width=".8"/></g>', { t: 'XFR / MEM — 위: 예비 → 사용(XFR) · 아래: 기억 채널 10개 차례로(MEM)' }) + '</g>' : '<circle cx="160" cy="42" r="9" fill="#050506" stroke="#8c898c" stroke-width="1.5"/>') +
    _lcSel(k + 'Sel', 50, 112, 17, sel.t, true) + sel.l.map(([tx, ty, t, a]) => _lcT(tx, ty, 8.2, t, { a })).join('') +
    btns.map(([id, bx, by, t, tip]) => _lcT(bx, by - 11, 8.2, t) + _lcDot(id, bx, by, tip)).join('') +
    _lcConc(k, 140, 116, 29, sel.k, true) + _lcT(176, 90, 8.6, lb, { a: 'end' }) + (k === 'atc' ? _lcDot('atc:idt', 132, 156, 'IDENT') + _lcT(142, 159, 8.2, 'IDENT', { a: 'start' }) + '<circle cx="76" cy="154" r="4.4" style="fill:color-mix(in srgb, #ece8e6 var(--lc-k, 100%), #000)"/>' : '') +
    // 투명 덮개(사진 — CTL 둘에 씌운 아크릴)
    `<path d="M4 4H186V168H4Z" fill="url(#lc-acr)" stroke="#fff" stroke-opacity=".28" stroke-width="1.6" pointer-events="none"/><path d="M4 4L20 8M186 4L176 10" stroke="#fff" stroke-opacity=".35" pointer-events="none"/>`,
    { blk: true, scr: false });
}
function _lcFloat(x, y) {
  return _lcPlate(x, y, 190, 140,
    _lcT(112, 20, 14, 'EMERG. FLOAT', { c: 'bd', w: 118 }) + '<circle cx="36" cy="26" r="8" style="fill:color-mix(in srgb, #b48a78 var(--lc-k, 100%), #000)" stroke="#4b3229"/><path d="M31 26H41M36 21V31" stroke="#4b3229" stroke-width="2"/>' +
    _lcT(62, 47, 8.6, 'PRESS TO INFLATE', { w: 78 }) +
    _lcHit('fltGuard', 'b', 66, 86, '<path d="M-58 0L-38 -34H38L58 0L38 34H-38Z" style="fill:color-mix(in srgb, #e8604f var(--lc-k, 100%), #000)" stroke="#9c2f22" stroke-width="2"/><path d="M-38 -34H38" stroke="#ff9d8c" stroke-width="2"/><circle cx="-47" r="4" style="fill:color-mix(in srgb, #f0b4a8 var(--lc-k, 100%), #000)" stroke="#9c2f22"/><circle cx="47" r="4" style="fill:color-mix(in srgb, #f0b4a8 var(--lc-k, 100%), #000)" stroke="#9c2f22"/><rect x="-36" y="-22" width="72" height="44" fill="#2a1512" stroke="#7a271c"/><rect x="-30" y="-14" width="60" height="28" style="fill:color-mix(in srgb, #efe1c7 var(--lc-k, 100%), #000)"/><rect x="-27" y="-11" width="25" height="22" class="lc-sq fl" data-ll="flt1"/><rect x="2" y="-11" width="25" height="22" class="lc-sq fl" data-ll="flt2"/><text x="-14" y="6" font-size="16" class="lt bd" text-anchor="middle">1</text><text x="15" y="6" font-size="16" class="lt bd" text-anchor="middle">2</text><g class="lc-cover"><rect x="-36" y="-22" width="72" height="44" fill="#ff8a7a" fill-opacity=".34" stroke="#ffc0b5" stroke-width="1.5"/><path d="M-30 -16L-8 -16L-30 6Z" fill="#fff" fill-opacity=".28"/></g>', { t: 'PRESS TO INFLATE — 덮개를 열고 한 번 더 누르면 팽창' }) +
    _lcT(150, 47, 8.4, 'MAN', { a: 'middle', c: 'bd' }) + _lcT(124, 62, 8.4, 'AUTO', { a: 'middle', c: 'bd' }) + _lcT(134, 113, 8.4, 'OFF', { a: 'middle', c: 'bd' }) + '<circle cx="162" cy="80" r="22" class="lc-ln"/>' +
    _lcHit('fltSel', 'k', 162, 80, '<circle r="19" fill="#0c0c0d"/><g data-lr="fltSel"><circle r="16" fill="url(#lc-kblk)"/><path d="M0 -8V-18" stroke="#fff" stroke-width="3"/><circle r="8.5" fill="url(#lc-white)"/><circle r="3" fill="#6a6768"/></g>', { t: 'EMERG FLOAT — OFF · AUTO · MAN' }) + '<circle cx="168" cy="124" r="8" style="fill:color-mix(in srgb, #b8945f var(--lc-k, 100%), #000)" stroke="#4d3a1c"/><path d="M163 124H173M168 119V129" stroke="#4d3a1c" stroke-width="2"/>',
    { scr: [[14, 62], [178, 46]], sr: 6 });
}
// NOSE WHEEL(사진의 검은 손잡이 · PUSH AND TURN) — 세로면 앞바퀴가 자유(지상 택시 선회) · 눌러 90° 돌리면 앞바퀴 고정(곧게)
//   옆 ARMED HRPN 등 단추 — 하푼(48c pans.harp) ARMED 이면 켜진다 · 누르면 ARMED ⇄ 풀림
function _lcHook(x, y, h) {
  const hand = '<g data-lr="nwH"><path d="M-36 -86Q-34 -110 0 -110Q36 -110 38 -84Q42 -10 22 70Q10 100 -2 100Q-18 100 -28 66Q-42 0 -36 -86Z" fill="#000" opacity=".55" transform="translate(-5 4)"/>' +
    '<path d="M-34 -84Q-32 -106 0 -106Q34 -106 36 -82Q40 -10 20 68Q10 96 0 96Q-14 96 -24 64Q-40 0 -34 -84Z" fill="url(#lc-hook)" stroke="#050506" stroke-width="2"/><ellipse cx="2" cy="26" rx="12" ry="42" fill="#fff" opacity=".32"/>' +
    _lcT(4, -10, 13, 'NOSE WHEEL', { r: -90, c: 'bd' }) + '</g>';
  return _lcPlate(x, y, 190, h,
    '<rect x="2" y="4" width="186" height="38" style="fill:color-mix(in srgb, #39383a var(--lc-k, 100%), #000)"/><path d="M2 42H188" stroke="#0b0b0c" stroke-width="5"/><path d="M2 46H188" stroke="#b5b2b3" stroke-opacity=".5"/>' +
    _lcT(95, 29, 12, 'NOSE WHEEL', { c: 'bd', ls: 1 }) +
    _lcHit('hook', 'b', 95, 176, '<rect x="-90" y="-112" width="180" height="224" fill="#000" fill-opacity="0"/><circle r="30" fill="#08080a" stroke="#3a393c" stroke-width="2.4"/><circle r="18" fill="url(#lc-screw)"/>' +
      `<g transform="scale(.78)">${hand}</g>`, { t: 'NOSE WHEEL — 누르고 90° 돌리면 앞바퀴 고정 · 세로면 자유(택시 선회)' }) +
    `<rect x="35" y="304" width="120" height="20" style="fill:color-mix(in srgb, #c9c6c4 var(--lc-k, 100%), #000)"/>` + _lcT(95, 318.5, 10.5, 'PUSH AND TURN', { c: 'dk' }) +
    _lcD('nwS', 95, 346, 12, 'led', 'middle') +
    _lcBtn('hookArm', 95, h - 50, 62, 56, 'ARMED HRPN — 하푼 ARMED 면 켜진다 · 누르면 ARMED ⇄ 풀림', '<rect x="-25" y="-22" width="50" height="44" fill="#0d0d0f"/><text class="lt cap" data-lcap="hk1" y="-4" font-size="12" text-anchor="middle">ARMED</text><text class="lt cap" data-lcap="hk2" y="15" font-size="12" text-anchor="middle">HRPN</text>', 'blk'),
    { scr: [[14, 60], [176, 60], [14, h - 14], [176, h - 14]], sr: 6 });
}
// 앞바퀴 고정 — 땅 위에서 굴러가는 동안 페달로 기수가 돌지 않는다(14b-simgnd.js 가 있으면 부른다)
function simNoseLocked() { return !!plc.nwLock; }
// ── 맨 아래 줄(사진) ──
// DIRECT. GYRO 1 · 2 — MG(자기 맞춤) ⇄ DG(자이로만) 토글 · LH / RH 누름(DG 일 때 1°씩 돌려 맞춤) · DG 면 황색 등
//   GYRO 1 = 기장 HSI(07-sim.js hdgRef · dgAdjust — 3D 창 MG/DG 단추와 같은 것) · GYRO 2 = 부조종사 쪽(상태만)
function _lcGyro(x, y) {
  const w = 400, h = 190;
  const half = (n, ox) => _lcT(ox + 96, 24, 10.5, `DIRECT. GYRO ${n}`, { c: 'bd' }) +
    [['L', 'LH', 34], ['R', 'RH', 92]].map(([k, t, cx]) => _lcHit(`dg${k}${n}`, 'b', ox + cx, 76, '<circle r="19" fill="#050506" stroke="#3a393c" stroke-width="2"/><circle r="14" fill="url(#lc-kblk)"/><circle r="9" fill="#0c0c0d" stroke="#2b2b2e"/>', { t: `${t} — DG 일 때 ${t === 'LH' ? '왼쪽' : '오른쪽'}으로 1°` }) + _lcT(ox + cx + (k === 'L' ? -22 : 22), 112, 9, t, { c: 'bd', a: k === 'L' ? 'end' : 'start' })).join('') +
    `<g transform="translate(${ox + 152} 76) scale(.8)">${_lcTog(`dg${n}`, 0, 0, `GYRO ${n} — 위 MG(자기 맞춤) · 아래 DG(자이로)`)}</g>` + _lcT(ox + 172, 58, 9, 'MG', { a: 'start', c: 'bd' }) + _lcT(ox + 172, 100, 9, 'DG', { a: 'start', c: 'bd' }) +
    '<circle cx="' + (ox + 63) + '" cy="150" r="20" fill="#050506" stroke="#3a393c" stroke-width="2"/><circle cx="' + (ox + 63) + '" cy="150" r="13" fill="#0e0e10"/>' +
    _lcLamp(`dg${n}l`, ox + 152, 150, 8) + _lcT(ox + 152, 178, 8.5, 'DG', { c: 'bd' });
  return _lcPlate(x, y, w, h, half(1, 4) + '<path d="M200 10V180" stroke="#f4f1ef" stroke-width="2.4"/>' + half(2, 200), { sr: 6, scr: [[12, 12], [w - 12, 12], [12, h - 12], [w - 12, h - 12]] });
}
// PARKING — 노란 손잡이(사진 · PULL AND TURN) · 당겨 돌리면 주기 브레이크(14-simmode.js simParkBrake — 스페이스 두 번과 같은 것)
function _lcPark(x, y) {
  const w = 548, h = 190;
  const hand = '<g data-lr="parkH"><ellipse cx="3" cy="6" rx="24" ry="66" fill="#000" opacity=".45"/>' +
    '<path d="M0 -66C16 -66 24 -48 24 -18C24 22 16 62 0 66C-16 62 -24 22 -24 -18C-24 -48 -16 -66 0 -66Z" style="fill:color-mix(in srgb, #f2c21a var(--lc-k, 100%), #000)" stroke="#8a6a00" stroke-width="2"/>' +
    '<path d="M-14 -50C-12 -60 -4 -62 2 -62" fill="none" stroke="#fff6c8" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M-17 -20C-17 10 -12 40 -6 54" fill="none" stroke="#fff6c8" stroke-opacity=".35" stroke-width="2.4" stroke-linecap="round"/>' +
    [...'PARKING'].reverse().map((c, i) => `<text x="2" y="${-42 + i * 14}" font-size="10" font-weight="bold" fill="#5a4400" text-anchor="middle" transform="rotate(-90 2 ${-42 + i * 14})">${c}</text>`).join('') + '</g>';
  return _lcPlate(x, y, w, h,
    `<rect x="${w / 2 - 58}" y="14" width="116" height="20" style="fill:color-mix(in srgb, #c9c6c4 var(--lc-k, 100%), #000)"/>` + _lcT(w / 2, 28.5, 10.5, 'PULL AND TURN', { c: 'dk' }) +
    _lcHit('park', 'b', w / 2, 112, '<rect x="-60" y="-78" width="120" height="152" fill="#000" fill-opacity="0"/><circle r="26" fill="#08080a" stroke="#3a393c" stroke-width="2.4"/><circle r="16" fill="url(#lc-screw)"/>' + hand, { t: 'PARKING — 당겨 돌리면 주기 브레이크 SET · 다시 누르면 풀림' }) +
    _lcD('parkS', w / 2 + 70, 118, 12, 'led', 'start') + _lcT(w / 2 - 110, 118, 10, 'BRAKE', { c: 'bd', a: 'end' }) +
    // LEFT LIGHT SELECT(사진) — CO-PILOT ⇄ PILOT : 착륙등을 맡는 컬렉티브
    `<rect x="${w - 150}" y="40" width="132" height="134" rx="4" fill="none" stroke="#0b0b0c" stroke-width="2" opacity=".6"/>` +
    _lcT(w - 112, 66, 9, 'CO-PILOT', { c: 'bd' }) + _lcT(w - 52, 66, 9, 'PILOT', { c: 'bd' }) +
    _lcSel('leftLt', w - 84, 110, 22, 'LEFT LIGHT SELECT — CO-PILOT ⇄ PILOT(착륙등을 맡는 컬렉티브)', true) +
    _lcT(w - 84, 150, 8.5, 'LEFT LIGHT', { c: 'bd' }) + _lcT(w - 84, 162, 8.5, 'SELECT', { c: 'bd' }),
    { sr: 6, scr: [[12, 12], [w - 12, 12], [12, h - 12], [w - 12, h - 12]] });
}
// ── 오른쪽 줄 ──
// AFCS 커플러(SFIM CDV 155 — 사진): 위 줄 밝기 노브 · ANN 토글 · sfim 표지 · 글자창 · CHECK(큰 검은 단추 · FAIL 등) · TEST 토글 /
//   H.HT · CR.HT 다이얼(Ft · 촘촘한 눈금 · 흰 화살 노브) · 가운데 CPL · F/D 둥근 단추 넷(COLL · CYCL) /
//   네모 유리 단추(위에 이름) — T.DWN · T.UP 은 꺾쇠 테 · 아래 묶음(A/S ALT V/S · B/C LOC · HDG NAV · VOR.A G/S)은 붙어 있다
const PLC_CDV = [['hht', 'H.HT', 60, 150], ['tdn', 'T.DWN', 60, 200, 1], ['hov', 'HOV.', 146, 200], ['gspd', 'G.SPD', 210, 200], ['crht', 'CR.HT', 290, 150], ['tup', 'T.UP', 290, 200, 1],
  ['as', 'A/S', 52, 252], ['alt', 'ALT', 102, 252], ['vs', 'V/S', 152, 252], ['bc', 'B/C', 248, 252], ['loc', 'LOC', 298, 252], ['hdg', 'HDG', 52, 298], ['nav', 'NAV', 150, 298], ['vora', 'VOR.A', 248, 298], ['gs', 'G/S', 298, 298]];
function _lcCdv(x, y) {
  const w = 350, h = 336, W = '#f4f1ef';
  // 다이얼 — 눈금 자리(각) · 큰 눈금 사이를 잔눈금으로 채운다 · 맨 위 Ft · 흰 화살 노브(돌린다)
  const dial = (id, cx, cy, L, t) => {
    const ang = L.map(([, a]) => a), a0 = Math.min(...ang), a1 = Math.max(...ang);
    let ticks = '';
    for (let a = a0; a <= a1 + 0.1; a += (a1 - a0) / 36) { const s = Math.sin(a * Math.PI / 180), c = -Math.cos(a * Math.PI / 180); ticks += `<path d="M${(cx + s * 23).toFixed(1)} ${(cy + c * 23).toFixed(1)}L${(cx + s * 26).toFixed(1)} ${(cy + c * 26).toFixed(1)}" stroke="${W}" stroke-width=".9"/>`; }
    return ticks + L.map(([t2, a]) => { const s = Math.sin(a * Math.PI / 180), c = -Math.cos(a * Math.PI / 180); return `<path d="M${(cx + s * 22).toFixed(1)} ${(cy + c * 22).toFixed(1)}L${(cx + s * 28).toFixed(1)} ${(cy + c * 28).toFixed(1)}" stroke="${W}" stroke-width="1.8"/>` + _lcT((cx + s * 36).toFixed(1), (cy + c * 35 + 3).toFixed(1), 7.6, t2, { c: 'bd' }); }).join('') +
      _lcT(cx, cy - 33, 8.4, 'Ft', { c: 'bd' }) +
      _lcHit(id, 'k', cx, cy, `<ellipse cx="2" cy="5" rx="21" ry="20" fill="#000" opacity=".5"/><circle r="19" fill="#08080a"/><circle r="17.5" fill="url(#lc-kblk)"/>${_lcKnurl(16, 34, '#000')}` +
        `<g data-lr="${id}"><circle r="10" fill="#1d1d20" stroke="#55545a" stroke-width="1"/><path d="M-3.4 -15L3.4 -15L3.4 6L-3.4 6Z" fill="#2a2a2d" stroke="#77747a" stroke-width=".8"/><path d="M0 -18L-5 -9H5Z" fill="#f4f1ef"/><path d="M0 -9V4" stroke="#f4f1ef" stroke-width="2.4"/></g>`, { t });
  };
  // 가운데 둥근 단추(깊은 검은 컵 · 켜지면 녹색 줄)
  const rb = (id, cx, cy, t) => _lcHit(id, 'b', cx, cy, '<ellipse cx="1.5" cy="3" rx="17" ry="16" fill="#000" opacity=".5"/><circle r="16" fill="#050506" stroke="#3a393d" stroke-width="2"/><circle r="12.5" fill="url(#lc-kblk)"/><ellipse cx="-3" cy="-5" rx="6" ry="3" fill="#fff" opacity=".1"/><path class="lc-rl" d="M-6 1H6" stroke-width="3"/>', { t });
  // 네모 유리 단추(검은 테 · 유리 · 켜지면 녹색 줄)
  const sq = (id, cx, cy, bw, t) => _lcHit('cdv:' + id, 'b', cx, cy + 3, `<rect x="${-bw / 2}" y="-13" width="${bw}" height="26" rx="2" fill="#050506" stroke="#4a494e" stroke-width="1.4"/>` +
    `<rect x="${-bw / 2 + 4}" y="-9" width="${bw - 8}" height="18" rx="1.5" fill="#1d2023" stroke="#000" stroke-width=".8"/><path d="M${-bw / 2 + 6} -7H${bw / 2 - 6}" stroke="#fff" stroke-opacity=".14" stroke-width="2"/>` +
    `<rect x="${-bw / 2 + 9}" y="-2" width="${bw - 18}" height="5" class="lc-bar" data-ll="cdv${id}"/>`, { t });
  // 꺾쇠 테(T.DWN · T.UP — 이름 자리만 비운 윗줄과 양옆)
  const brk = (cx, cy, t) => { const L = t.length * 3.4 + 6; return `<path d="M${cx - 36} ${cy + 22}V${cy - 22}H${cx - L}M${cx + L} ${cy - 22}H${cx + 36}V${cy + 22}" fill="none" stroke="${W}" stroke-width="2"/>`; };
  const wide = { as: 50, alt: 50, vs: 50, bc: 50, loc: 50, vora: 50, gs: 50 };
  return _lcPlate(x, y, w, h,
    // 위 줄 — 밝기 노브 · ANN 토글 · sfim 표지 · 글자창 · CHECK · TEST 토글
    _lcHit('cdv:dim', 'k', 42, 22, `<ellipse cx="1.5" cy="3" rx="11" ry="10" fill="#000" opacity=".5"/><circle r="10" fill="#060607"/><g data-lr="cdv:dim"><circle r="8.5" fill="url(#lc-kgry)"/>${_lcKnurl(7.5, 18, '#3a393b')}<path d="M0 -1V-8" stroke="#fff" stroke-width="2.2"/></g>`, { t: '조명 밝기(DIMMER)' }) +
    _lcT(78, 9, 7.4, 'ANN', { c: 'bd' }) + _lcHit('cdv:ann', 'b', 78, 22, '<circle r="7" fill="#1a1a1b" stroke="#aaa6a6" stroke-width="1.2"/><circle r="4.5" fill="url(#lc-screw)"/><path d="M-2.4 1L-3.4 -11Q0 -14 3.4 -11L2.4 1Z" fill="url(#lc-lev)" stroke="#111" stroke-width=".6"/>', { t: 'ANN — 패널 등 시험' }) +
    '<rect x="152" y="3" width="32" height="12" rx="1" fill="#2e4fa8"/>' + _lcT(168, 12, 7.4, 'sfim', { c: 'bd' }).replace('class="lt bd"', 'class="lt bd" style="fill:#e8eefc;font-style:italic"') +
    '<rect x="118" y="18" width="100" height="18" rx="2" fill="#0a0506" stroke="#3b3a3d"/>' + [0, 1, 2, 3].map(i => `<rect x="${121 + i * 24}" y="20.5" width="22" height="13" fill="#130506" stroke="#1f1a1b" stroke-width=".8"/>`).join('') + _lcD('cdv', 168, 31, 11, 'led', 'middle') +
    _lcT(262, 9, 7.6, 'CHECK', { c: 'bd' }) + _lcHit('cdv:ck', 'b', 262, 24, '<ellipse cx="1.5" cy="3" rx="13" ry="12" fill="#000" opacity=".5"/><circle r="12" fill="#060607" stroke="#3a3a3e" stroke-width="1.5"/><circle r="9.5" fill="url(#lc-kblk)"/><circle r="6.5" class="lc-ckf" data-ll="cdvfail"/>', { t: 'CHECK / FAIL — 누르면 창에 계통 점검 결과' }) + _lcT(262, 27, 5.6, 'FAIL', { c: 'bd' }) +
    _lcT(300, 9, 7.6, 'TEST', { c: 'bd' }) + _lcHit('cdv:test', 'b', 300, 22, '<circle r="7" fill="#1a1a1b" stroke="#aaa6a6" stroke-width="1.2"/><circle r="4.5" fill="url(#lc-screw)"/><path d="M-2.4 1L-3.4 -11Q0 -14 3.4 -11L2.4 1Z" fill="url(#lc-lev)" stroke="#111" stroke-width=".6"/>', { t: 'TEST — 커플러 점검(창에 8888888888)' }) +
    // 흰 테 — 다이얼 둘 · 가운데 단추 칸 · 아래 묶음
    `<path d="M24 48Q24 40 32 40H104Q112 40 112 48V80Q112 112 132 112H204Q224 112 224 80V48Q224 40 232 40H312Q320 40 320 48V118L328 128V312Q328 320 320 320H30Q22 320 22 312V128L24 118Z" fill="none" stroke="${W}" stroke-width="2.2"/><path d="M22 226H328" stroke="${W}" stroke-width="2.2"/>` +
    dial('hhtK', 68, 86, [['30', -20], ['40', 30], ['60', 65], ['80', 100], ['100', 170], ['200', -120], ['300', -70]], 'H.HT — 제자리비행 높이(ft)') +
    dial('crhtK', 276, 86, [['100', 35], ['200', 62], ['300', 90], ['500', 118], ['1000', 178], ['1500', -122], ['2000', -90], ['2500', -58]], 'CR.HT — 순항 전파고도(ft)') +
    rb('cplC', 140, 54, 'CPL COLL — 커플러 컬렉티브 채널(4축)') + rb('cplY', 196, 54, 'CPL CYCL — 커플러 사이클릭 채널') + rb('fdC', 140, 92, 'F/D COLL — 비행지시 컬렉티브') + rb('fdY', 196, 92, 'F/D CYCL — 비행지시 사이클릭') +
    _lcT(168, 58, 9.4, 'CPL', { c: 'bd' }) + _lcT(168, 96, 9.4, 'F/D', { c: 'bd' }) + _lcT(124, 76, 8, 'COLL', { c: 'bd', a: 'middle' }) + _lcT(212, 76, 8, 'CYCL', { c: 'bd' }) +
    PLC_CDV.map(([id, t, cx, cy, box]) => (box ? brk(cx, cy, t) : '') + _lcT(cx, cy - 13, 8.8, t, { c: 'bd' }) + sq(id, cx, cy, wide[id] || 46, t)).join(''),
    { blk: true, scr: [[12, 60], [12, 200], [12, 300], [338, 60], [338, 200], [338, 300]], sr: 6 });
}
// 차단기 — 사진의 7열 격자. 글자가 든 자리는 시뮬레이터에 있는 열네 계통(48c PAN_BRK), 나머지는 빈 자리
const PLC_CB_AT = [2, 3, 8, 9, 10, 23, 24, 30, 31, 37, 44, 45, 51, 58];
function _lcBrk(x, y, w, h) {
  const names = _plcTry(() => PAN_BRK, []), n = 7, cw = (w - 22) / n, rows = Math.floor((h - 60) / cw), at = {};
  names.forEach((nm, i) => { at[PLC_CB_AT[i] !== undefined ? PLC_CB_AT[i] : 60 + i] = nm; });
  let s = '';
  for (let i = 0; i < rows * n; i++) {
    const cx = 11 + cw * (i % n) + cw / 2, cy = 34 + cw * Math.floor(i / n) + cw / 2, nm = at[i], k = cw * 0.4;
    if (!nm) { s += `<rect x="${cx - k}" y="${cy - k * 0.86}" width="${2 * k}" height="${1.72 * k}" rx="4" class="lc-cb0"/><ellipse cx="${cx}" cy="${cy + 2}" rx="${k * 0.5}" ry="${k * 0.28}" fill="#000" opacity=".18"/>`; continue; }
    const p = nm.split(' '), l1 = p[0], l2 = p.slice(1).join(' ');
    s += _lcHit('brk:' + nm, 'b', cx, cy, `<rect x="${-k}" y="${-k * 0.86}" width="${2 * k}" height="${1.72 * k}" rx="4" class="lc-cb1"/><text class="lt bd" y="${l2 ? -4 : 0}" font-size="${l1.length > 5 ? 7 : 8.8}" text-anchor="middle">${l1}</text>${l2 ? `<text class="lt bd" y="5" font-size="8.2" text-anchor="middle">${l2}</text>` : ''}<rect class="lc-cbk" x="-5" y="8" width="10" height="6" rx="1.5"/>`, { t: `${nm} 차단기 — 누르면 당김/밀어 넣음` });
  }
  return _lcPlate(x, y, w, h, _lcT(w / 2, 22, 11, 'BREAKER PANEL 5&#945;', { c: 'bd', ls: 1 }) + s, { scr: [[15, 18], [w - 15, 18], [15, h - 14], [w - 15, h - 14]], sr: 6 });
}
// W&B — 사진의 빈 상자 자리(실기에는 없는 시뮬레이터 판) · 승무원 · 승객 · 화물 · 연료 가득 → 총중량 · 무게중심(48c panWb)
function _lcWb(x, y) {
  const w = 350, h = 150;
  const row = (k, cy, t) => _lcT(22, cy + 5, 12, t, { a: 'start', c: 'bd' }) + _lcBtn(`wb:${k}-`, 112, cy, 38, 24, `${t} −`, _lcT(0, 6, 18, '&#8722;', { c: 'bd' }), 'gry') +
    `<rect x="136" y="${cy - 12}" width="68" height="24" rx="2" fill="url(#lc-fil)"/>` + _lcD7('wb' + k, 170, cy + 6, 15, 'middle') + _lcBtn(`wb:${k}+`, 228, cy, 38, 24, `${t} +`, _lcT(0, 6, 18, '+', { c: 'bd' }), 'gry');
  return _lcPlate(x, y, w, h,
    _lcT(22, 19, 11.5, 'W&amp;B', { a: 'start', c: 'bd', ls: 1 }) + _lcT(70, 19, 9, '총중량 · 무게중심 (시뮬레이터)', { a: 'start' }) +
    row('crew', 40, 'CREW') + row('pax', 68, 'PAX') + row('cargo', 96, 'CARGO') + _lcT(262, 101, 9, 'kg', { a: 'start' }) +
    _lcBtn('wb:full', 302, 62, 58, 52, 'FUEL FULL — 연료 가득(앞 · 뒤 탱크)', _lcT(0, -4, 11, 'FUEL', { c: 'bd' }) + _lcT(0, 11, 11, 'FULL', { c: 'bd' }), 'gry') +
    '<rect x="16" y="116" width="318" height="24" rx="2" fill="url(#lc-fil)"/>' + _lcD('wbS', 24, 133, 12.5, 'lcd'),
    { blk: true, sr: 5, scr: [[9, 9], [341, 9], [9, 141], [341, 141]] });
}
// 사진에 없는 장비(사진에서는 컬렉티브가 가린 자리) — FUEL 3Q · ELT 를 작은 판으로
// 연료 관리 패널(교범 Figure 1 Fuel management panel — 왼쪽 판) · KANNAD ELT
//   위 시현창: FUEL Q.(묶음 낮음) · FILT.(필터 막힘 전조) · FUEL P.(승압 압력 낮음) · FUEL JET. 1 · 2(배출 밸브 열림) · 가운데 TRANSFER 화살표(흐르는 쪽 녹색)
//   아래: PUMP 1 · TRANSFER PUMP(⇐ OFF ⇒) · PUMP 2 / FUEL TEST(누르면 등 시험) / PUMP 3 · FUEL JET 1(덮개) · ADD TANK · FUEL JET 2(덮개) · PUMP 4
function _lcTray(x, y, w, h) {
  const fl = (id, cx, cy, t, bw = 54) => `<g transform="translate(${cx} ${cy})"><rect x="${-bw / 2}" y="-9" width="${bw}" height="18" rx="2" class="lc-cap" data-ll="${id}"/>` + _lcT(0, 3.5, 8.6, t, { c: 'bd' }) + '</g>';
  const tg = (id, cx, cy, t, k = 0.8) => `<g transform="translate(${cx} ${cy}) scale(${k})">${_lcTog(id, 0, 0, t)}</g>`;
  const onoff = (cx, cy, side) => _lcT(cx + side * 22, cy - 12, 8, 'ON', { a: side < 0 ? 'end' : 'start', c: 'bd' }) + _lcT(cx + side * 22, cy + 18, 8, 'OFF', { a: side < 0 ? 'end' : 'start', c: 'bd' });
  // 덮개 달린 스위치(FUEL JET) — 한 번 누르면 빨간 덮개가 열리고 · 다시 누르면 스위치
  const gd = (id, cx, cy, t) => `<g transform="translate(${cx} ${cy}) scale(0.8)">` + _lcHit(id, 't', 0, 0, `<rect x="-20" y="-30" width="40" height="60" fill="#000" fill-opacity="0"/><circle r="13" fill="#1a1a1b" stroke="#aaa6a6" stroke-width="1.6"/><circle r="8" fill="url(#lc-screw)"/>` +
    `<g class="lv up"><path d="M-4 2L-6 -19Q0 -26 6 -19L4 2Z" fill="url(#lc-lev)" stroke="#111" stroke-width=".8"/></g><g class="lv dn"><path d="M-4 -2L-6 19Q0 26 6 19L4 -2Z" fill="url(#lc-lev)" stroke="#111" stroke-width=".8"/></g>` +
    `<g class="lc-gd"><rect x="-17" y="-30" width="34" height="60" rx="4" fill="#c22a1c" fill-opacity=".82" stroke="#5a0d06" stroke-width="1.6"/><path d="M-17 -18L17 -6M-17 0L17 12M-17 18L17 30" stroke="#f2e6e4" stroke-width="3" opacity=".75"/></g>`, { t }) + '</g>';
  const fh = 250;
  return `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="4" fill="#09090a" stroke="#1d1d20" stroke-width="2"/><path d="M4 4H${w - 4}" stroke="#000" stroke-width="5"/>` +
    _lcPlate(12, 12, w - 24, fh,
      _lcT(46, 14, 8, '1', { c: 'bd' }) + _lcT(280, 14, 8, '2', { c: 'bd' }) +
      fl('fuQ1', 46, 28, 'FUEL Q.') + fl('fuQ2', 280, 28, 'FUEL Q.') + '<rect x="84" y="19" width="158" height="18" rx="2" class="lc-cap"/>' +
      fl('fuF1', 46, 50, 'FILT.') + fl('fuP1', 110, 50, 'FUEL P.') + fl('fuP2', 216, 50, 'FUEL P.') + fl('fuF2', 280, 50, 'FILT.') +
      fl('fuJ1', 46, 72, 'FUEL JET. 1') + fl('fuJ2', 280, 72, 'FUEL JET. 2') +
      `<g transform="translate(163 68)"><rect x="-34" y="-13" width="68" height="26" rx="2" class="lc-cap lc-xw"/><text class="lc-arw" data-ll="fuXL" x="-14" y="7" font-size="20" text-anchor="middle">&#8656;</text><text class="lc-arw" data-ll="fuXR" x="14" y="7" font-size="20" text-anchor="middle">&#8658;</text></g>` +
      _lcT(163, 95, 8.6, 'TRANSFER PUMP', { c: 'bd' }) +
      tg('fu:p1', 54, 122, 'FUEL PUMP 1 — ON / OFF') + onoff(54, 122, -1) + _lcT(54, 158, 8.6, 'PUMP 1', { c: 'bd' }) +
      tg('fu:p2', 272, 122, 'FUEL PUMP 2 — ON / OFF') + onoff(272, 122, 1) + _lcT(272, 158, 8.6, 'PUMP 2', { c: 'bd' }) +
      // TRANSFER PUMP — 좌 · 우로 젖히는 세 자리(왼쪽 ⇐ 앞(1) 묶음으로 · 가운데 OFF · 오른쪽 ⇒ 뒤(2) 묶음으로)
      `<g transform="translate(163 120) rotate(-90)">${_lcTog('fu:xfer', 0, 0, 'TRANSFER PUMP — 왼쪽 ⇐ · 가운데 OFF · 오른쪽 ⇒', { rot: 1 })}</g>` + _lcT(127, 124, 12, '&#8656;', { c: 'bd' }) + _lcT(199, 124, 12, '&#8658;', { c: 'bd' }) +
      _lcHit('fu:test', 'b', 163, 152, '<circle r="11" fill="#060607" stroke="#3a3a3e" stroke-width="1.5"/><circle r="8" fill="url(#lc-kblk)" stroke="#6d6a6c"/>', { t: 'FUEL TEST — 누르면 연료 패널 등 시험' }) + _lcT(163, 175, 8.2, 'FUEL TEST', { c: 'bd' }) +
      tg('fu:p3', 54, 210, 'FUEL PUMP 3 — ON / OFF') + onoff(54, 210, -1) + _lcT(54, 244, 8.6, 'PUMP 3', { c: 'bd' }) +
      _lcT(112, 182, 8, 'FUEL JET.', { c: 'bd' }) + gd('fu:jet1', 112, 212, 'FUEL JET 1 — 덮개를 열고 ON(앞 묶음 배출)') + _lcT(112, 244, 9, '1', { c: 'bd' }) +
      _lcT(163, 190, 8, 'ON', { c: 'bd' }) + _lcT(163, 200, 8, 'ADD TANK', { c: 'bd' }) + tg('fu:add', 163, 222, 'ADD TANK — ON / OFF', 0.7) + _lcT(163, 248, 8, 'OFF', { c: 'bd' }) +
      _lcT(214, 182, 8, 'FUEL JET.', { c: 'bd' }) + gd('fu:jet2', 214, 212, 'FUEL JET 2 — 덮개를 열고 ON(뒤 묶음 배출)') + _lcT(214, 244, 9, '2', { c: 'bd' }) +
      tg('fu:p4', 272, 210, 'FUEL PUMP 4 — ON / OFF') + onoff(272, 210, 1) + _lcT(272, 244, 8.6, 'PUMP 4', { c: 'bd' }),
      { sr: 5, scr: [[10, 10], [w - 34, 10], [10, fh - 10], [w - 34, fh - 10]] }) +
    _lcPlate(12, fh + 16, w - 24, 70, _lcT(96, 26, 11, 'KANNAD ELT', { c: 'bd' }) + _lcT(96, 42, 8.4, '406 MHz &#183; 121.5 MHz') + _lcLamp('elt', 40, 36, 9) +
      `<rect x="196" y="6" width="112" height="58" fill="none" stroke="#c9402f" stroke-width="2"/>` + tg('elt', 236, 35, 'ELT — ON · ARM · OFF', 0.72) + _lcT(262, 20, 9, 'ON', { a: 'start', c: 'bd' }) + _lcT(262, 39, 9, 'ARM', { a: 'start', c: 'bd' }) + _lcT(262, 58, 9, 'OFF', { a: 'start', c: 'bd' }),
      { sr: 5, scr: [[10, 35]] }) + '</g>';
}
// 그림 재료(색 · 결) — 문서마다 한 번(0×0 SVG). 하부 콘솔 · 오버헤드(48e) 가 함께 쓴다(숨은 창 안의 defs 는 그려지지 않으므로 따로 둔다)
function lcDefsSvg() {
  const mix = c => `color-mix(in srgb, ${c} var(--lc-k, 100%), #000)`;          // 밤 — 판 · 노브만 어두워지고 글자 · 표시창은 그대로 빛난다
  const g = (id, s, x = '0 0 0 1') => { const [x1, y1, x2, y2] = x.split(' '); return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${s.map(([o, c, a]) => a != null ? `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>` : `<stop offset="${o}" style="stop-color:${mix(c)}"/>`).join('')}</linearGradient>`; };
  const r = (id, s) => `<radialGradient id="${id}" cx=".4" cy=".32" r=".75">${s.map(([o, c]) => `<stop offset="${o}" style="stop-color:${mix(c)}"/>`).join('')}</radialGradient>`;
  return '<defs>' +
    g('lc-blk', [[0, '#26262a'], [0.5, '#1c1c1f'], [1, '#151517']]) + g('lc-gry', [[0, '#57555a'], [0.5, '#4b4a4e'], [1, '#424145']]) + g('lc-gry2', [[0, '#656366'], [1, '#4d4b4e']]) + g('lc-gry3', [[0, '#4a4a52'], [1, '#36363c']]) +
    g('lc-lev', [[0, '#f2efed'], [0.4, '#aaa6a4'], [1, '#54514f']], '0 0 1 0') + g('lc-lcd', [[0, '#2b3a3b'], [1, '#1b2526']]) + g('lc-lcd2', [[0, '#1c2b2c'], [1, '#111a20']]) + g('lc-fil', [[0, '#140806'], [1, '#070303']]) + g('lc-glass', [[0, '#fff', 0.1], [0.4, '#fff', 0.02], [1, '#fff', 0]], '0 0 1 1') + g('lc-acr', [[0, '#e9ecff', 0.15], [0.4, '#e9ecff', 0.03], [0.62, '#e9ecff', 0.12], [1, '#e9ecff', 0.03]], '0 0 1 1') +
    g('lc-hook', [[0, '#111113'], [0.45, '#5d5c60'], [0.7, '#2a2a2d'], [1, '#0c0c0e']], '0 0 1 0') +
    r('lc-screw', [[0, '#c9c5c2'], [0.6, '#827e7c'], [1, '#484543']]) + r('lc-white', [[0, '#ffffff'], [0.65, '#e7e2e1'], [1, '#b3acab']]) + r('lc-kblk', [[0, '#58585d'], [0.5, '#222225'], [1, '#0a0a0b']]) + r('lc-kgry', [[0, '#a7a3a4'], [0.6, '#757173'], [1, '#4a4749']]) + r('lc-cup', [[0, '#3a2c27'], [0.7, '#6b625e'], [1, '#8f8986']]) +
    '<pattern id="lc-grain" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M1 1h1v1h-1zM4 3h1v1h-1zM2 5h1v1h-1z" fill="#fff" fill-opacity=".05"/><path d="M5 0h1v1h-1zM0 3h1v1h-1zM5 5.5h1v1h-1z" fill="#000" fill-opacity=".16"/></pattern>' + '</defs>';
}
function lcDefsMount(doc = document) {
  if (!doc || doc.getElementById('lc-defs')) return;
  const d = doc.createElement('div'); d.innerHTML = `<svg id="lc-defs" width="0" height="0" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">${lcDefsSvg()}</svg>`;
  (doc.body || doc.documentElement).appendChild(d.firstChild);
}
// ── 오버헤드(48e) · 전기 관리가 함께 쓰는 조각 ──
// 둘레 글자 붙은 회전 셀렉터 — L: [[글, 각도]]
function _ocRot(id, cx, cy, R, L, t, fs = 9.5) {
  return L.map(([s, a]) => {
    const sn = Math.sin(a * Math.PI / 180), cs = -Math.cos(a * Math.PI / 180), an = Math.abs(sn) < 0.3 ? 'middle' : sn < 0 ? 'end' : 'start';
    return `<path d="M${(cx + sn * (R + 3)).toFixed(1)} ${(cy + cs * (R + 3)).toFixed(1)}L${(cx + sn * (R + 8)).toFixed(1)} ${(cy + cs * (R + 8)).toFixed(1)}" class="lc-ln"/>` +
      _lcT((cx + sn * (R + 13)).toFixed(1), (cy + cs * (R + 13) + 3.5).toFixed(1), fs, s, { c: 'bd', a: an });
  }).join('') +
    _lcHit(id, 'k', cx, cy, `<ellipse cx="2" cy="5" rx="${R + 2}" ry="${R + 1}" fill="#000" opacity=".45"/><circle r="${R}" fill="url(#lc-kblk)" stroke="#55545a" stroke-width="1.5"/>` +
      `<g data-lr="${id}"><path d="M${-R * 0.3} ${R * 0.62}L${-R * 0.2} ${-R * 0.9}H${R * 0.2}L${R * 0.3} ${R * 0.62}Z" fill="url(#lc-kgry)" stroke="#111"/><path d="M0 ${-R * 0.3}V${-R * 0.86}" stroke="#fff" stroke-width="3"/></g>`, { t });
}
// 이름 붙은 토글(위 · 가운데 · 아래 글)
function _ocTg(id, cx, cy, name, up, dn, t, mid = '', k = 0.72) {
  return _lcT(cx, cy - 30, 9, name, { c: 'bd' }) + `<g transform="translate(${cx} ${cy}) scale(${k})">${_lcTog(id, 0, 0, t)}</g>` +
    (up ? _lcT(cx + 16, cy - 12, 8, up, { a: 'start', c: 'bd' }) : '') + (mid ? _lcT(cx + 16, cy + 3, 8, mid, { a: 'start', c: 'bd' }) : '') + (dn ? _lcT(cx + 16, cy + 18, 8, dn, { a: 'start', c: 'bd' }) : '');
}
// 빨간 덮개 토글(GOV · SHED BUS · CUT OFF) — 덮개가 열리면 .on
function _ocGd(id, cx, cy, name, up, dn, t, k = 0.8) {
  return _lcT(cx, cy - 32, 9, name, { c: 'bd' }) + `<g transform="translate(${cx} ${cy}) scale(${k})">` + _lcHit(id, 't', 0, 0,
    `<rect x="-20" y="-30" width="40" height="60" fill="#000" fill-opacity="0"/><circle r="13" fill="#1a1a1b" stroke="#aaa6a6" stroke-width="1.6"/><circle r="8" fill="url(#lc-screw)"/>` +
    `<g class="lv up"><path d="M-4 2L-6 -19Q0 -26 6 -19L4 2Z" fill="url(#lc-lev)" stroke="#111" stroke-width=".8"/></g><g class="lv dn"><path d="M-4 -2L-6 19Q0 26 6 19L4 -2Z" fill="url(#lc-lev)" stroke="#111" stroke-width=".8"/></g>` +
    `<g class="lc-gd"><rect x="-17" y="-30" width="34" height="60" rx="4" fill="#c22a1c" fill-opacity=".82" stroke="#5a0d06" stroke-width="1.6"/><path d="M-17 -18L17 -6M-17 0L17 12M-17 18L17 30" stroke="#f2e6e4" stroke-width="3" opacity=".75"/></g>`, { t }) + '</g>' +
    _lcT(cx + 18, cy - 12, 8, up, { a: 'start', c: 'bd' }) + _lcT(cx + 18, cy + 18, 8, dn, { a: 'start', c: 'bd' });
}
// 전기 관리 패널은 계기판(48-panther.js _panElecDraw) — DC/AC 셀렉터 각도만 여기(UPPER · 계기판이 함께 쓴다)
const PAN_EL_ANG = { EXT: -120, BAT: -90, 'GEN 1': -60, 'GEN 2': -30, '~1': 0, '~2': 30, '~A': 60, '~B': 90, '~C': 120 };
function plcSvg() {
  const L = 12, M = 422, R = 620;
  return `<svg class="lc-svg" viewBox="0 0 ${LC_W} ${LC_H}" xmlns="http://www.w3.org/2000/svg">` +
    `<rect width="${LC_W}" height="${LC_H}" fill="#0b0b0c"/>` +
    _lcDoppler(L, 8) + _lcGps(L, 97) + _lcAfcs(L, 304) + _lcCtlPair(L, 495) + _lcAudio(L, 684, 'cop') + _lcArc(L, 875) + _lcAtten(L, 1128) + _lcHf(L, 1207) +
    _lcMaster(M, 8) +
    _lcCtl(M, 69, 'adf', 'ADF', { t: 'OFF · ANT · ADF · TONE', k: 'ADF 예비 주파수 — 바깥 100kHz · 안 1kHz', l: [[22, 122, 'OFF', 'middle'], [22, 110, 'ANT', 'middle'], [34, 93, 'ADF', 'middle'], [66, 93, 'TONE', 'middle']] }, [['adf:sto', 92, 106, 'STO', 'STO — 아래(예비) 주파수를 지금 기억 채널에 넣기'], ['adf:test', 92, 140, 'TEST', 'TEST']]) +
    _lcCtl(M, 242, 'atc', 'ATC', { t: 'OFF · STBY · ON · ALT', k: '코드 — 바깥 앞 두 자리 · 안 뒤 두 자리', l: [[22, 122, 'OFF', 'middle'], [22, 110, 'STBY', 'middle'], [36, 93, 'ON', 'middle'], [66, 93, 'ALT', 'middle']] }, [['atc:pre', 92, 106, 'PRE', 'PRE — 1200 으로'], ['atc:test', 92, 140, 'TEST', 'TEST']]) +
    _lcAudio(M, 415, 'pil', true) + _lcFloat(M, 816) + _lcHook(M, 957, 432) +
    _lcCdv(R, 8) +
    _lcWb(R, 345) +
    _lcTray(R, 500, 350, 346) + _lcBrk(R, 850, 350, 539) +
    _lcGyro(L, 1400) + _lcPark(M, 1400) +
    '</svg>';
}

// ── 조작 ── plcDo(이름, 방향, 안/바깥) — 교관 창은 교육생 창으로 보낸다
const PLC_HF_F = [['MODE'], [1], [0.1], [0.01], [0.001], [0.0001], ['PWR']];
const PLC_HHT = [30, 40, 60, 80, 100, 200, 300], PLC_CRHT = [100, 200, 300, 500, 1000, 1500, 2000, 2500];
const PLC_FLT = ['OFF', 'AUTO', 'MAN'], PLC_ADF = ['OFF', 'ANT', 'ADF', 'TONE'], PLC_ATC = ['OFF', 'STBY', 'ON', 'ALT'];
const plcUi = { cover: false, test: {}, act: { com: 0, nav: 0 }, cdvT: 0, sql: false, lev: {}, mch: {} };   // 저장하지 않는 것
const _plcStep = (L, cur, d) => L[_plcCl(L.indexOf(cur) + d, 0, L.length - 1)];
const _plcNav = () => { const r = _plcTry(() => window.cduRadio('nav1'), null); return r ? [+r.act, +r.stb] : [113.6, 110.5]; };
function _plcNavSet(a, b) { try { window.cduSetRadio('nav1', a, b); } catch (e) { _swallow(e); } try { if (typeof setNavRadio === 'function' && +_plcTry(() => navRadios.NAV1.freq, 0) !== a) setNavRadio('NAV1', a.toFixed(2), null); } catch (e) { _swallow(e); } }
// ── Collins XFR/MEM · STO — 기억 채널 10개(com · nav · adf) ──
//   XFR/MEM 스위치(스프링 가운데): 위 = 예비 → 사용(맞바꿈) · 아래 = 기억 채널을 하나씩 예비 줄에(1 → 10 → 1)
//   STO: 누르면 아래(예비) 주파수가 지금 기억 채널(MEM 으로 고른 채널 · 처음엔 CH 1)에 들어간다
const PLC_MEM_N = 10;
function _plcStb(k) { if (k === 'com') return panr.vhf.f[1]; if (k === 'nav') return _plcNav()[1]; const A = _plcAdf(); return A ? A.f[1] : null; }
function _plcStbSet(k, f) {
  if (k === 'com') { panr.vhf.f[1] = f; _panrSave(); _panrSync(); }
  else if (k === 'nav') _plcNavSet(_plcNav()[0], f);
  else { const A = _plcAdf(); if (A) { A.f[1] = f; try { _b206rSave(); } catch (e) { _swallow(e); } } }
}
function _plcRadOn(k) { if (k === 'com') return !!panr.vhf.on; if (k === 'nav') return !plc.navOff; const A = _plcAdf(); return !!(A && A.on); }
function plcMemStep(k) {                                          // 아래(MEM) — 다음 기억 채널을 예비 줄에
  if (!_plcRadOn(k)) return;
  const i = ((plc.memI[k] ?? -1) + 1) % PLC_MEM_N; plc.memI[k] = i;
  _plcStbSet(k, plc.mem[k][i]); plcUi.mch[k] = i + 1;
}
function plcSto(k) {                                              // STO — 누르면 아래(예비) 주파수를 지금 기억 채널에(MEM 으로 고른 채널 · 처음엔 CH 1)
  if (!_plcRadOn(k)) return;
  const i = Math.max(0, plc.memI[k] ?? -1), f = _plcStb(k);
  plc.mem[k][i] = f; plc.memI[k] = i; plcUi.mch[k] = i + 1;
  _plcToast(`${k.toUpperCase()} CH ${i + 1} ← ${k === 'adf' ? f : Number(f).toFixed(k === 'com' ? 3 : 2)} 기억`, 'ok', 1500);
}
// 예비 줄 옆 글자 — 기억 채널에서 꺼낸(또는 막 기억한) 그대로면 'CH n'
function _plcMemTxt(k) { const n = plcUi.mch[k]; return n && Math.abs(_plcStb(k) - plc.mem[k][n - 1]) < 1e-6 ? `CH ${n}` : ''; }
function _plcAdf() { return _plcTry(() => b206r.adf, null); }
function plcAtcMode() { return plc.atc2 ? 'OFF' : panr.tdr.mode === 'STBY' ? 'STBY' : panr.tdr.mode; }
// 송신 선택 — 기장 판이 CDU AUDIO 의 MIC 를 고른다
function _plcMic(m) { try { const now = typeof cduMic === 'function' ? cduMic() : null; const f = typeof CDU_ACT !== 'undefined' ? CDU_ACT.setMic : null; if (m && now !== m && f) f(m); } catch (e) { _swallow(e); } }
const _plcFd = () => { try { pansAct('fd'); } catch (e) { _swallow(e); } };
const _plcDopOk = () => { const ok = panr.dop.pwr === 'ON' && _plcBrk('DOPPLER'); if (!ok) _plcToast('DOPPLER 가 ON 이 아닙니다 — HOV · G.SPD 는 도플러 속도를 쓴다', 'warn'); return ok; };
// ── CDV 155 — 모드 켜짐 · 축 · 권장 엔벨로프(교범 9.21 · 4.2) ──
function plcCdvOn() {
  const m = {}, q = (k, f) => { m[k] = !!_plcTry(f, false); };
  q('hht', () => crhtOn && hhtOn); q('crht', () => crhtOn && !hhtOn); q('tdn', () => tdOn); q('tup', () => gaOn); q('hov', () => gspdOn && gspdRefFwd === 0 && gspdRefLat === 0); q('gspd', () => gspdOn && !(gspdRefFwd === 0 && gspdRefLat === 0));
  q('as', () => (simModeOn ? simIasOn : iasNsOn)); q('alt', () => altHoldOn || altArmed); q('vs', () => vsModeOn); q('hdg', () => hdgSelOn && !navApOn); q('nav', () => navApOn && navSrc === 'FMS'); q('loc', () => navApOn && navSrc === 'NAV1' && !!navRadios.NAV1.loc && !navBcOn); q('vora', () => navApOn && navSrc === 'NAV1' && !navRadios.NAV1.loc); q('gs', () => gsOn || gsArmed); q('bc', () => navApOn && navSrc === 'NAV1' && navBcOn);
  return m;
}
// 모드가 쓰는 채널 — 컬렉티브(4번째 축) · 사이클릭
const PLC_CDV_COLL = ['hht', 'crht', 'tdn', 'tup', 'alt', 'vs', 'gs'];
const _plcIas = () => _plcTry(() => (typeof simModeOn !== 'undefined' && simModeOn ? simAirspeed() : S.spd), 0) || 0;
const _plcVy = () => { const v = _plcTry(() => window.perfVy(), NaN); return Number.isFinite(v) && v > 30 ? v : 70; };
// ── AFCS APM 2010 / SFIM 155D(DUPLEX 4축) 모드 결합 로직 ──
//   기본: ATT(AUTO TRIM ON) · SAS(AUTO TRIM OFF) / 수평: HDG(26kt↑) · NAV · VOR · LOC(35kt↑) · HOV · GSPD /
//   수직: ALT(65kt↑ 사이클릭 · 60kt↓ 컬렉티브) · VS · IAS(30kt ~ VNE) · G/S · GA(1,000fpm · 75kt) · CR.HT(10 ~ 2,450ft) · FLY-UP · H.HT · TUP · TDN
//   지상(바퀴 접지)에서는 상위 모드를 걸지 않는다 · 선회 조화(Coordinated Turn)는 40kt 위
const PAN_AFCS = { vne: 175, iasMin: 30, hdgMin: 26, navMin: 35, coord: 40, altCyc: 65, altColl: 60, gaKt: 75, gaVs: 1000, crhtMin: 10, crhtMax: 2450,
  gsFwd: [-10, 50], gsLat: [-20, 20] };
const _plcGnd = () => _plcTry(() => typeof simModeOn !== 'undefined' && simModeOn && typeof _simOnGnd !== 'undefined' && _simOnGnd, false);   // 바퀴 접지(SIM)
const _plcVne = () => { const v = _plcTry(() => simVne(), NaN); return Number.isFinite(v) ? Math.min(PAN_AFCS.vne, v) : PAN_AFCS.vne; };
// 걸기 전 결합 조건 — 벗어나면 그 까닭(한국어) · 맞으면 ''
function plcCdvEnv(k) {
  const ias = _plcIas(), vs = Math.abs(_plcTry(() => S.vs, 0) || 0), vy = Math.round(_plcVy()), kt = v => `${Math.round(v)}kt`, U = k.toUpperCase();
  if (['hdg', 'nav', 'vora', 'loc', 'bc', 'alt', 'as', 'vs', 'gs', 'crht', 'tdn'].includes(k) && _plcGnd()) return `${U === 'VORA' ? 'VOR.A' : U} — 지상(접지)에서는 결합하지 않습니다`;
  if (k === 'hdg' && ias < PAN_AFCS.hdgMin) return `HDG — ${PAN_AFCS.hdgMin}kt 이상에서 겁니다(지금 ${kt(ias)})`;
  if ((k === 'nav' || k === 'vora' || k === 'loc' || k === 'bc') && ias < PAN_AFCS.navMin) return `${k === 'vora' ? 'VOR.A' : U} — ${PAN_AFCS.navMin}kt 이상에서 겁니다(지금 ${kt(ias)})`;
  if (k === 'gs' && !_plcTry(() => navApOn && navSrc === 'NAV1' && !!navRadios.NAV1.loc, false)) return 'G/S — LOC 를 잡은 뒤에만 겁니다';
  if (k === 'crht') { const h = _plcTry(() => selCrht, 500); if (h < PAN_AFCS.crhtMin || h > PAN_AFCS.crhtMax) return `CR.HT — ${PAN_AFCS.crhtMin} ~ ${PAN_AFCS.crhtMax.toLocaleString()}ft 에서 겁니다(설정 ${Math.round(h)}ft)`; }
  if (k === 'tdn') { if (ias < vy) return `T.DWN — Vy(${vy}kt) 넘어서 겁니다(지금 ${kt(ias)})`; if (vs > 200) return `T.DWN — 승강률 ±200ft/min 안에서 겁니다(지금 ${Math.round(vs)})`; }
  return '';
}
// ALT 를 잡는 축 — 65kt 위 사이클릭(피치) · 60kt 아래 컬렉티브(그 사이는 지난 축을 그대로 — 오락가락하지 않게)
let _plcAltAx = 'coll';
function plcAltAxis() { const ias = _plcIas(); if (ias >= PAN_AFCS.altCyc) _plcAltAx = 'cyc'; else if (ias < PAN_AFCS.altColl) _plcAltAx = 'coll'; if (!plc.cpl.coll) _plcAltAx = 'cyc'; return _plcAltAx; }
// 선회 조화(Coordinated Turn) — AFCS 가 걸려 있고 40kt 위일 때(14b-simgnd.js 볼)
function panCoordTurnOk() { return _plcIas() >= PAN_AFCS.coord; }
// FLY-UP — CR.HT · H.HT 가 목표 높이를 잡은 뒤 지나치게 내려가면(목표 − max(20ft, 20%)) 높이 모드를 풀고 비상 상승(GA)
const plcFly = { cap: false, on: 0 };
function plcAfcsTick() {
  if (!PLC_ON) return;
  const hold = _plcTry(() => crhtOn && !tdOn && !gaOn, false), tgt = _plcTry(() => selCrht, 500), ra = _plcTry(() => radarAltFt(), NaN);
  if (!hold || !Number.isFinite(ra)) { plcFly.cap = false; }
  else {
    if (Math.abs(ra - tgt) <= 20) plcFly.cap = true;
    const lim = tgt - Math.max(20, tgt * 0.2);
    if (plcFly.cap && ra < lim && !_plcGnd()) {
      plcFly.cap = false; plcFly.on = performance.now() + 8000;
      try { gaEngage(); } catch (e) { _swallow(e); }
      _plcToast(`FLY-UP — 레이더 고도 ${Math.round(ra)}ft(설정 ${Math.round(tgt)}ft) 안전 한계 이탈 · 자동 상승`, 'err', 3500);
      try { if (typeof fdrNote === 'function') fdrNote('AFCS FLY-UP'); } catch (e) { _swallow(e); }
    }
  }
  // GSPD — 지상속도 목표 범위(전후 −10 ~ +50kt · 좌우 −20 ~ +20kt)
  try { if (gspdOn) { gspdRefFwd = _plcCl(gspdRefFwd, PAN_AFCS.gsFwd[0], PAN_AFCS.gsFwd[1]); gspdRefLat = _plcCl(gspdRefLat, PAN_AFCS.gsLat[0], PAN_AFCS.gsLat[1]); } } catch (e) { _swallow(e); }
  // IAS 목표 — 30kt ~ VNE
  try { if (plcCdvOn().as) selSpd = _plcCl(selSpd, PAN_AFCS.iasMin, _plcVne()); } catch (e) { _swallow(e); }
}
// AFCS STRIP(지도 화면 위 · 48-panther.js _panMfd) — 축마다 걸린 모드 / 무장 · 기본 모드(ATT · SAS)
function panAfcsStrip() {
  const m = plcCdvOn(), arm = _plcTry(() => ({ alt: altArmed, gs: gsArmed }), {}), fly = plcFly.on > performance.now();
  const coll = !plc.cpl.coll ? '---' : fly ? 'FLY-UP' : m.tup ? 'GA' : m.tdn ? 'TDN' : m.hht ? 'H.HT' : m.crht ? 'CR.HT' : m.gs ? 'G/S' : m.vs ? 'VS' : (m.alt && !arm.alt && plcAltAxis() === 'coll') ? 'ALT' : '';
  const lat = m.hov ? 'HOV' : m.gspd ? 'GSPD' : m.loc ? 'LOC' : m.vora ? 'VOR' : m.nav ? 'NAV' : m.hdg ? 'HDG' : '';
  const basic = _plcOv('tfCyc') ? 'SAS' : 'ATT';
  const pit = (m.alt && !arm.alt && plcAltAxis() === 'cyc') ? 'ALT' : m.as ? 'IAS' : basic;
  return { coll: coll || '', lat: lat || '', pit, armC: arm.alt ? 'ALT.A' : arm.gs ? 'G/S' : '', armL: '', basic, coord: panCoordTurnOk() };
}
// CPL · F/D 선택 단추 — CPL COLL · CYCL 을 끄면 그 채널의 상위 모드가 풀린다 · F/D 는 비행지시 막대
function plcCdvSel(id) {
  if (id === 'cplC' || id === 'cplY') {
    const ax = id === 'cplC' ? 'coll' : 'cycl'; plc.cpl[ax] = !plc.cpl[ax];
    if (!plc.cpl[ax]) {
      const m = plcCdvOn();
      try {
        if (ax === 'coll') { if (altHoldOn) toggleAltHold(); if (vsModeOn) vsPush(); if (crhtOn) toggleCrht(); if (m.gs) toggleGs(); if (gaOn || tdOn) gaRelease(); }
        else { if (navApOn) toggleNavAp(); if (hdgSelOn || rollApOn) hdgRelease(); if (gspdOn) toggleGspd(); if (simIasOn && typeof simIasRelease === 'function') simIasRelease(); iasNsOn = false; }
        updateHoverBtns(); updateApInhibit();
      } catch (e) { _swallow(e); }
      _plcToast(`CPL ${ax === 'coll' ? 'COLL' : 'CYCL'} OFF — 그 채널의 커플 모드를 풀었습니다`, '', 1800);
    }
  } else {
    const ax = id === 'fdC' ? 'coll' : 'cycl'; plc.fdx[ax] = !plc.fdx[ax];
    const want = plc.fdx.coll || plc.fdx.cycl; if (_plcTry(() => pans.fd.on, false) !== want) _plcFd();
  }
  _plcSave();
}
function plcCdv(k) {
  try {
    if (k === 'test') { plcUi.cdvT = performance.now() + 3000; return; }
    if (k === 'ann') { plcUi.annT = performance.now() + 2500; return; }
    if (k === 'ck') { plcUi.ckT = performance.now() + 4000; return; }
    if (!_plcBrk('AP')) { _plcToast('AP 차단기가 당겨져 있습니다', 'warn'); return; }
    // 걸 때만 따진다(이미 걸린 모드를 누르면 푼다)
    if (!plcCdvOn()[k]) {
      if (_plcOv('ap1') && _plcOv('ap2')) { _plcToast('모드를 걸려면 오토파일럿 LANE 이 하나라도 ON 이어야 합니다', 'warn', 2500); return; }
      const ax = PLC_CDV_COLL.includes(k) ? 'coll' : 'cycl';
      if (!plc.cpl[ax] && k !== 'tup') { _plcToast(`CPL ${ax === 'coll' ? 'COLL' : 'CYCL'} 이 꺼져 있습니다 — 먼저 ON`, 'warn', 2200); return; }
      const why = plcCdvEnv(k); if (why) { _plcToast(why, 'warn', 3000); return; }
    }
    if (k === 'hht') {
      if (crhtOn && hhtOn) toggleCrht();
      else if ((S.spd || 0) > 60) _plcToast('H.HT 는 60kt 아래에서 겁니다', 'warn');
      else { const keep = selCrht; if (!crhtOn) toggleCrht(); selCrht = keep; hhtOn = true; if (typeof updateHoverBtns === 'function') updateHoverBtns(); }
    }
    else if (k === 'crht') crhtPush();
    else if (k === 'tdn') tdhEngage();
    else if (k === 'tup') { if (gaOn) gaRelease(); else gaEngage(); }
    else if (k === 'hov') { if (gspdOn) toggleGspd(); else if (_plcDopOk()) { toggleGspd(); if (gspdOn) { gspdRefFwd = 0; gspdRefLat = 0; plcUi.hov = true; } } }
    else if (k === 'gspd') { if (gspdOn) toggleGspd(); else if (_plcDopOk()) { toggleGspd(); plcUi.hov = false; if (gspdOn && Math.abs(S.spd || 0) < 60) { gspdRefFwd = Math.round(S.spd || 0); } } }
    else if (k === 'as') { if (!plcCdvOn().as) { try { fcpPre.ias = false; } catch (e) { _swallow(e); } } fcpSync('ias'); try { if (iasModeOn()) selSpd = Math.round(selSpd); } catch (e) { _swallow(e); } }   // 걸 때의 속도가 기준(1kt 단위)(노브로 미리 고른 값은 쓰지 않는다)
    else if (k === 'alt') toggleAltHold();
    else if (k === 'vs') vsPush();
    else if (k === 'hdg') fcpSync('hdg');
    else if (k === 'gs') toggleGs();
    else if (k === 'nav') { if (!navApOn && navSrc !== 'FMS') setNavSrc('FMS'); toggleNavAp(); }
    else if (k === 'loc' || k === 'vora') { if (navBcOn && navApOn) { navBcOn = false; return; } if (!navApOn && navSrc !== 'NAV1') setNavSrc('NAV1'); toggleNavAp(); }   // B/C 에서 LOC 를 누르면 전방 코스로
    else if (k === 'bc') {
      // B/C(백코스) — LOC 주파수일 때만 · 걸려 있으면 푼다 · LOC 가 걸려 있으면 백코스로 바꾼다. G/S 는 쓰지 않는다
      if (navBcOn && navApOn) { toggleNavAp(); return; }
      if (!_plcTry(() => navRadios.NAV1.loc, false)) { _plcToast('B/C — NAV1 에 LOC 주파수를 넣으십시오', 'warn', 2500); return; }
      if (navSrc !== 'NAV1') setNavSrc('NAV1');
      if (!navApOn) toggleNavAp();
      navBcOn = true;
      try { if (gsOn || gsArmed) toggleGs(); } catch (e) { _swallow(e); }
    }
  } catch (e) { _swallow(e); }
}
function plcDo(id, d = 1, inner = true) {
  const p = id.split(':'), up = d > 0;
  if (p[0] === 'gps') panrAct(id);
  else if (p[0] === 'brk' || p[0] === 'wb') pansAct(id);
  else if (p[0] === 'cdv') plcCdv(p[1]);
  else if (id === 'gpsOn') { if ((d > 0) !== panr.gps.on) panrAct('gps:pwr'); }
  else if (id === 'gpsMenu') panrAct(up ? 'gps:up' : 'gps:dn');
  // DOPPLER
  else if (id === 'dopPwr' || id === 'dopTest') { const k = id === 'dopPwr' ? 'pwr' : 'test', L = id === 'dopPwr' ? ['SIL', 'OFF', 'ON'] : ['GROUND', 'OFF', 'FLIGHT']; panr.dop[k] = _plcStep(L, panr.dop[k], d); _panrSave(); }
  else if (id === 'dopSea') panrAct('dop:sea');
  else if (id === 'dopCal') plc.cal = !plc.cal;
  // AFCS
  else if (id === 'lane1') _plcOvFlip('ap1'); else if (id === 'lane2') _plcOvFlip('ap2');
  else if (id === 'sas') { if (up === _plcOv('tfCyc')) _plcOvFlip('tfCyc'); }
  else if (/^tr[PRY]$/.test(id)) { const n = { P: 'atPitch', R: 'atRoll', Y: 'atYaw' }[id[2]]; if (up === _plcOv(n)) _plcOvFlip(n); }
  else if (id === 'laneTest') { if (up && d) panrAct('lane:test'); }
  else if (id === 'lanePush') panrAct('lane:test');
  else if (id === 'turb') plc.turb = up ? 'NORM' : 'TURB';
  else if (id === 'spareSw') plc.spare = up ? 'ON' : 'OFF';
  else if (id === 'master') plc.master = plc.master === 'PIL' ? 'COP' : 'PIL';
  // COM · NAV
  // XFR/MEM — 위로 밀면 XFR · 아래로 밀면 MEM(스프링 — 놓으면 가운데 · plcUp)
  else if (/^(com|nav|adf):xfr$/.test(id)) {
    plcUi.lev[p[0]] = up ? 'up' : 'dn';
    if (!up) plcMemStep(p[0]);
    else if (p[0] === 'com') panrAct('vhf:flip');
    else if (p[0] === 'nav') { if (!plc.navOff) { const [a, b] = _plcNav(); _plcNavSet(b, a); } }
    else { const A = _plcAdf(); if (A && A.on) { A.f.reverse(); try { _b206rSave(); } catch (e) { _swallow(e); } } }
  }
  else if (/^(com|nav|adf):sto$/.test(id)) plcSto(p[0]);
  else if (id === 'com') {
    if (plcUi.act.com > performance.now()) { const f = _plcTry(() => _comTune(panr.vhf.f[0], !inner, d), null); if (f && panr.vhf.on) { panr.vhf.f[0] = f; plcUi.act.com = performance.now() + 8000; _panrSave(); _panrSync(); } }
    else panrKnob('vhf', d, !inner);
  }
  else if (id === 'comSel') { if (d > 0 && !panr.vhf.on) panrAct('vhf:pwr'); else if (d > 0) plc.comSq = true; else if (plc.comSq) plc.comSq = false; else if (panr.vhf.on) panrAct('vhf:pwr'); }
  else if (id === 'nav') { if (plc.navOff) return; const [a, b] = _plcNav(), act = plcUi.act.nav > performance.now(), f = _plcTry(() => _navTune(act ? a : b, !inner, d), null); if (f) { if (act) { plcUi.act.nav = performance.now() + 8000; _plcNavSet(f, b); } else _plcNavSet(a, f); } }
  else if (id === 'navSel') plc.navOff = d < 0;
  else if ((p[0] === 'com' || p[0] === 'nav') && p[1] === 'act') plcUi.act[p[0]] = plcUi.act[p[0]] > performance.now() ? 0 : performance.now() + 8000;
  else if (p[1] === 'test' && p[0] !== 'cdv' && p[0] !== 'fu') plcUi.test[p[0]] = performance.now() + 2000;
  // ADF(RMI 바늘이 b206r.adf 를 읽는다 — 25-b206panel.js)
  else if (p[0] === 'adf' || id === 'adfSel') {
    const A = _plcAdf(); if (!A) return;
    if (id === 'adfSel') { const m = _plcStep(PLC_ADF, !A.on ? 'OFF' : A.bfo ? 'TONE' : A.mode, d); A.on = m !== 'OFF'; A.mode = m === 'ANT' ? 'ANT' : 'ADF'; A.bfo = m === 'TONE'; }
    else if (id === 'adf' && A.on) { const v = A.f[1] + d * (inner ? 1 : 100); A.f[1] = v > 1799 ? 190 : v < 190 ? 1799 : v; }
    try { _b206rSave(); } catch (e) { _swallow(e); }
  }
  // ATC
  else if (id === 'atcSel') { const m = _plcStep(PLC_ATC, plcAtcMode(), d); plc.atc2 = m === 'OFF' ? 1 : 0; panrAct('tdr:m:' + (m === 'OFF' ? 'STBY' : m)); }
  else if (id === 'atc') { const hi = !inner, i = hi ? 0 : 2, v = parseInt(panr.tdr.code.slice(i, i + 2), 8), n = (((v + d) % 64) + 64) % 64, s = n.toString(8).padStart(2, '0'); panr.tdr.code = hi ? s + panr.tdr.code.slice(2) : panr.tdr.code.slice(0, 2) + s; _panrSave(); _panrSync(); }
  else if (id === 'atc:idt') { if (!plc.atc2) panrAct('tdr:idt'); }
  else if (id === 'atc:pre') panrAct('tdr:vfr');
  // ARC-210
  else if (p[0] === 'arc') arcAct('u1', p[1]);
  else if (id === 'arcPush') arcAct('u1', 'crs');
  else if (id === 'arcVol') { arcKnob('u1', 'vol', d); }
  else if (id === 'arcSq') arcPull('u1', 'sq'); else if (id === 'arcPullOp') arcPull('u1', 'op'); else if (id === 'arcPullFrq') arcPull('u1', 'frq');
  else if (id === 'arcCrs') arcKnob('u1', 'crs', d); else if (id === 'arcOp') arcKnob('u1', 'op', d); else if (id === 'arcFrq') arcKnob('u1', 'frq', d);
  else if (id === 'atten') plc.atten = _plcStep(['OFF', 'AUTO', 'SEVERE'], plc.atten, d);
  // HF
  else if (id === 'hfVol') { if (inner) { plc.hf.vol = _plcCl(plc.hf.vol + d, 0, 10); if ((plc.hf.vol > 0) !== panr.hf.on) panrAct('hf:pwr'); } else plc.hf.sql = _plcCl(plc.hf.sql + d, 0, 10); }
  else if (id === 'hfDsbl') plcUi.sql = !plcUi.sql;
  else if (id === 'hfChan') { if (panr.hf.on) { const n = _plcTry(() => PAN_HF_CH.length, 1); pans.hf.ch = d > 0 ? pans.hf.ch : (pans.hf.ch - 2 + n * 2) % n; pansAct('hfch'); } }
  else if (id === 'hfLd') { plc.hf.cur = 1; if (panr.hf.on) try { panHfRetune(); } catch (e) { _swallow(e); } }
  else if (id === 'hfCur') {
    if (!inner) plc.hf.cur = _plcCl(plc.hf.cur + d, 0, PLC_HF_F.length - 1);
    else if (panr.hf.on) {
      const f = PLC_HF_F[plc.hf.cur][0];
      if (f === 'MODE') panrAct('hf:mode'); else if (f === 'PWR') plc.hf.pwr = _plcCl(plc.hf.pwr + d, 0, 2);
      else { panr.hf.f = _plcCl(+(panr.hf.f + d * f).toFixed(4), 2, 29.9999); try { panHfRetune(); } catch (e) { _swallow(e); } _panrSave(); }
    }
  }
  // EMERG FLOAT
  else if (id === 'fltSel') { const n = _plcStep(PLC_FLT, plc.fltMode, d); if (n !== plc.fltMode) { plc.fltMode = n; plcFloatTick(true); } }
  else if (id === 'fltGuard') { if (!plcUi.cover) { plcUi.cover = true; plcUi.coverT = performance.now() + 6000; } else { plcUi.cover = false; try { panGripPress('float'); } catch (e) { _swallow(e); } } }
  else if (id === 'fu:test') { plcUi.fuTest = performance.now() + 2500; }   // FUEL TEST — 등 시험(2.5초)
  else if (id === 'fu:jet1' || id === 'fu:jet2') {   // FUEL JET — 덮개(한 번) → 스위치
    const n = id.slice(-1), ck = 'jetCov' + n;
    if (pano.fuel['jet' + n] === 'ON') { if (!up) { pano.fuel['jet' + n] = 'OFF'; plcUi[ck] = 0; _panoSave(); } }
    else if (!(plcUi[ck] > performance.now())) plcUi[ck] = performance.now() + 6000;
    else if (up) { pano.fuel['jet' + n] = 'ON'; _panoSave(); _plcToast(`FUEL JET ${n} — ${n === '1' ? '앞(1)' : '뒤(2)'} 묶음 연료 배출 중`, 'warn', 2500); }
  }
  else if (id === 'fu:xfer') panrAct('fuel:xfer:' + _plcStep(['R', 'OFF', 'L'], pano.fuel.xfer, d));   // 왼쪽(+) ⇐ · 오른쪽(−) ⇒
  else if (p[0] === 'fu') { const k = p[1], isOn = pano.fuel[k] === 'ON'; if (up !== isOn) panrAct('fuel:' + k); }
  else if (id === 'elt') { const n = _plcStep(['OFF', 'ARM', 'ON'], panr.elt, d); if (n !== panr.elt) panrAct('elt:' + n); }
  else if (id === 'hook') { plc.nwLock = !plc.nwLock; try { uiToast(plc.nwLock ? 'NOSE WHEEL LOCKED — 앞바퀴 고정(곧게)' : 'NOSE WHEEL FREE — 앞바퀴 자유(택시 선회)', '', 1800); } catch (e) { _swallow(e); } }
  else if (id === 'hookArm') { try { if (typeof panSysHit === 'function') panSysHit('harpoon'); } catch (e) { _swallow(e); } }
  // DIRECT GYRO 1(기장 HSI — hdgRef) · 2(부조종사 쪽 상태)
  else if (id === 'dg1') { const want = up ? 'MG' : 'DG'; try { if (typeof hdgRef !== 'undefined' && hdgRef !== want && typeof toggleHdgRef === 'function') toggleHdgRef(); } catch (e) { _swallow(e); } }
  else if (id === 'dg2') plc.gyro.m2 = up ? 'MG' : 'DG';
  else if (id === 'leftLt') plc.leftLt = up ? 'PIL' : 'COP';
  else if (id === 'dgL1' || id === 'dgR1') { try { if (typeof dgAdjust === 'function') dgAdjust(id === 'dgL1' ? -1 : 1); } catch (e) { _swallow(e); } }
  else if (id === 'dgL2' || id === 'dgR2') { if (plc.gyro.m2 === 'DG') plc.gyro.e2 = (plc.gyro.e2 + (id === 'dgL2' ? -1 : 1) + 360) % 360; }
  // PARKING — 주기 브레이크(스페이스 두 번과 같은 것)
  else if (id === 'park') { try { if (typeof simParkBrake !== 'undefined') simParkBrake = !simParkBrake; } catch (e) { _swallow(e); } }
  // 커플러
  // H.HT · CR.HT 노브 — 한 칸이 10ft(10 단위로 맞춰 옮긴다 · 누르고 있으면 빨라진다 — 아래 _plcDown). 눈금 범위 안에서
  else if (id === 'hhtK') { selHht = _plcStep10(selHht, d, PLC_HHT[0], PLC_HHT[PLC_HHT.length - 1]); }
  else if (id === 'crhtK') { selCrht = _plcStep10(selCrht, d, PLC_CRHT[0], PLC_CRHT[PLC_CRHT.length - 1]); try { fcpPre.crht = true; } catch (e) { _swallow(e); } }
  else if (id === 'cplC' || id === 'cplY' || id === 'fdC' || id === 'fdY') plcCdvSel(id);
  else if (id === 'cdv:dim') plc.cdvDim = _plcCl((plc.cdvDim ?? 8) + d, 0, 10);
  // 오디오
  else if (p[0] === 'cop' || p[0] === 'pil') {
    const A = plc.aud[p[0]];
    if (p[1] === 'v') {
      if (inner && d === 0) { const t = PLC_AUD.find(x => x[0] === p[2]); if (t[2]) { A.mic = t[2]; if (p[0] === 'pil') _plcMic(t[2]); } }
      else { A.vol[p[2]] = _plcCl(A.vol[p[2]] + d, 0, 10); if (p[2] === 'uhf' && p[0] === 'pil') try { window.cduSetUvhfVol(A.vol.uhf * 10); } catch (e) { _swallow(e); } }
    }
    else if (p[1] === 'l') A.lis[p[2]] = !A.lis[p[2]];
    else if (p[1] === 'sel') A.sel = A.sel === 'N' ? 'EMER' : 'N';
    else if (p[1] === 'ptt') { if (d < 0) { if (p[0] === 'pil') _plcMic(A.mic); try { radioPtt(true); } catch (e) { _swallow(e); } plcUi.ptt = p[0]; } }
  }
  _plcSave(); plcRender();
}
function plcUp(id) {                                             // 스프링 스위치를 놓는다(RAD 송신 · TEST · XFR/MEM)
  if (/:xfr$/.test(id)) plcUi.lev[id.split(':')[0]] = 'mid';
  if (/:ptt$/.test(id)) { if (plcUi.ptt) try { radioPtt(false); } catch (e) { _swallow(e); } plcUi.ptt = null; }
  plcRender();
}
// 눈금 노브 — 지금 값에서 다음 눈금으로
// 10ft 한 칸 — 10 단위가 아니면(지금 높이로 건 1,237 등) 먼저 그쪽 10 단위로(▲ 1,240 · ▼ 1,230)
function _plcStep10(v, d, lo, hi) { const n = d > 0 ? Math.floor(v / 10) * 10 + 10 : Math.ceil(v / 10) * 10 - 10; return Math.max(lo, Math.min(hi, n)); }

// ── 다시 그리기(바뀐 것만) ──
let _plcRoot = null, _plcIdx = null;
function _plcIndex() {
  const q = (a) => { const m = {}; _plcRoot.querySelectorAll(`[data-${a}]`).forEach(e => { const k = e.getAttribute('data-' + a); (m[k] = m[k] || []).push(e); }); return m; };
  _plcIdx = { d: q('ld'), d7: q('ld7'), s: q('l7'), l: q('ll'), r: q('lr'), c: q('lc'), cap: q('lcap') };
}
function plcRender() {
  if (!_plcRoot || !_plcIdx) return;
  const I = _plcIdx, now = performance.now(), pw = _plcPwr();
  const txt = (k, t) => {
    const g7 = I.d7[k], ok = !!g7 && _lc7Ok(t);   // 숫자 글자창 — 일곱 조각으로 그릴 수 있으면 조각으로 · 아니면 주황 글자로
    (I.d[k] || []).forEach(e => { if (e._t !== t) { e._t = t; e.innerHTML = t; } if (g7 && e._h !== ok) { e._h = ok; e.classList.toggle('ld-hid', ok); } });   // 글은 늘 넣어 둔다(읽기 · 검사) — 조각으로 그리면 감춘다
    (g7 || []).forEach(e => { const v = ok ? t : ''; if (e._t !== v) { e._t = v; e.innerHTML = v === '' ? '' : _lc7Txt(v, e.dataset.a); } });
  };
  const seg = (k, t) => (I.s[k] || []).forEach(e => { if (e._t !== t) { e._t = t; e.innerHTML = t === '' ? '' : _lc7(t); } });
  const lamp = (k, on) => (I.l[k] || []).forEach(e => e.classList.toggle('on', !!on));
  const cap = (k, on) => (I.cap[k] || []).forEach(e => e.classList.toggle('on', !!on));
  const rot = (k, a) => (I.r[k] || []).forEach(e => { if (e._a !== a) { e._a = a; e.setAttribute('transform', `rotate(${a})`); } });
  const tog = (k, p) => (I.c[k] || []).forEach(e => { if (e.dataset.p !== p) e.dataset.p = p; });
  const on = (k, v) => (I.c[k] || []).forEach(e => e.classList.toggle('on', !!v));
  // DIRECT GYRO · PARKING
  { const dg1 = _plcTry(() => hdgRef === 'DG', false); tog('dg1', dg1 ? 'dn' : 'up'); tog('dg2', plc.gyro.m2 === 'DG' ? 'dn' : 'up'); lamp('dg1l', pw && dg1); lamp('dg2l', pw && plc.gyro.m2 === 'DG');
    const pk = _plcTry(() => !!simParkBrake, false); rot('parkH', pk ? 90 : 0); txt('parkS', pk ? 'SET' : 'OFF'); rot('leftLt', plc.leftLt === 'COP' ? -40 : 40); }
  // DOPPLER
  const D = panr.dop, dopOn = pw && _plcBrk('DOPPLER') && D.pwr !== 'OFF';
  tog('dopPwr', D.pwr === 'ON' ? 'up' : D.pwr === 'OFF' ? 'mid' : 'dn'); tog('dopTest', D.test === 'FLIGHT' ? 'up' : D.test === 'OFF' ? 'mid' : 'dn');
  cap('sea', dopOn && (D.sea || D.test !== 'OFF')); cap('land', dopOn && (!D.sea || D.test !== 'OFF')); cap('dopmem', dopOn && (D.pwr === 'SIL' || D.test !== 'OFF')); rot('dopCal', plc.cal ? 60 : -40);
  // GPS
  const gOn = pw && panr.gps.on && _plcBrk('GPS'), gt = gOn ? panrGpsText() : ['', ''], esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  txt('gps1', esc(gt[0])); txt('gps2', esc(gt[1])); rot('gpsOn', panr.gps.on ? 40 : -110);
  ['NAV', 'WPT', 'NRST', 'DTO', 'FPL', 'CALC', 'AUX', 'MSG'].forEach(k => on('gps:' + k, gOn && panr.gps.page === k));
  // AFCS
  const ax = _plcTry(() => afcsAxes(), null), brkAp = _plcBrk('AP'), tst = now < panr.lane.test;
  const l1 = pw && brkAp && !!ax && ax.ap1 && !ax.fail, l2 = pw && brkAp && !!ax && ax.ap2 && !ax.fail;
  const sasA = ax ? ax.sas : [true, true, true], axs = { P: sasA[2], R: sasA[1], Y: sasA[1] };
  ['P', 'R', 'Y'].forEach(k => [[1, l1], [2, l2]].forEach(([n, ok]) => { const g = ok && !axs[k]; lamp(`an${n}${k}g`, pw && (tst || g)); lamp(`an${n}${k}a`, pw && (tst || !g)); }));
  on('lane1', !_plcOv('ap1')); on('lane2', !_plcOv('ap2'));
  tog('laneTest', tst ? 'up' : 'dn'); tog('turb', plc.turb === 'NORM' ? 'up' : 'dn'); tog('spareSw', plc.spare === 'ON' ? 'up' : 'dn'); tog('sas', _plcOv('tfCyc') ? 'dn' : 'up');
  tog('trP', _plcOv('atPitch') ? 'dn' : 'up'); tog('trR', _plcOv('atRoll') ? 'dn' : 'up'); tog('trY', _plcOv('atYaw') ? 'dn' : 'up');
  lamp('lmP', pw && (tst || _plcOv('atPitch'))); lamp('lmR', pw && (tst || _plcOv('atRoll'))); lamp('lmY', pw && (tst || _plcOv('atYaw'))); lamp('lmC', pw && (tst || !l1 || !l2));
  seg('afcs', !pw ? '' : tst ? '8' : !ax || ax.fail ? 'F' : ax.apOff ? '-' : 'A');
  rot('master', plc.master === 'PIL' ? 0 : 180);
  // COM · NAV
  const tcom = now < (plcUi.test.com || 0), tnav = now < (plcUi.test.nav || 0), cOn = pw && panr.vhf.on && _plcBrk('VHF'), nOn = pw && !plc.navOff, nf = _plcNav();
  const fmt = f => Number(f).toFixed(2);
  seg('comA', !cOn ? '' : tcom ? '888.88' : fmt(panr.vhf.f[0])); seg('comB', !cOn ? '' : plcUi.act.com > now ? '------' : fmt(panr.vhf.f[1])); txt('comM', cOn ? (plcUi.act.com > now ? 'ACT' : _plcMemTxt('com') || (plc.comSq ? 'SQ' : '')) : '');
  seg('navA', !nOn ? '' : tnav ? '888.88' : fmt(nf[0])); seg('navB', !nOn ? '' : plcUi.act.nav > now ? '------' : fmt(nf[1])); txt('navM', nOn ? (plcUi.act.nav > now ? 'ACT' : _plcMemTxt('nav')) : '');
  rot('comSel', !panr.vhf.on ? -55 : plc.comSq ? 45 : 0); rot('navSel', plc.navOff ? -55 : 10);
  // ADF · ATC
  const A = _plcAdf(), aOn = pw && A && A.on; seg('adfA', aOn ? (now < (plcUi.test.adf || 0) ? '8888' : String(A.f[0]).padStart(4, ' ')) : ''); seg('adfB', aOn ? String(A.f[1]).padStart(4, ' ') : ''); txt('adfM', aOn ? (_plcMemTxt('adf') || (A.bfo ? 'TONE' : A.mode)) : '');
  ['com', 'nav', 'adf'].forEach(k => tog(k + ':xfr', plcUi.lev[k] || 'mid'));
  rot('adfSel', !A || !A.on ? -100 : A.bfo ? 35 : A.mode === 'ANT' ? -75 : -35);
  const am = plcAtcMode(), tOn = pw && am !== 'OFF' && _plcBrk('TDR'), idt = now < panr.tdr.idt, rep = am !== 'STBY' && (idt ? Math.floor(now / 300) % 2 === 0 : Math.floor(now / 1500) % 2 === 0);
  seg('atcA', tOn ? (now < (plcUi.test.atc || 0) ? '8888' : panr.tdr.code) : ''); seg('atcB', tOn && am === 'ALT' ? String(Math.max(0, Math.round(_plcTry(() => S.alt, 0) / 100))).padStart(3, '0') : ''); txt('atcM', tOn ? `${am}${idt ? ' ID' : rep ? ' R' : ''}` : '');
  rot('atcSel', { OFF: -100, STBY: -75, ON: -25, ALT: 35 }[am]);
  // 오디오
  ['cop', 'pil'].forEach(w => {
    const a = plc.aud[w]; let mic = a.mic; if (w === 'pil') mic = _plcTry(() => cduMic(), mic);
    PLC_AUD.forEach(([k, , m]) => { rot(`${w}:v:${k}`, (a.vol[k] - 5) * 27); on(`${w}:v:${k}`, m && m === mic); });
    Object.keys(a.lis).forEach(k => { on(`${w}:l:${k}`, a.lis[k]); lamp(`${w}l${k}`, a.lis[k]); });
    rot(`${w}:sel`, a.sel === 'N' ? -16 : 16); tog(`${w}:ptt`, plcUi.ptt === w ? 'dn' : 'mid');
  });
  // ARC-210
  const ad = _plcTry(() => arcDisplay('u1'), null), u1 = _plcTry(() => arc.u1, null);
  if (ad && u1) {
    const off = !pw || ad.off; txt('arcCh', off ? '' : ad.chCur ? `<tspan class="cur">${ad.ch}</tspan>` : (ad.ch || ''));
    let f = ad.l1 || ''; if (!off && ad.curIdx != null) { const s = f.padStart(7, '0'), q = [0, 1, 2, 4, 5][ad.curIdx], wd = ad.curIdx === 4 ? 2 : 1; f = `${s.slice(0, q)}<tspan class="cur">${s.slice(q, q + wd)}</tspan>${s.slice(q + wd)}`; }
    txt('arcF', off ? '' : f); txt('arcS', off ? '' : esc((ad.l2 || '').slice(0, 26)));
    const AO = [-84, -48, -14, 26, 62, 104, 240], AF = [-118, -82, -46, 4, 42, 78, 116];
    rot('arcOp', AO[ARC_OP.indexOf(u1.op)]); rot('arcFrq', AF[ARC_FRQ.indexOf(u1.frq)]); rot('arcVol', (u1.vol - 50) * 2.7);
    on('arcPullOp', u1.pull.op); on('arcPullFrq', u1.pull.frq); on('arcSq', u1.sqOff);
  }
  tog('atten', plc.atten === 'SEVERE' ? 'up' : plc.atten === 'AUTO' ? 'mid' : 'dn'); lamp('atten', pw && plc.atten === 'SEVERE');
  // HF
  const hOn = pw && panr.hf.on && _plcBrk('HF'), tune = _plcTry(() => now < pans.hf.tune, false), cur = plc.hf.cur;
  txt('hfO', hOn ? (tune ? 'TUNE' : plcUi.sql ? 'DSBL' : 'T/R') : ''); txt('hfM', hOn ? (cur === 0 ? `<tspan class="cur">${panr.hf.mode}</tspan>` : panr.hf.mode) : '');
  if (hOn) { const s = panr.hf.f.toFixed(4).padStart(7, '0'), q = [null, 1, 3, 4, 5, 6][cur]; txt('hfF', q != null ? `${s.slice(0, q)}<tspan class="cur">${s[q]}</tspan>${s.slice(q + 1)}` : s); const pwr = ['LO', 'MED', 'HI'][plc.hf.pwr]; txt('hfP', cur === 6 ? `<tspan class="cur">${pwr}</tspan>` : pwr); } else { txt('hfF', ''); txt('hfP', ''); }
  rot('hfVol', ((panr.hf.on ? plc.hf.vol : 0) - 5) * 27); rot('hfCur', cur * 40 - 120);
  // 부주 · 고리
  const arm = panr.float === 'ARMED'; rot('fltSel', { OFF: -135, AUTO: -70, MAN: -40 }[plc.fltMode] ?? -135);
  if (plcUi.cover && now > (plcUi.coverT || 0)) plcUi.cover = false;
  on('fltGuard', plcUi.cover); lamp('flt1', pw && arm); lamp('flt2', pw && arm);   // 1 · 2 — 점화 회로에 전기가 들어오면(교범)
  { const hp = _plcTry(() => pans.harp, 'OFF'); rot('nwH', plc.nwLock ? 90 : 0); txt('nwS', plc.nwLock ? 'LOCKED' : 'FREE'); cap('hk1', pw && hp !== 'OFF'); cap('hk2', pw && hp !== 'OFF'); }
  // 커플러
  const m = plcCdvOn(), ann = now < (plcUi.annT || 0);
  const ct = now < plcUi.cdvT; Object.keys(m).forEach(k => lamp('cdv' + k, pw && brkAp && (ct || ann || m[k])));
  const fdOn = _plcTry(() => pans.fd.on, false); if (!fdOn && (plc.fdx.coll || plc.fdx.cycl)) { plc.fdx.coll = plc.fdx.cycl = false; } else if (fdOn && !plc.fdx.coll && !plc.fdx.cycl) { plc.fdx.coll = plc.fdx.cycl = true; }   // 다른 곳(FD 단추)에서 켜고 끈 것도
  on('cplC', pw && brkAp && (ann || ct || plc.cpl.coll)); on('cplY', pw && brkAp && (ann || ct || plc.cpl.cycl)); on('fdC', pw && (ann || ct || plc.fdx.coll)); on('fdY', pw && (ann || ct || plc.fdx.cycl));
  const ck = now < (plcUi.ckT || 0), cfail = !brkAp || !ax || !!ax.fail || (_plcOv('ap1') && _plcOv('ap2')); lamp('cdvfail', pw && (ann || ct || (ck && cfail)));   // CHECK/FAIL
  rot('cdv:dim', ((plc.cdvDim ?? 8) - 5) * 27);
  rot('hhtK', _plcDial(PLC_HHT, [-20, 30, 65, 100, 170, 240, 290], _plcTry(() => selHht, 50))); rot('crhtK', _plcDial(PLC_CRHT, [35, 62, 90, 118, 178, 238, 270, 302], _plcTry(() => selCrht, 500)));
  txt('cdv', !pw ? '' : ck ? (!brkAp ? 'FAIL CB AP' : !ax || ax.fail ? 'FAIL AFCS' : _plcOv('ap1') && _plcOv('ap2') ? 'FAIL LANE' : 'CHECK OK') : !brkAp ? '' : ct ? '8888888888' : m.hht || m.tdn ? `H.HT ${Math.round(selHht)}` : m.crht ? `CR.HT ${Math.round(selCrht)}` : m.alt ? `ALT ${Math.round(selAlt)}` : m.vs ? `VS ${Math.round(selVS)}` : '');
  // 사진 밖 장비
  const F = _plcTry(() => pano.fuel, {}), fq = k => _plcTry(() => pans.fuel[k] < 60, false);
  const ft = now < (plcUi.fuTest || 0);   // FUEL TEST — 모든 등이 켜진다
  ['p1', 'p2', 'p3', 'p4', 'add'].forEach(k => tog('fu:' + k, F[k] === 'ON' ? 'up' : 'dn'));
  [1, 2].forEach(n => { tog('fu:jet' + n, F['jet' + n] === 'ON' ? 'up' : 'dn'); on('fu:jet' + n, F['jet' + n] === 'ON' || (plcUi['jetCov' + n] || 0) > now); lamp('fuJ' + n, pw && (ft || F['jet' + n] === 'ON')); lamp('fuF' + n, pw && ft); }); tog('fu:xfer', F.xfer === 'L' ? 'up' : F.xfer === 'R' ? 'dn' : 'mid');
  lamp('fuQ1', pw && (ft || fq('fwd'))); lamp('fuQ2', pw && (ft || fq('aft'))); lamp('fuP1', pw && (ft || (F.p1 !== 'ON' && F.p3 !== 'ON'))); lamp('fuP2', pw && (ft || (F.p2 !== 'ON' && F.p4 !== 'ON'))); { const fl = _plcTry(() => panXferFlow(), 0); lamp('fuXL', pw && (ft || fl === 1)); lamp('fuXR', pw && (ft || fl === 2)); }   // 연료가 흐르는 쪽 화살표만 녹색
  tog('elt', panr.elt === 'ON' ? 'up' : panr.elt === 'ARM' ? 'mid' : 'dn'); lamp('elt', panr.elt === 'ON' && Math.floor(now / 500) % 2 === 0);
  // W&B
  const wbv = _plcTry(() => panWb(), null), WB = _plcTry(() => pans.wb, null);
  if (wbv && WB) {
    txt('wbcrew', String(WB.crew)); txt('wbpax', String(WB.pax)); txt('wbcargo', String(WB.cargo));
    const fu = _plcTry(() => Math.round(pans.fuel.fwd + pans.fuel.aft), 0);
    txt('wbS', `GW ${Math.round(wbv.gw)}kg${wbv.over ? ' ▲MTOW' : ''} · CG ${wbv.cg.toFixed(2)}m${wbv.cgOk ? '' : ' ▲'} · FUEL ${fu}kg`);
  }
  // 차단기
  Object.keys(I.c).forEach(k => { if (k.startsWith('brk:')) on(k, _plcTry(() => !!pans.brk[k.slice(4)], false)); });
  // 조명 — 밤이면 판이 어두워지고 글자만 남는다(오버헤드 조명 노브 pano.lt)
  const tod = _plcTry(() => env.tod, 'DAY'), lt = _plcTry(() => (+pano.lt.plt + +pano.lt.cplt) / 20, 0.6);
  _plcRoot.parentNode.style.setProperty('--lc-k', tod === 'NIGHT' ? Math.round(16 + lt * 22) + '%' : tod === 'DUSK' ? Math.round(45 + lt * 35) + '%' : '100%');
  _plcRoot.classList.toggle('night', tod === 'NIGHT');
}
function _plcDial(V, A, v) { for (let i = 1; i < V.length; i++) if (v <= V[i]) { const t = _plcCl((v - V[i - 1]) / (V[i] - V[i - 1]), 0, 1); return Math.round(A[i - 1] + (A[i] - A[i - 1]) * t); } return A[A.length - 1]; }

// ── 누름 ──
let _plcHold = null, _plcRep = null, _plcMom = null;
let _plcAcc = null;   // 누르고 있으면 빨라지는 노브(H.HT · CR.HT — 48-panther.js panAccel)
function _plcStop() { if (_plcAcc) { _plcAcc.on = false; _plcAcc.stop(); _plcAcc = null; } clearTimeout(_plcHold); clearInterval(_plcRep); _plcHold = _plcRep = null; if (_plcMom) { const id = _plcMom; _plcMom = null; plcUp(id); } }
// 누른 자리 — 컨트롤 가운데에서의 어긋남(눕힌 판은 되돌려서) · 반지름 비
function _plcPos(el, e) {
  const r = (el.querySelector(':scope > circle') || el).getBoundingClientRect();   // 몸통(첫 원)이 기준 — 돌아가는 바늘이 상자를 키우지 않게
  let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
  if (el.dataset.lrot) { const t = dx; dx = -dy; dy = t; }                     // −90° 눕힌 판(기장 오디오)
  return { dx, dy, q: Math.hypot(dx, dy) / (Math.min(r.width, r.height) / 2) };
}
function _plcDown(e) {
  if (e.button) return;
  const el = e.target.closest('[data-lc]');
  if (_plcZoomTap(e, el)) { e.preventDefault(); e.stopPropagation(); _plcStop(); return; }
  if (!el) return;
  e.preventDefault(); e.stopPropagation();
  const id = el.dataset.lc, k = el.dataset.lk, p = _plcPos(el, e), inner = p.q < (+el.dataset.lin || 2);
  _plcStop();
  if (k === 'b') plcDo(id, 1);
  else if (k === 't') plcDo(id, p.dy < 0 ? 1 : -1);
  else if (k === 'tm') { plcDo(id, p.dy < 0 ? 1 : -1); _plcMom = id; }
  else {
    const d = p.dx < 0 ? -1 : 1;
    if (k === 'v' && inner) { plcDo(id, 0, true); return; }                      // 음량 노브 흰 머리 — 송신 선택
    if ((id === 'hhtK' || id === 'crhtK') && typeof panAccel === 'function') {   // 10ft · 누르고 있으면 빨라진다
      const A = { on: true, t0: performance.now() }; _plcAcc = A;
      A.stop = panAccel(() => plcDo(id, d, inner), () => A.on && performance.now() - A.t0 < 15000);
      return;
    }
    plcDo(id, d, inner); _plcHold = setTimeout(() => { _plcRep = setInterval(() => plcDo(id, d, inner), 140); }, 420);
  }
}
function _plcWheel(e) {
  const el = e.target.closest('[data-lc]'); if (!el || !['k', 'v', 't'].includes(el.dataset.lk)) return;
  e.preventDefault(); e.stopPropagation();
  const p = _plcPos(el, e); plcDo(el.dataset.lc, e.deltaY > 0 ? -1 : 1, el.dataset.lk === 'v' ? false : p.q < (+el.dataset.lin || 2));
}
// ── 기기 확대 — 판(.lc-pl)을 누르면 그 판이 창에 꽉 차게(SVG viewBox) · '◀ 전체' · Esc · 판 밖 누르기로 돌아온다 ──
const PLC_ZM = { vb: [0, 0, LC_W, LC_H], cur: null, raf: 0, min: [300, 220] };
function _plcSvgEl() { return _plcRoot ? _plcRoot.querySelector('.lc-svg') : null; }
function _plcVbSet(v) { PLC_ZM.vb = v; const s = _plcSvgEl(); if (s) s.setAttribute('viewBox', v.map(n => +n.toFixed(1)).join(' ')); }
function _plcVbTo(t, ms = 240) {
  cancelAnimationFrame(PLC_ZM.raf);
  const f = PLC_ZM.vb.slice(), t0 = performance.now();
  if (ms <= 0 || document.hidden) { _plcVbSet(t); PLC_ZM.busy = false; return; }
  PLC_ZM.busy = true;   // 움직이는 중(검사가 끝날 때까지 기다린다)
  const tok = PLC_ZM.tok = (PLC_ZM.tok || 0) + 1;
  const step = now => { if (tok !== PLC_ZM.tok) return; const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3); _plcVbSet(f.map((v, i) => v + (t[i] - v) * e)); if (k < 1) PLC_ZM.raf = requestAnimationFrame(step); else PLC_ZM.busy = false; };
  // 바쁘거나 가려진 창에서는 그리기 신호(rAF)가 멈출 수 있다 — 제때 끝나지 않으면 끝 자리로 곧바로
  setTimeout(() => { if (tok === PLC_ZM.tok && PLC_ZM.busy) { cancelAnimationFrame(PLC_ZM.raf); _plcVbSet(t); PLC_ZM.busy = false; } }, ms + 150);
  PLC_ZM.raf = requestAnimationFrame(step);
}
// 화면 좌표 → 그림 좌표(지금 viewBox · 가운데 맞춤)
function _plcToSvg(cx, cy) {
  const s = _plcSvgEl(), r = s.getBoundingClientRect(), [vx, vy, vw, vh] = PLC_ZM.vb, k = Math.min(r.width / vw, r.height / vh) || 1;
  return [vx + (cx - r.left - (r.width - vw * k) / 2) / k, vy + (cy - r.top - (r.height - vh * k) / 2) / k];
}
// 판의 그림 좌표 상자(눕힌 기장 오디오도 화면 상자로 셈하므로 그대로 맞는다)
function _plcBox(pl) {
  const r = pl.getBoundingClientRect(), a = _plcToSvg(r.left, r.top), b = _plcToSvg(r.right, r.bottom);
  return [a[0], a[1], b[0] - a[0], b[1] - a[1]];
}
function plcZoom(pl, ms, px, py) {
  if (!_plcRoot) return;
  if (typeof pl === 'string') pl = _plcRoot.querySelector(`[data-lc="${pl}"]`)?.closest('.lc-pl') || null;   // 컨트롤 이름으로도(검사 · 교관)
  if (!pl) { PLC_ZM.cur = null; _plcRoot.classList.remove('lc-zoom'); _plcVbTo([0, 0, LC_W, LC_H], ms); return; }
  let [x, y, w, h] = _plcBox(pl); const pad = 12;
  x -= pad; y -= pad; w += pad * 2; h += pad * 2;
  // 아주 작은 판(AFCS MASTER 등)은 너무 커지지 않게 둘레를 조금 함께
  const [mw, mh] = PLC_ZM.min; if (w < mw) { x -= (mw - w) / 2; w = mw; } if (h < mh) { y -= (mh - h) / 2; h = mh; }
  // 넓은 판(전기 관리 · 차단기 판 등)은 판 전체로는 별로 커지지 않는다 — 누른 자리 둘레를 2.4배로
  { const zk = 2.4, mw = LC_W / zk, mh = LC_H / zk;
    if ((w > mw * 1.05 || h > mh * 1.05) && Number.isFinite(px)) {
      const [cx, cy] = _plcToSvg(px, py), nw = Math.min(w, mw), nh = Math.min(h, Math.max(mh * 0.5, nw * 0.75));
      x = _plcCl(cx - nw / 2, x, x + w - nw); y = _plcCl(cy - nh / 2, y, y + h - nh); w = nw; h = nh; } }
  x = w < LC_W ? _plcCl(x, 0, LC_W - w) : x; y = h < LC_H ? _plcCl(y, 0, LC_H - h) : y;   // 그림 밖(검은 바닥)이 덜 보이게
  PLC_ZM.cur = pl; _plcRoot.classList.add('lc-zoom'); _plcVbTo([x, y, w, h], ms);
  // 창이 통째로 줄어 보이면(07a 창 배율) 돌아가기 단추가 손가락보다 작아진다 — 줄어든 만큼 되키운다
  const bk = _plcRoot.querySelector('.lc-back'), k = _plcRoot.getBoundingClientRect().width / (_plcRoot.offsetWidth || 1);
  if (bk) bk.style.transform = k > 0 && k < 0.95 ? `scale(${Math.min(3, 1 / k).toFixed(3)})` : '';
}
// 누르기 앞 — 확대를 먼저 가린다. 돌려주는 값이 true 면 이 누름은 확대에만 쓴다
function _plcZoomTap(e, el) {
  if (PLC_ZM.cur && !PLC_ZM.cur.isConnected) { PLC_ZM.cur = null; PLC_ZM.vb = [0, 0, LC_W, LC_H]; }   // 그림을 새로 얹었으면(창을 다시 만듦) 확대 기억을 버린다
  const pl = e.target.closest('.lc-pl'), touch = !!e.pointerType && e.pointerType !== 'mouse';
  if (!PLC_ZM.cur) { if (pl && (touch || !el)) { plcZoom(pl, undefined, e.clientX, e.clientY); return true; } return false; }
  if (pl === PLC_ZM.cur) return false;
  if (pl) { plcZoom(pl, undefined, e.clientX, e.clientY); return true; }          // 커진 채로 옆 판을 누르면 그 판으로
  plcZoom(null); return true;                    // 판 밖(빈 바닥)
}
function plcMount() {
  const host = document.getElementById('panrad');
  if (host && !host.dataset.built && typeof panrBuild === 'function') { panrBuild(); return; }   // panrBuild 가 다시 부른다
  if (!host || !host.dataset.built || host.querySelector('.lc-root')) return;
  lcDefsMount(host.ownerDocument);
  const d = host.ownerDocument.createElement('div'); d.className = 'lc-root'; d.innerHTML = plcSvg();
  host.insertBefore(d, host.firstChild);
  const b = host.ownerDocument.createElement('button'); b.type = 'button'; b.className = 'lc-back'; b.textContent = '◀ 전체 콘솔'; b.title = '전체 콘솔로 돌아가기(Esc)'; d.appendChild(b);
  b.addEventListener('pointerdown', e => e.stopPropagation());
  b.addEventListener('click', e => { e.stopPropagation(); plcZoom(null); });
  host.classList.add('lc-on');
  _plcRoot = d; _plcIndex(); PLC_ZM.cur = null; PLC_ZM.vb = [0, 0, LC_W, LC_H];
  d.addEventListener('pointerdown', _plcDown); ['pointerup', 'pointercancel', 'pointerleave'].forEach(v => d.addEventListener(v, _plcStop));
  d.addEventListener('wheel', _plcWheel, { passive: false });
  plcRender();
}
if (PLC_ON) {
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && PLC_ZM.cur && _plcRoot && _plcRoot.getClientRects().length) plcZoom(null); });
  try { appRegister({ plcZoom }); } catch (e) { _swallow(e); }
}
// ── EMERG FLOAT — MAN: 늘 무장 · AUTO: 80kt 이상 · 200ft 이상에서 무장(땅에 닿으면 해제) · OFF ──
//   무장(회로 통전)이면 1 · 2 등과 계기판 FLOAT 등이 켜지고, 오른쪽 바퀴집의 침수 감지기가 물에 닿으면 저절로 부풀린다
const PLC_FLT_KT = 80, PLC_FLT_FT = 200;   // AUTO 무장 조건(속도 · 전파고도)
// AUTO — 속도 80kt 이상 · 높이 200ft 이상을 함께 넘으면 무장(그 뒤 낮게 내려와도 착수 때까지 무장 유지) · 땅에 내려앉으면 풀린다
function plcFloatArmedWant() {
  if (plc.fltMode === 'MAN') return true;
  if (plc.fltMode !== 'AUTO') { plcUi.fltLatch = false; return false; }
  const ias = _plcTry(() => (typeof simModeOn !== 'undefined' && simModeOn ? simAirspeed() : S.spd), 0) || 0;
  const agl = _plcTry(() => (typeof radarAltFt === 'function' ? radarAltFt() : S.alt), 0) || 0;
  if (ias >= PLC_FLT_KT && agl >= PLC_FLT_FT) plcUi.fltLatch = true;
  else if (agl < 5 && ias < 30) plcUi.fltLatch = false;
  return !!plcUi.fltLatch;
}
function plcFloatTick(user) {
  if (typeof panr === 'undefined') return;
  const want = plcFloatArmedWant() && _plcBrk('FLOAT') ? 'ARMED' : 'OFF';
  if (panr.float === want) { if (user) _plcSave(); return; }
  if (user) { panrAct('flt:' + want); }                                   // 손으로 돌렸으면 알림(VNE 90kt)까지
  else { panr.float = want; try { ovhdSet('fltArmSw', want === 'ARMED' ? 'ARMED' : 'OFF'); } catch (e) { _swallow(e); } _panrSave(); }
  _plcSave();
}
// 침수 감지 — 무장한 채 물에 닿으면 플로트를 부풀린다(14-simmode.js simDitchCheck 앞에서)
if (PLC_ON && typeof simDitchCheck === 'function') {
  const f0 = simDitchCheck;
  simDitchCheck = function () {
    try { if (panr.float === 'ARMED' && !panr.floatInfl && typeof simWaterBelow === 'function' && simWaterBelow()) { panr.floatInfl = true; _panrSave(); _plcToast('침수 감지 — 비상 플로트 자동 팽창', 'warn', 3000); } } catch (e) { _swallow(e); }
    return f0.apply(this, arguments);
  };
}
if (PLC_ON) { plcMount(); setInterval(() => { try { plcFloatTick(); plcMount(); plcRender(); } catch (e) { _swallow(e); } }, 400); setInterval(() => { try { plcAfcsTick(); } catch (e) { _swallow(e); } }, 200); }
