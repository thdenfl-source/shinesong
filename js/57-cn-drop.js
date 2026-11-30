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
// ══════════════════════════════════════════════════════
const DROP_STORES = {
  raft:   { name: '구명뗏목(6인)', vz: 9,  tau: 1.6, n: 2 },
  marker: { name: '해상 표지(연막 · 조명)', vz: 30, tau: 0.8, n: 6 },
  kit:    { name: 'SAR 키트(낙하산)', vz: 6, tau: 2.2, n: 2 },
};
const drop = { store: 'raft', target: 'sar', left: { raft: 2, marker: 6, kit: 2 }, items: [], log: [] };
const DROP_ON = () => typeof acFixedWing === 'function' && acFixedWing();
const _dropMps = kt => kt * 0.514444;
// 바람이 가는 쪽 속도(북 · 동 m/s)
function dropWindNE() { try { if (!(windSpd > 0)) return [0, 0]; const d = (windDir + 180) * D2R, w = _dropMps(windSpd); return [w * Math.cos(d), w * Math.sin(d)]; } catch (e) { return [0, 0]; } }
// 기체 대지 속도(북 · 동 m/s) — 대기 속도 + 바람
function dropAcVelNE() { const h = (S.hdg || 0) * D2R, v = _dropMps(S.spd || 0), [wn, we] = dropWindNE(); return [v * Math.cos(h) + wn, v * Math.sin(h) + we]; }
function dropTarget(k = drop.target) {
  try {
    if (k === 'sar' && typeof sar !== 'undefined' && sar.on && Number.isFinite(sar.lat)) return { lat: sar.lat, lon: sar.lon, name: '요구조자' };
    if (k === 'datum' && typeof spatDatum === 'function') { const d = spatDatum(); return { lat: d.lat, lon: d.lon, name: '수색 기준점' }; }
    if (k === 'map' && typeof leafMap !== 'undefined') { const c = leafMap.getCenter(); return { lat: c.lat, lon: c.lng, name: '지도 가운데' }; }
  } catch (e) { _swallow(e); }
  return null;
}
function _dropAglM() { let ra = 0; try { ra = radarAltFt(); } catch (e) { ra = S.alt || 0; } return Math.max(0, ra) * 0.3048; }
const _dropOff = (lat, lon, n, e) => [lat + n / 111320, lon + e / (111320 * Math.cos(lat * D2R))];
// 놓으면 떨어질 곳까지의 변위(북 · 동 m) · 낙하 시간
function dropDisplacement(store = drop.store, aglM = _dropAglM()) {
  const st = DROP_STORES[store], T = aglM / st.vz, [vn, ve] = dropAcVelNE(), [wn, we] = dropWindNE();
  const k = st.tau * (1 - Math.exp(-T / st.tau));                     // 던진 몫(바람에 다가가는 동안)
  return { n: (vn - wn) * k + wn * T, e: (ve - we) * k + we * T, T, drift: Math.hypot(wn, we) * T };
}
// CARP — 목표에서 변위만큼 거슬러
function dropCarp(store = drop.store) {
  const tg = dropTarget(); if (!tg) return null;
  const d = dropDisplacement(store), [la, lo] = _dropOff(tg.lat, tg.lon, -d.n, -d.e);
  const [vn, ve] = dropAcVelNE(), gs = Math.hypot(vn, ve);
  const dn = (la - S.lat) * 111320, de = (lo - S.lon) * 111320 * Math.cos(S.lat * D2R);
  const along = gs > 1 ? (dn * vn + de * ve) / gs : Math.hypot(dn, de), cross = gs > 1 ? (-dn * ve + de * vn) / gs : 0;
  return { lat: la, lon: lo, tg, d, dist: Math.hypot(dn, de), brg: (Math.atan2(de, dn) / D2R + 360) % 360, along, cross, tta: gs > 1 ? along / gs : null, gs,
    cue: gs > 1 && Math.abs(along) < gs * 0.5 && Math.abs(cross) < 50 };
}
// 투하 — 떨어지는 것을 하나 띄운다
function dropRelease() {
  if (typeof iosFwd === 'function' && iosFwd('dropRelease', arguments)) return false;
  const k = drop.store; if (!(drop.left[k] > 0)) { try { uiToast(`${DROP_STORES[k].name} — 남은 것이 없습니다`, 'warn', 2000); } catch (e) { _swallow(e); } return false; }
  drop.left[k]--;
  const [vn, ve] = dropAcVelNE(), c = dropCarp();
  drop.items.push({ k, lat: S.lat, lon: S.lon, z: _dropAglM(), vn, ve, t: 0, tg: c ? c.tg : null, cueAt: c ? c.cue : false });
  try { uiToast(`${DROP_STORES[k].name} 투하${c ? (c.cue ? ' — CARP 에서' : ` — CARP ${Math.round(Math.abs(c.along))}m ${c.along > 0 ? '앞' : '지나서'}`) : ''}`, 'ok', 2200); } catch (e) { _swallow(e); }
  try { if (typeof fdrNote === 'function') fdrNote(`투하 — ${DROP_STORES[k].name}`); } catch (e) { _swallow(e); }
  dropRender(); return true;
}
// 한 걸음(dt 시뮬 초)
function dropStep(dt) {
  if (!(dt > 0) || !drop.items.length) return;
  const [wn, we] = dropWindNE();
  drop.items = drop.items.filter(it => {
    const st = DROP_STORES[it.k], n = Math.max(1, Math.ceil(dt / 0.05)), s = dt / n;
    for (let i = 0; i < n && it.z > 0; i++) {
      it.vn += (wn - it.vn) * (s / st.tau); it.ve += (we - it.ve) * (s / st.tau);
      [it.lat, it.lon] = _dropOff(it.lat, it.lon, it.vn * s, it.ve * s); it.z -= st.vz * s; it.t += s;
    }
    if (it.z > 0) return true;
    const miss = it.tg ? distance(it.lat, it.lon, it.tg.lat, it.tg.lon) * 1852 : null;
    drop.log.unshift({ k: it.k, lat: it.lat, lon: it.lon, miss, t: it.t, cue: it.cueAt });
    drop.log = drop.log.slice(0, 10);
    try { uiToast(`${DROP_STORES[it.k].name} 착수${miss != null ? ` — 목표에서 ${Math.round(miss)}m` : ''}`, miss != null && miss <= 50 ? 'ok' : 'warn', 3500); } catch (e) { _swallow(e); }
    try { if (typeof fdrNote === 'function') fdrNote(`착수 — ${DROP_STORES[it.k].name}${miss != null ? ` · 빗나감 ${Math.round(miss)}m` : ''}`); } catch (e) { _swallow(e); }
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
  if (typeof iosFwd === 'function' && iosFwd('dropSet', arguments)) return;
  if (k === 'store' && DROP_STORES[v]) drop.store = v;
  else if (k === 'target') drop.target = v;
  else if (k === 'reload') drop.left = Object.fromEntries(Object.entries(DROP_STORES).map(([s, o]) => [s, o.n]));
  dropRender(); dropMapSync();
}
function dropRender() {
  const w = document.getElementById('drop-wrap'); if (!w || w.style.display === 'none') return;
  const c = dropCarp(), d = dropDisplacement(), agl = _dropAglM() / 0.3048, last = drop.log[0];
  const mmss = s => s == null ? '—' : `${s < 0 ? '−' : ''}${Math.floor(Math.abs(s) / 60)}:${String(Math.round(Math.abs(s) % 60)).padStart(2, '0')}`;
  w.innerHTML = `<div class="spat-box"><div class="set-bar"><b>🪂 투하 — CARP</b><button class="sim-btn" data-dropb="x">✕</button></div>
    <div class="set-row"><span>투하물</span><div>${Object.entries(DROP_STORES).map(([k, s]) => `<button class="sim-btn ${drop.store === k ? 'on' : ''}" data-dropb="store:${k}">${s.name} <small>${drop.left[k]}</small></button>`).join('')}</div></div>
    <div class="set-row"><span>목표</span><div>${[['sar', '요구조자'], ['datum', '수색 기준점'], ['map', '지도 가운데']].map(([k, t]) => `<button class="sim-btn ${drop.target === k ? 'on' : ''}" data-dropb="target:${k}">${t}</button>`).join('')}</div></div>
    <div class="spat-sum">AGL <b>${Math.round(agl)}</b>ft · GS <b>${c ? Math.round(c.gs / 0.514444) : Math.round(S.spd || 0)}</b>kt · 낙하 <b>${d.T.toFixed(1)}</b>s · 바람 표류 <b>${Math.round(d.drift)}</b>m</div>
    <div class="drop-cue ${c && c.cue ? 'go' : ''}">${!c ? '목표가 없습니다 — 요구조자를 놓거나 목표를 고르세요' : c.cue ? '▼ DROP — 지금 투하' : `CARP ${String(Math.round(c.brg)).padStart(3, '0')}° · ${(c.dist / 1852).toFixed(2)}NM · ${mmss(c.tta)} · 옆 ${Math.round(c.cross)}m`}</div>
    <div class="set-row"><span></span><div><button class="sim-btn on" data-dropb="rel">🪂 투하</button><button class="sim-btn" data-dropb="reload">다시 싣기</button></div></div>
    ${last ? `<div class="set-note">마지막 착수 — ${DROP_STORES[last.k].name}${last.miss != null ? ` · 목표에서 <b>${Math.round(last.miss)}m</b>` : ''} · 낙하 ${last.t.toFixed(1)}s${last.cue ? ' · CARP 에서 투하' : ''}</div>` : ''}
    <div class="set-note">바람을 안고(맞바람으로) 낮게 · 천천히 지나가며 CARP 에서 놓는다 — 뗏목은 요구조자 바람 위쪽에 떨어지면 떠내려와 닿는다.</div></div>`;
}
function toggleDrop() {
  let w = document.getElementById('drop-wrap');
  if (w && w.style.display !== 'none') { w.style.display = 'none'; dropMapSync(); return; }
  if (!w) {
    w = document.createElement('div'); w.id = 'drop-wrap'; document.body.appendChild(w);
    w.addEventListener('click', e => {
      if (e.target === w) { w.style.display = 'none'; dropMapSync(); return; }
      const b = e.target.closest('[data-dropb]'); if (!b) return;
      const [k, v] = b.dataset.dropb.split(':');
      if (k === 'x') { w.style.display = 'none'; dropMapSync(); }
      else if (k === 'rel') dropRelease();
      else if (k === 'reload') dropSet('reload');
      else dropSet(k, v);
    });
  }
  w.style.display = 'flex'; dropRender(); dropMapSync();
}
try { appRegister({ toggleDrop, dropRelease }); } catch (e) { _swallow(e); }
// 도구 메뉴 — 고정익에서만
try { if (DROP_ON() && typeof TOOLS !== 'undefined' && Array.isArray(TOOLS) && !TOOLS.some(t => t[1] === 'toggleDrop')) TOOLS.splice(Math.max(0, TOOLS.findIndex(t => t[1] === 'toggleSarPattern') + 1), 0, ['🪂 투하(CARP)', 'toggleDrop']); } catch (e) { _swallow(e); }
try { if (typeof iosFnAllow === 'function') iosFnAllow(['dropRelease', 'dropSet']); if (typeof iosMirrorAdd === 'function') iosMirrorAdd(['drop']); } catch (e) { _swallow(e); }
(function dropInit() {
  let last = performance.now(), ui = 0;
  setInterval(() => {
    const now = performance.now(), dtr = Math.min(0.5, (now - last) / 1000); last = now;
    let k = 0; try { k = S.running ? (simSpeed || 1) : 0; } catch (e) { k = 0; }
    try { dropStep(dtr * k); } catch (e) { _swallow(e); }
    if (now - ui > 250) { ui = now; try { dropRender(); if (document.getElementById('drop-wrap') && document.getElementById('drop-wrap').style.display !== 'none') dropMapSync(); } catch (e) { _swallow(e); } }
  }, 100);
})();
