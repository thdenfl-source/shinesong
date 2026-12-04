'use strict';
// ══════════════════════════════════════════════════════
// S-92A 콘솔 — 오버헤드(UPPER CONSOLE · 'S92OV') · 센터 페디스털 + 양쪽 사이드 콘솔(LOWER CONSOLE · 'S92PD')
//   eIPP(조종석 그림 자료) 배치 그대로 — 회로차단기 판은 뺐다. 좌표는 그림 자료 한 쪽(가로 1068)의 점 그대로 쓴다(viewBox 가 그 자리를 비춘다)
//   오버헤드   맵 라이트 · EXT LIGHTS / ANTI-ICE | COCKPIT LIGHTS · POWER · MISC SYS · FIRE EXTG · ARTEX ELT · FUEL PRIME · ENG IGN |
//             TEST · CVR/FDR · HYDRAULICS · AP PWR RESET | 엔진 사분면(START · FUEL · STOP/IDLE/FLY 레버) · 예비 나침반 |
//             DOME · INT LIGHTS · EMERG LTS · ECS · FLOTATION · LIFE RAFT · 로터 브레이크 압력계 · 손잡이
//   페디스털   AFCS MODE SELECTOR 둘 · 크로노미터 | RTU 둘 · REVERSION CONTROL · LDG GEAR | DCP 둘 · FLOTATION ARMING |
//             FMS · FD/AP/SAS/TRIM · OEI TRAIN | COURSE/HEADING · WX RADAR · CPI | 손받침 · CARGO HOOK · PARKING BRAKE
//   사이드     왼쪽(기장) — COMPASS DG/SLAVED · SET HDG · 오디오 · CVR · 오른쪽(부기장) — PBS-250 브리핑 · COMPASS · 오디오 · CVR
//   흰수리와 같은 계통은 흰수리 스위치 값(17-upper.js · 19-lower.js ovhdGet · ovhdSet)을 그대로 쓴다 — BATT · GEN · APU · AIR SOURCE · 엔진 레버(pcd) ·
//     연료(fuel) · 소화(fire) · 방빙 · 피토 · 와이퍼 · 등 · AP1/2 · 뜸주머니 · 주기 브레이크. 나머지는 위치만 기억(s92ConState)
//   AFCS 단추 · 노브는 FCP 와 같은 함수(fcpSync · toggleAltHold · vsPush · altaPush · navCplPush · crhtPush · tdhEngage · applyDelta)
//   토글은 누른 쪽으로 움직인다(위 반 · 아래 반 — 가로 토글은 왼쪽 · 오른쪽) · 노브는 왼쪽 반 −1 · 오른쪽 반 +1 · RESET/TEST 는 놓으면 돌아온다
//   판을 누르면 그 판을 창 가득(62b-ka32con.js 와 같은 방식) — ◀ 전체 콘솔 · 판 밖 · Esc 로 돌아온다
//   (data-ac="s92" — S-92 일 때만 읽는다 · 17-upper.js · 19-lower.js 가 'S92OV' · 'S92PD' 칸을 만든다)
// ══════════════════════════════════════════════════════
const S9C_KEY = 's92ConState';
let s92c = {};
try { const v = JSON.parse(localStorage.getItem(S9C_KEY) || 'null'); if (v && typeof v === 'object') s92c = v; } catch (e) { _swallow(e); }
const _S9C = {};                 // 조작 이름 → { pos, def, ov, from, to, get, set, act, knob, tog, mom, guard … }
let _s9cFlash = { k: '', until: 0 };
const _s9cGuardT = {};           // 덮개 열린 때(이름 → 닫힐 시각)
const _s9cMom = {};              // 놓으면 돌아오는 자리(RESET · TEST) — 이름 → 돌아올 시각
function _s9cSave() { try { localStorage.setItem(S9C_KEY, JSON.stringify(s92c)); } catch (e) { _swallow(e); } }
const _s9cT = (f, d) => { try { const v = f(); return v == null ? d : v; } catch (e) { return d; } };
const _s9cEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const _s9cToast = (m, k = '', ms = 1800) => { try { uiToast(m, k, ms); } catch (e) { _swallow(e); } };
function _s9cReg(k, spec = {}) {
  spec = _S9C[k] = Object.assign({}, _S9C[k], spec);   // 먼저 등록한 일(act · get)은 그림 조각이 덮어쓰지 않는다
  if (spec.ov || spec.get || spec.disp || spec.lamp || spec.leg) return;
  if (!(k in s92c)) s92c[k] = _s9cDef(spec);
}
function _s9cDef(s) { return s.knob ? (s.def != null ? s.def : 5) : (s.def != null ? s.def : (s.pos || ['OFF', 'ON'])[0]); }
function s92ConGet(k) {
  const s = _S9C[k]; if (!s) return undefined;
  if (s.mom && (_s9cMom[k] || 0) > Date.now()) return s.mom;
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
// 토글 한 칸 — 둘이면 뒤집고 · 셋이면 누른 쪽으로(끝이면 되돌아온다)
function _s9cStep(pos, cur, side) {
  const i = Math.max(0, pos.indexOf(cur));
  if (pos.length === 2) return pos[1 - i];
  let n = i + (side < 0 ? -1 : 1); if (n < 0 || n >= pos.length) n = i - (side < 0 ? -1 : 1);
  return pos[Math.max(0, Math.min(pos.length - 1, n))];
}
// 누름 — side: 노브 · 가로 토글 왼쪽 반 −1 · 오른쪽 반 +1 / 세로 토글 위 반 −1 · 아래 반 +1
function s92ConAct(k, side = 1) {
  const s = _S9C[k]; if (!s) return;
  _s9cFlash = { k, until: Date.now() + 260 };
  if (s.guard && !((_s9cGuardT[k] || 0) > Date.now())) {   // 덮개 — 처음 누름은 덮개만 연다(4초)
    _s9cGuardT[k] = Date.now() + 4000; _s9cToast(`${s.name || k} — 덮개 열림 · 다시 누르면 바뀝니다`, 'warn', 2000);
  } else if (s.act) { try { s.act(side); } catch (e) { _swallow(e); } }
  else if (s.knob) { const lo = s.min != null ? s.min : 0, hi = s.max != null ? s.max : 10; s92ConSet(k, Math.max(lo, Math.min(hi, (+s92ConGet(k) || 0) + side))); }
  else if (s.tog) {
    const pos = s.pos || ['OFF', 'ON'], nv = _s9cStep(pos, s92ConGet(k), side);
    if (s.mom && nv === s.mom) {                         // 놓으면 돌아오는 자리 — 잠깐 보이고 할 일만 한다
      _s9cMom[k] = Date.now() + (s.momMs || 700);
      if (s.onMom) { try { s.onMom(); } catch (e) { _swallow(e); } } else _s9cToast(`${s.name || k} ${s.mom}`);
      setTimeout(() => s92ConRenderAll(true), (s.momMs || 700) + 30);
    } else s92ConSet(k, nv);
  }
  else { const pos = s.pos || ['OFF', 'ON'], i = pos.indexOf(s92ConGet(k)); s92ConSet(k, pos[(i + (side < 0 ? pos.length - 1 : 1)) % pos.length]); }
  s92ConRenderAll(true);
}

// ── 그림 조각 ── (data-k = 누를 자리 · data-d = 바뀌는 곳) — 단위는 그림 자료의 점(글자 4 안팎)
// 판 색 — 팬더 하부 패널 색감(48d lc-gry): 위가 밝은 진회색 판 · 검은 받침 · 은빛 나사(판 바탕은 _s9cDefs 의 s9pl 그라디언트)
const S9C = { grn: '#4dff7a', wht: '#f2f4f5', pnl: '#4b4a4e', pnlD: '#424145', edge: '#0b0b0c', bg: '#09090a', amb: '#ffb21e' };
const S9F = 'Arial Narrow, Roboto Condensed, Arial, Helvetica, sans-serif';
let _s9P = 'o';                  // 줄무늬 무늬 이름(판마다 다르게)
function _s9Txt(x, y, s, o = {}) {
  return `<text x="${x}" y="${y}" font-size="${o.fs || 4.2}" fill="${o.col || S9C.wht}" text-anchor="${o.a || 'middle'}"${o.id ? ` data-d="${o.id}"` : ''}` +
    `${o.rot ? ` transform="rotate(${o.rot} ${x} ${y})"` : ''} font-family="${S9F}" font-weight="${o.w || 'bold'}"${o.ls ? ` letter-spacing="${o.ls}"` : ''}>${_s9cEsc(s)}</text>`;
}
// 여러 줄 이름 — 마지막 줄이 y
const _s9Lbl = (x, y, s, o = {}) => String(s).split('\n').map((l, i, a) => _s9Txt(x, y - (a.length - 1 - i) * (o.lh || 5.4), l, o)).join('');
// 세로로 한 글자씩(O F F)
const _s9Vert = (x, y, s, o = {}) => [...String(s)].map((c, i, a) => _s9Txt(x, y + 1.5 + (i - (a.length - 1) / 2) * (o.lh || 4), c, Object.assign({ fs: 3.6 }, o))).join('');
// 고정 나사(Dzus — 홈 있는 동그라미) · + 나사
const _s9Dz = (x, y, r = 3.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#1a1a1c" stroke="#060607" stroke-width=".7"/><circle cx="${x}" cy="${y}" r="${r * .74}" fill="url(#s9sc-${_s9P})"/><line x1="${x - r * .6}" y1="${y}" x2="${x + r * .6}" y2="${y}" stroke="#2a2827" stroke-width="${r * .26}"/>`;
const _s9Sc = (x, y, r = 2.2) => `<path d="M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}" stroke="#141618" stroke-width="${r * .55}"/>`;
// 판 — 회색 바탕 · 모서리 Dzus · 안쪽 흰 테두리(o.box · 제목은 테두리 위)
function _s9Pnl(x1, y1, x2, y2, o = {}) {
  let s = `<rect x="${x1}" y="${y1}" width="${x2 - x1}" height="${y2 - y1}" rx="${o.rx || 1.5}" fill="${o.fill || `url(#s9pl-${_s9P})`}" stroke="${S9C.edge}" stroke-width="1.4"/>` +
    `<path d="M${x1 + 1.5} ${y1 + .9}H${x2 - 1.5}" stroke="rgba(255,255,255,.16)" stroke-width=".7"/>`;   // 위 가장자리에 비치는 빛
  if (o.dz !== 0) { const d = o.dzIn || 5.5; s += [[x1 + d, y1 + d], [x2 - d, y1 + d], [x1 + d, y2 - d], [x2 - d, y2 - d]].map(([a, b]) => _s9Dz(a, b, o.dzR || 3.2)).join(''); }
  (o.sc || []).forEach(([a, b]) => { s += _s9Sc(a, b); });
  if (o.box) s += _s9Box(...o.box, o.title);
  return s;
}
function _s9Box(x1, y1, x2, y2, title) {
  // 제목이 있으면 윗줄을 제목 폭만큼 끊는다(판 바탕이 그라디언트라 덮개 사각형 대신)
  const w = title ? title.length * 2.3 + 4 : 0, m = (x1 + x2) / 2, r = 1.4;
  let s = title
    ? `<path d="M${m - w / 2} ${y1}H${x1 + r}Q${x1} ${y1} ${x1} ${y1 + r}V${y2 - r}Q${x1} ${y2} ${x1 + r} ${y2}H${x2 - r}Q${x2} ${y2} ${x2} ${y2 - r}V${y1 + r}Q${x2} ${y1} ${x2 - r} ${y1}H${m + w / 2}" fill="none" stroke="#e9ecee" stroke-width=".7"/>`
    : `<rect x="${x1}" y="${y1}" width="${x2 - x1}" height="${y2 - y1}" rx="${r}" fill="none" stroke="#e9ecee" stroke-width=".7"/>`;
  if (title) s += _s9Txt(m, y1 + 1.5, title, { fs: 4.2 });
  return s;
}
// 꺾쇠 제목 — ┌── 제목 ──┐
function _s9Brk(x1, x2, y, title, o = {}) {
  const w = title ? title.length * (o.fs || 4) * .52 + 3 : 0, m = (x1 + x2) / 2;
  return `<path d="M${x1} ${y + 2.2}V${y}H${m - w / 2}M${m + w / 2} ${y}H${x2}V${y + 2.2}" fill="none" stroke="#e9ecee" stroke-width=".6"/>` + (title ? _s9Txt(m, y + 1.5, title, { fs: o.fs || 4 }) : '');
}
// 노랑 · 검정 줄무늬 테
function _s9Stripe(x1, y1, x2, y2, o = {}) {
  const t = o.t || 4;
  return `<rect x="${x1}" y="${y1}" width="${x2 - x1}" height="${y2 - y1}" fill="url(#s9st-${_s9P})" stroke="#111" stroke-width=".5"/>` +
    (o.solid ? '' : `<rect x="${x1 + t}" y="${y1 + t}" width="${x2 - x1 - 2 * t}" height="${y2 - y1 - 2 * t}" fill="${o.fill || S9C.pnl}"/>`);
}
const _s9cDefs = () => `<defs><linearGradient id="s9pl-${_s9P}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#57555a"/><stop offset=".5" stop-color="#4b4a4e"/><stop offset="1" stop-color="#424145"/></linearGradient>` +
  `<radialGradient id="s9sc-${_s9P}" cx=".4" cy=".32" r=".8"><stop offset="0" stop-color="#c9c5c2"/><stop offset=".6" stop-color="#827e7c"/><stop offset="1" stop-color="#484543"/></radialGradient><pattern id="s9st-${_s9P}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#f2c613"/><rect width="3.4" height="7" fill="#141414"/></pattern>` +
  `<radialGradient id="s9kn-${_s9P}" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#e4e7ea"/><stop offset=".7" stop-color="#a9afb5"/><stop offset="1" stop-color="#6d7379"/></radialGradient>` +
  `<radialGradient id="s9bk-${_s9P}" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#55595e"/><stop offset=".8" stop-color="#1b1d20"/><stop offset="1" stop-color="#0c0d0e"/></radialGradient>` +
  `<radialGradient id="s9rd-${_s9P}" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#ff8c7c"/><stop offset=".6" stop-color="#d4180c"/><stop offset="1" stop-color="#7a0b05"/></radialGradient>` +
  `<linearGradient id="s9hd-${_s9P}" x1="0" x2="1"><stop offset="0" stop-color="#a7adb3"/><stop offset=".45" stop-color="#f4f5f6"/><stop offset="1" stop-color="#9aa0a6"/></linearGradient></defs>`;

// 토글 — pos[0] 위(가로면 왼쪽) · 셋이면 가운데 = pos[1] · 마지막 아래(오른쪽)
//   spec: big(흰 큰 잠금 토글) · h(가로) · mid('L'|'R'|'H' — 가운데 글자 자리) · ly(이름 아랫줄 y) · txt:false(자리 글자 안 씀) · mom(놓으면 돌아오는 자리)
function _s9Tog(x, y, k, label, spec = {}) {
  _s9cReg(k, Object.assign({ tog: true, name: String(label || k).replace(/\n/g, ' ') }, spec));
  const pos = spec.pos || ['OFF', 'ON'], n = pos.length, fs = 3.7, txt = spec.txt !== false, h = !!spec.h;
  let s = `<g data-k="${k}" class="s9-hit" data-tg="${h ? 'h' : 'v'}">` +
    (h ? `<rect x="${x - 13}" y="${y - 8}" width="26" height="16" fill="transparent"/>` : `<rect x="${x - 9}" y="${y - 14}" width="18" height="28" fill="transparent"/>`);
  if (label) s += _s9Lbl(x, spec.ly != null ? spec.ly : (h ? y - 9 : y - 17), label, { fs: spec.lfs || 4.2 });
  if (txt) {
    if (h) {
      s += _s9Txt(x - 8, y + 1.4, pos[0], { fs, a: 'end' }) + _s9Txt(x + 8, y + 1.4, pos[n - 1], { fs, a: 'start' });
      if (n === 3) s += _s9Txt(x, y + 10, pos[1], { fs });
    } else {
      s += _s9Txt(x, y - 10.5, pos[0], { fs }) + _s9Txt(x, y + 12, pos[n - 1], { fs });
      if (n === 3) s += spec.mid === 'H' ? _s9Txt(x - 7, y + 1.4, pos[1], { fs, a: 'end' }) : spec.mid === 'HR' ? _s9Txt(x + 7, y + 1.4, pos[1], { fs, a: 'start' })
        : _s9Vert(spec.mid === 'R' ? x + 8 : x - 8, y, pos[1], { fs: 3.4 });
    }
  }
  s += `<g data-d="${k}" data-tog="${spec.big ? 'big' : h ? 'h' : 'v'}" data-cx="${x}" data-cy="${y}" data-n="${n}" pointer-events="none"></g>`;
  if (spec.guard) s += `<rect data-d="${k}" data-guard="1" data-y="${y - 9}" data-h="18" x="${x - 6.5}" y="${y - 9}" width="13" height="18" rx="1.5" fill="${spec.gcol || 'rgba(214,40,28,.55)'}" stroke="${spec.gedge || '#7a120c'}" stroke-width=".7" pointer-events="none"/>`;
  return s + '</g>';
}
function _s9TogArt(art, cx, cy, i, n) {
  const big = art === 'big', hz = art === 'h', R = big ? 5 : 4.3;
  const dir = n === 2 ? (i === 0 ? -1 : 1) : (i === 0 ? -1 : i === n - 1 ? 1 : 0);
  const hex = [0, 1, 2, 3, 4, 5].map(j => { const a = j * Math.PI / 3 + Math.PI / 6; return (cx + R * Math.cos(a)).toFixed(2) + ',' + (cy + R * Math.sin(a)).toFixed(2); }).join(' ');
  let s = `<polygon points="${hex}" fill="#c9cdd1" stroke="#5b6066" stroke-width=".5"/><circle cx="${cx}" cy="${cy}" r="${R * .6}" fill="#7e858c" stroke="#3b3f43" stroke-width=".4"/>`;
  if (!dir) return s + `<circle cx="${cx}" cy="${cy}" r="${big ? 3.2 : 2.2}" fill="url(#s9kn-${_s9P})" stroke="#555" stroke-width=".4"/>`;
  const L = big ? 6.5 : 7.2, ex = hz ? cx + dir * L : cx, ey = hz ? cy : cy + dir * L;
  s += `<line x1="${cx}" y1="${cy}" x2="${ex}" y2="${ey}" stroke="#d9dde0" stroke-width="${big ? 3.4 : 2.2}" stroke-linecap="round"/><line x1="${cx}" y1="${cy}" x2="${ex}" y2="${ey}" stroke="#f7f8f9" stroke-width="${big ? 1.2 : .7}" stroke-linecap="round"/>`;
  return s + (big ? `<ellipse cx="${ex}" cy="${ey}" rx="3.6" ry="2.9" fill="url(#s9kn-${_s9P})" stroke="#5d6267" stroke-width=".5"/>` : `<circle cx="${ex}" cy="${ey}" r="1.8" fill="#f8f9fa" stroke="#7d848a" stroke-width=".4"/>`);
}
// 노브 — 숫자(0 … 10 · 왼쪽 반 −1 · 오른쪽 반 +1) 또는 위치 목록(pos · ang 각도 · lp 글자 자리)
//   spec.arc — OFF ↔ BRT 화살 테 · spec.black — 검은 노브
function _s9Knob(x, y, k, label, spec = {}, r = 8) {
  _s9cReg(k, Object.assign(spec.pos ? {} : { knob: true }, spec, spec.pos && !spec.act && !spec.ov && !spec.get ? {
    act: side => { const p = spec.pos, i = p.indexOf(s92ConGet(k)); s92ConSet(k, p[Math.max(0, Math.min(p.length - 1, i + side))]); } } : {}));
  let s = `<g data-k="${k}" data-knob="1" class="s9-hit"><rect x="${x - r - 7}" y="${y - r - 7}" width="${2 * r + 14}" height="${2 * r + 14}" fill="transparent"/>`;
  if (label) s += _s9Lbl(x, spec.ly != null ? spec.ly : y - r - (spec.arc ? 6 : 4), label, { fs: spec.lfs || 4.2 });
  if (spec.arc) {
    const R = r + 2.8, a0 = -140 * Math.PI / 180, a1 = 140 * Math.PI / 180, P = a => [(x + R * Math.sin(a)).toFixed(2), (y - R * Math.cos(a)).toFixed(2)];
    s += `<path d="M${P(a0).join(' ')}A${R} ${R} 0 1 1 ${P(a1).join(' ')}" fill="none" stroke="#e9ecee" stroke-width=".6" stroke-dasharray="1.2 1.6"/>` +
      `<path d="M${P(a0 + .25).join(' ')}L${P(a0).join(' ')}M${P(a1 - .25).join(' ')}L${P(a1).join(' ')}" stroke="#e9ecee" stroke-width=".7"/>` +
      _s9Txt(x - r + .5, y + r + 6, spec.lo || 'OFF', { fs: 3.5 }) + _s9Txt(x + r - .5, y + r + 6, spec.hi || 'BRT', { fs: 3.5 });
  }
  if (spec.pos && spec.lp !== false) spec.pos.forEach((p, i) => {
    const lp = spec.lp && spec.lp[i]; if (lp) { s += _s9Lbl(lp[0], lp[1], p, { fs: lp[3] || 3.4, a: lp[2] || 'middle', lh: 3.8 }); return; }
    const a = (spec.ang ? spec.ang[i] : -120 + 240 * i / Math.max(1, spec.pos.length - 1)) * Math.PI / 180, R = r + 4.5, sx = Math.sin(a);
    s += _s9Txt(+(x + R * sx).toFixed(1), +(y - R * Math.cos(a) + 1.3).toFixed(1), p, { fs: 3.3, a: sx > .3 ? 'start' : sx < -.3 ? 'end' : 'middle' });
  });
  if (spec.black) s += `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#s9bk-${_s9P})" stroke="#050606" stroke-width=".6"/>`;
  else s += `<circle cx="${x}" cy="${y}" r="${r + .8}" fill="#26292c"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#s9kn-${_s9P})" stroke="#4d5257" stroke-width=".5"/><circle cx="${x}" cy="${y}" r="${r * .62}" fill="none" stroke="#8c9298" stroke-width=".5"/>`;
  s += `<line data-d="${k}" data-cx="${x}" data-cy="${y}" data-r="${r - .8}" x1="${x}" y1="${y}" x2="${x}" y2="${y - r + .8}" stroke="${spec.black ? '#f4f4f4' : '#202326'}" stroke-width="${spec.black ? 1.6 : 1.1}" stroke-linecap="round" pointer-events="none"/>`;
  return s + '</g>';
}
// 둥근 누름 단추(검정) — spec.lb: [x, y, 글자] 목록
function _s9Push(x, y, r, k, spec = {}) {
  _s9cReg(k, spec);
  return `<g data-k="${k}" class="s9-hit"><circle cx="${x}" cy="${y}" r="${r + 3}" fill="transparent"/><circle cx="${x}" cy="${y}" r="${r}" fill="#121315" stroke="#8b9197" stroke-width=".7"/>` +
    `<circle data-d="${k}" data-btn="1" cx="${x}" cy="${y}" r="${r * .68}" fill="${spec.fill || 'url(#s9bk-' + _s9P + ')'}" stroke="#000" stroke-width=".4"/>` +
    (spec.lb || []).map(([a, b, t, fs]) => _s9Lbl(a, b, t, { fs: fs || 3.6, lh: 4 })).join('') + '</g>';
}
// 둥근 상태 단추(오디오 단추 · 켜면 색) — spec.onCol · offCol
function _s9Rb(x, y, r, k, spec = {}) {
  _s9cReg(k, Object.assign({ pos: ['OFF', 'ON'] }, spec));
  return `<g data-k="${k}" class="s9-hit"><circle cx="${x}" cy="${y}" r="${r + 2}" fill="transparent"/><circle cx="${x}" cy="${y}" r="${r}" fill="#1a1c1e" stroke="#6f757b" stroke-width=".6"/>` +
    `<circle data-d="${k}" data-rb="1" data-on="${spec.onCol || '#e4e7ea'}" data-off="${spec.offCol || '#2b2e31'}" cx="${x}" cy="${y}" r="${r * .8}" fill="${spec.offCol || '#2b2e31'}" stroke="#000" stroke-width=".3"/>` +
    (spec.arrow ? `<path d="M${x + spec.arrow * r * .55} ${y}H${x - spec.arrow * r * .45}m${spec.arrow * 1.6} -1.4l${-spec.arrow * 1.6} 1.4l${spec.arrow * 1.6} 1.4" fill="none" stroke="#3a3d40" stroke-width=".6" pointer-events="none"/>` : '') + '</g>';
}
// 네모 단추 — 글자가 켜짐(lit() — 초록)이면 밝다 · spec.legTxt() 면 글자가 바뀐다
function _s9Key(x, y, w, h, k, leg, spec = {}) {
  _s9cReg(k, spec);
  const fs = spec.fs || 3.8;
  return `<g data-k="${k}" class="s9-hit"><rect x="${x - w / 2 - 1.5}" y="${y - h / 2 - 1.5}" width="${w + 3}" height="${h + 3}" fill="transparent"/>` +
    `<rect data-d="${k}" data-btn="1" x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx=".8" fill="${spec.fill || '#141618'}" stroke="${spec.edge || '#7d838a'}" stroke-width=".55"/>` +
    String(leg).split('\n').map((l, i, a) => `<text x="${x}" y="${(y + fs * .36 + (i - (a.length - 1) / 2) * fs * 1.05).toFixed(2)}" font-size="${fs}" text-anchor="middle" font-family="${S9F}" font-weight="bold" fill="${spec.lit ? '#3d5240' : (spec.col || '#e8ecef')}"${spec.lit || spec.legTxt ? ` data-d="${k}:leg"` : ''} pointer-events="none">${_s9cEsc(l)}</text>`).join('') + '</g>';
}
// 표시창 — text() 가 돌려준 줄들(at: [[x, y, 정렬, 색, 크기] …] 면 그 자리마다 · lines 면 위에서부터)
function _s9Disp(x, y, w, h, key, o = {}) {
  _S9C[key] = Object.assign({ disp: true }, o);
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx=".8" fill="${o.bg || '#050708'}" stroke="${o.edge || '#000'}" stroke-width=".8"/><g data-d="${key}" data-x="${x}" data-y="${y}" data-w="${w}" data-h="${h}" pointer-events="none"></g>`;
}
// 둥근 등(누르지 않는다) — 꺼지면 #1a1d20
function _s9Lamp(x, y, r, key, on, col = '#38ff6a') {
  _S9C[key] = { lamp: true, on, col };
  return `<circle cx="${x}" cy="${y}" r="${r + 1}" fill="#101113" stroke="#6b7177" stroke-width=".5"/><circle data-d="${key}" cx="${x}" cy="${y}" r="${r}" fill="#1a1d20"/><circle cx="${x - r * .3}" cy="${y - r * .35}" r="${r * .3}" fill="rgba(255,255,255,.35)" pointer-events="none"/>`;
}
// 켜지는 글자(표시창 안 ARM · TEST · 모드 이름)
function _s9Leg(x, y, key, t, on, col = S9C.grn, o = {}) {
  _S9C[key] = { leg: true, on, col, off: o.off || '#33383a' };
  return _s9Txt(x, y, t, Object.assign({ fs: 3.6, col: o.off || '#33383a', id: key }, o));
}
// 맵 라이트(기울어진 통)
function _s9MapLt(cx, cy, ang) {
  return `<g transform="rotate(${ang} ${cx} ${cy})"><rect x="${cx - 11}" y="${cy - 22}" width="22" height="38" rx="3" fill="#36393d" stroke="#111" stroke-width=".8"/>` +
    `<rect x="${cx - 9}" y="${cy - 25}" width="18" height="5" rx="1" fill="#2a2c2f"/>${[-6, 0, 6].map(d => `<rect x="${cx + d - 1.2}" y="${cy - 28}" width="2.4" height="4" fill="#2a2c2f"/>`).join('')}` +
    `<ellipse cx="${cx}" cy="${cy + 16}" rx="12.5" ry="6" fill="#0b0c0d" stroke="#000" stroke-width=".8"/><ellipse cx="${cx}" cy="${cy + 16}" rx="9" ry="4" fill="#1d1f21"/>` +
    `<rect x="${cx - 9}" y="${cy - 20}" width="4" height="34" fill="rgba(255,255,255,.08)"/></g>`;
}

// ── 판(시트) ── 두 장이 같은 엔진(확대 · 누름 · 그리기)을 쓴다 · x0 · y0 — 그림 자료 점에서 판이 비추는 자리
const S9_SHEETS = {};
// 13 야간 조명 — 오버헤드 COCKPIT LIGHTS 노브(0 OFF ~ 10 BRT)가 판마다 밝기를 정한다(야간 모드일 때만 — 낮에는 판 조명이 안 보인다)
//   OVHD → 오버헤드 · LWR → 센터 페디스털 · SIDE → 양쪽 사이드 콘솔 · INSTR PNL → DU 화면(63d-s92du.js _s92dDim)
//   s92LtFactor(k) — 0.3(노브 OFF) ~ 1(BRT) · 낮이면 늘 1
function s92LtFactor(k) {
  if (!document.body.classList.contains('night-mode')) return 1;
  const v = Math.max(0, Math.min(10, +(typeof s92c !== 'undefined' && s92c[k] != null ? s92c[k] : 6)));
  return +(0.3 + 0.07 * v).toFixed(3);
}
// 판 위에 덮는 검은 막(눌림은 통과) — [노브, x, y, w, h]
function _s9DimRects(hid) {
  const Z = hid === 'S92OV' ? [['ltOvhd', -500, -500, 3000, 3000]]
    : hid === 'S92PD' ? [['ltSide', -500, -500, 770, 3000], ['ltLwr', 270, -500, 530, 3000], ['ltSide', 800, -500, 1000, 3000]]
    : [['ltSide', -500, -500, 3000, 3000]];
  return Z.map(([k, x, y, w, h]) => `<rect data-dim="${k}" x="${x}" y="${y}" width="${w}" height="${h}" fill="#000" fill-opacity="0" pointer-events="none"/>`).join('');
}
function _s9Sheet(hid, x0, y0, W, H, secs, svg) { S9_SHEETS[hid] = { hid, x0, y0, W, H, secs, svg, zm: { cur: null, vb: [x0, y0, W, H], raf: 0, tok: 0 } }; }
const _s9OnOff = (ov, on = 'ON') => ({ ov, pos: ['OFF', 'ON'], from: v => v === on ? 'ON' : 'OFF', to: v => v === 'ON' ? on : 'OFF' });
const _s9Fcp = f => () => { try { f(); } catch (e) { _swallow(e); } try { if (typeof fcpsSync === 'function') fcpsSync(); if (typeof drawPFD === 'function') drawPFD(); } catch (e) { _swallow(e); } };
const _s9Rot = (field, step) => side => { try { applyDelta(field, side * step); } catch (e) { _swallow(e); } try { if (typeof fcpsSync === 'function') fcpsSync(); } catch (e) { _swallow(e); } };
const _s9Rad = k => _s9cT(() => cduRadio(k), null) || { act: '---.---', stb: '---.---' };
const _s9Hdg = () => (Math.round(_s9cT(() => toMag(S.hdg), 0)) % 360 + 360) % 360;
function _s9RadKnob(k, lo, hi, step) {
  return side => { const r = _s9cT(() => cduRadio(k), null); if (!r) return; let f = +r.stb + side * step; if (f < lo - 1e-6) f = hi; if (f > hi + 1e-6) f = lo; _s9cT(() => cduSetRadio(k, r.act, f.toFixed(/^nav/.test(k) ? 2 : 3))); };
}

// ═══ 오버헤드 — 그림 자료 3쪽(Overhead Control Panel) 그대로 · 회로차단기 판 뺌 ═══
function _s92OvSvg() {
  const o = [], T = _s9Txt;
  o.push(_s9MapLt(160, 272, -42), _s9MapLt(910, 270, 42));
  // ── EXT LIGHTS · ANTI-ICE(왼쪽 기둥) ──
  o.push(_s9Pnl(185, 244, 313, 388, { sc: [[221, 271], [278, 271], [221, 358], [278, 358]] }), _s9Pnl(185, 388, 313, 532, { sc: [[264, 494], [221, 433]] }));
  o.push(_s9Brk(196, 302, 248, 'EXT LIGHTS'), _s9Brk(198, 244, 255, 'ANTI COLL'), _s9Brk(250, 302, 255, 'LANDING'));
  o.push(_s9Tog(208, 279, 'acolU', 'UPPER', { ov: 'acolMode', pos: ['OFF', 'ON'], from: v => v === 'OFF' ? 'OFF' : 'ON', to: v => v === 'ON' ? 'BRT' : 'OFF' }));
  o.push(_s9Tog(234, 279, 'acolL', 'LWR', { def: 'ON' }));
  o.push(_s9Tog(261, 279, 'ldg1', 'NO 1', { get: () => (_s9cT(() => !!env.ldg, false) ? 'ON' : 'OFF'), set: v => { if (typeof kgLdgSet === 'function') kgLdgSet(v === 'ON'); } }));
  o.push(_s9Tog(291, 279, 'ldg2', 'NO 2'));
  o.push(_s9Tog(208, 323, 'posn', 'POSN', { ov: 'posMode', from: v => v === 'OFF' ? 'OFF' : 'ON', to: v => v === 'ON' ? 'STEADY' : 'OFF' }));
  o.push(_s9Tog(234, 323, 'logo', 'LOGO'));
  o.push(_s9Tog(208, 368, 'cargoLt', 'CARGO\nLOAD', { pos: ['CREW', 'OFF', 'ON'], def: 'OFF' }));
  o.push(_s9Tog(234, 368, 'stairLt', 'AIR\nSTAIR'));
  o.push(_s9Tog(261, 368, 'extEmerg', 'EXT\nEMERG', { pos: ['OFF', 'ARM', 'ON'], def: 'ARM' }));
  o.push(_s9Tog(291, 368, 'rotHead', 'ROTOR\nHEAD'));
  o.push(_s9Brk(196, 302, 395, 'ANTI-ICE'), _s9Brk(200, 262, 401, 'ENGINE'), _s9Brk(270, 304, 401, 'WDSHLD'));
  o.push(_s9Tog(212, 425, 'ai1', 'NO 1', _s9OnOff('engAi1')), _s9Tog(251, 425, 'ai2', 'NO 2', _s9OnOff('engAi2')));
  o.push(_s9Tog(278, 425, 'wsC', 'CPLT', _s9OnOff('wsCplt')), _s9Tog(296, 425, 'wsP', 'PLT\nOVRD', Object.assign({ big: true, txt: false, ly: 414 }, _s9OnOff('wsPlt'))));
  o.push(_s9Vert(305, 422, 'OFF'), T(296, 437, 'ON', { fs: 3.7 }));
  o.push(_s9Brk(198, 244, 442, 'PITOT HT'), _s9Brk(253, 300, 442, 'WDSHLD'));
  o.push(_s9Tog(208, 466, 'pitotC', 'CPLT', { def: 'ON' }));
  o.push(_s9Tog(234, 466, 'pitot', 'PLT', { ov: 'pitotHeat', from: v => v === 'OFF' ? 'OFF' : 'ON', to: v => v === 'ON' ? 'ON' : 'OFF' }));
  o.push(_s9Tog(264, 466, 'wiper', 'WIPER', { ov: 'wiper', pos: ['OFF', 'SLOW', 'FAST'], from: v => v === 'HI' ? 'FAST' : v === 'LOW' ? 'SLOW' : 'OFF', to: v => v === 'FAST' ? 'HI' : v === 'SLOW' ? 'LOW' : 'OFF' }));
  o.push(_s9Tog(288, 466, 'wash', 'WASH', { mom: 'ON', momMs: 1500, onMom: () => { const w = _s9cT(() => ovhdGet('wiper'), 'OFF'); _s9cT(() => ovhdSet('wiper', 'WASH')); setTimeout(() => _s9cT(() => ovhdSet('wiper', w === 'WASH' ? 'OFF' : w)), 1500); _s9cToast('WDSHLD WASH — 세척액 뿌림'); } }));
  o.push(_s9Tog(234, 510, 'pitotS', 'PITOT HT\nSTBY', { def: 'ON' }));
  o.push(_s9Brk(252, 300, 496, 'BLADE DE-ICE'));
  o.push(_s9Push(264, 510, 6.5, 'bdi1', { lb: [[264, 525, 'NO 1\nRESET']], act: () => _s9cToast('BLADE DE-ICE NO 1 RESET — 주로터 · 꼬리로터 가열 계통 다시 시작') }));
  o.push(_s9Push(288, 510, 6.5, 'bdi2', { lb: [[288, 525, 'NO 2\nRESET']], act: () => _s9cToast('BLADE DE-ICE NO 2 RESET') }));
  // ── COCKPIT LIGHTS ──
  o.push(_s9Pnl(322, 216, 747, 275, { box: [330, 223, 740, 271, 'COCKPIT LIGHTS'], sc: [[365, 230], [365, 263], [703, 230], [703, 263]] }));
  [['ltBkup', 425, 'BACK-UP\nIND'], ['ltInstr', 461, 'INSTR\nPNL'], ['ltSide', 498, 'SIDE'], ['ltOvhd', 534, 'OVHD'], ['ltLwr', 571, 'LWR'], ['ltPb', 608, 'P/B\nDIMMER'], ['ltFlood', 645, 'FLOOD']]
    .forEach(([k, x, l]) => o.push(_s9Knob(x, 251, k, l, { arc: true, def: 6, ly: 238 }, 7.5)));
  o.push(_s9Brk(487, 581, 231, 'CONSOLE'));
  // ── POWER · MISC SYS · FIRE EXTG · ELT · FUEL PRIME · ENG IGN ──
  o.push(_s9Pnl(322, 279, 577, 458, { box: [330, 286, 500, 392, 'POWER'], sc: [[342, 296], [440, 296], [342, 356], [497, 296], [497, 356], [568, 394], [568, 450], [507, 450], [507, 400]] }));
  o.push(_s9Box(330, 400, 495, 453, 'MISC SYS'));
  o.push(_s9Tog(371, 324, 'extPwr', 'AC\nEXT\nPWR', { pos: ['RESET', 'OFF', 'ON'], mom: 'RESET', ov: 'apuGen', from: v => v === 'GPU' ? 'ON' : 'OFF',
    to: v => v === 'ON' ? 'GPU' : (_s9cT(() => ovhdGet('apuGen'), 'OFF') === 'APU GEN' ? 'APU GEN' : 'OFF'), ly: 307 }));
  o.push(_s9Tog(395, 324, 'batt', 'BATT', _s9OnOff('batt')));
  o.push(_s9Tog(428, 324, 'apuGen', 'APU GEN', { pos: ['RESET', 'OFF', 'ON'], mom: 'RESET', ov: 'apuGen', from: v => v === 'APU GEN' ? 'ON' : 'OFF',
    to: v => v === 'ON' ? 'APU GEN' : (_s9cT(() => ovhdGet('apuGen'), 'OFF') === 'GPU' ? 'GPU' : 'OFF') }));
  o.push(_s9Tog(457, 324, 'apuCtl', 'APU\nCTRL', Object.assign({ big: true }, _s9OnOff('apuContr'))));
  o.push(_s9Tog(482, 324, 'airSrc', 'AIR SRCE\nHEAT/\nSTART', { pos: ['APU', 'ENG'], ov: 'airSour', from: v => v === 'APU' ? 'APU' : 'ENG', to: v => v, ly: 307, lfs: 3.8 }));
  o.push(_s9Tog(371, 374, 'dcBk', 'BACKUP', { pos: ['OFF', 'NORM'], def: 'NORM', big: true, ly: 355 }));
  o.push(_s9Brk(386, 438, 342, 'DC CONV'), _s9Brk(444, 492, 342, 'AC GEN'));
  o.push(_s9Tog(398, 374, 'dc1', 'NO 1', { pos: ['TEST', 'OFF', 'ON'], mom: 'TEST', ov: 'tru1', from: v => v === 'ON' ? 'ON' : 'OFF', to: v => v, ly: 352 }));
  o.push(_s9Tog(426, 374, 'dc2', 'NO 2', { pos: ['TEST', 'OFF', 'ON'], mom: 'TEST', ov: 'tru2', from: v => v === 'ON' ? 'ON' : 'OFF', to: v => v, ly: 352 }));
  o.push(_s9Tog(454, 374, 'gen1', 'NO 1', { pos: ['RESET', 'OFF', 'ON'], mom: 'RESET', ov: 'gen1', from: v => v === 'ON' ? 'ON' : 'OFF', to: v => v, ly: 352 }));
  o.push(_s9Tog(481, 374, 'gen2', 'NO 2', { pos: ['RESET', 'OFF', 'ON'], mom: 'RESET', ov: 'gen2', from: v => v === 'ON' ? 'ON' : 'OFF', to: v => v, ly: 352 }));
  // FIRE EXTG(줄무늬 테 · 덮개)
  o.push(_s9Stripe(508, 281, 561, 333), T(534, 293, 'FIRE EXTG', { fs: 4 }));
  _s9cReg('fireExt', { guard: true, name: 'FIRE EXTG', pos: ['RESERVE', 'OFF', 'MAIN'], get: () => _s9cT(() => ovhdGet('fireExtRes'), 'OFF'),   // 흰수리 오버헤드와 같은 스위치(36a-fire.js 가 방출)
    act: side => { const v = _s9cStep(['RESERVE', 'OFF', 'MAIN'], s92ConGet('fireExt'), side); try { if (v !== 'OFF' && typeof ovhdGuardSet === 'function') ovhdGuardSet('fireExtRes', true); ovhdSet('fireExtRes', v); } catch (e) { _swallow(e); } _s9cToast(`FIRE EXTG ${v}`, v === 'OFF' ? '' : 'warn'); } });
  o.push(_s9Tog(533, 312, 'fireExt', '', { pos: ['RESERVE', 'OFF', 'MAIN'], guard: true }));
  // ARTEX ELT — 빨간 흔들 스위치
  o.push(`<rect x="519" y="344" width="34" height="50" rx="2" fill="#1d1f22" stroke="#0a0b0c"/>` + T(536, 350, 'ARTEX ELT', { fs: 2.8 }) + _s9Vert(522, 369, 'EMERGENCY USE ONLY', { fs: 1.6, lh: 1.65 }) +
    T(536, 388, 'TEST/RESET', { fs: 2.4 }) + T(536, 391.5, 'PRESS ON 1 SEC', { fs: 1.8, w: 'normal' }));
  _s9cReg('elt', { tog: true, name: 'ELT', pos: ['ON', 'ARM'], def: 'ARM' });
  o.push(`<g data-k="elt" class="s9-hit" data-tg="v"><rect x="527" y="354" width="18" height="30" fill="transparent"/><rect x="529" y="356" width="14" height="26" rx="1.2" fill="#0f1011"/>` +
    T(544.5, 361, 'ON', { fs: 2.4, a: 'start' }) + T(544.5, 378, 'ARM', { fs: 2.4, a: 'start' }) + `<g data-d="elt" data-tog="rock" data-cx="536" data-cy="369" data-n="2" pointer-events="none"></g></g>`);
  // MISC SYS
  o.push(_s9Tog(372, 432, 'dcExt', 'DC EXT\nPWR'));
  o.push(_s9Tog(400, 432, 'vib', 'VIB\nCTRL', { def: 'ON' }));
  o.push(_s9Tog(426, 432, 'hook', 'CARGO\nHK', { pos: ['SAFE', 'ARM'], big: true }));
  o.push(_s9Tog(452, 432, 'rsq', 'RSQ HST', { pos: ['ALL', 'OFF', 'CKPT'], def: 'OFF', big: true, mid: 'H' }));
  o.push(_s9Tog(511, 434, 'prime', 'FUEL\nPRIME', { pos: ['PUMP 1', 'AUTO', 'PUMP 2'], def: 'AUTO' }));
  o.push(_s9Brk(525, 569, 408, 'ENG IGN'));
  o.push(_s9Tog(535, 434, 'ign1', 'NO 1', { pos: ['OFF', 'AUTO', 'CONT'], def: 'AUTO' }), _s9Tog(559, 434, 'ign2', 'NO 2', { pos: ['OFF', 'AUTO', 'CONT'], def: 'AUTO' }));
  // ── TEST · CVR/FDR · HYDRAULICS · AP PWR ──
  o.push(_s9Pnl(578, 279, 747, 458, { box: [584, 286, 740, 397, 'TEST'], sc: [[590, 293], [734, 293], [665, 338], [590, 391], [734, 452], [700, 452], [590, 452]] }));
  o.push(_s9Box(584, 401, 698, 453, 'HYDRAULICS'));
  o.push(_s9Knob(618, 312, 'fireDet', 'FIRE DET', { pos: ['NORM', 'INBD', 'OUTBD', 'SMOKE'], ang: [-90, -38, 38, 90], def: 'NORM', ly: 296,
    act: side => { const p = ['NORM', 'INBD', 'OUTBD', 'SMOKE'], i = p.indexOf(s92c.fireDet || 'NORM'), v = p[Math.max(0, Math.min(3, i + side))]; s92c.fireDet = v; _s9cSave();
      if (v !== 'NORM') { _s9cToast(`FIRE DETECTOR TEST ${v} — #1 · #2 · APU 화재 감지 정상`, '', 2000); clearTimeout(_S9C.fireDet._t); _S9C.fireDet._t = setTimeout(() => { s92c.fireDet = 'NORM'; _s9cSave(); s92ConRenderAll(true); }, 2200); } } }, 7.5));
  o.push(_s9Brk(667, 703, 299, 'FIRE EXTG'));
  o.push(`<rect x="653" y="308" width="17" height="17" rx="1" fill="#0c0d0e" stroke="#000"/>` + _s9Leg(661.5, 315, 'fx:test', 'TEST', () => s92ConGet('fxTest') !== 'NORM', '#3dff6a', { fs: 3 }) +
    _s9Leg(661.5, 322, 'fx:warn', 'WARN', () => s92ConGet('fxTest') === 'SHORT', '#ff3a2a', { fs: 3 }));
  o.push(_s9Tog(689, 320, 'fxTest', '', { pos: ['SHORT', 'OPEN', 'NORM'], def: 'NORM' }));
  o.push(_s9Tog(719, 316, 'pbLamp', 'P/B\nLAMP', { pos: ['OFF', 'TEST'], mom: 'TEST', momMs: 2500, txt: false, ly: 299, onMom: () => { s92c.lampTestT = Date.now() + 2500; _s9cToast('P/B LAMP TEST — 단추 · 등 모두 켬'); } }));
  o.push(T(719, 328, 'TEST', { fs: 3.7 }));
  o.push(_s9Stripe(596, 337, 645, 392), T(620, 347, 'MGB  OIL  BYP', { fs: 3.7 }));
  o.push(_s9Tog(620, 368, 'mgbByp', '', { pos: ['TEST', 'NORM', 'BYP'], def: 'NORM', guard: true, gcol: 'rgba(230,236,240,.35)', gedge: '#c9cdd1' }));
  o.push(_s9Brk(652, 702, 345, 'CVR/FDR'));
  o.push(_s9Tog(662, 366, 'cvr', '', { pos: ['IMRS', 'OFF', 'INERTIA'], def: 'INERTIA' }));
  o.push(_s9Push(689, 368, 7, 'cvrRst', { lb: [[689, 355, 'RESET']], act: () => _s9cToast('CVR/FDR RESET') }));
  o.push(_s9Brk(590, 626, 409, 'SERVO'));
  o.push(_s9Tog(604, 434, 'servo', '', { pos: ['NO 1', 'BOTH', 'NO 2'], def: 'BOTH', big: true }));
  o.push(_s9Tog(632, 434, 'bst', 'BST', { def: 'ON' }));
  o.push(_s9Tog(658, 432, 'gndPump', 'GND\nPUMP'));
  o.push(_s9Tog(686, 434, 'ramp', 'RAMP', { pos: ['UP', 'OFF', 'DN'], def: 'OFF' }));
  o.push(T(719, 405, 'AP PWR', { fs: 3.9 }), T(719, 410.5, 'RESET', { fs: 3.9 }), _s9Lbl(706, 421, 'AP\n1', { fs: 3.2, lh: 3.6 }), _s9Lbl(706, 443, 'AP\n2', { fs: 3.2, lh: 3.6 }));
  o.push(_s9Push(719, 422, 7, 'apr1', { act: () => _s9cToast('AP 1 POWER RESET') }), _s9Push(719, 444, 7, 'apr2', { act: () => _s9cToast('AP 2 POWER RESET') }));
  // ── 엔진 사분면 — START · FUEL · 엔진 조종 레버(STOP · IDLE · FLY) · 예비 나침반 ──
  o.push(_s9Pnl(461, 462, 609, 588, { sc: [[478, 472], [592, 472], [478, 579], [592, 579]] }));
  [[1, 517, 484], [2, 555, 587]].forEach(([n, x, fx]) => {
    const k = 'ecl' + n, ov = 'pcd' + n;
    o.push(_s9Lbl(x, 472, `NO. ${n}\nENG`, { fs: 3.8, lh: 4.6 }));
    o.push(_s9Push(x, 487, 7.5, 'start' + n, { lb: [[x, 501, 'START']], act: () => {
      const v = _s9cT(() => ovhdGet(ov), 'FLY');
      if (v === 'OFF') { try { ovhdSet(ov, 'IDLE'); } catch (e) { _swallow(e); } _s9cToast(`NO ${n} ENG START — 레버 IDLE · 자동 시동(FADEC)`); }
      else _s9cToast(`NO ${n} ENG — 이미 돌고 있습니다(${v})`);
    } }));
    const fk = 'fuelSel' + n;
    o.push(_s9Tog(fx, 491, fk, '', { pos: ['OFF', 'XFD', 'DIRECT'], mid: n === 1 ? 'H' : 'HR', ov: 'fuel' + n, from: v => v === 'CLOSE' ? 'OFF' : (s92c[fk] || 'DIRECT'),
      set: v => { if (v !== 'OFF') s92c[fk] = v; _s9cSave(); ovhdSet('fuel' + n, v === 'OFF' ? 'CLOSE' : 'OPEN'); } }));
    o.push(T(fx, 510, `NO. ${n} FUEL`, { fs: 3.8 }));
    _s9cReg(k, { get: () => { const v = _s9cT(() => ovhdGet(ov), 'FLY'); return v === 'OFF' ? 'STOP' : v; } });
  });
  o.push(`<rect x="500" y="505" width="72" height="65" rx="1.5" fill="#3a3d41" stroke="#141618" stroke-width=".8"/><rect x="523" y="505" width="27" height="65" fill="#25272a"/>`);
  [['STOP', 517], ['IDLE', 529], ['FLY', 564]].forEach(([p, y]) => o.push(T(506, y + 1.3, p, { fs: 3.4 }), T(566, y + 1.3, p, { fs: 3.4 })));
  [[1, 517.5], [2, 555]].forEach(([n, x]) => {
    const k = 'ecl' + n, ov = 'pcd' + n;
    o.push(`<rect x="${x - 4.5}" y="507" width="9" height="61" rx="2" fill="#0b0c0d"/>`);
    [['STOP', 503, 523], ['IDLE', 523, 546], ['FLY', 546, 640]].forEach(([p, y0, y1]) => {
      _s9cReg(`${k}:${p}`, { act: () => { try { ovhdSet(ov, p === 'STOP' ? 'OFF' : p); } catch (e) { _swallow(e); } _s9cToast(`NO ${n} ENG CONTROL LEVER ${p}`); } });
      o.push(`<g data-k="${k}:${p}" class="s9-hit"><rect x="${x - 16}" y="${y0}" width="32" height="${y1 - y0}" fill="transparent"/></g>`);
    });
    o.push(`<g data-d="${k}" data-x="${x}" data-hx="${n === 1 ? -9 : 9}" pointer-events="none"></g>`);
  });
  // 예비 나침반(카드가 돈다)
  o.push(`<rect x="502" y="634" width="67" height="72" rx="4" fill="${S9C.pnl}" stroke="#151719" stroke-width=".9"/><circle cx="535.5" cy="664" r="27" fill="#0b0c0d" stroke="#2b2e31" stroke-width="1.4"/>`);
  { let c = `<g data-d="compass" pointer-events="none">`;
    for (let i = 0; i < 72; i++) { const a = i * 5 * Math.PI / 180, r0 = i % 2 ? 22 : 20.5; c += `<line x1="${(535.5 + r0 * Math.sin(a)).toFixed(2)}" y1="${(664 - r0 * Math.cos(a)).toFixed(2)}" x2="${(535.5 + 24.5 * Math.sin(a)).toFixed(2)}" y2="${(664 - 24.5 * Math.cos(a)).toFixed(2)}" stroke="#f2f2f2" stroke-width="${i % 2 ? .4 : .7}"/>`; }
    ['N', '3', '6', 'E', '12', '15', 'S', '21', '24', 'W', '30', '33'].forEach((t, i) => { const a = i * 30, r = 16.5;
      c += _s9Txt(+(535.5 + r * Math.sin(a * Math.PI / 180)).toFixed(2), +(664 - r * Math.cos(a * Math.PI / 180) + 1.8).toFixed(2), t, { fs: 5, col: i % 3 ? '#f2f2f2' : '#ffb21e', rot: a }); });
    o.push(c + '</g>'); _S9C.compass = { cmp: true }; }
  o.push(`<path d="M535.5 652l2 7h7.5v3.2l-7.5 2.6-.8 6.2 3.2 2v2h-8.8v-2l3.2-2-.8-6.2-7.5-2.6V659h7.5z" fill="#ff9a1e" stroke="#5a3000" stroke-width=".3"/><line x1="535.5" y1="635.5" x2="535.5" y2="641" stroke="#ff9a1e" stroke-width="1.4"/>`);
  o.push(`<circle cx="529" cy="700" r="1.8" fill="#2ccf4a"/><circle cx="542" cy="700" r="1.8" fill="#e6c21a"/>`);
  // ── 오른쪽 기둥 — DOME · INT LIGHTS · EMERG LTS · ECS · FLOTATION · LIFE RAFT ──
  o.push(_s9Pnl(757, 68, 885, 142, {}), _s9Pnl(757, 142, 885, 200, {}), _s9Pnl(757, 200, 885, 340, { sc: [[792, 210], [851, 210], [771, 296], [852, 296]] }),
    _s9Pnl(757, 340, 885, 440, { sc: [[767, 372], [870, 372], [767, 394]] }), _s9Pnl(757, 440, 885, 538, { sc: [[768, 480], [868, 451]] }));
  _s9cReg('dome', { tog: true, name: 'DOME LIGHT', pos: ['OFF', 'ON'] });
  o.push(`<g data-k="dome" class="s9-hit"><rect x="796" y="80" width="48" height="48" fill="transparent"/><rect x="802" y="86" width="36" height="36" rx="3" transform="rotate(14 820 104)" fill="#2b2d30" stroke="#0d0e0f" stroke-width=".9"/>` +
    `<circle data-d="dome:lens" cx="820" cy="104" r="13" fill="#d7dadc" stroke="#6b7076" stroke-width="1"/><circle cx="815" cy="99" r="5" fill="rgba(255,255,255,.65)"/>` +
    [[806, 92], [836, 96], [804, 117], [833, 118]].map(([a, b]) => _s9Sc(a, b, 1.6)).join('') + '</g>');
  o.push(_s9Brk(767, 872, 205, 'INT LIGHTS'));
  o.push(_s9Tog(781, 233, 'intOvhd', 'OVHD', { pos: ['OFF', 'BRT', 'DIM'], get: () => (_s9cT(() => ovhdGet('cabinLts'), 'OFF') === 'OFF' ? 'OFF' : (s92c.intOvhdV || 'BRT')),
    set: v => { if (v !== 'OFF') s92c.intOvhdV = v; _s9cSave(); _s9cT(() => ovhdSet('cabinLts', v === 'OFF' ? 'OFF' : 'ON')); } }));
  o.push(_s9Tog(807, 233, 'seatBelt', 'SEAT\nBELT', { def: 'ON', ly: 218.5, lfs: 3.9 }), _s9Tog(834, 233, 'noSmk', 'NO\nSMOKE', { def: 'ON', ly: 218.5, lfs: 3.9 }), _s9Tog(861, 233, 'passRd', 'PASS\nREAD', { ly: 218.5, lfs: 3.9 }));
  o.push(_s9Tog(781, 276, 'bagLt', 'BAG\nCOMPT', { pos: ['CREW', 'OFF', 'ON'], def: 'OFF', ly: 260 }));
  o.push(_s9Brk(767, 872, 294, 'EMERG LTS'));
  [['emHeel', 781, 'HEELS', true], ['emCab', 808, 'CABIN'], ['emFlr', 835, 'FLOOR'], ['emExit', 862, 'EXIT']].forEach(([k, x, l, big]) =>
    o.push(_s9Tog(x, 319, k, l, { pos: ['OFF', 'ARM', 'ON'], def: 'ARM', big: !!big })));
  o.push(_s9Brk(767, 874, 350, 'ECS CONT PANEL'));
  [['Cab', 791, 'CABIN'], ['Ck', 849, 'COCKPIT']].forEach(([s, x, l]) => {
    o.push(_s9Knob(x, 384, 'ecs' + s + 'T', l, { def: 5, ly: 371, lfs: 4 }, 7.5));
    o.push(T(x - 10, 393, 'C', { fs: 3.4 }), T(x + 10, 393, 'H', { fs: 3.4 }));
    o.push(_s9Knob(x, 417, 'ecs' + s + 'M', '', { pos: ['MAX AC', 'AC', 'OFF', 'VENT', 'HEAT', 'HT & VT'], ang: [-112, -56, 0, 56, 115, 180], def: 'OFF',
      lp: [[x - 13, 424, 'end'], [x - 11, 409.5, 'end'], [x, 404.5], [x + 11, 409.5, 'start'], [x + 12, 425, 'start'], [x, 434.5]] }, 7.5));
  });
  o.push(_s9Tog(777, 459, 'flotTst', '', { pos: ['TEST', 'NORMAL'], def: 'NORMAL', mom: 'TEST', momMs: 2000, onMom: () => _s9cToast('FLOTATION TEST — 1차 · 2차 뜸주머니 회로 정상') }));
  o.push(T(799, 446, 'FLOTATION', { fs: 3.7 }));
  o.push(_s9Knob(810, 469, 'flotSel', '', { pos: ['L IMRS', 'SEC', 'OFF', 'PRI', 'R IMRS'], ang: [-140, -62, 0, 62, 140], def: 'OFF',
    lp: [[801, 476, 'end', 3], [799, 462, 'end'], [810, 457.5], [821, 462, 'start'], [819, 476, 'start', 3]] }, 6.5));
  o.push(`<rect x="831" y="441" width="42" height="32" rx="1" fill="#0b0c0d" stroke="#000"/>` + T(845, 446, 'PRI  SEC', { fs: 2.8 }) +
    _s9Leg(840, 454, 'fl:armP', 'ARM', () => _s9cT(() => ovhdGet('fltArmSw'), 'OFF') === 'ARMED', S9C.amb, { fs: 3.3 }) +
    _s9Leg(851, 454, 'fl:armS', 'ARM', () => _s9cT(() => ovhdGet('fltArmSw'), 'OFF') === 'ARMED', S9C.amb, { fs: 3.3 }) +
    _s9Leg(845.5, 463, 'fl:test', 'TEST', () => s92ConGet('flotTst') === 'TEST', S9C.grn, { fs: 3.3 }) +
    _s9Leg(866, 451, 'fl:L1', 'L R', () => s92ConGet('flotSel') !== 'OFF', S9C.grn, { fs: 2.8 }) + _s9Leg(866, 459, 'fl:L2', 'L R', () => s92ConGet('flotSel') === 'SEC', S9C.grn, { fs: 2.8 }) +
    _s9Leg(866, 467, 'fl:L3', 'L R', () => /IMRS/.test(s92ConGet('flotSel') || ''), S9C.grn, { fs: 2.8 }));
  o.push(T(760, 488, 'LIFE  RAFT', { fs: 3.7, a: 'start' }));
  o.push(_s9Tog(777, 513, 'raftTst', '', { pos: ['TEST', 'SAFE', 'ARM'], def: 'SAFE' }));
  o.push(_s9Knob(803, 520, 'raftSel', '', { pos: ['PRI', 'OFF', 'SEC'], ang: [-62, 0, 62], def: 'OFF', lp: [[793, 516, 'end', 3], [803, 509.5, 'middle', 3], [811.5, 512.5, 'start', 3]] }, 6));
  o.push(T(799, 503, 'TEST', { fs: 3.4 }));
  o.push(`<rect x="820" y="483" width="26" height="43" rx="1" fill="#0b0c0d" stroke="#000"/>` + T(833, 489, 'PRI  SEC', { fs: 2.7 }) +
    _s9Leg(828, 497, 'rf:armP', 'ARM', () => s92ConGet('raftTst') === 'ARM', S9C.amb, { fs: 3 }) + _s9Leg(838.5, 497, 'rf:armS', 'ARM', () => s92ConGet('raftTst') === 'ARM', S9C.amb, { fs: 3 }) +
    _s9Leg(833, 505, 'rf:test', 'TEST', () => s92ConGet('raftTst') === 'TEST', S9C.grn, { fs: 3 }) + _s9Leg(833, 514, 'rf:lr', 'L  R', () => s92ConGet('raftSel') !== 'OFF', S9C.grn, { fs: 3 }));
  o.push(_s9Stripe(849, 482, 873, 537, { solid: true }), `<rect x="852" y="484" width="18" height="6" fill="#1b1d1f"/>` + T(861, 488.6, 'JETT', { fs: 3.4 }));
  _s9cReg('raftJ', { guard: true, name: 'LIFE RAFT JETT', pos: ['NORM', 'JETT'], def: 'NORM', act: () => { s92c.raftJ = s92c.raftJ === 'JETT' ? 'NORM' : 'JETT'; _s9cSave();
    _s9cToast(s92c.raftJ === 'JETT' ? 'LIFE RAFT JETTISON — 구명뗏목 투하' : 'LIFE RAFT JETT 손잡이 제자리', s92c.raftJ === 'JETT' ? 'warn' : ''); } });
  o.push(`<g data-k="raftJ" class="s9-hit"><rect x="849" y="490" width="24" height="47" fill="transparent"/><g data-d="raftJ:h"><rect x="855" y="500" width="12" height="32" rx="2" fill="url(#s9rd-${_s9P})" stroke="#4a0703" stroke-width=".7"/>` +
    `<rect x="857" y="502" width="3" height="27" rx="1" fill="rgba(255,255,255,.3)"/></g><rect data-d="raftJ" data-guard="1" data-y="493" data-h="42" x="852" y="493" width="18" height="42" rx="1.5" fill="rgba(230,236,240,.18)" stroke="#c9cdd1" stroke-width=".5" pointer-events="none"/></g>`);
  // ── 로터 브레이크 — 압력계 · 빨간 공 손잡이 ──
  o.push(`<circle cx="915" cy="334" r="22.5" fill="#d9dcdf" stroke="#3b3e42" stroke-width="1.6"/><circle cx="915" cy="334" r="19.5" fill="#fbfbfb"/>`);
  for (let i = 0; i <= 20; i++) { const a = (-135 + i * 13.5) * Math.PI / 180, r0 = i % 2 ? 16.5 : 15; o.push(`<line x1="${(915 + r0 * Math.sin(a)).toFixed(2)}" y1="${(334 - r0 * Math.cos(a)).toFixed(2)}" x2="${(915 + 18.6 * Math.sin(a)).toFixed(2)}" y2="${(334 - 18.6 * Math.cos(a)).toFixed(2)}" stroke="#111" stroke-width="${i % 2 ? .35 : .6}"/>`); }
  [200, 400, 600, 800, 1000].forEach(v => { const a = (-135 + v * .27) * Math.PI / 180; o.push(T(+(915 + 11.5 * Math.sin(a)).toFixed(2), +(334 - 11.5 * Math.cos(a) + 1.3).toFixed(2), String(v), { fs: 3.1, col: '#111' })); });
  o.push(T(915, 345, 'psi', { fs: 2.6, col: '#111', w: 'normal' }), `<line data-d="rbPsi" x1="915" y1="334" x2="915" y2="317" stroke="#111" stroke-width="1" stroke-linecap="round" transform="rotate(-135 915 334)" pointer-events="none"/><circle cx="915" cy="334" r="1.6" fill="#111"/>`);
  _s9cReg('rotBrk', { pos: ['OFF', 'ON'], def: 'OFF', act: () => {
    const on = s92ConGet('rotBrk') !== 'ON', nr = _s9cT(() => (simModeOn ? simNr : 0), 0);
    if (on && nr > 40) { _s9cToast(`ROTOR BRAKE — 로터가 ${Math.round(nr)}% 로 돌고 있어 걸지 않습니다(40% 아래에서)`, 'warn', 2400); return; }
    s92c.rotBrk = on ? 'ON' : 'OFF'; _s9cSave(); _s9cToast(`ROTOR BRAKE ${s92c.rotBrk}`);
  } });
  o.push(`<g data-k="rotBrk" class="s9-hit"><rect x="899" y="368" width="32" height="172" fill="transparent"/><g data-d="rotBrk"><path d="M911.5 388L909 538H921L918.5 388Z" fill="#45484c" stroke="#1b1d1f" stroke-width=".6"/>` +
    `<circle cx="915" cy="382" r="9.5" fill="url(#s9rd-${_s9P})" stroke="#5a0904" stroke-width=".7"/></g></g>`);
  return o.join('');
}
_s9Sheet('S92OV', 108, 60, 852, 655, {
  ext: [185, 244, 128, 144], ice: [185, 388, 128, 144], ckl: [322, 216, 425, 59], pwr: [322, 279, 255, 179], test: [578, 279, 169, 179],
  eng: [461, 462, 148, 246], dome: [757, 68, 128, 132], intl: [757, 200, 128, 140], ecs: [757, 340, 128, 100], flt: [757, 440, 128, 98], rbk: [892, 308, 47, 232],
}, _s92OvSvg);
