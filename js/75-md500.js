'use strict';
// ══════════════════════════════════════════════════════
// 500MD Defender (육군 · 단발 터빈) — 기종 전용 파일(index.html data-ac="md500" — 이 기종일 때만 읽힌다)
//   비행 모델 · 계통 · 엔진 시동 · 연료 · 무게는 Bell 206 갈래(b206 — 25-b206panel.js · 27-b206coll.js)를 그대로 쓰고
//   한계 · 성능(00-params.js md500Perf · md500Arm · md500Cg) · 3D 모형(15e-heli3d-md500.js) · 조종석 판(여기 md500Draw)만 다르다.
//
// 조종석 판 — 사용자가 준 AH-6 조종석 자료(접이식 MFD — 기장 · 부조종사 · 테두리 단추 · 좌우로 돌리는 노브 ·
//   위쪽 경첩으로 접고 편다 · 기장석 앞 오른쪽)의 구성을 따라 이 앱에서 새로 그렸다(그 모형 파일 · 그림은 쓰지 않는다).
//   그림 좌표는 Bell 판과 같은 1000×600(B206_W × B206_H):
//     왼쪽  — 부조종사 MFD(기본 ENG 엔진 화면)     오른쪽 — 기장 MFD(기본 PFD 비행 화면 · 500MD 는 기장이 오른쪽에 앉는다)
//     가운데 — 주의 · 경고등 줄 · 예비 아날로그 계기(속도 · 자세 · 고도 · 토크 · 회전계 · TOT · N1 · 연료 · 승강 · 오일 · 전기)
//     아래   — HORN MUTE · HYD SYS(왼쪽) · MASTER CAUTION · 램프 TEST(오른쪽)
//   MFD 테두리: 왼쪽 단추 다섯 — PFD · ENG · NAV · SYS · SWAP(두 화면 바꾸기)
//               오른쪽 단추 다섯 — DAY/NT · HDG SYNC · RNG + · RNG − · ACK(주의등 알았음)
//               아래 노브 둘 — 왼쪽 BRT(밝기) · 오른쪽 HDG(PFD 헤딩 버그) · RNG(NAV 거리) — 노브의 왼쪽 반 −, 오른쪽 반 +
//               위 가운데 경첩 나사 — 눌러 접기 · 펴기(접으면 화면이 꺼지고 뒤 판만 보인다)
// ══════════════════════════════════════════════════════
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  const MD5_PAGES = ['PFD', 'ENG', 'NAV', 'SYS'];
  const MD5_RNG = [1, 2, 5, 10, 20, 40];
  const MD5_GUT = 30;   // 화면 좌우 단추 이름 자리(px)
  // 두 MFD 상태 — L 부조종사 · R 기장
  const md5Mfd = {
    L: { page: 'ENG', fold: false, brt: 1, night: false, rng: 3 },
    R: { page: 'PFD', fold: false, brt: 1, night: false, rng: 3 },
  };
  // 판 위 자리 — 유닛(x, y, w, h) · 화면 · 단추 · 노브 · 경첩
  const MD5_UNIT = { L: 14, R: 686 }, MD5_UY = 28, MD5_UW = 300, MD5_UH = 424;
  function md5Geo(side) {
    const x = MD5_UNIT[side], y = MD5_UY;
    return {
      unit: [x, y, MD5_UW, MD5_UH],
      scr: [x + 42, y + 38, 216, 316],
      keyL: [0, 1, 2, 3, 4].map(i => [x + 6, y + 52 + i * 60, 32, 40]),
      keyR: [0, 1, 2, 3, 4].map(i => [x + MD5_UW - 38, y + 52 + i * 60, 32, 40]),
      kn: [[x + 70, y + 388, 22], [x + MD5_UW - 70, y + 388, 22]],
      hinge: [x + MD5_UW / 2, y + 12, 11],
    };
  }
  // 누를 자리(25-b206panel.js b206PanelHit 가 읽는다) — 이름: test · master · mute · hyd · fuel(Bell 과 같은 일) · md:<L|R>:<…>(MFD)
  function md500Hits() {
    const o = { mute: [20, 470, 60, 50], hyd: [92, 464, 70, 112], master: [708, 470, 96, 50], test: [816, 470, 54, 50], fuel: [452, 352, 96, 96] };
    for (const s of ['L', 'R']) {
      const G = md5Geo(s);
      const [hx, hy, hr] = G.hinge; o[`md:${s}:fold`] = [hx - hr - 8, hy - hr - 6, hr * 2 + 16, hr * 2 + 12];
      if (md5Mfd[s].fold) continue;
      G.keyL.forEach((r, i) => { o[`md:${s}:l${i}`] = r; });
      G.keyR.forEach((r, i) => { o[`md:${s}:r${i}`] = r; });
      G.kn.forEach(([cx, cy, kr], i) => { o[`md:${s}:k${i}-`] = [cx - kr - 4, cy - kr - 4, kr + 4, kr * 2 + 8]; o[`md:${s}:k${i}+`] = [cx, cy - kr - 4, kr + 4, kr * 2 + 8]; });
    }
    return o;
  }
  // 누름 — MFD 것이면 처리하고 true(나머지 test · master … 는 25-b206panel.js 가 Bell 과 같이 처리)
  function md500Press(h) {
    const m = /^md:([LR]):(.+)$/.exec(h || ''); if (!m) return false;
    const s = m[1], k = m[2], M = md5Mfd[s];
    if (k === 'fold') { M.fold = !M.fold; uiToast(`${s === 'R' ? '기장' : '부조종사'} MFD ${M.fold ? '접음' : '폄'}`); return true; }
    if (M.fold) return true;
    if (/^l[0-3]$/.test(k)) M.page = MD5_PAGES[+k[1]];
    else if (k === 'l4') { const o = s === 'L' ? md5Mfd.R : md5Mfd.L, p = M.page; M.page = o.page; o.page = p; }   // SWAP
    else if (k === 'r0') M.night = !M.night;
    else if (k === 'r1') { try { syncHdgBug(); } catch (e) { _swallow(e); } }
    else if (k === 'r2') M.rng = Math.max(0, M.rng - 1);
    else if (k === 'r3') M.rng = Math.min(MD5_RNG.length - 1, M.rng + 1);
    else if (k === 'r4') b206MasterAck();
    else if (k === 'k0-' || k === 'k0+') M.brt = clamp(M.brt + (k === 'k0+' ? 0.1 : -0.1), 0.2, 1);
    else if (k === 'k1-' || k === 'k1+') {
      const d = k === 'k1+' ? 1 : -1;
      if (M.page === 'NAV') M.rng = clamp(M.rng + d, 0, MD5_RNG.length - 1);
      else selHdg = ((Math.round(selHdg + d * 5) + 359) % 360) + 1;   // 헤딩 버그 5° 씩(진방위 · 01-state.js)
    }
    return true;
  }

  // ── 판 전체 ──
  function md500Draw(g, x, y, w, h) {
    const v = b206Vals(), an = b206Annun(v), T = b206TestOn;
    _b206TurnRate(v.hdg);
    g.save();
    g.fillStyle = '#202320'; g.fillRect(x, y, w, h);
    const k = Math.min(w / B206_W, h / B206_H);
    g.translate(x + (w - B206_W * k) / 2, y + (h - B206_H * k) / 2); g.scale(k, k);
    g.save(); g.fillStyle = '#2b2f2a'; g.fillRect(4, 4, B206_W - 8, B206_H - 8); g.strokeStyle = '#3d423b'; g.lineWidth = 3; g.strokeRect(4, 4, B206_W - 8, B206_H - 8);
    g.fillStyle = '#232622'; g.fillRect(326, 10, 348, 580); g.restore();                 // 가운데 계기 판
    try { const m = g.getTransform(); g.canvas._b206 = { a: m.a, e: m.e, f: m.f }; } catch (e) { _swallow(e); }
    _md5Center(g, v, an, T);
    _md5Mfd(g, 'L', v, an); _md5Mfd(g, 'R', v, an);
    _md5Lower(g, v, an, T);
    g.restore();
  }
  // 가운데 — 경고 · 주의등 줄 · 예비 계기 넷 줄
  function _md5Center(g, v, an, T) {
    _b206Lamp(g, 336, 18, 80, 30, 'ENGINE OUT', T || an.engOut, '#ff3a2a');
    _b206Lamp(g, 460, 18, 80, 30, 'ROTOR RPM', T || an.rpm, '#ff3a2a');
    _b206Lamp(g, 584, 18, 80, 30, 'FIRE', T, '#ff3a2a');
    b206Cautions(v, an).forEach(([t, on], i) => _b206Lamp(g, 336 + (i % 4) * 82, 54 + Math.floor(i / 4) * 30, 78, 26, t, T || on, '#ffb21a'));
    const c1 = 390, c2 = 500, c3 = 610, R = 48;
    b206Airspeed(g, c1, 170, R, v.ias);
    b206Attitude(g, c2, 170, R, v.pit, v.bnk);
    b206Altimeter(g, c3, 170, R, v.alt, v.baro);
    b206RoundGauge(g, c1, 285, R, { lo: 0, hi: 120, maj: 10, min: 5, lab: q => q % 20 === 0 ? String(q) : null, fs: R * 0.17,
      bands: [[0, B206_LIM.tqCont, B206_COL.green], [B206_LIM.tqCont, B206_LIM.tqMax, B206_COL.yellow]], redline: [B206_LIM.tqMax], val: clamp(v.tq, 0, 125), title: ['TRQ', '%'] });
    b206Tach(g, c2, 285, R, v.nr, v.n2);
    b206RoundGauge(g, c3, 285, R, { lo: 0, hi: 900, maj: 100, min: 50, lab: q => q % 200 === 0 ? String(q / 100) : null, fs: R * 0.19,
      bands: [[100, B206_LIM.totCont, B206_COL.green], [B206_LIM.totCont, B206_LIM.totMax, B206_COL.yellow]], redline: [B206_LIM.totMax], val: clamp(v.tot, 0, 920), title: ['TOT', '°C×100'] });
    b206N1(g, c1, 400, R, v.n1);
    b206RoundGauge(g, c2, 400, R, { lo: 0, hi: 70, maj: 10, min: 5, lab: q => q === 0 ? 'E' : q % 20 === 0 ? String(q) : null, bands: [[0, B206_LIM.fuelLow, B206_COL.yellow], [B206_LIM.fuelLow, B206_LIM.fuelCap, B206_COL.green]], val: v.gal, title: ['FUEL', 'QTY GAL'], a0: -120, a1: 120 });
    b206Vsi(g, c3, 400, R, v.vs);
    b206DualGauge(g, c1, 515, R,
      { lo: 0, hi: 150, maj: 50, min: 10, lab: q => String(q / 10), bands: [[115, 130, B206_COL.green]], redline: [50, 130], val: v.engOilP, unit: 'PSI' },
      { lo: 0, hi: 150, maj: 50, min: 10, lab: q => String(q / 10), bands: [[0, 107, B206_COL.green]], redline: [107], val: v.engOilT, unit: '°C' }, ['ENG', 'OIL']);
    b206DualGauge(g, c2, 515, R,
      { lo: 0, hi: 100, maj: 50, min: 10, lab: q => String(q / 10), bands: [[30, 70, B206_COL.green]], redline: [30, 70], val: v.xmsnP, unit: 'PSI' },
      { lo: 0, hi: 150, maj: 50, min: 10, lab: q => String(q / 10), bands: [[15, 110, B206_COL.green]], redline: [110], val: v.xmsnT, unit: '°C' }, ['XMSN', 'OIL']);
    b206DualGauge(g, c3, 515, R,
      { lo: 0, hi: 100, maj: 50, min: 10, lab: q => String(q / 10), bands: [[0, 70, B206_COL.green]], redline: [100], val: v.load, unit: 'AMP' },
      { lo: 0, hi: 30, maj: 10, min: 5, lab: q => String(q), bands: [[4, 25, B206_COL.green]], redline: [4, 25], val: v.fuelP, unit: 'PSI' }, ['LOAD', 'FUEL']);
  }
  // 아래 — HORN MUTE · HYD SYS · MASTER CAUTION · TEST · 이름
  function _md5Lower(g, v, an, T) {
    { const m = _b206HornMuted; g.save(); g.fillStyle = '#121412'; g.fillRect(20, 470, 60, 50); g.strokeStyle = m ? '#ffb21a' : '#444'; g.lineWidth = 2; g.strokeRect(21, 471, 58, 48); g.restore();
      _b206Text(g, 'HORN', 50, 487, 10, m ? '#ffb21a' : '#aaa'); _b206Text(g, 'MUTE', 50, 502, 10, m ? '#ffb21a' : '#aaa'); }
    { const on = b206Hyd.sw; g.save(); g.fillStyle = '#121412'; g.fillRect(92, 464, 70, 112);
      g.fillStyle = '#555'; g.fillRect(119, 486, 16, 60); g.fillStyle = '#ddd'; g.fillRect(115, on ? 486 : 518, 24, 28); g.restore();
      _b206Text(g, 'HYD SYS', 127, 476, 10, '#ddd'); _b206Text(g, 'ON', 150, 494, 9, '#ccc'); _b206Text(g, 'OFF', 150, 540, 9, '#ccc');
      if (b206Hyd.fail) _b206Text(g, 'FAIL', 127, 566, 9, '#ff5252'); }
    _b206Text(g, '500MD', 236, 500, 26, '#56604d'); _b206Text(g, 'DEFENDER', 236, 526, 10, '#4d5646');
    { const m = T || (b206MasterCaution(v, an) && lampBlink(1000, 0.6));
      _b206Lamp(g, 712, 474, 88, 42, '', m, '#ffb21a');
      _b206Text(g, 'MASTER', 756, 488, 11, m ? '#1a0a00' : '#5a4434'); _b206Text(g, 'CAUTION', 756, 503, 11, m ? '#1a0a00' : '#5a4434'); }
    g.save(); g.fillStyle = '#121412'; g.fillRect(816, 470, 54, 50); g.fillStyle = T ? '#ff3a2a' : '#7a0d0d'; g.beginPath(); g.arc(843, 495, T ? 9 : 11, 0, 7); g.fill(); g.restore();
    _b206Text(g, 'LAMP TEST', 843, 530, 9, '#bbb');
    _b206Text(g, 'VNE ' + B206_LIM.vne + ' KIAS', 930, 488, 10, '#c9c9c0'); _b206Text(g, 'MAX GW 3000 LB', 930, 504, 9, '#9a9a90');
  }
  // ── MFD 하나 — 유닛 · 단추 · 노브 · 경첩 · 화면 ──
  function _md5Mfd(g, s, v, an) {
    const G = md5Geo(s), M = md5Mfd[s], [ux, uy, uw, uh] = G.unit;
    const rr = (x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
    // 경첩(위 가운데) — 접으면 유닛이 위로 젖혀져 뒤판만 얇게 보인다
    g.save();
    if (M.fold) {
      g.fillStyle = '#151715'; rr(ux + 10, uy + 4, uw - 20, 56, 8); g.fill();
      g.strokeStyle = '#3c413a'; g.lineWidth = 2; rr(ux + 10, uy + 4, uw - 20, 56, 8); g.stroke();
      for (let i = 0; i < 8; i++) { g.fillStyle = '#0c0d0c'; g.fillRect(ux + 40 + i * 28, uy + 30, 16, 4); }   // 방열 구멍
      g.restore();
      _md5Hinge(g, G, true);
      _b206Text(g, (s === 'R' ? 'PILOT' : 'COPILOT') + ' MFD — FOLDED', ux + uw / 2, uy + 80, 11, '#8a9184');
      _b206Text(g, '경첩 나사를 누르면 펼친다', ux + uw / 2, uy + 98, 10, '#6d7468');
      return;
    }
    const gr = g.createLinearGradient(ux, uy, ux, uy + uh); gr.addColorStop(0, '#30332f'); gr.addColorStop(1, '#1a1c1a');
    g.fillStyle = gr; rr(ux, uy, uw, uh, 14); g.fill();
    g.strokeStyle = '#4a5047'; g.lineWidth = 2; rr(ux + 1, uy + 1, uw - 2, uh - 2, 13); g.stroke();
    g.restore();
    _md5Hinge(g, G, false);
    // 화면
    const [sx, sy, sw, sh] = G.scr;
    g.save(); g.fillStyle = '#000'; g.fillRect(sx - 4, sy - 4, sw + 8, sh + 8); g.beginPath(); g.rect(sx, sy, sw, sh); g.clip();
    g.fillStyle = '#050807'; g.fillRect(sx, sy, sw, sh);
    try {
      if (M.page === 'PFD') _md5Pfd(g, sx, sy, sw, sh, v);
      else if (M.page === 'ENG') _md5Eng(g, sx, sy, sw, sh, v, an);
      else if (M.page === 'NAV') _md5Nav(g, sx, sy, sw, sh, v, M);
      else _md5Sys(g, sx, sy, sw, sh, v, an);
    } catch (e) { _swallow(e); }
    // 단추 이름(화면 가장자리) · 밝기 · 야간
    // 단추 이름 — 화면 가장자리 받침판(MD5_GUT 폭 · 화면 내용은 그 안쪽에 그린다)
    const lab = (t, x, y, al, on) => {
      g.fillStyle = 'rgba(0,0,0,0.78)'; g.fillRect(al === 'left' ? sx : sx + sw - MD5_GUT, y - 8, MD5_GUT, 16);
      _b206Text(g, t, x, y, 9, on ? '#2fe0ff' : '#cfd6cc', true, al);
    };
    ['PFD', 'ENG', 'NAV', 'SYS', 'SWAP'].forEach((t, i) => lab(t, sx + 2, G.keyL[i][1] + 20, 'left', M.page === t));
    ['D/N', 'SYNC', 'RNG+', 'RNG−', 'ACK'].forEach((t, i) => lab(t, sx + sw - 2, G.keyR[i][1] + 20, 'right', i === 0 && M.night));
    const dim = (1 - M.brt) * 0.85 + (M.night ? 0.35 : 0);
    if (dim > 0) { g.fillStyle = `rgba(0,0,0,${Math.min(0.9, dim)})`; g.fillRect(sx, sy, sw, sh); }
    g.restore();
    // 테두리 단추 · 노브
    [...G.keyL, ...G.keyR].forEach(([bx, by, bw, bh]) => {
      g.save(); g.fillStyle = '#0f110f'; rr(bx, by, bw, bh, 5); g.fill(); g.fillStyle = '#3b4038'; rr(bx + 3, by + 3, bw - 6, bh - 6, 4); g.fill(); g.restore();
    });
    G.kn.forEach(([cx, cy, kr], i) => {
      g.save(); g.fillStyle = '#0c0d0c'; g.beginPath(); g.arc(cx, cy, kr + 3, 0, 7); g.fill();
      const kg = g.createRadialGradient(cx - kr * 0.3, cy - kr * 0.3, 1, cx, cy, kr); kg.addColorStop(0, '#6b7168'); kg.addColorStop(1, '#22261f');
      g.fillStyle = kg; g.beginPath(); g.arc(cx, cy, kr, 0, 7); g.fill();
      g.strokeStyle = '#8d9389'; g.lineWidth = 1; for (let j = 0; j < 12; j++) { const a = j * Math.PI / 6; g.beginPath(); g.moveTo(cx + kr * 0.74 * Math.cos(a), cy + kr * 0.74 * Math.sin(a)); g.lineTo(cx + kr * 0.95 * Math.cos(a), cy + kr * 0.95 * Math.sin(a)); g.stroke(); }
      g.restore();
      _b206Text(g, '−   +', cx, cy, 11, '#e8ece4');
      _b206Text(g, i === 0 ? 'BRT' : (M.page === 'NAV' ? 'RNG' : 'HDG'), cx, cy + kr + 12, 10, '#bfc6bb');
    });
    _b206Text(g, s === 'R' ? 'PILOT' : 'COPILOT', ux + uw / 2, uy + uh - 14, 9, '#7b8276');
  }
  function _md5Hinge(g, G, folded) {
    const [hx, hy, hr] = G.hinge;
    g.save(); g.fillStyle = '#0d0f0d'; g.fillRect(hx - 60, hy - 5, 120, 10);
    const kg = g.createRadialGradient(hx - 3, hy - 3, 1, hx, hy, hr); kg.addColorStop(0, '#b8bdb4'); kg.addColorStop(1, '#4b5048');
    g.fillStyle = kg; g.beginPath(); g.arc(hx, hy, hr, 0, 7); g.fill();
    g.strokeStyle = '#222'; g.lineWidth = 2; g.beginPath(); g.moveTo(hx - hr * 0.6, hy); g.lineTo(hx + hr * 0.6, hy); g.stroke();
    g.restore();
    _b206Text(g, folded ? 'UNFOLD' : 'FOLD', hx + hr + 26, hy, 9, '#9aa194');
  }
  // ── PFD 화면 — 자세(하늘 · 땅) · 속도 · 고도 띠 · 헤딩 띠 · 토크 · NR ──
  function _md5Pfd(g, sx, sy, sw, sh, v) {
    const cx = sx + sw / 2, cy = sy + sh * 0.44, ppd = sh / 70;
    g.save(); g.translate(cx, cy); g.rotate(-v.bnk * D2R);
    const off = v.pit * ppd;
    g.fillStyle = '#2d7fd0'; g.fillRect(-sw * 1.5, -sh * 2 + off, sw * 3, sh * 2);
    g.fillStyle = '#7a4a1e'; g.fillRect(-sw * 1.5, off, sw * 3, sh * 2);
    g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-sw * 1.5, off); g.lineTo(sw * 1.5, off); g.stroke();
    g.lineWidth = 1; g.fillStyle = '#fff'; g.font = `bold 9px ${B206_FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
    for (let p = -30; p <= 30; p += 5) { if (!p) continue; const yy = off - p * ppd, hw = p % 10 === 0 ? 26 : 13;
      g.beginPath(); g.moveTo(-hw, yy); g.lineTo(hw, yy); g.stroke(); if (p % 10 === 0) g.fillText(String(Math.abs(p)), hw + 3, yy); }
    g.restore();
    // 경사 눈금 · 지시
    g.save(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; const ar = sh * 0.3;
    g.beginPath(); g.arc(cx, cy, ar, (-90 - 60) * D2R, (-90 + 60) * D2R); g.stroke();
    for (const a of [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60]) { const t = (a - 90) * D2R, l = a % 30 === 0 ? 9 : 5;
      g.beginPath(); g.moveTo(cx + Math.cos(t) * ar, cy + Math.sin(t) * ar); g.lineTo(cx + Math.cos(t) * (ar + l), cy + Math.sin(t) * (ar + l)); g.stroke(); }
    g.translate(cx, cy); g.rotate(-v.bnk * D2R); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -ar + 1); g.lineTo(-6, -ar + 11); g.lineTo(6, -ar + 11); g.closePath(); g.fill();
    g.restore();
    // 비행기 표지(노랑) · 볼
    g.save(); g.strokeStyle = '#ffd400'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 44, cy); g.lineTo(cx - 16, cy); g.lineTo(cx - 8, cy + 7); g.moveTo(cx + 44, cy); g.lineTo(cx + 16, cy); g.lineTo(cx + 8, cy + 7); g.stroke();
    g.fillStyle = '#ffd400'; g.fillRect(cx - 2, cy - 2, 4, 4);
    const by = cy + sh * 0.33; g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(cx - 22, by - 6, 44, 12); g.beginPath(); g.moveTo(cx - 6, by - 6); g.lineTo(cx - 6, by + 6); g.moveTo(cx + 6, by - 6); g.lineTo(cx + 6, by + 6); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(cx + clamp(v.slip, -1, 1) * 16, by, 4.5, 0, 7); g.fill(); g.restore();
    // 속도 띠(왼쪽) · 고도 띠(오른쪽)
    _md5Tape(g, sx + MD5_GUT, sy + 26, 38, sh * 0.62, v.ias, 10, 2, 0, String(Math.round(v.ias)), 'left', B206_LIM.vne);
    _md5Tape(g, sx + sw - MD5_GUT - 44, sy + 26, 44, sh * 0.62, v.alt, 100, 0.2, -2000, String(Math.round(v.alt / 10) * 10), 'right', null);
    _b206Text(g, 'IAS', sx + MD5_GUT + 19, sy + 18, 9, '#9fe3ff'); _b206Text(g, 'ALT', sx + sw - MD5_GUT - 22, sy + 18, 9, '#9fe3ff');
    _b206Text(g, (v.vs >= 0 ? '+' : '') + Math.round(v.vs / 10) * 10, sx + sw - MD5_GUT - 22, sy + 26 + sh * 0.62 + 10, 10, '#fff');
    // 헤딩 띠(아래) · 버그
    const hy = sy + sh - 40, hw = sw - 10;
    g.save(); g.fillStyle = 'rgba(0,0,0,0.75)'; g.fillRect(sx + 5, hy, hw, 24); g.beginPath(); g.rect(sx + 5, hy, hw, 24); g.clip();
    const pxd = hw / 60;
    for (let d = Math.floor(v.hdg / 5) * 5 - 35; d <= v.hdg + 35; d += 5) { const xx = cx + (d - v.hdg) * pxd, dn = ((d % 360) + 360) % 360;
      g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.moveTo(xx, hy); g.lineTo(xx, hy + (dn % 10 === 0 ? 8 : 4)); g.stroke();
      if (dn % 30 === 0) _b206Text(g, ({ 0: 'N', 90: 'E', 180: 'S', 270: 'W' })[dn] || String(dn / 10), xx, hy + 16, 9, '#fff'); }
    const bx = cx + normAS(v.hdgBug - v.hdg) * pxd; g.fillStyle = '#ff40ff'; g.fillRect(clamp(bx, sx + 8, sx + sw - 8) - 4, hy, 8, 5);
    g.restore();
    g.save(); g.fillStyle = '#000'; g.strokeStyle = '#fff'; g.lineWidth = 1; g.fillRect(cx - 18, hy - 16, 36, 15); g.strokeRect(cx - 18, hy - 16, 36, 15); g.restore();
    _b206Text(g, String(Math.round(((v.hdg % 360) + 360) % 360) || 360).padStart(3, '0'), cx, hy - 8, 11, '#fff');
    _b206Text(g, 'HDG ' + String(Math.round(v.hdgBug)).padStart(3, '0'), sx + sw / 2, sy + sh - 8, 9, '#ff40ff');
    // 위 — 토크 · NR(작게)
    const tqc = v.tq > B206_LIM.tqMax ? '#ff4040' : v.tq > B206_LIM.tqCont ? '#ffd400' : '#3fe060';
    _b206Text(g, `TQ ${Math.round(v.tq)}%`, cx - 34, sy + 8, 10, tqc);
    _b206Text(g, `NR ${Math.round(v.nr)}%`, cx + 34, sy + 8, 10, v.nr < B206_LIM.nrLo || v.nr > B206_LIM.nrHi ? '#ff4040' : '#3fe060');
  }
  function _md5Tape(g, x, y, w, h, val, step, pxPer, lo, txt, side, red) {
    g.save(); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x, y, w, h); g.beginPath(); g.rect(x, y, w, h); g.clip();
    const my = y + h / 2, k = (h / 2) / (step * 4);
    g.strokeStyle = '#fff'; g.lineWidth = 1;
    for (let t = Math.floor((val - step * 5) / step) * step; t <= val + step * 5; t += step) { if (t < lo) continue;
      const yy = my - (t - val) * k, ex = side === 'left' ? x + w : x;
      g.beginPath(); g.moveTo(ex, yy); g.lineTo(side === 'left' ? ex - 6 : ex + 6, yy); g.stroke();
      _b206Text(g, String(t), side === 'left' ? x + w - 9 : x + 9, yy, 9, '#fff', false, side === 'left' ? 'right' : 'left'); }
    if (red != null) { const yr = my - (red - val) * k; g.fillStyle = '#e8231c'; g.fillRect(side === 'left' ? x + w - 4 : x, Math.min(yr, y + h), 4, -(h)); }
    g.restore();
    g.save(); g.fillStyle = '#000'; g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.fillRect(x, my - 9, w, 18); g.strokeRect(x, my - 9, w, 18); g.restore();
    _b206Text(g, txt, x + w / 2, my, 11, '#fff');
    void pxPer;
  }
  // ── ENG 화면 — 토크 · TOT · N1 · NR/N2 호 · 오일 · 연료 · 전기 막대 ──
  function _md5Arc(g, cx, cy, r, val, lo, hi, cont, max, lab, unit, fmt) {
    const a0 = 150 * D2R, a1 = 390 * D2R, at = q => a0 + (clamp(q, lo, hi) - lo) / (hi - lo) * (a1 - a0);
    g.save(); g.lineWidth = 6; g.lineCap = 'butt';
    g.strokeStyle = '#18c23a'; g.beginPath(); g.arc(cx, cy, r, a0, at(cont)); g.stroke();
    if (max > cont) { g.strokeStyle = '#f2c418'; g.beginPath(); g.arc(cx, cy, r, at(cont), at(max)); g.stroke(); }
    g.strokeStyle = '#e8231c'; g.lineWidth = 3; const am = at(max); g.beginPath(); g.moveTo(cx + Math.cos(am) * (r - 7), cy + Math.sin(am) * (r - 7)); g.lineTo(cx + Math.cos(am) * (r + 7), cy + Math.sin(am) * (r + 7)); g.stroke();
    const an = at(val); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(an) * (r - 2), cy + Math.sin(an) * (r - 2)); g.stroke();
    g.restore();
    const col = val > max ? '#ff4040' : val > cont ? '#ffd400' : '#3fe060';
    _b206Text(g, fmt ? fmt(val) : String(Math.round(val)), cx, cy + r * 0.55, 13, col);
    _b206Text(g, lab, cx, cy - r - 9, 10, '#9fe3ff'); if (unit) _b206Text(g, unit, cx, cy + r * 0.55 + 13, 8, '#aaa');
  }
  function _md5Bar(g, x, y, w, h, val, lo, hi, okLo, okHi, lab, txt) {
    g.save(); g.strokeStyle = '#888'; g.lineWidth = 1; g.strokeRect(x, y, w, h);
    const f = clamp((val - lo) / (hi - lo), 0, 1), ok = val >= okLo && val <= okHi;
    g.fillStyle = ok ? '#18c23a' : '#e8a01c'; g.fillRect(x + 1, y + h - 1 - (h - 2) * f, w - 2, (h - 2) * f); g.restore();
    _b206Text(g, lab, x + w / 2, y - 8, 8, '#9fe3ff'); _b206Text(g, txt, x + w / 2, y + h + 9, 9, ok ? '#fff' : '#ffb21a');
  }
  function _md5Eng(g, sx, sy, sw, sh, v, an) {
    const r = 30, x1 = sx + sw * 0.31, x2 = sx + sw * 0.69;
    _md5Arc(g, x1, sy + 58, r, v.tq, 0, 120, B206_LIM.tqCont, B206_LIM.tqMax, 'TORQUE', '%');
    _md5Arc(g, x2, sy + 58, r, v.tot, 0, 900, B206_LIM.totCont, B206_LIM.totMax, 'TOT', '°C');
    _md5Arc(g, x1, sy + 150, r, v.n1, 0, 110, 100, B206_LIM.n1Max, 'N1', '%', q => q.toFixed(1));
    _md5Arc(g, x2, sy + 150, r, v.nr, 0, 120, B206_LIM.nrHi - 4, B206_LIM.nrHi, 'NR / N2', `N2 ${Math.round(v.n2)}%`);
    const bx0 = sx + MD5_GUT, bspan = sw - 2 * MD5_GUT, by = sy + 214, bw = 16, bh = 56, gap = (bspan - 6 * bw) / 7;
    [[v.engOilP, 0, 150, 115, 130, 'EOP', String(Math.round(v.engOilP))], [v.engOilT, 0, 150, 0, 107, 'EOT', String(Math.round(v.engOilT))],
     [v.xmsnP, 0, 100, 30, 70, 'XP', String(Math.round(v.xmsnP))], [v.xmsnT, 0, 150, 15, 110, 'XT', String(Math.round(v.xmsnT))],
     [v.gal, 0, B206_LIM.fuelCap, B206_LIM.fuelLow, B206_LIM.fuelCap, 'FQ', `${Math.round(v.gal)}`], [v.load, 0, 100, 0, 70, 'AMP', String(Math.round(v.load))]]
      .forEach((b, i) => _md5Bar(g, bx0 + gap + i * (bw + gap), by, bw, bh, ...b));
    const on = b206Cautions(v, an).filter(c => c[1]).map(c => c[0]);
    if (an.engOut) on.unshift('ENGINE OUT'); if (an.rpm) on.unshift('ROTOR RPM');
    _b206Text(g, on.length ? on.slice(0, 2).join(' · ') : 'NO CAUTIONS', sx + sw / 2, sy + sh - 10, 9, on.length ? '#ffb21a' : '#3fe060');
  }
  // ── NAV 화면 — 기수 위 지도: 거리 고리 · 비행계획 선 · 다음 지점(자홍) · 헤딩 버그 · DIS/BRG ──
  function _md5Nav(g, sx, sy, sw, sh, v, M) {
    const cx = sx + sw / 2, cy = sy + sh * 0.6, R = sw / 2 - MD5_GUT - 6, rng = MD5_RNG[M.rng], px = R / rng;
    g.save(); g.strokeStyle = '#5e6a60'; g.lineWidth = 1; g.setLineDash([3, 4]);
    g.beginPath(); g.arc(cx, cy, R / 2, 0, 7); g.stroke(); g.setLineDash([]); g.strokeStyle = '#cfd6cc'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
    for (let d = 0; d < 360; d += 10) { const a = (d - v.hdg - 90) * D2R, l = d % 30 === 0 ? 8 : 4;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.lineTo(cx + Math.cos(a) * (R - l), cy + Math.sin(a) * (R - l)); g.stroke();
      if (d % 90 === 0) _b206Text(g, ({ 0: 'N', 90: 'E', 180: 'S', 270: 'W' })[d], cx + Math.cos(a) * (R - 16), cy + Math.sin(a) * (R - 16), 10, '#fff'); }
    g.restore();
    _b206Text(g, String(rng / 2), cx + R / 2 * 0.72, cy - R / 2 * 0.72, 8, '#8a948a');
    // 헤딩 버그
    { const a = (normAS(v.hdgBug - v.hdg) - 90) * D2R; g.save(); g.fillStyle = '#ff40ff'; g.translate(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.rotate(a + Math.PI / 2); g.fillRect(-5, -2, 10, 6); g.restore(); }
    // 비행계획 — 기체 기준 (기수 위)
    const wps = (typeof S !== 'undefined' && S.wps) || [], pt = w => {
      const d = distance(S.lat, S.lon, w.lat, w.lon), b = (bearing(S.lat, S.lon, w.lat, w.lon) - S.hdg) * D2R;
      return [cx + Math.sin(b) * d * px, cy - Math.cos(b) * d * px, d, bearing(S.lat, S.lon, w.lat, w.lon)];
    };
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
    g.strokeStyle = '#e8e8e8'; g.lineWidth = 1.5; g.beginPath();
    wps.forEach((w, i) => { if (w && Number.isFinite(w.lat)) { const [x, y] = pt(w); if (i) g.lineTo(x, y); else g.moveTo(x, y); } }); g.stroke();
    wps.forEach((w, i) => { if (!(w && Number.isFinite(w.lat))) return; const [x, y] = pt(w), act = i === S.awp;
      g.fillStyle = act ? '#ff40ff' : '#e8e8e8'; g.beginPath(); g.moveTo(x, y - 5); g.lineTo(x + 5, y); g.lineTo(x, y + 5); g.lineTo(x - 5, y); g.closePath(); g.fill();
      _b206Text(g, String(w.ident || ''), x + 8, y - 8, 8, act ? '#ff40ff' : '#cfd6cc', true, 'left'); });
    g.restore();
    // 기체(가운데 · 위 향)
    g.save(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(cx, cy - 9); g.lineTo(cx - 6, cy + 7); g.lineTo(cx, cy + 3); g.lineTo(cx + 6, cy + 7); g.closePath(); g.fill(); g.restore();
    // 위 — 헤딩 · 다음 지점
    _b206Text(g, 'HDG ' + String(Math.round(((v.hdg % 360) + 360) % 360) || 360).padStart(3, '0'), sx + sw / 2, sy + 10, 11, '#fff');
    const aw = wps[S.awp];
    if (aw && Number.isFinite(aw.lat)) {
      const [, , d, b] = pt(aw);
      _b206Text(g, String(aw.ident || 'WPT'), sx + sw / 2, sy + 26, 11, '#ff40ff');
      _b206Text(g, `DIS ${d.toFixed(1)}NM  BRG ${String(Math.round(typeof toMag === 'function' ? toMag(b) : b)).padStart(3, '0')}`, sx + sw / 2, sy + 42, 9, '#fff');
      if (v.ias > 20) _b206Text(g, `ETE ${Math.round(d / v.ias * 60)} MIN`, sx + sw / 2, sy + 56, 9, '#cfd6cc');
    } else _b206Text(g, 'NO FLIGHT PLAN', sx + sw / 2, sy + 30, 10, '#8a948a');
    _b206Text(g, `RNG ${rng}NM`, sx + sw / 2, sy + sh - 10, 9, '#9fe3ff');
  }
  // ── SYS 화면 — 무게 · 무게중심 · 연료(시간) · 호버 여유 · 주의등 ──
  function _md5Sys(g, sx, sy, sw, sh, v, an) {
    let gw = NaN, cg = NaN, okCg = true, hc = null, gph = 0;
    try { gw = b206GrossWt(); cg = b206Cg(); okCg = b206CgOk(cg); } catch (e) { _swallow(e); }
    try { hc = b206HoverCheck(); } catch (e) { _swallow(e); }
    try { gph = b206FuelGph(); } catch (e) { _swallow(e); }
    const xl = sx + MD5_GUT + 4, xr = sx + sw - MD5_GUT - 4;
    const row = (t, val, y, col) => { _b206Text(g, t, xl, y, 9, '#9fe3ff', true, 'left'); _b206Text(g, val, xr, y, 10, col || '#fff', true, 'right'); };
    _b206Text(g, 'SYSTEM / W&B', sx + sw / 2, sy + 12, 11, '#fff');
    row('GROSS WT', Number.isFinite(gw) ? `${Math.round(gw)} LB` : '—', sy + 36, gw > 3000 ? '#ff4040' : '#fff');
    row('CG (ARM)', Number.isFinite(cg) ? `${cg.toFixed(1)} IN` : '—', sy + 56, okCg ? '#fff' : '#ff4040');
    row('FUEL', `${Math.round(v.gal)}G · ${Math.round(v.gal * 6.7)}LB`, sy + 76, v.gal < B206_LIM.fuelLow ? '#ffb21a' : '#fff');
    row('FUEL FLOW', `${gph.toFixed(1)} GPH`, sy + 96);
    row('ENDURANCE', gph > 0.5 ? `${Math.floor(v.gal / gph)}:${String(Math.round((v.gal / gph % 1) * 60)).padStart(2, '0')}` : '—', sy + 116);
    if (hc) { row('HIGE TQ', `${Math.round(hc.ige)}% (${hc.igeOk ? 'OK' : 'NO'})`, sy + 146, hc.igeOk ? '#3fe060' : '#ff4040');
      row('HOGE TQ', `${Math.round(hc.oge)}% (${hc.ogeOk ? 'OK' : 'NO'})`, sy + 166, hc.ogeOk ? '#3fe060' : '#ff4040');
      row('MAX TQ AVAIL', `${Math.round(hc.mta)}%`, sy + 186); }
    row('VNE', `${B206_LIM.vne} KIAS`, sy + 210);
    const cau = b206Cautions(v, an).filter(c => c[1]).map(c => c[0]);
    _b206Text(g, 'CAUTIONS', xl, sy + 238, 10, '#9fe3ff', true, 'left');
    (cau.length ? cau : ['NONE']).slice(0, 4).forEach((t, i) => _b206Text(g, t, xl + 4, sy + 256 + i * 14, 10, cau.length ? '#ffb21a' : '#3fe060', true, 'left'));
  }
  // 기종 전용 꾸밈 — 이 기종일 때만 붙는다(CSS 안에 역따옴표 · 역빗금 · '$'+'{' 금지)
  try { appStyleAdd('md500', String.raw``); } catch (e) { _swallow(e); }
  Object.assign(self, { md5Mfd, md5Geo, md500Hits, md500Press, md500Draw });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
