'use strict';
// ══════════════════════════════════════════════════════
// S-92A PFD — 세로 DU 한 장(그림 좌표 600×800 · 칸에 비율대로 맞춘다)
//   위   AFCS 모드 줄(FD · P · R · C · S) · 자세계(화면 폭 가득) 위에 둥근 속도계(왼쪽) · 둥근 고도계(오른쪽) ·
//        선택 고도 · 기압 · 전파고도(AGL) · OAT · GS
//   아래 왼쪽 원호 계기 셋(NR · TGT · Q — 엔진 1 · 2 바늘) · 가운데 HSI(나침반 장미 · 기수 칸 · HDG 표지 · 코스 화살 · CDI) ·
//        오른쪽 위 둥근 승강계 · 바람 · 항법 정보(FMS · 거리 · DTK · TTG)
//   값은 흰수리 PFD 와 같은 곳(S · engParams · selHdg · activeCrs · radarAltFt …)에서 읽는다.
//   03-pfd.js drawPFD 가 S-92 일 때 이것을 부른다 — PFD 창 · 조종석 DU · 3D 화면에 겹친 계기(pfd-ov-cvs)
// ══════════════════════════════════════════════════════
(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다
  const S92P_W = 600, S92P_H = 800;
  const _spV = (f, d) => { try { const v = f(); return v == null || (typeof v === 'number' && !Number.isFinite(v)) ? d : v; } catch (e) { return d; } };
  const _spF = (s, w = 'bold') => `${w} ${s}px Arial Narrow, Roboto Condensed, Arial, Helvetica, sans-serif`;
  const S92P_C = { sky: '#1e9be6', gnd: '#c8955a', grn: '#3ee05a', mag: '#ff4fb4', cyn: '#2ec8ff', wht: '#ffffff', yel: '#ffe23a', red: '#ff2a2a', dial: 'rgba(0,0,0,.82)' };

  // 칸(W×H)에 그림 좌표를 비율대로 맞춘다 — 남는 곳은 검게
  // 어느 DU 의 서브포맷 · 겹인가(opt.du · 63d-s92du.js — 없으면 기장 PFD) — 그린 뒤 '지금 다루는 DU' 를 되돌린다
  function s92PfdDraw(g, x0, y0, W, H, opt = {}) {
    const prev = typeof s92DuCur === 'function' ? s92DuCur() : null;
    if (typeof s92DuUse === 'function') s92DuUse(opt.du || 'du5');
    try { _s92PfdDraw(g, x0, y0, W, H, opt); } finally { if (prev && typeof s92DuUse === 'function') s92DuUse(prev); }
  }
  function _s92PfdDraw(g, x0, y0, W, H, opt) {
    const k = Math.min(W / S92P_W, H / S92P_H);
    g.save();
    g.fillStyle = '#000'; g.fillRect(x0, y0, W, H);
    g.translate(x0 + (W - S92P_W * k) / 2, y0 + (H - S92P_H * k) / 2); g.scale(k, k);
    g.beginPath(); g.rect(0, 0, S92P_W, S92P_H); g.clip();
    g.lineCap = 'round'; g.lineJoin = 'round';
    _s92pAtt(g);
    _s92pFdBars(g);
    _s92pFma(g);
    _s92pIas(g, 98, 206, 86);
    _s92pAlt(g, 502, 206, 86);
    _s92pAttTxt(g);
    _s92pEng(g);
    // 아래 서브포맷(63d-s92du.js s92du.pfdFmt) — FULL(둥근 HSI) · ARC(앞쪽 호) · HOVER(호버 속도 벡터) · COMP(비교 감시) · CAT A(이륙 성능)
    const D = typeof s92du !== 'undefined' ? s92du : null, fm0 = D ? D.pfdFmt : 'FULL';
    const fm = typeof s92SarPfdFmt === 'function' ? s92SarPfdFmt(fm0) : fm0;   // SAR 결합 접근 50kt 아래 — HOVER 로(63h)
    if (fm === 'HOVER') _s92pHover(g, 300, 588, 150);
    else if (fm === 'ARC') _s92pHsi(g, 300, 760, 290, true);
    else _s92pHsi(g, 300, 588, 150);
    _s92pVsi(g, 522, 430, 62);
    if (fm === 'COMP') _s92pComp(g); else if (fm === 'CATA') _s92pCatA(g); else _s92pNav(g, !opt.noKeys);
    if (D && D.cwm) { g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.font = _spF(15); g.fillStyle = S92P_C.cyn; g.fillText('CWM', 592, 376); }
    g.restore();
  }

  // ── 모드 줄 — 왼쪽 FD · 가운데 P(피치) · R(롤) · C(컬렉티브) · S(대기) ──
  // 63g-s92afcs.js s92AfcsFma — FD n(흰 · 결합 안 됨) · FDn CPL(초록 · 결합) · 2-CUE · 3-CUE · 무장(흰 · 아래 줄) · ATT(초록) · SAS(노랑)
  //   FD COUPLE 을 풀면 모드 이름이 흰색(명령 막대로만 남는다) · DC 전원이 없으면 비운다
  function _s92pFma(g) {
    g.fillStyle = '#000'; g.fillRect(0, 0, S92P_W, 56);
    const F = _spV(() => s92AfcsFma(), null); if (!F) return;
    const on = F.white ? S92P_C.wht : S92P_C.grn;
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillStyle = F.cpl ? S92P_C.grn : S92P_C.wht; g.font = _spF(F.cpl ? 20 : 24); g.fillText(F.fd, 62, 28);
    if (F.cue) { g.font = _spF(14); g.fillStyle = S92P_C.wht; g.fillText(F.cue, 62, 46); }
    const col = (x, tag, a, b) => { g.font = _spF(14); g.fillStyle = S92P_C.wht; g.fillText(tag, x - 34, 28);
      g.font = _spF(24); g.fillStyle = on; if (a) g.fillText(a, x, 28); if (b) { g.font = _spF(14); g.fillStyle = S92P_C.wht; g.fillText(b, x, 46); } };
    col(212, 'P', F.P, ''); col(330, 'R', F.R, F.Ra); col(446, 'C', F.C, F.Ca);
    g.font = _spF(18); g.fillStyle = F.att === 'ATT' ? S92P_C.grn : S92P_C.yel; g.fillText(F.att, 548, 28);
    if (F.S) { g.font = _spF(14); g.fillStyle = S92P_C.wht; g.fillText('S', 520, 48); g.font = _spF(16); g.fillStyle = on; g.fillText(F.S, 556, 48); }   // SAR 모드(63h)
  }
  // 비행지시 명령 막대(자홍) — 롤(세로 막대) · 피치(가로 막대) · 결합이면 AP 가 몰아 가운데로 모인다(63g s92AfcsFdCmd)
  function _s92pFdBars(g) {
    const C = _spV(() => s92AfcsFdCmd(), null); if (!C) return;
    const cx = 300, cy = 206, ppd = 6.2, x = cx + clamp(C.r, -25, 25) * 3.2, y = cy - clamp(C.p, -8, 8) * ppd;
    g.save(); g.beginPath(); g.rect(0, 56, S92P_W, 304); g.clip();
    g.strokeStyle = S92P_C.mag; g.lineWidth = 4; g.lineCap = 'butt';
    g.beginPath(); g.moveTo(x, cy - 70); g.lineTo(x, cy + 70); g.moveTo(cx - 90, y); g.lineTo(cx + 90, y); g.stroke();
    g.restore();
  }

  // ── 자세계 — 하늘 · 땅 · 피치 사다리 · 뱅크 눈금 · 기체 기호 ──
  function _s92pAtt(g) {
    const cx = 300, cy = 206, ppd = 6.2;
    const pit = _spV(() => S.pit, 0), bnk = _spV(() => S.bnk, 0);
    g.save(); g.beginPath(); g.rect(0, 56, S92P_W, 304); g.clip();
    g.translate(cx, cy); g.rotate(-bnk * D2R); g.translate(0, pit * ppd);
    g.fillStyle = S92P_C.sky; g.fillRect(-700, -900, 1400, 900);
    g.fillStyle = S92P_C.gnd; g.fillRect(-700, 0, 1400, 900);
    g.strokeStyle = S92P_C.wht; g.lineWidth = 2; g.beginPath(); g.moveTo(-700, 0); g.lineTo(700, 0); g.stroke();
    g.font = _spF(15); g.fillStyle = S92P_C.wht; g.textBaseline = 'middle';
    for (let d = -40; d <= 40; d += 5) {
      if (!d || Math.abs(d - pit) > 24) continue;
      const y = -d * ppd, w = d % 10 === 0 ? 44 : 18;
      g.lineWidth = 2; g.beginPath(); g.moveTo(-w, y); g.lineTo(w, y); g.stroke();
      if (d % 10 === 0) { g.textAlign = 'right'; g.fillText(String(Math.abs(d)), -w - 6, y); g.textAlign = 'left'; g.fillText(String(Math.abs(d)), w + 6, y); }
    }
    g.restore();
    // 뱅크 눈금(위 호) · 뱅크 지시(아래 삼각)
    g.save(); g.beginPath(); g.rect(0, 56, S92P_W, 304); g.clip();
    g.translate(cx, cy); g.strokeStyle = S92P_C.wht; g.fillStyle = S92P_C.wht; g.lineWidth = 2;
    const R = 118;
    [-60, -45, -30, -20, -10, 10, 20, 30, 45, 60].forEach(a => {
      g.save(); g.rotate(a * D2R);
      if (Math.abs(a) === 45) { g.beginPath(); g.moveTo(0, -R); g.lineTo(-5, -R - 10); g.lineTo(5, -R - 10); g.closePath(); g.lineWidth = 1.6; g.stroke(); }
      else { g.beginPath(); g.moveTo(0, -R); g.lineTo(0, -R - (Math.abs(a) % 30 === 0 ? 16 : 9)); g.stroke(); }
      g.restore();
    });
    g.beginPath(); g.moveTo(0, -R); g.lineTo(-9, -R - 15); g.lineTo(9, -R - 15); g.closePath(); g.fill();   // 0° 표지
    g.save(); g.rotate(-bnk * D2R);
    g.beginPath(); g.moveTo(0, -R + 2); g.lineTo(-9, -R + 16); g.lineTo(9, -R + 16); g.closePath(); g.fill();
    g.restore();
    // 기체 기호 — 가운데 점 · 양쪽 날개(검은 테 · 흰 속)
    g.lineWidth = 7; g.strokeStyle = '#000';
    const wing = s => { g.beginPath(); g.moveTo(s * 34, 0); g.lineTo(s * 78, 0); g.lineTo(s * 78, 9); g.stroke(); };
    wing(-1); wing(1);
    g.lineWidth = 3.4; g.strokeStyle = S92P_C.wht; wing(-1); wing(1);
    g.fillStyle = '#000'; g.fillRect(-6, -6, 12, 12); g.fillStyle = S92P_C.wht; g.fillRect(-4, -4, 8, 8);
    g.restore();
    // 자세계 아래 테
    g.fillStyle = '#000'; g.fillRect(0, 360, S92P_W, 4);
  }

  // 둥근 계기 바탕(검은 원 · 흰 테)
  function _s92pFace(g, cx, cy, r) {
    g.fillStyle = S92P_C.dial; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.5; g.stroke();
  }
  function _s92pNeedle(g, cx, cy, a, r, w, col) {
    g.save(); g.translate(cx, cy); g.rotate(a);
    g.fillStyle = col; g.beginPath(); g.moveTo(-w, 6); g.lineTo(-w * .6, -r); g.lineTo(0, -r - 8); g.lineTo(w * .6, -r); g.lineTo(w, 6); g.closePath(); g.fill();
    g.restore();
  }
  // 숫자 칸(굴러가는 숫자처럼 — 큰 글자 · 작은 끝자리)
  function _s92pBox(g, x, y, w, h, big, small) {
    g.fillStyle = '#000'; g.fillRect(x, y, w, h); g.strokeStyle = S92P_C.wht; g.lineWidth = 1.6; g.strokeRect(x, y, w, h);
    g.fillStyle = S92P_C.wht; g.textBaseline = 'middle';
    if (small != null) {
      g.textAlign = 'right'; g.font = _spF(h * .72); g.fillText(big, x + w * .62, y + h / 2 + 1);
      g.font = _spF(h * .46); g.textAlign = 'left'; g.fillText(small, x + w * .64, y + h / 2 + 1);
    } else { g.textAlign = 'center'; g.font = _spF(h * .72); g.fillText(big, x + w / 2, y + h / 2 + 1); }
  }

  // ── 둥근 속도계 — 0 이 맨 위 · 한 바퀴 0~240kt 의 300° · 숫자 20 마다 · VNE 빨간 띠 ──
  function _s92pIas(g, cx, cy, r) {
    const v = Math.max(0, _spV(() => S.spd, 0)), ang = s => (-150 + Math.min(240, s) * 300 / 240) * D2R;
    _s92pFace(g, cx, cy, r);
    g.strokeStyle = S92P_C.red; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, r - 5, ang(165) - Math.PI / 2, ang(240) - Math.PI / 2); g.stroke();
    g.strokeStyle = S92P_C.yel; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, r - 5, ang(150) - Math.PI / 2, ang(165) - Math.PI / 2); g.stroke();
    g.strokeStyle = S92P_C.wht; g.fillStyle = S92P_C.wht; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = _spF(15);
    for (let s = 0; s <= 240; s += 10) {
      const a = ang(s), sn = Math.sin(a), cs = -Math.cos(a), L = s % 20 === 0 ? 13 : 7;
      g.lineWidth = s % 20 === 0 ? 2.2 : 1.4; g.beginPath(); g.moveTo(cx + sn * (r - 2), cy + cs * (r - 2)); g.lineTo(cx + sn * (r - 2 - L), cy + cs * (r - 2 - L)); g.stroke();
      if (s % 40 === 0 && s < 240) g.fillText(String(s), cx + sn * (r - 27), cy + cs * (r - 27));
    }
    // IAS 선택 표지(자홍)
    const sel = _spV(() => selSpd, null), on = _spV(() => iasModeOn(), false);
    if (sel != null) { const a = ang(sel); g.save(); g.translate(cx, cy); g.rotate(a); g.fillStyle = on ? S92P_C.mag : '#7a3a62'; g.fillRect(-5, -r - 2, 10, 9); g.restore(); }
    g.font = _spF(12); g.fillStyle = S92P_C.wht; g.fillText('KTS', cx, cy - 30);
    _s92pNeedle(g, cx, cy, ang(v), r - 10, 4.5, S92P_C.wht);
    _s92pBox(g, cx - 4, cy - 16, 44, 32, String(Math.floor(v / 10)), String(Math.floor(v % 10)));
    if (on && sel != null) { g.fillStyle = S92P_C.mag; g.font = _spF(17); g.textAlign = 'center'; g.fillText(`${Math.round(sel)} IAS`, cx, 76); }
  }

  // ── 둥근 고도계 — 바늘 한 바퀴 1000ft · 숫자 0~9(백 ft) · 숫자 칸(천 · 백 · 끝 20 단위) ──
  function _s92pAlt(g, cx, cy, r) {
    const alt = _spV(() => altInd() * (typeof A_CV === 'function' ? A_CV() : 1), 0);   // 계기 고도(BARO)
    _s92pFace(g, cx, cy, r);
    g.strokeStyle = S92P_C.wht; g.fillStyle = S92P_C.wht; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = _spF(17);
    for (let i = 0; i < 50; i++) {
      const a = i * Math.PI * 2 / 50, sn = Math.sin(a), cs = -Math.cos(a), big = i % 5 === 0;
      g.lineWidth = big ? 2.4 : 1.3; g.beginPath(); g.moveTo(cx + sn * (r - 2), cy + cs * (r - 2)); g.lineTo(cx + sn * (r - (big ? 14 : 8)), cy + cs * (r - (big ? 14 : 8))); g.stroke();
      if (big) g.fillText(String(i / 5), cx + sn * (r - 26), cy + cs * (r - 26));
    }
    // 선택 고도 표지(시안 — ALTP)
    const sa = _spV(() => selAlt, null);
    if (sa != null) { const a = (((sa % 1000) + 1000) % 1000) / 1000 * Math.PI * 2; g.save(); g.translate(cx, cy); g.rotate(a); g.fillStyle = S92P_C.cyn; g.fillRect(-5, -r - 2, 10, 9); g.restore(); }
    g.font = _spF(12); g.fillStyle = S92P_C.wht; g.fillText(typeof unitAlt !== 'undefined' && unitAlt === 'm' ? 'METERS' : 'FEET', cx, cy - 30);
    _s92pNeedle(g, cx, cy, (((alt % 1000) + 1000) % 1000) / 1000 * Math.PI * 2, r - 10, 4.5, S92P_C.wht);
    const a20 = Math.round(Math.abs(alt) / 20) * 20, th = Math.floor(a20 / 1000), hu = Math.floor((a20 % 1000) / 100), tw = String(a20 % 100).padStart(2, '0');
    g.fillStyle = '#000'; g.fillRect(cx - 40, cy - 16, 76, 32); g.strokeStyle = S92P_C.wht; g.lineWidth = 1.6; g.strokeRect(cx - 40, cy - 16, 76, 32);
    g.fillStyle = S92P_C.wht; g.textBaseline = 'middle'; g.textAlign = 'right'; g.font = _spF(24); g.fillText((alt < 0 ? '-' : '') + String(th), cx - 8, cy + 1);
    g.font = _spF(24); g.fillText(String(hu), cx + 8, cy + 1);
    g.font = _spF(15); g.textAlign = 'left'; g.fillText(tw, cx + 10, cy + 1);
  }

  // ── 자세계 둘레 글자 — 선택 고도 · 최저 고도 · 기압 · 전파고도(AGL) · OAT · GS ──
  function _s92pAttTxt(g) {
    g.textBaseline = 'alphabetic';
    const sa = _spV(() => selAlt, null);
    g.font = _spF(15); g.textAlign = 'center';
    g.fillStyle = S92P_C.wht; g.fillText('ALTP', 456, 74); g.fillStyle = S92P_C.cyn; g.fillText(sa != null ? String(Math.round(sa)) : '----', 456, 90);
    const crht = _spV(() => selCrht, null);
    g.fillStyle = '#d6c23a'; g.fillText('RALT', 556, 74); g.fillText(crht != null ? String(Math.round(crht)) : '---', 556, 90);
    const q = (typeof window._qnhHpa === 'number' && Number.isFinite(window._qnhHpa)) ? window._qnhHpa : 1013.25;
    const inHg = typeof pfdBaroUnit !== 'undefined' && pfdBaroUnit === 'IN';
    g.fillStyle = S92P_C.grn; g.font = _spF(17); g.textAlign = 'right';
    g.fillText(inHg ? `${(q / 33.8639).toFixed(2)} IN` : `${Math.round(q)} HPA`, 592, 330);
    const ra = _spV(() => radarAltFt(), null), raMax = _spV(() => RA_MAX_FT, 2500);
    if (ra != null && ra <= raMax) {
      g.fillStyle = S92P_C.wht; g.font = _spF(26); g.textAlign = 'right'; g.fillText(String(Math.round(ra * _spV(() => A_CV(), 1))), 470, 338);
      g.font = _spF(14); g.fillText('AGL', 470, 354);
    }
    const oat = _spV(() => oatNowC(), 15), gs = _spV(() => groundSpdKt(), _spV(() => S.spd, 0));
    g.fillStyle = S92P_C.wht; g.font = _spF(15); g.textAlign = 'left'; g.fillText('OAT', 10, 340); g.fillText('GS', 104, 340);
    g.font = _spF(21); g.fillText(`${Math.round(oat)}°C`, 42, 340); g.fillText(String(Math.round(gs)), 126, 340);
  }

  // ── 왼쪽 원호 계기 셋 — NR(로터) · TGT · Q(토크) · 엔진 1 · 2 바늘 ──
  function _s92pArc(g, cx, cy, r, lo, hi, bands, vals, lab, txt) {
    // 110° → 325°: 왼쪽 아래 → 위 → 오른쪽 위(오른쪽 아래가 열린 호 · 글자 자리) · 그리기는 02b-gauges.js glassDial
    const tag = (a, t) => {   // 바늘 가운데의 검은 원 · 엔진 번호(하나면 R)
      g.fillStyle = '#000'; g.beginPath(); g.arc(cx + Math.cos(a) * r * .55, cy + Math.sin(a) * r * .55, 8, 0, Math.PI * 2); g.fill();
      g.fillStyle = S92P_C.wht; g.font = _spF(12); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(t, cx + Math.cos(a) * r * .55, cy + Math.sin(a) * r * .55 + 1);
    };
    const needles = vals.map((v, i) => v == null ? null : { v, r0: r * .2, r1: r - 4, w: 3, col: S92P_C.wht, after: a => tag(a, vals.length > 1 ? String(i + 1) : 'R') }).filter(n => n);
    glassDial(g, cx, cy, r, { a0: 110 * D2R, span: 215 * D2R, lo, hi, ring: [S92P_C.wht, 3], bands, bandR: r - 6, bandW: 7, needles });
    g.textBaseline = 'alphabetic'; g.textAlign = 'center'; g.fillStyle = S92P_C.wht; g.font = _spF(15); g.fillText(lab, cx + r * 1.05, cy + 22);
    g.fillStyle = S92P_C.grn; g.font = _spF(22); g.fillText(txt, cx + r * 1.05, cy + 46);
  }
  function _s92pEng(g) {
    const P = _spV(() => engParams(), { e1: { tq: 0, tgt: 0, np: 0 }, e2: { tq: 0, tgt: 0, np: 0 }, nr: 100 });
    const nr = P.nr || 0;
    _s92pArc(g, 62, 438, 52, 0, 120, [[96, 105, S92P_C.grn], [105, 120, S92P_C.red], [0, 91, '#2b2b2b']], [nr], 'R', String(Math.round(nr)));
    _s92pArc(g, 62, 562, 52, 0, 1000, [[300, 855, S92P_C.grn], [855, 903, S92P_C.yel], [903, 1000, S92P_C.red]], [P.e1.tgt, P.e2.tgt], '1 TGT 2', `${Math.round(P.e1.tgt)} ${Math.round(P.e2.tgt)}`);
    _s92pArc(g, 62, 686, 52, 0, 140, [[0, 100, S92P_C.grn], [100, 120, S92P_C.yel], [120, 140, S92P_C.red]], [P.e1.tq, P.e2.tq], '1 Q 2', `${Math.round(P.e1.tq)} ${Math.round(P.e2.tq)}`);
  }

  // ── HSI — 나침반 장미(기수 위) · 기수 칸 · HDG 표지(시안) · 코스 화살 · CDI · 기체 기호 ──
  function _s92pHsi(g, cx, cy, r, arc = false) {
    const hdg = _spV(() => hdgInd(), _spV(() => S.hdg, 0)), H = _spV(() => toMag(hdg), hdg), D = D2R;
    g.save();
    if (arc) { g.beginPath(); g.rect(118, 400, 352, 372); g.clip(); }   // ARC — 앞쪽 호만(왼쪽 엔진 호 · 오른쪽 항법 글자 사이)
    // 겹(OVLY ▸ — 63d-s92du.js): EGPWS 지형 · WXR 기상 · TCAS 표적(HSI 거리 6NM)
    const P = typeof s92du !== 'undefined' ? s92du.povl : null;
    if (P && typeof _s92dLayer === 'function') {
      if (P.egpws) _s92dLayer(g, 'TER', cx, cy, r, 6, _spV(() => S.alt, 0), hdg, false);
      else if (P.wxr) _s92dLayer(g, 'WXR', cx, cy, r, 6, 0, hdg, false);
      if (P.tcas && typeof _s92dTfc === 'function') { g.save(); g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.clip(); _s92dTfc(g, cx, cy, r / 6, hdg); g.restore(); }
    }
    g.translate(cx, cy);
    g.strokeStyle = S92P_C.wht; g.fillStyle = S92P_C.wht; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.save(); g.rotate(-H * D);
    for (let d = 0; d < 360; d += 5) {
      const L = d % 10 === 0 ? 16 : 9; g.lineWidth = d % 10 === 0 ? 2.2 : 1.4;
      g.save(); g.rotate(d * D); g.beginPath(); g.moveTo(0, -r); g.lineTo(0, -r + L); g.stroke();
      if (d % 30 === 0) { g.font = _spF(d % 90 === 0 ? 24 : 20); g.fillText(d % 90 === 0 ? 'NESW'[d / 90] : String(d / 10), 0, -r + 34); }
      g.restore();
    }
    g.restore();
    // 45° 마다 바깥 표지
    for (let d = 45; d < 360; d += 45) { if (d === 180) continue; g.save(); g.rotate(d * D); g.beginPath(); g.moveTo(0, -r - 4); g.lineTo(-5, -r - 14); g.lineTo(5, -r - 14); g.closePath(); g.fill(); g.restore(); }
    // HDG 표지
    const sh = _spV(() => toMag(selHdg), null), hon = _spV(() => hdgSelOn, false);
    if (sh != null) { g.save(); g.rotate((sh - H) * D); g.fillStyle = hon ? S92P_C.cyn : '#2a7a96';
      g.beginPath(); g.moveTo(-10, -r - 2); g.lineTo(10, -r - 2); g.lineTo(10, -r + 9); g.lineTo(3, -r + 9); g.lineTo(0, -r + 3); g.lineTo(-3, -r + 9); g.lineTo(-10, -r + 9); g.closePath(); g.fill(); g.restore(); }
    // 코스 화살 · CDI
    const fms = _spV(() => navSrc, 'FMS') === 'FMS', crs = _spV(() => activeCrs(), null);
    if (crs != null) {
      let dev = 0;
      try {
        if (fms && S.awp >= 0 && S.awp < S.wps.length) dev = clamp(-courseXtk(activeCourseLine()) / rnp, -1, 1);
        else if (!fms && navLat !== null) { const dd = normAS(bearing(navLat, navLon, S.lat, S.lon) - normA(vorObsCrs + 180)); dev = clamp(Math.sin(dd * D) / Math.sin(15 * D), -1, 1); }
      } catch (e) { _swallow(e); }
      const col = fms ? S92P_C.mag : S92P_C.grn, gap = r * .22;
      g.save(); g.rotate((_spV(() => toMag(crs), crs) - H) * D);
      g.strokeStyle = S92P_C.wht; g.lineWidth = 2;
      for (const i of [-2, -1, 1, 2]) { g.beginPath(); g.arc(i * gap, 0, 5, 0, Math.PI * 2); g.stroke(); }
      g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 5;
      g.beginPath(); g.moveTo(0, -r * .85 + 18); g.lineTo(0, -r * .32); g.stroke();
      g.beginPath(); g.moveTo(0, -r * .85); g.lineTo(-10, -r * .85 + 20); g.lineTo(10, -r * .85 + 20); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(0, r * .32); g.lineTo(0, r * .85); g.stroke();
      g.beginPath(); g.moveTo(dev * 2 * gap, -r * .3); g.lineTo(dev * 2 * gap, r * .3); g.stroke();
      g.restore();
    }
    // 기체 기호
    g.strokeStyle = S92P_C.wht; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, -20); g.lineTo(0, 22); g.moveTo(-18, -2); g.lineTo(18, -2); g.moveTo(-8, 18); g.lineTo(8, 18); g.stroke();
    // 기수 칸(위)
    g.fillStyle = '#000'; g.fillRect(-30, -r - 46, 60, 30); g.strokeStyle = S92P_C.wht; g.lineWidth = 2; g.strokeRect(-30, -r - 46, 60, 30);
    g.fillStyle = S92P_C.wht; g.font = _spF(24); g.fillText(String(Math.round(H) % 360 || 360).padStart(3, '0'), 0, -r - 30);
    g.fillStyle = S92P_C.mag; g.beginPath(); g.moveTo(0, -r + 1); g.lineTo(-9, -r - 13); g.lineTo(9, -r - 13); g.closePath(); g.fill();
    if (P && (P.egpws || P.wxr || P.tcas)) { g.font = _spF(15); g.textAlign = 'left'; g.fillStyle = P.egpws ? S92P_C.grn : P.wxr ? S92P_C.grn : S92P_C.cyn;
      g.textAlign = 'center'; g.fillText([P.egpws ? 'TERR' : P.wxr ? 'WX' : '', P.tcas ? 'TFC' : ''].filter(Boolean).join(' '), arc ? -r * .55 : 0, arc ? -r * .45 : r * .52); }
    g.restore();
  }
  // 호버 기준점(HOV POS — 01-state.js hoverPosLat/Lon)까지 — 기체 축(앞 · 오른쪽 ft) · 거리. 기준점이 없으면 null
  function s92HoverRef() {
    if (typeof hoverPosOn === 'undefined' || !hoverPosOn || !Number.isFinite(hoverPosLat) || !Number.isFinite(hoverPosLon)) return null;
    const FT = 6076.12 * 60, D = D2R, h = (Number.isFinite(S.hdg) ? S.hdg : 0) * D;
    const dN = (hoverPosLat - S.lat) * FT, dE = (hoverPosLon - S.lon) * FT * Math.cos(S.lat * D);
    const fwd = dN * Math.cos(h) + dE * Math.sin(h), rt = -dN * Math.sin(h) + dE * Math.cos(h);
    return { fwd, rt, dist: Math.hypot(fwd, rt) };
  }
  const S92_HOV_REF_FT = 100;   // HOVER 화면 바깥 고리 = 기준점까지 100ft(안 고리 50ft)
  // HOVER — 호버 속도 벡터(기체 축 · 위가 앞) · 고리 10 · 20kt · 땅속도 · 전파고도
  //   HOV POS(호버 위치)를 걸면 기준점(초록 네모)과 드리프트(거리 · 앞뒤 · 좌우 ft)를 함께 — 고리 50 · 100ft
  function _s92pHover(g, cx, cy, r) {
    if (typeof s92SarHovDraw === 'function' && s92SarHovDraw(g, cx, cy, r)) return;   // SAR 모드 HOV 쪽(63h-s92sar.js)
    const hdg = _spV(() => S.hdg, 0), D = D2R;
    let fw = 0, rt = 0;
    try {
      const w = effectiveWindSpd(), vT = tasKt(S.spd), wt = (windDir + 180) * D, h = hdg * D;
      const gN = vT * Math.cos(h) + w * Math.cos(wt), gE = vT * Math.sin(h) + w * Math.sin(wt);
      fw = gN * Math.cos(h) + gE * Math.sin(h); rt = -gN * Math.sin(h) + gE * Math.cos(h);
    } catch (e) { _swallow(e); }
    g.save(); g.translate(cx, cy);
    g.strokeStyle = S92P_C.wht; g.lineWidth = 2;
    [0.5, 1].forEach(f => { g.beginPath(); g.arc(0, 0, r * f, 0, Math.PI * 2); g.stroke(); });
    g.setLineDash([6, 6]); g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.moveTo(0, -r); g.lineTo(0, r); g.stroke(); g.setLineDash([]);
    g.fillStyle = S92P_C.wht; g.font = _spF(15); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText('10', r * 0.5 * 0.72 + 4, -r * 0.5 * 0.72); g.fillText('20', r * 0.72 + 4, -r * 0.72);
    // 벡터 — 20kt 가 바깥 고리 · 넘으면 끝에 화살
    const k = r / 20, vx = rt * k, vy = -fw * k, L = Math.hypot(vx, vy), cl = L > r ? r / L : 1, ex = vx * cl, ey = vy * cl;
    g.strokeStyle = S92P_C.mag; g.fillStyle = S92P_C.mag; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(ex, ey); g.stroke();
    if (L > 6) { const a = Math.atan2(ey, ex); g.beginPath(); g.moveTo(ex + Math.cos(a) * 6, ey + Math.sin(a) * 6); g.lineTo(ex + Math.cos(a + 2.5) * 14, ey + Math.sin(a + 2.5) * 14); g.lineTo(ex + Math.cos(a - 2.5) * 14, ey + Math.sin(a - 2.5) * 14); g.closePath(); g.fill(); }
    g.strokeStyle = S92P_C.wht; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -16); g.lineTo(0, 16); g.moveTo(-14, 0); g.lineTo(14, 0); g.stroke();
    const H = _spV(() => toMag(hdg), hdg);
    g.fillStyle = '#000'; g.fillRect(-30, -r - 46, 60, 30); g.strokeStyle = S92P_C.wht; g.lineWidth = 2; g.strokeRect(-30, -r - 46, 60, 30);
    g.fillStyle = S92P_C.wht; g.font = _spF(24); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(Math.round(H) % 360 || 360).padStart(3, '0'), 0, -r - 30);
    g.textBaseline = 'alphabetic'; g.font = _spF(17); g.fillStyle = S92P_C.cyn; g.textAlign = 'left'; g.fillText('HOVER', -r - 10, r + 6);
    g.fillStyle = S92P_C.wht; g.textAlign = 'right'; g.fillText(`GS ${Math.round(Math.hypot(fw, rt))} KT`, r + 10, r + 6);
    // 기준점 · 드리프트(HOV POS)
    const R = s92HoverRef();
    if (R) {
      const q = r / S92_HOV_REF_FT, px = R.rt * q, py = -R.fwd * q, Lr = Math.hypot(px, py), out = Lr > r, c2 = out ? r / Lr : 1;
      const gx = px * c2, gy = py * c2, col = R.dist < 20 ? S92P_C.grn : R.dist < 60 ? S92P_C.yel : S92P_C.red;
      g.strokeStyle = col; g.lineWidth = 3;
      if (out) { const a = Math.atan2(gy, gx); g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx - Math.cos(a - 0.5) * 14, gy - Math.sin(a - 0.5) * 14); g.moveTo(gx, gy); g.lineTo(gx - Math.cos(a + 0.5) * 14, gy - Math.sin(a + 0.5) * 14); g.stroke(); }
      else g.strokeRect(gx - 9, gy - 9, 18, 18);
      g.font = _spF(15); g.fillStyle = col; g.textAlign = 'left';
      g.fillText(`REF ${Math.round(R.dist)} FT`, -r - 10, -r - 8);
      g.fillStyle = S92P_C.wht; g.textAlign = 'right';
      g.fillText(`${R.fwd >= 0 ? 'FWD' : 'AFT'} ${Math.abs(Math.round(R.fwd))}  ${R.rt >= 0 ? 'R' : 'L'} ${Math.abs(Math.round(R.rt))}`, r + 10, -r - 8);
      g.font = _spF(13); g.fillStyle = S92P_C.wht; g.textAlign = 'left'; g.fillText('50', r * 0.5 * 0.72 + 4, r * 0.5 * 0.72 + 14); g.fillText('100 FT', r * 0.72 + 4, r * 0.72 + 14);
    }
    g.restore();
  }
  // COMP — 두 계통 값 견주기(AHRS · ADC) · 어긋나면 노랑
  function _s92pComp(g) {
    const x = 462, row = (i, n, a, b, tol) => { const y = 574 + i * 30, bad = Math.abs(a - b) > tol;
      g.textAlign = 'left'; g.fillStyle = S92P_C.wht; g.font = _spF(16); g.fillText(n, x, y);
      g.textAlign = 'right'; g.fillStyle = bad ? S92P_C.yel : S92P_C.grn; g.font = _spF(17); g.fillText(`${Math.round(a)}  ${Math.round(b)}`, 594, y); };
    g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = S92P_C.cyn; g.font = _spF(17); g.fillText('COMP  1   2', x, 546);
    // 연습기는 두 계통이 같은 값을 준다(센서 고장 훈련이 생기면 2번 값을 따로 받는다) — 허용 차를 넘으면 노랑
    [['HDG', () => toMag(S.hdg), 6], ['PIT', () => S.pit, 4], ['ROL', () => S.bnk, 4], ['IAS', () => S.spd, 10], ['ALT', () => S.alt, 200], ['RA', () => radarAltFt(), 50]]
      .forEach(([n, f, tol], i) => { const v = _spV(f, 0); row(i, n, v, v, tol); });
  }
  // CAT A — 1등급 성능 이륙 · 착륙 기준(연습용 — 실제 값은 비행교범 CAT A 절을 따른다)
  function _s92pCatA(g) {
    const x = 462, ra = _spV(() => radarAltFt(), 0), ias = _spV(() => S.spd, 0);
    g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = S92P_C.cyn; g.font = _spF(18); g.fillText('CAT A', x, 548);
    g.font = _spF(14); g.fillStyle = S92P_C.wht; g.fillText('CLEAR HELIPORT', x, 568);
    [['TDP', '35 FT', ra >= 35], ['VTOSS', '35 KT', ias >= 35], ['VY', '80 KT', ias >= 80], ['LDP', '100 FT', ra >= 100]].forEach(([n, v, ok], i) => {
      const y = 600 + i * 30; g.textAlign = 'left'; g.fillStyle = S92P_C.wht; g.font = _spF(16); g.fillText(n, x, y);
      g.textAlign = 'right'; g.fillStyle = ok ? S92P_C.grn : S92P_C.mag; g.font = _spF(18); g.fillText(v, 594, y); });
  }

  // ── 둥근 승강계 — 0 이 9시 · 위로 오름(1 2 3 4 천 ft/min) ──
  function _s92pVsi(g, cx, cy, r) {
    const vs = _spV(() => S.vs, 0), ang = v => { const s = Math.sign(v), a = Math.min(4000, Math.abs(v)); return (-90 + s * (a <= 1000 ? a * 0.06 : 60 + (a - 1000) * 0.025)) * D2R; };   // ±4000 이 9시에서 ±135°
    g.strokeStyle = S92P_C.wht; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r, Math.PI / 4, Math.PI * 7 / 4); g.stroke();
    g.fillStyle = S92P_C.wht; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = _spF(15);
    for (const v of [-4000, -3000, -2000, -1000, -500, 0, 500, 1000, 2000, 3000, 4000]) {
      const a = ang(v), sn = Math.sin(a), cs = -Math.cos(a), big = v % 1000 === 0;
      g.lineWidth = big ? 2.4 : 1.4; g.beginPath(); g.moveTo(cx + sn * r, cy + cs * r); g.lineTo(cx + sn * (r - (big ? 12 : 7)), cy + cs * (r - (big ? 12 : 7))); g.stroke();
      if (big && v) g.fillText(String(Math.abs(v) / 1000), cx + sn * (r - 22), cy + cs * (r - 22));
    }
    const a = ang(vs);
    g.strokeStyle = S92P_C.wht; g.lineWidth = 4; g.beginPath(); g.moveTo(cx + Math.sin(a) * 8, cy - Math.cos(a) * 8); g.lineTo(cx + Math.sin(a) * (r - 4), cy - Math.cos(a) * (r - 4)); g.stroke();
    g.font = _spF(24); g.fillText(Math.abs(vs) < 50 ? '0' : String(Math.round(vs / 50) * 50), cx + 4, cy);
  }

  // ── 오른쪽 항법 글자 — 바람 · 항법 원천(FMS · NAV) · 다음 점 · 거리 · DTK · TTG ──
  function _s92pNav(g, keys = true) {
    const ws = _spV(() => windSpd, 0), wd = _spV(() => windDir, 0);
    g.textBaseline = 'alphabetic'; g.textAlign = 'right'; g.fillStyle = S92P_C.wht; g.font = _spF(22); g.fillText(String(Math.round(ws)), 404, 416);
    { const a = (wd + 180 - _spV(() => S.hdg, 0)) * D2R, x = 424, y = 408; g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = S92P_C.wht; g.fillStyle = S92P_C.wht; g.lineWidth = 2.4;
      g.beginPath(); g.moveTo(0, 12); g.lineTo(0, -8); g.stroke(); g.beginPath(); g.moveTo(0, -14); g.lineTo(-6, -4); g.lineTo(6, -4); g.closePath(); g.fill(); g.restore(); }
    const fms = _spV(() => navSrc, 'FMS') === 'FMS', src = _spV(() => navSrc, 'FMS');
    let id = '----', dist = null, dtk = null;
    try {
      if (fms && S.awp >= 0 && S.awp < S.wps.length) { const w = S.wps[S.awp]; id = String(w.name || w.id || w.ident || 'WPT').slice(0, 6); dist = distance(S.lat, S.lon, w.lat, w.lon); }
      else if (!fms && navLat !== null) { id = src; dist = distance(S.lat, S.lon, navLat, navLon); }
      dtk = toMag(activeCrs());
    } catch (e) { _swallow(e); }
    const col = fms ? S92P_C.mag : S92P_C.grn, x = 470;
    // SAR 모드가 표적으로 몰면 NAV 소스는 MOT · ATPT(HOOK) · 거리(63h-s92sar.js) — 모드가 끝나면 FMS 로 돌아온다
    const SR = typeof s92SarNavSrc === 'function' ? s92SarNavSrc() : null;
    if (SR) { id = SR.hook ? 'HOOK' : SR.src === 'MOT' ? 'MARK' : id; dist = SR.nm; dtk = null; }
    g.textAlign = 'left';
    g.fillStyle = SR ? S92P_C.mag : col; g.font = _spF(19); g.fillText(SR ? SR.src : fms ? 'FMS' : src, x, 560);
    g.font = _spF(19); g.fillText(dist != null ? `${dist.toFixed(SR ? 2 : 1)} NM` : '--.- NM', x, 582);
    g.fillStyle = SR && SR.hook ? S92P_C.grn : S92P_C.wht; g.font = _spF(19); g.fillText(id, x, 640);
    g.font = _spF(17); g.fillText(`DTK ${dtk != null ? String(Math.round(dtk) % 360 || 360).padStart(3, '0') : '---'}`, x, 664);
    const gs = _spV(() => groundSpdKt(), _spV(() => S.spd, 0));
    let ttg = '--:--';
    if (dist != null && gs > 5) { const m = dist / gs * 60; ttg = `${Math.floor(m)}:${String(Math.round((m % 1) * 60)).padStart(2, '0')}`; }
    g.font = _spF(15); g.fillText('TTG', x, 690); g.font = _spF(21); g.fillText(ttg, x + 34, 690);
    // 아래 소프트키 이름(DU 베젤 키 이름은 63d-s92du.js 가 그린다 — noKeys)
    if (!keys) return;
    g.fillStyle = '#000'; g.fillRect(0, 772, S92P_W, 28);
    g.font = _spF(14); g.textAlign = 'center'; g.fillStyle = S92P_C.wht;
    [['HSI', 88], ['ARC', 160], ['HOVER', 232], ['NAV SRC', 330], ['BRG', 410], ['ET', 500]].forEach(([t, xx]) => { g.strokeStyle = S92P_C.wht; g.lineWidth = 1; g.strokeRect(xx - 30, 778, 60, 18); g.fillText(t, xx, 791); });
  }
  Object.assign(self, { _spV, _spF, S92P_C, s92PfdDraw, _s92pFma, s92HoverRef, _s92pHover, _s92pNav });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)
})();
