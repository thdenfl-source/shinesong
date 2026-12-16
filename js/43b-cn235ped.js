'use strict';
// ══════════════════════════════════════════════════════
// 43b-cn235ped.js — CN-235 페데스탈 · 키 · 조종간(요크) · PFD 아래 조작 띠 · 화면 탭 — 43-cn235panel.js 에서 나눈 조각(26)
//   차례: 42-cn235.js → 43-cn235panel.js → 43b-cn235ped.js → 44-cn235sys.js (모두 CN-235 일 때만 · 00-acload.js)
//   43-cn235panel.js 가 그리기 도구 · PFD · MFD · 계기판 · 글레어실드 · 판 한 장을 둔다 — 여기서는 그것을 함수 안에서만 부른다.
// ══════════════════════════════════════════════════════
// ══ 페데스탈(그림 1-1-10 · 700×1000) — 끌어서 레버 · 눌러서 스위치 ══
// 페데스탈 — 위 창 탭의 PED 화면(cnped)으로 연다(예전의 떠 있는 창은 지웠다 — 최적화 11)
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  function _cnPedShown() { return (typeof ckConPop !== 'undefined' && ckConPop === 'cnped') || panelSides().some(sd => panelGet(sd) === 'cnped'); }
  function cnPedToggle(on) {
    const shown = _cnPedShown();
    if (on === false || (on === undefined && shown)) { if (typeof ckConPop !== 'undefined' && ckConPop === 'cnped') toggleConsolePop(null); return; }
    if (!shown) cnShow('cnped');
  }
  const CN_PL_Y = { max: 300, fi: 420, rev: 515 }, CN_CL_Y = { MAX: 360, MIN: 428, START: 462, OFF: 520 };
  function _cnPlY(pl) { return pl >= 0 ? CN_PL_Y.fi - pl * (CN_PL_Y.fi - CN_PL_Y.max) : CN_PL_Y.fi + (-pl / 0.3) * (CN_PL_Y.rev - CN_PL_Y.fi); }
  function _cnYPl(y) { return y <= CN_PL_Y.fi ? (CN_PL_Y.fi - y) / (CN_PL_Y.fi - CN_PL_Y.max) : -(y - CN_PL_Y.fi) / (CN_PL_Y.rev - CN_PL_Y.fi) * 0.3; }
  function cnPedDraw(g) {
    const W = 700, H = 1000;
    g.fillStyle = '#09090a'; g.fillRect(0, 0, W, H);
    g.fillStyle = CNP_BG; g.beginPath(); g.moveTo(10, 4); g.lineTo(690, 4); g.lineTo(690, 830); g.lineTo(480, 830); g.lineTo(480, 990); g.lineTo(220, 990); g.lineTo(220, 830); g.lineTo(10, 830); g.closePath(); g.fill(); g.save(); g.clip(); _cnSheen(g, 0, 0, W, H); g.restore();
    // CONSTANT TORQUE · APR · ATC/TCAS — 팬더 하부 콘솔과 같은 회색 판 · 검은 유리 주황 숫자 · 검은 노브(02b-gauges.js)
    pnlPlate(g, 40, 30, 200, 232);
    _cnT(g, 'CONSTANT TORQUE', 112, 46, 11, '#fff'); _cnT(g, 'APR', 214, 46, 11, '#fff');
    _cnDig(g, 104, 58, 82, 30, String(cn.ctq)); _cnLamp(g, 60, 60, 28, 28, '', cn.ctqOn, '#e8231c');
    _cnHit(60, 60, 28, 28, () => { cn.ctqOn = !cn.ctqOn; });
    _cnHit(104, 58, 41, 30, () => { cn.ctq = Math.max(200, cn.ctq - 10); }); _cnHit(145, 58, 41, 30, () => { cn.ctq = Math.min(440, cn.ctq + 10); });
    _cnT(g, 'TORQUE SELECT  − / +', 120, 100, 8, '#ddd', false);
    _cnLamp(g, 196, 60, 34, 16, 'ARM', cn.apr, '#28e04a', 9); _cnLamp(g, 196, 78, 34, 14, 'FAIL', false, '#e8231c', 8); _cnHit(196, 60, 34, 32, () => { cn.apr = !cn.apr; });
    _cnLamp(g, 196, 104, 34, 14, 'L ENG', cn.apr && !cn.eng[0].run, '#f39a1f', 8); _cnLamp(g, 196, 120, 34, 14, 'R ENG', cn.apr && !cn.eng[1].run, '#f39a1f', 8);
    let xp = '7000'; try { if (typeof xpdrCode !== 'undefined') xp = String(xpdrCode); } catch (e) { _swallow(e); }
    // ATC/TCAS — 팬더 TDR 처럼 검은 유리 창의 주황 코드 · 아래 MODE · CODE 노브
    pnlTag(g, 54, 142, 64, 16, 'ATC/TCAS');
    _cnDig(g, 54, 162, 132, 40, xp.padStart(4, '0'));
    pnlKnob(g, 84, 230, 12, -40); pnlKnob(g, 156, 230, 12, 20); pnlText(g, 'MODE', 84, 212, 7.5); pnlText(g, 'CODE', 156, 212, 7.5);
    // NAV · COM 넷 — 팬더 VHF · NAV 제어기(Collins CTL)와 같은 꼴: 위 검은 유리(사용 · 예비 주파수) · 아래 회색(ON/OFF · 겹노브)
    const rtuF = (k, w) => { try { const r = cn.rtu && cn.rtu[k.toLowerCase()]; if (r) return rtuFmt(r, w === 'pre' ? r.pre : r.act); } catch (e) { _swallow(e); } return ''; };
    [['NAV', 'NAV1'], ['NAV', 'NAV2'], ['COM', 'COM1'], ['COM', 'COM2']].forEach(([t, k], i) => {
      const bx = 252 + (i % 2) * 96, by = 30 + (i / 2 | 0) * 108;
      // RTU 창과 같은 그림(45-cn235fms.js cnRtuDraw — 팬더 무전 · 항법 제어기) · 누르면 RTU 창
      if (typeof cnRtuDraw === 'function' && cn.rtu && cn.rtu[k.toLowerCase()]) cnRtuDraw(g, bx - 2, by, 94, 100, k.toLowerCase(), true);
      else _cnDig(g, bx, by, 90, 30, rtuF(k, 'act').slice(0, 7));
      _cnHit(bx, by, 90, 100, () => cnShow('cnrtu'));   // RTU 쪽에서 노브 · XFR · MEM · STO · TEST
    });
    // UNIVERSAL CDU(누르면 CDU 를 연다)
    _cnBlackPanel(g, 446, 90, 200, 190); _cnT(g, 'UNIVERSAL', 546, 106, 11, '#fff');
    g.save(); g.fillStyle = '#05070a'; g.fillRect(486, 118, 120, 76); g.restore(); _cnT(g, (cn.fms && cn.fms.on) ? (cn.fms.page || 'FMS') : 'OFF', 546, 156, 14, '#3cff6a');
    for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) { g.save(); g.fillStyle = '#3d4246'; g.fillRect(466 + c * 16.5, 204 + r * 17, 13, 13); g.restore(); }
    _cnHit(446, 90, 200, 190, () => cnShow('cnfms'));   // UNIVERSAL CDU — FMS 쪽(45-cn235fms.js)
    // EMER & PARK BR(왼쪽 빨간 손잡이)
    g.save(); g.fillStyle = '#121314'; g.fillRect(52, 280, 88, 288); g.fillStyle = '#000'; g.fillRect(90, 320, 12, 210); g.restore();
    const park = cnPark(), py = park ? 330 : 420;
    g.save(); g.fillStyle = '#c81c1c'; g.fillRect(58, py, 88, 36); g.restore(); _cnT(g, 'EMER & PARK BR', 102, py + 12, 9, '#fff');
    _cnHit(52, 280, 88, 288, () => cnParkToggle());
    // GUST LOCK
    g.save(); g.fillStyle = cn.gust ? '#c8c8c8' : '#555'; g.beginPath(); g.ellipse(166, cn.gust ? 372 : 352, 18, 20, 0, 0, 7); g.fill(); g.restore();
    _cnT(g, 'GUST LOCK', 168, 404, 9, '#fff'); _cnT(g, cn.gust ? 'LOCK' : '← REL', 168, 416, 8, cn.gust ? '#ffd21a' : '#ccc');
    _cnHit(146, 330, 44, 92, () => { cn.gust = !cn.gust; uiToast(cn.gust ? 'GUST LOCK — 조종면 묶임 · 파워 FLT IDLE 위로 못 올린다' : 'GUST LOCK REL', cn.gust ? 'warn' : ''); });
    // 파워 레버 둘(끌기 — MAX POWER · FLT IDLE · GND IDLE · REV)
    g.save(); g.fillStyle = '#111'; g.fillRect(196, 286, 196, 254); g.restore();
    _cnT(g, 'MAX', 300, 296, 9, '#fff'); _cnT(g, 'POWER', 300, 306, 9, '#fff'); _cnT(g, 'FLT IDLE', 232, CN_PL_Y.fi - 8, 8, '#fff'); _cnT(g, 'GND IDLE', 232, CN_PL_Y.fi + 26, 8, '#fff'); _cnT(g, 'REV', 232, CN_PL_Y.rev - 6, 9, '#fff');
    g.save(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(250, CN_PL_Y.fi + 32 + i * 8); g.lineTo(284, CN_PL_Y.fi + 32 + i * 8); g.stroke(); } g.restore();
    _cnT(g, 'POWER', 300, 534, 9, '#fff');
    const plY = _cnPlY(cn.pl);
    [258, 334].forEach(cx => {
      g.save(); g.fillStyle = '#000'; g.fillRect(cx - 4, 296, 8, 230);
      const gr = g.createLinearGradient(cx - 30, 0, cx + 30, 0); gr.addColorStop(0, '#8c9196'); gr.addColorStop(0.5, '#eef0f2'); gr.addColorStop(1, '#7d8287');
      g.fillStyle = gr; g.fillRect(cx - 30, plY - 20, 60, 40); g.restore();
    });
    _cnHit(196, 286, 196, 254, null, (x, y) => { cn.pl = clamp(_cnYPl(y), cn.onGnd ? -0.3 : 0, cn.gust ? 0.12 : 1); });
    _cnLamp(g, 302, 470, 22, 16, 'OFF', false, '#e8231c', 7); _cnT(g, 'FI SOL', 314, 492, 7, '#fff'); _cnT(g, 'PROP', 314, 516, 7, '#fff'); _cnT(g, 'SYNC', 314, 524, 7, '#fff');
    // 컨디션 레버 둘(끌기 — MAX RPM · MIN RPM · START · FUEL OFF/FEATHER)
    g.save(); g.fillStyle = '#111'; g.fillRect(394, 286, 140, 254); g.restore();
    [['MAX RPM', 'MAX'], ['MIN RPM', 'MIN'], ['START', 'START'], ['FUEL OFF', 'OFF']].forEach(([t, k]) => _cnT(g, t, 464, CN_CL_Y[k], 8, '#fff'));
    g.save(); g.fillStyle = '#d33'; g.fillRect(398, 296, 18, 18); g.fillRect(512, 296, 18, 18); g.restore(); _cnT(g, 'T/IN IN-OUT', 464, 310, 8, '#fff');
    [[416, 0], [512, 1]].forEach(([cx, i]) => {
      const yy = CN_CL_Y[cn.cond[i]] || CN_CL_Y.MAX;
      g.save(); g.fillStyle = '#000'; g.fillRect(cx - 3, 300, 6, 230);
      const gr = g.createLinearGradient(cx - 20, 0, cx + 20, 0); gr.addColorStop(0, '#6c7176'); gr.addColorStop(0.5, '#d6d9dc'); gr.addColorStop(1, '#5c6166');
      g.fillStyle = gr; g.fillRect(cx - 20, yy - 16, 40, 32); g.restore();
      _cnHit(cx - 28, 286, 56, 254, null, (x, y) => { let best = 'MAX', bd = 1e9; for (const [k, yy2] of Object.entries(CN_CL_Y)) { const dd = Math.abs(yy2 - y); if (dd < bd) { bd = dd; best = k; } } if (cn.cond[i] !== best) cnCondSet(i, best); });
    });
    _cnT(g, 'PROP RPM', 464, 534, 9, '#fff');
    // 플랩 레버(UP · T/OFF · APPR · LNDG)
    g.save(); g.fillStyle = '#111'; g.fillRect(536, 460, 66, 82); g.restore();
    const fn = CN_P.flapName, fl = [0, 10, 15, 23];
    fl.forEach((f, i) => { _cnT(g, fn[f], 588, 470 + i * 18, 8, cn.flapSel === f ? '#3cff6a' : '#fff'); _cnHit(570, 462 + i * 18, 34, 17, () => cnFlapSet(f)); });
    _cnT(g, 'FLAPS', 548, 500, 8, '#fff');
    g.save(); g.fillStyle = '#cfd3d6'; g.fillRect(552, 466 + fl.indexOf(cn.flapSel) * 18, 16, 14); g.restore();
    // 착륙장치 비상(빨간 손잡이 · 덮개)
    g.save(); g.fillStyle = '#202224'; g.fillRect(560, 290, 120, 160); g.fillStyle = '#b81b1b'; g.fillRect(572, 360, 96, 74); g.restore();
    _cnT(g, 'LANDING GEAR', 620, 376, 9, '#fff'); _cnT(g, 'EMERGENCY', 620, 388, 9, '#fff'); _cnT(g, 'DOWN', 620, 400, 9, '#fff'); _cnT(g, 'OPEN DOOR', 620, 418, 7, '#fff');
    _cnHit(560, 290, 120, 160, () => { cnGearSet(true); uiToast('LANDING GEAR EMERGENCY DOWN — 착륙장치 내림', 'warn'); });
    // 아래 — 범위 · 속도 · 코스 노브(겉모양) · V/UHF · 기상 레이다
    _cnBlackPanel(g, 40, 548, 620, 120);
    ['RANGE', 'NAV-BRG', 'BARO SET', 'SPEED', 'ALT PRESEL', 'SPEED', 'RANGE', 'NAV-BRG', 'BARO SET'].forEach((t, i) => { const cx = 70 + i * 68; pnlKnob(g, cx, 600, 13, 0); _cnT(g, t, cx, 576, 7, '#ddd', false); });
    ['CRS', 'HDG', 'CRS'].forEach((t, i) => { const cx = 270 + i * 70; pnlKnob(g, cx, 646, 11, 0); _cnT(g, t, cx, 628, 7, '#ddd', false); });
    _cnHit(256, 632, 28, 28, () => applyDelta('crs', -1)); _cnHit(326, 632, 28, 28, () => applyDelta('hdg', 1)); _cnHit(396, 632, 28, 28, () => applyDelta('crs', 1));
    _cnBlackPanel(g, 40, 672, 186, 150, 'V/UHF'); _cnBlackPanel(g, 474, 672, 186, 150, 'WX RADAR');
    // V/UHF — ARC-210 둘(49-arc210.js)의 지금 주파수 · 누르면 ARC-210 띄움 창(arcPop)
    if (typeof arcFreq === 'function') ['u1', 'u2'].forEach((u, i) => {
      const a = arc[u], f = arcFreq(u), yy = 706 + i * 54;
      _cnT(g, ARC_NAME[u], 74, yy, 10, '#9fd');
      _cnT(g, !a || a.op === 'OFF' ? 'OFF' : f === null ? (a.op === 'TEST' ? 'TEST' : 'AJ') : f.toFixed(3), 150, yy, 16, '#3cff6a');
      _cnT(g, a ? `${a.frq} ${a.op}` : '', 150, yy + 20, 9, '#ddd', false);
    });
    _cnHit(40, 672, 186, 150, () => { try { arcPop(); } catch (e) { _swallow(e); } });
    // RUDDER TRIM · MUTE WRN LDG GR · EMER TRIMS · FLT CONS DISC · ANTISKID
    _cnBlackPanel(g, 230, 672, 240, 312);
    _cnT(g, 'RUDDER TRIM', 300, 690, 10, '#fff'); _cnT(g, 'L', 270, 704, 9, '#fff'); _cnT(g, 'R', 330, 704, 9, '#fff');
    pnlKnob(g, 300, 730, 20, cn.rudTrim * 0.8 * R2D);
    _cnHit(272, 704, 28, 56, () => cnRudTrim(-0.05)); _cnHit(300, 704, 28, 56, () => cnRudTrim(0.05));
    _cnT(g, 'MUTE  WRN', 410, 690, 10, '#fff'); _cnT(g, 'LDG GR', 410, 702, 10, '#fff');
    g.save(); g.fillStyle = cn.mute ? '#ffd21a' : '#000'; g.beginPath(); g.arc(410, 728, 10, 0, 7); g.fill(); g.strokeStyle = '#888'; g.stroke(); g.restore(); _cnHit(396, 714, 28, 28, () => { cn.mute = !cn.mute; });
    _cnT(g, 'EMER TRIMS', 290, 772, 9, '#fff'); _cnT(g, 'FLT CONS DISC', 404, 772, 9, '#fff');
    [['AILERON', 800, 'L', 'R', () => simTrimNudge('L', true), () => simTrimNudge('R', true)], ['ELEVATOR', 860, 'DN', 'UP', () => simTrimNudge('F', true), () => simTrimNudge('A', true)], ['RUDDER', 924, 'L', 'R', () => cnRudTrim(-0.05), () => cnRudTrim(0.05)]].forEach(([t, yy, a, b, fa, fb]) => {
      _cnT(g, t, 290, yy - 10, 8, '#fff'); g.save(); g.fillStyle = '#c42020'; g.beginPath(); g.ellipse(290, yy + 8, 26, 11, 0, 0, 7); g.fill(); g.restore();
      _cnT(g, a, 262, yy + 24, 8, '#fff'); _cnT(g, b, 318, yy + 24, 8, '#fff');
      _cnHit(262, yy, 28, 22, () => { try { if (simModeOn) fa(); else if (t === 'RUDDER') fa(); } catch (e) { _swallow(e); } });
      _cnHit(290, yy, 28, 22, () => { try { if (simModeOn) fb(); else if (t === 'RUDDER') fb(); } catch (e) { _swallow(e); } });
    });
    _cnT(g, 'ROLL', 404, 790, 8, '#fff'); g.save(); g.fillStyle = '#c42020'; g.fillRect(380, 798, 50, 18); g.fillRect(398, 836, 16, 40); g.restore(); _cnT(g, 'PITCH', 404, 828, 8, '#fff');
    _cnT(g, 'ANTISKID', 404, 900, 9, '#fff');
    g.save(); g.strokeStyle = '#ddd'; g.lineWidth = 4; g.beginPath(); g.moveTo(404, 932); g.lineTo(404 + (cn.antiskid ? 0 : -12), cn.antiskid ? 912 : 940); g.stroke(); g.restore();
    _cnT(g, cn.antiskid ? 'ON' : 'OFF', 436, 928, 9, cn.antiskid ? '#3cff6a' : '#ffd21a'); _cnT(g, 'TEST', 404, 962, 8, '#fff');
    _cnHit(384, 904, 40, 50, () => { cn.antiskid = !cn.antiskid; });
    // 지금 값(아래)
    _cnT(g, `PL ${Math.round(cn.pl * 100)}% · TQ ${Math.round(cnTqAvg())}% · ${cn.cond[0]}/${cn.cond[1]} · FLAP ${CN_P.flapName[cn.flapSel]} · GEAR ${cn.gearPos > 0.99 ? 'DN' : cn.gearPos < 0.01 ? 'UP' : 'TRANSIT'}`, 350, 1000 - 6, 11, '#e6e6e6', false);
  }
  setInterval(() => { try { if (CN_ON && cn.apWarn > 0) cn.apWarn = Math.max(0, cn.apWarn - 0.25); } catch (e) { _swallow(e); } }, 250);

  // ══ 키 · 조이스틱(조종간 단추 — 그림 1-1-14) ══
  //   Z  AP(오토파일럿 끊기) · X  GA(복행) · C  SYN(누르는 동안 — FORCE TRIM 처럼 모드 기준을 지금 값으로) · V  PTT(누르는 동안)
  //   G 착륙장치 · F / Shift+F 플랩 · PgUp / PgDn 파워 · , . 방향타 트림 · P 페데스탈 · 방향키 승강타(▲▼) · 도움날개(◀▶) 트림
  if (CN_ON) {
    appKeyOn('down', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (appKeyTyping(e)) return;
      if (!kbdShortcuts) return;
      const k = e.key;
      if (k === 'g' || k === 'G') { if (!e.repeat) cnGearToggle(); }
      else if (k === 'f') cnFlapStep(1);
      else if (k === 'F') cnFlapStep(-1);
      else if (k === 'PageUp') cn.pl = Math.min(cn.gust ? 0.12 : 1, cn.pl + 0.05);
      else if (k === 'PageDown') cn.pl = Math.max(cn.onGnd ? -0.3 : 0, cn.pl - 0.05);
      else if (k === 'p' || k === 'P') { if (!e.repeat) cnPedToggle(); }
      else if (k === 'z' || k === 'Z') { if (!e.repeat) cnApDisc(); }
      else if (k === 'x' || k === 'X') { if (!e.repeat) cnGa(); }
      else if (k === 'c' || k === 'C') { if (!e.repeat) { try { forceTrim(); } catch (er) { _swallow(er); } } }
      else if (k === 'v' || k === 'V') { if (!e.repeat) { try { radioPtt(true); } catch (er) { _swallow(er); } } }
      else if (k === ',') cnRudTrim(-0.05);
      else if (k === '.') cnRudTrim(0.05);
      else return;
      e.preventDefault(); _cnRedraw();
    });
    appKeyOn('up', e => {
      if (e.key === 'c' || e.key === 'C') { try { forceTrimRelease(); } catch (er) { _swallow(er); } }
      if (e.key === 'v' || e.key === 'V') { try { radioPtt(false); } catch (er) { _swallow(er); } }
    });
    try {
      if (typeof JOY_ACTIONS !== 'undefined') {
        const A = [
          { id: 'cnAp', grp: 'CN-235 조종간', label: 'AP (오토파일럿 끊기)', kind: 'press', run: () => cnApDisc() },
          { id: 'cnApEng', grp: 'CN-235 조종간', label: 'AP ENG (오토파일럿 걸기 · 끊기)', kind: 'press', run: () => cnApEng() },
          { id: 'cnGa', grp: 'CN-235 조종간', label: 'GA (복행)', kind: 'press', run: () => cnGa() },
          { id: 'cnSyn', grp: 'CN-235 조종간', label: 'SYN (누르는 동안 — 모드 기준 맞춤)', kind: 'hold', on: () => forceTrim(), off: () => forceTrimRelease() },
          { id: 'cnGear', grp: 'CN-235 조종간', label: '착륙장치 올림 · 내림', kind: 'press', run: () => cnGearToggle() },
          { id: 'cnFlapDn', grp: 'CN-235 조종간', label: '플랩 내림(한 칸)', kind: 'press', run: () => cnFlapStep(1) },
          { id: 'cnFlapUp', grp: 'CN-235 조종간', label: '플랩 올림(한 칸)', kind: 'press', run: () => cnFlapStep(-1) },
          { id: 'cnPlUp', grp: 'CN-235 조종간', label: '파워 레버 +', kind: 'repeat', run: () => { cn.pl = Math.min(cn.gust ? 0.12 : 1, cn.pl + 0.02); } },
          { id: 'cnPlDn', grp: 'CN-235 조종간', label: '파워 레버 −', kind: 'repeat', run: () => { cn.pl = Math.max(cn.onGnd ? -0.3 : 0, cn.pl - 0.02); } },
          { id: 'cnRudL', grp: 'CN-235 조종간', label: '방향타 트림 ◀', kind: 'repeat', run: () => cnRudTrim(-0.05) },
          { id: 'cnRudR', grp: 'CN-235 조종간', label: '방향타 트림 ▶', kind: 'repeat', run: () => cnRudTrim(0.05) },
        ];
        A.forEach(a => { if (!JOY_ACT_BY_ID[a.id]) { JOY_ACTIONS.push(a); JOY_ACT_BY_ID[a.id] = a; } });
      }
    } catch (e) { _swallow(e); }
  }

  // ══ 조종간(요크 · 그림 1-1-14) — 창 탭 CYC·COLL 칸 · 3D 조종석 아래 ══
  //   왼쪽 뿔 위: 승강타 트림(위아래 흔들 스위치) · 도움날개 트림(옆) · AP(빨강) · GA(빨강) · PTT · 오른쪽 뿔: SYN
  // zoom — 조종석의 작은 요크: 몸통을 누르면 크게(cnYkPop) · 단추는 그대로 눌린다
  function _cnYokeG(id, zoom) {
    const Z = zoom ? ' data-cnypop="1" style="pointer-events:auto;cursor:zoom-in"' : '';
    const B = (k, cx, cy, r, col, t) => `<g data-cnk="${k}" style="cursor:pointer;pointer-events:auto"><circle cx="${cx}" cy="${cy}" r="${r}" fill="${col}" stroke="#222" stroke-width="1.5"/><text x="${cx}" y="${cy + 3.5}" font-size="9" font-weight="bold" text-anchor="middle" fill="#fff">${t}</text></g>`;
    const R = (k, x, y, w, h, t) => `<g data-cnk="${k}" style="cursor:pointer;pointer-events:auto"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#3a3d40" stroke="#111"/><text x="${x + w / 2}" y="${y + h / 2 + 3.5}" font-size="9" font-weight="bold" text-anchor="middle" fill="#fff">${t}</text></g>`;
    return `<defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#d3d6d9"/><stop offset="1" stop-color="#8b9095"/></linearGradient></defs>
    <path d="M30 70 C18 26 54 8 74 30 L92 96 C110 120 190 120 208 96 L226 30 C246 8 282 26 270 70 C262 130 214 170 150 172 C86 170 38 130 30 70 Z" fill="url(#${id})" stroke="#5f6468" stroke-width="2.5"${Z}/>
    <path d="M108 106 H192 L198 210 H102 Z" fill="url(#${id})" stroke="#5f6468" stroke-width="2.5"${Z}/>
    <rect x="118" y="112" width="64" height="34" rx="6" fill="#9ea3a7" stroke="#666"/><circle cx="138" cy="129" r="9" fill="#e4e6e8" stroke="#777"/><circle cx="162" cy="129" r="9" fill="#e4e6e8" stroke="#777"/>
    <text x="150" y="182" font-size="20" font-weight="bold" font-style="italic" text-anchor="middle" fill="#fff">CN235</text>
    ${R('etU', 46, 2, 30, 14, '▲UP')}${R('etD', 46, 17, 30, 14, '▼DN')}${R('atL', 10, 36, 20, 16, '◀')}${R('atR', 82, 36, 20, 16, '▶')}
    ${B('ga', 56, 52, 9, '#c81c1c', 'GA')}${B('ap', 76, 60, 9, '#c81c1c', 'AP')}${R('ptt', 86, 78, 26, 14, 'PTT')}${R('syn', 238, 40, 30, 14, 'SYN')}`;
  }
  function cnYokeHtml() {
    const st = `AP ${cn.ap ? 'ENG' : 'DIS'} · ${cn.ga ? 'GA · ' : ''}ELEV TRIM ${(-(simTrim.pitch || 0)).toFixed(1)} · AIL TRIM ${(simTrim.roll || 0).toFixed(1)} · RUD TRIM ${(cn.rudTrim * 10).toFixed(1)}`;
    return `<div class="grip-row"><div class="grip-cell"><div class="grip-t">CONTROL WHEEL (LH)</div><div><svg viewBox="0 0 300 214" width="300" height="214" xmlns="http://www.w3.org/2000/svg">${_cnYokeG('cnyk-g')}</svg></div>
    <div class="grip-t" style="font-weight:normal">${st}</div></div>
    <div class="grip-cell"><div class="grip-t">키 · 조이스틱</div><div style="font-size:11px;line-height:1.6;text-align:left;color:#cfd8de">
    Z AP 끊기 · X GA 복행 · C SYN(누르는 동안)<br>V PTT(누르는 동안) · 방향키 ▲▼ 승강타 · ◀▶ 도움날개 트림<br>, . 방향타 트림 · PgUp/PgDn 파워 · F 플랩 · G 기어</div></div></div>`;
  }
  // 3D 조종석(15-heli3d.js _ckpitEl) — 계기판 앞 양쪽 요크(단추는 눌린다)
  function cnYokeSvgCk() {
    return `<svg class="ck-yokes" viewBox="0 0 1600 900" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" style="position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none">
    <g transform="translate(332 772) scale(0.78)">${_cnYokeG('cnyk-l', true)}</g><g transform="translate(1030 772) scale(0.78)">${_cnYokeG('cnyk-r', true)}</g></svg>`;
  }
  // ══ 요크 크게(팝아웃) — 조종석의 요크 몸통을 누르면 흰수리 컬렉티브 · 사이클릭 창(35-kuhgrip.js kgPop)처럼 3D 화면 위에 크게 ══
  //   큰 요크의 단추(ELEV TRIM ▲▼ · AIL TRIM ◀▶ · GA · AP DISC · PTT · SYN)와 방향타 트림 · 상태(AP · GA · 트림 값)
  let cnYkPopOn = false;
  function cnYkPop(on) { cnYkPopOn = on === undefined ? !cnYkPopOn : !!on; _cnYkPopSync(true); }
  function cnYkPopSvg() {
    const R = (k, x, y, w, h, t, col) => `<g data-cnk="${k}" style="cursor:pointer"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${col || '#3a3d40'}" stroke="#111"/><text x="${x + w / 2}" y="${y + h / 2 + 4}" font-size="11" font-weight="bold" text-anchor="middle" fill="#fff">${t}</text></g>`;
    const et = -(simTrim.pitch || 0), at = simTrim.roll || 0, rt = cn.rudTrim * 10;
    const bar = (x, y, w, v, lo, hi, lab) => { const f = clamp((v - lo) / (hi - lo), 0, 1); return `<text x="${x}" y="${y - 3}" font-size="10" fill="#9fb0bf">${lab}</text><rect x="${x}" y="${y}" width="${w}" height="8" rx="3" fill="#1d2329" stroke="#4a5560"/><line x1="${x + w / 2}" y1="${y - 1}" x2="${x + w / 2}" y2="${y + 9}" stroke="#667"/><circle cx="${x + w * f}" cy="${y + 4}" r="5" fill="#3cff6a"/><text x="${x + w + 6}" y="${y + 8}" font-size="11" font-weight="bold" fill="#e6edf3">${v.toFixed(1)}</text>`; };
    return `<svg viewBox="0 0 300 300" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
    <g>${_cnYokeG('cnyk-p')}</g>
    <rect x="0" y="216" width="300" height="84" rx="6" fill="#14181c" stroke="#2c343c"/>
    <text x="10" y="232" font-size="11" font-weight="bold" fill="${cn.ap ? '#3cff6a' : '#8a96a2'}">AP ${cn.ap ? 'ENG' : 'DISC'}</text>
    <text x="70" y="232" font-size="11" font-weight="bold" fill="${cn.ga ? '#ffb000' : '#8a96a2'}">${cn.ga ? 'GA' : '—'}</text>
    ${bar(10, 246, 70, et, -10, 10, 'ELEV TRIM')}${bar(112, 246, 70, at, -10, 10, 'AIL TRIM')}${bar(10, 278, 70, rt, -10, 10, 'RUD TRIM')}
    ${R('rtL', 112, 270, 34, 22, '◀')}${R('rtR', 150, 270, 34, 22, '▶')}<text x="148" y="266" font-size="9" fill="#9fb0bf" text-anchor="middle">RUDDER TRIM</text>
    ${R('ap', 214, 222, 78, 22, 'AP DISC', '#8b1a1a')}${R('ga', 214, 248, 78, 22, 'GO AROUND', '#8b1a1a')}${R('syn', 214, 274, 78, 22, 'SYN (hold)')}
  </svg>`;
  }
  function _cnYkPopSync(force) {
    const ck = document.getElementById('sim-ckpit');
    const show = cnYkPopOn && CN_ON && !!ck && ck.classList.contains('show') && ck.offsetWidth > 0;
    let p = document.getElementById('cn-yk-pop');
    if (!show) { if (p) p.style.display = 'none'; if (!ck || !ck.classList.contains('show')) cnYkPopOn = false; return; }
    const L = typeof _ckLayer === 'function' ? _ckLayer() : null; if (!L) return;
    if (!p) {
      p = document.createElement('div'); p.id = 'cn-yk-pop';
      p.innerHTML = '<div class="kgp-bar"><span class="kgp-t">CONTROL WHEEL (LH)</span><span class="ck-pop-sz"><button type="button" class="sim-btn" data-act="ckPopScale" data-arg="[-1]" title="창 줄이기">−</button><button type="button" class="sim-btn" data-act="ckPopScale" data-arg="[1]" title="창 키우기">+</button></span><button type="button" class="sim-btn kgp-x" title="닫기">✕</button></div><div id="cn-yk-pop-body"></div>';
      p.querySelector('.kgp-x').addEventListener('click', e => { e.stopPropagation(); cnYkPop(false); });
    }
    if (p.parentElement !== L) L.appendChild(p);
    const b = document.getElementById('cn-yk-pop-body'), h0 = cnYkPopSvg();
    if (force && b._ds) b._ds.html = null;
    domSet(b, 'html', h0);
    // 크기 — 3D 창 높이의 80% · 오른쪽 3D 버튼 줄 바로 왼쪽 · 세로 가운데(흰수리 창과 같은 자리)
    const bar = 26, H = L.clientHeight, a = 1;
    let h = Math.max(160, (H * 0.8 - bar) * (typeof ckPopK === 'number' ? ckPopK : 1)), w = h * a;
    const lr = L.getBoundingClientRect(), btn = document.getElementById('ctl3d');
    const br = btn && btn.offsetWidth > 0 ? btn.getBoundingClientRect() : null;
    const rightEdge = br ? br.left - lr.left - 4 : L.clientWidth - 140;
    if (w > rightEdge - 12) { w = Math.max(120, rightEdge - 12); h = w / a; }
    const st = { display: 'flex', width: Math.round(w) + 'px', height: Math.round(h + bar) + 'px',
                 left: Math.round(Math.max(6, rightEdge - w)) + 'px', top: Math.round(Math.max(6, (H - h - bar) / 2)) + 'px' };
    for (const kk in st) if (p.style[kk] !== st[kk]) p.style[kk] = st[kk];
  }
  if (CN_ON) {
    setInterval(() => { try { _cnYkPopSync(); } catch (e) { _swallow(e); } }, 150);
    document.addEventListener('pointerdown', e => {
      const t = e.target;
      if (t && t.closest && t.closest('[data-cnypop]')) { e.preventDefault(); e.stopPropagation(); cnYkPop(); return; }
      const p = document.getElementById('cn-yk-pop');
      if (cnYkPopOn && p && p.style.display !== 'none' && !p.contains(t)) cnYkPop(false);   // 바깥을 누르면 닫는다
    }, true);
  }
  function cnYokePress(k, down) {
    const trim = { etU: 'A', etD: 'F', atL: 'L', atR: 'R' }[k];
    try {
      if (trim) { if (down) startTrimHold(trim); else stopTrimHold(); }
      else if (k === 'ap' && down) cnApDisc();
      else if (k === 'ga' && down) cnGa();
      else if (k === 'ptt') radioPtt(!!down);
      else if (k === 'syn') { if (down) forceTrim(); else forceTrimRelease(); }
      else if ((k === 'rtL' || k === 'rtR') && down) cnRudTrim(k === 'rtL' ? -0.05 : 0.05);
    } catch (e) { _swallow(e); }
    _cnRedraw();
  }
  if (CN_ON) {
    panelHitReg(e => e.target && e.target.closest && e.target.closest('[data-cnk]'), t => {
      const k = t.dataset.cnk; cnYokePress(k, true);
      const up = () => { cnYokePress(k, false); document.removeEventListener('pointerup', up, true); document.removeEventListener('pointercancel', up, true); };
      document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
      try { setTimeout(() => gripPanelRender(true), 30); } catch (er) { _swallow(er); }
    });
  }

  // ══ PFD 아래 조작 띠(#cn-fcp) — 흰수리 FCP 대신 CN-235 방식 ══
  //   위 줄: 글레어실드 AP 모드 선택(그림 1-1-9 C) — HDG · NAV · APPR · B/C · CLIMB · ALT · ALT SEL · VS · IAS · DSC · YAW ENG · AP ENG · SR · 1/2Ø
  //   아래 줄: 페데스탈 노브(그림 1-1-10) — HDG · CRS · ALT PRESEL · SPEED · BARO(누르면 지금 값으로) · VERTICAL TRIM DN/UP · GA · AP DISC · PED
  //   Cockpit 모드(3D 단독)의 FCP ON 칸에도 이 띠가 옮겨 간다(04-map.js _fcpSplit)
  const CN_FCP_MODES = [['HDG', 'HDG'], ['NAV', 'NAV'], ['APPR', 'APPR'], ['B/C', 'BC'], ['CLM', 'CLIMB'], ['ALT', 'ALT'], ['ASEL', 'ASEL'], ['VS', 'VS'], ['IAS', 'IAS'], ['DSC', 'DSC']];
  const CN_FCP_KNOBS = [['HDG', 'hdg'], ['CRS', 'crs'], ['ALT', 'alt'], ['SPD', 'spd'], ['BARO', 'baro']];
  function _cnFcpVal(k) {
    try {
      if (k === 'hdg') return String(Math.round(typeof toMag === 'function' ? toMag(selHdg) : selHdg) % 360 || 360).padStart(3, '0');
      if (k === 'crs') return String(Math.round(typeof toMag === 'function' ? toMag(activeCrs()) : activeCrs()) % 360 || 360).padStart(3, '0');
      if (k === 'alt') return String(altHoldOn ? selAlt : altaSelGet());
      if (k === 'spd') return String(Math.round(selSpd));
      if (k === 'baro') { const q = Number.isFinite(window._qnhHpa) ? window._qnhHpa : 1013.25; return (q / 33.8639).toFixed(2); }
    } catch (e) { _swallow(e); }
    return '';
  }
  function cnFcpStep(k, d) {
    try {
      if (k === 'hdg') applyDelta('hdg', d);
      else if (k === 'crs') applyDelta('crs', d);
      else if (k === 'alt') { if (altHoldOn) selAlt = Math.max(0, selAlt + d * 100); else applyDelta('alt', d * 100); }
      else if (k === 'spd') applyDelta('spd', d);
      else if (k === 'baro') fcpsBaro(d);
    } catch (e) { _swallow(e); }
  }
  // 노브 누름(PUSH) — HDG · CRS 는 지금 기수 · 지금 자리로(SYNC) · ALT 는 ALT SEL 무장 · SPEED 는 지금 속도 · BARO 는 STD
  function cnFcpPush(k) {
    try {
      if (k === 'hdg') { selHdg = ((Math.round(hdgInd()) + 359) % 360) + 1; }
      else if (k === 'crs') fcpSync('crs');
      else if (k === 'alt') altaPush();
      else if (k === 'spd') selSpd = Math.round(S.spd);
      else if (k === 'baro') fcpsBaroStd();
    } catch (e) { _swallow(e); }
  }
  function cnFcpBuild() {
    if (!CN_ON || document.getElementById('cn-fcp')) return;
    const bar = document.querySelector('#pfd-wrap .ctrl-bar'); if (!bar) return;
    const d = document.createElement('div'); d.id = 'cn-fcp';
    d.innerHTML = '<div class="cnf-row">' + CN_FCP_MODES.map(([t, k]) => `<div class="cnf-b" data-cnf="m:${k}">${t}</div>`).join('') +
      '<span class="cnf-sep"></span><div class="cnf-b ap" data-cnf="yd" title="YAW ENG">YAW</div><div class="cnf-b ap" data-cnf="ap" title="AP ENG">AP</div><div class="cnf-b" data-cnf="sr">SR</div><div class="cnf-b" data-cnf="half">1/2Ø</div></div>' +
      '<div class="cnf-row">' + CN_FCP_KNOBS.map(([t, k]) => `<div class="cnf-k"><div class="cnf-b" data-cnf="k:${k}:-1">◀</div><i data-cnf="p:${k}"><small>${t}</small><b data-cnv="${k}"></b></i><div class="cnf-b" data-cnf="k:${k}:1">▶</div></div>`).join('') +
      '<div class="cnf-b" data-cnf="vt:-1" title="VERTICAL TRIM DN">VT▲DN</div><div class="cnf-b" data-cnf="vt:1" title="VERTICAL TRIM UP">VT▼UP</div><div class="cnf-b red" data-cnf="ga">GA</div><div class="cnf-b red" data-cnf="apd" title="AP DISCONNECT">DISC</div><div class="cnf-b" data-cnf="ped">PED</div></div>';
    bar.prepend(d);
    let rep = null;
    const stop = () => { if (rep) { clearInterval(rep.i); clearTimeout(rep.t); rep = null; } };
    const run = a => {
      const [k, x, y] = a.split(':');
      if (k === 'm') cnApMode(x);
      else if (k === 'yd') cn.yd = !cn.yd;
      else if (k === 'ap') cnApEng();
      else if (k === 'sr') cn.sr = !cn.sr;
      else if (k === 'half') cn.half = !cn.half;
      else if (k === 'k') cnFcpStep(x, +y);
      else if (k === 'p') cnFcpPush(x);
      else if (k === 'vt') cnPitchWheel(+x);
      else if (k === 'ga') cnGa();
      else if (k === 'apd') cnApDisc();
      else if (k === 'ped') cnPedToggle();
      cnFcpSync(); _cnRedraw();
    };
    d.addEventListener('pointerdown', e => {
      const t = e.target.closest('[data-cnf]'); if (!t) return;
      e.preventDefault(); e.stopPropagation(); stop();
      const a = t.dataset.cnf; run(a);
      if (/^(k|vt):/.test(a)) rep = { t: setTimeout(() => { rep.i = setInterval(() => run(a), 90); }, 380) };
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => d.addEventListener(ev, stop));
    cnFcpSync();
    try { resizePFD(); drawPFD(); } catch (e) { _swallow(e); }
  }
  function cnFcpSync() {
    const d = document.getElementById('cn-fcp'); if (!d) return;
    const md = cnApModes(), set = (sel, on) => { const e = d.querySelector(sel); if (e && e.classList.contains('on') !== !!on) e.classList.toggle('on', !!on); };
    CN_FCP_MODES.forEach(([, k]) => set(`[data-cnf="m:${k}"]`, md[k]));
    set('[data-cnf="yd"]', cn.yd); set('[data-cnf="ap"]', cn.ap); set('[data-cnf="sr"]', cn.sr); set('[data-cnf="half"]', cn.half);
    CN_FCP_KNOBS.forEach(([, k]) => { const e = d.querySelector(`[data-cnv="${k}"]`), v = _cnFcpVal(k); if (e && e.textContent !== v) e.textContent = v; });
  }
  if (CN_ON) {
    appReady(cnFcpBuild);
    setInterval(() => { try { cnFcpBuild(); cnFcpSync(); } catch (e) { _swallow(e); } }, 300);
  }

  // ══ CN-235 화면 — 위 창 탭(왼쪽 · 가운데 · 오른쪽 · 아래)에서 고른다 · Cockpit 모드에서는 작은 칸을 누르면 크게(팝아웃) ══
  //   PFD 탭은 LH 계기판 · 나머지는 아래 화면마다 제 그릇(#cnp-<k>-wrap)과 캔버스(07a-panels.js applyPanels 가 옮긴다)
  const CN_SCREENS = [['cnctr', 'CENTER', 'CTR', 'CTR'], ['cnglr', 'GLARE', 'GLR', 'GLR'], ['cnovhd', 'OVHD', 'OVHD', 'OVHD'], ['cncb', 'C/B', 'C/B', 'CB'],
    ['cncons', 'CONSOLE', 'CONS', 'CONS'], ['cnwb', 'W&B', 'W&B', 'PERF'], ['cnfms', 'FMS', 'FMS', 'FMS'], ['cnrtu', 'RTU', 'RTU', 'RTU'], ['cnped', 'PEDESTAL', 'PED', 'PED']];
  const CN_PAGE_OF = Object.fromEntries(CN_SCREENS.map(([k, , , pg]) => [k, pg]));
  if (CN_ON) {
    window.CN_WRAPS = Object.fromEntries(CN_SCREENS.map(([k]) => [k, `cnp-${k}-wrap`]));
    const R = document.getElementById('right-panel');
    CN_SCREENS.forEach(([k]) => {
      if (document.getElementById(`cnp-${k}-wrap`)) return;
      const d = document.createElement('div'); d.id = `cnp-${k}-wrap`; d.className = 'page-content page-hidden cnp-wrap';
      d.innerHTML = `<canvas class="cnp-cv" data-cnp-page="${CN_PAGE_OF[k]}"></canvas>`; if (R) R.appendChild(d);
    });
    // 탭 — 줄마다 Cockpit 단추 앞에
    [['left-tabs', 'left'], ['mid-tabs', 'mid'], ['page-tabs', 'right'], ['bot-tabs', 'bot']].forEach(([id, side]) => {
      const row = document.getElementById(id); if (!row || row.querySelector('.cn-tab')) return;
      const before = row.querySelector('.tab-act') || null;
      CN_SCREENS.forEach(([k, name, short]) => {
        const b = document.createElement('button'); b.className = 'page-tab cn-tab'; b.dataset.sel = k; b.dataset.short = short;
        b.dataset.act = 'selectPanel'; b.dataset.arg = JSON.stringify([side, k]); b.textContent = name; b.title = `CN-235 ${name}`;
        row.insertBefore(b, before);
      });
    });
    try { if (typeof SIMPLE_SCREENS !== 'undefined') CN_SCREENS.forEach(([k, name]) => { if (!SIMPLE_SCREENS.some(x => x[0] === k)) SIMPLE_SCREENS.push([k, name]); }); } catch (e) { _swallow(e); }
    try {   // Cockpit 모드 팝아웃(15-heli3d.js) — 이름 · 가로세로 비율
      if (typeof CKPIT_POP !== 'undefined') CN_SCREENS.forEach(([k, name]) => { CKPIT_POP[k] = name; const sz = CNP_SIZE[CN_PAGE_OF[k]]; if (sz && typeof CKPIT_POP_AR !== 'undefined') CKPIT_POP_AR[k] = sz[0] / sz[1]; });
      if (typeof CKPIT_POP_AR !== 'undefined') CKPIT_POP_AR.pfd = 1000 / 700;
    } catch (e) { _swallow(e); }
    try { applyPanels(); } catch (e) { _swallow(e); }
  }
  // 보이는 CN 화면을 그 크기로 다시 그린다(1초에 다섯 번 · 누르면 곧바로)
  function cnScreensDraw(now) {
    if (!CN_ON) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    document.querySelectorAll('.cnp-wrap:not(.page-hidden) > canvas.cnp-cv').forEach(c => {
      // 누르면 확대(59-tapzoom.js) — 커진 만큼 촘촘히
      if (!canvasFit(c, { min: 20, k: Math.min(4 / dpr, Math.max(1, +c.dataset.tzk || 1)) })) return;
      try { cnDrawTo(c, c.dataset.cnpPage); } catch (e) { _swallow(e); }
    });
  }
  if (CN_ON) setInterval(() => { try { cnScreensDraw(); } catch (e) { _swallow(e); } }, 200);
  // 그 화면을 보이게 — Cockpit 모드면 크게(팝아웃) · 아니면 PFD 가 아닌 창에
  function cnShow(k) {
    try {
      if (typeof ckpitWanted === 'function' && ckpitWanted() && typeof toggleConsolePop === 'function') { if (ckConPop !== k) toggleConsolePop(k); return; }
      const sides = panelSides(); if (sides.some(sd => panelGet(sd) === k)) return;
      const side = sides.find(sd => sd !== 'left' && panelGet(sd) !== 'pfd') || sides.find(sd => panelGet(sd) !== 'pfd') || 'right';
      selectPanel(side, k);
    } catch (e) { _swallow(e); }
  }
  Object.assign(self, { _cnPedShown, cnPedToggle, cnPedDraw, cnYokeHtml, cnYokeSvgCk, cnYkPopSvg, cnYokePress, CN_SCREENS, cnScreensDraw });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
