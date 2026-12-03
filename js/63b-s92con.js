'use strict';
// ══════════════════════════════════════════════════════
// S-92A 콘솔 — 오버헤드(UPPER CONSOLE · 'S92OV') · 센터 페디스털 + 사이드 콘솔(LOWER CONSOLE · 'S92PD') — eIPP 조종석 그림대로 SVG 한 장씩
//   오버헤드  EXT LIGHTS | ANTI-ICE / POWER | FIRE EXTG · ENG IGN · FUEL PRIME · TEST / HYDRAULICS | 엔진 조종 레버(OFF · STOP · IDLE · FLY) ·
//            연료 XFD/DIRECT · ENG START · ROTOR BRAKE / INT LTS · EMERG LTS · ECS | FLOTATION · LIFE RAFT · 자기 나침반
//   페디스털  AFCS MODE SELECT · 노브(HDG · CRS · IAS · ALT · VS) | 크로노미터 · CVR / 무전 조절(COM1 · COM2 · NAV1 · XPDR) | 표시 조절(BARO · DH · RANGE ·
//            REVERSION) / FMS(UNS-1) | FD · AP · SAS · TRIM · OEI TRAIN / WX RADAR | CPI | LDG GEAR 손잡이 · PARKING BRAKE /
//            사이드 콘솔 — COMPASS DG/SLAVED · SET HDG · CARGO HOOK REL · 오디오
//   흰수리와 같은 계통은 흰수리 스위치 값(17-upper.js · 19-lower.js ovhdGet · ovhdSet)을 그대로 쓴다 — BATT · GEN · APU · AIR SOURCE · 엔진 레버(pcd) ·
//     연료(fuel) · 소화(fire) · 방빙 · 피토 · 와이퍼 · 등 · AP1/2 · 뜸주머니 · 주기 브레이크. 나머지는 위치만 기억(s92ConState)
//   AFCS 단추 · 노브는 FCP 와 같은 함수(fcpSync · toggleAltHold · vsPush · altaPush · navCplPush · crhtPush · tdhEngage · applyDelta)
//   판을 누르면 그 판을 창 가득(62b-ka32con.js 와 같은 방식) — ◀ 전체 콘솔 · 판 밖 · Esc 로 돌아온다
//   (data-ac="s92" — S-92 일 때만 읽는다 · 17-upper.js · 19-lower.js 가 'S92OV' · 'S92PD' 칸을 만든다)
// ══════════════════════════════════════════════════════
const S9C_KEY = 's92ConState';
let s92c = {};
try { const v = JSON.parse(localStorage.getItem(S9C_KEY) || 'null'); if (v && typeof v === 'object') s92c = v; } catch (e) { _swallow(e); }
const _S9C = {};                 // 조작 이름 → { pos, def, ov, from, to, get, set, act, knob, lit, guard }
let _s9cFlash = { k: '', until: 0 };
const _s9cGuardT = {};           // 덮개 열린 때(이름 → 닫힐 시각)
function _s9cSave() { try { localStorage.setItem(S9C_KEY, JSON.stringify(s92c)); } catch (e) { _swallow(e); } }
const _s9cT = (f, d) => { try { const v = f(); return v == null ? d : v; } catch (e) { return d; } };
const _s9cEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const _s9cToast = (m, k = '', ms = 1800) => { try { uiToast(m, k, ms); } catch (e) { _swallow(e); } };
function _s9cReg(k, spec = {}) {
  spec = _S9C[k] = Object.assign({}, _S9C[k], spec);   // 먼저 등록한 일(act · get)은 그림 조각이 덮어쓰지 않는다
  if (spec.ov || spec.get || spec.act) return;
  if (!(k in s92c)) s92c[k] = spec.knob ? (spec.def != null ? spec.def : 5) : (spec.def != null ? spec.def : (spec.pos || ['OFF', 'ON'])[0]);
}
function s92ConGet(k) {
  const s = _S9C[k]; if (!s) return undefined;
  if (s.get) return _s9cT(s.get, undefined);
  if (s.ov) { const v = _s9cT(() => ovhdGet(s.ov), undefined); return s.from ? s.from(v) : v; }
  return s92c[k];
}
function s92ConSet(k, v) {
  const s = _S9C[k]; if (!s) return;
  if (s.set) { try { s.set(v); } catch (e) { _swallow(e); } return; }
  if (s.ov) { try { ovhdSet(s.ov, s.to ? s.to(v) : v); } catch (e) { _swallow(e); } return; }
  s92c[k] = v; _s9cSave();
}
// 누름 — side: 노브 왼쪽 반 −1 · 오른쪽 반 +1
function s92ConAct(k, side = 1) {
  const s = _S9C[k]; if (!s) return;
  _s9cFlash = { k, until: Date.now() + 260 };
  if (s.guard && !((_s9cGuardT[k] || 0) > Date.now())) {   // 덮개 — 처음 누름은 덮개만 연다(4초)
    _s9cGuardT[k] = Date.now() + 4000; _s9cToast(`${s.name || k} — 덮개 열림 · 다시 누르면 바뀝니다`, 'warn', 2000);
  } else if (s.act) { try { s.act(side); } catch (e) { _swallow(e); } }
  else if (s.knob) { const lo = s.min != null ? s.min : 0, hi = s.max != null ? s.max : 10; s92ConSet(k, Math.max(lo, Math.min(hi, (+s92ConGet(k) || 0) + side))); }
  else { const pos = s.pos || ['OFF', 'ON'], i = pos.indexOf(s92ConGet(k)); s92ConSet(k, pos[(i + (side < 0 ? pos.length - 1 : 1)) % pos.length]); }
  s92ConRenderAll(true);
}

// ── 그림 조각 ── (data-k = 누를 자리 · data-d = 바뀌는 곳)
const S9C = { grn: '#4dff7a', wht: '#e8ecef', plate: '#2b3035', edge: '#0c0e10', panel: '#3e464d' };
function _s9Txt(x, y, s, o = {}) {
  return `<text x="${x}" y="${y}" font-size="${o.fs || 11}" fill="${o.col || S9C.wht}" text-anchor="${o.a || 'middle'}"${o.id ? ` data-d="${o.id}"` : ''} font-family="Arial, Helvetica, sans-serif" font-weight="${o.w || 'bold'}">${_s9cEsc(s)}</text>`;
}
function _s9Plate(x, y, w, h, title, o = {}) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${o.fill || S9C.plate}" stroke="${S9C.edge}" stroke-width="2"/>` +
    [[x + 8, y + 8], [x + w - 8, y + 8], [x + 8, y + h - 8], [x + w - 8, y + h - 8]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="3" fill="#8a939b" stroke="#2a2f33"/>`).join('') +
    (title ? `<rect x="${x + w / 2 - title.length * 4.2 - 10}" y="${y + 6}" width="${title.length * 8.4 + 20}" height="18" rx="3" fill="#15181b"/>` + _s9Txt(x + w / 2, y + 20, title, { fs: 12, col: '#f2f4f6' }) : '');
}
// 토글 — pos[0] 위 · 셋이면 가운데 = pos[1] · 마지막 아래
function _s9Tog(x, y, k, label, spec = {}) {
  _s9cReg(k, spec);
  const pos = spec.pos || ['OFF', 'ON'];
  return `<g data-k="${k}" class="s9-hit"><rect x="${x - 30}" y="${y - 34}" width="60" height="78" fill="transparent"/>` +
    String(label).split('\n').map((l, i, a) => _s9Txt(x, y - 22 - (a.length - 1 - i) * 11, l, { fs: spec.fs || 9.5 })).join('') +
    _s9Txt(x + 22, y - 6, pos[0], { fs: 7, a: 'start', col: '#aab3ba', w: 'normal' }) + _s9Txt(x + 22, y + 26, pos[pos.length - 1], { fs: 7, a: 'start', col: '#aab3ba', w: 'normal' }) +
    `<circle cx="${x}" cy="${y + 8}" r="10" fill="#1b1f22" stroke="#9aa3aa" stroke-width="1.5"/><circle cx="${x}" cy="${y + 8}" r="5" fill="#0c0f11"/>` +
    `<path data-d="${k}" data-cx="${x}" data-cy="${y + 8}" data-n="${pos.length}" d="" stroke="#e7ebee" stroke-width="5" stroke-linecap="round"/>` +
    _s9Txt(x, y + 40, '', { fs: 8, id: k + ':t', col: S9C.grn, w: 'normal' }) + '</g>';
}
// 덮개 달린 스위치(빨강 · 노랑 줄무늬)
function _s9Guard(x, y, k, label, spec = {}) {
  _s9cReg(k, Object.assign({ guard: true, name: label.replace(/\n/g, ' ') }, spec));
  const col = spec.col || '#d6281c';
  return `<g data-k="${k}" class="s9-hit"><rect x="${x - 34}" y="${y - 34}" width="68" height="84" fill="transparent"/>` +
    String(label).split('\n').map((l, i, a) => _s9Txt(x, y - 22 - (a.length - 1 - i) * 11, l, { fs: 9 })).join('') +
    `<rect x="${x - 20}" y="${y - 10}" width="40" height="46" rx="3" fill="#1b1f22" stroke="#000"/><circle cx="${x}" cy="${y + 12}" r="6" fill="#9aa3aa"/>` +
    `<rect data-d="${k}" data-guard="1" x="${x - 24}" y="${y - 12}" width="48" height="50" rx="5" fill="${col}" stroke="rgba(0,0,0,.6)" stroke-width="1.5"/>` +
    _s9Txt(x, y + 50, '', { fs: 8, id: k + ':t', col: S9C.grn, w: 'normal' }) + '</g>';
}
// 노브 — 숫자(0 … 10) 또는 위치 목록(pos) · 왼쪽 반 −1 · 오른쪽 반 +1
function _s9Knob(x, y, k, label, spec = {}, r = 22) {
  _s9cReg(k, Object.assign(spec.pos ? {} : { knob: true }, spec, spec.pos && !spec.act && !spec.ov && !spec.get ? {
    act: side => { const p = spec.pos, i = p.indexOf(s92ConGet(k)); s92ConSet(k, p[Math.max(0, Math.min(p.length - 1, i + side))]); } } : {}));
  if (spec.pos && !(k in s92c) && !spec.ov && !spec.get) s92c[k] = spec.def != null ? spec.def : spec.pos[0];
  return `<g data-k="${k}" data-knob="1" class="s9-hit"><rect x="${x - r - 12}" y="${y - r - 24}" width="${2 * r + 24}" height="${2 * r + 44}" fill="transparent"/>` +
    _s9Txt(x, y - r - 10, label, { fs: 9.5 }) +
    `<circle cx="${x}" cy="${y}" r="${r + 4}" fill="#101315"/><circle cx="${x}" cy="${y}" r="${r}" fill="#3a4045" stroke="#888" stroke-width="1.5"/>` +
    `<line data-d="${k}" data-cx="${x}" data-cy="${y}" data-r="${r - 3}" x1="${x}" y1="${y}" x2="${x}" y2="${y - r + 3}" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` +
    _s9Txt(x - r - 4, y + r + 12, '−', { fs: 10, col: '#8fa395' }) + _s9Txt(x + r + 4, y + r + 12, '+', { fs: 10, col: '#8fa395' }) +
    _s9Txt(x, y + r + 14, '', { fs: 8, id: k + ':t', col: S9C.grn, w: 'normal' }) + '</g>';
}
// 단추(켜짐 표시 lit() · 누르면 잠깐 밝게)
function _s9Btn(x, y, w, h, k, label, spec = {}) {
  _s9cReg(k, spec);
  return `<g data-k="${k}" class="s9-hit"><rect data-d="${k}" data-btn="1" x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${spec.fill || '#22272b'}" stroke="#0a0c0e" stroke-width="1.5"/>` +
    String(label).split('\n').map((l, i, a) => _s9Txt(x + w / 2, y + h / 2 + (spec.fs || 10) * 0.36 + (i - (a.length - 1) / 2) * (spec.fs || 10) * 1.1, l, { fs: spec.fs || 10, col: spec.col || '#e6ecef' })).join('') +
    (spec.lit ? `<rect data-d="${k}:lit" x="${x + 6}" y="${y + 3}" width="${w - 12}" height="4" rx="1" fill="#1a2a1e"/>` : '') + '</g>';
}
// 표시창(글자 — text() 가 돌려준 줄들)
function _s9Disp(x, y, w, h, key, o = {}) {
  _S9C[key] = Object.assign({ disp: true }, o);
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${o.bg || '#06090a'}" stroke="#000" stroke-width="2"/><g data-d="${key}" data-x="${x}" data-y="${y}" data-w="${w}" data-h="${h}"></g>`;
}
// 등(누르지 않는다)
function _s9Lamp(x, y, w, h, key, label, on, col = '#38ff6a') {
  _S9C[key] = { lamp: true, on, col };
  return `<rect data-d="${key}" x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#1a1d20" stroke="#000"/>` + _s9Txt(x + w / 2, y + h / 2 + 3.5, label, { fs: 9, col: '#0c0d0e', id: key + ':l' });
}

// ── 판(시트) ── 두 장이 같은 엔진(확대 · 누름 · 그리기)을 쓴다
const S9_SHEETS = {};
function _s9Sheet(hid, W, H, secs, svg) { S9_SHEETS[hid] = { hid, W, H, secs, svg, zm: { cur: null, vb: [0, 0, W, H], raf: 0, tok: 0 } }; }

// ═══ 오버헤드(1000 × 1240) ═══
const _s9OnOff = (ov, on = 'ON') => ({ ov, pos: ['ON', 'OFF'], from: v => v === on ? 'ON' : 'OFF', to: v => v === 'ON' ? on : 'OFF' });
function _s92OvSvg() {
  const o = [];
  // EXT LIGHTS
  o.push(_s9Plate(15, 15, 470, 290, 'EXT LIGHTS'));
  o.push(_s9Tog(70, 95, 'acolU', 'ANTI COLL\nUPPER', { ov: 'acolMode', pos: ['ON', 'OFF'], from: v => v === 'OFF' ? 'OFF' : 'ON', to: v => v === 'ON' ? 'BRT' : 'OFF' }));
  o.push(_s9Tog(160, 95, 'acolL', 'ANTI COLL\nLOWER', { pos: ['ON', 'OFF'], def: 'ON' }));
  o.push(_s9Tog(250, 95, 'posn', 'POSN', { ov: 'posMode', pos: ['STEADY', 'OFF', 'FLASH'] }));
  o.push(_s9Tog(340, 95, 'ldgLt', 'LANDING', { pos: ['ON', 'OFF'], def: 'OFF', get: () => (_s9cT(() => !!env.ldg, false) ? 'ON' : 'OFF'), set: v => { if (typeof kgLdgSet === 'function') kgLdgSet(v === 'ON'); } }));
  o.push(_s9Tog(430, 95, 'logo', 'LOGO', { pos: ['ON', 'OFF'], def: 'OFF' }));
  o.push(_s9Tog(70, 215, 'cargoLt', 'CARGO\nLOAD', { pos: ['ON', 'OFF'], def: 'OFF' }));
  o.push(_s9Tog(160, 215, 'stairLt', 'AIR\nSTAIR', { pos: ['ON', 'OFF'], def: 'OFF' }));
  o.push(_s9Tog(250, 215, 'extEmerg', 'EXT\nEMERG', { pos: ['ON', 'ARM', 'OFF'], def: 'ARM' }));
  o.push(_s9Tog(340, 215, 'rotHead', 'ROTOR\nHEAD', { pos: ['ON', 'OFF'], def: 'OFF' }));
  o.push(_s9Tog(430, 215, 'formLt', 'FORM', { pos: ['ON', 'OFF'], def: 'OFF' }));
  // ANTI-ICE
  o.push(_s9Plate(500, 15, 485, 290, 'ANTI-ICE'));
  o.push(_s9Txt(600, 48, 'ENGINE', { fs: 10, col: '#cfd6dc' }));
  o.push(_s9Tog(560, 95, 'ai1', 'NO 1', _s9OnOff('engAi1')));
  o.push(_s9Tog(640, 95, 'ai2', 'NO 2', _s9OnOff('engAi2')));
  o.push(_s9Txt(780, 48, 'WDSHLD', { fs: 10, col: '#cfd6dc' }));
  o.push(_s9Tog(740, 95, 'wsP', 'PLT', _s9OnOff('wsPlt')));
  o.push(_s9Tog(820, 95, 'wsC', 'CPLT', _s9OnOff('wsCplt')));
  o.push(_s9Tog(920, 95, 'pitot', 'PITOT HT', { ov: 'pitotHeat', pos: ['ON', 'AUTO', 'OFF'] }));
  o.push(_s9Knob(570, 225, 'wiper', 'WIPER', { ov: 'wiper', pos: ['WASH', 'OFF', 'LOW', 'HI'], act: side => { const p = ['WASH', 'OFF', 'LOW', 'HI'], i = p.indexOf(_s9cT(() => ovhdGet('wiper'), 'OFF')); ovhdSet('wiper', p[Math.max(0, Math.min(3, i + side))]); } }));
  o.push(_s9Tog(680, 215, 'pitotS', 'PITOT HT\nSTBY', { pos: ['ON', 'OFF'], def: 'ON' }));
  o.push(_s9Tog(790, 215, 'bladeDi', 'BLADE\nDE-ICE', { pos: ['AUTO', 'OFF', 'MAN'], def: 'OFF' }));
  o.push(_s9Btn(870, 200, 90, 34, 'bladeTst', 'DE-ICE\nTEST', { fs: 9, act: () => _s9cToast('BLADE DE-ICE TEST — 주로터 · 꼬리로터 가열 계통 정상') }));
  // POWER
  o.push(_s9Plate(15, 320, 470, 290, 'POWER'));
  o.push(_s9Tog(70, 400, 'batt', 'BATT', _s9OnOff('batt')));
  o.push(_s9Tog(160, 400, 'extPwr', 'AC EXT\nPWR', { ov: 'apuGen', pos: ['ON', 'OFF'], from: v => v === 'GPU' ? 'ON' : 'OFF', to: v => v === 'ON' ? 'GPU' : (_s9cT(() => ovhdGet('apuGen'), 'OFF') === 'APU GEN' ? 'APU GEN' : 'OFF') }));
  o.push(_s9Tog(250, 400, 'apuGen', 'APU GEN', { ov: 'apuGen', pos: ['ON', 'OFF'], from: v => v === 'APU GEN' ? 'ON' : 'OFF', to: v => v === 'ON' ? 'APU GEN' : (_s9cT(() => ovhdGet('apuGen'), 'OFF') === 'GPU' ? 'GPU' : 'OFF') }));
  o.push(_s9Tog(340, 400, 'apuCtl', 'APU\nCONTR', _s9OnOff('apuContr')));
  o.push(_s9Tog(430, 400, 'airSrc', 'AIR SRCE', { ov: 'airSour', pos: ['ENG', 'OFF', 'APU'] }));
  o.push(_s9Tog(70, 525, 'gen1', 'AC GEN\nNO 1', _s9OnOff('gen1')));
  o.push(_s9Tog(160, 525, 'gen2', 'AC GEN\nNO 2', _s9OnOff('gen2')));
  o.push(_s9Tog(250, 525, 'dc1', 'DC CONV\nNO 1', _s9OnOff('tru1')));
  o.push(_s9Tog(340, 525, 'dc2', 'DC CONV\nNO 2', _s9OnOff('tru2')));
  o.push(_s9Tog(430, 525, 'heatStart', 'AIR SRCE\nHEAT/START', { pos: ['HEAT', 'OFF', 'START'], def: 'OFF' }));
  // FIRE EXTG · ENG IGN · FUEL PRIME · TEST
  o.push(_s9Plate(500, 320, 485, 290, 'FIRE EXTG · ENGINE'));
  o.push(_s9Guard(570, 400, 'fireExt', 'FIRE EXTG', { pos: ['MAIN', 'OFF', 'RESERVE'], get: () => (s92c.fireExtSel || (_s9cT(() => ovhdGet('fireExtRes'), 'OFF') === 'MAIN' ? 'MAIN' : 'OFF')),
    act: () => { const p = ['OFF', 'MAIN', 'RESERVE'], v = p[(p.indexOf(s92ConGet('fireExt')) + 1) % 3]; s92c.fireExtSel = v; _s9cSave(); try { ovhdSet('fireExtRes', v === 'OFF' ? 'OFF' : 'MAIN'); } catch (e) { _swallow(e); } _s9cToast(`FIRE EXTG ${v}`, v === 'OFF' ? '' : 'warn'); } }));
  o.push(_s9Txt(710, 352, 'ENG IGN', { fs: 10, col: '#cfd6dc' }));
  o.push(_s9Tog(670, 400, 'ign1', 'NO 1', { pos: ['NORM', 'OFF'], def: 'NORM' }));
  o.push(_s9Tog(750, 400, 'ign2', 'NO 2', { pos: ['NORM', 'OFF'], def: 'NORM' }));
  o.push(_s9Txt(890, 352, 'FUEL PRIME', { fs: 10, col: '#cfd6dc' }));
  o.push(_s9Btn(840, 380, 44, 34, 'prime1', '1', { act: () => _s9cToast('NO 1 FUEL PRIME — 연료 계통 공기 빼기(프라임 펌프)') }));
  o.push(_s9Btn(900, 380, 44, 34, 'prime2', '2', { act: () => _s9cToast('NO 2 FUEL PRIME — 연료 계통 공기 빼기(프라임 펌프)') }));
  o.push(_s9Txt(740, 488, 'TEST', { fs: 10, col: '#cfd6dc' }));
  o.push(_s9Btn(530, 500, 100, 34, 'tstLamp', 'LAMP', { act: () => { s92c.lampTestT = Date.now() + 2500; _s9cToast('LAMP TEST — 등 모두 켬'); } }));
  o.push(_s9Btn(640, 500, 100, 34, 'tstFire', 'FIRE DET', { act: () => _s9cToast('FIRE DETECTOR TEST — #1 · #2 · APU 화재 감지 정상', '', 2200) }));
  o.push(_s9Btn(750, 500, 100, 34, 'tstChip', 'CHIP DET', { act: () => { try { ovhdSet('chipTest', 'TEST'); setTimeout(() => ovhdSet('chipTest', 'NORM'), 600); } catch (e) { _swallow(e); } _s9cToast('CHIP DETECTOR TEST'); } }));
  o.push(_s9Btn(860, 500, 100, 34, 'tstOvsp', 'OVSP', { act: () => _s9cToast('OVERSPEED TEST — #1 · #2 과속 차단 정상') }));
  o.push(_s9Tog(600, 580, 'cabLt', 'CABIN LTS', { ov: 'cabinLts', pos: ['ON', 'OFF'], fs: 8.5 }));
  o.push(_s9Tog(720, 580, 'noSmk', 'NO SMK\nSEAT BLT', { pos: ['ON', 'OFF'], def: 'ON', fs: 8.5 }));
  // HYDRAULICS
  o.push(_s9Plate(15, 625, 470, 290, 'HYDRAULICS'));
  o.push(_s9Txt(115, 660, 'SERVO', { fs: 10, col: '#cfd6dc' }));
  o.push(_s9Tog(75, 705, 'servo1', '1ST STG', { pos: ['NORM', 'OFF'], def: 'NORM' }));
  o.push(_s9Tog(155, 705, 'servo2', '2ND STG', { pos: ['NORM', 'OFF'], def: 'NORM' }));
  o.push(_s9Tog(245, 705, 'boost', 'BOOST', { pos: ['ON', 'OFF'], def: 'ON' }));
  o.push(_s9Tog(335, 705, 'bkupPump', 'BACKUP\nPUMP', { ov: 'emergPump', pos: ['ON', 'AUTO', 'OFF'] }));
  o.push(_s9Tog(425, 705, 'gndPump', 'GND\nPUMP', { pos: ['ON', 'OFF'], def: 'OFF' }));
  o.push(_s9Tog(110, 835, 'ramp', 'RAMP', { pos: ['UP', 'STOP', 'DN'], def: 'STOP' }));
  o.push(_s9Tog(230, 835, 'tailWh', 'TAIL WHL\nLOCK', { pos: ['LOCK', 'UNLK'], def: 'LOCK' }));
  o.push(_s9Tog(350, 835, 'apPwr', 'AP PWR', { pos: ['ON', 'OFF'], def: 'ON' }));
  // 엔진 조종 레버 · 연료 · 시동 · 로터 브레이크
  o.push(_s9Plate(500, 625, 485, 290, 'ENGINE CONTROL'));
  ['OFF', 'STOP', 'IDLE', 'FLY'].forEach((p, i) => o.push(_s9Txt(706, 692 + i * 42, p, { fs: 10, col: '#cfd6dc' })));
  [[1, 640], [2, 772]].forEach(([n, x]) => {
    const k = 'ecl' + n, ov = 'pcd' + n;
    _s9cReg(k, { get: () => { const v = _s9cT(() => ovhdGet(ov), 'FLY'); return v === 'OFF' ? (s92c[k + 'Off'] || 'OFF') : v; } });
    o.push(`<rect x="${x - 8}" y="672" width="16" height="150" rx="7" fill="#0d1012" stroke="#000"/>`);
    ['OFF', 'STOP', 'IDLE', 'FLY'].forEach((p, i) => {
      const kk = `${k}:${p}`;
      _s9cReg(kk, { act: () => { s92c[k + 'Off'] = p === 'STOP' ? 'STOP' : 'OFF'; _s9cSave(); try { ovhdSet(ov, p === 'STOP' ? 'OFF' : p); } catch (e) { _swallow(e); } _s9cToast(`NO ${n} ENG CONTROL LEVER ${p}`); } });
      o.push(`<g data-k="${kk}" class="s9-hit"><rect x="${x - 40}" y="${672 + i * 42}" width="80" height="40" fill="transparent"/></g>`);
    });
    o.push(`<g data-d="${k}" data-x="${x}" pointer-events="none"></g>`);
    o.push(_s9Txt(x, 846, `NO ${n} ENG`, { fs: 10 }));
    o.push(_s9Btn(x - 34, 856, 68, 28, 'start' + n, 'START', { fs: 10, fill: '#1f3a28', act: () => {
      const v = _s9cT(() => ovhdGet(ov), 'FLY');
      if (v === 'OFF') { try { ovhdSet(ov, 'IDLE'); } catch (e) { _swallow(e); } s92c[k + 'Off'] = 'OFF'; _s9cSave(); _s9cToast(`NO ${n} ENG START — 레버 IDLE · 자동 시동(FADEC)`); }
      else _s9cToast(`NO ${n} ENG — 이미 돌고 있습니다(${v})`);
    } }));
  });
  o.push(_s9Tog(560, 760, 'fuelSel1', 'NO 1 FUEL', { ov: 'fuel1', pos: ['XFD', 'DIRECT', 'OFF'], from: v => v === 'CLOSE' ? 'OFF' : (s92c.fuelSel1 || 'DIRECT'), set: v => { s92c.fuelSel1 = v === 'OFF' ? s92c.fuelSel1 : v; _s9cSave(); ovhdSet('fuel1', v === 'OFF' ? 'CLOSE' : 'OPEN'); }, fs: 8.5 }));
  o.push(_s9Tog(925, 760, 'fuelSel2', 'NO 2 FUEL', { ov: 'fuel2', pos: ['XFD', 'DIRECT', 'OFF'], from: v => v === 'CLOSE' ? 'OFF' : (s92c.fuelSel2 || 'DIRECT'), set: v => { s92c.fuelSel2 = v === 'OFF' ? s92c.fuelSel2 : v; _s9cSave(); ovhdSet('fuel2', v === 'OFF' ? 'CLOSE' : 'OPEN'); }, fs: 8.5 }));
  // 로터 브레이크(빨간 공 손잡이)
  _s9cReg('rotBrk', { pos: ['OFF', 'ON'], def: 'OFF', act: () => {
    const on = s92ConGet('rotBrk') !== 'ON', nr = _s9cT(() => (simModeOn ? simNr : 0), 0);
    if (on && nr > 40) { _s9cToast(`ROTOR BRAKE — 로터가 ${Math.round(nr)}% 로 돌고 있어 걸지 않습니다(40% 아래에서)`, 'warn', 2400); return; }
    s92c.rotBrk = on ? 'ON' : 'OFF'; _s9cSave(); _s9cToast(`ROTOR BRAKE ${s92c.rotBrk}`);
  } });
  o.push(`<g data-k="rotBrk" class="s9-hit"><rect x="880" y="820" width="100" height="90" fill="transparent"/>` + _s9Txt(930, 838, 'ROTOR BRAKE', { fs: 9 }) +
    `<rect x="924" y="846" width="12" height="52" rx="5" fill="#0d1012"/><g data-d="rotBrk"><rect x="927" y="858" width="6" height="30" fill="#9aa3aa"/><circle cx="930" cy="858" r="11" fill="#d6281c" stroke="#400"/></g></g>`);
  // INT LTS · EMERG LTS · ECS
  o.push(_s9Plate(15, 930, 470, 295, 'INT LTS · ECS'));
  o.push(_s9Knob(70, 1010, 'ltPlt', 'PLT INST', { def: 6 }));
  o.push(_s9Knob(160, 1010, 'ltCplt', 'CPLT INST', { def: 6 }));
  o.push(_s9Knob(250, 1010, 'ltOvhd', 'OVHD', { def: 5 }));
  o.push(_s9Knob(340, 1010, 'ltPed', 'PED', { def: 5 }));
  o.push(_s9Tog(430, 1000, 'emergLt', 'EMERG\nLTS', { pos: ['ON', 'ARM', 'OFF'], def: 'ARM' }));
  o.push(_s9Knob(80, 1145, 'ecsMode', 'ECS', { pos: ['OFF', 'VENT', 'AUTO', 'HEAT', 'A/C'], def: 'AUTO' }, 24));
  o.push(_s9Knob(200, 1145, 'ecsTemp', 'TEMP', { def: 5 }, 24));
  o.push(_s9Tog(310, 1135, 'ecsFan', 'FAN', { pos: ['HI', 'LO', 'OFF'], def: 'LO' }));
  o.push(_s9Tog(420, 1135, 'dfog', 'DEFOG', { pos: ['ON', 'OFF'], def: 'OFF' }));
  // FLOTATION · LIFE RAFT · 자기 나침반
  o.push(_s9Plate(500, 930, 485, 295, 'FLOTATION · LIFE RAFT'));
  o.push(_s9Tog(565, 1010, 'fltArm', 'FLOAT\nARM', { ov: 'fltArmSw', pos: ['ARMED', 'OFF'] }));
  o.push(_s9Guard(665, 1010, 'fltDep', 'FLOAT\nDEPLOY', { ov: 'floatDeploy', pos: ['NORM', 'DEPLOY'] }));
  o.push(_s9Guard(770, 1010, 'raftL', 'RAFT\nLEFT', { pos: ['NORM', 'DEPLOY'], col: '#e8b81c' }));
  o.push(_s9Guard(870, 1010, 'raftR', 'RAFT\nRIGHT', { pos: ['NORM', 'DEPLOY'], col: '#e8b81c' }));
  o.push(_s9Txt(742, 1118, 'STBY COMPASS', { fs: 10, col: '#cfd6dc' }));
  o.push(_s9Disp(642, 1128, 200, 70, 'compass', { text: () => [String(Math.round(_s9cT(() => toMag(S.hdg), 0) + 360) % 360).padStart(3, '0') + '°'], fs: 40, col: '#f2f2ea', bg: '#101214' }));
  o.push(_s9Txt(500 + 485 / 2, 1215, 'S-92A · 해양경찰', { fs: 11, col: '#9aa3aa' }));
  return o.join('');
}
_s9Sheet('S92OV', 1000, 1240, {
  ext: [15, 15, 470, 290], ice: [500, 15, 485, 290], pwr: [15, 320, 470, 290], fire: [500, 320, 485, 290],
  hyd: [15, 625, 470, 290], ecl: [500, 625, 485, 290], lts: [15, 930, 470, 295], flt: [500, 930, 485, 295],
}, _s92OvSvg);

// ═══ 센터 페디스털 · 사이드 콘솔(1000 × 1400) ═══
const _s9Fcp = f => () => { try { f(); } catch (e) { _swallow(e); } try { if (typeof fcpsSync === 'function') fcpsSync(); if (typeof drawPFD === 'function') drawPFD(); } catch (e) { _swallow(e); } };
const _s9Rot = (field, step) => side => { try { applyDelta(field, side * step); } catch (e) { _swallow(e); } try { if (typeof fcpsSync === 'function') fcpsSync(); } catch (e) { _swallow(e); } };
const _s9Rad = k => _s9cT(() => cduRadio(k), null) || { act: '---.---', stb: '---.---' };
function _s9RadKnob(k, lo, hi, step) {
  return side => { const r = _s9cT(() => cduRadio(k), null); if (!r) return; let f = +r.stb + side * step; if (f < lo) f = hi; if (f > hi + 1e-6) f = lo; _s9cT(() => cduSetRadio(k, r.act, f.toFixed(3))); };
}
function _s92PdSvg() {
  const o = [];
  // AFCS MODE SELECT
  o.push(_s9Plate(15, 15, 600, 280, 'AFCS MODE SELECT', { fill: '#24292d' }));
  [['mHdg', 'HDG', _s9Fcp(() => fcpSync('hdg')), () => hdgSelOn], ['mNav', 'NAV', _s9Fcp(() => navCplPush()), () => navApOn],
   ['mAlt', 'ALT', _s9Fcp(() => toggleAltHold()), () => altHoldOn], ['mVs', 'VS', _s9Fcp(() => vsPush()), () => vsModeOn],
   ['mIas', 'IAS', _s9Fcp(() => fcpSync('ias')), () => iasModeOn()], ['mAlta', 'ALTA', _s9Fcp(() => altaPush()), () => altArmed],
   ['mRht', 'RHT', _s9Fcp(() => crhtPush()), () => crhtOn], ['mHov', 'HOVER', _s9Fcp(() => tdhEngage()), () => tdOn]]
    .forEach(([k, l, act, lit], i) => o.push(_s9Btn(40 + (i % 4) * 140, 42 + Math.floor(i / 4) * 54, 120, 42, k, l, { fs: 13, act, lit })));
  [['kHdg', 'HDG', _s9Rot('hdg', 1)], ['kCrs', 'CRS', _s9Rot('crs', 1)], ['kIas', 'IAS', _s9Rot('spd', 1)], ['kAlt', 'ALT', _s9Rot('alt', 100)], ['kVs', 'VS', _s9Rot('vs', 100)]]
    .forEach(([k, l, act], i) => o.push(_s9Knob(75 + i * 115, 230, k, l, { act }, 20)));
  // 크로노미터 · CVR
  o.push(_s9Plate(630, 15, 355, 280, 'CHRONOMETER'));
  o.push(`<circle cx="760" cy="150" r="78" fill="#0d0f10" stroke="#9aa3aa" stroke-width="3"/>`);
  for (let i = 0; i < 60; i++) { const a = i * Math.PI / 30, r0 = i % 5 ? 70 : 62; o.push(`<line x1="${(760 + r0 * Math.sin(a)).toFixed(1)}" y1="${(150 - r0 * Math.cos(a)).toFixed(1)}" x2="${(760 + 75 * Math.sin(a)).toFixed(1)}" y2="${(150 - 75 * Math.cos(a)).toFixed(1)}" stroke="#eee" stroke-width="${i % 5 ? 1 : 2.5}"/>`); }
  o.push(`<g data-d="clock"></g>`);
  _S9C.clock = { clock: true };
  o.push(_s9Btn(865, 70, 100, 34, 'chrSt', 'ST/SP', { act: () => { if (s92c.chrT0 && !s92c.chrStop) { s92c.chrStop = Date.now(); } else if (s92c.chrStop) { s92c.chrT0 += Date.now() - s92c.chrStop; s92c.chrStop = 0; } else { s92c.chrT0 = Date.now(); s92c.chrStop = 0; } _s9cSave(); } }));
  o.push(_s9Btn(865, 112, 100, 34, 'chrRst', 'RST', { act: () => { s92c.chrT0 = 0; s92c.chrStop = 0; _s9cSave(); } }));
  o.push(_s9Disp(865, 154, 100, 34, 'chrono', { text: () => { const t0 = s92c.chrT0; if (!t0) return ['00:00']; const s = Math.floor(((s92c.chrStop || Date.now()) - t0) / 1000); return [String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0')]; }, fs: 18 }));
  o.push(_s9Btn(865, 230, 100, 34, 'cvrTst', 'CVR TEST', { fs: 9, act: () => _s9cToast('CVR/FDR TEST — 정상(녹음 · 기록)') }));
  // 무전 조절(Collins)
  o.push(_s9Plate(15, 310, 470, 300, 'RADIO TUNING'));
  [['com1', 'COM 1', 118, 136.975, 0.025], ['com2', 'COM 2', 118, 136.975, 0.025], ['nav1', 'NAV 1', 108, 117.95, 0.05]].forEach(([r, l, lo, hi, st], i) => {
    const y = 342 + i * 72;
    o.push(_s9Txt(48, y + 26, l, { fs: 11, col: '#cfd6dc', a: 'start' }));
    o.push(_s9Disp(110, y, 220, 50, 'rad:' + r, { text: () => { const v = _s9Rad(r); return [v.act + '   ' + v.stb]; }, fs: 17, col: '#ffb24a' }));
    o.push(_s9Btn(340, y + 8, 46, 34, 'xf:' + r, '⇆', { fs: 16, act: () => { const v = _s9cT(() => cduRadio(r), null); if (v) _s9cT(() => cduSetRadio(r, v.stb, v.act)); } }));
    o.push(_s9Btn(394, y + 8, 38, 34, 'dn:' + r, '−', { fs: 16, act: () => _s9RadKnob(r, lo, hi, st)(-1) }));
    o.push(_s9Btn(438, y + 8, 38, 34, 'up:' + r, '+', { fs: 16, act: () => _s9RadKnob(r, lo, hi, st)(1) }));
  });
  o.push(_s9Txt(48, 584, 'XPDR', { fs: 11, col: '#cfd6dc', a: 'start' }));
  o.push(_s9Disp(110, 558, 150, 42, 'xpdr', { text: () => [String(_s9cT(() => cduXpdrCode(), '1200') || '1200')], fs: 24, col: '#ffb24a' }));
  for (let i = 0; i < 4; i++) _s9cReg('xd:' + i, { act: () => { const c = [...String(_s9cT(() => cduXpdrCode(), '1200') || '1200').padStart(4, '0')]; c[i] = String(((+c[i] || 0) + 1) % 8); _s9cT(() => cduXpdrCode(c.join(''))); } });
  for (let i = 0; i < 4; i++) o.push(`<g data-k="xd:${i}" class="s9-hit"><rect x="${118 + i * 34}" y="560" width="32" height="38" fill="transparent"/></g>`);
  o.push(_s9Btn(272, 562, 74, 34, 'xIdent', 'IDENT', { fs: 10, act: () => _s9cToast('XPDR IDENT') }));
  o.push(_s9Btn(354, 562, 60, 34, 'xVfr', 'VFR', { fs: 10, act: () => _s9cT(() => cduXpdrCode('7000')) }));
  o.push(_s9Btn(420, 562, 56, 34, 'xEmer', '7700', { fs: 10, fill: '#4a1f1f', act: () => { _s9cT(() => cduXpdrCode('7700')); _s9cToast('XPDR 7700 — 비상', 'warn'); } }));
  // 표시 조절(DCP) · 화면 바꾸기(REVERSION)
  o.push(_s9Plate(500, 310, 485, 300, 'DISPLAY CONTROL'));
  o.push(_s9Knob(570, 410, 'kBaro', 'BARO', { act: side => { try { fcpsBaro(side); fcpsSync(); drawPFD(); } catch (e) { _swallow(e); } } }));
  o.push(_s9Btn(535, 470, 70, 30, 'baroStd', 'STD', { fs: 10, act: () => { try { fcpsBaroStd(); drawPFD(); } catch (e) { _swallow(e); } } }));
  o.push(_s9Knob(680, 410, 'kDh', 'DH/MDA', { act: _s9Rot('dh', 1) }));
  o.push(_s9Knob(790, 410, 'kRng', 'RANGE', { act: side => { try { leafMap.setZoom(Math.round(leafMap.getZoom()) - side); } catch (e) { _swallow(e); } } }));
  o.push(_s9Knob(900, 410, 'kBrt', 'DU BRT', { def: 8 }));
  o.push(_s9Txt(742, 520, 'REVERSION', { fs: 10, col: '#cfd6dc' }));
  [['revPfd', 'PFD'], ['revMfd', 'MFD'], ['revEicas', 'EICAS'], ['revAdc', 'ADC'], ['revAhrs', 'AHRS']].forEach(([k, l], i) =>
    o.push(_s9Btn(525 + i * 90, 532, 80, 34, k, l, { fs: 10, pos: ['NORM', 'REV'], def: 'NORM', lit: () => s92c[k] === 'REV', act: () => { s92c[k] = s92c[k] === 'REV' ? 'NORM' : 'REV'; _s9cSave(); _s9cToast(`${l} REVERSION ${s92c[k]}`); } })));
  // FMS(UNS-1)
  o.push(_s9Plate(15, 625, 600, 330, 'FMS (UNS-1)', { fill: '#202528' }));
  o.push(_s9Disp(60, 655, 510, 170, 'fms', { fs: 15, col: '#e8f0ff', bg: '#0a1220', lines: true, text: () => {
    const ll = (v, p, n) => { const a = Math.abs(v), d = Math.floor(a), m = (a - d) * 60; return (v >= 0 ? p : n) + String(d).padStart(p === 'N' ? 2 : 3, '0') + '°' + m.toFixed(2).padStart(5, '0') + "'"; };
    const wp = _s9cT(() => S.wps[S.awp], null), u = new Date();
    return [`NAV 1/1          ${String(u.getUTCHours()).padStart(2, '0')}:${String(u.getUTCMinutes()).padStart(2, '0')}Z`,
      `POS ${_s9cT(() => ll(S.lat, 'N', 'S'), '---')} ${_s9cT(() => ll(S.lon, 'E', 'W'), '---')}`,
      `TO  ${wp ? (wp.name || wp.id || 'WPT') : '-----'}`,
      `GS ${Math.round(_s9cT(() => (Number.isFinite(S.gs) ? S.gs : S.spd), 0))} KT   HDG ${String(Math.round(_s9cT(() => toMag(S.hdg), 0) + 360) % 360).padStart(3, '0')}°`,
      `FUEL ${Math.round(_s9cT(() => fuelLeft() + fuelRight(), 0))}`];
  } }));
  ['NAV', 'FPL', 'DATA', 'PERF', 'TUNE', 'MSG', 'DTO', 'MENU'].forEach((l, i) => o.push(_s9Btn(40 + i * 69, 845, 62, 34, 'fk:' + l, l, { fs: 10, act: () => {
    if (l === 'DTO' || l === 'FPL') { try { if (typeof toggleConsolePop === 'function' && typeof ckConPop !== 'undefined') toggleConsolePop('cdu'); } catch (e) { _swallow(e); } }
  } })));
  o.push(_s9Txt(315, 905, 'FPL · DTO — CDU 를 띄워 비행계획을 고칩니다', { fs: 10, col: '#9aa3aa', w: 'normal' }));
  // FD · AP · SAS · TRIM · OEI TRAIN
  o.push(_s9Plate(630, 625, 355, 330, 'AUTOPILOT'));
  const lpb = (ov) => ({ ov, act: () => { try { ovhdSet(ov, ovhdGet(ov) === 'IN' ? 'OUT' : 'IN'); } catch (e) { _swallow(e); } }, lit: () => _s9cT(() => ovhdGet(ov) === 'IN', false) });
  o.push(_s9Btn(650, 660, 100, 44, 'ap1', 'AP 1', Object.assign({ fs: 13 }, lpb('ap1'))));
  o.push(_s9Btn(760, 660, 100, 44, 'ap2', 'AP 2', Object.assign({ fs: 13 }, lpb('ap2'))));
  o.push(_s9Btn(870, 660, 100, 44, 'fd', 'FD', { fs: 13, lit: () => s92c.fd !== 'OFF', act: () => { s92c.fd = s92c.fd === 'OFF' ? 'ON' : 'OFF'; _s9cSave(); } }));
  o.push(_s9Btn(650, 716, 100, 44, 'sas', 'SAS', { fs: 13, lit: () => s92c.sas !== 'OFF', act: () => { s92c.sas = s92c.sas === 'OFF' ? 'ON' : 'OFF'; _s9cSave(); } }));
  o.push(_s9Btn(760, 716, 100, 44, 'trim', 'TRIM', { fs: 13, lit: () => s92c.trim !== 'OFF', act: () => { s92c.trim = s92c.trim === 'OFF' ? 'ON' : 'OFF'; _s9cSave(); } }));
  o.push(_s9Btn(870, 716, 100, 44, 'cplr', 'CPLR', { fs: 13, lit: () => _s9cT(() => navApOn || altHoldOn || hdgSelOn, false), act: () => { try { afcsReleaseAll(); _s9cToast('COUPLER 풀림 — AFCS 모드 모두 해제'); } catch (e) { _swallow(e); } } }));
  o.push(_s9Guard(720, 830, 'oeiTrn', 'OEI TRAIN', { ov: 'trng1', pos: ['NORM', 'TRNG'], set: v => { ovhdSet('trng1', v); ovhdSet('trng2', v); _s9cToast(v === 'TRNG' ? 'OEI TRAINING — 한쪽 엔진 고장 연습(출력 제한)' : 'OEI TRAINING 끔', v === 'TRNG' ? 'warn' : ''); } }));
  o.push(_s9Tog(880, 830, 'hvrAug', 'HVR AUG', { pos: ['ON', 'OFF'], def: 'ON' }));
  // WX RADAR
  o.push(_s9Plate(15, 970, 300, 215, 'WX RADAR'));
  o.push(_s9Knob(80, 1070, 'wxMode', 'MODE', { pos: ['OFF', 'SBY', 'TST', 'ON', 'MAP'], def: 'OFF' }, 22));
  o.push(_s9Knob(170, 1070, 'wxGain', 'GAIN', { def: 5 }, 20));
  o.push(_s9Knob(255, 1070, 'wxTilt', 'TILT', { def: 5 }, 20));
  // CPI(충돌 위치 지시기) · ELT
  o.push(_s9Plate(330, 970, 285, 215, 'CPI / ELT'));
  o.push(_s9Guard(395, 1060, 'cpi', 'CPI', { pos: ['ARM', 'ON'], def: 'ARM' }));
  o.push(_s9Btn(450, 1030, 70, 32, 'cpiTst', 'TEST', { fs: 10, act: () => _s9cToast('CPI TEST — 비컨 정상') }));
  o.push(_s9Btn(530, 1030, 70, 32, 'cpiRst', 'RESET', { fs: 10, act: () => _s9cToast('CPI RESET') }));
  o.push(_s9Tog(530, 1110, 'elt', 'ELT', { pos: ['ON', 'ARM'], def: 'ARM' }));
  // 착륙장치 손잡이 · 주기 브레이크 · 화물 고리
  o.push(_s9Plate(630, 970, 355, 415, 'LANDING GEAR'));
  _s9cReg('gear', { get: () => (typeof s92GearDown === 'function' ? (s92GearDown() ? 'DOWN' : 'UP') : 'DOWN'), act: () => { if (typeof s92GearSet === 'function') s92GearSet(!s92GearDown()); } });
  o.push(`<g data-k="gear" class="s9-hit"><rect x="660" y="995" width="150" height="250" fill="transparent"/>` +
    `<rect x="728" y="1010" width="14" height="210" rx="6" fill="#0d1012" stroke="#000"/>` + _s9Txt(705, 1022, 'UP', { fs: 11 }) + _s9Txt(705, 1214, 'DN', { fs: 11 }) +
    `<g data-d="gear"><rect x="731" y="0" width="8" height="40" fill="#b9c0c6"/><circle cx="735" cy="0" r="22" fill="#f2f2f0" stroke="#555" stroke-width="2"/><rect x="720" y="-6" width="30" height="12" rx="3" fill="#cfd3d6"/></g></g>`);
  o.push(_s9Lamp(840, 1010, 120, 28, 'gl:nose', 'NOSE', () => s92GearDown()));
  o.push(_s9Lamp(840, 1046, 120, 28, 'gl:left', 'LEFT', () => s92GearDown()));
  o.push(_s9Lamp(840, 1082, 120, 28, 'gl:right', 'RIGHT', () => s92GearDown()));
  o.push(_s9Lamp(840, 1118, 120, 28, 'gl:warn', 'GEAR UP', () => typeof s92GearWarn === 'function' && s92GearWarn(), '#ff2a20'));
  o.push(_s9Tog(700, 1300, 'pkBrk', 'PARKING\nBRAKE', { ov: 'parkBrake', pos: ['SET', 'RELEASE'] }));
  o.push(_s9Btn(800, 1290, 160, 40, 'hookRel', 'CARGO HOOK\nRELEASE', { fs: 10, fill: '#4a3a12', act: () => { _s9cToast('CARGO HOOK RELEASE — 화물 고리 풀림', 'warn', 2000); try { if (typeof fdrNote === 'function') fdrNote('화물 고리 풀림'); } catch (e) { _swallow(e); } } }));
  // 사이드 콘솔 — 방향 기준 · 오디오
  o.push(_s9Plate(15, 1200, 600, 185, 'SIDE CONSOLE'));
  _s9cReg('dgSl', { pos: ['SLAVED', 'DG'], get: () => (_s9cT(() => hdgRef, 'MG') === 'DG' ? 'DG' : 'SLAVED'), act: () => { try { toggleHdgRef(); } catch (e) { _swallow(e); } } });
  o.push(_s9Tog(70, 1280, 'dgSl', 'COMPASS', { pos: ['SLAVED', 'DG'] }));
  o.push(_s9Btn(120, 1258, 50, 36, 'dgM', '−', { fs: 18, act: () => { try { dgAdjust(-1); } catch (e) { _swallow(e); } } }));
  o.push(_s9Btn(178, 1258, 50, 36, 'dgP', '+', { fs: 18, act: () => { try { dgAdjust(1); } catch (e) { _swallow(e); } } }));
  o.push(_s9Txt(174, 1312, 'SET HDG (DG)', { fs: 9, col: '#cfd6dc' }));
  o.push(_s9Disp(120, 1324, 108, 30, 'hdgRef', { text: () => [(_s9cT(() => hdgRef, 'MG') === 'DG' ? 'DG ' : 'MAG ') + String(Math.round(_s9cT(() => toMag(hdgInd()), 0) + 360) % 360).padStart(3, '0') + '°'], fs: 14 }));
  o.push(_s9Txt(430, 1228, 'AUDIO', { fs: 10, col: '#cfd6dc' }));
  [['vCom1', 'COM1'], ['vCom2', 'COM2'], ['vIcs', 'ICS'], ['vNav', 'NAV']].forEach(([k, l], i) => o.push(_s9Knob(290 + i * 82, 1300, k, l, { def: 7 }, 18)));
  return o.join('');
}
_s9Sheet('S92PD', 1000, 1400, {
  afcs: [15, 15, 600, 280], clk: [630, 15, 355, 280], radio: [15, 310, 470, 300], dcp: [500, 310, 485, 300],
  fms: [15, 625, 600, 330], ap: [630, 625, 355, 330], wx: [15, 970, 300, 215], cpi: [330, 970, 285, 215],
  gear: [630, 970, 355, 415], side: [15, 1200, 600, 185],
}, _s92PdSvg);

// ── 바뀌는 곳 그리기 ──
function _s9Lever(x, y, n, i) {   // 토글 — 위(0) · 가운데 · 아래
  const up = i === 0, mid = n === 3 && i === 1, dy = mid ? 0 : up ? -18 : 18, dx = mid ? 18 : 0;
  return `M${x} ${y}L${x + dx} ${y + dy}`;
}
function s92ConRender(hid, force) {
  const SH = S9_SHEETS[hid], host = document.getElementById(hid);
  if (!SH || !host || !host.dataset.built) return;
  if (!force && !host.getClientRects().length) return;
  const root = host.querySelector('.s9-svg'); if (!root) return;
  const now = Date.now(), test = (s92c.lampTestT || 0) > now;
  root.querySelectorAll('[data-d]').forEach(el => {
    const d = el.dataset.d;
    if (d.endsWith(':t')) { const k = d.slice(0, -2), v = s92ConGet(k), s = v === undefined ? '' : String(v); if (el.textContent !== s) el.textContent = s; return; }
    if (d.endsWith(':l')) return;
    if (d.endsWith(':lit')) { const s = _S9C[d.slice(0, -4)], on = test || (s && s.lit && _s9cT(s.lit, false)); const f = on ? '#38ff6a' : '#1a2a1e'; if (el.getAttribute('fill') !== f) el.setAttribute('fill', f); return; }
    const s = _S9C[d]; if (!s) return;
    if (s.lamp) { const on = test || _s9cT(s.on, false), f = on ? s.col : '#1a1d20'; if (el.getAttribute('fill') !== f) el.setAttribute('fill', f); return; }
    if (s.disp) {
      const L = _s9cT(s.text, []) || [], key = L.join('|');
      if (el.dataset.v === key) return; el.dataset.v = key;
      const x = +el.dataset.x, y = +el.dataset.y, w = +el.dataset.w, h = +el.dataset.h, fs = s.fs || 14;
      el.innerHTML = s.lines ? L.map((t, i) => _s9Txt(x + 14, y + 26 + i * (fs * 1.9), t, { fs, col: s.col || S9C.grn, a: 'start', w: 'normal' })).join('')
        : L.map((t, i) => _s9Txt(x + w / 2, y + h / 2 + fs * 0.36 + (i - (L.length - 1) / 2) * fs * 1.1, t, { fs, col: s.col || S9C.grn, w: 'normal' })).join('');
      return;
    }
    if (s.clock) {
      const t = new Date(), hA = ((t.getHours() % 12) + t.getMinutes() / 60) * Math.PI / 6, mA = (t.getMinutes() + t.getSeconds() / 60) * Math.PI / 30, sA = t.getSeconds() * Math.PI / 30, key = t.getSeconds();
      if (el.dataset.v === String(key)) return; el.dataset.v = String(key);
      const hand = (a, r, w, c) => `<line x1="760" y1="150" x2="${(760 + r * Math.sin(a)).toFixed(1)}" y2="${(150 - r * Math.cos(a)).toFixed(1)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
      el.innerHTML = hand(hA, 40, 5, '#fff') + hand(mA, 60, 3, '#fff') + hand(sA, 66, 1.4, '#ff5a3a') + '<circle cx="760" cy="150" r="4" fill="#fff"/>';
      return;
    }
    const v = s92ConGet(d);
    if (el.tagName === 'path' && el.dataset.n) { const pos = s.pos || ['OFF', 'ON'], i = Math.max(0, pos.indexOf(v)); const p = _s9Lever(+el.dataset.cx, +el.dataset.cy, +el.dataset.n, pos.length === 2 ? i : i); if (el.getAttribute('d') !== p) el.setAttribute('d', p); return; }
    if (el.tagName === 'line' && el.dataset.r) {   // 노브 — 숫자는 7시 반(0) … 4시 반(10) · 위치 목록은 고르게
      const r = +el.dataset.r, cx = +el.dataset.cx, cy = +el.dataset.cy;
      const a = (s.pos ? -120 + 240 * Math.max(0, s.pos.indexOf(v)) / Math.max(1, s.pos.length - 1) : (s.knob ? -135 + 27 * (+v || 0) : 0)) * Math.PI / 180;
      el.setAttribute('x2', (cx + r * Math.sin(a)).toFixed(1)); el.setAttribute('y2', (cy - r * Math.cos(a)).toFixed(1));
      return;
    }
    if (el.dataset.guard) { const open = (_s9cGuardT[d] || 0) > now, pos = s.pos || ['OFF', 'ON'], on = v !== pos[0] && v !== 'OFF' && v !== 'NORM' && v !== 'ARM' && v !== undefined;
      el.setAttribute('height', open ? '16' : '50'); el.setAttribute('opacity', on ? '0.55' : '1'); return; }
    if (el.dataset.btn) { const fl = _s9cFlash.k === d && now < _s9cFlash.until; el.classList.toggle('s9-flash', fl); return; }
    if (/^ecl\d$/.test(d)) { const i = ['OFF', 'STOP', 'IDLE', 'FLY'].indexOf(v), y = 692 + Math.max(0, i) * 42, x = +el.dataset.x;
      const h = `<rect x="${x - 4}" y="${y - 2}" width="8" height="30" fill="#9aa3aa"/><rect x="${x - 26}" y="${y - 14}" width="52" height="22" rx="6" fill="${v === 'OFF' || v === 'STOP' ? '#d6281c' : '#e8e8e8'}" stroke="#222" stroke-width="2"/>`;
      if (el.dataset.v !== h) { el.dataset.v = h; el.innerHTML = h; } return; }
    if (d === 'rotBrk') { el.setAttribute('transform', v === 'ON' ? 'translate(0,28)' : ''); return; }
    if (d === 'gear') { el.setAttribute('transform', `translate(0,${v === 'UP' ? 1040 : 1190})`); return; }
  });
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
function s92ConZoom(hid, sec, ms) {
  const SH = S9_SHEETS[hid], host = document.getElementById(hid), r = _s9Svg(hid); if (!SH || !host || !r) return;
  if (!sec || !SH.secs[sec]) { SH.zm.cur = null; host.classList.remove('s9-zoom'); _s9VbTo(SH, [0, 0, SH.W, SH.H], ms); return; }
  let [x, y, w, h] = SH.secs[sec]; const pad = 10; x -= pad; y -= pad; w += 2 * pad; h += 2 * pad;
  const b = r.getBoundingClientRect(), ar = b.width > 0 && b.height > 0 ? b.width / b.height : SH.W / SH.H;
  if (w / h < ar) { const nw = h * ar; x -= (nw - w) / 2; w = nw; } else { const nh = w / ar; y -= (nh - h) / 2; h = nh; }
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
  if (!SH.zm.cur) { if (sec && (touch || !g)) { e.preventDefault(); e.stopPropagation(); s92ConZoom(SH.hid, sec); return; } }
  else if (sec !== SH.zm.cur) { e.preventDefault(); e.stopPropagation(); s92ConZoom(SH.hid, sec || null); return; }
  if (!g) return;
  e.preventDefault(); e.stopPropagation();
  let side = 1;
  if (g.dataset.knob) { const b = g.getBoundingClientRect(); side = e.clientX < b.left + b.width / 2 ? -1 : 1; }
  s92ConAct(g.dataset.k, side);
}
function s92ConBuild() {
  Object.values(S9_SHEETS).forEach(SH => {
    const host = document.getElementById(SH.hid);
    if (!host || host.dataset.built) return;
    host.dataset.built = '1'; host.classList.add('s9-host');
    host.innerHTML = `<svg class="s9-svg" viewBox="0 0 ${SH.W} ${SH.H}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">` +
      `<rect x="0" y="0" width="${SH.W}" height="${SH.H}" rx="10" fill="${S9C.panel}"/>` + SH.svg() + '</svg>' +
      '<button type="button" class="s9-back" title="전체 콘솔로 돌아가기(Esc)">◀ 전체 콘솔</button>';
    _s9cSave();
    host.addEventListener('pointerdown', e => _s9Down(SH, e));
    host.querySelector('.s9-back').addEventListener('click', e => { e.stopPropagation(); s92ConZoom(SH.hid, null); });
    SH.zm.cur = null; SH.zm.vb = [0, 0, SH.W, SH.H];
    s92ConRender(SH.hid, true);
  });
}
function s92ConReset() {
  Object.keys(s92c).forEach(k => delete s92c[k]);
  Object.entries(_S9C).forEach(([k, s]) => { if (!s.ov && !s.get && !s.act && !s.disp && !s.lamp && !s.clock) s92c[k] = s.knob ? (s.def != null ? s.def : 5) : (s.def != null ? s.def : (s.pos || ['OFF', 'ON'])[0]); });
  _s9cSave(); s92ConRenderAll(true);
}
try { appRegister({ s92ConZoom, s92ConReset }); } catch (e) { _swallow(e); }
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; Object.values(S9_SHEETS).forEach(SH => { const r = _s9Svg(SH.hid); if (SH.zm.cur && r && r.getClientRects().length) s92ConZoom(SH.hid, null); }); });
// RESET 단추(콘솔 창 아래) — S-92 판의 제 스위치도 처음으로
['ovhd-reset', 'lcon-reset'].forEach(id => { const rs = document.getElementById(id); if (rs && !rs.dataset.s9) { rs.dataset.s9 = '1'; rs.addEventListener('click', () => s92ConReset()); } });
s92ConBuild();
setInterval(() => { try { s92ConBuild(); s92ConRenderAll(); } catch (e) { _swallow(e); } }, 400);
