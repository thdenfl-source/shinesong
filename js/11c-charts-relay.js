// ════════════════════════════════════════════════════════════════
// 11c-charts-relay.js — CHART 화면 '🔄 차트 갱신' : 단추 하나로 최신 AIRAC 차트를 받는다
// ════════════════════════════════════════════════════════════════
// NOTAM 과 같은 길이다. 공식 사이트(aim.koca.go.kr)는 Map 저장소의 수집기
// (scripts/chart_scrape.py · .github/workflows/chart.yml)만 하루 한 번 두드린다 — 이용자가
// 늘어도 그쪽 부담은 그대로다. 수집기는 비행장 페이지(AD 2.24) · ENR 6 에 걸린 PDF 를
// AIRAC ZIP 과 같은 이름(AD/RKSS/(2-1) AD CHART.pdf)으로 'chart-data' 가지에 올리고,
// 앱은 그 charts.json 을 raw.githubusercontent.com(CORS 허용)에서 읽어
// ① 기기에 없거나 ② 판(주소 · sha1)이 바뀐 차트만 받는다 → ZIP 가져오기와 같은 저장(IndexedDB)으로 넣는다.
// 목록에서 빠진 차트(예전에 이 단추로 받은 것)는 지운다. 받은 판은 localStorage 'chartRelayVer' 에 둔다.
const CHART_RELAY_BASE = 'https://raw.githubusercontent.com/thdenfl-source/Map/chart-data/';
const CHART_RELAY_VER_KEY = 'chartRelayVer';       // { 'RKSS|2-1': sha1(없으면 원본 주소) }
const CHART_RELAY_STATE_KEY = 'chartRelayState';   // { at, published, pending, bytes, total } — 마지막 확인
const CHART_RELAY_RECHECK_MS = 3 * 3600e3;         // CHART 화면을 열 때 이만큼 지났으면 조용히 다시 확인
let chartRelayBusy = false;

function _chartRelayUrl(file) { return CHART_RELAY_BASE + String(file).split('/').map(encodeURIComponent).join('/'); }
function _chartRelayLoad(key) { try { return JSON.parse(localStorage.getItem(key) || 'null') || {}; } catch (e) { return {}; } }
function _chartRelaySave(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { _swallow(e); } }
// 수집기 목록의 한 줄 → ZIP 가져오기와 같은 풀이(같은 저장 열쇠 'ICAO|번호')
function _chartRelayMeta(c) {
  const m = _parseChartPath(c.file || '');
  return m ? { ...m, key: `${m.icao}|${m.num}` } : null;
}
function _chartRelayStamp(c) { return c.sha1 || c.src || c.ver || ''; }
// AIRAC 번호(2612) — eAIP 판 날짜(2026-11-25)는 발효일 하루 앞이라 이틀 뒤로 잰다
function _chartRelayAiracId(published) {
  const t = Date.parse(published + 'T00:00:00Z');
  if (!isFinite(t)) return getSafeAiracInfo().id;
  return typeof airacAt === 'function' ? airacAt(t + 2 * 864e5).id : getSafeAiracInfo().id;
}

async function chartRelayIndex() {
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(CHART_RELAY_BASE + 'charts.json', { signal: ctl.signal, cache: 'no-cache' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    if (!d || d.format !== 1 || !Array.isArray(d.charts)) throw new Error('목록 형식이 다릅니다');
    return d;
  } finally { clearTimeout(tm); }
}

// 받을 것 · 지울 것 — haveKeys: 기기(IndexedDB)에 있는 열쇠들
function chartRelayDiff(d, verMap, haveKeys) {
  const want = [], keep = new Set();
  for (const c of d.charts) {
    const m = _chartRelayMeta(c); if (!m || keep.has(m.key)) continue;
    keep.add(m.key);
    if (verMap[m.key] !== _chartRelayStamp(c) || !haveKeys.has(m.key)) want.push({ c, m });
  }
  const gone = Object.keys(verMap || {}).filter(k => !keep.has(k));
  return { want, gone, bytes: want.reduce((s, w) => s + (+w.c.size || 0), 0), total: keep.size };
}

function _chartRelaySetState(d, diff) {
  _chartRelaySave(CHART_RELAY_STATE_KEY, { at: Date.now(), published: d.published, pending: diff.want.length + diff.gone.length, bytes: diff.bytes, total: diff.total });
}

// CHART 화면을 열면 조용히 확인한다(3시간에 한 번) — 새 차트가 있으면 단추에 표시
let _chartRelayChecking = false, _chartRelayTried = 0;
async function chartRelayAutoCheck(force) {
  if (_chartRelayChecking || chartRelayBusy || importProgress) return;
  if (!force && navigator.webdriver) return;                     // 검사에서는 바깥으로 나가지 않는다
  const st = _chartRelayLoad(CHART_RELAY_STATE_KEY);
  if (!force && st.at && Date.now() - st.at < CHART_RELAY_RECHECK_MS) return;
  if (!force && Date.now() - _chartRelayTried < 10 * 60e3) return;   // 실패해도 10분은 다시 두드리지 않는다
  _chartRelayChecking = true; _chartRelayTried = Date.now();
  try {
    const d = await chartRelayIndex();
    await refreshLocalPdfKeys();                                   // (화면을 다시 그린다)
    _chartRelaySetState(d, chartRelayDiff(d, _chartRelayLoad(CHART_RELAY_VER_KEY), localPdfKeys));
    try { renderCduContent(); } catch (e) { _swallow(e); }
  } catch (e) { _swallow(e); }
  finally { _chartRelayChecking = false; }
}

// 단추 — renderChartsScreen(11b) 이 있으면 부른다
function chartRelayBtnHtml() {
  const st = _chartRelayLoad(CHART_RELAY_STATE_KEY);
  const busy = chartRelayBusy || !!importProgress;
  let sub, color = '#ffd54f', bg = '#1f1a06';
  if (chartRelayBusy) sub = '받는 중…';
  else if (st.at && st.pending > 0) { sub = `새 차트 ${st.pending}개 · AIRAC ${_chartRelayAiracId(st.published)}`; color = '#ff9800'; bg = '#2a1606'; }
  else if (st.at) { sub = `최신 · AIRAC ${_chartRelayAiracId(st.published)} · ${st.total || 0}개`; color = '#4caf50'; bg = '#0a2a0a'; }
  else sub = '최신 AIRAC 차트를 한 번에';
  return `<div id="chart-relay-btn" ${busy ? '' : 'data-act="chartRelayUpdate"'} title="AIM eAIP 차트를 한 번에 받기 — 바뀐 것만 받습니다(Wi-Fi 권장)"
    style="display:flex;align-items:center;justify-content:center;gap:6px;margin-top:4px;padding:5px 4px;border-radius:4px;cursor:${busy ? 'default' : 'pointer'};
    background:${busy ? '#1a1a1a' : bg};color:${busy ? '#555' : color};border:1px solid ${busy ? '#333' : color};">
    <span style="font-size:13px;">${chartRelayBusy ? '⏳' : '🔄'}</span>
    <span style="font-size:10px;font-weight:bold;white-space:nowrap;">차트 갱신</span>
    <span style="font-size:8px;opacity:0.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${sub}</span></div>`;
}

async function _chartRelayFetchPdf(c) {
  let err;
  for (let i = 0; i < 2; i++) {
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 90000);
    try {
      const r = await fetch(_chartRelayUrl(c.file), { signal: ctl.signal, cache: 'no-cache' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const buf = await r.arrayBuffer();
      const h = new Uint8Array(buf, 0, Math.min(4, buf.byteLength));
      if (String.fromCharCode(...h) !== '%PDF') throw new Error('PDF 가 아닙니다');
      return buf;
    } catch (e) { err = e; } finally { clearTimeout(tm); }
  }
  throw err;
}

async function _chartRelayDelete(keys) {
  if (!keys.length) return;
  const db = await openIDB();
  await new Promise((res, rej) => {
    const tx = db.transaction('pdfs', 'readwrite'), s = tx.objectStore('pdfs');
    keys.forEach(k => s.delete(k));
    tx.oncomplete = res; tx.onerror = e => rej(e.target.error);
  });
  const drop = new Set(keys);
  const saved = loadSavedCharts().filter(c => !drop.has(`${c.icao}|${c.chartNum}`));
  try { localStorage.setItem('savedCharts', JSON.stringify(saved)); } catch (e) { _swallow(e); }
}

// '🔄 차트 갱신' — 목록 확인 → (물어본 뒤) 바뀐 것만 받기 → 없어진 것 지우기
async function chartRelayUpdate(opts) {
  if (chartRelayBusy || importProgress) return;
  const ask = !(opts && opts.yes);
  chartRelayBusy = true; renderCduContent();
  let d;
  try {
    try { d = await chartRelayIndex(); }
    catch (e) { await uiAlert('차트 목록을 받지 못했습니다.\n통신 상태를 확인하고 다시 눌러 주세요.\n(' + (e.name === 'AbortError' ? '응답 없음' : e.message) + ')'); return; }
    await refreshLocalPdfKeys();
    const ver = _chartRelayLoad(CHART_RELAY_VER_KEY);
    const diff = chartRelayDiff(d, ver, localPdfKeys);
    _chartRelaySetState(d, diff);
    const id = _chartRelayAiracId(d.published);
    if (!diff.want.length && !diff.gone.length) { uiToast(`차트가 최신입니다 — AIRAC ${id} · ${diff.total}개`, 'ok'); return; }
    if (ask) {
      const mb = (diff.bytes / 1048576).toFixed(diff.bytes < 10485760 ? 1 : 0);
      const ok = await uiConfirm(`AIRAC ${id} 차트 (eAIP ${d.published})\n\n` +
        (diff.want.length ? `· 새로 받을 차트 ${diff.want.length}개 — 약 ${mb} MB\n` : '') +
        (diff.gone.length ? `· AIP 에서 빠진 차트 ${diff.gone.length}개는 지웁니다\n` : '') +
        `\n받을까요? (처음 한 번은 크니 Wi-Fi 를 권합니다)`);
      if (!ok) return;
    }
    await _chartRelayDelete(diff.gone);
    diff.gone.forEach(k => { delete ver[k]; });
    // ZIP 가져오기와 같은 저장 — 하나씩 받아 곧바로 넣는다(메모리를 적게 쓴다)
    const okKeys = new Set();
    const entries = diff.want.map(({ c, m }) => ({
      icao: m.icao, num: m.num, chartName: c.name || m.chartName, cat: m.cat,
      getBuffer: async () => { const b = await _chartRelayFetchPdf(c); okKeys.add(m.key); return b; },
    }));
    chartRelayBusy = false;                    // 진행 막대(importProgress)가 이어받는다
    if (entries.length) await _saveChartEntries(entries, { title: '🔄 차트 갱신', head: `AIRAC ${id} 차트 갱신` });
    // 받은 판을 적고, 목록의 이름 · 주소 · AIRAC 을 새 판으로
    const today = new Date().toISOString().slice(0, 10);
    const byKey = new Map(diff.want.map(w => [w.m.key, w.c]));
    okKeys.forEach(k => { ver[k] = _chartRelayStamp(byKey.get(k)); });
    _chartRelaySave(CHART_RELAY_VER_KEY, ver);
    const saved = loadSavedCharts();
    saved.forEach(s => {
      const c = byKey.get(`${s.icao}|${s.chartNum}`);
      if (!c || !okKeys.has(`${s.icao}|${s.chartNum}`)) return;
      s.airac = id; s.savedAt = today;
      if (c.name) s.chartName = c.name;
      if (c.src && !SECTION_GROUPS[s.icao]) s.url = 'https://aim.koca.go.kr' + c.src.split('/').map(encodeURIComponent).join('/');
    });
    try { localStorage.setItem('savedCharts', JSON.stringify(saved)); } catch (e) { _swallow(e); }
    await refreshLocalPdfKeys();
    _chartRelaySetState(d, chartRelayDiff(d, ver, localPdfKeys));
  } finally {
    chartRelayBusy = false;
    try { renderCduContent(); } catch (e) { _swallow(e); }
  }
}

appRegister({ chartRelayUpdate });
