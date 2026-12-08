'use strict';
// ══════════════════════════════════════════════════════
// CN-235 해상 초계 — 투하(구명뗏목 · 해상 표지 · SAR 키트)와 투하 지점(CARP — Computed Air Release Point)
//   (수색 레이더 · EO/IR · AIS 해상 표적은 전탐석 Vendor — 37-mission.js 가 이미 CN-235 에도 있다)
//   도구 메뉴 '🪂 투하(CARP)' — 고정익(CN-235)에서만
//   셈(투하물마다 낙하 속도 vz · 던짐 시간 τ):
//     낙하 시간 T = 높이(AGL) / vz · 투하 뒤 수평 속도는 τ 로 바람 속도에 다가간다(공기 저항)
//     떨어진 곳 = 놓은 곳 + (기체 대지 속도 − 바람) × τ + 바람 × T  ⇒  CARP = 목표 − 그 거리
//   패널: 목표(요구조자 · 수색 기준점 · 지도 가운데) · 투하물 · AGL · 대지 속도 · 낙하 시간 · 바람 표류 ·
//         CARP 까지 방위 · 거리 · 시간 · DROP 신호(0.5초 안 · 옆으로 50m 안) · 투하 단추 · 남은 수 · 착수 지점과 빗나간 거리
//   CN-235 전용 파일(index.html data-ac="cn235" — 00-acload.js 가 그 기종일 때만 읽는다 · 단순화 10). 다른 파일은 이 파일의
//   이름을 부르지 않는다(도움말 카드는 appHook('dropRender') · 58-help-qr.js). 꾸밈(#drop-wrap · .drop-cue)도 여기서 붙인다.
// ══════════════════════════════════════════════════════
try { appStyleAdd('cn-drop', String.raw`#drop-wrap { background: rgba(0, 0, 0, 0.25); }
#drop-wrap .spat-box { width: min(600px, 96vw); }
.drop-cue { margin: 6px 12px; padding: 10px; border-radius: var(--r-md); border: 1px solid var(--c-line); background: #0b1218; color: var(--c-text); font: bold 15px var(--f-mono); text-align: center; }
.drop-cue.go { border-color: var(--c-ok); color: #001a08; background: var(--c-ok); animation: ui-toast-alert 0.6s ease-in-out infinite; }
#drop-wrap .sim-btn small { opacity: 0.75; margin-left: 4px; }`); } catch (e) { _swallow(e); }
const DROP_STORES = {
  raft:   { name: '구명뗏목(6인)', vz: 9,  tau: 1.6, n: 2 },
  marker: { name: '해상 표지(연막 · 조명)', vz: 30, tau: 0.8, n: 6 },
  kit:    { name: 'SAR 키트(낙하산)', vz: 6, tau: 2.2, n: 2 },
};
const drop = { store: 'raft', target: 'sar', left: { raft: 2, marker: 6, kit: 2 }, items: [], log: [] };
const DROP_ON = () => acFixedWing();
const _dropMps = kt => kt * 0.514444;
// 바람이 가는 쪽 속도(북 · 동 m/s)
function dropWindNE() { try { if (!(windSpd > 0)) return [0, 0]; const d = (windDir + 180) * D2R, w = _dropMps(windSpd); return [w * Math.cos(d), w * Math.sin(d)]; } catch (e) { return [0, 0]; } }
// 기체 대지 속도(북 · 동 m/s) — 대기 속도 + 바람
function dropAcVelNE() { const h = (S.hdg || 0) * D2R, v = _dropMps(S.spd || 0), [wn, we] = dropWindNE(); return [v * Math.cos(h) + wn, v * Math.sin(h) + we]; }
function dropTarget(k = drop.target) {
  try {
    if (k === 'sar' && typeof sar !== 'undefined' && sar.on && Number.isFinite(sar.lat)) return { lat: sar.lat, lon: sar.lon, name: '요구조자' };
    if (k === 'datum') { const d = spatDatum(); return { lat: d.lat, lon: d.lon, name: '수색 기준점' }; }
    if (k === 'map' && typeof leafMap !== 'undefined') { const c = leafMap.getCenter(); return { lat: c.lat, lon: c.lng, name: '지도 가운데' }; }
  } catch (e) { _swallow(e); }
  return null;
}
function _dropAglM() { let ra = 0; try { ra = radarAltFt(); } catch (e) { ra = S.alt || 0; } return Math.max(0, ra) * FT2M; }
// 놓으면 떨어질 곳까지의 변위(북 · 동 m) · 낙하 시간
function dropDisplacement(store = drop.store, aglM = _dropAglM()) {
  const st = DROP_STORES[store], T = aglM / st.vz, [vn, ve] = dropAcVelNE(), [wn, we] = dropWindNE();
  const k = st.tau * (1 - Math.exp(-T / st.tau));                     // 던진 몫(바람에 다가가는 동안)
  return { n: (vn - wn) * k + wn * T, e: (ve - we) * k + we * T, T, drift: Math.hypot(wn, we) * T };
}
// CARP — 목표에서 변위만큼 거슬러
function dropCarp(store = drop.store) {
  const tg = dropTarget(); if (!tg) return null;
  const d = dropDisplacement(store), [la, lo] = llOffM(tg.lat, tg.lon, -d.n, -d.e);
  const [vn, ve] = dropAcVelNE(), gs = Math.hypot(vn, ve);
  const dn = (la - S.lat) * M_PER_DEG, de = (lo - S.lon) * mPerDegLon(S.lat);
  const along = gs > 1 ? (dn * vn + de * ve) / gs : Math.hypot(dn, de), cross = gs > 1 ? (-dn * ve + de * vn) / gs : 0;
  return { lat: la, lon: lo, tg, d, dist: Math.hypot(dn, de), brg: (Math.atan2(de, dn) / D2R + 360) % 360, along, cross, tta: gs > 1 ? along / gs : null, gs,
    cue: gs > 1 && Math.abs(along) < gs * 0.5 && Math.abs(cross) < 50 };
}
// 투하 — 떨어지는 것을 하나 띄운다
function dropRelease() {
  const k = drop.store; if (!(drop.left[k] > 0)) { uiToast(`${DROP_STORES[k].name} — 남은 것이 없습니다`, 'warn', 2000); return false; }
  drop.left[k]--;
  const [vn, ve] = dropAcVelNE(), c = dropCarp();
  drop.items.push({ k, lat: S.lat, lon: S.lon, z: _dropAglM(), vn, ve, t: 0, tg: c ? c.tg : null, cueAt: c ? c.cue : false });
  uiToast(`${DROP_STORES[k].name} 투하${c ? (c.cue ? ' — CARP 에서' : ` — CARP ${Math.round(Math.abs(c.along))}m ${c.along > 0 ? '앞' : '지나서'}`) : ''}`, 'ok', 2200);
  try { fdrNote(`투하 — ${DROP_STORES[k].name}`); } catch (e) { _swallow(e); }
  _dropRun(); dropRender(); return true;
}
// 한 걸음(dt 시뮬 초)
function dropStep(dt) {
  if (!(dt > 0) || !drop.items.length) return;
  const [wn, we] = dropWindNE();
  drop.items = drop.items.filter(it => {
    const st = DROP_STORES[it.k], n = Math.max(1, Math.ceil(dt / 0.05)), s = dt / n;
    for (let i = 0; i < n && it.z > 0; i++) {
      it.vn += (wn - it.vn) * (s / st.tau); it.ve += (we - it.ve) * (s / st.tau);
      [it.lat, it.lon] = llOffM(it.lat, it.lon, it.vn * s, it.ve * s); it.z -= st.vz * s; it.t += s;
    }
    if (it.z > 0) return true;
    const miss = it.tg ? distance(it.lat, it.lon, it.tg.lat, it.tg.lon) * NM2M : null;
    drop.log.unshift({ k: it.k, lat: it.lat, lon: it.lon, miss, t: it.t, cue: it.cueAt });
    drop.log = drop.log.slice(0, 10);
    uiToast(`${DROP_STORES[it.k].name} 착수${miss != null ? ` — 목표에서 ${Math.round(miss)}m` : ''}`, miss != null && miss <= 50 ? 'ok' : 'warn', 3500);
    try { fdrNote(`착수 — ${DROP_STORES[it.k].name}${miss != null ? ` · 빗나감 ${Math.round(miss)}m` : ''}`); } catch (e) { _swallow(e); }
    dropMapSync(); dropRender();
    return false;
  });
}
// 지도 — CARP(노랑 십자) · 목표 · 착수(주황 원)
let _dropLayer = null;
function dropMapSync() {
  try {
    if (typeof L === 'undefined' || !leafMap) return;
    if (_dropLayer) { leafMap.removeLayer(_dropLayer); _dropLayer = null; }
    const w = document.getElementById('drop-wrap'); if (!(w && w.style.display !== 'none') && !drop.log.length) return;
    const ls = [];
    const c = dropCarp();
    if (c && w && w.style.display !== 'none') {
      ls.push(L.circleMarker([c.lat, c.lon], { radius: 7, color: '#ffd23a', weight: 2, fillOpacity: 0.2 }).bindTooltip('CARP'));
      ls.push(L.polyline([[c.lat, c.lon], [c.tg.lat, c.tg.lon]], { color: '#ffd23a', weight: 1, dashArray: '4 4' }));
    }
    drop.log.forEach(l => ls.push(L.circleMarker([l.lat, l.lon], { radius: 5, color: '#ff9a3c', weight: 2, fillOpacity: 0.7 }).bindTooltip(`${DROP_STORES[l.k].name}${l.miss != null ? ' · ' + Math.round(l.miss) + 'm' : ''}`)));
    _dropLayer = L.layerGroup(ls).addTo(leafMap);
  } catch (e) { _swallow(e); }
}
function dropSet(k, v) {
  if (k === 'store' && DROP_STORES[v]) drop.store = v;
  else if (k === 'target') drop.target = v;
  else if (k === 'reload') drop.left = Object.fromEntries(Object.entries(DROP_STORES).map(([s, o]) => [s, o.n]));
  dropRender(); dropMapSync();
}
function dropRender() {
  const w = document.getElementById('drop-wrap'); if (!w || w.style.display === 'none') return;
  const c = dropCarp(), d = dropDisplacement(), agl = _dropAglM() / FT2M, last = drop.log[0];
  const mmss = s => s == null ? '—' : `${s < 0 ? '−' : ''}${Math.floor(Math.abs(s) / 60)}:${String(Math.round(Math.abs(s) % 60)).padStart(2, '0')}`;
  w.innerHTML = `<div class="spat-box"><div class="set-bar"><b>🪂 투하 — CARP</b><button class="sim-btn" data-dropb="x">✕</button></div>
    <div class="set-row"><span>투하물</span><div>${Object.entries(DROP_STORES).map(([k, s]) => `<button class="sim-btn ${drop.store === k ? 'on' : ''}" data-dropb="store:${k}">${s.name} <small>${drop.left[k]}</small></button>`).join('')}</div></div>
    <div class="set-row"><span>목표</span><div>${[['sar', '요구조자'], ['datum', '수색 기준점'], ['map', '지도 가운데']].map(([k, t]) => `<button class="sim-btn ${drop.target === k ? 'on' : ''}" data-dropb="target:${k}">${t}</button>`).join('')}</div></div>
    <div class="spat-sum">AGL <b>${Math.round(agl)}</b>ft · GS <b>${c ? Math.round(c.gs / 0.514444) : Math.round(S.spd || 0)}</b>kt · 낙하 <b>${d.T.toFixed(1)}</b>s · 바람 표류 <b>${Math.round(d.drift)}</b>m</div>
    <div class="drop-cue ${c && c.cue ? 'go' : ''}">${!c ? '목표가 없습니다 — 요구조자를 놓거나 목표를 고르세요' : c.cue ? '▼ DROP — 지금 투하' : `CARP ${String(Math.round(c.brg)).padStart(3, '0')}° · ${(c.dist / NM2M).toFixed(2)}NM · ${mmss(c.tta)} · 옆 ${Math.round(c.cross)}m`}</div>
    <div class="set-row"><span></span><div><button class="sim-btn on" data-dropb="rel">🪂 투하</button><button class="sim-btn" data-dropb="reload">다시 싣기</button></div></div>
    ${last ? `<div class="set-note">마지막 착수 — ${DROP_STORES[last.k].name}${last.miss != null ? ` · 목표에서 <b>${Math.round(last.miss)}m</b>` : ''} · 낙하 ${last.t.toFixed(1)}s${last.cue ? ' · CARP 에서 투하' : ''}</div>` : ''}
    <div class="set-note">바람을 안고(맞바람으로) 낮게 · 천천히 지나가며 CARP 에서 놓는다 — 뗏목은 요구조자 바람 위쪽에 떨어지면 떠내려와 닿는다.</div></div>`;
  appHookRun('dropRender');   // 31-help — 제목 줄 ❓ · 새 기능 카드
}
const _dropWin = appModal('drop-wrap', {
  attr: 'dropb',
  onClick(val) {
    const [k, v] = val.split(':');
    if (k === 'rel') dropRelease();
    else if (k === 'reload') dropSet('reload');
    else dropSet(k, v);
  },
  onOpen: () => { dropRender(); dropMapSync(); _dropRun(); },
  onClose: () => dropMapSync(),
});
function toggleDrop() { _dropWin.toggle(); }
try { appRegister({ toggleDrop, dropRelease }); } catch (e) { _swallow(e); }
// 도구 메뉴 — 고정익에서만
try { if (DROP_ON() && typeof TOOLS !== 'undefined' && Array.isArray(TOOLS) && !TOOLS.some(t => t[1] === 'toggleDrop')) TOOLS.splice(Math.max(0, TOOLS.findIndex(t => t[1] === 'toggleSarPattern') + 1), 0, ['🪂 투하(CARP)', 'toggleDrop']); } catch (e) { _swallow(e); }
// 박자(100ms) — 떨어지는 것이 있거나 창이 열려 있을 때만 돈다(단순화 10 — 전에는 모든 기종에서 늘 돌았다).
//   투하(dropRelease) · 창 열기가 걸고, 다 떨어지고 창이 닫히면 스스로 멈춘다 · 창이 열려 있으면 0.25초마다 CARP 를 다시 그린다
const _dropLoop = { id: 0, last: 0, ui: 0 };
function dropTick() {
  const now = performance.now(), dtr = Math.min(0.5, (now - _dropLoop.last) / 1000); _dropLoop.last = now;
  try { dropStep(dtr * simRate()); } catch (e) { _swallow(e); }
  const open = _dropWin.isOpen();
  if (open && now - _dropLoop.ui > 250) { _dropLoop.ui = now; try { dropRender(); dropMapSync(); } catch (e) { _swallow(e); } }
  if (!open && !drop.items.length) { clearInterval(_dropLoop.id); _dropLoop.id = 0; }
}
function _dropRun() { if (_dropLoop.id) return; _dropLoop.last = performance.now(); _dropLoop.id = setInterval(dropTick, 100); }
