'use strict';
// ══════════════════════════════════════════════════════
// remote-view.js — 📱 기기 분리의 휴대 기기 쪽(remote.html) — PC 의 시현창(먼저 CDU)을 보이고, 누름을 PC 로 보낸다
//   주소: remote.html#r=<방>&k=<열쇠>&s=cdu (PC 의 QR · js/71-devscr.js) — 열쇠는 # 뒤에만 있다(서버로 가지 않는다)
//   · 받는 것: 화면 HTML(통째로 한 장 · 그 뒤로는 앞 장과 다른 가운데 조각) — 번호가 이어지지 않으면 통째로 다시 달라고 한다
//   · 보내는 것: 누름(pointerdown · 끌기 · 떼기 · 눌렀다 뗀 것은 click) — 자리는 판 단위(0~354 · 0~567) · 굴리기(목록)
//   · 2초마다 인사(살아 있다 · 어느 길로 받는지) — PC 가 9초 못 들으면 거둔다
//   · 길: 같은 PC 의 다른 창 → BroadcastChannel · PC 가 걸어 오면 WebRTC 직접 · 그 밖 → 인터넷 중계(00-link.js rdBus)
// ══════════════════════════════════════════════════════
// 삼킨 예외 — 앱(01-state.js)과 같은 이름 · 이 화면에서는 콘솔에만
function _swallow(e) { try { console.debug('[remote]', e && e.message ? e.message : e); } catch (er) { /* 그만 */ } }

const RV_SCR = { cdu: { name: 'CDU', w: 354, h: 567 } };
const rv = {
  room: '', key: '', s: 'cdu', id: rdId(), bus: null, pc: null, dc: null,
  n: 0, html: '', shown: '', hostT: 0, bcT: 0, via: '', ctl: true, ended: false, needT: 0, sc: null,
  byeS: '', down: null, mvQ: null, mvT: 0, mvTm: 0, touchT: 0, scT: 0, f: 1, ox: 0, oy: 0, lock: null,
};
const _rv$ = id => document.getElementById(id);

function rvParse() {
  const q = new URLSearchParams(location.hash.slice(1));
  rv.room = (q.get('r') || '').replace(/[^\w-]/g, '').slice(0, 40);
  rv.key = (q.get('k') || '').replace(/[^\w-]/g, '').slice(0, 64);
  rv.s = RV_SCR[q.get('s')] ? q.get('s') : 'cdu';
  return !!(rv.room && rv.key);
}
function rvDevName() {
  const u = navigator.userAgent || '';
  if (/iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) return 'iPad';
  if (/iPhone/.test(u)) return 'iPhone';
  if (/Android/.test(u)) return /Mobile/.test(u) ? 'Android 폰' : 'Android 태블릿';
  if (/Windows/.test(u)) return 'Windows 창';
  if (/Mac/.test(u)) return 'Mac 창';
  return '기기';
}

// ── 보내기 — 가까운 길(같은 PC · 직접)로 닿으면 인터넷 중계로는 보내지 않는다(인사는 늘 모든 길로) ──
function rvNear() { return !!(rv.dc && rv.dc.readyState === 'open') || Date.now() - rv.bcT < 7000; }
function rvSend(m, all) { if (rv.bus && !rv.ended) rv.bus.send({ ...m, v: rv.id }, all ? {} : { mq: !rvNear() }); }
function rvHi() { rvSend({ t: 'hi', n: rvDevName(), s: rv.s, gz: RTC_GZ, need: !rv.html, dc: !!(rv.dc && rv.dc.readyState === 'open') }, true); }
function rvNeed() { const now = Date.now(); if (now - rv.needT < 600) return; rv.needT = now; rvSend({ t: 'need' }); }

// ── 받기 ──
function rvRx(m, via) {
  if (rv.ended || !m) return;
  if (m.to && m.to !== rv.id) return;   // 다른 기기에 간 글(직접 통로 신호 · 인사 요청)
  const now = Date.now();
  rv.hostT = now; rv.via = via;
  if (via === 'bc') rv.bcT = now;
  if (m.t === 'f' && m.s === rv.s) rvFrame(m);
  else if (m.t === 'k') { rv.ctl = m.ctl !== false; if (m.n !== rv.n) rvNeed(); }
  else if (m.t === 'who') rvHi();
  else if (m.t === 'rtc') rvRtc(m);
  else if (m.t === 'end') rvEnd('PC 가 📱 기기 분리를 끝냈습니다 — 다시 쓰려면 PC 에서 새 QR 을 찍으세요');
  rvStatus();
}
function rvFrame(m) {
  let html;
  if (m.full) html = String(m.html || '');
  else {
    if (m.n !== rv.n + 1 || !rv.html) { rvNeed(); return; }   // 앞 장을 놓쳤다 — 통째로 다시
    html = rv.html.slice(0, m.a) + String(m.d || '') + rv.html.slice(rv.html.length - m.b);
  }
  rv.n = m.n; rv.html = html;
  if (m.cls) rvCls(m.cls);
  if (m.sc) rv.sc = m.sc;
  if (html !== rv.shown) { _rv$('cdu-scaler').innerHTML = html; rv.shown = html; }
  rvScrollApply();
  const c = _rv$('rv-cover'); if (!c.hidden) { c.hidden = true; rvFit(); }
}
// PC 의 꾸밈 이름표 — html · body · 그릇(기종 · 판 · 밤 화면 등 CSS 가 보는 것)
function rvCls(c) {
  if (!Array.isArray(c)) return;
  const H = document.documentElement;
  if (H.className !== c[0]) H.className = c[0] || '';
  if ((H.getAttribute('style') || '') !== (c[1] || '')) { if (c[1]) H.setAttribute('style', c[1]); else H.removeAttribute('style'); }
  if (document.body.className !== c[2]) document.body.className = c[2] || '';
  const w = _rv$('cdu-wrap'); if (w.className !== c[3]) w.className = c[3] || 'page-content';
  _rv$('cdu-scaler').style.filter = c[4] || '';
}
function rvAt(p) { let t = _rv$('cdu-scaler'); for (const i of p) { t = t.children[i]; if (!t) return null; } return t; }
function rvPath(el) {
  const root = _rv$('cdu-scaler'), p = [];
  for (let n = el; n && n !== root; n = n.parentElement) { const up = n.parentElement; if (!up) return null; p.push(Array.prototype.indexOf.call(up.children, n)); }
  return root.contains(el) ? p.reverse() : null;
}
function rvScrollApply() {
  if (!Array.isArray(rv.sc) || Date.now() - rv.touchT < 900) return;   // 손으로 굴리는 동안은 PC 자리로 되돌리지 않는다
  for (const [p, y, x] of rv.sc) { const el = Array.isArray(p) && rvAt(p); if (el) { el.scrollTop = y; el.scrollLeft = x; } }
}

// ── 화면에 맞추기 — 판(354×567)을 가운데에 가득 ──
function rvFit() {
  const S = RV_SCR[rv.s], W = innerWidth, H = innerHeight;
  const f = Math.max(0.2, Math.min(W / S.w, H / S.h));
  rv.f = f; rv.ox = (W - S.w * f) / 2; rv.oy = (H - S.h * f) / 2;
  const w = _rv$('cdu-wrap'), st = (k, v) => w.style.setProperty(k, v, 'important');
  st('position', 'absolute'); st('left', '0px'); st('top', '0px'); st('right', 'auto'); st('bottom', 'auto'); st('margin', '0px');
  st('width', S.w + 'px'); st('height', S.h + 'px'); st('display', 'block'); st('visibility', 'visible');
  st('transform-origin', '0 0'); st('transform', `translate(${rv.ox}px, ${rv.oy}px) scale(${f})`);
  _rv$('cdu-scaler').style.setProperty('transform', 'none', 'important');
}
// 화면 자리(px) → 판 단위
function rvXY(e) { return { x: Math.round((e.clientX - rv.ox) / rv.f * 10) / 10, y: Math.round((e.clientY - rv.oy) / rv.f * 10) / 10 }; }

// ── 누름 → PC — 손가락 하나만(첫 손가락) · 끌기는 1/30초(중계면 1/15초)마다 마지막 자리만 ──
function rvMoveFlush() {
  clearTimeout(rv.mvTm); rv.mvTm = 0;
  if (!rv.mvQ || !rv.down) return;
  rvSend({ t: 'e', ty: 'pointermove', p: rv.down.p, ...rv.mvQ }); rv.mvQ = null; rv.mvT = performance.now();
}
function rvHit(el) {   // 누른 자리를 잠깐 밝힌다(PC 의 답이 오기 전에)
  const b = el && el.closest && el.closest('button, [data-act], .cdu-knob, .wedge-slider');
  if (!b) return;
  b.classList.add('rv-hit'); setTimeout(() => b.classList.remove('rv-hit'), 160);
  try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { _swallow(e); }
}
function rvWire() {
  const stage = _rv$('rv-stage');
  // 모든 누름은 바깥(그릇)에서 먼저 잡아 여기서 끝낸다 — 기기 쪽 HTML 은 그림일 뿐(그 안의 고리 · onclick 이 기기에서 돌지 않게)
  stage.addEventListener('pointerdown', e => {
    e.stopPropagation(); rvWake(); rvBarWake();
    if (rv.down || !rv.ctl || rv.ended) return;
    const p = rvPath(e.target); if (!p) return;
    e.preventDefault();
    try { stage.setPointerCapture(e.pointerId); } catch (er) { _swallow(er); }
    const q = rvXY(e);
    rv.down = { id: e.pointerId, p, x0: e.clientX, y0: e.clientY, moved: false };
    rvSend({ t: 'e', ty: 'pointerdown', p, ...q });
    rvHit(e.target);
  }, true);
  stage.addEventListener('pointermove', e => {
    e.stopPropagation();
    const d = rv.down; if (!d || e.pointerId !== d.id) return;
    e.preventDefault();
    if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 10) d.moved = true;
    rv.mvQ = rvXY(e);
    const gap = rvNear() ? 33 : 66, left = gap - (performance.now() - rv.mvT);
    if (left <= 0) rvMoveFlush(); else if (!rv.mvTm) rv.mvTm = setTimeout(rvMoveFlush, left);
  }, true);
  const end = e => {
    e.stopPropagation();
    const d = rv.down; if (!d || e.pointerId !== d.id) return;
    rvMoveFlush();
    const q = rvXY(e);
    if (e.type === 'pointercancel') rvSend({ t: 'e', ty: 'pointercancel', p: d.p, ...q });
    else {
      rvSend({ t: 'e', ty: 'pointerup', p: d.p, ...q });
      if (!d.moved) rvSend({ t: 'e', ty: 'click', p: d.p, ...q });   // 눌렀다 뗀 것 — PC 에서 누른 그 요소에 click
    }
    rv.down = null;
  };
  stage.addEventListener('pointerup', end, true);
  stage.addEventListener('pointercancel', end, true);
  ['click', 'dblclick', 'auxclick', 'contextmenu', 'mousedown', 'mouseup', 'touchstart', 'touchend'].forEach(ty =>
    stage.addEventListener(ty, e => { e.stopPropagation(); if (ty !== 'touchstart') e.preventDefault(); }, { capture: true, passive: ty === 'touchstart' }));   // touchstart 는 막지 않는다(목록 굴리기)
  // 목록 굴리기 — PC 의 같은 목록도 굴린다(1/15초마다)
  stage.addEventListener('scroll', e => {
    const el = e.target; if (!el || el === document) return;
    rv.touchT = Date.now();
    if (Date.now() - rv.scT < 66 || !rv.ctl) return;
    rv.scT = Date.now();
    const p = rvPath(el); if (p) rvSend({ t: 'sc', p, y: Math.round(el.scrollTop), x: Math.round(el.scrollLeft) });
  }, true);
  addEventListener('resize', rvFit);
  addEventListener('orientationchange', () => setTimeout(rvFit, 200));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { rvWake(); rvHi(); rvNeed(); } });
  addEventListener('pagehide', () => { if (rv.bus && rv.byeS) rv.bus.raw(rv.byeS); });   // 미리 싸 둔 '떠남' — PC 가 곧바로 거둔다
  const fs = _rv$('rv-fs');
  if (!document.documentElement.requestFullscreen) fs.hidden = true;
  else fs.addEventListener('click', () => { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(_swallow); } catch (er) { _swallow(er); } });
}
// 화면 꺼짐 막기(보는 동안) — 누를 때 · 다시 보일 때 다시 건다
function rvWake() {
  try { if (navigator.wakeLock && !rv.lock && document.visibilityState === 'visible') navigator.wakeLock.request('screen').then(l => { rv.lock = l; l.addEventListener('release', () => { rv.lock = null; }); }).catch(_swallow); } catch (e) { _swallow(e); }
}

// ── 직접 통로 — PC 가 걸어 온다(같은 Wi-Fi 면 이어진다) ──
function rvRtc(m) {
  if (m.k === 'offer') {
    if (rv.pc) rv.pc.close();
    rv.dc = null;
    rv.pc = rdPc(sig => rv.bus && rv.bus.send({ t: 'rtc', v: rv.id, ...sig }, { dc: false }), dc => { rv.dc = dc; rv.bus.dcAdd(dc); rvStatus(); }, false);
  }
  if (rv.pc) rv.pc.take(m);
}

// ── 알림 줄 ──
let _rvBarT = 0;
function rvBarWake() { const b = _rv$('rv-bar'); b.classList.remove('idle'); clearTimeout(_rvBarT); _rvBarT = setTimeout(() => b.classList.add('idle'), 4000); }
function rvStatus() {
  const dot = _rv$('rv-dot'), msg = _rv$('rv-msg'), now = Date.now();
  const live = !rv.ended && now - rv.hostT < 7000 && !!rv.html;
  const via = rv.dc && rv.dc.readyState === 'open' ? '직접(Wi-Fi)' : now - rv.bcT < 7000 ? '같은 PC' : '인터넷 중계';
  dot.className = rv.ended ? 'bad' : live ? 'ok' : '';
  const t = rv.ended ? '끝남' : live ? `${RV_SCR[rv.s].name} · ${via}${rv.ctl ? '' : ' · 보기만'}` : 'PC 를 기다리는 중…';
  if (msg.textContent !== t) { msg.textContent = t; rvBarWake(); }
}
function rvEnd(why) {
  rv.ended = true;
  const c = _rv$('rv-cover'); c.hidden = false; _rv$('rv-cover-msg').textContent = why;
  try { if (rv.pc) rv.pc.close(); } catch (e) { _swallow(e); }
  try { if (rv.bus) rv.bus.close(); } catch (e) { _swallow(e); }
  rvStatus();
}

// ── 주소에 방이 없으면(바로 연 것) — 카메라로 PC 의 QR 을 찍는다 ──
async function rvScan() {
  const c = _rv$('rv-cover');
  const v = document.createElement('video'); v.setAttribute('playsinline', ''); v.muted = true; c.appendChild(v);
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }); }
  catch (e) { _swallow(e); _rv$('rv-cover-msg').textContent = '카메라를 쓸 수 없습니다 — 휴대 기기의 기본 카메라 앱으로 QR 을 찍으세요'; v.remove(); return; }
  v.srcObject = stream; await v.play();
  let det = null;
  try { if ('BarcodeDetector' in window) det = new BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { det = null; }
  if (!det && typeof jsQR !== 'function') await new Promise(ok => { const s = document.createElement('script'); s.src = 'vendor/jsQR.min.js'; s.onload = s.onerror = ok; document.head.appendChild(s); });
  const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
  const look = async () => {
    if (!v.isConnected) return;
    let text = null;
    try {
      if (det) { const r = await det.detect(v); text = r && r[0] ? r[0].rawValue : null; }
      else if (v.videoWidth && typeof jsQR === 'function') { cv.width = v.videoWidth; cv.height = v.videoHeight; g.drawImage(v, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height); const r = jsQR(d.data, d.width, d.height); text = r ? r.data : null; }
    } catch (e) { _swallow(e); }
    let u = null; try { u = text ? new URL(text) : null; } catch (e) { u = null; }
    if (u && /^https?:$/.test(u.protocol) && /remote\.html$/.test(u.pathname) && /(^|&)r=/.test(u.hash.slice(1))) {
      stream.getTracks().forEach(t => t.stop());
      location.href = u.href; if (u.origin === location.origin && u.pathname === location.pathname) location.reload();
      return;
    }
    setTimeout(look, 250);
  };
  look();
}

function rvStart() {
  rvWire(); rvFit();
  if (!rvParse()) {
    const c = _rv$('rv-cover');
    _rv$('rv-cover-msg').textContent = 'PC 에서 칵핏 모드 🪟 패널 → 📱 기기 분리 를 열고, 그 QR 을 찍으세요';
    const b = document.createElement('button'); b.type = 'button'; b.textContent = '📷 QR 찍기'; b.addEventListener('click', () => { b.remove(); rvScan(); });
    c.appendChild(b);
    _rv$('rv-bar').hidden = true;
    return;
  }
  rv.bus = rdBus(rv.room, rv.key, 'v', rvRx);
  rv.bus.pack({ t: 'bye', v: rv.id }).then(s => { rv.byeS = s; }).catch(_swallow);
  rvHi();
  setInterval(() => { rvHi(); rvStatus(); if (!rv.ended && rv.html && Date.now() - rv.hostT > 7000) _rv$('rv-cover-msg').textContent = 'PC 를 기다리는 중… PC 의 앱이 열려 있는지 보세요'; }, 2000);
  setTimeout(() => { if (!rv.html && !rv.ended) _rv$('rv-cover-msg').textContent = 'PC 를 찾는 중… PC 의 📱 기기 분리 창이 열려 있어야 합니다(인터넷 · 같은 PC)'; }, 6000);
  rvStatus(); rvBarWake();
}
rvStart();
