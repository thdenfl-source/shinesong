// 36c-kuhpanel.js — 흰수리(KUH-1CG) Cockpit Mode 계기판(사진 — 실기 Instrument Panel 배치)
//   15b-ckpit.js 조종석 그림(1600×900)에 흰수리일 때만 얹는다:
//   · 회색 계기판 앞면 · 위 차양 테 · 가운데 솟은 혹(ISI · EGPWS) — SVG(반투명 틀 · kuhPanelFace)
//   · MWP 둘(PFD 위 — WARN ◂PRESS TO RESET▸ CAUT │ REV PRESS TO REV) · ISI(통합 예비 계기 — 자세 · 속도 · 고도 · 방위) ·
//     EGPWS(지형 경고 화면 — 기수 위 지형 색 · 거리 · TERRAIN/PULL UP) · FCP 둘(PFD 아래 — IAS HDG VS ALT.A [ALT] CR.HT │ BARO UPLIM /
//     [ ] [NAVD CPL] [ ] [T-DOWN] [T.D.HOV] H.HT │ CRS DH) · 시계 둘 · PIP(감지데이터 시현장치 — 36d-kuhpip.js) ·
//     점화(IGNITION) 스위치 — 캔버스(또렷하게 · kuhPanelDraw 가 1초에 열 번)
//   누름: MWP WARN · CAUT = 승인(casAckAll) · REV = 대체 모드(mfdRevPress) · FCP 노브 = 왼쪽 ‹ · 오른쪽 › · 가운데 누름(휠로도 돌린다) ·
//         FCP 버튼 = 그 모드 · FCP 빈 자리 = PFD 팝아웃(FCP SIMPLE) · PIP 키 11개(36d-kuhpip.js kpPipKey) ·
//         점화 스위치 = 위쪽 ON · 아래쪽 OFF(상부 패널 토글처럼) ·
//         PIP 화면 · 시계 · ISI · EGPWS = 조종석 팝아웃(크게 — 팝아웃 안에서도 PIP 키 · EGPWS 거리 2/5/10/20 NM · 휠로도)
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
  pip:   { x: 590, y: 712, w: 165, h: 66 },
  ign:   { x: 908, y: 714, w: 44, h: 62 },
};
const KP_TITLE = { mwpL: 'MWP — WARN · CAUT 누르면 승인 · REV 누르면 대체 모드', isi: 'ISI — 통합 예비 계기(자세 · 속도 · 고도 · 방위) · 눌러 크게(팝아웃)',
  egpws: 'EGPWS — 기체 중심 지형 경고(TAWS — 내 고도 100ft 안 빨강 · 1,000ft 안 노랑 · 전방 10NM TERRAIN / PULL UP) · 눌러 크게(팝아웃 — 누르면 거리 2/5/10/20 NM) · 휠로 거리', fcpL: 'FCP — 노브 왼쪽 ‹ · 오른쪽 › · 가운데 누름(휠로 돌린다) · 빈 곳은 PFD 팝아웃',
  clkL: '시계 — 눌러 크게(팝아웃)', pip: 'PIP(감지데이터 시현장치) — ▲▼◀▶ 커서 · ENT 고름 · CLR 뒤로 · PAGE UP/DN 쪽 · BRT/DIM 밝기 · EVN 이벤트 저장 · 화면을 누르면 크게(팝아웃)', ign: 'IGNITION — 위쪽을 누르면 ON · 아래쪽을 누르면 OFF' };
KP_TITLE.mwpR = KP_TITLE.mwpL; KP_TITLE.fcpR = KP_TITLE.fcpL; KP_TITLE.clkR = KP_TITLE.clkL;
const KP_K = 4;                                   // 캔버스 화소 = 그림 좌표 × 4 이상(작은 칸도 글자가 또렷하게 · 팝아웃은 보이는 크기 × 화면 배율)
const kp = { egRng: 5, ign: false };              // EGPWS 거리(NM) · 점화 스위치
const KP_EG_RNG = [2, 5, 10, 20];
// ── 계기판 앞면(SVG — 15b _ckpitSvg 가 화면 베젤보다 먼저 그린다) ──
//   회색 앞면(PFD · MFD 자리도 아래 띠 — FCP · 시계 · PIP 줄과 같은 색 · 사용자 요청) · 위 테(차양 끝) · 가운데 혹(ISI · EGPWS 자리) · 아래 둥근 끝 · 나사
function kuhPanelFace() {
  const top = 'M150 522 C150 494 172 476 210 476 L640 476 C664 476 674 468 686 448 C698 428 708 414 736 414 L864 414 C892 414 902 428 914 448 C926 468 936 476 960 476 L1390 476 C1428 476 1450 494 1450 522';
  const sc = (x, y) => `<circle cx="${x}" cy="${y}" r="3.2" fill="#6f7377" stroke="#3a3d40" stroke-width="1"/><path d="M${x - 2} ${y}H${x + 2}" stroke="#2a2c2f" stroke-width="1"/>`;
  return `<!-- 흰수리 계기판 앞면(사진 — 회색 판 · 차양 테 · 가운데 혹) -->
  <linearGradient id="kp-face" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#83878b"/><stop offset="1" stop-color="#7e8286"/></linearGradient>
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
  el.querySelectorAll('canvas.kp-cv').forEach(_kpDrawCv);
  const pc = document.getElementById('kp-pop-cv');                // 조종석 팝아웃(3D 화면 위 층 — #sim-ckpit 밖)
  if (pc && !el.contains(pc)) _kpDrawCv(pc);
}
function _kpDrawCv(c) {
  const k = c.dataset.kp, r = KP_ITEMS[k];
  if (!r || !(c.clientWidth > 2)) return;
  const K = clamp(Math.ceil(c.clientWidth * (window.devicePixelRatio || 1) / r.w), KP_K, 16);
  const W = r.w * K, H = r.h * K;
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  if (k === 'pip') { const sig = kpPipSig(); if (c._kpSig === sig && c._kpW === W) return; c._kpSig = sig; c._kpW = W; }   // PIP 화면 글이 그대로면 두기
  const g = c.getContext('2d');
  g.setTransform(K, 0, 0, K, 0, 0); g.clearRect(0, 0, r.w, r.h);
  try {
    if (k.startsWith('mwp')) _kpMwp(g, r, k);
    else if (k === 'isi') _kpIsi(g, r);
    else if (k === 'egpws') _kpEgpws(g, r);
    else if (k.startsWith('fcp')) _kpFcp(g, r);
    else if (k.startsWith('clk')) _kpClock(g, r);
    else if (k === 'pip') _kpPip(g, r);
    else if (k === 'ign') _kpIgn(g, r);
  } catch (e) { _swallow(e); }
}
// ── 조종석 팝아웃(Cockpit Mode 에서만 — 15b CKPIT_POP · PC · 창 모드에는 창을 따로 두지 않는다) ──
//   PIP 화면 · 시계 · ISI · EGPWS 를 누르면 3D 화면에 크게 — 팝아웃 칸도 canvas.kp-cv[data-kp] 하나(#kp-pop-cv)라
//   그림(_kpDrawCv) · 누름(kpHit) · 휠(_kpWheel)을 작은 칸과 함께 쓴다. 팝아웃 안: PIP 키 · EGPWS 누름 = 거리 바꿈.
const KP_POP = { pip: 'PIP', clkL: 'CLOCK — 부조종사석', clkR: 'CLOCK — 기장석', isi: 'ISI', egpws: 'EGPWS' };
const KP_POP_TIP = { pip: KP_TITLE.pip.replace(/ · 화면을 누르면.*$/, ''), egpws: 'EGPWS — 누르면 거리 2/5/10/20 NM · 휠로도' };
try { for (const k in KP_POP) { CKPIT_POP['kp_' + k] = KP_POP[k]; CKPIT_POP_AR['kp_' + k] = KP_ITEMS[k].w / KP_ITEMS[k].h; } } catch (e) { _swallow(e); }
// 15b _ckPopSync 가 팝아웃을 켜고 끌 때(pop: 띄운 화면 · 꺼지면 null) — 우리 것이면 칸을 두고 아니면 치운다
function _kpPopSync(pop, host) {
  const k = typeof pop === 'string' && pop.startsWith('kp_') ? pop.slice(3) : null;
  let c = document.getElementById('kp-pop-cv');
  if (!k || !KP_ITEMS[k] || !host) { if (c) c.remove(); return; }
  if (!c) {
    c = document.createElement('canvas'); c.id = 'kp-pop-cv'; c.className = 'kp-cv';
    c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;cursor:pointer';
    c.addEventListener('wheel', _kpWheel, { passive: false });
  }
  if (c.dataset.kp !== k) { c.dataset.kp = k; c.title = KP_POP_TIP[k] || KP_POP[k]; c._kpSig = null; }
  if (c.parentElement !== host) host.appendChild(c);
  _kpDrawCv(c);
}
appHook('ckPop', _kpPopSync);
function kpEgRngStep(d, wrap = false) {            // EGPWS 거리 한 칸(d +1 넓게 · −1 좁게 · 누름은 끝에서 처음으로 · 휠은 끝에서 멈춤)
  const i = KP_EG_RNG.indexOf(kp.egRng), n = KP_EG_RNG.length;
  kp.egRng = KP_EG_RNG[d > 0 ? (wrap ? (i + 1) % n : Math.min(n - 1, i + 1)) : Math.max(0, i - 1)]; _kpEgTer.t = 0;
}
const _kpT = (g, t, x, y, fs, col, a = 'center', b = 'bold') => { g.fillStyle = col; g.font = `${b} ${fs}px Arial, Helvetica, sans-serif`; g.textAlign = a; g.textBaseline = 'middle'; g.fillText(t, x, y); };
const _kpRR = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
const _kpScrew = (g, x, y, r = 3) => { g.fillStyle = '#8a8e92'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#3a3d40'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x - r * 0.6, y); g.lineTo(x + r * 0.6, y); g.stroke(); };
function _kpNight() { try { return (ovhdGet('display') || 'DAY') !== 'DAY'; } catch (e) { return false; } }
// ── MWP(주 경고 패널) — 부조종사석(왼쪽 · 사진): WARN ◂PRESS TO RESET▸ CAUT │ REV PRESS TO REV
//   기장석(오른쪽)은 거울처럼 반대로: PRESS TO REV REV │ CAUT ◂PRESS TO RESET▸ WARN(교범 · 사용자 확인) ──
function kpMwpState() {
  const lt = lampTestOn, act = [...casAct.values()];
  let rev = false; try { rev = mfdRevPending() || pfdRevMode(); } catch (e) { _swallow(e); }
  return { warn: lt || casAckPending() === 'W' || act.some(m => m.lvl === 1 && !m.ack), caut: lt || act.some(m => m.lvl === 2 && !m.ack), rev: lt || rev };
}
const KP_MWP_LAMP = { WARN: [38, '#e01818', '#3a0000'], CAUT: [96, '#2a2a24', '#ffb000'], REV: [140, '#2a2a24', '#ffb000'] };   // 왼쪽 판의 램프 왼쪽 끝(너비 22)
// 그 판의 x — 기장석(mwpR)은 좌우를 뒤집는다(w: 그릴 것의 너비)
function kpMwpX(k, x, w = 0) { return k === 'mwpR' ? KP_ITEMS.mwpR.w - x - w : x; }
function _kpMwp(g, r, k) {
  const st = kpMwpState(), leg = _kpNight() ? '#38e038' : '#d4d7da', X = (x, w) => kpMwpX(k, x, w), m = k === 'mwpR' ? -1 : 1;
  g.fillStyle = '#0c0d0e'; _kpRR(g, 0, 0, r.w, r.h, 2.5); g.fill();
  _kpScrew(g, 7, r.h / 2, 3.4); _kpScrew(g, r.w - 7, r.h / 2, 3.4);
  for (const [t, [x0, bg, fg]] of Object.entries(KP_MWP_LAMP)) {
    const on = t === 'WARN' ? st.warn : t === 'CAUT' ? st.caut : st.rev, x = X(x0, 22);
    g.fillStyle = '#7c8084'; g.fillRect(x - 1.5, 3.5, 25, 23);                       // 회색 테(사진)
    g.fillStyle = on ? bg : '#3b3e41'; g.fillRect(x, 5, 22, 20);
    if (on && t === 'WARN') { g.shadowColor = '#ff3020'; g.shadowBlur = 6; g.fillRect(x, 5, 22, 20); g.shadowBlur = 0; }
    _kpT(g, t, x + 11, 15.5, 5.6, on ? fg : '#55584f');                             // 꺼지면 희미한 새김 글자
  }
  // ◂ PRESS TO RESET ▸ — WARN 과 CAUT 사이 · │ 가름 · PRESS TO REV
  [['PRESS', 10.5], ['TO', 15], ['RESET', 19.5]].forEach(([t, y]) => _kpT(g, t, X(77), y, 3.6, leg));
  g.fillStyle = leg; [[64, 1], [90, -1]].forEach(([x0, s0]) => { const x = X(x0), s = s0 * m; g.beginPath(); g.moveTo(x - s * 1.6, 15); g.lineTo(x + s * 1.4, 13); g.lineTo(x + s * 1.4, 17); g.closePath(); g.fill(); });   // 화살은 WARN · CAUT 쪽
  g.strokeStyle = leg; g.lineWidth = 1; g.beginPath(); g.moveTo(X(128), 4); g.lineTo(X(128), 26); g.stroke();
  [['PRESS', 10.5], ['TO', 15], ['REV', 19.5]].forEach(([t, y]) => _kpT(g, t, X(178), y, 3.6, leg));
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
//   map 저장소 TAWS 를 흰수리 조종석에 옮겼다(23-terrain tawsColor · 05-gps tawsCheck · 13-turn lookaheadPath).
//   화면 — 기체를 가운데(기수 위)에 두고 둘레 kp.egRng NM 을 칠한다: 지형이 내 고도보다 높거나 100ft 안이면 빨강,
//     1,000ft 안이면 노랑(TAWS_RED_FT · TAWS_YEL_FT), 그 아래 땅은 녹색 두 단 · 바다는 짙은 남색 · 자료를 아직 못 받은 곳은 회색
//   경고 — 날고 있으면(땅 위 · 30kt 아래 제자리 비행 · TERR INHB 면 쉰다) 갈 길(선회 중이면 휘어 간다) 10NM 을 25칸으로 나눠
//     여유 100ft 아래 지형을 찾는다. 있으면 TERRAIN(황) · 닿기까지 30초 안이면 PULL UP(적) — 화면 글 · 소리(처음 · PULL UP 은 8초마다)
//   (T-CUT 패널을 접어 두면 경보가 안 울리던 것 — map 처럼 그림과 떼어 1초마다 늘 돈다)
const KP_TAWS = { red: 100, yel: 1000, aheadNm: 10, n: 25, clr: 100, pullS: 30, minGs: 30, maxTurn: 180, grid: 28 };
let _kpEgTer = { t: 0, key: '', cells: [] };
const kpTaws = { lvl: '', nm: null, path: [], h: null, ht: 0, rate: 0, said: '', sayT: 0 };
function _kpTawsGs() { return Math.max(0, Number.isFinite(S.gs) ? S.gs : (Number(S.spd) || 0)); }
function _kpTawsTrk() { return Number.isFinite(S.trk) ? S.trk : (Number(S.hdg) || 0); }
// 지형 높이(ft) 한 점 — 받아 둔 Terrarium 조각에서(05-gps terrainFtAt) · 없으면 -2(못 받음) · 바다 -1
function _kpEgClass(t, alt) {
  if (t == null) return -2;
  if (t < 30) return -1;
  return t >= alt - KP_TAWS.red ? 3 : t >= alt - KP_TAWS.yel ? 2 : t >= alt - 2000 ? 1 : 0;
}
// 화면 칸 — 기체 가운데 · 기수 위 · 한 변 2 × rng NM
function _kpEgCells(rng) {
  const lat0 = Number(S.lat), lon0 = Number(S.lon), hdg = Number(S.hdg) || 0, alt = Number(S.alt) || 0;
  if (!Number.isFinite(lat0) || !Number.isFinite(lon0)) return [];
  const now = performance.now(), key = `${rng}|${Math.round(hdg / 4)}|${lat0.toFixed(3)}|${lon0.toFixed(3)}|${Math.round(alt / 100)}`;
  if (now - _kpEgTer.t < (key === _kpEgTer.key ? 1500 : 500)) return _kpEgTer.cells;
  const N = KP_TAWS.grid, cells = [], cosL = Math.cos(lat0 * D2R), h = hdg * D2R, ch = Math.cos(h), sh = Math.sin(h);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const ex = ((i + 0.5) / N * 2 - 1) * rng, ny = (1 - (j + 0.5) / N * 2) * rng;   // 오른쪽 · 앞(NM)
    const eN = ny * ch - ex * sh, eE = ny * sh + ex * ch;
    let t = null; try { t = terrainFtAt(lat0 + eN / 60, lon0 + eE / (60 * cosL)); } catch (e) { t = null; }
    cells.push(_kpEgClass(t, alt));
  }
  _kpEgTer = { t: now, key, cells };
  return cells;
}
// 갈 길 — 지금 선회율로 휘어 간다(최대 180°) · 거의 멈춰 있으면 직선(map lookaheadPath)
function _kpTawsPath(dist, n) {
  const gs = Math.max(_kpTawsGs(), 20), step = dist / n, dtS = step / gs * 3600, pts = [[S.lat, S.lon]];
  let lat = S.lat, lon = S.lon, h = _kpTawsTrk(), turned = 0;
  for (let k = 0; k < n; k++) {
    const dh = kpTaws.rate * dtS, room = KP_TAWS.maxTurn - Math.abs(turned), tn = Math.abs(dh) <= room ? dh : Math.sign(dh) * Math.max(0, room);
    const p = destPoint(lat, lon, normA(h + tn / 2), step);
    lat = p[0]; lon = p[1]; h = normA(h + tn); turned += tn;
    pts.push([lat, lon]);
  }
  return pts;
}
function _kpTawsFlying() {
  let gnd = false; try { gnd = !!_simOnGnd; } catch (e) { gnd = false; }
  return !!S.running && !gnd && radarAltFt() > 20 && _kpTawsGs() >= KP_TAWS.minGs;
}
// 1초마다 — 선회율 · 갈 길 · 경고 단계(map tawsCheck)
function kpTawsTick() {
  if (!CKPIT_KUH) return;
  const now = performance.now(), hd = _kpTawsTrk();
  const dh = kpTaws.h == null ? 0 : normAS(hd - kpTaws.h), dt = (now - kpTaws.ht) / 1000;
  kpTaws.rate = dt > 0 && dt < 5 && Math.abs(dh) <= 30 ? clamp(dh / dt, -6, 6) : 0;   // 한 박자에 30° 넘게 바뀌면(자리 옮김) 직선으로
  kpTaws.h = hd; kpTaws.ht = now;
  let inh = false; try { inh = inhibTaws; } catch (e) { _swallow(e); }
  let lvl = '', at = null;
  const path = Number.isFinite(Number(S.lat)) && Number.isFinite(Number(S.lon)) ? _kpTawsPath(KP_TAWS.aheadNm, KP_TAWS.n) : [];
  kpTaws.path = path;
  if (inh) lvl = 'INHB';
  else if (path.length && _kpTawsFlying()) {
    const alt = Number(S.alt) || 0, ft = path.map(p => { let t = null; try { t = terrainFtAt(p[0], p[1]); } catch (e) { t = null; } return t == null ? 0 : Math.max(0, t); });
    for (let i = 0; i < ft.length - 1; i++) {
      const eMax = Math.max(ft[i], ft[i + 1]);
      if (eMax > 0 && alt - eMax < KP_TAWS.clr) { at = KP_TAWS.aheadNm * i / KP_TAWS.n; break; }
    }
    if (at != null) lvl = at / Math.max(_kpTawsGs(), 1) * 3600 <= KP_TAWS.pullS ? 'PULL UP' : 'TERRAIN';
  }
  kpTaws.nm = at;
  // 소리 — 처음 들어설 때 · PULL UP 은 8초마다 다시
  if (lvl === 'PULL UP' || lvl === 'TERRAIN') {
    if (lvl !== kpTaws.said || (lvl === 'PULL UP' && now - kpTaws.sayT > 8000)) {
      kpTaws.said = lvl; kpTaws.sayT = now;
      try { _say(lvl === 'PULL UP' ? 'Terrain, terrain, pull up' : 'Caution terrain'); } catch (e) { _swallow(e); }
    }
  } else kpTaws.said = '';
  kpTaws.lvl = lvl;
}
frameOn('kuhTaws', kpTawsTick, 1);
function kpEgpwsAlert() { return kpTaws.lvl; }
function _kpEgpws(g, r) {
  const c = 9;                                                                     // 깎은 모서리
  g.fillStyle = '#1a1c1e'; g.beginPath(); g.moveTo(c, 0); g.lineTo(r.w - c, 0); g.lineTo(r.w, c); g.lineTo(r.w, r.h - c); g.lineTo(r.w - c, r.h); g.lineTo(c, r.h); g.lineTo(0, r.h - c); g.lineTo(0, c); g.closePath(); g.fill();
  g.strokeStyle = '#3a3d41'; g.lineWidth = 1.2; g.stroke();
  for (let i = 0; i < 4; i++) { g.fillStyle = '#4a4e53'; g.fillRect(2.5, 16 + i * 13, 5, 9); g.fillRect(r.w - 7.5, 16 + i * 13, 5, 9); }
  const sx = 10, sy = 8, sw = r.w - 20, sh = 64, rng = kp.egRng;
  g.save(); g.beginPath(); g.rect(sx, sy, sw, sh); g.clip();
  g.fillStyle = '#04101e'; g.fillRect(sx, sy, sw, sh);
  const N = KP_TAWS.grid, cells = _kpEgCells(rng), cw = sw / N, chh = sh / N;
  const COL = { 0: '#164d20', 1: '#2a8a3c', 2: '#e8c82a', 3: '#e83a3a', '-1': '#061a33', '-2': '#2a2d31' };
  cells.forEach((v, n) => { g.fillStyle = COL[v]; g.fillRect(sx + (n % N) * cw, sy + Math.floor(n / N) * chh, cw + 0.3, chh + 0.3); });
  // 기체(가운데) · 거리 고리(절반 · 끝) · 갈 길(시안 점선) · 닿는 곳(×)
  const ox = sx + sw / 2, oy = sy + sh / 2, px = sw / 2 / rng, py = sh / 2 / rng;
  g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 0.5; g.setLineDash([1.5, 1.5]);
  g.beginPath(); g.ellipse(ox, oy, sw / 4, sh / 4, 0, 0, 7); g.stroke(); g.setLineDash([]);
  _kpT(g, String(rng / 2), ox + sw / 4 * 0.72 + 1, oy - sh / 4 * 0.72 - 1, 3.4, '#fff', 'left', 'normal');
  const lat0 = Number(S.lat), cosL = Math.cos(lat0 * D2R), h = (Number(S.hdg) || 0) * D2R;
  const xy = p => { const dN = (p[0] - lat0) * 60, dE = (p[1] - S.lon) * 60 * cosL; return [ox + (dE * Math.cos(h) - dN * Math.sin(h)) * px, oy - (dN * Math.cos(h) + dE * Math.sin(h)) * py]; };
  if (kpTaws.path.length > 1) {
    g.strokeStyle = 'rgba(56,224,255,.85)'; g.lineWidth = 0.6; g.setLineDash([2, 1.5]); g.beginPath();
    kpTaws.path.forEach((p, i) => { const [x, y] = xy(p); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); g.setLineDash([]);
    if (kpTaws.nm != null) {
      const k = Math.min(kpTaws.path.length - 1, Math.round(kpTaws.nm / KP_TAWS.aheadNm * KP_TAWS.n)), [x, y] = xy(kpTaws.path[k]);
      g.strokeStyle = kpTaws.lvl === 'PULL UP' ? '#ff2a20' : '#ffb000'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 2, y - 2); g.lineTo(x + 2, y + 2); g.moveTo(x + 2, y - 2); g.lineTo(x - 2, y + 2); g.stroke();
    }
  }
  g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(ox, oy - 4); g.lineTo(ox - 2.6, oy + 2.4); g.lineTo(ox, oy + 1.2); g.lineTo(ox + 2.6, oy + 2.4); g.closePath(); g.fill(); g.stroke();
  // 위 띠 — TERR · 기수 방위 · 거리
  let hdg = Number(S.hdg) || 0; try { hdg = toMag(hdg); } catch (e) { _swallow(e); }
  g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(sx, sy, sw, 7);
  _kpT(g, 'TERR', sx + 2, sy + 3.6, 3.8, '#fff', 'left'); _kpT(g, String(((Math.round(hdg) % 360) + 360) % 360).padStart(3, '0'), ox, sy + 3.6, 3.8, '#38e0ff');
  _kpT(g, rng + ' NM', sx + sw - 2, sy + 3.6, 3.8, '#fff', 'right');
  const a = kpEgpwsAlert();
  if (a) {
    const col = a === 'PULL UP' ? '#ff2a20' : '#ffb000';
    if (a === 'INHB' || lampBlink(700)) { g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(sx + 4, sy + sh - 15, sw - 8, 11); _kpT(g, a === 'INHB' ? 'TERR INHB' : a, ox, sy + sh - 9.5, 5.6, col); }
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
// ── PIP(감지데이터 시현장치) — 판 · 키 · 화면 · 메뉴는 36d-kuhpip.js(_kpPip · kpPipHit · kpPipKey · kpPipSig) ──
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
  return { k, r, x: (ev.clientX - b.left) * r.w / b.width, y: (ev.clientY - b.top) * r.h / b.height, pop: c.id === 'kp-pop-cv' };
}
function kpHit(ev) {
  const p = _kpXY(ev); if (!p) return null;
  const { k, x, y, pop } = p;
  if (k.startsWith('mwp')) {
    for (const [t, [l0]] of Object.entries(KP_MWP_LAMP)) { const lx = kpMwpX(k, l0, 22); if (x >= lx - 3 && x <= lx + 25 && y >= 2 && y <= 28) return { a: t === 'REV' ? 'rev' : 'ack' }; }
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
  if (k === 'ign') return { a: 'ign', on: y < KP_IGN_C.y };
  if (k === 'pip') { const key = kpPipHit(x, y); if (key) return { a: 'pipk', k: key }; }
  if (k === 'egpws' && pop) return { a: 'egrng' };
  if (KP_POP[k]) return pop ? { a: 'none' } : { a: 'pop', k };    // 작은 칸 = 크게(팝아웃) · 팝아웃 안 빈 곳은 그대로
  return { a: 'none' };
}
function kpAct(h) {
  switch (h.a) {
    case 'ack': casAckAll('MWP'); break;
    case 'rev': mfdRevPress(); break;
    case 'btn': kpFcpBtn(h.k); break;
    case 'knob': kpFcpKnob(h.k, h.part); break;
    case 'pfd': toggleConsolePop('pfd'); break;
    case 'egrng': kpEgRngStep(1, true); break;
    case 'pop': toggleConsolePop('kp_' + h.k); break;
    case 'ign': kpIgnSet(h.on); break;
    case 'pipk': kpPipKey(h.k); break;
    default: break;
  }
  try { ckpitDraw(); } catch (e) { _swallow(e); }
}
panelHitReg(kpHit, kpAct);
function _kpWheel(ev) {
  const p = _kpXY(ev); if (!p) return;
  if (p.k === 'egpws') { ev.preventDefault(); ev.stopPropagation(); kpEgRngStep(ev.deltaY < 0 ? -1 : 1); try { ckpitDraw(); } catch (e) { _swallow(e); } return; }   // 휠 위 = 좁게(확대)
  if (!p.k.startsWith('fcp')) return;
  const it = KP_FCP.find(o => FCPS_KNOBS[o.k] && Math.abs(p.x - o.x) <= 13 && Math.abs(p.y - o.y) <= 11);
  if (!it) return;
  ev.preventDefault(); ev.stopPropagation();
  kpFcpKnob(it.k, ev.deltaY < 0 ? 'up' : 'dn');
  try { ckpitDraw(); } catch (e) { _swallow(e); }
}
