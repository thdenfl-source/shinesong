'use strict';
// ══════════════════════════════════════════════════════
// 37d-msnwin.js — 전탐석 해도 바탕 · NAVI 지도 칸 · 호이스트 카메라 · Vendor 창 · 레이더 메뉴 키보드 · AIS 찾기 — 37b-msnview.js 에서 나눈 조각(26)
//   차례: 37-mission.js → 37c-msn-light.js → 37a-dvr.js → 37b-msnview.js → 37d-msnwin.js(맨 끝 — 화면 박자 · 등록을 건다)
//   맨 위에서 읽히는 동안 부르는 함수(msnStep · msnShow · msnPanelSync · msnAct …)는 이 파일이나 앞 조각에 있다.
// ══════════════════════════════════════════════════════
// ── 해도 바탕(CHART · MAP 메뉴 · S-92 레이더 DU 첫 단추) — 기종 공통 ──
//   바탕: Esri Ocean Base(수심 · 해저 지형 · 해안 · 지명) · 그 위: OpenSeaMap 항로표지(부표 · 등대 · 항로 · 묘박지)
//   레이더와 같은 축척(rdr.rng 가 부채꼴 반지름) · 기수 위(heading-up)로 돌린다 · 레이더가 잘 보이게 어둡게 깐다
//   해도는 화면 전체(W×H)에 깐다 — 레이더 반사는 부채꼴(거리 호 = 레이더 반경) 안에만
//   타일은 CORS 로 받는다(DVR 이 레이더 그림을 저장할 때 캔버스가 '오염'되지 않게) · 받는 동안은 넓은 단계 그림을 늘려 메운다
const _rdcTiles = new Map();
const RDR_CHART_L = [
  { id: 'b', zMax: 13, url: (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/Ocean/World_Ocean_Base/MapServer/tile/${z}/${y}/${x}`, a: 0.62 },
  { id: 's', zMax: 16, zMin: 9, url: (z, x, y) => `https://tiles.openseamap.org/seamark/${z}/${x}/${y}.png`, a: 0.95 },
];
function _rdcTile(L, z, x, y, load) {
  const n = 1 << z; x = ((x % n) + n) % n; if (y < 0 || y >= n) return null;
  const key = `${L.id}/${z}/${x}/${y}`; let im = _rdcTiles.get(key);
  if (im && im._f && performance.now() - im._f > 15000) { _rdcTiles.delete(key); im = null; }   // 실패 — 15초 뒤 다시
  if (!im) {
    if (!load) return null;
    im = new Image(); im.crossOrigin = 'anonymous'; im.onerror = () => { im._f = performance.now(); }; im.src = L.url(z, x, y);
    _rdcTiles.set(key, im); if (_rdcTiles.size > 300) _rdcTiles.delete(_rdcTiles.keys().next().value);
  } else if (load) { _rdcTiles.delete(key); _rdcTiles.set(key, im); }
  return im.complete && im.naturalWidth > 0 ? im : null;
}
function _rdrChart(g, ox, oy, R, W, H) {
  if (!Number.isFinite(S.lat) || !Number.isFinite(S.lon) || !(R > 10)) return;
  W = W || 2 * R; H = H || 2 * R;
  const Rc = Math.max(R, Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy)));   // 화면 네 귀퉁이까지 — 어느 기수로 돌려도 빈 데가 없게
  const pxNm = R / rdr.rng, cosL = Math.cos(S.lat * D2R), w2 = (lat, lon, z) => { const sc = 256 * Math.pow(2, z), r = lat * D2R; return [(lon + 180) / 360 * sc, (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * sc]; };
  g.save(); g.translate(ox, oy); g.rotate(-(Number(S.hdg) || 0) * D2R);
  for (const L of RDR_CHART_L) {
    // 화면 1px 에 가장 가까운 단계(타일 1px = 156543·cos(위도)/2^z m)
    let z = Math.round(Math.log2(156543.03 * cosL * pxNm / NM2M)); z = clamp(z, L.zMin || 3, L.zMax);
    if (L.zMin && 156543.03 * cosL / Math.pow(2, z) * pxNm / NM2M > 3) continue;   // 항로표지 — 너무 넓은 거리(작은 기호가 뭉개진다)는 건너뛴다
    const s = pxNm / (NM2M / (156543.03 * cosL / Math.pow(2, z))), [ax, ay] = w2(S.lat, S.lon, z), rT = Rc / s;
    const t0x = Math.floor((ax - rT) / 256), t1x = Math.floor((ax + rT) / 256), t0y = Math.floor((ay - rT) / 256), t1y = Math.floor((ay + rT) / 256);
    if ((t1x - t0x + 1) * (t1y - t0y + 1) > 100) continue;
    g.save(); g.scale(s, s); g.globalAlpha = L.a;
    for (let ty = t0y; ty <= t1y; ty++) for (let tx = t0x; tx <= t1x; tx++) {
      const im = _rdcTile(L, z, tx, ty, true);
      if (im) { g.drawImage(im, tx * 256 - ax, ty * 256 - ay, 256.5, 256.5); continue; }
      if (L.zMin) continue;
      for (let d = 1; d <= 3 && z - d >= 0; d++) {   // 받는 동안 — 받아 둔 넓은 단계를 늘려 메운다
        const f = 1 << d, px = Math.floor(tx / f), py = Math.floor(ty / f), pim = _rdcTile(L, z - d, px, py, false); if (!pim) continue;
        const q = 256 / f; g.drawImage(pim, (tx - px * f) * q, (ty - py * f) * q, q, q, tx * 256 - ax, ty * 256 - ay, 256.5, 256.5); break;
      }
    }
    g.restore();
    if (!L.zMin) { g.fillStyle = 'rgba(0,10,20,0.38)'; g.fillRect(-Rc, -Rc, Rc * 2, Rc * 2); }   // 바탕을 어둡게 — 레이더 반사 · 표적이 먼저 보이게
  }
  g.restore();
}
// 탐색레이더 화면 한 장 — (0,0)~(W,H) 에 그린다
function _rdrPaint(g, W, H) {
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const k = clamp(Math.min(W, H) / 420, 0.6, 2), C = '#3dff6a', A = '#ffc400', G = _rdrGeo(W, H), { ox, oy, R } = G;
  const half = rdr.sector / 2, P = (rel, nm) => [ox + Math.sin(rel * D2R) * R * nm / rdr.rng, oy - Math.cos(rel * D2R) * R * nm / rdr.rng];
  const sectorPath = () => { g.beginPath(); g.moveTo(ox, oy); g.arc(ox, oy, R, (-90 - half) * D2R, (-90 + half) * D2R); g.closePath(); };
  // 바탕 · 지형(TWS) · 레이더 잔상
  g.save(); sectorPath(); g.clip();
  if (rdr.chart && !rdr.ronly) { g.restore(); g.fillStyle = '#061018'; g.fillRect(0, 0, W, H); try { _rdrChart(g, ox, oy, R, W, H); } catch (e) { _swallow(e); } g.save(); sectorPath(); g.clip(); }   // 해도는 화면 전체 · 그 위에 레이더(지형 겹 TWS 는 해도가 대신한다)
  else if (!rdr.ronly && rdr.tws) { g.fillStyle = '#0a1430'; g.fill(); _rdrTws(g, ox, oy, R); }
  if (rdr.tx && rdr.pcv) { const N = rdr.pcv.width, s2 = R / (N / 2 - 2); g.drawImage(rdr.pcv, ox - N / 2 * s2, oy - N / 2 * s2, N * s2, N * s2); }
  g.restore();
  // 거리 호 · 방위 살
  g.strokeStyle = 'rgba(61,255,106,0.5)'; g.lineWidth = 1; g.font = `bold ${Math.round(11 * k)}px monospace`; g.fillStyle = C; g.textAlign = 'left';
  for (let i = 1; i <= 3; i++) { g.beginPath(); g.arc(ox, oy, R * i / 3, (-90 - half) * D2R, (-90 + half) * D2R); g.stroke(); const [lx, ly] = P(Math.min(half, 45) - 6, rdr.rng * i / 3); g.fillText(`${+(rdr.rng * i / 3).toFixed(1)}`, lx + 3, ly); }
  for (let a = -Math.floor(half / 30) * 30; a <= half; a += 30) { const [x, y] = P(a, rdr.rng); g.beginPath(); g.moveTo(ox, oy); g.lineTo(x, y); g.stroke(); g.textAlign = 'center'; g.fillText(fmtA(S.hdg + a), ox + Math.sin(a * D2R) * (R + 11 * k), oy - Math.cos(a * D2R) * (R + 11 * k) + 4 * k); }
  // (스캔선 없음 — 전 방향 동시 송신)
  // EO/IR 시선 · 서치라이트
  if (eo.pwr && eo.mode !== 'STOW' && Math.abs(eo.az) <= half) { const [x, y] = P(eo.az, rdr.rng); g.strokeStyle = 'rgba(80,220,255,0.85)'; g.setLineDash([5, 4]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(ox, oy); g.lineTo(x, y); g.stroke(); g.setLineDash([]); }
  if (hsl.lit && Math.abs(hsl.az) <= half) { const [x, y] = P(hsl.az, rdr.rng * 0.4); g.strokeStyle = 'rgba(255,220,80,0.8)'; g.beginPath(); g.moveTo(ox, oy); g.lineTo(x, y); g.stroke(); }
  // SART 응답 — 바깥쪽으로 점 12개(0.64NM)
  const sr = rdrSartReply();
  if (sr) { const rel = normAS(sr.brg - S.hdg); if (Math.abs(rel) <= half) { g.strokeStyle = '#5ef'; g.lineWidth = 2; for (let i = 0; i < 12; i++) { const nm = sr.nm + i * 0.64; if (nm > rdr.rng) break; const [x, y] = P(rel, nm); g.beginPath(); g.arc(x, y, 3.5 * k, 0, 2 * Math.PI); g.stroke(); } const [x, y] = P(rel, sr.nm); g.fillStyle = '#5ef'; g.textAlign = 'left'; g.fillText('SART', x + 8 * k, y - 6 * k); } }
  // AIS 겹(R SET > AIS) — AIS 는 레이더와 따로 받는 VHF 라 STBY 에도 보인다: 침로로 돌린 초록 삼각형 · 3분 침로선 · 이름 / AIS-SART 는 빨간 원 십자
  if (rdr.pwr && rdr.ais) _rdrAis(g, P, half, k);
  // 추적 표적(TRK) — 상자 · 번호 · 침로 막대
  const now = performance.now();
  const _cmap = {}; for (const x of msnContacts()) _cmap[x.id] = x;
  for (const [id, no] of Object.entries(rdr.trkNo)) {
    const p = rdr.paint[id]; if (!p || p.nm > rdr.rng) continue;
    const rel = normAS(p.brg - S.hdg); if (Math.abs(rel) > half) continue;
    const [x, y] = P(rel, p.nm), s2 = 8 * k, sel = id === rdr.tgt;
    g.strokeStyle = sel ? A : '#ff5050'; g.lineWidth = 2; g.strokeRect(x - s2, y - s2, 2 * s2, 2 * s2);
    const T = rdr.trk[id];
    if (T && T.spd > 1) { const [la, lo] = destPoint(...destPoint(S.lat, S.lon, p.brg, p.nm), T.cse, T.spd / 60 * 3); const [x2, y2] = P(normAS(bearing(S.lat, S.lon, la, lo) - S.hdg), distance(S.lat, S.lon, la, lo)); g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); }
    if (rdr.tails && T && T.tail) { g.fillStyle = sel ? A : '#ff7070'; for (const q of T.tail) { const rq = normAS(bearing(S.lat, S.lon, q.lat, q.lon) - S.hdg), nq = distance(S.lat, S.lon, q.lat, q.lon); if (Math.abs(rq) > half || nq > rdr.rng) continue; const [tx, ty] = P(rq, nq); g.beginPath(); g.arc(tx, ty, 1.8 * k, 0, 2 * Math.PI); g.fill(); } }   // CONTACT TAILS
    if (rdr.lblAll || sel) { g.fillStyle = sel ? A : '#ff7070'; g.textAlign = 'left'; g.fillText(`TRK${String(no).padStart(2, '0')}`, x + s2 + 2, y - s2); const c = _cmap[id]; if (c && c.kind !== 'air') { g.fillStyle = c.ais ? '#6dff9a' : '#ffa040'; g.fillText(c.ais ? (c.ais.sart ? 'AIS-SART' : c.ais.name) : 'NO AIS', x + s2 + 2, y - s2 + 11 * Math.max(0.8, k)); } }   // AIS 이름 · 없으면 NO AIS(단속 의심)   // SEARCH > ALL 꺼지면 고른 표적만 번호
  }
  // 커서
  { const [x, y] = P(rdr.cur.az, rdr.cur.nm); g.strokeStyle = A; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 12 * k, y); g.lineTo(x + 12 * k, y); g.moveTo(x, y - 12 * k); g.lineTo(x, y + 12 * k); g.stroke(); g.lineWidth = 1; g.beginPath(); g.arc(x, y, 15 * k, 0, 2 * Math.PI); g.stroke(); }
  // ISAR — 추적 표적 영상
  if (rdr.mode === 'ISAR' && rdr.tx) _rdrIsar(g, W, k);
  // 위 · 아래 글자
  const T2 = (s3, x, y, col = C, al = 'left', n = 12) => { g.font = `bold ${Math.round(n * k)}px monospace`; g.textAlign = al; g.fillStyle = col; g.fillText(s3, x, y); };
  const trk = Number.isFinite(S.trk) ? S.trk : S.hdg;
  const h1 = `Hdg ${fmtA(S.hdg)}°  Trk ${fmtA(trk)}°  SRV RDR CMD `; T2(h1, 8 * k, 38 * k); T2(RDR_CMD_NM[rdr.cmd], 8 * k + g.measureText(h1).width, 38 * k, rdr.cmd === 'CKPT' ? A : C);
  T2(`${rdr.mode}  RNG ${rdr.rng}NM  Tilt ${rdr.tilt > 0 ? '+' : ''}${rdr.tilt.toFixed(1)}°  Gain ${rdr.gain}  SCN ${rdr.sector}°`, 8 * k, 54 * k);
  const fl = []; if (rdr.frz) fl.push(['FREEZE', '#ff5050']); if (rdr.ronly) fl.push(['R ONLY', '#5ef']); if (rdr.chart) fl.push(['CHART', '#5ef']); if (rdr.wxr) fl.push(['WXR', C]); if (!rdr.tws) fl.push(['TWS OFF', '#888']);
  try { if (typeof instFail !== 'undefined') { if (instFail.alt !== null) fl.push(['NO ALT', A]); if (instFail.hdg) fl.push(['NO HDG', A]); } } catch (e) { _swallow(e); }
  T2(!rdr.pwr ? 'RDR OFF' : rdr.warm > 0 ? `RDR WARM ${Math.ceil(rdr.warm)}` : rdr.tx ? 'RDR TX' : 'RDR STBY', W - 8 * k, 18 * k, rdr.tx ? C : A, 'right', 13);
  T2(fl.map(f => f[0]).join('  '), W - 8 * k, 38 * k, fl.length ? fl[0][1] : C, 'right');
  let ra = 0; try { ra = radarAltFt(); } catch (e) { ra = 0; }
  const [cl, cn] = destPoint(S.lat, S.lon, normA(rdr.cur.az + S.hdg), rdr.cur.nm), dm = (v, h) => { const a = Math.abs(v), d = Math.floor(a); return `${h}${d}°${((a - d) * 60).toFixed(2).padStart(5, '0')}'`; };
  T2(`Alt ${Math.round(S.alt)}ft  RAlt ${Math.round(ra)}ft  GS ${Math.round(S.spd)}kt  ${dm(S.lat, S.lat >= 0 ? 'N' : 'S')} ${dm(S.lon, S.lon >= 0 ? 'E' : 'W')}`, 8 * k, H - 24 * k);
  T2(`CUR ${rdr.cur.nm.toFixed(1)}NM ${fmtA(rdr.cur.az + S.hdg)}°  ${dm(cl, cl >= 0 ? 'N' : 'S')} ${dm(cn, cn >= 0 ? 'E' : 'W')}`, 8 * k, H - 8 * k, A);
  if (!rdr.tx) T2(rdr.pwr ? (rdr.warm > 0 ? '예열 중 — 90초 뒤 TX' : 'STANDBY — TX 를 누르십시오') : '전원 꺼짐', W / 2, oy - R * 0.45, '#888', 'center', 13);
  // 메뉴(FNC · MAP)
  // 메뉴 — 화면 왼쪽 세로(x 10~155) · 하위 메뉴는 그 오른쪽 상자(FLM 5.20 표 2 · 표 4)
  if (rdr.menu) {
    const M = RDR_MENU[rdr.menu], row = 19 * k, mx = 10 * k, mw = 145 * k, my = 66 * k, mh = M.length * row + 26 * k;
    g.fillStyle = 'rgba(0,18,8,0.92)'; g.fillRect(mx, my, mw, mh); g.strokeStyle = C; g.lineWidth = 1; g.strokeRect(mx, my, mw, mh);
    T2(rdr.menu === 'FNC' ? 'RDR MENU' : 'MAP', mx + mw / 2, my + 15 * k, C, 'center', 12);
    M.forEach((m, i) => {
      const y = my + 22 * k + (i + 0.75) * row, sel = i === rdr.menuI;
      if (sel) { g.fillStyle = rdr.sub === i ? 'rgba(255,210,60,0.22)' : 'rgba(61,255,106,0.25)'; g.fillRect(mx + 3, y - 13 * k, mw - 6, row - 2); }
      T2(m.n + (m.sub ? ' ▷' : ''), mx + 7 * k, y, C, 'left', 11);
      const v = String(m.v()); if (v) T2(v, mx + mw - 6 * k, y, sel ? A : C, 'right', 11);
    });
    if (rdr.sub !== null && M[rdr.sub] && M[rdr.sub].sub) {
      const L = M[rdr.sub].sub, sx = mx + mw + 5 * k, sw = 160 * k, sh = L.length * row + 24 * k;
      let sy = my + 22 * k + rdr.sub * row - 4 * k; sy = clamp(H - 40 * k - sh, my, sy);
      g.fillStyle = 'rgba(0,18,8,0.95)'; g.fillRect(sx, sy, sw, sh); g.strokeStyle = A; g.strokeRect(sx, sy, sw, sh);
      T2(M[rdr.sub].n, sx + sw / 2, sy + 14 * k, A, 'center', 11);
      L.forEach((m, i) => {
        const y = sy + 20 * k + (i + 0.75) * row, sel = i === rdr.subI;
        if (sel) { g.fillStyle = 'rgba(61,255,106,0.25)'; g.fillRect(sx + 3, y - 13 * k, sw - 6, row - 2); }
        T2(`${i + 1} ${m.n}`, sx + 7 * k, y, C, 'left', 11);
        const v = String(m.v()); if (v) T2(v, sx + sw - 6 * k, y, sel ? A : C, 'right', 11);
      });
    }
  }
  if (rdr.info && performance.now() - rdr.infoT < 8000) T2(rdr.info, W / 2, H - 42 * k, A, 'center', 12);   // MAINT · TRACK 결과 한 줄(8초)
}
// TWS — 지형 겹(육지를 어두운 녹색으로) · 2초마다 다시 셈
function _rdrTws(g, ox, oy, R) {
  const key = `${rdr.rng}|${Math.round(S.hdg)}|${S.lat.toFixed(3)}|${S.lon.toFixed(3)}|${rdr.sector}`, now = performance.now();
  if (!rdr.twsC || (rdr.twsK !== key && now - rdr.twsT > 2000)) {
    const N = 200, cv = rdr.twsC || document.createElement('canvas'); cv.width = cv.height = N; const q = cv.getContext('2d'); q.clearRect(0, 0, N, N);
    q.fillStyle = 'rgba(70,95,55,0.75)'; const c = N / 2, Rr = N / 2 - 2, half = rdr.sector / 2;
    for (let a = -half; a <= half; a += 3) for (let b = 1; b <= 30; b++) { const nm = rdr.rng * b / 30, [la, lo] = destPoint(S.lat, S.lon, normA(a + S.hdg), nm); if (!_mWater(la, lo)) { const r = Rr * b / 30; q.fillRect(c + Math.sin(a * D2R) * r - 3, c - Math.cos(a * D2R) * r - 3, 6, 6); } }
    rdr.twsC = cv; rdr.twsK = key; rdr.twsT = now;
  }
  const N = rdr.twsC.width, s2 = R / (N / 2 - 2); g.drawImage(rdr.twsC, ox - N / 2 * s2, oy - N / 2 * s2, N * s2, N * s2);
}
// ISAR — 지정 표적의 옆모습(길이 · 도플러 줄)
function _rdrIsar(g, W, k) {
  const c = rdr.tgt && msnContacts().find(x => x.id === rdr.tgt);
  const w = 170 * k, h = 96 * k, x = W - w - 8 * k, y = 62 * k;
  g.fillStyle = 'rgba(0,10,0,0.9)'; g.fillRect(x, y, w, h); g.strokeStyle = '#3dff6a'; g.lineWidth = 1; g.strokeRect(x, y, w, h);
  g.fillStyle = '#3dff6a'; g.font = `bold ${Math.round(11 * k)}px monospace`; g.textAlign = 'left';
  if (!c) { g.fillText('ISAR — 표적을 추적하십시오', x + 6 * k, y + 16 * k); return; }
  g.fillText(`ISAR TRK${String(rdr.trkNo[c.id] || 0).padStart(2, '0')}  ${Math.round(c.len)}M`, x + 6 * k, y + 15 * k);
  const L = Math.min(w - 20 * k, (w - 20 * k) * c.len / 130 + 20 * k), cx = x + w / 2, cy = y + h * 0.66, t = performance.now() / 300;
  for (let i = 0; i < 26; i++) { const px = cx - L / 2 + L * i / 25, hh = (c.kind === 'vsl' || c.kind === 'ship') ? (i > 8 && i < 16 ? 22 : 9) * k : 6 * k; g.fillStyle = `rgba(120,255,140,${(0.4 + 0.5 * Math.abs(Math.sin(t + i))).toFixed(2)})`; g.fillRect(px, cy - hh, Math.max(1.5, L / 30), hh); }
}
function msnRenderHcu() {
  if (!_msnEl) return;
  _msnEl.querySelectorAll('.hcu-key').forEach(b => b.classList.toggle('dn', !!eo.holdT[b.dataset.hcu]));
  _msnEl.querySelectorAll('.hcu-tg .sw').forEach(s => { const k = s.dataset.sw; s.classList.toggle('up', k === 'pwr' ? eo.pwr : !!eo.holdT[k + ':up']); s.classList.toggle('dn', k === 'pwr' ? !eo.pwr : !!eo.holdT[k + ':dn']); });
  const avt = _msnEl.querySelector('.hcu-avt'); if (avt) avt.classList.toggle('dn', !!eo.holdT.avt);
  const lamp = (n, c) => { const e = _msnEl.querySelector(`[data-lamp="${n}"]`); if (e) e.className = 'hcu-lamp' + (c ? ' ' + c : ''); };
  lamp('on', eo.pwr ? 'g' : ''); lamp('armed', eo.pwr && eo.laserArm ? 'a' : ''); lamp('active', eo.pwr && eo.laserFire ? 'r' : '');
}
function msnRenderPanels() {
  try { _msnScrPwr(); } catch (e) { _swallow(e); }
  if (!_msnEl) return;
  const set = (a, on) => { const b = _msnEl.querySelector(`[data-mact="${a}"]`); if (b) b.classList.toggle('on', !!on); };
  set('fly', S.running); const fb = _msnEl.querySelector('[data-mact="fly"]'); if (fb) fb.textContent = S.running ? '❚❚ 멈춤' : '▶ 비행';
  set('rtx', rdr.tx); set('rfrz', rdr.frz); set('ronly', rdr.ronly); set('rcmd', rdr.cmd !== 'CKPT');
  const lb = (a, t) => { const b = _msnEl.querySelector(`[data-mact="${a}"]`); if (b) b.textContent = t; };
  lb('rmode', `MODE ${rdr.mode}`); lb('rcmd', `CMD ${RDR_CMD_NM[rdr.cmd]}`); lb('rsec', `SCAN ${rdr.sector}°`); lb('rtx', rdr.tx ? 'TX' : rdr.warm > 0 ? `WARM ${Math.ceil(rdr.warm)}` : 'STBY');
  const sOn = hsl.lit;
  set('slon', sOn); set('slman', srch.mode === 'MAN'); set('sleo', srch.mode === 'EO'); set('slrdr', srch.mode === 'RDR');
  const ac = _msnEl.querySelector('[data-m="ac"]'); if (ac) ac.textContent = `HDG ${fmtA(S.hdg)}  ALT ${Math.round(S.alt)}FT  GS ${Math.round(S.spd)}KT`;
  const td = _msnEl.querySelector('[data-m="tdata"]');
  if (td) {
    const c = rdr.tgt && msnContacts().find(x => x.id === rdr.tgt), T = rdr.tgt && rdr.trk[rdr.tgt];
    td.textContent = c ? `TGT ${c.id} (${c.name})\nRNG ${distance(S.lat, S.lon, c.lat, c.lon).toFixed(2)}NM  BRG ${fmtA(bearing(S.lat, S.lon, c.lat, c.lon))}°` +
      (T && T.spd != null ? `\nCSE ${fmtA(T.cse || 0)}°  SPD ${T.spd.toFixed(1)}KT` : '\nCSE ---  SPD ---') +
      (c.kind === 'air' ? '' : c.ais ? `\n${aisLabel(c)}  MMSI ${c.ais.mmsi}` : '\nNO AIS — 신원 확인(EO/IR) · 단속 대상 여부') : (rdr.tx ? '표적을 누르면 지정합니다' : '');
  }
  slcRender(); dvrRender();
  _msnEl.querySelectorAll('[data-dk]').forEach(b => { const k = b.dataset.dk; b.classList.toggle('on', (k === 'multi' && disp.lay === 'quad') || (k === 'split' && disp.lay === 'split') || (k === 'pip' && eo.pip !== 'OFF') || (k === 'pwr' && disp.pwr) || (k === 'navi' && disp.lay === 'one' && disp.ch === 4) || (k === 'v' + disp.ch && disp.lay === 'one')); });
  _clnLeds(_msnEl);
  const sd = _msnEl.querySelector('[data-m="sdata"]');
  if (sd) {
    const lamp = !hsl.pwr ? 'PWR OFF' : hsl.lit ? `LAMP ${hsl.ir ? 'IR' : 'VIS'}` : hsl.lamp ? `IGN ${Math.ceil(hsl.ign)}s` : hsl.cool > 0 ? `FAN ${Math.floor(hsl.cool / 60)}:${String(Math.floor(hsl.cool % 60)).padStart(2, '0')}` : 'OFF';
    const pos = hsl.mv ? `${hsl.mv.to} ${Math.ceil(hsl.mv.t)}s` : hsl.stowed ? 'STOWED' : srch.mode === 'EO' ? 'AUTO(SLASS)' : srch.mode === 'RDR' ? 'RDR SLAVE' : 'MAN';
    sd.textContent = `${lamp}  ${pos}${srch.lim ? '  LIMIT' : ''}\nAZ ${hsl.az >= 0 ? '+' : ''}${hsl.az.toFixed(0)}°  EL ${hsl.el.toFixed(0)}°  BEAM ${hsl.focus.toFixed(1)}°${hsl.haz ? '\n⚠ 10ft THERMAL HAZARD' : ''}`;
    sd.style.color = hsl.haz ? '#ff6060' : '';
  }
}
function _msnFit(cv) { const r = cv.getBoundingClientRect(); let d = Math.min(2, window.devicePixelRatio || 1); const a = r.width * r.height * d * d; if (a > 8.3e6) d *= Math.sqrt(8.3e6 / a);   // 화면 확대(_mzInit)로 커져도 4K 화면 한 장 넘게는 그리지 않는다
  const w = Math.round(r.width * d), h = Math.round(r.height * d); if (w > 0 && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; } return { W: w, H: h }; }
// ── NAVI 지도 칸(왼쪽 위) — 위성 지도 · 기체(원 안의 헬기 · 기수) · 비행계획 · 항적선 · 레이더 표적 · EO/IR 시선 · 커서 ──
let _nvMap = null;
function _nvEnsure(el) {
  if (_nvMap || typeof maplibregl === 'undefined' || !(el.clientWidth > 20 && el.clientHeight > 20)) return _nvMap;
  try {
    _nvMap = new maplibregl.Map({ container: el, style: _map3dStyle(), center: [S.lon, S.lat], zoom: 11, pitch: 0, bearing: 0, interactive: false, attributionControl: false,
      canvasContextAttributes: { preserveDrawingBuffer: true },   // 녹화기 CH4 가 옮겨 담을 수 있게
      pixelRatio: map3dPixelRatio(true) });
    appHookRun('map3dNew', _nvMap);   // 64-gl3d — 함께 보이는 3D 지도 수(최적화 23)
    _nvMap.on('error', e => console.warn('[NAVI]', e && e.error ? e.error.message : e));
    try { mapGlGuard(_nvMap, '전탐석 지도', m => { if (_nvMap === m) _nvDrop(); }); } catch (e) { _swallow(e); }
  } catch (e) { console.warn('[NAVI] map failed:', e); _nvMap = null; }
  return _nvMap;
}
function _nvDrop() { try { if (_nvMap) _nvMap.remove(); } catch (e) { _swallow(e); } _nvMap = null; }
function _nvRender(cell) {
  const el = cell.querySelector('.nv-map'), ov = cell.querySelector('.nv-ov');
  const map = _nvEnsure(el); if (!map) return;
  const W = el.clientWidth, H = el.clientHeight;
  // 기수가 위 · 기체는 아래쪽(앞을 넓게) — 커서로 가운데를 옮겼으면 그 자리 · 북쪽 위
  const hdgUp = !nv.ctr, mpp = nv.nm * NM2M * 2 / Math.max(50, W);
  const z = Math.log2(40075016.686 * Math.cos(S.lat * D2R) / (512 * mpp));
  let c = nv.ctr; if (!c) { const [la, lo] = destPoint(S.lat, S.lon, S.hdg, nv.nm * 0.45 * H / W); c = { lat: la, lon: lo }; }
  try { _mJump(map, { center: [c.lon, c.lat], zoom: z, bearing: hdgUp ? S.hdg : 0, pitch: 0 }); } catch (e) { _swallow(e); }
  const d = _msnFit(ov), k = d.W / Math.max(1, W), g = ov.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, d.W, d.H); g.setTransform(k, 0, 0, k, 0, 0);
  const P = (lat, lon) => { try { return map.project([lon, lat]); } catch (e) { return null; } };
  // 비행계획(빨강) · 항적선(초록)
  try {
    const wps = (S.wps || []).filter(w => w && Number.isFinite(w.lat));
    if (wps.length > 1) { g.strokeStyle = '#ff5a5a'; g.lineWidth = 1.5; g.beginPath(); wps.forEach((w, i) => { const q = P(w.lat, w.lon); if (q) i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y); }); g.stroke(); }
  } catch (e) { _swallow(e); }
  const a = P(S.lat, S.lon);
  if (a) {
    const [fl, fo] = destPoint(S.lat, S.lon, S.hdg, nv.nm * 3), f = P(fl, fo);
    if (f) { g.strokeStyle = '#3dff6a'; g.lineWidth = 2; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(f.x, f.y); g.stroke(); }
    // EO/IR 시선(하늘색 점선) · 서치라이트(노랑)
    if (eo.pwr && eo.mode !== 'STOW') { const [la, lo] = destPoint(S.lat, S.lon, normA(S.hdg + eo.az), nv.nm * 2), q = P(la, lo), pt = eoAimPoint(); if (q) { g.setLineDash([5, 4]); g.strokeStyle = 'rgba(120,230,255,0.9)'; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(q.x, q.y); g.stroke(); g.setLineDash([]); } if (pt) { const r = P(pt.lat, pt.lon); if (r) { g.strokeStyle = '#7df'; g.beginPath(); g.arc(r.x, r.y, 6, 0, 2 * Math.PI); g.stroke(); } } }
    if (hsl.lit) { const [la, lo] = destPoint(S.lat, S.lon, normA(S.hdg + hsl.az), nv.nm * 0.6), q = P(la, lo); if (q) { g.strokeStyle = 'rgba(255,220,80,0.85)'; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(q.x, q.y); g.stroke(); } }
    // 기체 — 원 안의 헬기 · 위에 기수
    const rot = (hdgUp ? 0 : S.hdg) * D2R;
    g.save(); g.translate(a.x, a.y);
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 18, 0, 2 * Math.PI); g.stroke();
    g.rotate(rot); g.beginPath(); g.moveTo(-14, -9); g.lineTo(14, 9); g.moveTo(14, -9); g.lineTo(-14, 9); g.moveTo(0, -8); g.lineTo(0, 14); g.stroke();
    g.restore();
    g.font = 'bold 15px Arial'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 3;
    g.strokeText(fmtA(S.hdg), a.x, a.y - 26); g.fillText(fmtA(S.hdg), a.x, a.y - 26);
  }
  // 레이더 표적(WXR 이 켜져 있으면 레이더가 그린 것 · 아니면 지정 표적만)
  const now = performance.now();
  for (const c2 of msnContacts()) {
    const pnt = rdr.paint[c2.id], painted = pnt && now - pnt.t < RDR_RPM_S * 1500;
    if (!(rdr.tx && painted) && c2.id !== rdr.tgt) continue;
    const q = P(c2.lat, c2.lon); if (!q) continue;
    g.fillStyle = c2.kind === 'air' ? '#9ff' : '#ffef6a'; g.beginPath(); g.moveTo(q.x, q.y - 6); g.lineTo(q.x + 6, q.y); g.lineTo(q.x, q.y + 6); g.lineTo(q.x - 6, q.y); g.fill();
    if (c2.id === rdr.tgt) { g.strokeStyle = '#ffc400'; g.lineWidth = 2; g.strokeRect(q.x - 10, q.y - 10, 20, 20); g.fillStyle = '#ffc400'; g.font = 'bold 11px Arial'; g.textAlign = 'left'; g.fillText(c2.id, q.x + 12, q.y - 8); }
    if (!c2.ais && c2.kind !== 'air') { g.fillStyle = '#ffa040'; g.font = '10px Arial'; g.textAlign = 'left'; g.fillText('NO AIS', q.x + 9, q.y + 4); }
  }
  // AIS — 받은 배는 침로로 돌린 초록 삼각형 · 이름 / AIS-SART 는 빨간 원 십자 (레이더가 꺼져 있어도 보인다)
  for (const c2 of aisTargets()) {
    const q = P(c2.lat, c2.lon); if (!q) continue;
    g.save(); g.translate(q.x, q.y); g.lineWidth = 1.5;
    if (c2.ais.sart) { g.strokeStyle = '#ff4040'; g.beginPath(); g.arc(0, 0, 7, 0, 2 * Math.PI); g.moveTo(-5, -5); g.lineTo(5, 5); g.moveTo(5, -5); g.lineTo(-5, 5); g.stroke(); }
    else { g.rotate(((c2.hdg || 0) - (hdgUp ? S.hdg : 0)) * D2R); g.strokeStyle = '#6dff9a'; g.beginPath(); g.moveTo(0, -9); g.lineTo(6, 7); g.lineTo(-6, 7); g.closePath(); g.stroke(); if (c2.spd > 0.5) { g.strokeStyle = 'rgba(109,255,154,0.7)'; g.beginPath(); g.moveTo(0, -9); g.lineTo(0, -9 - Math.min(40, c2.spd * 2)); g.stroke(); } }
    g.restore();
    g.font = '10px Arial'; g.textAlign = 'left'; g.fillStyle = c2.ais.sart ? '#ff6060' : '#6dff9a'; g.fillText(c2.ais.sart ? 'AIS-SART' : c2.ais.name, q.x + 9, q.y + 12);
  }
  // 커서
  if (nv.cur) { const q = P(nv.cur.lat, nv.cur.lon); if (q) { g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(q.x - 12, q.y); g.lineTo(q.x + 12, q.y); g.moveTo(q.x, q.y - 12); g.lineTo(q.x, q.y + 12); g.stroke(); } }
  // 위 — 좌표(초록) · 시각(노랑) · 아래 — 축척 · 레이어
  const dms = (v, h) => { const x = Math.abs(v), dd = Math.floor(x), mm = Math.floor((x - dd) * 60), ss = ((x - dd) * 60 - mm) * 60; return `${h}${dd}°${String(mm).padStart(2, '0')}'${ss.toFixed(3).padStart(6, '0')}"`; };
  const ref = nv.cur || { lat: S.lat, lon: S.lon }, t = new Date(), d2 = n => String(n).padStart(2, '0');
  g.textAlign = 'left'; g.font = 'bold 14px Arial'; g.lineWidth = 3; g.strokeStyle = '#000';
  const tx = (s2, x, y, col) => { g.strokeText(s2, x, y); g.fillStyle = col; g.fillText(s2, x, y); };
  tx('----- ----- -----', W * 0.22, 26, '#fff');
  tx(`${dms(ref.lat, ref.lat >= 0 ? 'N' : 'S')}, ${dms(ref.lon, ref.lon >= 0 ? 'E' : 'W')}`, W * 0.22, 46, '#3dff6a');
  g.textAlign = 'right'; tx(`${d2(t.getHours())}:${d2(t.getMinutes())}:${d2(t.getSeconds())}`, W - 10, 30, '#ffd23a');
  g.textAlign = 'left'; g.font = 'bold 11px Arial';
  tx(`${nv.nm * 2}NM  ${hdgUp ? 'HDG UP' : 'N UP'}`, 8, H - 8, '#cfe');
  g.setTransform(1, 0, 0, 1, 0, 0);
}
// ── 호이스트 카메라 칸(오른쪽 위) — 24-sar.js HOIST CAM 을 옮겨 그린다 ──
let _hcWantT = -Infinity;
function msnHoistWant() { return performance.now() - _hcWantT < 3000; }
let _hcSeen = '', _hcCopyT = 0;
function _hcRender(cell) {
  const cv = cell.querySelector('.hc-cv'), d = _msnFit(cv); if (!(d.W > 0)) return;
  // 지도 · HUD 가 새로 그려졌을 때만 옮긴다 — 3D 지도 그림(WebGL)을 2D 캔버스로 옮기는 것이 무거워(초당 20번이면 CPU 를 크게 먹었다)
  const seq = sarHoistCamOn() ? sarHoistCamSeq() : -1, key = `${seq}|${d.W}x${d.H}`;
  const now = performance.now();
  if (seq >= 0 && (key === _hcSeen || (key.split('|')[1] === _hcSeen.split('|')[1] && now - _hcCopyT < 100))) { _hcWantT = now; return; }   // 바뀌어도 초당 10번까지
  _hcSeen = key; _hcCopyT = now;
  const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, d.W, d.H);
  _hcWantT = performance.now();
  const s = Math.min(d.W / 640, d.H / 480);   // 다 보이게(글씨가 잘리지 않게)
  g.save(); g.beginPath(); g.rect(0, 0, d.W, d.H); g.clip();
  try { sarHoistCamDrawTo(g, (d.W - 640 * s) / 2, (d.H - 480 * s) / 2, 640 * s, 480 * s); } catch (e) { _swallow(e); }
  g.restore();
}
const _cellVis = c => c && c.style.display !== 'none' && c.clientWidth > 20 && c.clientHeight > 20;
function msnRender() {
  if (_eoNeed()) _eoCamera(); else if (_eoMap) _eoMapDrop();
  // 조종석 SYSTEM 창이 EO/IR 영상을 띄우고 있으면 자주 다시 그린다(평소 4번/초 → 10번/초)
  try {
    if (typeof sysPage !== 'undefined' && (sysPage === 'asys_video' || (typeof sysLayout !== 'undefined' && sysLayout === 'HALF' && (sysHalf.L === 'asys_video' || sysHalf.R === 'asys_video'))) && typeof videoCfg !== 'undefined' && videoCfg.ch === 'EO/IR' && (_msnFrame++ % 2 === 0)) {
      const w = document.getElementById('sysp-wrap'); if (w && !w.classList.contains('page-hidden') && w.clientWidth > 40) sysDraw();
    }
  } catch (e) { _swallow(e); }
  if (!msnOpen || !_msnEl) return;
  if (!msnScreenOn()) { if (performance.now() - _msnTickT > 300) { _msnTickT = performance.now(); msnRenderPanels(); } return; }   // 화면이 꺼져 있으면 그리지 않는다(DMM 전원 · 녹화기 POWER · M-PWR) — 조작기 · 표시등은 그린다
  const ceo = _msnEl.querySelector('.c-eo');
  if (_cellVis(ceo)) {
    if (_eoMap && _eoHost && !ceo.contains(_eoHost)) _eoHostPlace();
    const vid = ceo.querySelector('.eo-vid'), f = eo.pwr && eo.mode !== 'STOW' ? eoVideoFilter() : 'brightness(0)';
    if (vid.style.filter !== f) vid.style.filter = f;
    const spr = ceo.querySelector('.eo-spr'), s = _msnFit(spr); _eoSprites(spr, s.W, s.H);
    const hud = ceo.querySelector('.eo-hud'), h = _msnFit(hud); _eoHud(hud, h.W, h.H);
  } else if (_eoHost && ceo && ceo.contains(_eoHost)) _eoHostPlace();
  const crd = _msnEl.querySelector('.c-rdr'), rc = crd.querySelector('canvas'); _msnFit(rc);
  if (_cellVis(crd) || eo.pip === 'RDR') _rdrDraw(rc);
  const cmap = _msnEl.querySelector('.c-map'); if (_cellVis(cmap)) _nvRender(cmap); else if (_nvMap && !_cellVis(cmap)) _nvDrop();
  const chc = _msnEl.querySelector('.c-hoist'); if (_cellVis(chc)) _hcRender(chc);
  try { dvrPlayDraw(); } catch (e) { _swallow(e); }
  if (performance.now() - _msnTickT > 300) { _msnTickT = performance.now(); msnRenderPanels(); }
}
// 전탐석을 새 창으로(00-popout.js popoutElement) — 조종사는 이 창의 조종석, 전탐요원은 다른 모니터의 전탐석
function msnPopped() { return typeof popoutHas === 'function' && popoutHas('el-msn'); }
function msnPopout() {
  if (typeof popoutElement !== 'function') return false;
  if (msnPopped()) { popoutElement('msn'); return true; }   // 다시 누르면 이 창으로
  msnShow(true);
  const ok = popoutElement('msn', 'msn-root', '흰수리 전탐석', [1500, 900]);
  if (ok) { _mNote('전탐석 새 창'); setTimeout(() => { try { dispSet(); msnRenderPanels(); } catch (e) { _swallow(e); } }, 300); }
  return ok;
}
function msnShow(on) {
  if (!MSN_ON) return;
  const R = _msnBuild();
  msnOpen = on !== undefined ? !!on : !msnOpen;
  R.classList.toggle('on', msnOpen);
  if (!msnOpen) _nvDrop(); else dispSet();
  if (_eoMap) _eoHostPlace();                 // 지도를 전탐석 화면 ⇄ 화면 밖으로 옮긴다(조종석 SYSTEM 창이 계속 쓸 수 있게)
  msnRenderHcu(); msnRenderPanels();
}
// ── Vendor 창 — 창 위 탭 'Vendor'(07-sim.js applyPanels)가 고르면 전탐석(#msn-root)을 그 창(#msn-wrap)에 넣는다 ──
//   창이 보일 때만 연다(Cockpit Mode 처럼 분할 창이 숨으면 닫아 EO/IR 3D 지도를 쉬게) · 탭을 바꾸면 닫고 본 문서로 되돌린다
//   새 창(⧉)에 떠 있으면 그대로 둔다(새 창을 닫으면 이 창 자리로 돌아온다)
let _msnInPanel = false, _msnPanelWant = false;
function msnPanelSync(want) {
  if (!MSN_ON) return;
  if (want !== undefined) _msnPanelWant = !!want;
  const W = document.getElementById('msn-wrap'); if (!W) return;
  if (msnPopped()) return;
  const vis = _msnPanelWant && !W.classList.contains('page-hidden') && W.getClientRects().length > 0;
  const R = _msnEl || (vis ? _msnBuild() : null); if (!R) return;
  if (vis) {
    if (R.parentElement !== W) W.appendChild(R);
    R.classList.add('in-panel');
    if (!_msnInPanel || !msnOpen) { _msnInPanel = true; msnShow(true); }
    _msnPanelZoom();
  } else if (_msnInPanel) {
    _msnInPanel = false;
    R.classList.remove('in-panel');
    if (R.parentElement === W) { if (_msnPanelWant) R.classList.add('in-panel'); else document.body.appendChild(R); }   // 창은 그대로(숨었을 뿐)면 자리에 둔다
    msnShow(false);
  }
}
// 창이 숨거나 다시 보이는 것(Cockpit Mode · Simple 등)은 applyPanels 를 거치지 않을 수도 있다 — 그 창의 크기 · 보임(ResizeObserver)과
//   class · style 이 바뀔 때 다시 본다(최적화 23 — 예전에는 0.7초마다 보았다). 몰려 오면 다음 그림 한 번에.
if (MSN_ON) appReady(() => {
  const W = document.getElementById('msn-wrap'); if (!W) return;
  let q = 0;
  const soon = () => { if (q) return; q = requestAnimationFrame(() => { q = 0; try { msnPanelSync(); _msnPanelZoom(); } catch (e) { _swallow(e); } }); };
  try { if (typeof ResizeObserver === 'function') new ResizeObserver(soon).observe(W); } catch (e) { _swallow(e); }
  try { new MutationObserver(soon).observe(W, { attributes: true, attributeFilter: ['class', 'style'] }); } catch (e) { _swallow(e); }
});
// 좁은 창(1100px 아래)에서는 표시기를 위에 · 조작기를 아래에 쌓고, 조작기를 창 너비에 맞춰 줄인다(--msn-z)
function _msnPanelZoom() {
  const R = _msnEl; if (!R || !_msnInPanel) return;
  const w = R.clientWidth; if (!(w > 50)) return;
  const z = w < 1100 ? clamp((w - 20) / MSN_CTL_W, 0.4, 1).toFixed(3) : '1';
  if (R.style.getPropertyValue('--msn-z') !== z) R.style.setProperty('--msn-z', z);
}
const MSN_CTL_W = 820;   // 조작기 묶음(HCU · DVR · 탐조등 · 레이더)이 다 보이는 너비(px)
// 한 걸음(전탐석이 닫혀 있어도 — 선박 · 서치라이트 연동 · 터릿 · 레이더는 계속 돈다)
let _msnT = 0, _msnFrame = 0;
function msnStep() {
  const now = performance.now(), dt = _msnT ? Math.min(0.25, (now - _msnT) / 1000) : 0; _msnT = now;
  if (!dt) return;
  const run = typeof S !== 'undefined' && S.running;
  try { if (run) _vslStep(dt * ((typeof simSpeed !== 'undefined' && Number(simSpeed)) || 1)); } catch (e) { _swallow(e); }
  try { eoStep(dt); } catch (e) { _swallow(e); }
  try { rdrStep(dt); } catch (e) { _swallow(e); }
  try { hslStep(dt); if (_slHold) srchMan(_slHold, dt); slcStep(dt); srchStep(dt); } catch (e) { _swallow(e); }
  try { _kgHslSync(); } catch (e) { _swallow(e); }   // 컬렉티브 SRCH 표시
  try { if (MSN_ON) dvrStep(dt); } catch (e) { _swallow(e); }
  try { msnRender(); } catch (e) { _swallow(e); }
  try { vccpRender(); } catch (e) { _swallow(e); }
}
// ══ 레이더 메뉴 키보드(FLM 5.20) — Vendor 위에 마우스가 있을 때만: M 메뉴 · ↑↓ 고르기 · Enter 실행 · 1~9 하위 메뉴 · Esc 뒤로 ══
//   (마우스가 Vendor 밖이면 이 키들은 종전처럼 비행 조작에 쓰인다)
let _msnHover = false;
if (MSN_ON) {
  document.addEventListener('pointerover', e => { _msnHover = !!(_msnEl && e.target && _msnEl.contains(e.target)); }, true);
  appKeyOn('cap', e => {
    if (!_msnHover || !msnOpen || e.ctrlKey || e.altKey || e.metaKey) return;
    if (appKeyTyping(e)) return;
    let k = null;
    if (e.key === 'm' || e.key === 'M') k = 'fnc';
    else if (rdr.menu) {
      if (e.key === 'ArrowUp') k = 'rot:-1'; else if (e.key === 'ArrowDown') k = 'rot:1';
      else if (e.key === 'Enter') k = 'push'; else if (e.key === 'Escape') k = 'esc';
      else if (/^[1-9]$/.test(e.key)) k = 'n' + e.key;
    }
    if (!k) return;
    e.preventDefault(); e.stopPropagation();
    if (k === 'push') { clnPress('push', true); clnPress('push', false); } else clnPress(k, true);
  });
}
// 흰수리(전탐석 · 조종석 모두)는 EO/IR 터릿이 돈다 — 조종석 SYSTEM 창 Video(EO/IR) 가 영상을 띄운다
if (EO_ON) frameOn('msnStep', msnStep, 20);   // 화면 그리기 박자(00-sched) — 창이 숨으면 쉰다(최적화 22 · 예전 50ms setInterval · dt 는 msnStep 이 잰다)
if (MSN_ON) {
  // 🎯 Vendor — 3D 조종석 화면(Cockpit Mode · 분할 창이 숨는다)에서만 오른쪽 버튼 줄(#ctl3d) 맨 아래 — 전탐석을 화면 가득(조종석 보기 ⤴ 로 돌아온다)
  //   그 밖에서는 창 위 탭 'Vendor' 로 띄운다(분할 창 · Simple 위 막대)
  setInterval(() => {
    const b = document.getElementById('msn-open-btn'); if (!b) return;
    const ctl = document.getElementById('ctl3d'), inCtl = !!(ctl && ctl.offsetParent);
    if (inCtl) { if (b.parentElement !== ctl) ctl.appendChild(b); b.classList.toggle('sim-btn', true); b.classList.toggle('in-ctl', true); b.style.display = ''; try { if (typeof ckFixedBtnsOrder === 'function') ckFixedBtnsOrder(); } catch (e) { _swallow(e); } }   // 자리는 아래 고정 단추 줄(15-heli3d.js)
    else { if (b.parentElement !== document.body) document.body.appendChild(b); b.classList.toggle('sim-btn', false); b.classList.toggle('in-ctl', false); b.style.display = 'none'; }
    const t = msnPopped() ? '🎯 탑재장비 창' : '🎯 탑재장비'; if (b.textContent !== t) b.textContent = t;
  }, 500);
  try {
    const b = document.createElement('button'); b.id = 'msn-open-btn'; b.type = 'button'; b.textContent = '🎯 탑재장비'; b.title = '탑재장비 — 흰수리 전탐석(EO/IR · SAR 레이더 · 서치라이트 · HCU · DVR)을 화면 가득'; b.style.display = 'none';
    b.addEventListener('click', () => {
      if (msnPopped() && popoutFocus('el-msn')) return;
      const R = _msnBuild(); _msnInPanel = false; R.classList.remove('in-panel'); if (R.parentElement !== document.body) document.body.appendChild(R);   // 숨은 창 안이면 화면 가득으로 꺼낸다
      msnShow(true);
    });
    (document.body ? Promise.resolve() : new Promise(r => document.addEventListener('DOMContentLoaded', r))).then(() => { _msnCss(); document.body.appendChild(b); });
  } catch (e) { _swallow(e); }
  // 조이스틱 버튼에 HCU 동작을 배정할 수 있게(12-joystick.js 설정 화면 '전탐석 HCU' 묶음)
  try {
    const add = (id, label, key, kind = 'hold') => { const a = { id, grp: '전탐석 HCU', label, kind, on: () => hcuPress(key, true), off: () => hcuPress(key, false), run: () => { hcuPress(key, true); hcuPress(key, false); } }; JOY_ACTIONS.push(a); JOY_ACT_BY_ID[id] = a; };
    add('hcuAvt', 'AVT (누름 · 1.5초 해제)', 'avt'); add('hcuLrf', 'LRF (누름 · 2초 연속)', 'lrf'); add('hcuZin', 'ZOOM ▲ 확대', 'zoom:up'); add('hcuZout', 'ZOOM ▼ 축소', 'zoom:dn');
    add('hcuVic', 'VIC 센서 바꾸기', 'vic:up', 'press'); add('hcuEz', '2X 전자 줌', 'ez', 'press'); add('hcuPol', 'POL 백상/흑상', 'pol', 'press');
    add('hcuAuto', 'STEERING AUTO', 'steer:up', 'press'); add('hcuMan', 'STEERING MANUAL', 'steer:dn', 'press'); add('hcuSlew', 'SLEW (POI)', 'slew:up', 'press');
    add('hcuFwd', 'FWD (2초 — 새 전방)', 'slew:dn'); add('hcuStow', 'STOW', 'stow', 'press'); add('hcuMap', 'MAP (POI 고르기)', 'map', 'press');
    add('hcuLaser', 'LASER (누르는 동안)', 'laser'); add('hcuAux', 'AUX — 서치라이트 EO/IR 연동', 'aux', 'press');
    const s = { id: 'hcuSrch', grp: '전탐석 HCU', label: '서치라이트 ON/OFF', kind: 'press', run: () => msnAct('slon') }; JOY_ACTIONS.push(s); JOY_ACT_BY_ID[s.id] = s;
  } catch (e) { _swallow(e); }
  try { if (typeof HELP_ITEMS !== 'undefined') HELP_ITEMS.push(['🎯 Vendor · 흰수리 전탐석', '흰수리면 창 위 탭(CDU · MAP · UPPER … 옆)에 Vendor 가 있다 — 누르면 그 창에 전탐석(EO/IR · SAR 레이더 · 서치라이트 · HCU 조작기 · DVR)이 뜬다. 다른 창에는 PFD · 3D 를 두고 나란히 보며 조종사와 전탐요원이 함께 훈련한다. 창 위 ⧉ POP UP 이나 전탐석 위 막대 ⧉ 새 창 으로 다른 모니터에 띄운다. Simple Mode 는 위 막대의 Vendor, Cockpit Mode 는 오른쪽 버튼 줄 아래 고정 단추 🎯 탑재장비(화면 가득 · 조종석 보기 ⤴ 로 돌아온다). 전탐석이 움직이는 EO/IR 영상은 조종석 SYSTEM 창 Video(Channel EO/IR)에도 나온다. 전탐석 위 막대 ❓ 에 조작법.']); } catch (e) { _swallow(e); }
}
try { appRegister({ msnShow, msnAct, msnSpawn, hcuPress, msnPanelSync }); } catch (e) { _swallow(e); }

// ══════════════════════════════════════════════════════
// 22 AIS 찾기 — 🧰 도구 → 🛳 AIS 찾기(기능 찾기 'AIS')
//   이름(일부 · 대소문자 상관없이) 또는 MMSI(앞자리부터)로 지금 받는 AIS(AIS_NM 안)를 찾는다 — 가까운 차례 · 방위 · 거리
//   고르면: 2D 지도에 AIS 를 겹쳐 그 배로 옮기고 · 레이더 추적 표적(TRK)으로 지정한다(전탐석 TGT 정보 · EO/IR 슬루)
// ══════════════════════════════════════════════════════
function aisFind(q) {
  const s = String(q || '').trim().toUpperCase().replace(/\s+/g, ' ');
  const all = aisTargets().map(c => Object.assign(c, { brg: bearing(S.lat, S.lon, c.lat, c.lon) }));
  const hit = !s ? all : /^\d+$/.test(s) ? all.filter(c => String(c.ais.mmsi).startsWith(s)) : all.filter(c => String(c.ais.name).toUpperCase().includes(s));
  return hit.sort((a, b) => a.nm - b.nm);
}
function aisFindGo(id) {
  const c = aisTargets().find(t => t.id === id); if (!c) return false;
  try { if (!ais.map) { ais.map = true; } aisMapSync(); leafMap.setView([c.lat, c.lon], Math.max(leafMap.getZoom(), 11)); } catch (e) { _swallow(e); }
  try { rdrTrack(c.id, true); } catch (e) { _swallow(e); }
  try { fdrNote(`AIS 찾기 — ${c.ais.name}(MMSI ${c.ais.mmsi}) ${Math.round(c.brg)}° ${c.nm.toFixed(1)}NM`); } catch (e) { _swallow(e); }
  return true;
}
function toggleAisFind() {
  let w = document.getElementById('aisf-wrap');
  if (w && w.style.display === 'flex') { w.style.display = 'none'; return; }
  if (!w) {
    w = document.createElement('div'); w.id = 'aisf-wrap'; w.className = 'diag-like'; document.body.appendChild(w);
    w.innerHTML = `<div class="set-box diag-box"><div class="set-bar"><b>🛳 AIS 찾기</b><button class="sim-btn" data-af="x">✕</button></div>
      <div class="set-row"><span>이름 · MMSI</span><div><input data-afq="1" placeholder="예: SAMHO · 440…" style="width:200px" autocomplete="off"></div></div>
      <div data-afv="list" style="overflow:auto;max-height:50vh"></div>
      <div class="set-note">지금 받는 AIS(${AIS_NM}NM 안)만 찾습니다 — 고르면 2D 지도에 AIS 를 겹쳐 그 배로 옮기고 레이더 추적 표적으로 지정합니다. AIS 가 없는 배(NO AIS)는 레이더 · EO/IR 로 찾습니다.</div></div>`;
    w.addEventListener('click', e => {
      if (e.target === w) { w.style.display = 'none'; return; }
      const b = e.target.closest('[data-af]'); if (!b) return;
      if (b.dataset.af === 'x') { w.style.display = 'none'; return; }
      if (aisFindGo(b.dataset.af)) _aisFindRender();
    });
    w.querySelector('[data-afq]').addEventListener('input', () => _aisFindRender());
  }
  w.style.display = 'flex'; _aisFindRender();
  try { w.querySelector('[data-afq]').focus(); } catch (e) { _swallow(e); }
}
function _aisFindRender() {
  const w = document.getElementById('aisf-wrap'); if (!w) return;
  const q = w.querySelector('[data-afq]').value, L = aisFind(q);
  w.querySelector('[data-afv="list"]').innerHTML = L.length ? L.map(c => `<div class="set-row"><span>${escHtml(aisLabel(c))}<br><small>MMSI ${escHtml(c.ais.mmsi)} · ${escHtml(c.name)}</small></span>` +
    `<div>${Math.round(c.brg)}° ${c.nm.toFixed(1)}NM${c.spd > 0.5 ? ` · ${Math.round(c.spd)}kt` : ''} <button class="sim-btn ${typeof rdr !== 'undefined' && rdr.tgt === c.id ? 'on' : ''}" data-af="${escHtml(c.id)}">보기 · 추적</button></div></div>`).join('')
    : `<div class="set-note">${q ? `'${escHtml(q)}' — 찾지 못했습니다` : '받는 AIS 가 없습니다(🎯 Vendor 에서 선박을 띄우거나 협동 자산 · 함정을 부르십시오)'}</div>`;
}
try { appRegister({ toggleAisFind }); } catch (e) { _swallow(e); }
