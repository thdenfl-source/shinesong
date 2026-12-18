'use strict';
// ════════════════════════════════════════════════════════
// 70b-team-coord.js — 👥 TEAM WORK 의 📍 좌표 전송(전탐사) · 🎙 인터콤(WebRTC) (큰 파일 나누기 — 개선 19)
//   70-team.js 가 커져 파일 크기 상한(120KB)에 다가가서 이 두 기능을 떼어 냈다 — 70-team.js 바로 앞에 읽힌다.
//   전역 이름을 늘리지 않게 함수 하나(teamCoordKit)로 둔다: 70-team.js 가 제 안의 이름(team · 보내기 · 박자 …)을 넘겨 부르고,
//   돌려받은 함수를 제 안의 이름으로 쓴다(예전처럼 70-team.js 안에서 부르는 것과 같다 · 바깥에 내놓는 것은 70-team.js 끝 Object.assign).
// ════════════════════════════════════════════════════════
function teamCoordKit(T) {   // 돌려주는 것: 좌표 전송 · 인터콤 함수 15개(맨 끝 return 차례)
  const { TEAM_ROLES, team, _tmToast, _tmNm, _tmBar, _tmRender } = T;   // 70-team.js 가 바깥에도 내놓는 이름 · 안에만 있는 것은 T. 으로 부른다
  // ── 📍 좌표 전송(전탐사) — 비행계획 좌표 넣기와 같은 방법: LATITUDE ENTRY → LONGITUDE ENTRY → 전송 ──
  function c_teamCoordOpen() {
    team.coordIn = { step: 'LAT', buf: '', lat: null, lon: null, err: '', sent: false };
    _tmCoordRender();
  }
  function c_tmCoordClose() { team.coordIn = null; const w = document.getElementById('team-coord'); if (w) w.style.display = 'none'; }
  function teamCoordKey(k) {
    const C = team.coordIn; if (!C) return false;
    C.err = '';
    if (k === 'bk') C.buf = C.buf.slice(0, -1);
    else if (k === 'ent') {
      if (C.step === 'OK') { c_teamCoordSend(); return true; }
      const v = parseDegrees(C.buf);
      if (!Number.isFinite(v)) C.err = '유효한 값을 입력하세요';
      else if (C.step === 'LAT') { if (v < -90 || v > 90) C.err = '위도 범위: -90 ~ 90'; else { C.lat = v; C.buf = ''; C.step = 'LON'; } }
      else if (v < -180 || v > 180) C.err = '경도 범위: -180 ~ 180';
      else { C.lon = v; C.buf = ''; C.step = 'OK'; }
    } else if (k === 'back') {
      if (C.step === 'LAT') { c_tmCoordClose(); return true; }
      C.step = C.step === 'OK' ? 'LON' : 'LAT'; C.buf = ''; C.sent = false;
    } else if (/^[0-9.\- NSEW]$/.test(k) && C.step !== 'OK' && C.buf.length < 16) C.buf += k;
    _tmCoordRender();
    return true;
  }
  // 가져오기 — 레이더 지정 표적 · EO/IR 시선이 땅(바다)에 닿는 곳 · 기체 자리
  function c_teamCoordFill(src) {
    const C = team.coordIn; if (!C) return false;
    let p = null;
    try {
      if (src === 'tgt' && typeof rdr !== 'undefined' && rdr.tgt) p = msnContacts().find(c => c.id === rdr.tgt) || null;
      else if (src === 'eo') p = eoLosPoint();
      else if (src === 'pos') p = { lat: S.lat, lon: S.lon };
    } catch (e) { _swallow(e); }
    if (!p || !Number.isFinite(p.lat)) { C.err = src === 'tgt' ? '레이더에서 지정한 표적이 없습니다' : src === 'eo' ? 'EO/IR 시선이 땅(바다)에 닿지 않습니다' : '자리를 못 읽었습니다'; _tmCoordRender(); return false; }
    C.lat = +p.lat.toFixed(6); C.lon = +p.lon.toFixed(6); C.buf = ''; C.step = 'OK'; C.err = '';
    _tmCoordRender(); return true;
  }
  function c_teamCoordSend() {
    const C = team.coordIn; if (!C || C.step !== 'OK' || !Number.isFinite(C.lat) || !Number.isFinite(C.lon)) return false;
    if (!team.room) { C.err = '방에 들어가 있지 않습니다'; _tmCoordRender(); return false; }
    T.teamPub({ type: 'coord', to: '*', lat: C.lat, lon: C.lon, nm: _tmNm(), role: team.role, n: ++team.coordN }, true);
    C.sent = true; _tmCoordRender();
    _tmToast(`📍 좌표를 보냈습니다 — ${_tmLL(C.lat, C.lon)}`, 'ok', 3000);
    try { fdrNote(`TEAM WORK 좌표 전송 — ${_tmLL(C.lat, C.lon)}`); } catch (e) { _swallow(e); }
    return true;
  }
  function _tmLL(lat, lon) {
    try { return sarFmtDdm(lat, lon); } catch (e) { _swallow(e); }
    return `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
  }
  function _tmCoordRender() {
    const C = team.coordIn;
    let w = document.getElementById('team-coord');
    if (!C) { if (w) w.style.display = 'none'; return; }
    if (!w) {
      w = document.createElement('div'); w.id = 'team-coord'; w.className = 'tm-modal'; document.body.appendChild(w);
      w.addEventListener('click', e => {
        if (e.target === w) { c_tmCoordClose(); return; }
        const b = e.target.closest('[data-tm]'); if (!b) return;
        const k = b.dataset.tm;
        if (k === 'cx') c_tmCoordClose();
        else if (k.startsWith('ck:')) teamCoordKey(k.slice(3));
        else if (k.startsWith('cf:')) c_teamCoordFill(k.slice(3));
        else if (k === 'csend') c_teamCoordSend();
        else if (k === 'cnew') c_teamCoordOpen();
      });
    }
    const title = C.step === 'LAT' ? 'LATITUDE ENTRY' : C.step === 'LON' ? 'LONGITUDE ENTRY' : 'COORDINATE CHECK';
    const hint = C.step === 'LAT' ? '예: 37.4602 (또는 37 27 36.7 N · 아래 가져오기)' : C.step === 'LON' ? '예: 126.4407 (또는 126 26 26.5 E)' : '보낼 좌표를 확인하십시오';
    const pad = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-tm="ck:${n}">${n}</button>`).join('') +
      `<button type="button" data-tm="ck:.">.</button><button type="button" data-tm="ck:0">0</button><button type="button" data-tm="ck:-">−</button>`;
    const latS = Number.isFinite(C.lat) ? C.lat.toFixed(6) : '——', lonS = Number.isFinite(C.lon) ? C.lon.toFixed(6) : '——';
    w.innerHTML = `<div class="tm-box tm-coord-box"><div class="tm-head"><b>📍 좌표 전송</b><button type="button" class="sim-btn" data-tm="cx">✕</button></div>
    <div class="tm-c-title">${title}</div><div class="tm-c-hint">${hint}</div>
    <div class="tm-c-ll"><span class="${C.step === 'LAT' ? 'on' : ''}">LAT ${latS}</span><span class="${C.step === 'LON' ? 'on' : ''}">LON ${lonS}</span></div>
    ${C.step === 'OK' ? `<div class="tm-c-ok">${escHtml(_tmLL(C.lat, C.lon))}${(() => { try { return ` · 기체에서 ${distance(S.lat, S.lon, C.lat, C.lon).toFixed(1)}NM ${fmtA(bearing(S.lat, S.lon, C.lat, C.lon))}°`; } catch (e) { return ''; } })()}</div>
      <div class="tm-c-foot"><button type="button" class="sim-btn" data-tm="ck:back">↩ 고치기</button>${C.sent ? `<button type="button" class="sim-btn" data-tm="cnew">＋ 새 좌표</button><span class="tm-ok">✓ 보냈습니다</span>` : `<button type="button" class="sim-btn on tm-send" data-tm="csend">📤 전송</button>`}</div>`
      : `<div class="tm-c-disp"><span data-tmv="buf">${escHtml(C.buf) || '<i>——</i>'}</span><b class="tm-c-cur">|</b><button type="button" class="sim-btn" data-tm="ck:bk">⬅ BKSP</button></div>
      <div class="tm-c-pad">${pad}</div>
      <div class="tm-c-quick"><button type="button" class="sim-btn" data-tm="cf:tgt">🎯 레이더 지정 표적</button><button type="button" class="sim-btn" data-tm="cf:eo">📷 EO/IR 시선</button><button type="button" class="sim-btn" data-tm="cf:pos">✈ 기체 자리</button></div>
      <div class="tm-c-foot"><button type="button" class="sim-btn" data-tm="ck:back">↩ ${C.step === 'LAT' ? 'Cancel' : 'Back'}</button><button type="button" class="sim-btn on" data-tm="ck:ent">↩ Enter</button></div>`}
    ${C.err ? `<div class="tm-err">${escHtml(C.err)}</div>` : ''}</div>`;
    w.style.display = 'flex';
  }
  // 글쇠판으로도 넣는다(좌표 창이 떠 있을 때 — 비행 조작 키로 새지 않게)
  appKeyOn('cap', e => {
    if (!team.coordIn) return;
    const w = document.getElementById('team-coord'); if (!w || w.style.display === 'none') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    let k = null;
    if (/^[0-9.\-]$/.test(e.key)) k = e.key; else if (/^[nsewNSEW ]$/.test(e.key)) k = e.key.toUpperCase();
    else if (e.key === 'Backspace') k = 'bk'; else if (e.key === 'Enter') k = 'ent'; else if (e.key === 'Escape') k = 'back';
    if (!k) return;
    e.preventDefault(); e.stopImmediatePropagation();
    teamCoordKey(k);
  });
  // 조종사 쪽 — '좌표가 전송되었습니다.' · [비행계획에 추가]
  function c_tmCoordRx(m) {
    const lat = +m.lat, lon = +m.lon; if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return;
    const from = `${TEAM_ROLES[m.role] ? TEAM_ROLES[m.role][0] + ' ' : ''}${String(m.nm || '').slice(0, 24)}`;
    if (team.role !== 'pilot') { _tmToast(`📍 ${from} — 좌표 전송 ${_tmLL(lat, lon)}`, '', 4000); return; }
    team.coordRx = { lat, lon, from, sid: m.id, t: Date.now() };
    c_tmCoordCard();
    try { if (typeof sndBeep === 'function') sndBeep(); } catch (e) { _swallow(e); }
    try { fdrNote(`TEAM WORK 좌표 받음 — ${from} ${_tmLL(lat, lon)}`); } catch (e) { _swallow(e); }
  }
  function c_teamCoordAdd() {
    const c = team.coordRx; if (!c) return false;
    let n = 0; try { S.wps.forEach(w => { const x = /^RDR(\d+)$/.exec((w && w.ident) || ''); if (x) n = Math.max(n, +x[1]); }); } catch (e) { _swallow(e); }
    const ident = 'RDR' + (n + 1);
    try { pushWP({ ident, lat: c.lat, lon: c.lon }); } catch (e) { _swallow(e); S.wps.push({ ident, lat: c.lat, lon: c.lon }); }
    try { _fplPersist(); } catch (e) { _swallow(e); }
    team.coordRx = null; c_tmCoordCard();
    _tmToast(`✈ 비행계획 맨 끝에 ${ident} 을(를) 넣었습니다 — ${_tmLL(c.lat, c.lon)}`, 'ok', 4000);
    try { fdrNote(`TEAM WORK 좌표 → 비행계획 ${ident}`); } catch (e) { _swallow(e); }
    T.teamPub({ type: 'coordok', to: c.sid, ident, nm: _tmNm() }, true);
    return ident;
  }
  function c_tmCoordCard() {
    let c = document.getElementById('team-coord-card');
    const r = team.coordRx;
    if (!r) { if (c) c.style.display = 'none'; return; }
    if (!c) {
      c = document.createElement('div'); c.id = 'team-coord-card'; c.setAttribute('role', 'alert'); document.body.appendChild(c);
      c.addEventListener('click', e => { const b = e.target.closest('[data-tm]'); if (!b) return; if (b.dataset.tm === 'cadd') c_teamCoordAdd(); else { team.coordRx = null; c_tmCoordCard(); } });
    }
    let far = ''; try { far = ` · 기체에서 ${distance(S.lat, S.lon, r.lat, r.lon).toFixed(1)}NM ${fmtA(bearing(S.lat, S.lon, r.lat, r.lon))}°`; } catch (e) { _swallow(e); }
    c.innerHTML = `<b>📍 좌표가 전송되었습니다.</b><span>${escHtml(r.from)} · ${escHtml(_tmLL(r.lat, r.lon))}${escHtml(far)}</span>` +
      `<div><button type="button" class="sim-btn on" data-tm="cadd">비행계획에 추가</button><button type="button" class="sim-btn" data-tm="cdis">✕</button></div>`;
    c.style.display = 'flex';
  }

  // ── 🎙 인터콤 — WebRTC(기기끼리 바로 · 양방향) · 신호는 방 글(암호화)로 ──
  //   두 사람마다 연결 하나 — id 가 작은 쪽이 먼저 건다. 마이크가 없어도 듣기는 된다(나중에 켜면 그 자리에 소리를 넣는다)
  function _tmAudioHost() { let h = document.getElementById('team-audio'); if (!h) { h = document.createElement('div'); h.id = 'team-audio'; h.style.display = 'none'; document.body.appendChild(h); } return h; }
  function _tmPc(pid, sid) {
    let r = team.pcs[pid]; if (r) return r;
    if (typeof RTCPeerConnection !== 'function') return null;
    let pc; try { pc = new RTCPeerConnection({ iceServers: RTC_ICE }); } catch (e) { _swallow(e); return null; }
    r = team.pcs[pid] = { pc, sid: sid || T._tmMid(), tr: null, au: null, st: 'new', made: Date.now() };
    pc.onicecandidate = e => { if (e.candidate) T.teamPub({ type: 'rtc', to: pid, k: 'ice', sid: r.sid, c: e.candidate.toJSON ? e.candidate.toJSON() : e.candidate }); };
    pc.ontrack = e => {
      const au = r.au || (r.au = document.createElement('audio')); au.autoplay = true; au.setAttribute('playsinline', '');
      if (au.parentElement !== _tmAudioHost()) _tmAudioHost().appendChild(au);
      au.srcObject = (e.streams && e.streams[0]) || new MediaStream([e.track]); au.muted = !team.spk;
      const p = au.play(); if (p && p.catch) p.catch(() => { team.needTap = true; _tmBar(); });
      _tmMeterAdd(pid, au.srcObject);
    };
    pc.onconnectionstatechange = () => { r.st = pc.connectionState; _tmRender(); _tmBar(); };
    return r;
  }
  function c_tmPcClose(pid) {
    const r = team.pcs[pid]; if (!r) return;
    delete team.pcs[pid]; delete team.an[pid];
    try { r.pc.close(); } catch (e) { _swallow(e); }
    try { if (r.au) { r.au.srcObject = null; r.au.remove(); } } catch (e) { _swallow(e); }
  }
  function _tmMicTrack() { try { return team.mic ? team.mic.getAudioTracks()[0] || null : null; } catch (e) { return null; } }
  async function _tmOffer(pid) {
    const r = _tmPc(pid); if (!r) return;
    r.tr = r.pc.addTransceiver('audio', { direction: 'sendrecv' });
    const tk = _tmMicTrack(); if (tk) await r.tr.sender.replaceTrack(tk);
    await r.pc.setLocalDescription(await r.pc.createOffer());
    T.teamPub({ type: 'rtc', to: pid, k: 'offer', sid: r.sid, sdp: r.pc.localDescription.sdp }, true);
  }
  async function _tmIceFlush(r) {
    const q = team.iceQ[r.sid] || []; delete team.iceQ[r.sid];
    for (const c of q) { try { await r.pc.addIceCandidate(c); } catch (e) { _swallow(e); } }
  }
  async function c_tmRtc(m) {
    if (m.k === 'offer') {
      if (team.pcs[m.id]) c_tmPcClose(m.id);   // 다시 거는 것 — 새로 맺는다
      const r = _tmPc(m.id, m.sid); if (!r) return;
      await r.pc.setRemoteDescription({ type: 'offer', sdp: m.sdp });
      r.tr = r.pc.getTransceivers()[0] || null;
      if (r.tr) { try { r.tr.direction = 'sendrecv'; } catch (e) { _swallow(e); } const tk = _tmMicTrack(); if (tk) await r.tr.sender.replaceTrack(tk); }
      await r.pc.setLocalDescription(await r.pc.createAnswer());
      T.teamPub({ type: 'rtc', to: m.id, k: 'answer', sid: r.sid, sdp: r.pc.localDescription.sdp }, true);
      await _tmIceFlush(r);
    } else if (m.k === 'answer') {
      const r = team.pcs[m.id]; if (!r || r.sid !== m.sid || r.pc.signalingState !== 'have-local-offer') return;
      await r.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp });
      await _tmIceFlush(r);
    } else if (m.k === 'ice' && m.c) {
      const r = team.pcs[m.id];
      if (r && r.sid === m.sid && r.pc.remoteDescription) { try { await r.pc.addIceCandidate(m.c); } catch (e) { _swallow(e); } }
      else { const q = team.iceQ[m.sid] || (team.iceQ[m.sid] = []); if (q.length < 60) q.push(m.c); }   // 걸기(offer)보다 먼저 온 것 — 맺은 뒤에 넣는다
    }
  }
  function c_tmVoiceSync() {
    const now = Date.now();
    for (const pid of Object.keys(team.mem)) {
      const r = team.pcs[pid];
      if (team.id < pid) {   // 내가 거는 쪽
        if (!r) { _tmOffer(pid).catch(_swallow); continue; }
        if ((r.st === 'failed' || r.st === 'closed' || (r.st !== 'connected' && now - r.made > 25000)) && now - r.made > 12000) { c_tmPcClose(pid); _tmOffer(pid).catch(_swallow); }
      }
    }
    for (const pid of Object.keys(team.pcs)) if (!team.mem[pid]) c_tmPcClose(pid);
  }
  async function c_teamMic(on) {
    if (!team.room) return false;
    if (on === undefined) on = !team.micOn;
    if (on && !team.mic) {
      try {
        team.mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      } catch (e) {
        _swallow(e); _tmToast('🎙 마이크를 쓸 수 없습니다 — 브라우저의 마이크 허용 · 헤드셋(마이크) 연결을 확인하십시오', 'warn', 5000); team.micOn = false; _tmBar(); return false;
      }
      const tk = _tmMicTrack();
      for (const r of Object.values(team.pcs)) { const tr = r.tr || r.pc.getTransceivers()[0]; if (tr && tk) tr.sender.replaceTrack(tk).catch(_swallow); }
      _tmMeterAdd('me', team.mic);
    }
    team.micOn = !!on && !!team.mic;
    try { if (team.mic) team.mic.getAudioTracks().forEach(t => { t.enabled = team.micOn; }); } catch (e) { _swallow(e); }
    T._tmHb(); _tmBar(); _tmRender();
    return team.micOn;
  }
  function c_teamSpk(on) {
    team.spk = on === undefined ? !team.spk : !!on;
    Object.values(team.pcs).forEach(r => { if (r.au) r.au.muted = !team.spk; });
    if (team.spk) c_tmTapPlay();
    _tmBar(); return team.spk;
  }
  function c_tmTapPlay() {   // 자동 재생이 막혔으면(새로 불러 들어온 뒤) 한 번 누르면 듣는다
    if (!team.needTap) return;
    team.needTap = false;
    Object.values(team.pcs).forEach(r => { if (r.au) { const p = r.au.play(); if (p && p.catch) p.catch(() => { team.needTap = true; }); } });
    appAudioResume(team.ac);
    _tmBar();
  }
  document.addEventListener('pointerdown', () => { if (team.needTap) c_tmTapPlay(); }, true);
  // 말소리 크기 — 누가 말하는지(이름 옆 🔊) · 내 마이크 막대
  function _tmMeterAdd(k, stream) {
    try {
      if (!team.ac) team.ac = appAudioCtx(); if (!team.ac) return;
      const an = team.ac.createAnalyser(); an.fftSize = 512;
      team.ac.createMediaStreamSource(stream).connect(an);
      team.an[k] = { an, buf: new Uint8Array(an.fftSize), lvl: 0 };
    } catch (e) { _swallow(e); }
  }
  function c_tmMeters() {
    for (const k of Object.keys(team.an)) {
      const A = team.an[k]; try { A.an.getByteTimeDomainData(A.buf); } catch (e) { continue; }
      let s = 0; for (let i = 0; i < A.buf.length; i++) { const v = (A.buf[i] - 128) / 128; s += v * v; }
      A.lvl = Math.sqrt(s / A.buf.length);
    }
    team.lvl = team.micOn && team.an.me ? team.an.me.lvl : 0;
  }
  const c_tmTalking = id => { const A = team.an[id]; return !!(A && A.lvl > 0.03); };
  // 차례가 70-team.js 의 받는 줄(teamCoordKit(…)[0] …)과 같아야 한다 — 이름을 넘기지 않는 것은 tools/scope-wrap.mjs 가 이 파일의 이름을 70-team.js 안 이름으로 보지 않게
  return [c_teamCoordOpen, c_tmCoordClose, c_teamCoordFill, c_teamCoordSend, c_tmCoordRx, c_teamCoordAdd, c_tmCoordCard, c_tmPcClose, c_tmRtc, c_tmVoiceSync, c_teamMic, c_teamSpk, c_tmTapPlay, c_tmMeters, c_tmTalking];
}
