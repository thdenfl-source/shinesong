'use strict';
// ══════════════════════════════════════════════════════
// S-92A(해양경찰) 조종석 — 계기판(eIPP · Rockwell Collins) · 차양(글레어실드) · 예비 계기 · 조종간(사이클릭 · 컬렉티브) · 착륙장치
//   계기판  DU 다섯 — 왼쪽부터 부조종사 PFD · MFD · 가운데 RADAR(해경 옵션 · 가로 · 아래 레이더 조작 단추) · MFD · 기장 PFD
//           저마다 따로 움직인다(15b-ckpit.js CKPIT_SCR 의 du · 63d-s92du.js s92du.du1 ~ du5)
//   Vendor(전탐석 · 37-mission.js) 전원 — 기체 AC 전기가 있으면 언제나 들어온다(s92VendorPwr)
//   차양    양끝 MWS 묶음(#1 ENG OUT · FIRE · #2 ENG OUT / LO ROTOR RPM · MSTR CAUTION · LDG GEAR — 누르면 승인 casAckAll)
//           가운데 혹 위 소화 T 손잡이 셋(FIRE #1 ENG · APU · #2 ENG — 불이 나면 붉게 켜진다 · 누르면 당김/밀어 넣음 · ARM 창)
//   예비 계기  고도계 · 속도계 · ESIS(자세 · 속도 · 고도 · 방위) · EMER PWR 등 — 가운데 DU 위(eIPP Instrument Panel 자리)
//   조종간  사이클릭 — 트림 햇(beep) · TRIM REL · HOIST SHEAR(덮개) · AP DISC · CRG REL · DEP HVR · FD STBY · ICS/RADIO
//           컬렉티브 — SRCHLT ON/OFF/STOW · 탐조등 SLEW 햇 · COLL/HDG BEEP · OEI 고르기 · EMER FLOATS(덮개) · GO AROUND
//   착륙장치 손잡이는 센터 페디스털(63b-s92con.js) — 여기 s92s.gear 를 함께 쓴다(UP 이면 3D 바퀴를 감춘다 · 15a)
//   (data-ac="s92" — S-92 일 때만 읽는다 · 00-acload.js)
// ══════════════════════════════════════════════════════
const S92_KEY = 's92State';
const S92_DEF = { gear: 'DOWN', floatArm: 'OFF', depHvr: false };
let s92s = Object.assign({}, S92_DEF);
try { const v = JSON.parse(localStorage.getItem(S92_KEY) || 'null'); if (v && typeof v === 'object') for (const k in S92_DEF) if (k in v) s92s[k] = v[k]; } catch (e) { _swallow(e); }
function _s92Save() { try { localStorage.setItem(S92_KEY, JSON.stringify(s92s)); } catch (e) { _swallow(e); } }
const _s92T = (f, d) => { try { const v = f(); return v == null ? d : v; } catch (e) { return d; } };
const _s92Toast = (m, k = '', ms = 1800) => { try { uiToast(m, k, ms); } catch (e) { _swallow(e); } };

// ── Vendor(전탐석 — EO/IR · 탐색레이더 · 녹화기 · 표시기) 전원 ──
//   흰수리는 하부 콘솔 MPP 패널 DMM 스위치를 거치지만 S-92 에는 그 패널이 없다 — 기체 AC 전기(발전기 · APU · 지상 전원)가 있으면 언제나 들어온다.
//   AC 가 들어오는 때마다 녹화기도 저절로 켜진다(시동 몇 초 뒤 표시기 화면이 뜬다 — 사용자가 끄면 다음에 AC 가 다시 들어올 때까지 꺼 둔다)
function s92VendorPwr() { try { return typeof elecState !== 'function' || !!elecState().ac; } catch (e) { return true; } }
let _s92VAc = null;
function s92VendorStep() {
  const ac = s92VendorPwr();
  if (ac && _s92VAc !== true && typeof dvr !== 'undefined' && !dvr.pwr) {
    dvr.pwr = true; dvr.boot = typeof DVR_BOOT_S !== 'undefined' ? DVR_BOOT_S : 3;
    if (typeof disp !== 'undefined') disp.pwr = true;
    try { if (typeof dvrRender === 'function') dvrRender(); } catch (e) { _swallow(e); }
  }
  _s92VAc = ac;
}
setInterval(() => { try { s92VendorStep(); } catch (e) { _swallow(e); } }, 1000);

// ── 착륙장치 ── 땅(바퀴에 무게)에서는 올리지 않는다(WOW 잠금)
function s92GearDown() { return s92s.gear !== 'UP'; }
function s92GearSet(down) {
  const want = down ? 'DOWN' : 'UP';
  if (want === s92s.gear) return true;
  const gnd = _s92T(() => !simModeOn || _simOnGnd, true);
  if (want === 'UP' && gnd) { _s92Toast('LDG GEAR — 바퀴에 무게가 실려 있어 올라가지 않습니다(WOW 잠금)', 'warn', 2400); return false; }
  s92s.gear = want; _s92Save();
  _s92Toast(`LDG GEAR ${want}`);
  try { if (typeof fdrNote === 'function') fdrNote('착륙장치 ' + want); } catch (e) { _swallow(e); }
  return true;
}
// 바퀴를 올린 채 낮게 · 느리게 — 경고(차양 LDG GEAR 램프 · 음성은 CAS 가 맡지 않는다)
function s92GearWarn() {
  if (s92GearDown()) return false;
  return _s92T(() => simModeOn && !_simOnGnd && S.spd < 60 && (typeof raltFt === 'function' ? raltFt() : S.alt) < 300, false);
}

// ── 차양 · 계기판 윗부분(eIPP Instrument Panel) — 설계 1160×146(조종석 그림 x 220 · y 446 부터 1:1) ──
//   양끝 MWS 묶음(#1 ENG OUT · FIRE · #2 ENG OUT / LO ROTOR RPM · MSTR CAUTION · LDG GEAR) · 가운데 혹 위 소화 T 손잡이 셋 ·
//   그 아래 예비 고도계 · 속도계 · ESIS · EMER PWR 등 · 환기구
const S92G_W = 1160, S92G_H = 146;
// 누를 칸 [x, y, w, h, 할 일]
const S92G_HIT = [
  [24, 100, 130, 40, 'ack'], [1006, 100, 130, 40, 'ack'],
  [512, 28, 44, 40, 'fire1'], [558, 28, 44, 40, 'apuFire'], [604, 28, 44, 40, 'fire2'],
];
function _s92Cas() { try { if (typeof casUpdate === 'function') casUpdate(); return typeof casAct !== 'undefined' ? casAct : new Map(); } catch (e) { return new Map(); } }
function s92GlareState() {
  const A = _s92Cas(), has = t => A.has(t);
  let ack = ''; try { ack = typeof casAckPending === 'function' ? casAckPending() : ''; } catch (e) { _swallow(e); }
  const ov = (id, d) => _s92T(() => ovhdGet(id), d);
  return {
    mw: ack === 'W', mc: ack === 'C',
    e1: has('1 ENG OUT'), e2: has('2 ENG OUT'), lo: has('LOW ROTOR RPM'),
    fire: has('1 ENGINE FIRE') || has('2 ENGINE FIRE') || has('APU FIRE') || has('MGB FIRE'),
    f1: has('1 ENGINE FIRE'), f2: has('2 ENGINE FIRE'), fa: has('APU FIRE'),
    t1: ov('fire1', 'UNARMED') === 'ARM', t2: ov('fire2', 'UNARMED') === 'ARM', ta: ov('apuFire', 'IN') === 'PULLED',
    gear: s92GearDown() ? 'DN' : 'UP', gearWarn: s92GearWarn(),
  };
}
// 둥근 바늘 계기(예비 고도계 · 속도계)
function _s92Dial(g, cx, cy, r, ticks, val, lab) {
  g.fillStyle = '#3a3d41'; g.beginPath(); g.arc(cx, cy, r + 4, 0, 7); g.fill();
  g.fillStyle = '#0a0b0c'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.strokeStyle = '#eef1f3'; g.fillStyle = '#eef1f3'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < ticks.n; i++) { const a = ticks.a0 + i * (ticks.a1 - ticks.a0) / (ticks.n - 1), s = Math.sin(a), c = -Math.cos(a), big = i % ticks.big === 0;
    g.lineWidth = big ? 1.4 : .7; g.beginPath(); g.moveTo(cx + s * r * (big ? .78 : .86), cy + c * r * (big ? .78 : .86)); g.lineTo(cx + s * r * .97, cy + c * r * .97); g.stroke();
    if (big && ticks.lab) { g.font = `bold ${r * .2}px Arial`; g.fillText(ticks.lab(i / ticks.big), cx + s * r * .6, cy + c * r * .6); } }
  g.font = `${r * .15}px Arial`; g.fillStyle = '#9aa0a6'; g.fillText(lab, cx, cy + r * .36);
  g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(val) * r * .82, cy - Math.cos(val) * r * .82); g.stroke(); g.lineCap = 'butt';
  g.fillStyle = '#888'; g.beginPath(); g.arc(cx, cy, 2.4, 0, 7); g.fill();
}
function s92GlareDraw(c) {
  const g = c.getContext('2d'); if (!g) return;
  const W = c.width, H = c.height, st = s92GlareState(), blink = Math.floor(performance.now() / 400) % 2 === 0;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  g.setTransform(W / S92G_W, 0, 0, H / S92G_H, 0, 0);
  const T = (t, x, y, fs, col = '#eef1f3', a = 'center') => { g.fillStyle = col; g.font = `bold ${fs}px Arial, sans-serif`; g.textAlign = a; g.textBaseline = 'middle'; g.fillText(t, x, y); };
  // MWS 묶음 — 빨간 · 노란 글자 창(꺼지면 어둡다)
  const lamp = (x, y, w, h, t, on, col) => {
    g.fillStyle = '#0a0b0c'; g.fillRect(x - 1.5, y - 1.5, w + 3, h + 3);
    g.fillStyle = on ? col : (col === '#ffb000' ? '#3c2c08' : '#3c0f0c'); g.fillRect(x, y, w, h);
    if (on) { g.shadowColor = col; g.shadowBlur = 8; g.fillRect(x, y, w, h); g.shadowBlur = 0; }
    T(t, x + w / 2, y + h * .42, 6.2, on ? '#1a0a00' : (col === '#ffb000' ? '#9a7420' : '#a8302a'));
    g.font = '3.2px Arial'; g.fillStyle = on ? '#3a1a00' : '#6a4a40'; g.fillText('PRESS TO RESET', x + w / 2, y + h * .82);
  };
  const mws = x0 => {
    g.fillStyle = '#8a8e93'; g.beginPath(); g.roundRect ? g.roundRect(x0 - 7, 97, 136, 46, 4) : g.rect(x0 - 7, 97, 136, 46); g.fill();   // 회색 테(사진 — 판 윗변에 걸친 작은 판)
    g.fillStyle = '#16171a'; g.beginPath(); g.roundRect ? g.roundRect(x0 - 4, 100, 130, 40, 3) : g.rect(x0 - 4, 100, 130, 40); g.fill();
    const L = [['#1 ENG OUT', st.e1, '#ff2a20'], ['FIRE', st.fire, '#ff2a20'], ['#2 ENG OUT', st.e2, '#ff2a20'],
      ['LO ROTOR RPM', st.lo || (st.mw && blink), '#ff2a20'], ['MSTR CAUTION', st.mc && blink, '#ffb000'], ['LDG GEAR', st.gearWarn && blink, '#ff2a20']];
    L.forEach(([t, on, col], i) => lamp(x0 + (i % 3) * 41, 104 + Math.floor(i / 3) * 17, 38, 14, t, on, col));
  };
  mws(28); mws(1010);
  // 소화 T 손잡이(카울 혹 위 회색 판 — 계기판에서 솟은 자리) — FIRE #1 ENG · FIRE APU · FIRE #2 ENG · 아래 ARM 창
  g.fillStyle = '#5c6065'; g.beginPath(); g.roundRect ? g.roundRect(509, 27, 142, 42, 4) : g.rect(509, 27, 142, 42); g.fill();
  [[535, '#1 ENG', st.f1, st.t1], [580, 'APU', st.fa, st.ta], [625, '#2 ENG', st.f2, st.t2]].forEach(([cx, b, fire, pulled]) => {
    const dy = pulled ? 4 : 0;
    g.fillStyle = '#0a0a0b'; g.fillRect(cx - 18, 31, 36, 34);
    g.fillStyle = fire ? (blink ? '#ff3a28' : '#b0140c') : '#7a1610';
    if (fire) { g.shadowColor = '#ff3a28'; g.shadowBlur = 12; }
    g.fillRect(cx - 16, 33 + dy, 32, 17); g.shadowBlur = 0;
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(cx - 16, 33 + dy, 32, 4);
    T('FIRE ' + b, cx, 41.5 + dy, 5.4, '#ffe2dc');
    g.fillStyle = pulled ? '#ffb000' : '#3a2a08'; g.fillRect(cx - 9, 55, 18, 7);
    T('ARM', cx, 58.8, 4.8, pulled ? '#1a0a00' : '#8a6a1a');
  });
  // 예비 고도계 · 속도계 · ESIS · EMER PWR · 환기구(계기판 가운데 위)
  const alt = _s92T(() => S.alt, 0) || 0, spd = _s92T(() => S.spd, 0) || 0;
  _s92Dial(g, 503, 108, 27, { n: 50, a0: 0, a1: Math.PI * 2 * 49 / 50, big: 5, lab: i => String(i) }, (alt % 1000) / 1000 * Math.PI * 2, 'ALT');
  _s92Dial(g, 578, 107, 27, { n: 31, a0: -2.6, a1: 2.6, big: 5, lab: i => String(i * 50) }, -2.6 + Math.min(300, Math.max(0, spd)) / 300 * 5.2, 'KNOTS');
  g.fillStyle = '#3a3d41'; g.fillRect(622, 67, 74, 70);
  g.save(); g.beginPath(); g.rect(627, 72, 64, 60); g.clip(); g.translate(627, 72); g.scale(64 / 200, 60 / 200); _s92EsisPaint(g); g.restore();
  [['EMER PWR', '#ffb000', 88], ['GOOD', '#38ff6a', 110]].forEach(([t, col, y]) => { g.fillStyle = '#0b0c0d'; g.fillRect(702, y, 20, 14); T(t, 712, y + 7, 3.4, col); });
  g.fillStyle = '#26282b'; g.beginPath(); g.arc(781, 111, 18, 0, 7); g.fill();
  g.strokeStyle = '#55595e'; g.lineWidth = 1.2; for (let r = 4; r <= 15; r += 3.6) { g.beginPath(); g.arc(781, 111, r, 0, 7); g.stroke(); }
  c._s92g = true;
}
function s92GlareAct(a) {
  if (a === 'ack') { try { if (typeof casAckAll === 'function') casAckAll('MEP'); } catch (e) { _swallow(e); } return; }
  try {
    if (a === 'apuFire') { const v = ovhdGet('apuFire') === 'PULLED' ? 'IN' : 'PULLED'; ovhdSet('apuFire', v); _s92Toast(`APU FIRE T-HANDLE ${v}`); }
    else { const v = ovhdGet(a) === 'ARM' ? 'UNARMED' : 'ARM'; ovhdSet(a, v); _s92Toast(`${a === 'fire1' ? '#1' : '#2'} ENG FIRE T-HANDLE ${v === 'ARM' ? 'PULLED(ARM — 엔진 연료 차단 · 소화기 무장)' : 'IN'}`, v === 'ARM' ? 'warn' : ''); }
  } catch (e) { _swallow(e); }
}
// 차양 캔버스를 누름 — 그 칸의 일만 하고 팝아웃(15b data-act)으로는 보내지 않는다
function s92GlareHit(ev) {
  const c = ev.target; if (!c || c.tagName !== 'CANVAS' || !c._s92g) return null;
  const r = c.getBoundingClientRect(); if (!(r.width > 0)) return null;
  const x = (ev.clientX - r.left) * S92G_W / r.width, y = (ev.clientY - r.top) * S92G_H / r.height;
  const h = S92G_HIT.find(([hx, hy, hw, hh]) => x >= hx && x <= hx + hw && y >= hy && y <= hy + hh);
  return h ? h[4] : 'none';
}
document.addEventListener('pointerdown', ev => { const a = s92GlareHit(ev); if (!a) return; ev.stopPropagation(); ev.preventDefault(); if (a !== 'none') s92GlareAct(a); }, true);
document.addEventListener('click', ev => { if (s92GlareHit(ev)) { ev.stopPropagation(); ev.preventDefault(); } }, true);

// ── 예비 계기(ESIS) — 자세(구) · 속도 띠 · 고도 띠 · 방위 · 200×200 칸에 그린다(차양 · 따로 쓰는 캔버스가 함께 쓴다) ──
function s92StbyDraw(c) {
  const g = c.getContext('2d'); if (!g) return;
  const W = c.width, H = c.height, k = Math.min(W, H) / 200;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#050607'; g.fillRect(0, 0, W, H);
  g.setTransform(k, 0, 0, k, (W - 200 * k) / 2, (H - 200 * k) / 2);
  _s92EsisPaint(g);
}
function _s92EsisPaint(g) {
  g.fillStyle = '#050607'; g.fillRect(0, 0, 200, 200);
  const pit = _s92T(() => S.pit, 0) || 0, bnk = _s92T(() => S.bnk, 0) || 0;
  g.save(); g.beginPath(); g.rect(40, 22, 120, 150); g.clip();
  g.translate(100, 97); g.rotate(-bnk * Math.PI / 180); g.translate(0, pit * 3);
  g.fillStyle = '#2f7fd0'; g.fillRect(-200, -400, 400, 400); g.fillStyle = '#8a5a2a'; g.fillRect(-200, 0, 400, 400);
  g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(-200, 0); g.lineTo(200, 0); g.stroke();
  g.lineWidth = 1.2; g.font = '9px Arial'; g.fillStyle = '#fff'; g.textAlign = 'right'; g.textBaseline = 'middle';
  for (let p = -30; p <= 30; p += 10) { if (!p) continue; const y = -p * 3; g.beginPath(); g.moveTo(-16, y); g.lineTo(16, y); g.stroke(); g.fillText(String(Math.abs(p)), -19, y); }
  g.restore();
  g.strokeStyle = '#ffd23a'; g.lineWidth = 3; g.beginPath(); g.moveTo(68, 97); g.lineTo(88, 97); g.lineTo(94, 103); g.moveTo(132, 97); g.lineTo(112, 97); g.lineTo(106, 103); g.stroke();
  g.fillStyle = '#ffd23a'; g.fillRect(98, 95, 4, 4);
  // 속도(왼쪽) · 고도(오른쪽) 칸
  g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(2, 22, 38, 150); g.fillRect(160, 22, 38, 150);
  g.fillStyle = '#000'; g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.fillRect(2, 86, 40, 22); g.strokeRect(2, 86, 40, 22); g.fillRect(158, 86, 40, 22); g.strokeRect(158, 86, 40, 22);
  g.fillStyle = '#fff'; g.font = 'bold 13px Arial'; g.textAlign = 'center';
  g.fillText(String(Math.round(_s92T(() => S.spd, 0))), 22, 98); g.fillText(String(Math.round(_s92T(() => S.alt, 0) / 10) * 10), 178, 98);
  g.font = '8px Arial'; g.fillStyle = '#9aa0a6'; g.fillText('KT', 22, 30); g.fillText('FT', 178, 30);
  // 방위(아래) · 이름
  g.fillStyle = '#000'; g.fillRect(70, 176, 60, 20); g.strokeStyle = '#fff'; g.strokeRect(70, 176, 60, 20);
  g.fillStyle = '#fff'; g.font = 'bold 12px Arial';
  g.fillText(String(Math.round(_s92T(() => (typeof toMag === 'function' ? toMag(S.hdg) : S.hdg), 0) + 360) % 360).padStart(3, '0') + '°', 100, 187);
  g.fillStyle = '#6f777e'; g.font = '8px Arial'; g.fillText('ESIS', 100, 12);
}

// ── 조종간 ── 컬렉티브 175×380 · 사이클릭 200×380(35-kuhgrip.js KG_AR 와 같은 비율)
const _s9L = (x, y, t, s = 6.4, a = 'middle', c = '#e9ecef') => (typeof _kgLab === 'function' ? _kgLab(x, y, t, s, a, c) : `<text x="${x}" y="${y}" font-size="${s}" fill="${c}" text-anchor="${a}" font-family="Arial">${t}</text>`);
const _s9Hot = k => _s92T(() => _kgOnK(k), false);
const _s9GBtn = (k, x, y, r, fill, ring) => `<g data-kg="${k}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="${r + 2.5}" fill="#0b0c0d" stroke="${_s9Hot(k) ? '#7dff3a' : (ring || '#000')}" stroke-width="${_s9Hot(k) ? 2.4 : 1.2}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/></g>`;
const _s9Hat = (x, y, r, keys, id) => {   // 4방향 햇 — keys [위, 아래, 왼, 오른]
  const tri = (k, pts) => `<polygon data-kg="${k}" points="${pts}" fill="${_s9Hot(k) ? '#7dff3a' : '#d9dcdf'}" style="cursor:pointer"/>`;
  const [u, d, l, rr] = keys;
  return `<circle cx="${x}" cy="${y}" r="${r + 3}" fill="#0b0b0c" stroke="#2c2e31"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#kg-knob${id})"/>` +
    tri(u, `${x},${y - r + 2} ${x - 4},${y - r + 8} ${x + 4},${y - r + 8}`) + tri(d, `${x},${y + r - 2} ${x - 4},${y + r - 8} ${x + 4},${y + r - 8}`) +
    tri(l, `${x - r + 2},${y} ${x - r + 8},${y - 4} ${x - r + 8},${y + 4}`) + tri(rr, `${x + r - 2},${y} ${x + r - 8},${y - 4} ${x + r - 8},${y + 4}`) +
    `<rect data-kg="${u}" x="${x - 7}" y="${y - r}" width="14" height="${r * 0.7}" fill="transparent" style="cursor:pointer"/><rect data-kg="${d}" x="${x - 7}" y="${y + r * 0.3}" width="14" height="${r * 0.7}" fill="transparent" style="cursor:pointer"/>` +
    `<rect data-kg="${l}" x="${x - r}" y="${y - 7}" width="${r * 0.7}" height="14" fill="transparent" style="cursor:pointer"/><rect data-kg="${rr}" x="${x + r * 0.3}" y="${y - 7}" width="${r * 0.7}" height="14" fill="transparent" style="cursor:pointer"/>`;
};
const _s9Defs = id => (typeof _kgDefs === 'function' ? _kgDefs(id) : '');
// 컬렉티브 머리(S-92A — 사진 · eIPP 조종석 그림): 위 SRCHLT ON/OFF/STOW 토글 · SRCHLT SLEW 햇 · COLL/HDG BEEP 햇 ·
//   OEI 고르기 · EMER FLOATS(빨간 덮개) · GO AROUND · 아래 손잡이(검정)
function s92CollSvg(id = '') {
  const lt = _s92T(() => kgLt.srch, false), oei = _s92T(() => simEng === 1 ? 'OEI ' + simOeiMode : 'AEO', 'AEO');
  const fl = s92s.floatArm === 'ARMED', cov = (s92GripPress._fc || 0) > performance.now();
  return `<svg viewBox="0 0 175 380" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block;overflow:visible">${_s9Defs(id)}
  <path d="M60 186 H116 L112 380 H64 Z" fill="url(#kg-gloss${id})" stroke="#000" stroke-width="1.4"/>
  <path d="M14 14 Q14 6 24 6 H152 Q162 6 162 16 L160 170 Q158 186 142 186 H32 Q16 186 15 170 Z" fill="url(#kg-boxm${id})" stroke="#000" stroke-width="2"/>
  <!-- SRCHLT — 토글(위 ON · 가운데 OFF · 아래 STOW) -->
  ${_s9L(40, 18, 'SRCHLT', 6.6)}
  <g data-kg="srchLt" style="cursor:pointer"><rect x="22" y="22" width="36" height="46" fill="transparent"/><circle cx="40" cy="45" r="8" fill="#1a1a1b" stroke="#9a9a9e"/><circle cx="40" cy="45" r="4.5" fill="#77777b"/>
    <path d="M38.4 45 L37.6 ${lt ? 31 : 45} L42.4 ${lt ? 31 : 45} L41.6 45 Z" fill="#d9dbdd" stroke="#333" stroke-width=".6"/>${lt ? '' : '<rect x="37.6" y="43" width="4.8" height="3" fill="#d9dbdd"/>'}</g>
  ${_s9L(64, 33, 'ON', 5.4, 'start', lt ? '#7dff3a' : '#c9ccd0')}${_s9L(64, 47, 'OFF', 5.4, 'start')}${_s9L(64, 61, 'STOW', 5.4, 'start')}
  <!-- SRCHLT SLEW 햇 -->
  ${_s9L(120, 18, 'SRCHLT SLEW', 6)}${_s9Hat(120, 46, 18, ['srchU', 'srchD', 'srchL', 'srchR'], id)}
  <!-- COLL/HDG BEEP — 앞(FWD)으로 밀면 파워 · 기준 고도(ALT · RALT · VS) 내림 · 뒤(AFT)로 당기면 올림(collTrimStep) -->
  ${_s9L(40, 84, 'COLL/HDG', 6)}
  <g style="cursor:pointer"><rect x="26" y="90" width="28" height="52" rx="3" fill="#050506" stroke="#3a3c40"/>
    <g data-kg="collDn"><rect x="29" y="93" width="22" height="22" rx="2" fill="${_s9Hot('collDn') ? '#4a5a3a' : '#8e9196'}" stroke="#222"/><text x="40" y="108" font-size="9" text-anchor="middle" fill="#111">▼</text></g>
    <g data-kg="collUp"><rect x="29" y="117" width="22" height="22" rx="2" fill="${_s9Hot('collUp') ? '#4a5a3a' : '#a7aaae'}" stroke="#222"/><text x="40" y="132" font-size="9" text-anchor="middle" fill="#111">▲</text></g></g>
  ${_s9L(15, 106, 'FWD', 4.6)}${_s9L(15, 130, 'AFT', 4.6)}
  <!-- OEI 고르기(HI/LO) · GO AROUND -->
  ${_s9L(88, 84, 'OEI', 6)}${_s9GBtn('oei', 88, 104, 7.5, `url(#kg-knob${id})`, oei !== 'AEO' ? '#ffd23a' : '')}${_s9L(88, 124, oei, 5.2, 'middle', oei !== 'AEO' ? '#ffd23a' : '#7d858c')}
  ${_s9L(88, 142, 'GO AROUND', 5.6)}${_s9GBtn('ga', 88, 158, 6.5, `url(#kg-white${id})`)}
  <!-- EMER FLOATS — 빨간 덮개(덮개를 열고 다시 누르면 뜸주머니 전개) -->
  ${_s9L(136, 84, 'EMER', 6)}${_s9L(136, 91, 'FLOATS', 6)}
  <g data-kg="float" style="cursor:pointer"><rect x="120" y="96" width="32" height="46" rx="3" fill="#0b0b0c" stroke="${fl ? '#ffb000' : '#3a3c40'}" stroke-width="${fl ? 2 : 1}"/>
    <circle cx="136" cy="120" r="7" fill="url(#kg-red${id})"/>
    <path d="M120 ${cov ? 96 : 98} H152 V${cov ? 104 : 140} H120 Z" fill="url(#kg-redl${id})" stroke="#5a0d06" opacity="${cov ? 0.95 : 0.9}"/></g>
  ${_s9L(136, 152, fl ? 'ARMED' : 'SAFE', 5.6, 'middle', fl ? '#ffb000' : '#7d858c')}
  ${_s9L(88, 178, 'S-92A', 6, 'middle', '#9aa0a6')}
  ${_s9L(88, 214, lt ? 'SRCH LT ON' : '', 6, 'middle', '#7dff3a')}
</svg>`;
}
// 사이클릭 머리: 트림 햇(4방향 beep) · TRIM REL(방아쇠 앞) · HOIST SHEAR(빨간 덮개) · AP DISC(빨강) · CRG REL · DEP HVR · FD STBY · ICS/RADIO
function s92CyclicSvg(id = '') {
  const cut = _s92T(() => ovhdState.cableCut === 'CUT', false), cov = (s92GripPress._hc || 0) > performance.now();
  return `<svg viewBox="0 0 200 380" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block;overflow:visible">${_s9Defs(id)}
  <path d="M70 120 C64 170 72 214 94 240 C112 262 116 300 110 380 H152 C158 300 152 252 142 224 C132 194 138 152 150 108 Z" fill="url(#kg-gloss${id})" stroke="#000" stroke-width="1.5"/>
  <path d="M30 60 C30 34 58 16 100 16 C142 16 170 32 170 60 C170 94 152 116 130 122 H72 C48 118 28 100 28 80 Z" fill="url(#kg-gloss${id})" stroke="#000" stroke-width="2"/>
  <!-- 트림 햇(왼쪽 위) -->
  ${_s9Hat(58, 56, 17, ['beepF', 'beepA', 'beepL', 'beepR'], id)}${_s9L(58, 84, 'TRIM', 6)}
  <!-- HOIST SHEAR — 빨간 덮개(열고 다시 누르면 케이블 절단) -->
  <g data-kg="hcut" style="cursor:pointer"><title>HOIST SHEAR — 덮개를 열고 다시 누르면 호이스트 케이블 절단</title><rect x="88" y="26" width="26" height="30" rx="2" fill="#050506" stroke="#2c2e31"/>
    <circle cx="101" cy="41" r="6" fill="${cut ? '#5a0d06' : 'url(#kg-red' + id + ')'}"/>
    <rect x="86" y="${cov ? 18 : 24}" width="30" height="${cov ? 8 : 34}" rx="3" fill="url(#kg-redl${id})" stroke="#5a0d06" opacity=".95"/></g>
  ${_s9L(101, 66, cut ? 'CABLE CUT' : 'HOIST SHEAR', 5.4, 'middle', cut ? '#ff6a5a' : '#e9ecef')}
  <!-- AP DISC(빨강) · CRG REL · DEP HVR · FD STBY -->
  ${_s9GBtn('apCut', 140, 40, 7, `url(#kg-red${id})`)}${_s9L(140, 58, 'AP DISC', 5.6)}
  ${_s9GBtn('hook', 132, 84, 6, `url(#kg-knob${id})`)}${_s9L(150, 96, 'CRG REL', 5.6)}
  ${_s9GBtn('depHvr', 94, 94, 5.5, `url(#kg-white${id})`, s92s.depHvr ? '#3cff6a' : '')}${_s9L(94, 110, 'DEP HVR', 5.4, 'middle', s92s.depHvr ? '#3cff6a' : '#e9ecef')}
  ${_s9GBtn('apDis', 112, 140, 6, `url(#kg-knob${id})`)}${_s9L(150, 142, 'FD STBY', 5.6, 'start')}
  <!-- 손잡이 앞 — TRIM REL(방아쇠) · ICS/RADIO -->
  <g data-kg="ftr" style="cursor:pointer"><path d="M74 150 Q62 160 66 178 L78 176 Q76 164 84 156 Z" fill="${_s9Hot('ftr') ? '#4a5a3a' : '#2a2b2e'}" stroke="#000"/></g>${_s9L(58, 190, 'TRIM REL', 5.6, 'end')}
  <g data-kg="ptt" style="cursor:pointer"><rect x="118" y="168" width="22" height="34" rx="4" fill="${_s9Hot('ptt') ? '#4a5a3a' : '#1c1d1f'}" stroke="#000"/><path d="M122 176 H136 M122 184 H136 M122 192 H136" stroke="#55575a"/></g>${_s9L(146, 186, 'ICS/RADIO', 5.6, 'start')}
  ${_s9L(110, 232, 'S-92A', 6, 'middle', '#9aa0a6')}
</svg>`;
}
function s92GripHtml() {
  return `<div class="grip-row"><div class="grip-cell"><div class="grip-t">COLLECTIVE (S-92A)</div><div>${s92CollSvg('gc')}</div></div><div class="grip-cell"><div class="grip-t">CYCLIC (S-92A)</div><div>${s92CyclicSvg('gy')}</div></div></div>`;
}
// S-92 에만 있는 손잡이 단추(35-kuhgrip.js kgPress 가 먼저 묻는다) — 처리했으면 true · 나머지(beep · collUp · ftr · apDis · ptt · srch*)는 흰수리와 같다
function s92GripPress(k) {
  const now = performance.now();
  if (k === 'hcut') {
    const cut = _s92T(() => ovhdState.cableCut === 'CUT', false);
    if (cut) { try { ovhdSet('cableCut', 'NORM'); } catch (e) { _swallow(e); } _s92Toast('호이스트 케이블 — 새 케이블(훈련 재설정)'); }
    else if ((s92GripPress._hc || 0) > now) { try { ovhdSet('cableCut', 'CUT'); } catch (e) { _swallow(e); } _s92Toast('HOIST SHEAR — 호이스트 케이블 절단', 'err', 3000); try { if (typeof fdrNote === 'function') fdrNote('호이스트 케이블 절단'); } catch (e) { _swallow(e); } }
    else { s92GripPress._hc = now + 4000; _s92Toast('HOIST SHEAR — 덮개 열림 · 다시 누르면 절단', 'warn', 2500); }
    return true;
  }
  if (k === 'float') {
    if ((s92GripPress._fc || 0) > now) {
      s92s.floatArm = s92s.floatArm === 'ARMED' ? 'OFF' : 'ARMED'; _s92Save();
      try { ovhdSet('fltArmSw', s92s.floatArm === 'ARMED' ? 'ARMED' : 'OFF'); } catch (e) { _swallow(e); }
      _s92Toast(`EMER FLOATS ${s92s.floatArm === 'ARMED' ? 'ARMED' : 'SAFE'}`, s92s.floatArm === 'ARMED' ? 'warn' : '');
    } else { s92GripPress._fc = now + 4000; _s92Toast('EMER FLOATS — 덮개 열림 · 다시 누르면 ARM / SAFE', 'warn', 2500); }
    return true;
  }
  if (k === 'depHvr') { s92s.depHvr = !s92s.depHvr; _s92Save(); _s92Toast(s92s.depHvr ? 'DEPART HOVER — 호버에서 가속 · 상승(AFCS)' : 'DEPART HOVER 풀림'); return true; }
  if (k === 'ga') { try { if (typeof gaOn !== 'undefined' && gaOn) { gaRelease(); _s92Toast('GO AROUND 풀림'); } else if (typeof gaEngage === 'function') { gaEngage(); _s92Toast('GO AROUND'); } } catch (e) { _swallow(e); } return true; }
  if (k === 'hook') { _s92Toast('CARGO HOOK RELEASE — 화물 고리 풀림', 'warn', 2000); try { if (typeof fdrNote === 'function') fdrNote('화물 고리 풀림'); } catch (e) { _swallow(e); } return true; }
  return false;
}
try { appRegister({ s92GearSet }); } catch (e) { _swallow(e); }
