'use strict';
// ══════════════════════════════════════════════════════
// 67-offline.js — 오프라인 첫 안내(묶음 6 · 27)
//   처음 쓰는 기기에서 한 번 — 인터넷 없이 무엇이 되고 무엇이 안 되는지, 지금 이 기기에 무엇이 받아져 있는지 알려 준다
//     · 앱 파일(서비스 워커 캐시 — 34-infra.js offlineCheck) · 위성 지도 · 3D 지형(🗺 지도 미리 받기 — tileAreas)
//     · 인터넷이 있어야 하는 것(실시간 기상 · 일반 지도(OSM) · 편대 방 · 원격 IOS · 미러 · 차트 갱신 · 공용 포인트)
//   시작 안내(help-overlay)가 닫힌 뒤에 띄운다 · 인터넷이 끊기는 순간에 아직 안 봤으면 그때 띄운다
//   다시 보기: 🧰 도구 → 📴 오프라인 안내 · 기능 찾기 · 🩺 진단 기록
// ══════════════════════════════════════════════════════
const OFFN_KEY = 'offlineNoteSeen';
const OFFN_NEED_NET = [
  ['☁ 실시간 기상', 'METAR · TAF · 레이더 비 · Windy'],
  ['🗺 일반 지도(OSM)', '받아 둘 수 없습니다 — 위성 지도는 미리 받기로'],
  ['✈ 편대 방 · 원격 IOS · 미러', '기기끼리 잇는 기능'],
  ['📄 차트 · NOTAM 갱신', '받아 둔 차트는 그대로 열립니다'],
  ['📍 공용 포인트 · CCTV', ''],
];
function offlineNoteSeen() { try { return localStorage.getItem(OFFN_KEY) === '1'; } catch (e) { return true; } }
async function offlineNoteState() {
  const app = typeof offlineCheck === 'function' ? await offlineCheck() : { cache: false, total: 0, missing: [] };
  const areas = typeof tileAreas === 'function' ? tileAreas() : [];
  return { app, areas, appOk: !!app.cache && !app.missing.length, mapOk: areas.some(a => a.at), online: navigator.onLine !== false };
}
const _offEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
async function _offnRender() {
  const w = document.getElementById('offn-wrap'); if (!w) return null;
  const st = await offlineNoteState();
  const yes = (ok, a, b) => `<b class="${ok ? 'ok' : 'warn'}">${ok ? '✔' : '△'}</b> ${ok ? a : b}`;
  const appTxt = st.app.cache ? (st.appOk ? `준비됨(${st.app.total}개)` : `${st.app.total - st.app.missing.length}/${st.app.total} — ${st.app.missing.length}개 아직`) : '아직 받지 않음';
  const got = st.areas.filter(a => a.at);
  const mapTxt = got.length ? `${got.length}곳(${got.slice(0, 3).map(a => _offEsc(a.name)).join(' · ')}${got.length > 3 ? ' …' : ''})` : '받아 둔 지역 없음 — 인터넷이 끊기면 위성 · 3D 지도가 비어 보입니다';
  w.innerHTML = `<div class="set-box"><div class="set-bar"><b>📴 인터넷 없이 쓸 때</b><button class="sim-btn" data-offn="x">✕</button></div>
    <div class="set-note">${st.online ? '지금은 인터넷이 연결돼 있습니다.' : '<b class="warn">지금 인터넷이 끊겨 있습니다.</b>'} 비행 · 계기 · 조종석 · 시나리오 · 저장 비행은 인터넷 없이도 돕니다.</div>
    <div class="set-row"><span>앱 파일</span><div>${yes(st.appOk, appTxt, appTxt)} ${st.appOk ? '' : '<button class="sim-btn" data-offn="app">지금 모두 받아 두기</button>'}</div></div>
    <div class="set-row"><span>위성 지도 · 3D 지형</span><div>${yes(!!got.length, mapTxt, mapTxt)} <button class="sim-btn" data-offn="map">🗺 지도 미리 받기</button></div></div>
    <div class="set-row"><span>인터넷이 있어야</span><div class="offn-need">${OFFN_NEED_NET.map(([a, b]) => `<div>${a}${b ? ` <i>${b}</i>` : ''}</div>`).join('')}</div></div>
    <div class="set-row"><span></span><div><button class="sim-btn" data-offn="ok">알겠습니다</button></div></div>
    <div class="set-note">다시 보기 — 🧰 도구 → 📴 오프라인 안내</div></div>`;
  return st;
}
function toggleOfflineNote(force) {
  let w = document.getElementById('offn-wrap');
  if (w && w.style.display === 'flex' && force !== true) { w.style.display = 'none'; return false; }
  if (!w) {
    w = document.createElement('div'); w.id = 'offn-wrap'; document.body.appendChild(w);
    w.addEventListener('click', e => {
      const b = e.target.closest('[data-offn]');
      if (e.target === w || (b && (b.dataset.offn === 'x' || b.dataset.offn === 'ok'))) { w.style.display = 'none'; offlineNoteMark(); return; }
      if (!b) return;
      if (b.dataset.offn === 'map') { w.style.display = 'none'; offlineNoteMark(); try { toggleTilePrep(); } catch (er) { _swallow(er); } }
      else if (b.dataset.offn === 'app') {
        b.disabled = true; b.textContent = '받는 중…';
        offlinePrepare().then(r => { try { uiToast(r.missing.length ? `${r.missing.length}개를 받지 못했습니다(인터넷 확인)` : '앱 파일 준비 완료 — 인터넷 없이도 열립니다'); } catch (er) { _swallow(er); } _offnRender(); });
      }
    });
  }
  w.style.display = 'flex';
  return _offnRender();
}
function offlineNoteMark() { try { localStorage.setItem(OFFN_KEY, '1'); } catch (e) { _swallow(e); } }
// 처음 한 번 — 시작 안내가 닫혀 있고 다른 창이 없을 때. 자동 검사(webdriver)에서는 저절로 띄우지 않는다
function offlineNoteAuto(now) {
  if (offlineNoteSeen() || (navigator.webdriver && now !== true)) return false;
  const help = document.getElementById('help-overlay');
  if (help && getComputedStyle(help).display !== 'none') return false;
  toggleOfflineNote(true); return true;
}
(function offlineNoteWatch() {
  let n = 0;
  const id = setInterval(() => { try { if (offlineNoteAuto() || offlineNoteSeen() || ++n > 120) clearInterval(id); } catch (e) { _swallow(e); clearInterval(id); } }, 5000);
  // 인터넷이 끊기는 순간 — 아직 안 봤으면 지금 · 봤어도 지도를 받아 둔 곳이 없으면 짧게 알린다
  window.addEventListener('offline', () => {
    try {
      if (!offlineNoteSeen()) { if (!navigator.webdriver) toggleOfflineNote(true); return; }
      const got = typeof tileAreas === 'function' ? tileAreas().filter(a => a.at).length : 0;
      if (!got) uiToast('받아 둔 지도가 없어 위성 · 3D 지도가 비어 보일 수 있습니다 — 📴 오프라인 안내', 'warn', 5000);
    } catch (e) { _swallow(e); }
  });
})();
try { appRegister({ toggleOfflineNote }); } catch (e) { _swallow(e); }
try { if (typeof TOOLS !== 'undefined') { const i = TOOLS.findIndex(t => t[1] === 'toggleTilePrep'); TOOLS.splice(i < 0 ? TOOLS.length : i + 1, 0, ['📴 오프라인 안내', 'toggleOfflineNote']); } } catch (e) { _swallow(e); }
try { if (typeof FIND_ITEMS !== 'undefined') FIND_ITEMS.push(['📴 오프라인 안내', 'toggleOfflineNote', '오프라인 인터넷 없이 끊김 캐시 지도 받기 처음']); } catch (e) { _swallow(e); }
