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
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  const S92_KEY = 's92State';
  const S92_DEF = { gear: 'DOWN', floatArm: 'OFF', depHvr: false };
  let s92s = Object.assign({}, S92_DEF);
  try { const v = lsJson(S92_KEY, null); if (v && typeof v === 'object') for (const k in S92_DEF) if (k in v) s92s[k] = v[k]; } catch (e) { _swallow(e); }
  function _s92Save() { consoleSave(S92_KEY, () => s92s); }
  const _s92T = (f, d) => { try { const v = f(); return v == null ? d : v; } catch (e) { return d; } };
  const _s92Toast = (m, k = '', ms = 1800) => { uiToast(m, k, ms); };

  // ── Vendor(전탐석 — EO/IR · 탐색레이더 · 녹화기 · 표시기) 전원 ──
  //   흰수리는 하부 콘솔 MPP 패널 DMM 스위치를 거치지만 S-92 에는 그 패널이 없다 — 기체 AC 전기(발전기 · APU · 지상 전원)가 있으면 언제나 들어온다.
  //   AC 가 들어오는 때마다 녹화기도 저절로 켜진다(시동 몇 초 뒤 표시기 화면이 뜬다 — 사용자가 끄면 다음에 AC 가 다시 들어올 때까지 꺼 둔다)
  function s92VendorPwr() { try { return !!elecState().ac; } catch (e) { return true; } }
  let _s92VAc = null;
  function s92VendorStep() {
    const ac = s92VendorPwr();
    if (ac && _s92VAc !== true && typeof dvr !== 'undefined' && !dvr.pwr) {
      dvr.pwr = true; dvr.boot = typeof DVR_BOOT_S !== 'undefined' ? DVR_BOOT_S : 3;
      if (typeof disp !== 'undefined') disp.pwr = true;
      try { dvrRender(); } catch (e) { _swallow(e); }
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
    try { fdrNote('착륙장치 ' + want); } catch (e) { _swallow(e); }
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
  function _s92Cas() { try { casUpdate(); return typeof casAct !== 'undefined' ? casAct : new Map(); } catch (e) { return new Map(); } }
  function s92GlareState() {
    const A = _s92Cas(), has = t => A.has(t);
    let ack = ''; try { ack = casAckPending(); } catch (e) { _swallow(e); }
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
  // MWS 경고등 꼴(00-console.js lampDraw — 경고등의 본보기) — 꺼지면 어두운 같은 색 · 켜지면 빛 번짐 · 아래 PRESS TO RESET
  const S92_LAMP = { bez: ['#0a0b0c', 1.5], glow: 8, off: c => (c === '#ffb000' ? '#3c2c08' : '#3c0f0c'), fs: 6.2, ty: 0.42, dy: 0, font: 'Arial, sans-serif',
    ink: ['#1a0a00', c => (c === '#ffb000' ? '#9a7420' : '#a8302a')], sub: ['PRESS TO RESET', 3.2, 0.82, ['#3a1a00', '#6a4a40']] };
  function s92GlareDraw(c) {
    const g = c.getContext('2d'); if (!g) return;
    const W = c.width, H = c.height, st = s92GlareState(), blink = lampBlink(800);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    g.setTransform(W / S92G_W, 0, 0, H / S92G_H, 0, 0);
    const T = (t, x, y, fs, col = '#eef1f3', a = 'center') => { g.fillStyle = col; g.font = `bold ${fs}px Arial, sans-serif`; g.textAlign = a; g.textBaseline = 'middle'; g.fillText(t, x, y); };
    // MWS 묶음 — 빨간 · 노란 글자 창(꺼지면 어둡다)
    const lamp = (x, y, w, h, t, on, col) => lampDraw(g, x, y, w, h, t, on, col, S92_LAMP);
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
    if (a === 'ack') { try { casAckAll('MEP'); } catch (e) { _swallow(e); } return; }
    try {
      if (a === 'apuFire') { const v = ovhdGet('apuFire') === 'PULLED' ? 'IN' : 'PULLED'; ovhdSet('apuFire', v); _s92Toast(`APU FIRE T-HANDLE ${v}`); }
      else { const v = ovhdGet(a) === 'ARM' ? 'UNARMED' : 'ARM'; ovhdSet(a, v); _s92Toast(`${a === 'fire1' ? '#1' : '#2'} ENG FIRE T-HANDLE ${v === 'ARM' ? 'PULLED' : 'IN'}`); }   // 당기면 연료 차단 · 3초 뒤 정지 알림은 36-kuhsys.js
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
  panelHitReg(s92GlareHit, a => { if (a !== 'none') s92GlareAct(a); });

  // ── 예비 계기(ESIS) — 자세(구) · 속도 띠 · 고도 띠 · 방위 · 200×200 칸에 그린다(차양 · 따로 쓰는 캔버스가 함께 쓴다) ──
  function _s92EsisPaint(g) {
    g.fillStyle = '#050607'; g.fillRect(0, 0, 200, 200);
    const pit = _s92T(() => S.pit, 0) || 0, bnk = _s92T(() => S.bnk, 0) || 0;
    g.save(); g.beginPath(); g.rect(40, 22, 120, 150); g.clip();
    g.translate(100, 97); g.rotate(-bnk * D2R); g.translate(0, pit * 3);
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
  const _s92DpLit = () => _s92T(() => gaOn || ['DPT', 'GA'].includes(s92r.m), false);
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
  <!-- COLL TRIM REL(컬렉티브 트림 풀기) · VOICE CNCL(HOVER ALTITUDE 끄기) -->
  ${_s9GBtn('cTrim', 40, 160, 5, `url(#kg-knob${id})`)}${_s9L(40, 176, 'TRIM REL', 4.8)}
  ${_s9GBtn('vcncl', 136, 166, 5, `url(#kg-white${id})`)}${_s9L(136, 180, 'VOICE CNCL', 4.6)}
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
  <g data-kg="plunge" style="cursor:pointer"><title>PLUNGE — 햇을 곧게 누름(SAR: APP2 · VHLD → PHLD)</title><circle cx="58" cy="56" r="5.5" fill="${_s9Hot('plunge') ? '#7dff3a' : '#9da1a6'}" stroke="#222"/></g>
  <!-- HOIST SHEAR — 빨간 덮개(열고 다시 누르면 케이블 절단) -->
  <g data-kg="hcut" style="cursor:pointer"><title>HOIST SHEAR — 덮개를 열고 다시 누르면 호이스트 케이블 절단</title><rect x="88" y="26" width="26" height="30" rx="2" fill="#050506" stroke="#2c2e31"/>
    <circle cx="101" cy="41" r="6" fill="${cut ? '#5a0d06' : 'url(#kg-red' + id + ')'}"/>
    <rect x="86" y="${cov ? 18 : 24}" width="30" height="${cov ? 8 : 34}" rx="3" fill="url(#kg-redl${id})" stroke="#5a0d06" opacity=".95"/></g>
  ${_s9L(101, 66, cut ? 'CABLE CUT' : 'HOIST SHEAR', 5.4, 'middle', cut ? '#ff6a5a' : '#e9ecef')}
  <!-- AP DISC(빨강) · CRG REL · DEP HVR · FD STBY -->
  ${_s9GBtn('apCut', 140, 40, 7, `url(#kg-red${id})`)}${_s9L(140, 58, 'AP DISC', 5.6)}
  ${_s9GBtn('hook', 132, 84, 6, `url(#kg-knob${id})`)}${_s9L(150, 96, 'CRG REL', 5.6)}
  ${_s9GBtn('depHvr', 94, 94, 5.5, `url(#kg-white${id})`, _s92DpLit() ? '#3cff6a' : '')}${_s9L(94, 110, 'DPT/GA', 5.4, 'middle', _s92DpLit() ? '#3cff6a' : '#e9ecef')}
  ${_s9GBtn('apDis', 112, 140, 6, `url(#kg-knob${id})`)}${_s9L(150, 142, 'FD STBY', 5.6, 'start')}
  <!-- 손잡이 앞 — TRIM REL(방아쇠) · ICS/RADIO -->
  <g data-kg="ftr" style="cursor:pointer"><path d="M74 150 Q62 160 66 178 L78 176 Q76 164 84 156 Z" fill="${_s9Hot('ftr') ? '#4a5a3a' : '#2a2b2e'}" stroke="#000"/></g>${_s9L(58, 190, 'TRIM REL', 5.6, 'end')}
  <g data-kg="ptt" style="cursor:pointer"><rect x="118" y="168" width="22" height="34" rx="4" fill="${_s9Hot('ptt') ? '#4a5a3a' : '#1c1d1f'}" stroke="#000"/><path d="M122 176 H136 M122 184 H136 M122 192 H136" stroke="#55575a"/></g>${_s9L(146, 186, 'ICS/RADIO', 5.6, 'start')}
  ${_s9L(110, 232, 'S-92A', 6, 'middle', '#9aa0a6')}
</svg>`;
  }
  function s92GripHtml() {
    const ch = typeof s92SarChovSvg === 'function' ? `<div class="grip-cell"><div class="grip-t">CREW HOVER (CABIN)</div><div>${s92SarChovSvg('gh')}</div></div>` : '';   // 63h-s92sar.js
    return `<div class="grip-row"><div class="grip-cell"><div class="grip-t">COLLECTIVE (S-92A)</div><div>${s92CollSvg('gc')}</div></div><div class="grip-cell"><div class="grip-t">CYCLIC (S-92A)</div><div>${s92CyclicSvg('gy')}</div></div>${ch}</div>`;
  }
  // S-92 에만 있는 손잡이 단추(35-kuhgrip.js kgPress 가 먼저 묻는다) — 처리했으면 true · 나머지(beep · collUp · ftr · apDis · ptt · srch*)는 흰수리와 같다
  function s92GripPress(k) {
    const now = performance.now();
    if (k === 'hcut') {
      const cut = _s92T(() => ovhdState.cableCut === 'CUT', false);
      if (cut) { try { ovhdSet('cableCut', 'NORM'); } catch (e) { _swallow(e); } _s92Toast('호이스트 케이블 — 새 케이블(훈련 재설정)'); }
      else if ((s92GripPress._hc || 0) > now) { try { ovhdSet('cableCut', 'CUT'); } catch (e) { _swallow(e); } _s92Toast('HOIST SHEAR — 호이스트 케이블 절단', 'err', 3000); try { fdrNote('호이스트 케이블 절단'); } catch (e) { _swallow(e); } }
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
    // SAR AFCS(63h-s92sar.js) — DPT/GA(50 KIAS 아래 DPT · 위 GA) · 플런지 · 컬렉티브 TRIM REL · VOICE CNCL · 승무원 호버 그립
    if (k === 'depHvr') { s92SarDptGa(); return true; }
    if (k === 'plunge') { _kgHoldStart(k, () => { if (!_kgHold || !_kgHold.on) { s92SarPlunge(true); if (_kgHold) _kgHold.on = true; } }, () => s92SarPlunge(false), 1e9); return true; }
    if (k === 'cTrim') { s92SarCollRel(); return true; }
    if (k === 'vcncl') { s92SarVoiceCncl(); return true; }
    if (/^ch[FALR]$/.test(k)) { const d = k.slice(-1); _kgHoldStart(k, () => { if (!_kgHold || !_kgHold.on) { s92SarCrewHat(d); if (_kgHold) _kgHold.on = true; } }, () => s92SarCrewHat(null), 1e9); return true; }
    if (k === 'ga') { try { if (typeof gaOn !== 'undefined' && gaOn) { gaRelease(); _s92Toast('GO AROUND 풀림'); } else if (typeof gaEngage === 'function') { gaEngage(); _s92Toast('GO AROUND'); } } catch (e) { _swallow(e); } return true; }
    if (k === 'hook') { _s92Toast('CARGO HOOK RELEASE — 화물 고리 풀림', 'warn', 2000); try { fdrNote('화물 고리 풀림'); } catch (e) { _swallow(e); } return true; }
    return false;
  }

  // ══════════════════════════════════════════════════════
  // 14 S-92 계통 고장 — 유압 1 · 2 · 3(백업) · 발전기 1 · 2 · MGB 오일 새기
  //   s92FailSet(k, on) — k: hyd1 · hyd2 · hyd3 · gen1 · gen2 · mgb · 'clear'(모두 풀기) · DU UTIL ▸ FAIL 쪽에서 고른다
  //   유압   그 계통 압력 0(EICAS HYD PRESSURE 바늘 · HLTH STATUS) — 1 · 2 가운데 하나가 빠지면 백업 펌프(3)가 저절로 돌아
  //          그 쪽 서보를 맡는다(BACKUP PUMP ON 조언). 백업까지 빠지면 BACKUP HYD PRES(주의)
  //   발전기 GCU 가 저전압으로 4.5초 뒤 떼어 낸다(36-kuhsys.js elecFault — '1 GEN' 주의 · 남은 발전기가 두 버스를 맡는다)
  //   MGB    오일이 샌다 — 압력이 약 2분 반에 걸쳐 0 으로 · 온도가 오른다. 오버헤드 MGB OIL BYP 를 BYP 로 두면
  //          새는 냉각기를 건너뛰어 압력이 그 자리에 멎는다(MGB BYP ON 조언). 25 PSI 아래 MGB OIL PRES · 120 °C 넘으면 MGB OIL TEMP(경고)
  // ══════════════════════════════════════════════════════
  const S92F_NAME = {
    hyd1: '1번 유압', hyd2: '2번 유압', hyd3: '3번(백업) 유압', gen1: '1번 발전기', gen2: '2번 발전기', mgb: 'MGB 오일 새기',
    // AFCS(63g-s92afcs.js — MFD UTIL ▸ AFCS) — 고장은 잠긴다(고장을 지워도 AP PWR RESET · RESET 까지 남는다)
    ap1f: 'AP 1(FCC 1 주 처리기)', ap2f: 'AP 2(FCC 2 주 처리기)', psas1: 'PSAS 1', psas2: 'PSAS 2', fcc1: 'FCC 1', fcc2: 'FCC 2', msp1: 'MSP 1', msp2: 'MSP 2',
  };
  const S92F_MGB = { p: 43, t: 91, lowP: 25, hiT: 120, leak: 43 / 150 };   // 정상 압력 · 온도 · 경고 · 새는 빠르기(PSI/s)
  const s92f = { hyd1: false, hyd2: false, hyd3: false, gen1: false, gen2: false, mgb: false, mgbP: S92F_MGB.p, mgbT: S92F_MGB.t,
    ap1f: false, ap2f: false, psas1: false, psas2: false, fcc1: false, fcc2: false, msp1: false, msp2: false };
  function s92FailSet(k, on = true) {
    if (k === 'clear') { Object.keys(S92F_NAME).forEach(n => s92FailSet(n, false)); return; }
    if (!(k in S92F_NAME)) return;
    s92f[k] = !!on;
    if (k === 'gen1' || k === 'gen2') {
      try { elecFaultSet(k, on ? 'UV' : null); if (!on && typeof elecGcu !== 'undefined') elecGcu.trip[k === 'gen1' ? 1 : 2] = false; } catch (e) { _swallow(e); }
    }
    if (k === 'mgb' && !on) { s92f.mgbP = S92F_MGB.p; s92f.mgbT = S92F_MGB.t; }
    if (on) { try { fdrNote(`S-92 고장 — ${S92F_NAME[k]}`, 'err'); } catch (e) { _swallow(e); } }
  }
  function s92FailAny() { return Object.keys(S92F_NAME).some(k => s92f[k]); }
  const _s92Rot = () => _s92T(() => (engParams().nr || 0) > 40, true);
  const _s92Byp = () => _s92T(() => s92ConGet('mgbByp') === 'BYP', false);
  // 유압 압력(18b-sys-cdu.js hydPsi 가 부른다) — 고장난 계통은 0
  function s92HydAdj(h) { if (s92f.hyd1) h[1] = 0; if (s92f.hyd2) h[2] = 0; return h; }
  function s92Hyd3Psi(rot) { return rot && !s92f.hyd3 ? 3010 : 0; }
  // EICAS 값(18b-sys-cdu.js eisData 가 부른다) — MGB 오일 압력 · 온도
  function s92EisAdj(D) { if (s92f.mgb && D.rot) D.mgb = [Math.round(s92f.mgbT), Math.round(s92f.mgbP)]; D.hyd3 = s92Hyd3Psi(D.rot); return D; }
  function s92FailStep(dt) {
    if (!s92f.mgb || !_s92Rot()) return;
    const byp = _s92Byp();
    if (!byp) s92f.mgbP = Math.max(0, s92f.mgbP - S92F_MGB.leak * dt);
    s92f.mgbT = Math.min(150, s92f.mgbT + (s92f.mgbP < S92F_MGB.lowP ? 0.5 : byp ? 0.03 : 0.12) * dt);
  }
  setInterval(() => { try { s92FailStep(1); } catch (e) { _swallow(e); } }, 1000);
  // CAS(03-pfd.js pfdMsgs 가 부른다)
  function s92FailCas() {
    const A = '#ffb000', G = '#22e022', R = '#ff3030', out = [];
    if (s92f.hyd1) out.push({ t: '1 HYD PRES', c: A });
    if (s92f.hyd2) out.push({ t: '2 HYD PRES', c: A });
    if (s92f.hyd3) out.push({ t: 'BACKUP HYD PRES', c: A });
    else if ((s92f.hyd1 || s92f.hyd2) && _s92Rot()) out.push({ t: 'BACKUP PUMP ON', c: G });
    if (s92f.mgb && _s92Rot()) {
      if (s92f.mgbP < S92F_MGB.lowP) out.push({ t: 'MGB OIL PRES', c: R });
      if (s92f.mgbT > S92F_MGB.hiT) out.push({ t: 'MGB OIL TEMP', c: R });
    }
    if (_s92Byp()) out.push({ t: 'MGB BYP ON', c: G });
    return out;
  }
  try { if (typeof CAS_VOICE === 'object') Object.assign(CAS_VOICE, { 'MGB OIL PRES': ['MGB PRESSURE, MGB PRESSURE', true], 'MGB OIL TEMP': ['MGB TEMPERATURE, MGB TEMPERATURE', true] }); } catch (e) { _swallow(e); }

  // ══════════════════════════════════════════════════════
  // 15 SAR 커플 모드(S-92 FCP · 컬렉티브) — 흰수리 FCP 의 T/D · G/A · HHT · GSPD 를 같은 길로 쓴다(14-simmode.js · 01-state.js)
  //   HOV  호버 유지 — 지상속도 0(GSPD · 바람이 불어도 제자리) + 지금 전파고도(HHT) · 지상속도 30kt 아래에서
  //   TDN  내려가기(Transition Down) — IAS 80kt · 전파고도 200ft(tdownSet)
  //   DCL  호버로 내려가기(Approach to Hover) — 3° 로 내려가 HHT 에서 제자리 호버(tdhEngage)
  //   GA · DEP HVR  올라가기(Transition Up · Go Around) — 호버면 기수를 숙여 가속 · 상승(gaEngage)
  //   MRK  지금 자리 표시(호버 페이지 □) · RTN  표시한 자리로 돌아가 그 위에서 호버(지금 전파고도를 지키며 · 가까워지면 속도를 줄인다)
  //   (SIM 모드에서 기체를 몰 때 쓴다 — 아니면 알림만)
  // ══════════════════════════════════════════════════════
  const S92_RTN = { vmax: 80, vmin: 15, slowNm: 0.6, capNm: 0.05, capKt: 30 };
  const s92sar = { rtn: false, mk: null };
  const _s92Sim = n => { if (_s92T(() => simModeOn, false)) return true; _s92Toast(`${n} — SIM 모드에서 기체를 몰 때 씁니다`); return false; };
  const _s92Btns = () => { try { updateHoverBtns(); updateApInhibit(); updateGaBtn(); } catch (e) { _swallow(e); } };
  function s92GsKt() { return _s92T(() => Math.hypot(gspdOn ? gspdActFwd : S.spd, gspdOn ? gspdActLat : 0), S.spd || 0); }
  function s92HovOn() { return _s92T(() => gspdOn && hhtOn && crhtOn, false); }
  function s92HovHold() {
    if (s92HovOn()) { try { toggleGspd(); hhtOn = false; crhtOn = false; } catch (e) { _swallow(e); } _s92Btns(); _s92Toast('HOVER HOLD 풀림'); return false; }
    if (!_s92Sim('HOVER HOLD')) return false;
    if (s92GsKt() > S92_RTN.capKt) { _s92Toast(`HOVER HOLD — 지상속도 ${S92_RTN.capKt}kt 아래에서 겁니다`, 'warn'); return false; }
    s92sar.rtn = false;
    try {
      if (typeof tdOn !== 'undefined' && tdOn) tdownRelease();
      if (typeof gaOn !== 'undefined' && gaOn) gaRelease();
      selHht = Math.max(10, Math.round(radarAltFt() / 10) * 10);
      altHoldOn = false; vsModeOn = false; crhtOn = true; hhtOn = true;
      if (!gspdOn) toggleGspd();
      gspdRefFwd = 0; gspdRefLat = 0;
    } catch (e) { _swallow(e); }
    _s92Btns(); _s92Toast(`HOVER HOLD — 제자리 · 전파고도 ${_s92T(() => selHht, 0)} ft`);
    return true;
  }
  function s92Tdown() { if (!_s92Sim('TRANS DOWN')) return; try { tdownSet(); } catch (e) { _swallow(e); } _s92Toast('TRANS DOWN — 80kt · 전파고도 200ft'); }
  function s92TransUp() {
    if (_s92T(() => gaOn, false)) { try { gaRelease(); } catch (e) { _swallow(e); } _s92Toast('TRANS UP 풀림'); return; }
    if (!_s92Sim('TRANS UP')) return;
    s92sar.rtn = false;
    try { gaEngage(); } catch (e) { _swallow(e); }
    _s92Toast('TRANS UP — 가속 · 상승(GO AROUND)');
  }
  function s92Mark() {
    s92sar.mk = { lat: S.lat, lon: S.lon };
    try { hoverPosOn = true; hoverPosLat = S.lat; hoverPosLon = S.lon; const b = document.getElementById('hover-pos-btn'); if (b) b.classList.add('on'); } catch (e) { _swallow(e); }
    _s92Toast('MARK — 지금 자리를 표시(RTN 으로 돌아온다)');
  }
  function s92RtnPush() {
    if (s92sar.rtn) { s92sar.rtn = false; _s92Toast('RTN 풀림'); return; }
    if (!s92sar.mk) { _s92Toast('RTN — 먼저 MRK 로 자리를 표시하십시오', 'warn'); return; }
    if (!_s92Sim('RTN')) return;
    try {
      if (gspdOn) toggleGspd();
      if (typeof tdOn !== 'undefined' && tdOn) tdownRelease();
      if (typeof gaOn !== 'undefined' && gaOn) gaRelease();
      if (!crhtOn) { selCrht = Math.max(50, Math.round(radarAltFt() / 10) * 10); crhtOn = true; hhtOn = false; altHoldOn = false; }
      if (navApOn) toggleNavAp();   // RTN 은 HDG 로 간다 — NAV 와 같은 롤 축이라 함께 걸지 않는다
      simIasOn = true; hdgSelOn = true; rollApOn = true; bankTarget = 0;
    } catch (e) { _swallow(e); }
    s92sar.rtn = true; _s92Btns(); s92RtnStep();
    _s92Toast(`RTN — 표시한 자리로(${s92RtnInfo().nm.toFixed(2)} NM)`);
  }
  function s92RtnInfo() {
    const m = s92sar.mk; if (!m) return { nm: 0, brg: 0 };
    return { nm: distance(S.lat, S.lon, m.lat, m.lon), brg: bearing(S.lat, S.lon, m.lat, m.lon) };
  }
  function s92RtnStep() {
    if (!s92sar.rtn) return;
    if (!_s92T(() => simModeOn && simIasOn && crhtOn && !gspdOn && !navApOn, false)) { s92sar.rtn = false; return; }   // 조종사가 축을 가져갔다(NAV 를 걸었으면 롤 축은 NAV 몫)
    const { nm, brg } = s92RtnInfo();
    if (nm < S92_RTN.capNm && S.spd < S92_RTN.capKt) { s92sar.rtn = false; s92HovHold(); return; }
    try {
      selHdg = ((Math.round(brg) + 359) % 360) + 1; hdgSelOn = true; rollApOn = true;   // selHdg 는 진방위(09-cdu.js 가 toTrue 로 넣는다)
      selSpd = Math.round(clamp(S92_RTN.vmax * nm / S92_RTN.slowNm, S92_RTN.vmin, S92_RTN.vmax));
      if (nm < S92_RTN.capNm * 3) selSpd = Math.min(selSpd, S92_RTN.capKt - 5);
    } catch (e) { _swallow(e); }
  }
  setInterval(() => { try { s92RtnStep(); } catch (e) { _swallow(e); } }, 250);

  try { appRegister({ s92GearSet, s92FailSet, s92HovHold, s92Tdown, s92TransUp, s92Mark, s92RtnPush }); } catch (e) { _swallow(e); }
  Object.assign(self, { s92s, s92VendorPwr, s92GearDown, s92GearSet, s92GearWarn, s92GlareState, S92_LAMP, s92GlareDraw, s92GlareAct, _s92EsisPaint, _s9L, _s9Hat, _s9Defs, s92CollSvg, s92CyclicSvg, s92GripHtml, s92GripPress, S92F_NAME, s92f, s92FailSet, s92FailAny, s92HydAdj, s92EisAdj, s92FailStep, s92FailCas, s92sar, s92GsKt, s92HovOn, s92HovHold, s92Tdown, s92TransUp, s92Mark, s92RtnPush, s92RtnStep });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
