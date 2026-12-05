'use strict';
// ══════════════════════════════════════════════════════
// 71-devscr.js — 📱 기기 분리: 칵핏 모드의 시현창을 하나씩 휴대폰 · 태블릿(카메라가 있는 기기)에 띄운다 — 먼저 CDU
//   쓰는 법: 칵핏 모드 🪟 패널 → 📱 기기 분리 → QR 을 휴대 기기 카메라로 찍는다 → remote.html 이 열려 CDU 가 보인다
//   · 기기에서 누르면(버튼 · 노브 끌기 · 슬라이더 · 길게 누르기) PC 의 진짜 CDU 에 그대로 전한다 — 계산은 모두 PC 가 한다
//     (기기는 보이고 전하기만 — 앱을 통째로 돌리지 않으니 가볍고, 시작 비밀번호도 묻지 않는다: 열쇠를 가진 기기만 보인다)
//   · 보내는 것: 화면 HTML — 바뀔 때만 · 앞 장과 다른 가운데 조각만 · gzip. 꾸밈(CSS)은 기기가 같은 사이트에서 읽는다(js/00-style*.js)
//   · 길(00-link.js rdBus): 같은 PC 의 다른 창 → BroadcastChannel · 같은 Wi-Fi → WebRTC 직접 · 그 밖 → 인터넷 중계(MQTT)
//     모두 방 열쇠로 암호화 — 열쇠는 QR 주소의 # 뒤에만 있다(서버로 가지 않는다). 🔑 새 열쇠로 모두 끊는다
//   · PC 에서 CDU 를 닫아도(칵핏 CDU OFF) 기기는 계속 본다 — 보는 기기가 있으면 CDU 를 보이지 않는 '보관 자리'에 펼쳐 둔다
//     (노브 · 슬라이더가 자리 · 크기를 재므로 펼쳐 있어야 한다 · 07a-panels.js applyPanels 의 걸이 'panelHost')
//   · PC 를 다시 열어도 같은 방으로 이어 간다(기기는 주소 그대로 다시 붙는다) — ⏹ 끝내기 전까지
// ══════════════════════════════════════════════════════
// 기기로 띄울 수 있는 화면 — root 는 크기가 w×h 로 정해진 판(배율은 그 위에서 transform) · 다음 차례: PFD · 콘솔 · 지도(캔버스는 그림으로)
const RD_SCR = { cdu: { name: 'CDU', wrap: 'cdu-wrap', root: 'cdu-scaler', w: 354, h: 567 } };
const RD_VIA = { bc: '같은 PC', dc: '직접(Wi-Fi)', mq: '인터넷 중계' };
const rd = {
  room: null, key: null, bus: null, ctl: true,        // ctl — 기기에서 조작을 받는다(끄면 보기만)
  viewers: new Map(),                                 // 기기 id → { id, name, s, t, bcT, via, dc, pc, pcTry, pcT, pcBad, joined }
  f: { n: 0, html: '', cls: '', sc: '', dirty: true, needFull: true, fullT: 0, sentT: 0, mo: null, root: null, scrollers: new Set() },
  ptr: new Map(),                                     // 기기 id → { t(누른 요소) }
  parked: false, lastTx: 0,
};

// ── 방 열기 · 끝내기 ──
function rdStart() {
  if (rd.bus) return rd;
  const S = lsJson('rdSess', null);
  if (S && S.room && S.key) { rd.room = S.room; rd.key = S.key; rd.ctl = S.ctl !== false; }
  else { rd.room = 'r' + rdId(); rd.key = rtcNewKey(); lsSetJson('rdSess', { room: rd.room, key: rd.key, ctl: rd.ctl }); }
  rd.bus = rdBus(rd.room, rd.key, 'h', _rdRx);
  frameOn('rdscr', _rdTick, 10);
  frameOn('rdhb', _rdBeat, 1);
  _rdWatch();
  _rdUi();
  return rd;
}
function rdStop() {
  if (rd.bus) { const b = rd.bus; b.send({ t: 'end' }); setTimeout(() => b.close(), 400); }
  for (const v of rd.viewers.values()) _rdPcDrop(v);
  rd.bus = null; rd.room = rd.key = null; rd.viewers.clear(); rd.ptr.clear();
  frameOff('rdscr'); frameOff('rdhb');
  _rdUnwatch();
  lsDel('rdSess');
  _rdParkSync();
  _rdUi();
}
// 🔑 새 열쇠 — 지금 붙은 기기를 모두 끊고 새 QR 을 만든다(QR 사진이 남에게 갔을 때)
function rdRekey() {
  rdStop();
  rdStart();
  uiToast('🔑 새 열쇠로 바꿨습니다 — 붙어 있던 기기는 끊겼습니다. 새 QR 을 찍으세요', 'ok', 3500);
}
function rdUrl() {
  if (!rd.room) return '';
  const u = new URL('remote.html', location.href);
  u.search = ''; u.hash = `r=${rd.room}&k=${rd.key}&s=cdu`;
  return u.href;
}

// ── 받기 ──
function _rdRx(m, via, dc) {
  if (!m || typeof m.v !== 'string' || m.v.length > 40) return;
  const now = Date.now();
  let v = rd.viewers.get(m.v);
  if (m.t === 'bye') { if (v) _rdDrop(v); return; }
  if (!v) {
    if (m.t !== 'hi') { if (m.t === 'e') rd.bus.send({ t: 'who', to: m.v }); return; }   // 모르는 기기(PC 를 다시 열었다) — 인사부터 다시
    if (rd.viewers.size >= 8) return;   // 한 방에 여덟 대까지
    v = { id: m.v, name: '', s: 'cdu', t: now, bcT: 0, via, dc: null, pc: null, pcTry: 0, pcT: 0, pcBad: 0, joined: now };
    rd.viewers.set(m.v, v);
    rd.f.needFull = true;
    uiToast(`📱 ${String(m.n || '기기').slice(0, 24)} 이(가) ${RD_SCR[m.s] ? RD_SCR[m.s].name : 'CDU'} 화면을 봅니다`, 'ok', 2500);
    _rdParkSync();
  }
  v.t = now; v.via = via;
  if (via === 'bc') v.bcT = now;
  if (m.t === 'hi') {
    v.name = String(m.n || '기기').slice(0, 24); v.s = RD_SCR[m.s] ? m.s : 'cdu';
    if (m.gz === false) rd.bus.gz = false;   // 풀 줄 모르는 기기가 있으면 압축하지 않는다
    if (m.need) rd.f.needFull = true;
    _rdPcWant(v);
  } else if (m.t === 'need') rd.f.needFull = true;
  else if (m.t === 'e') { if (rd.ctl) _rdEvent(v, m); }
  else if (m.t === 'sc') { if (rd.ctl) _rdScrollTo(m); }
  else if (m.t === 'rtc') { if (v.pc) v.pc.take(m); }
  _rdUiList();
}
function _rdDrop(v) {
  _rdPcDrop(v);
  rd.viewers.delete(v.id); rd.ptr.delete(v.id);
  _rdParkSync(); _rdUiList();
}

// ── 보내기 — 기기가 모두 가까운 길(같은 PC · 직접)로 닿으면 인터넷 중계로는 보내지 않는다 ──
function _rdNeedRelay() {
  const now = Date.now();
  for (const v of rd.viewers.values()) if (!(v.dc && v.dc.readyState === 'open') && !(now - v.bcT < 7000)) return true;
  return false;
}
function _rdSend(m) {
  if (!rd.bus) return;
  rd.lastTx = Date.now();
  rd.bus.send(m, { mq: _rdNeedRelay() });
}

// ── 화면 한 장 — root 의 HTML · 꾸밈 이름표(html · body · 그릇) · 굴린 자리 ──
function _rdRoot() { return document.getElementById(RD_SCR.cdu.root); }
function _rdWatch() {
  const root = _rdRoot(), F = rd.f;
  if (!root || F.root === root) return;
  _rdUnwatch();
  F.root = root; F.dirty = true; F.needFull = true;
  F.mo = new MutationObserver(() => { F.dirty = true; });
  F.mo.observe(root, { subtree: true, childList: true, attributes: true, characterData: true });
  F.onScroll = e => { if (e.target && e.target !== document) { F.scrollers.add(e.target); F.dirty = true; } };
  root.addEventListener('scroll', F.onScroll, true);
}
function _rdUnwatch() {
  const F = rd.f;
  try { if (F.mo) F.mo.disconnect(); } catch (e) { _swallow(e); }
  try { if (F.root && F.onScroll) F.root.removeEventListener('scroll', F.onScroll, true); } catch (e) { _swallow(e); }
  F.mo = null; F.root = null; F.scrollers.clear();
}
function _rdCls(root) {
  const wrap = document.getElementById(RD_SCR.cdu.wrap), H = document.documentElement;
  return [H.className, H.getAttribute('style') || '', document.body.className, wrap ? wrap.className.replace(/\bpage-hidden\b/g, '').trim() : '', root.style.filter || ''];
}
function _rdPathOf(root, el) {
  const p = [];
  for (let n = el; n && n !== root; n = n.parentElement) { const up = n.parentElement; if (!up) return null; p.push(Array.prototype.indexOf.call(up.children, n)); }
  return p.reverse();
}
function _rdAt(root, p) {
  let t = root;
  if (!Array.isArray(p) || p.length > 60) return null;
  for (const i of p) { t = t.children[i | 0]; if (!t) return null; }
  return t;
}
function _rdScroll(root) {
  const out = [];
  for (const el of rd.f.scrollers) {
    if (!root.contains(el)) { rd.f.scrollers.delete(el); continue; }
    if (el.scrollTop || el.scrollLeft) { const p = _rdPathOf(root, el); if (p) out.push([p, Math.round(el.scrollTop), Math.round(el.scrollLeft)]); }
  }
  return out;
}
// 앞 장 a → 새 장 b: 같은 앞 · 뒤 길이와 가운데 조각(시계 한 칸이 바뀌면 몇 글자만 간다)
function rdDiff(a, b) {
  const n = Math.min(a.length, b.length);
  let i = 0; while (i < n && a.charCodeAt(i) === b.charCodeAt(i)) i++;
  let j = 0; while (j < n - i && a.charCodeAt(a.length - 1 - j) === b.charCodeAt(b.length - 1 - j)) j++;
  return { a: i, b: j, d: b.slice(i, b.length - j) };
}
function _rdTick() {
  if (!rd.bus || !rd.viewers.size) return;
  _rdWatch();
  const F = rd.f, root = F.root; if (!root) return;
  const now = performance.now();
  const full = F.needFull || !F.html || now - F.fullT > 15000;   // 15초마다 한 장 통째로(잃은 조각을 메운다)
  if (!full && !F.dirty) return;
  const html = root.innerHTML, clsA = _rdCls(root), cls = JSON.stringify(clsA), scA = _rdScroll(root), sc = JSON.stringify(scA);
  F.dirty = false;
  if (!full && html === F.html && cls === F.cls && sc === F.sc) return;
  const m = { t: 'f', s: 'cdu', n: ++F.n };
  if (full) { m.full = 1; m.html = html; m.cls = clsA; m.sc = scA; F.fullT = now; F.needFull = false; }
  else {
    const d = rdDiff(F.html, html); m.a = d.a; m.b = d.b; m.d = d.d;
    if (cls !== F.cls) m.cls = clsA;
    if (sc !== F.sc) m.sc = scA;
  }
  F.html = html; F.cls = cls; F.sc = sc; F.sentT = now;
  _rdSend(m);
}
// 1초마다 — 조용한 기기 거두기 · 살아 있다는 글 · 직접 통로 다시 걸기
function _rdBeat() {
  if (!rd.bus) return;
  const now = Date.now();
  for (const v of [...rd.viewers.values()]) if (now - v.t > 9000) _rdDrop(v);
  for (const v of rd.viewers.values()) _rdPcWant(v);
  if (now - rd.lastTx > 2000) _rdSend({ t: 'k', n: rd.f.n, ctl: rd.ctl });
  if (rd.f.root && !rd.f.root.isConnected) _rdUnwatch();
  _rdUiList();
}

// ── 기기에서 온 누름 → PC 의 진짜 화면 같은 요소 · 같은 자리(기기 좌표는 판 단위 0~w · 0~h) ──
//   누른 요소를 기억해 두고 끌기 · 떼기는 그 요소로 보낸다(포인터 잡기 흉내 — 노브 · 슬라이더가 제 요소에서 받는다)
function _rdEvent(v, m) {
  const S = RD_SCR.cdu, root = _rdRoot(); if (!root) return;
  const ty = m.ty; if (!['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click'].includes(ty)) return;
  const st = rd.ptr.get(v.id) || {}; rd.ptr.set(v.id, st);
  let t;
  if (ty === 'pointerdown') { t = _rdAt(root, m.p); st.t = t; }
  else t = (st.t && st.t.isConnected) ? st.t : _rdAt(root, m.p);   // 누른 뒤 화면을 다시 그렸으면 같은 자리 요소
  if (!t) return;
  const r = root.getBoundingClientRect();
  const x = r.left + clamp(+m.x || 0, -50, S.w + 50) * r.width / S.w, y = r.top + clamp(+m.y || 0, -50, S.h + 50) * r.height / S.h;
  const base = { bubbles: true, cancelable: true, composed: true, view: window, clientX: x, clientY: y, screenX: x, screenY: y, button: 0, buttons: ty === 'pointerdown' || ty === 'pointermove' ? 1 : 0, detail: ty === 'click' ? 1 : 0 };
  let ev;
  try { ev = ty === 'click' ? new MouseEvent('click', base) : new PointerEvent(ty, { ...base, pointerId: 1, pointerType: 'mouse', isPrimary: true, pressure: base.buttons ? 0.5 : 0 }); }
  catch (e) { _swallow(e); return; }
  try { t.dispatchEvent(ev); } catch (e) { _swallow(e); }
  if (ty === 'pointerup' || ty === 'pointercancel') {
    // 흉내 낸 누름이 잡아 둔 포인터를 놓는다(진짜 마우스가 그 요소에 묶이지 않게)
    for (let n = st.t; n; n = n.parentElement) { try { if (n.hasPointerCapture && n.hasPointerCapture(1)) n.releasePointerCapture(1); } catch (e) { _swallow(e); } }
    if (ty === 'pointercancel') st.t = null;
  }
  if (ty === 'click') st.t = null;
  rd.f.dirty = true;
}
function _rdScrollTo(m) {
  const root = _rdRoot(), el = root && _rdAt(root, m.p); if (!el) return;
  el.scrollTop = +m.y || 0; el.scrollLeft = +m.x || 0;
  rd.f.scrollers.add(el); rd.f.dirty = true;
}

// ── 직접 통로(같은 Wi-Fi) — 같은 PC 창이 아닌 기기에 PC 가 건다 · 안 되면 30초 뒤 다시(세 번까지) · 그동안은 중계로 ──
function _rdPcWant(v) {
  const now = Date.now();
  if (v.pc) {
    const s = v.pc.state();
    if (s === 'connected') { v.pcBad = 0; v.pcTry = 0; return; }   // 이어졌던 통로는 끊겨도 다시 세 번 건다(기기가 잠들었다 깨는 등)
    if (!v.pcBad) v.pcBad = now;
    if (s === 'failed' || s === 'closed' || now - v.pcBad > 20000) _rdPcDrop(v);   // 20초 동안 못 이으면 거두고 그동안은 중계로
    return;
  }
  if (v.pcTry >= 3 || now - v.bcT < 7000 || now - v.pcT < 30000) return;
  v.pcTry++; v.pcT = now; v.pcBad = 0;
  v.pc = rdPc(sig => rd.bus && rd.bus.send({ t: 'rtc', to: v.id, ...sig }, { dc: false }), dc => { v.dc = dc; rd.bus.dcAdd(dc); rd.f.needFull = true; _rdUiList(); }, true);
}
function _rdPcDrop(v) {
  if (v.pc) { try { v.pc.close(); } catch (e) { _swallow(e); } }
  v.pc = null; v.dc = null;
}

// ── 보관 자리 — 보는 기기가 있는데 PC 어디에도 CDU 가 없으면 화면 밖에 제 크기(배율 1)로 펼쳐 둔다 ──
function _rdParkWant() { for (const v of rd.viewers.values()) if (v.s === 'cdu') return true; return false; }
function rdPark() {
  let p = document.getElementById('rd-park');
  if (!p) { p = document.createElement('div'); p.id = 'rd-park'; p.setAttribute('aria-hidden', 'true'); document.body.appendChild(p); }
  return p;
}
function _rdParkSync() {
  const want = _rdParkWant();
  if (want === rd.parked) return;
  rd.parked = want;
  applyPanels();
  requestAnimationFrame(() => { try { scaleCdu(); } catch (e) { _swallow(e); } });   // 보관 자리에서는 배율 1(판 354×567 그대로)
}
appHook('panelHost', (h, k) => h || (k === 'cdu' && rd.parked ? rdPark() : null));

// ── 창(🪟 패널 → 📱 기기 분리 · 🧰 도구) ──
function rdPanel() {
  let w = document.getElementById('rd-wrap');
  if (w && w.style.display === 'flex') { w.style.display = 'none'; return; }
  if (!w) {
    w = document.createElement('div'); w.id = 'rd-wrap'; document.body.appendChild(w);
    w.addEventListener('click', async e => {
      if (e.target === w || e.target.closest('[data-rd="x"]')) { w.style.display = 'none'; return; }
      const b = e.target.closest('[data-rd]'); if (!b) return;
      const k = b.dataset.rd;
      if (k === 'copy') { try { await navigator.clipboard.writeText(rdUrl()); uiToast('주소를 복사했습니다 — 메신저로 기기에 보내도 됩니다', 'ok', 2500); } catch (er) { _swallow(er); } }
      else if (k === 'win') uiOpenExternal(rdUrl());   // 새 탭 — 두 번째 모니터로 끌어 두면 된다(설치한 앱에서도 앱 창을 덮지 않는다)
      else if (k === 'rekey') rdRekey();
      else if (k === 'stop') { rdStop(); w.style.display = 'none'; uiToast('📱 기기 분리를 끝냈습니다', 'ok', 2000); }
      else if (k === 'ctl') { rd.ctl = !rd.ctl; lsSetJson('rdSess', { room: rd.room, key: rd.key, ctl: rd.ctl }); _rdSend({ t: 'k', n: rd.f.n, ctl: rd.ctl }); _rdUi(); }
    });
  }
  w.style.display = 'flex';
  rdStart();
  _rdUi();
}
function _rdUi() {
  const btn = document.getElementById('rd-btn'); if (btn) btn.classList.toggle('on', !!rd.bus);
  const w = document.getElementById('rd-wrap'); if (!w || w.style.display !== 'flex') { _rdUiList(); return; }
  if (!rd.bus) { w.innerHTML = ''; return; }
  const url = rdUrl(), host = location.hostname;
  const near = location.protocol === 'file:' || host === 'localhost' || host === '127.0.0.1' || host === '';
  w.innerHTML = `<div class="spat-box"><div class="set-bar"><b>📱 기기 분리 — 화면을 휴대폰 · 태블릿에</b><button class="sim-btn" data-rd="x">✕</button></div>
    <div class="set-row"><span>띄울 화면</span><div><button class="sim-btn on" data-rd="cdu">CDU</button><span class="set-sum">다른 시현창은 차례로 더합니다</span></div></div>
    <div class="sqr-qr rd-qr">QR 만드는 중…</div>
    <div class="set-note">휴대 기기의 <b>카메라로 QR 을 찍으면</b> CDU 가 열립니다 — 기기에서 누르면(버튼 · 노브 · 슬라이더) PC 의 CDU 에 그대로 전합니다.
      PC 에서 CDU 를 닫아도 기기는 계속 봅니다.</div>
    ${acScrOk('cdu') ? '' : '<div class="set-note rd-warn">⚠ 이 기종에는 CDU 가 없습니다 — CDU 가 있는 기종에서 쓰세요.</div>'}
    ${near ? '<div class="set-note rd-warn">⚠ 이 주소(파일 · localhost)는 휴대 기기에서 열 수 없습니다 — 배포된 사이트에서 쓰세요. 이 PC 의 새 창(두 번째 모니터)은 됩니다.</div>' : ''}
    <div class="set-row"><span>주소</span><div><input class="rd-url" readonly value="${escHtml(url)}"><button class="sim-btn" data-rd="copy">복사</button><button class="sim-btn" data-rd="win" title="이 PC 의 새 창(두 번째 모니터 등)에 CDU 를 띄운다 — 인터넷 없이">🖥 이 PC 새 창</button></div></div>
    <div class="set-row"><span>붙은 기기</span><div class="rd-list"></div></div>
    <div class="set-row"><span></span><div>
      <button class="sim-btn${rd.ctl ? ' on' : ''}" data-rd="ctl" title="끄면 기기는 보기만 한다(누름을 받지 않는다)">${rd.ctl ? '✋ 기기 조작 허용' : '👁 보기만'}</button>
      <button class="sim-btn" data-rd="rekey" title="QR 이 남에게 갔을 때 — 붙은 기기를 모두 끊고 새 QR 을 만든다">🔑 새 열쇠</button>
      <button class="sim-btn" data-rd="stop">⏹ 끝내기</button></div></div>
    <div class="set-note">같은 Wi-Fi 면 기기와 PC 가 직접 잇고(인터넷 중계는 처음 잇는 데만), 아니면 인터넷 중계로 갑니다 — 모두 암호화.</div></div>`;
  const q = w.querySelector('.rd-qr');
  qrSvg(url).then(svg => { if (q.isConnected && rdUrl() === url) q.innerHTML = svg; }).catch(e => { _swallow(e); q.textContent = 'QR 을 만들지 못했습니다 — 주소를 복사해 기기로 보내세요'; });
  _rdUiList();
}
function _rdUiList() {
  const btn = document.getElementById('rd-btn');
  if (btn) { const n = rd.viewers.size; domSet(btn, 'text', n ? `📱 기기 분리 · ${n}` : '📱 기기 분리'); }
  const L = document.querySelector('#rd-wrap .rd-list'); if (!L) return;
  const now = Date.now();
  const rows = [...rd.viewers.values()].map(v => {
    const via = v.dc && v.dc.readyState === 'open' ? 'dc' : now - v.bcT < 7000 ? 'bc' : 'mq';
    return `<span class="rd-dev rd-${via}">📱 ${escHtml(v.name || '기기')} · ${RD_SCR[v.s].name} · ${RD_VIA[via]}</span>`;
  });
  const relay = rd.bus && rd.bus.relayReady() ? '인터넷 중계 이어짐' : '인터넷 중계 잇는 중…(같은 PC 창은 없어도 된다)';
  const html = (rows.length ? rows.join('') : '<span class="set-sum">아직 없습니다 — QR 을 찍으세요</span>') + `<span class="set-sum">${relay}</span>`;
  if (L.innerHTML !== html) L.innerHTML = html;
}

// PC 를 다시 열었으면 같은 방으로 이어 간다(기기는 주소 그대로 다시 붙는다)
appReady(() => { if (lsJson('rdSess', null)) setTimeout(() => { try { rdStart(); } catch (e) { _swallow(e); } }, 1500); });
try { appRegister({ rdPanel }); } catch (e) { _swallow(e); }
