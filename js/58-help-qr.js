'use strict';
// ══════════════════════════════════════════════════════
// ⑰ 새 기능 도움말 카드 · ⑱ 설정을 다른 기기로(QR)
//   ⑰ 수색 패턴 · 투하(CARP) · 호이스트 · LSO · HARPOON · 차단기 · 계기판 확대 · 기종별 배치 같은 새 기능마다 짧은 카드.
//      그 창의 제목 줄에 ❓ 단추를 단다 · 도움말(❓)에 '새 기능' 목록 · 창을 처음 열면 한 번 저절로(자동 검사에서는 뜨지 않는다)
//   ⑱ 설정(⚙ 연결 · 자료 탭) — 가벼운 설정(조종 장치 · 단위 · 창 배치 · 화면 · 음성 · 임무)을 QR 몇 장으로 —
//      다른 기기에서 'QR 읽기'로 차례로 찍으면 들여온다. 카메라가 없으면 코드를 복사해 붙여 넣는다.
//      (시나리오 · 저장 비행 · 비행계획 · 차트처럼 큰 것은 빼고 — 그것은 '내보내기' 파일로)
// ══════════════════════════════════════════════════════
const HELP_CARDS = {
  spat: ['🔎 해상 수색 패턴', ['ES 확대 사각형 — 기준점이 정확할 때 · S, S, 2S, 2S … 오른쪽으로 넓혀 간다', 'PS 평행 탐색 — 넓은 구역 · VS 섹터 — 작은 구역을 120°씩 세 번', '탐색 조건을 고르면 간격 · 고도 · 속도가 권고값으로 · 야간은 좁고 낮게', '🗺 지도에 보기 → ✈ 비행계획에 깔기(ES00 …) — NAV 로 따라 난다']],
  drop: ['🪂 투하 — CARP', ['투하물과 목표(요구조자 · 기준점)를 고른다', '맞바람으로 낮게 · 천천히 지나가며 노란 CARP 원을 향한다', '초록 ▼ DROP 이 깜박이면 투하 — 바람에 밀려 목표 근처에 떨어진다', '착수하면 목표에서 빗나간 거리를 알려 준다']],
  hoist: ['🪝 호이스트', ['SAR CONTROL ▲▼ 로 케이블을 풀고 감는다', '아래 띠의 운용사 콜아웃(Forward · Right · Hook down · Steady)대로 기체를 옮긴다', '고리는 진자 — 급히 움직이면 흔들린다(hook swinging) · 부드럽게', '높이 10ft · 반경 10m 안에 20초면 결속 → 감아 올린다(85kg 이 무게에 더해진다)']],
  lso: ['🚢 함정 착함 신호(LSO)', ['착함 원 400m · 갑판 위 300ft 안에서 3D 화면 오른쪽 위에 신호', 'COME ON → 앞/뒤 · 왼/오른 → MOVE DOWN → LAND', '갑판 요동이 한계(롤 6° · 피치 3°)를 넘으면 HOVER · 60ft 아래면 WAVE OFF(빨강)', '팬더는 HARPOON 을 ARMED 로 — 갑판에 닿으면 걸린다']],
  pansys: ['🚁 팬더 계통', ['하부 콘솔 — 기기(판)를 손가락으로 누르면 그 기기가 크게 · ◀ 전체 콘솔(Esc)로 돌아온다', '교범대로 — 연료 패널 FUEL TEST · FUEL JET(덮개) · EMERG FLOAT AUT(90kt) · CDV 155 CPL/F-D COLL·CYCL · CHECK · UPPER 전기 관리 패널 · FADEC MEM ▶', '하부 콘솔 W&B(오른쪽 위 빈 상자 자리) — 승무원 · 승객 · 화물 → 총중량 · 무게중심', 'BREAKER PANEL 5α — 당기면 그 장비가 꺼진다', '연료 — 앞(엔진1) · 뒤(엔진2) 묶음 · 비면 TRANSFER 를 연다', '계기판 7α · 9α 를 누르면 크게 · HARPOON 단추로 갑판 고정']],
  touch: ['📱 휴대폰 · 태블릿', ['계기판을 두 손가락으로 벌리면 크게(최대 4배) · 한 손가락으로 옮긴다', '두 번 톡 — 원래대로', '좁은 세로 화면은 처음 2분할로 열린다']],
  layout: ['🪟 기종별 창 배치', ['분할 · 창마다 고른 화면 · 비율을 기종마다 기억한다', '⚙ 설정 → 화면 → 이 기종 창 배치 처음으로']],
};
function helpCard(k) {
  const c = HELP_CARDS[k]; if (!c) return false;
  let w = document.getElementById('hc-wrap');
  if (!w) { w = document.createElement('div'); w.id = 'hc-wrap'; document.body.appendChild(w); w.addEventListener('click', e => { if (e.target === w || e.target.closest('[data-hcx]')) w.style.display = 'none'; }); }
  w.innerHTML = `<div class="hc-card" role="dialog"><div class="hc-h"><b>${c[0]}</b><button class="sim-btn" data-hcx>✕</button></div><ol>${c[1].map(t => `<li>${t}</li>`).join('')}</ol></div>`;
  w.style.display = 'flex';
  try { localStorage.setItem('hc:' + k, '1'); } catch (e) { _swallow(e); }
  return true;
}
// 창 제목 줄에 ❓ — 창이 그려질 때마다(innerHTML 로 다시 그리는 창들) 붙인다 · 처음 열면 한 번 카드
const HC_WRAPS = { 'spat-wrap': 'spat', 'drop-wrap': 'drop' };
function _hcDecorate() {
  for (const [id, k] of Object.entries(HC_WRAPS)) {
    const w = document.getElementById(id); if (!w || w.style.display === 'none') continue;
    const bar = w.querySelector('.set-bar'); if (bar && !bar.querySelector('.hc-btn')) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'sim-btn hc-btn'; b.dataset.act = 'helpCard'; b.dataset.arg = JSON.stringify([k]); b.title = '이 기능 도움말'; b.textContent = '❓';
      bar.insertBefore(b, bar.lastElementChild);
    }
    let seen = true; try { seen = localStorage.getItem('hc:' + k) === '1'; } catch (e) { _swallow(e); }
    if (!seen && !navigator.webdriver && !document.getElementById('hc-wrap')?.style.display?.includes('flex')) helpCard(k);
  }
  // 도움말(❓ — 31-help.js toggleHelp)에 '새 기능' 목록
  const hl = document.querySelector('#help-wrap .help-list');
  if (hl && !hl.querySelector('.hc-list')) {
    const d = document.createElement('div'); d.className = 'hc-list';
    d.innerHTML = `<b>새 기능</b><span>${Object.entries(HELP_CARDS).map(([k, c]) => `<button class="sim-btn" data-act="helpCard" data-arg='["${k}"]'>${c[0]}</button>`).join('')}</span>`;
    hl.insertBefore(d, hl.firstChild);
  }
}

// ── ⑱ 설정 QR ──
const SQR_SKIP = /^(fdrSaved|scnList|fpl|savedCharts|chartCalib|navStby|tiles|_)/;
const SQR_CHUNK = 900;
function sqrPayload() {
  const all = typeof settingsCollect === 'function' ? settingsCollect() : {};
  const o = {};
  for (const [k, v] of Object.entries(all)) if (!SQR_SKIP.test(k) && typeof v === 'string' && v.length <= 4000) o[k] = v;
  return o;
}
const _sqrB64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const _sqrUnB64 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
async function _sqrZip(text, inflate) {
  if (typeof CompressionStream === 'undefined') return null;
  const S0 = inflate ? new DecompressionStream('deflate-raw') : new CompressionStream('deflate-raw');
  const data = inflate ? text : new TextEncoder().encode(text);
  const out = new Response(new Blob([data]).stream().pipeThrough(S0));
  return inflate ? await out.text() : new Uint8Array(await out.arrayBuffer());
}
// QR 로 가지 않는 것 — 큰 자료(4,000자 넘는 항목) · 시나리오 · 저장 비행 · 비행계획 · 차트(이름만 보인다)
function sqrLeftOut() {
  const all = typeof settingsCollect === 'function' ? settingsCollect() : {};
  return Object.keys(all).filter(k => SQR_SKIP.test(k) || typeof all[k] !== 'string' || all[k].length > 4000);
}
// 설정 → 'SSET|i|n|id|z|조각' 줄들(z: 1 = 줄임 · 0 = 그대로)
async function sqrEncode(o = sqrPayload()) {
  const json = JSON.stringify(o), z = await _sqrZip(json).catch(() => null);
  const body = z ? _sqrB64(z) : _sqrB64(new TextEncoder().encode(json)), id = Math.random().toString(36).slice(2, 6);
  const n = Math.max(1, Math.ceil(body.length / SQR_CHUNK)), parts = [];
  for (let i = 0; i < n; i++) parts.push(`SSET|${i + 1}|${n}|${id}|${z ? 1 : 0}|${body.slice(i * SQR_CHUNK, (i + 1) * SQR_CHUNK)}`);
  return { parts, keys: Object.keys(o).length, bytes: json.length };
}
// 받은 줄들 모으기 — 다 모이면 들여온다
const sqrIn = { id: null, n: 0, got: {} };
async function sqrFeed(line) {
  const m = /^SSET\|(\d+)\|(\d+)\|(\w+)\|([01])\|(.+)$/.exec(String(line || '').trim()); if (!m) return { ok: false, why: '설정 QR 이 아닙니다' };
  const [, i, n, id, z, body] = m;
  if (sqrIn.id !== id) { sqrIn.id = id; sqrIn.n = +n; sqrIn.got = {}; sqrIn.z = z; }
  sqrIn.got[i] = body;
  const have = Object.keys(sqrIn.got).length;
  if (have < sqrIn.n) return { ok: true, have, n: sqrIn.n, done: false };
  const all = Array.from({ length: sqrIn.n }, (_, k) => sqrIn.got[k + 1]).join('');
  const u = _sqrUnB64(all), json = sqrIn.z === '1' ? await _sqrZip(u, true) : new TextDecoder().decode(u);
  sqrIn.id = null;
  if (typeof settingsImport === 'function') settingsImport(json);
  return { ok: true, have, n: +n, done: true, keys: Object.keys(JSON.parse(json)).length };
}
let _sqrPage = 0, _sqrParts = [];
async function sqrShow() {
  const r = await sqrEncode(); _sqrParts = r.parts; _sqrPage = 0;
  let w = document.getElementById('sqr-wrap');
  if (!w) {
    w = document.createElement('div'); w.id = 'sqr-wrap'; document.body.appendChild(w);
    w.addEventListener('click', async e => {
      if (e.target === w || e.target.closest('[data-sqr="x"]')) { w.style.display = 'none'; try { qrScanStop(); } catch (er) { _swallow(er); } return; }
      const b = e.target.closest('[data-sqr]'); if (!b) return;
      const k = b.dataset.sqr;
      if (k === 'prev' || k === 'next') { _sqrPage = Math.max(0, Math.min(_sqrParts.length - 1, _sqrPage + (k === 'next' ? 1 : -1))); _sqrDraw(); }
      else if (k === 'copy') { try { await navigator.clipboard.writeText(_sqrParts.join('\n')); uiToast('설정 코드를 복사했습니다 — 다른 기기의 붙여 넣기 칸에', 'ok', 2500); } catch (er) { _swallow(er); } }
      else if (k === 'scan') sqrScan();
      else if (k === 'backup') { try { settingsExport(); } catch (er) { _swallow(er); uiToast('전체 백업은 ⚙ 설정 → 전체 백업 내보내기에서', 'warn', 3000); } }   // 빠지는 것까지 한 파일로(33-train4.js · 61-admin 이 백업 시각을 적는다)
      else if (k === 'paste') { const t = w.querySelector('textarea').value; let last = null; for (const l of t.split(/\s*\n\s*/)) if (l) last = await sqrFeed(l); _sqrStatus(last); }
    });
  }
  w.style.display = 'flex'; w.dataset.mode = 'out';
  w.innerHTML = `<div class="spat-box"><div class="set-bar"><b>📲 설정을 다른 기기로</b><button class="sim-btn" data-sqr="x">✕</button></div>
    <div class="sqr-qr"></div><div class="sqr-pg"><button class="sim-btn" data-sqr="prev">◀</button><span></span><button class="sim-btn" data-sqr="next">▶</button></div>
    <div class="set-note">설정 ${r.keys}가지(${(r.bytes / 1024).toFixed(1)}KB) — 다른 기기에서 ⚙ 설정 → 연결 · 자료 → <b>QR 읽기</b>로 차례로 찍습니다. 카메라가 없으면 <button class="sim-btn" data-sqr="copy">코드 복사</button> 해 붙여 넣기 칸에.</div>
    ${(() => { const o = sqrPayload(); return typeof settingsSummary === 'function' ? `<div class="set-note">옮기는 것 — ${settingsSummary(o)}${['npx138', 's92ConState', 'panlowcon'].some(k => k in o) ? ' (무전 채널 · 콘솔 스위치 자리 포함)' : ''}</div>` : ''; })()}
    <div class="set-note">시나리오 · 저장 비행 · 비행계획 · 차트는 크기 때문에 빠집니다 — 그것은 '내보내기' 파일로 옮기세요.${(() => { const L = sqrLeftOut(); return L.length ? ` 이번에 빠지는 것 ${L.length}가지: ${L.slice(0, 8).map(k => k.replace(/[<>&"]/g, '')).join(' · ')}${L.length > 8 ? ' …' : ''}` : ''; })()} <button class="sim-btn" data-sqr="backup">💾 전체 백업 파일로</button></div></div>`;
  _sqrDraw();
  return r;
}
async function _sqrDraw() {
  const w = document.getElementById('sqr-wrap'); if (!w) return;
  const q = w.querySelector('.sqr-qr'), pg = w.querySelector('.sqr-pg span');
  if (pg) pg.textContent = `${_sqrPage + 1} / ${_sqrParts.length}`;
  try { if (q && typeof qrSvg === 'function') q.innerHTML = await qrSvg(_sqrParts[_sqrPage]); } catch (e) { if (q) q.textContent = 'QR 을 만들지 못했습니다 — 코드 복사를 쓰세요'; _swallow(e); }
}
function _sqrStatus(r) {
  const s = document.querySelector('#sqr-wrap .sqr-st'); if (!s || !r) return;
  s.textContent = !r.ok ? r.why : r.done ? `✓ 다 받았습니다 — 설정 ${r.keys}가지를 들여왔습니다(다시 열면 반영)` : `${r.have} / ${r.n} 장 받음 — 다음 장을 찍으세요`;
}
function sqrRead() {
  let w = document.getElementById('sqr-wrap'); if (!w) { sqrShow(); w = document.getElementById('sqr-wrap'); }
  w.style.display = 'flex'; w.dataset.mode = 'in';
  w.innerHTML = `<div class="spat-box"><div class="set-bar"><b>📲 다른 기기의 설정 받기</b><button class="sim-btn" data-sqr="x">✕</button></div>
    <div class="sqr-cam"></div><div class="set-row"><span></span><div><button class="sim-btn on" data-sqr="scan">📷 QR 읽기</button></div></div>
    <div class="set-row"><span>코드 붙여 넣기</span><div><textarea rows="3" placeholder="SSET|1|… 줄들"></textarea><button class="sim-btn" data-sqr="paste">들여오기</button></div></div>
    <div class="set-note sqr-st">QR 을 한 장씩 차례로 찍으세요(장 수는 아무 차례로도 된다).</div></div>`;
}
async function sqrScan() {
  const w = document.getElementById('sqr-wrap'), host = w && w.querySelector('.sqr-cam'); if (!host || typeof qrScan !== 'function') return;
  try {
    for (;;) { const txt = await qrScan(host, /^SSET\|/); const r = await sqrFeed(txt); _sqrStatus(r); if (!r.ok || r.done) break; }
  } catch (e) { _sqrStatus({ ok: false, why: '카메라를 쓸 수 없습니다 — 코드 붙여 넣기를 쓰세요' }); _swallow(e); }
}
// 설정 창(⚙ — 33-train4.js · 54-design-c.js 분류)에 줄을 더한다
function _sqrSetRow() {
  const box = document.querySelector('#set-wrap .set-box'); if (!box || box.querySelector('[data-sqr-row]')) return;
  const note = box.querySelector('.set-note');
  const row = document.createElement('div'); row.className = 'set-row'; row.dataset.sqrRow = '1';
  row.innerHTML = `<span>모든 설정 — 다른 기기로(QR)</span><div><button class="sim-btn" data-act="sqrShow">📤 QR 만들기</button><button class="sim-btn" data-act="sqrRead">📷 QR 읽기 · 붙여 넣기</button></div>`;
  box.insertBefore(row, note || null);
  try { if (typeof dzSetDecorate === 'function') dzSetDecorate(); } catch (e) { _swallow(e); }
}
try { appRegister({ helpCard, sqrShow, sqrRead }); } catch (e) { _swallow(e); }
(function hqInit() {
  // 다시 그리는 창들(설정 · 수색 패턴 · 투하 · 도움말)을 지켜보며 붙인다
  const go = () => { try { _hcDecorate(); _sqrSetRow(); } catch (e) { _swallow(e); } };
  // 창을 다시 그리는 함수가 끝나면 곧바로 붙인다(깜박이지 않게)
  ['spatRender', 'dropRender', '_setRender'].forEach(n => {
    const f = window[n]; if (typeof f !== 'function' || f._hq) return;
    const w = function () { const r = f.apply(this, arguments); go(); return r; }; w._hq = true; window[n] = w;
  });
  try { new MutationObserver(go).observe(document.body, { childList: true, subtree: false }); } catch (e) { _swallow(e); }
  setInterval(go, 400);
})();
