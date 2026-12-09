// 36c-kuhpanel.js — 흰수리(KUH-1CG) Cockpit Mode 계기판(사진 — 실기 Instrument Panel 배치)
//   15b-ckpit.js 조종석 그림(1600×900)에 흰수리일 때만 얹는다:
//   · 회색 계기판 앞면 · 위 차양 테 · 가운데 솟은 혹(ISI · EGPWS) — SVG(반투명 틀 · kuhPanelFace)
//   · MWP 둘(PFD 위 — WARN ◂PRESS TO RESET▸ CAUT │ REV PRESS TO REV) · ISI(통합 예비 계기 — 자세 · 속도 · 고도 · 방위) ·
//     EGPWS(지형 경고 화면 — 기수 위 지형 색 · 거리 · TERRAIN/PULL UP) · FCP 둘(PFD 아래 — IAS HDG VS ALT.A [ALT] CR.HT │ BARO UPLIM /
//     [ ] [NAVD CPL] [ ] [T-DOWN] [T.D.HOV] H.HT │ CRS DH) · 시계 둘 · PIP 판(USAGE · ALERTS · MAINT · STATUS · MAN VIB · EPAC — 어두운 회색 판 · 레몬 필라멘트 글자) ·
//     점화(IGNITION) 스위치 — 캔버스(또렷하게 · kuhPanelDraw 가 1초에 열 번)
//   누름: MWP WARN · CAUT = 승인(casAckAll) · REV = 대체 모드(mfdRevPress) · FCP 노브 = 왼쪽 ‹ · 오른쪽 › · 가운데 누름(휠로도 돌린다) ·
//         FCP 버튼 = 그 모드 · FCP 빈 자리 = PFD 팝아웃(FCP SIMPLE) · EGPWS = 거리 2/5/10/20 NM · 점화 스위치 = 위쪽 ON · 아래쪽 OFF(상부 패널 토글처럼)
// ── 자리(그림 좌표 1600×900 — 15b CKPIT_SCR 의 흰수리 화면 넷이 y 528 에 있다) ──
const KP_ITEMS = {
  mwpL:  { x: 250, y: 481, w: 200, h: 30 },
  mwpR:  { x: 1150, y: 481, w: 200, h: 30 },
  isi:   { x: 702, y: 420, w: 84, h: 86 },
  egpws: { x: 814, y: 420, w: 84, h: 86 },
  fcpL:  { x: 222, y: 710, w: 256, h: 72 },
  fcpR:  { x: 1122, y: 710, w: 256, h: 72 },
  clkL:  { x: 497, y: 712, w: 66, h: 66 },
  clkR:  { x: 1037, y: 712, w: 66, h: 66 },
  pip:   { x: 588, y: 714, w: 170, h: 62 },
  ign:   { x: 908, y: 714, w: 44, h: 62 },
};
const KP_TITLE = { mwpL: 'MWP — WARN · CAUT 누르면 승인 · REV 누르면 대체 모드', isi: 'ISI — 통합 예비 계기(자세 · 속도 · 고도 · 방위)',
  egpws: 'EGPWS — 지형 경고 화면 · 눌러 거리 2/5/10/20 NM', fcpL: 'FCP — 노브 왼쪽 ‹ · 오른쪽 › · 가운데 누름(휠로 돌린다) · 빈 곳은 PFD 팝아웃',
  clkL: '시계', pip: 'PIP — USAGE · ALERTS · MAINT · STATUS · MAN VIB · EPAC', ign: 'IGNITION — 위쪽을 누르면 ON · 아래쪽을 누르면 OFF' };
KP_TITLE.mwpR = KP_TITLE.mwpL; KP_TITLE.fcpR = KP_TITLE.fcpL; KP_TITLE.clkR = KP_TITLE.clkL;
const KP_K = 4;                                   // 캔버스 화소 = 그림 좌표 × 4(작은 칸도 글자가 또렷하게)
const kp = { egRng: 5, ign: false };              // EGPWS 거리(NM) · 점화 스위치
const KP_EG_RNG = [2, 5, 10, 20];
// ── 계기판 앞면(SVG — 15b _ckpitSvg 가 화면 베젤보다 먼저 그린다) ──
//   회색 앞면 · 위 테(차양 끝) · 가운데 혹(ISI · EGPWS 자리) · 아래 둥근 끝 · 나사
function kuhPanelFace() {
  const top = 'M150 522 C150 494 172 476 210 476 L640 476 C664 476 674 468 686 448 C698 428 708 414 736 414 L864 414 C892 414 902 428 914 448 C926 468 936 476 960 476 L1390 476 C1428 476 1450 494 1450 522';
  const sc = (x, y) => `<circle cx="${x}" cy="${y}" r="3.2" fill="#6f7377" stroke="#3a3d40" stroke-width="1"/><path d="M${x - 2} ${y}H${x + 2}" stroke="#2a2c2f" stroke-width="1"/>`;
  return `<!-- 흰수리 계기판 앞면(사진 — 회색 판 · 차양 테 · 가운데 혹) -->
  <linearGradient id="kp-face" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#a3a7ab"/><stop offset=".5" stop-color="#8f9397"/><stop offset="1" stop-color="#7e8286"/></linearGradient>
  <path d="${top} L1450 762 Q1450 798 1412 798 L188 798 Q150 798 150 762 Z" fill="url(#kp-face)" stroke="#2a2c2f" stroke-width="2"/>
  <path d="${top}" fill="none" stroke="#1d1f22" stroke-width="13" stroke-linecap="round"/>
  <path d="${top}" fill="none" stroke="#4c5054" stroke-width="2" transform="translate(0 -5)"/>
  <path d="M150 704 H1450" stroke="#6b6f73" stroke-width="1.2" opacity=".7"/>
  ${[[170, 500], [1430, 500], [170, 780], [1430, 780], [800, 790], [690, 500], [910, 500]].map(([x, y]) => sc(x, y)).join('')}`;
}
// 캔버스 칸(15b _ckpitEl 이 화면 칸 뒤에 넣는다)
function kuhPanelHtml(pct) {
  return Object.entries(KP_ITEMS).map(([k, r]) =>
    `<canvas class="kp-cv" data-kp="${k}" title="${KP_TITLE[k] || ''}" style="position:absolute;display:block;pointer-events:auto;cursor:pointer;${pct(r.x, r.y, r.w, r.h)}"></canvas>`).join('');
}
// ── 그리기(15b ckpitDraw 가 1초에 열 번) ──
function kuhPanelDraw(el) {
  if (!el) return;
  if (!el._kpWheel) { el._kpWheel = true; el.addEventListener('wheel', _kpWheel, { passive: false }); }
  el.querySelectorAll('canvas.kp-cv').forEach(c => {
    const k = c.dataset.kp, r = KP_ITEMS[k];
    if (!r || !(c.clientWidth > 2)) return;
    const W = r.w * KP_K, H = r.h * KP_K;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const g = c.getContext('2d');
    g.setTransform(KP_K, 0, 0, KP_K, 0, 0); g.clearRect(0, 0, r.w, r.h);
    try {
      if (k.startsWith('mwp')) _kpMwp(g, r);
      else if (k === 'isi') _kpIsi(g, r);
      else if (k === 'egpws') _kpEgpws(g, r);
      else if (k.startsWith('fcp')) _kpFcp(g, r);
      else if (k.startsWith('clk')) _kpClock(g, r);
      else if (k === 'pip') _kpPip(g, r);
      else if (k === 'ign') _kpIgn(g, r);
    } catch (e) { _swallow(e); }
  });
}
const _kpT = (g, t, x, y, fs, col, a = 'center', b = 'bold') => { g.fillStyle = col; g.font = `${b} ${fs}px Arial, Helvetica, sans-serif`; g.textAlign = a; g.textBaseline = 'middle'; g.fillText(t, x, y); };
const _kpRR = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
const _kpScrew = (g, x, y, r = 3) => { g.fillStyle = '#8a8e92'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#3a3d40'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x - r * 0.6, y); g.lineTo(x + r * 0.6, y); g.stroke(); };
function _kpNight() { try { return (ovhdGet('display') || 'DAY') !== 'DAY'; } catch (e) { return false; } }
// ── MWP(주 경고 패널 — 사진: WARN ◂PRESS TO RESET▸ CAUT │ REV PRESS TO REV) ──
function kpMwpState() {
  const lt = lampTestOn, act = [...casAct.values()];
  let rev = false; try { rev = mfdRevPending() || pfdRevMode(); } catch (e) { _swallow(e); }
  return { warn: lt || casAckPending() === 'W' || act.some(m => m.lvl === 1 && !m.ack), caut: lt || act.some(m => m.lvl === 2 && !m.ack), rev: lt || rev };
}
const KP_MWP_LAMP = { WARN: [38, '#e01818', '#3a0000'], CAUT: [96, '#2a2a24', '#ffb000'], REV: [140, '#2a2a24', '#ffb000'] };
function _kpMwp(g, r) {
  const st = kpMwpState(), leg = _kpNight() ? '#38e038' : '#d4d7da';
  g.fillStyle = '#0c0d0e'; _kpRR(g, 0, 0, r.w, r.h, 2.5); g.fill();
  _kpScrew(g, 7, r.h / 2, 3.4); _kpScrew(g, r.w - 7, r.h / 2, 3.4);
  for (const [t, [x, bg, fg]] of Object.entries(KP_MWP_LAMP)) {
    const on = t === 'WARN' ? st.warn : t === 'CAUT' ? st.caut : st.rev;
    g.fillStyle = '#7c8084'; g.fillRect(x - 1.5, 3.5, 25, 23);                       // 회색 테(사진)
    g.fillStyle = on ? bg : '#3b3e41'; g.fillRect(x, 5, 22, 20);
    if (on && t === 'WARN') { g.shadowColor = '#ff3020'; g.shadowBlur = 6; g.fillRect(x, 5, 22, 20); g.shadowBlur = 0; }
    _kpT(g, t, x + 11, 15.5, 5.6, on ? fg : '#55584f');                             // 꺼지면 희미한 새김 글자
  }
  // ◂ PRESS TO RESET ▸ — WARN 과 CAUT 사이 · │ 가름 · PRESS TO REV
  [['PRESS', 10.5], ['TO', 15], ['RESET', 19.5]].forEach(([t, y]) => _kpT(g, t, 77, y, 3.6, leg));
  g.fillStyle = leg; [[64, 1], [90, -1]].forEach(([x, s]) => { g.beginPath(); g.moveTo(x - s * 1.6, 15); g.lineTo(x + s * 1.4, 13); g.lineTo(x + s * 1.4, 17); g.closePath(); g.fill(); });
  g.strokeStyle = leg; g.lineWidth = 1; g.beginPath(); g.moveTo(128, 4); g.lineTo(128, 26); g.stroke();
  [['PRESS', 10.5], ['TO', 15], ['REV', 19.5]].forEach(([t, y]) => _kpT(g, t, 178, y, 3.6, leg));
}
// ── ISI(통합 예비 계기 — 사진: 네모 베젤 · 양옆 키 · 아래 노브 · 자세 화면) ──
function _kpIsi(g, r) {
  g.fillStyle = '#121315'; _kpRR(g, 0, 0, r.w, r.h, 5); g.fill();
  g.strokeStyle = '#2c2f33'; g.lineWidth = 1.2; _kpRR(g, 1, 1, r.w - 2, r.h - 2, 4.5); g.stroke();
  [[5, 5], [r.w - 5, 5], [5, r.h - 5], [r.w - 5, r.h - 5]].forEach(([x, y]) => _kpScrew(g, x, y, 2.4));
  for (let i = 0; i < 5; i++) { g.fillStyle = '#4d5156'; g.fillRect(4.5, 12 + i * 11, 6, 8); g.fillRect(r.w - 10.5, 12 + i * 11, 6, 8); }
  const sx = 13, sy = 8, sw = r.w - 26, sh = 62;
  g.save(); g.beginPath(); g.rect(sx, sy, sw, sh); g.clip();
  const pit = Number(S.pit) || 0, bnk = Number(S.bnk) || 0, cx = sx + sw / 2, cy = sy + sh / 2 + 3, pp = 1.1;
  g.save(); g.translate(cx, cy); g.rotate(-bnk * D2R); g.translate(0, pit * pp);
  g.fillStyle = '#2f86d8'; g.fillRect(-90, -120, 180, 120); g.fillStyle = '#8a5a2e'; g.fillRect(-90, 0, 180, 120);
  g.strokeStyle = '#fff'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-90, 0); g.lineTo(90, 0); g.stroke();
  g.lineWidth = 0.5; for (let p = -20; p <= 20; p += 10) { if (!p) continue; const y = -p * pp, w = 6; g.beginPath(); g.moveTo(-w, y); g.lineTo(w, y); g.stroke(); }
  g.restore();
  // 롤 눈금(위) · 기준 날개
  g.strokeStyle = '#fff'; g.lineWidth = 0.6; g.beginPath(); g.arc(cx, cy, 22, -Math.PI * 0.78, -Math.PI * 0.22); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(cx, cy - 22); g.lineTo(cx - 2, cy - 25.5); g.lineTo(cx + 2, cy - 25.5); g.closePath(); g.fill();
  g.strokeStyle = '#ffd23a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx - 13, cy); g.lineTo(cx - 5, cy); g.lineTo(cx - 3, cy + 2.5); g.moveTo(cx + 13, cy); g.lineTo(cx + 5, cy); g.lineTo(cx + 3, cy + 2.5); g.stroke();
  g.fillStyle = '#ffd23a'; g.fillRect(cx - 1, cy - 1, 2, 2);
  // 위 띠(기압) · 속도(왼쪽) · 고도(오른쪽) · 방위(아래)
  g.fillStyle = '#000'; g.fillRect(sx, sy, sw, 7);
  let q = 1013; try { q = Math.round(Number.isFinite(window._qnhHpa) ? window._qnhHpa : 1013); } catch (e) { _swallow(e); }
  _kpT(g, 'STBY', sx + 2, sy + 3.6, 3.6, '#9aa0a6', 'left'); _kpT(g, q + ' hPa', sx + sw - 2, sy + 3.6, 3.6, '#38e0ff', 'right');
  const box = (x, t, a) => { g.fillStyle = 'rgba(0,0,0,.8)'; g.fillRect(x, cy - 4.5, 15, 9); g.strokeStyle = '#fff'; g.lineWidth = 0.5; g.strokeRect(x, cy - 4.5, 15, 9); _kpT(g, t, a === 'left' ? x + 1 : x + 14, cy + 0.3, 4.6, '#fff', a); };
  box(sx, String(Math.max(0, Math.round(Number(S.spd) || 0))), 'left');
  box(sx + sw - 15, String(Math.round((Number(S.alt) || 0) / 10) * 10), 'right');
  let hdg = Number(S.hdg) || 0; try { hdg = toMag(hdg); } catch (e) { _swallow(e); }
  g.fillStyle = '#000'; g.fillRect(cx - 9, sy + sh - 8, 18, 8);
  _kpT(g, String(((Math.round(hdg) % 360) + 360) % 360).padStart(3, '0'), cx, sy + sh - 3.8, 4.6, '#fff');
  g.restore();
  // 아래 단추 · 노브
  g.fillStyle = '#3c4045'; g.fillRect(14, 74, 10, 6); g.fillRect(28, 74, 10, 6); g.fillRect(r.w - 24, 74, 10, 6);
  g.fillStyle = '#5a5e63'; g.beginPath(); g.arc(r.w / 2 + 6, 77, 4.6, 0, 7); g.fill(); g.strokeStyle = '#202225'; g.lineWidth = 0.8; g.stroke();
}
// ── EGPWS(지형 경고 화면 — 사진: 모서리 깎은 베젤 · 양옆 키 · 아래 노브 · 지형 지도) ──
let _kpEgTer = { t: 0, key: '', cells: [] };
function _kpEgCells(rng) {
  const lat0 = Number(S.lat), lon0 = Number(S.lon), hdg = Number(S.hdg) || 0, alt = Number(S.alt) || 0;
  if (!Number.isFinite(lat0) || !Number.isFinite(lon0)) return [];
  const now = performance.now(), key = `${rng}|${Math.round(hdg / 4)}|${lat0.toFixed(3)}|${lon0.toFixed(3)}|${Math.round(alt / 100)}`;
  if (now - _kpEgTer.t < (key === _kpEgTer.key ? 1500 : 500)) return _kpEgTer.cells;
  const N = 26, cells = [], cosL = Math.cos(lat0 * D2R), h = hdg * D2R, ch = Math.cos(h), sh = Math.sin(h);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const ux = (i + 0.5) / N * 2 - 1, uy = (j + 0.5) / N;                    // 가로 −1 ~ 1 · 세로 0(위 끝) ~ 1(기체 자리 아래)
    const ex = ux * rng, ny = (1 - uy) * rng * 1.15 - rng * 0.15;             // 기수 축 NM(기체는 아래쪽 1/7 자리)
    const eN = ny * ch - ex * sh, eE = ny * sh + ex * ch;
    let t = null; try { t = terrainFtAt(lat0 + eN / 60, lon0 + eE / (60 * cosL)); } catch (e) { t = null; }
    if (t == null) { cells.push(-2); continue; }
    if (t < 30) { cells.push(-1); continue; }                                   // 바다
    cells.push(t > alt + 1000 ? 3 : t > alt - 250 ? 2 : t > alt - 2000 ? 1 : 0); // 적 · 황 · 진녹 · 옅은 녹(TAWS 색)
  }
  _kpEgTer = { t: now, key, cells };
  return cells;
}
function kpEgpwsAlert() {
  let inh = false; try { inh = inhibTaws; } catch (e) { _swallow(e); }
  if (inh) return 'INHB';
  const ta = document.getElementById('terrain-alert');
  if (!ta || !ta.classList.contains('on')) return '';
  return (Number(S.vs) || 0) < -500 ? 'PULL UP' : 'TERRAIN';
}
function _kpEgpws(g, r) {
  const c = 9;                                                                     // 깎은 모서리
  g.fillStyle = '#1a1c1e'; g.beginPath(); g.moveTo(c, 0); g.lineTo(r.w - c, 0); g.lineTo(r.w, c); g.lineTo(r.w, r.h - c); g.lineTo(r.w - c, r.h); g.lineTo(c, r.h); g.lineTo(0, r.h - c); g.lineTo(0, c); g.closePath(); g.fill();
  g.strokeStyle = '#3a3d41'; g.lineWidth = 1.2; g.stroke();
  for (let i = 0; i < 4; i++) { g.fillStyle = '#4a4e53'; g.fillRect(2.5, 16 + i * 13, 5, 9); g.fillRect(r.w - 7.5, 16 + i * 13, 5, 9); }
  const sx = 10, sy = 8, sw = r.w - 20, sh = 64;
  g.save(); g.beginPath(); g.rect(sx, sy, sw, sh); g.clip();
  g.fillStyle = '#04101e'; g.fillRect(sx, sy, sw, sh);
  const N = 26, cells = _kpEgCells(kp.egRng), cw = sw / N, chh = sh / N;
  const COL = { 0: '#1f6b2c', 1: '#2fb84a', 2: '#e8d23a', 3: '#e83a3a', '-1': '#0b2340', '-2': '#101214' };
  cells.forEach((v, n) => { g.fillStyle = COL[v]; g.fillRect(sx + (n % N) * cw, sy + Math.floor(n / N) * chh, cw + 0.3, chh + 0.3); });
  // 기체(아래쪽) · 거리 고리(점선) · 위 띠
  const ox = sx + sw / 2, oy = sy + sh * (1 - 0.15 / 1.15);
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 0.5; g.setLineDash([1.5, 1.5]);
  g.beginPath(); g.arc(ox, oy, (sh / 1.15) * 0.5, Math.PI, 0); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(ox, oy - 4); g.lineTo(ox - 2.6, oy + 2.4); g.lineTo(ox + 2.6, oy + 2.4); g.closePath(); g.fill();
  g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(sx, sy, sw, 7);
  _kpT(g, 'TERR', sx + 2, sy + 3.6, 3.8, '#fff', 'left'); _kpT(g, kp.egRng + ' NM', sx + sw - 2, sy + 3.6, 3.8, '#fff', 'right');
  const a = kpEgpwsAlert();
  if (a) {
    const red = a === 'PULL UP', col = a === 'INHB' ? '#ffb000' : red ? '#ff2a20' : '#ffb000';
    if (a === 'INHB' || lampBlink(700)) { g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(sx + 4, sy + sh / 2 - 6, sw - 8, 11); _kpT(g, a === 'INHB' ? 'TERR INHB' : a, ox, sy + sh / 2, 5.6, col); }
  }
  g.restore();
  g.fillStyle = '#3c4045'; g.fillRect(28, 75, 11, 5); g.fillRect(48, 75, 11, 5);
  g.fillStyle = '#26282b'; g.beginPath(); g.arc(15, 76, 5.5, 0, 7); g.fill(); g.strokeStyle = '#55595e'; g.lineWidth = 0.8; g.stroke();
}
// ── FCP(AFCS 조작 패널 — 07b FCP SIMPLE 과 같은 노브 · 버튼 · 같은 함수) ──
const KP_FCP_COL = [18, 48, 78, 108, 138, 168], KP_FCP_DIV = 189, KP_FCP_R = [210, 238];
const KP_FCP = [
  ...['ias', 'hdg', 'vs', 'alta', 'alt', 'crht'].map((k, i) => ({ k, x: KP_FCP_COL[i], y: 25 })),
  ...['b1', 'navd', 'b2', 'tdown', 'tdh', 'hht'].map((k, i) => ({ k, x: KP_FCP_COL[i], y: 55 })),
  { k: 'baro', x: KP_FCP_R[0], y: 25 }, { k: 'uplim', x: KP_FCP_R[1], y: 25 }, { k: 'crs', x: KP_FCP_R[0], y: 55 }, { k: 'dh', x: KP_FCP_R[1], y: 55 },
];
function kpFcpOn(k) {
  const g = f => { try { return !!f(); } catch (e) { return false; } };
  switch (k) {
    case 'ias': return g(() => iasModeOn());
    case 'hdg': return g(() => hdgSelOn);
    case 'vs': return g(() => vsModeOn);
    case 'alta': return g(() => altArmed);
    case 'alt': return g(() => altHoldOn);
    case 'crht': return g(() => crhtOn);
    case 'navd': return g(() => navApOn);
    case 'tdh': return g(() => tdOn);
    case 'uplim': return g(() => altLim.up.v > 0);
    case 'dh': return g(() => altLim.dh.v > 0);
    default: return false;
  }
}
function _kpFcp(g, r) {
  g.fillStyle = '#0b0c0d'; _kpRR(g, 0, 0, r.w, r.h, 4); g.fill();
  g.strokeStyle = '#5c6064'; g.lineWidth = 1.4; _kpRR(g, 0.7, 0.7, r.w - 1.4, r.h - 1.4, 4); g.stroke();
  [[5, 5], [r.w - 5, 5], [5, r.h - 5], [r.w - 5, r.h - 5]].forEach(([x, y]) => _kpScrew(g, x, y, 2.6));
  g.strokeStyle = '#8a8e92'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(KP_FCP_DIV, 8); g.lineTo(KP_FCP_DIV, r.h - 8); g.stroke();
  const night = _kpNight(), lab = night ? '#38e038' : '#e8ebee';
  for (const it of KP_FCP) {
    const kn = FCPS_KNOBS[it.k], bt = FCPS_BTNS[it.k], on = kpFcpOn(it.k);
    if (kn) {
      _kpT(g, kn.lbl, it.x, it.y - 13.5, 4.6, lab);
      const rr = it.k === 'hht' ? 4.5 : 7.5;
      g.fillStyle = '#26292c'; g.beginPath(); g.arc(it.x, it.y, rr + 2, 0, 7); g.fill();
      g.strokeStyle = on ? '#38ff5a' : '#6b6f73'; g.lineWidth = on ? 1.6 : 1; g.stroke();
      const gr = g.createRadialGradient(it.x - rr * 0.3, it.y - rr * 0.3, 1, it.x, it.y, rr);
      gr.addColorStop(0, '#9fa3a7'); gr.addColorStop(1, '#55595d');
      g.fillStyle = gr; g.beginPath(); g.arc(it.x, it.y, rr, 0, 7); g.fill();
    } else if (bt) {
      if (bt.lbl) _kpT(g, bt.lbl, it.x, it.y - 13.5, bt.lbl.length > 6 ? 3.8 : 4.6, lab);
      if (bt.framed) { g.strokeStyle = '#8a8e92'; g.lineWidth = 0.8; g.strokeRect(it.x - 11, it.y - 9.5, 22, 19); }
      g.fillStyle = '#1b1d20'; g.fillRect(it.x - 8, it.y - 6, 16, 12);
      g.strokeStyle = on ? '#38ff5a' : '#4c5054'; g.lineWidth = on ? 1.4 : 0.9; g.strokeRect(it.x - 8, it.y - 6, 16, 12);
      if (on) { g.fillStyle = '#38ff5a'; g.fillRect(it.x - 5, it.y + 2.5, 10, 1.6); }   // 걸리면 녹색 띠
    }
  }
}
function kpFcpKnob(k, part) {
  const d = FCPS_KNOBS[k]; if (!d) return;
  if (part === 'push') { if (d.push) { const f = window[d.push[0]]; if (typeof f === 'function') f(d.push[1]); } }
  else if (d.rot) { const s = part === 'dn' ? -d.rot[1] : d.rot[1]; if (d.rot[0] === 'baro') fcpsBaro(s); else applyDelta(d.rot[0], s); }
  try { fcpsSync(); } catch (e) { _swallow(e); }
}
function kpFcpBtn(k) { const b = FCPS_BTNS[k]; if (!b || !b.act) return; const f = window[b.act]; if (typeof f === 'function') f(); try { fcpsSync(); } catch (e) { _swallow(e); } }
// ── 시계(사진 — 네모 베젤 · 둥근 판) ──
function _kpClock(g, r) {
  g.fillStyle = '#141517'; _kpRR(g, 0, 0, r.w, r.h, 6); g.fill();
  [[5, 5], [r.w - 5, 5], [5, r.h - 5], [r.w - 5, r.h - 5]].forEach(([x, y]) => _kpScrew(g, x, y, 2.2));
  b206Clock(g, r.w / 2, r.h / 2, r.w * 0.43);
}
// ── PIP 판(사진 — 왼쪽 키 · 오른쪽 글자 창 USAGE ALERTS / MAINT STATUS / MAN VIB EPAC) ──
//   판 · 키는 다른 계기처럼 어두운 회색 · 창 안 글자는 밝은 레몬색 필라멘트(빛 번짐 + 흰 심지)
const KP_PIP_COL = '#fff36b';                       // 글자 — 밝은 레몬(검사가 읽는다)
function _kpPip(g, r) {
  g.fillStyle = '#2a2d30'; _kpRR(g, 0, 0, r.w, r.h, 3); g.fill(); g.strokeStyle = '#46494d'; g.lineWidth = 1; g.stroke();
  _kpScrew(g, 5, 10, 2.4); _kpScrew(g, 5, r.h - 10, 2.4); _kpScrew(g, r.w - 5, 10, 2.4); _kpScrew(g, r.w - 5, r.h - 10, 2.4);
  const key = (x, y, t) => { g.fillStyle = '#3c4044'; g.fillRect(x, y, 9, 8); g.strokeStyle = '#17191b'; g.lineWidth = 0.6; g.strokeRect(x, y, 9, 8); if (t) _kpT(g, t, x + 4.5, y + 4.2, 4.4, '#d4d7da'); };
  key(14, 6); key(26, 6); key(38, 6); key(14, 18); key(38, 18);
  key(14, 34); key(26, 34, '▲'); key(38, 34); key(14, 46, '◀'); key(26, 46, '▼'); key(38, 46, '▶');
  g.fillStyle = '#08090a'; g.fillRect(54, 5, r.w - 64, r.h - 10);
  const rows = [['USAGE', 'ALERTS'], ['MAINT', 'STATUS'], ['MAN VIB', 'EPAC'], ['', '']];
  const rh = (r.h - 14) / 4, cw = (r.w - 70) / 2, px = g.getTransform().a || 1;
  g.fillStyle = '#121314';
  rows.forEach((_, i) => { const y = 7 + i * rh; g.fillRect(56, y, cw, rh - 2); g.fillRect(58 + cw, y, cw, rh - 2); });
  const lit = (t, x, y) => {                          // 필라멘트 — 레몬 빛 번짐 위에 엷은 흰 심지
    g.save(); g.shadowColor = 'rgba(255,236,80,0.9)'; g.shadowBlur = 2.4 * px;
    _kpT(g, t, x, y, 6, KP_PIP_COL); g.shadowBlur = 0.8 * px; _kpT(g, t, x, y, 6, KP_PIP_COL); g.restore();
    g.save(); g.globalAlpha = 0.35; _kpT(g, t, x, y, 6, '#fffde8'); g.restore();
  };
  rows.forEach(([a, b], i) => {
    const y = 7 + i * rh + rh / 2 - 1.5;
    if (a) lit(a, 56 + cw / 2, y);
    if (b) lit(b, 58 + cw * 1.5, y);
  });
}
// ── 점화(IGNITION) 스위치 — 상부 패널 토글과 같은 꼴(둥근 베젤 · 위아래로 젖히는 레버 · 위 ON / 아래 OFF) · 진한 회색 ──
const KP_IGN_C = { x: 22, y: 31, r: 8.5 };            // 베젤 가운데(칸 좌표) — 위쪽을 누르면 ON · 아래쪽은 OFF
function _kpIgn(g, r) {
  const { x: cx, y: cy, r: br } = KP_IGN_C;
  g.fillStyle = '#2a2d30'; _kpRR(g, 1, 1, r.w - 2, r.h - 2, 3); g.fill(); g.strokeStyle = '#46494d'; g.lineWidth = 1; g.stroke();
  _kpT(g, 'IGNITION', cx, 6, 4.8, '#e8ebee');
  _kpT(g, 'ON', cx, 14, 4.8, '#e8ebee'); _kpT(g, 'OFF', cx, r.h - 7, 4.8, '#e8ebee');
  const bz = g.createRadialGradient(cx, cy, 0, cx, cy, br);
  bz.addColorStop(0.3, '#6a6d70'); bz.addColorStop(0.7, '#2a2c2e');
  g.fillStyle = '#0e0f10'; g.beginPath(); g.arc(cx, cy, br + 1.2, 0, 7); g.fill();
  g.fillStyle = bz; g.beginPath(); g.arc(cx, cy, br, 0, 7); g.fill();
  const lw = 6.4, ll = 13.5, y0 = kp.ign ? cy + 1.4 - ll : cy - 1.4;   // 레버 — 위(ON)로 · 아래(OFF)로 젖힌다
  const lg = g.createLinearGradient(cx - lw / 2, 0, cx + lw / 2, 0);
  lg.addColorStop(0, '#2b2e31'); lg.addColorStop(0.45, '#6c7075'); lg.addColorStop(1, '#303336');
  g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 1.5 * (g.getTransform().a || 1); g.shadowOffsetY = kp.ign ? 0.8 : 1.2;
  g.fillStyle = lg; _kpRR(g, cx - lw / 2, y0, lw, ll, lw / 2); g.fill(); g.restore();
  g.strokeStyle = '#17191b'; g.lineWidth = 0.5; _kpRR(g, cx - lw / 2, y0, lw, ll, lw / 2); g.stroke();
}
function kpIgnSet(on) {                            // 위로 젖히면 ON · 아래로 젖히면 OFF(같은 쪽이면 그대로)
  on = !!on; if (kp.ign === on) return;
  kp.ign = on;
  try { uiToast(`IGNITION ${on ? 'ON — 연속 점화(엔진 재점화 대비)' : 'OFF'}`, on ? 'ok' : '', 1800); } catch (e) { _swallow(e); }
  try { fdrNote('IGNITION ' + (on ? 'ON' : 'OFF')); } catch (e) { _swallow(e); }
}
// ── 누름 · 휠 ──
function _kpXY(ev) {
  const c = ev.target; if (!c || c.tagName !== 'CANVAS' || !c.classList.contains('kp-cv')) return null;
  const k = c.dataset.kp, r = KP_ITEMS[k], b = c.getBoundingClientRect(); if (!r || !(b.width > 0)) return null;
  return { k, r, x: (ev.clientX - b.left) * r.w / b.width, y: (ev.clientY - b.top) * r.h / b.height };
}
function kpHit(ev) {
  const p = _kpXY(ev); if (!p) return null;
  const { k, x, y } = p;
  if (k.startsWith('mwp')) {
    for (const [t, [lx]] of Object.entries(KP_MWP_LAMP)) if (x >= lx - 3 && x <= lx + 25 && y >= 2 && y <= 28) return { a: t === 'REV' ? 'rev' : 'ack' };
    return { a: 'none' };
  }
  if (k.startsWith('fcp')) {
    for (const it of KP_FCP) {
      if (Math.abs(x - it.x) > 13 || Math.abs(y - it.y) > 11) continue;
      if (FCPS_BTNS[it.k]) return { a: 'btn', k: it.k };
      const dx = x - it.x;
      return { a: 'knob', k: it.k, part: dx < -3.5 ? 'dn' : dx > 3.5 ? 'up' : 'push' };
    }
    return { a: 'pfd' };
  }
  if (k === 'egpws') return { a: 'egrng' };
  if (k === 'ign') return { a: 'ign', on: y < KP_IGN_C.y };
  if (k === 'pip') return { a: 'pip' };
  return { a: 'none' };
}
function kpAct(h) {
  switch (h.a) {
    case 'ack': casAckAll('MWP'); break;
    case 'rev': mfdRevPress(); break;
    case 'btn': kpFcpBtn(h.k); break;
    case 'knob': kpFcpKnob(h.k, h.part); break;
    case 'pfd': toggleConsolePop('pfd'); break;
    case 'egrng': kp.egRng = KP_EG_RNG[(KP_EG_RNG.indexOf(kp.egRng) + 1) % KP_EG_RNG.length]; _kpEgTer.t = 0; break;
    case 'ign': kpIgnSet(h.on); break;
    case 'pip': uiToast('PIP — 지상 정비용(USAGE · ALERTS · MAINT · STATUS · MAN VIB · EPAC)', '', 2200); break;
    default: break;
  }
  try { ckpitDraw(); } catch (e) { _swallow(e); }
}
panelHitReg(kpHit, kpAct);
function _kpWheel(ev) {
  const p = _kpXY(ev); if (!p || !p.k.startsWith('fcp')) return;
  const it = KP_FCP.find(o => FCPS_KNOBS[o.k] && Math.abs(p.x - o.x) <= 13 && Math.abs(p.y - o.y) <= 11);
  if (!it) return;
  ev.preventDefault(); ev.stopPropagation();
  kpFcpKnob(it.k, ev.deltaY < 0 ? 'up' : 'dn');
  try { ckpitDraw(); } catch (e) { _swallow(e); }
}
