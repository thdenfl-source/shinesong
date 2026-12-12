// 👥 TEAM WORK(70-team.js) — 같은 브라우저의 두 창(조종사 · 전탐사/관제사/모니터)으로 본다
//   방 목록(남겨 두는 글) · 🔒 비밀번호 방(틀림 · 맞음 · 비밀번호는 어디에도 안 남음) · 임무별 화면 · 따라 보기 ·
//   VENDOR 함께 · 📍 좌표 전송 → [비행계획에 추가] · ATC 지시 → WILCO · 모니터 ⊞ · 인터콤(양방향 신호) · 나가기
//   인터넷 중계(MQTT)는 window._teamLinkFactory 로 바꿔 낀다 — 창끼리 BroadcastChannel · 남겨 두는 글은 localStorage
import { netGuard } from '../lib/env.mjs';

export const name = 'TEAM WORK';

// 가짜 중계 — 실제 중계처럼 '+' 무늬 구독 · 남겨 두는 글(구독하면 바로 받는다) · 보낸 글 기록(window.__tmPubs)
export function fakeLink() {   // teamsky.mjs 도 쓴다
  window.__tmPubs = [];
  window._teamLinkFactory = onMsg => {
    const bc = new BroadcastChannel('__fakemq'), subs = new Set();
    const match = (f, t) => f === t || (f.endsWith('/+') && t.startsWith(f.slice(0, -1)) && !t.slice(f.length - 1).includes('/'));
    const store = () => { try { return JSON.parse(localStorage.getItem('__fakemqRet') || '{}'); } catch (e) { return {}; } };
    const L = {
      ready: true,
      pub(t, text, retain) {
        window.__tmPubs.push({ t, text, retain: !!retain });
        if (retain) { const s = store(); if (text) s[t] = text; else delete s[t]; localStorage.setItem('__fakemqRet', JSON.stringify(s)); }
        bc.postMessage({ t, text });
      },
      sub(f) { subs.add(f); const s = store(); for (const [t, x] of Object.entries(s)) if (match(f, t)) setTimeout(() => onMsg(t, x, true), 0); },
      unsub(f) { subs.delete(f); },
      close() { try { bc.close(); } catch (e) { /* 그만 */ } },
    };
    bc.onmessage = e => { const { t, text } = e.data || {}; for (const f of subs) if (match(f, t)) { onMsg(t, text, false); break; } };
    return L;
  };
}
// 마이크 — 머리 없는 브라우저에는 장치가 없다: 소리 만드는 것(oscillator)을 마이크로 준다
export function fakeMic() {   // teamradio.mjs 도 쓴다
  const gum = async () => {
    const ac = new (window.AudioContext || window.webkitAudioContext)(), o = ac.createOscillator(), d = ac.createMediaStreamDestination();
    o.connect(d); o.start(); return d.stream;
  };
  if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = gum;
  else Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: gum }, configurable: true });
}

export async function run(page, t) {
  await page.waitForFunction(() => typeof toggleTeam === 'function' && typeof teamJoin === 'function' && typeof team === 'object', null, { timeout: 30000 });
  const p1 = page;
  // ── 0 시작 화면에는 TEAM WORK 단추가 없다(창은 📱 기기 분리로 기기마다 나눠 본다) — 방 창은 🧰 도구 → 👥 TEAM WORK 에서 ──
  const gate = await p1.evaluate(() => ({ has: !!document.getElementById('gate-mode-team'), modes: [...document.querySelectorAll('.gate-mode-btn')].map(b => b.dataset.mode).join(','),
    tool: typeof TOOLS !== 'undefined' && TOOLS.some(x => x[1] === 'toggleTeam') }));
  t.ok(!gate.has && !/team/.test(gate.modes) && gate.tool, `시작 화면에는 TEAM WORK 단추가 없고(${gate.modes}) 🧰 도구 메뉴에 있다`);
  await p1.context().addInitScript(fakeLink);
  await p1.evaluate(fakeLink);
  // 둘째 창(window.open)의 sessionStorage 는 여는 순간의 사본이라 바로 앞에 적은 값이 빠질 수 있다 — 그 창이 처음 읽기 전에 적어 둔다(잠금 풀림 · 출발 공항 고름)
  await p1.context().addInitScript(() => {
    if (!window.opener) return;
    try { sessionStorage.setItem('vfrUnlocked', '1'); sessionStorage.setItem('vfrStartApt', '1'); } catch (e) { /* 그만 */ }
  });
  await p1.evaluate(() => localStorage.removeItem('__fakemqRet'));
  const [p2] = await Promise.all([p1.waitForEvent('popup'), p1.evaluate(() => { window.open(location.href, '_blank'); })]);
  await netGuard(p2).catch(() => {});
  const errs2 = []; p2.on('pageerror', e => errs2.push(e.message));
  await p2.setViewportSize({ width: 1400, height: 900 });
  await p2.waitForFunction(() => typeof toggleTeam === 'function' && typeof S === 'object' && typeof team === 'object', null, { timeout: 60000 });
  await p2.evaluate(() => toggleTeam(true));   // 🧰 도구 → 👥 TEAM WORK
  await p2.waitForFunction(() => { const w = document.getElementById('team-wrap'); return !!w && w.style.display === 'flex'; }, null, { timeout: 30000 }).catch(() => {});
  const lob = await p2.evaluate(() => {
    const w = document.getElementById('team-wrap');
    return { open: !!w && w.style.display === 'flex', roles: w ? w.querySelectorAll('[data-tm^="role:"]').length : 0, create: !!(w && w.querySelector('[data-tm="create"]')),
      pw: !!(w && w.querySelector('[data-tmv="rpw"][type="password"]')) };
  });
  t.ok(lob.open && lob.roles === 4 && lob.create && lob.pw, `🧰 도구 → 👥 TEAM WORK — 방 창(임무 ${lob.roles}가지 · 방 만들기 · 비밀번호 칸)`);
  await p2.evaluate(() => toggleTeam(false));

  // ── 1 방 만들기(조종사 · 🔒) — 목록 글에는 확인 값만, 비밀번호 · 열쇠는 없다 · 방 안의 글은 암호 ──
  const PW = 'k' + Math.random().toString(36).slice(2, 10);   // 검사 때마다 새로 만든다(코드에 적어 두지 않는다)
  await p1.evaluate(() => { appSet.callsign = 'Shine one'; toggleTeam(true); });
  await p1.fill('#team-wrap [data-tmv="nm"]', '조종 1');
  await p1.click('#team-wrap [data-tm="role:pilot"]');
  await p1.fill('#team-wrap [data-tmv="rname"]', '검사 순찰');
  await p1.fill('#team-wrap [data-tmv="rpw"]', PW);
  await p1.click('#team-wrap [data-tm="create"]');
  await p1.waitForFunction(() => !!team.room, null, { timeout: 15000 });
  const A = await p1.evaluate(pw => {
    const ann = window.__tmPubs.filter(p => p.retain && p.t.startsWith('shinesong/teamwork/v1/rooms/') && p.text).pop();
    const o = ann ? JSON.parse(ann.text) : {};
    const all = window.__tmPubs.map(p => p.text).join('\n') + JSON.stringify(localStorage) + JSON.stringify(sessionStorage);
    const inRoom = window.__tmPubs.filter(p => p.t === 'shinesong/teamwork/v1/r/' + team.room.id);
    return { room: team.room.name, lock: team.room.lock, role: team.role, ann: !!ann, lockA: o.lock, salt: !!o.salt, chk: /^[0-9a-f]{16}$/.test(o.chk || ''), key: 'key' in o,
      pwLeak: all.includes(pw), plain: inRoom.some(p => /"type"|"lat"/.test(p.text)), nIn: inRoom.length, wrap: document.getElementById('team-wrap').style.display,
      bar: getComputedStyle(document.getElementById('team-bar')).display, barTxt: document.getElementById('team-bar').textContent };
  }, PW);
  t.ok(A.room === '검사 순찰' && A.lock && A.role === 'pilot' && A.wrap === 'none' && A.bar === 'flex' && /검사 순찰/.test(A.barTxt),
    `🔒 방 만들기 → 들어감 · 창 닫힘 · 떠 있는 막대(${A.barTxt.slice(0, 30)})`);
  t.ok(A.ann && A.lockA && A.salt && A.chk && !A.key && !A.pwLeak, `목록 글 — 🔒 · 소금 · 확인 값만(열쇠 없음 ${!A.key} · 비밀번호 글자 어디에도 없음 ${!A.pwLeak})`);
  t.ok(A.nIn > 0 && !A.plain, `방 안의 글은 모두 암호(${A.nIn}개 · 평문 ${A.plain})`);

  // ── 2 둘째 창 — 목록(중계의 남겨 두는 글로만 받는다)에서 🔒 방 · 틀린 비밀번호 · 맞는 비밀번호(전탐사) ──
  await p2.evaluate(() => {
    team.lbc = { postMessage() {}, close() {} };   // 같은 브라우저 창끼리의 목록 알림은 끄고 — 중계로 받는 목록만 본다
    appSet.callsign = 'Radar two'; toggleTeam(true);
  });
  await p2.fill('#team-wrap [data-tmv="nm"]', '전탐 2');
  await p2.click('#team-wrap [data-tm="role:radar"]');
  // 목록은 구독할 때 남겨 둔 글로 오고, 그것을 놓쳐도 방이 10초(TEAM_ANN_MS)마다 다시 알린다 — 꼭 10초만 기다리면 그 다시 알림과
  //   겨룬다(2026-12-12 CI 회귀 검사 8/12 — 10초에 끊김). 두 번 넘게 기다리고, 그래도 없으면 어디서 멈췄는지 값을 남긴다(tests/flaky.md)
  const gotList = await p2.waitForSelector('#team-wrap [data-tm^="pick:"]', { timeout: 25000 }).then(() => true, () => false);
  if (!gotList) {
    const d2 = await p2.evaluate(() => ({ rooms: Object.keys(team.rooms).length, live: teamRooms().length, lobby: team.lobby, link: !!team.link,
      ret: Object.keys(JSON.parse(localStorage.getItem('__fakemqRet') || '{}')).length, win: document.getElementById('team-wrap').style.display, role: team.role }));
    const d1 = await p1.evaluate(() => ({ room: !!team.room, annAgo: Date.now() - team.annT, pubs: window.__tmPubs.length, vis: document.visibilityState }));
    t.ok(false, `방 목록 — 둘째 창이 받지 못함(둘째 ${JSON.stringify(d2)} · 첫 ${JSON.stringify(d1)})`);
    return;
  }
  const L = await p2.evaluate(() => ({ n: teamRooms().length, row: document.querySelector('#team-wrap .tm-room-row').textContent }));
  t.ok(L.n === 1 && /🔒/.test(L.row) && /검사 순찰/.test(L.row) && /조종사 1/.test(L.row), `방 목록 — ${L.row.replace(/\s+/g, ' ').trim()}`);
  await p2.click('#team-wrap [data-tm^="pick:"]');
  await p2.fill('#team-wrap [data-tmv="jpw"]', PW + 'x');
  await p2.click('#team-wrap [data-tm^="go:"]');
  await p2.waitForFunction(() => !!team.err, null, { timeout: 10000 }).catch(() => {});
  const W = await p2.evaluate(() => ({ err: team.err, room: !!team.room, shown: (document.querySelector('#team-wrap .err') || {}).textContent || '' }));
  t.ok(!W.room && /맞지 않습니다/.test(W.err) && /맞지 않습니다/.test(W.shown), `틀린 비밀번호 — 못 들어감(${W.err})`);
  // 따라 보는 임무가 조종사와 기종이 다르면 그 기종으로 다시 연다(이어서 들어간다) — 다시 열기는 바꿔 끼워 본다
  const SW = await p2.evaluate(async () => {
    const keep = window.setAircraftType; let to = null; window.setAircraftType = ac => { to = ac; };
    const r = teamRooms()[0], res = await teamJoin(Object.assign({}, r, { ac: 'b206' }), { key: 'AAAAAAAAAAAAAAAAAAAAAA==' });
    const auto = JSON.parse(sessionStorage.getItem('teamAuto') || 'null');
    window.setAircraftType = keep; sessionStorage.removeItem('teamAuto'); sessionStorage.removeItem('teamAcT');
    return { res, to, role: auto && auto.role, id: auto && auto.info && auto.info.id === r.id, room: !!team.room };
  });
  t.ok(SW.res === 'reload' && SW.to === 'b206' && SW.role === 'radar' && SW.id && !SW.room, `조종사와 기종이 다르면 그 기종으로 다시 열고 이어 들어간다(${SW.to} · ${SW.role})`);
  await p2.evaluate(() => { team.err = ''; _tmRender(true); });
  await p2.click('#team-wrap [data-tm^="pick:"]').catch(() => {});
  if (!(await p2.$('#team-wrap [data-tmv="jpw"]'))) await p2.click('#team-wrap [data-tm^="pick:"]');
  await p2.fill('#team-wrap [data-tmv="jpw"]', PW);
  await p2.click('#team-wrap [data-tm^="go:"]');
  await p2.waitForFunction(() => !!team.room, null, { timeout: 15000 });
  await p1.waitForFunction(() => Object.values(team.mem).some(m => m.role === 'radar'), null, { timeout: 10000 }).catch(() => {});
  await p2.waitForFunction(() => Object.values(team.mem).some(m => m.role === 'pilot'), null, { timeout: 10000 }).catch(() => {});
  const R = await p2.evaluate(() => ({
    role: team.role, only: document.body.classList.contains('team-only'), simple: simpleOn, scr: window._simpleScr,
    sbar: getComputedStyle(document.getElementById('simple-bar') || document.body).display, coordBtn: !!document.querySelector('#team-bar [data-tm="coord"]'),
    pilot: Object.values(team.mem).filter(m => m.role === 'pilot').map(m => m.nm).join(),
  }));
  const P1m = await p1.evaluate(() => Object.values(team.mem).map(m => `${m.role}:${m.nm}`).join());
  t.ok(R.role === 'radar' && R.pilot === '조종 1' && /radar:전탐 2/.test(P1m), `맞는 비밀번호 — 전탐사로 들어감 · 서로 보인다(${R.pilot} / ${P1m})`);
  t.ok(R.only && R.simple && R.scr === 'msn' && R.sbar === 'none' && R.coordBtn, `전탐사 화면 — VENDOR 창만(${R.scr} · 위 막대 ${R.sbar}) · 📍 좌표 전송 단추`);
  const leak2 = await p2.evaluate(pw => (window.__tmPubs.map(p => p.text).join('\n') + JSON.stringify(localStorage) + JSON.stringify(sessionStorage)).includes(pw), PW);
  t.ok(!leak2, '들어간 쪽에도 비밀번호 글자는 남지 않는다(이 탭에는 만든 열쇠만)');

  // ── 3 따라 보기 — 전탐사의 기체 자리 · 자세는 조종사 것을 따른다(제 비행은 멈춘다) ──
  const tgt = await p1.evaluate(() => { S.lat += 0.03; S.lon -= 0.02; S.alt = 1200; S.hdg = 135; return { lat: S.lat, lon: S.lon }; });
  await p2.evaluate(() => { S.running = true; });
  await p2.waitForFunction(T => Math.abs(S.lat - T.lat) < 1e-4 && Math.abs(S.lon - T.lon) < 1e-4, tgt, { timeout: 8000 }).catch(() => {});
  const F = await p2.evaluate(T => ({ dLat: Math.abs(S.lat - T.lat), dLon: Math.abs(S.lon - T.lon), alt: Math.round(S.alt), hdg: Math.round(S.hdg), run: S.running,
    tfc: traffic.some(x => x.mode === 'team') }), tgt);
  t.ok(F.dLat < 1e-4 && F.dLon < 1e-4 && Math.abs(F.alt - 1200) < 5 && Math.abs(F.hdg - 135) < 2 && !F.run && !F.tfc,
    `전탐사는 조종사 기체를 따라 본다(차 ${F.dLat.toExponential(1)} · ${F.alt}ft · ${F.hdg}° · 제 비행 멈춤 ${!F.run})`);
  const ptf = await p1.evaluate(() => traffic.some(x => x.mode === 'team'));
  t.ok(!ptf, '조종사 쪽 교통에 전탐사는 없다(기체가 아니므로)');

  // ── 4 VENDOR 함께 — 조종사(기체)가 바꾸면 전탐사가 · 전탐사가 만지면 조종사가 따른다 ──
  await p1.evaluate(() => { rdr.rng = 48; rdr.gain = 33; });
  await p2.waitForFunction(() => rdr.rng === 48 && rdr.gain === 33, null, { timeout: 8000 }).catch(() => {});
  const V1 = await p2.evaluate(() => ({ rng: rdr.rng, gain: rdr.gain, m: team.mem[team.vMaster] ? team.mem[team.vMaster].role : team.vMaster }));
  t.ok(V1.rng === 48 && V1.gain === 33 && V1.m === 'pilot', `조종사 VENDOR → 전탐사(레이더 거리 ${V1.rng} · 이득 ${V1.gain} · 이끄는 쪽 ${V1.m})`);
  await p2.evaluate(() => {
    const el = (typeof _msnEl !== 'undefined' && _msnEl && (_msnEl.querySelector('button, canvas, div') || _msnEl)) || null;
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    rdr.rng = 12; eo.fovW = !eo.fovW;
  });
  const eoWant = await p2.evaluate(() => eo.fovW);
  await p1.waitForFunction(w => rdr.rng === 12 && eo.fovW === w, eoWant, { timeout: 8000 }).catch(() => {});
  const V2 = await p1.evaluate(() => ({ rng: rdr.rng, eo: eo.fovW, m: team.mem[team.vMaster] ? team.mem[team.vMaster].role : team.vMaster }));
  t.ok(V2.rng === 12 && V2.eo === eoWant && V2.m === 'radar', `전탐사가 VENDOR 를 만지면 조종사(기체)가 따른다(거리 ${V2.rng} · EO ${V2.eo} · 이끄는 쪽 ${V2.m})`);

  // ── 5 📍 좌표 전송 — 비행계획 좌표 넣기와 같은 방법(LAT → LON → 확인) → 조종사 '좌표가 전송되었습니다.' → 비행계획 맨 끝 ──
  await p2.click('#team-bar [data-tm="coord"]');
  const C0 = await p2.evaluate(() => ({ open: getComputedStyle(document.getElementById('team-coord')).display, title: document.querySelector('#team-coord .tm-c-title').textContent }));
  for (const k of '95') await p2.keyboard.press(k);
  await p2.keyboard.press('Enter');
  const C1 = await p2.evaluate(() => ({ err: team.coordIn.err, step: team.coordIn.step, run: S.running }));
  for (let i = 0; i < 2; i++) await p2.keyboard.press('Backspace');
  for (const k of '35.1') await p2.keyboard.press(k);
  await p2.keyboard.press('Enter');
  const C2 = await p2.evaluate(() => ({ step: team.coordIn.step, title: document.querySelector('#team-coord .tm-c-title').textContent, lat: team.coordIn.lat }));
  for (const k of '129.05') await p2.click(`#team-coord [data-tm="ck:${k}"]`);
  await p2.click('#team-coord [data-tm="ck:ent"]');
  const C3 = await p2.evaluate(() => ({ step: team.coordIn.step, lon: team.coordIn.lon, ok: (document.querySelector('#team-coord .tm-c-ok') || {}).textContent || '' }));
  t.ok(C0.open === 'flex' && C0.title === 'LATITUDE ENTRY' && /위도 범위/.test(C1.err) && C1.step === 'LAT',
    `📍 좌표 창 — LATITUDE ENTRY · 범위 밖(95)은 막는다(${C1.err})`);
  t.ok(C2.step === 'LON' && C2.title === 'LONGITUDE ENTRY' && C2.lat === 35.1 && C3.step === 'OK' && C3.lon === 129.05 && /35/.test(C3.ok),
    `글쇠 · 숫자판으로 LAT ${C2.lat} → LONGITUDE ENTRY → LON ${C3.lon} → 확인(${C3.ok.slice(0, 26)})`);
  const n0 = await p1.evaluate(() => S.wps.length);
  await p2.click('#team-coord [data-tm="csend"]');
  await p1.waitForFunction(() => { const c = document.getElementById('team-coord-card'); return !!c && c.style.display === 'flex'; }, null, { timeout: 8000 }).catch(() => {});
  const K = await p1.evaluate(() => { const c = document.getElementById('team-coord-card'); return { vis: !!c && getComputedStyle(c).display === 'flex', txt: c ? c.textContent : '', btn: !!(c && c.querySelector('[data-tm="cadd"]')) }; });
  t.ok(K.vis && /좌표가 전송되었습니다\./.test(K.txt) && /전탐사 전탐 2/.test(K.txt) && K.btn, `조종사 화면 — ${K.txt.replace(/\s+/g, ' ').slice(0, 60)}`);
  await p1.click('#team-coord-card [data-tm="cadd"]');
  const Fp = await p1.evaluate(() => { const w = S.wps[S.wps.length - 1]; return { n: S.wps.length, id: w.ident, lat: w.lat, lon: w.lon, card: document.getElementById('team-coord-card').style.display }; });
  t.ok(Fp.n === n0 + 1 && Fp.id === 'RDR1' && Math.abs(Fp.lat - 35.1) < 1e-9 && Math.abs(Fp.lon - 129.05) < 1e-9 && Fp.card === 'none',
    `[비행계획에 추가] → 맨 끝에 ${Fp.id}(${Fp.lat}, ${Fp.lon}) · ${n0} → ${Fp.n}개`);
  await p2.waitForFunction(() => /RDR1/.test(document.body.textContent), null, { timeout: 6000 }).catch(() => {});
  const ok2 = await p2.evaluate(() => ({ sent: team.coordIn && team.coordIn.sent, back: /RDR1/.test(document.body.textContent) }));
  t.ok(ok2.sent && ok2.back, `전탐사에게 '비행계획에 RDR1 로 넣었습니다' 가 돌아온다`);
  // 둘째 좌표 — 가져오기(기체 자리)로 → RDR2
  const pos2 = await p2.evaluate(() => { teamCoordOpen(); teamCoordFill('pos'); const r = { lat: team.coordIn.lat, lon: team.coordIn.lon }; teamCoordSend(); return r; });
  await p1.waitForFunction(() => !!team.coordRx, null, { timeout: 8000 }).catch(() => {});
  const id2 = await p1.evaluate(() => teamCoordAdd());
  const last2 = await p1.evaluate(() => S.wps[S.wps.length - 1]);
  t.ok(id2 === 'RDR2' && Math.abs(last2.lat - pos2.lat) < 1e-6 && Math.abs(last2.lon - pos2.lon) < 1e-6, `가져오기(기체 자리) → 다음 번호 ${id2}`);
  await p2.evaluate(() => _tmCoordClose());

  // ── 6 관제사 — ATC 창만 · 조종사 기체가 표적 · 지시 → 조종사 화면 → WILCO 가 돌아온다 ──
  await p2.evaluate(() => toggleTeam(true));
  await p2.click('#team-wrap [data-tm="role:atc"]');
  await p2.evaluate(() => toggleTeam(false));
  await p2.waitForFunction(() => traffic.some(x => x.mode === 'team'), null, { timeout: 8000 }).catch(() => {});
  const AT = await p2.evaluate(() => {
    const T = atcTargets(), w = T.find(x => x.kind === 'team' && team.mem[x.peer] && team.mem[x.peer].role === 'pilot');
    const P = w && team.mem[w.peer], a = atcApt(), dist = x => distance(P.lat, P.lon, x.lat, x.lon);
    const near = P ? Math.min(...atcAirports().filter(x => Number.isFinite(x.lat)).map(dist)) : 0;
    return { only: document.body.classList.contains('team-only'), scr: window._simpleScr, own: T.some(x => x.kind === 'own'), w: w ? w.cs : null, wid: w && w.id,
      apt: a && a.ident, aptOk: !!(P && a && (dist(a) <= Math.max(20, atc.rng) || dist(a) <= near + 0.01)), who: (document.querySelector('#atc-root .atc-h') || {}).textContent || '' };
  });
  await p1.waitForFunction(() => Object.values(team.mem).some(m => m.role === 'atc'), null, { timeout: 8000 }).catch(() => {});
  t.ok(AT.only && AT.scr === 'atc' && !AT.own && AT.w === 'Shine one', `관제사 화면 — ATC 창만(${AT.scr}) · 제 기체 없이 조종사 기체(${AT.w})가 표적`);
  t.ok(AT.aptOk && /검사 순찰 · 관제사 · 조종사 1명/.test(AT.who), `관제 공항은 조종사 기체 가까이(${AT.apt}) · 머리글 '${AT.who.replace(/\s+/g, ' ').trim()}'`);
  await p2.evaluate(id => { atcSend(atcTarget(id), 'Shine one, turn left heading 270.'); }, AT.wid);
  await p1.waitForFunction(() => { const c = document.getElementById('atc-reply'); return !!c && c.style.display === 'flex'; }, null, { timeout: 8000 }).catch(() => {});
  const H = await p1.evaluate(() => { const c = document.getElementById('atc-reply'); return { txt: c ? c.textContent : '', via: atc.reply && atc.reply.via }; });
  t.ok(/turn left heading 270/.test(H.txt) && H.via === 'team', `조종사 화면에 관제 지시(${H.txt.slice(0, 40)})`);
  await p1.click('#atc-reply [data-atr="WILCO"]');
  await p2.waitForFunction(() => atc.log.some(l => l.dir === '◀' && /WILCO/.test(l.txt)), null, { timeout: 8000 }).catch(() => {});
  const H2 = await p2.evaluate(() => (atc.log.find(l => l.dir === '◀') || {}).txt || '');
  t.ok(/Shine one: WILCO/.test(H2), `관제사에게 WILCO 가 돌아온다(${H2})`);

  // ── 7 모니터 — ⊞ 칵핏(1인칭) · VENDOR · ATC 셋 · 하나씩 · 보기만 ──
  await p2.evaluate(() => toggleTeam(true));
  await p2.click('#team-wrap [data-tm="role:mon"]');
  await p2.evaluate(() => toggleTeam(false));
  await p2.waitForTimeout(300);
  const M = await p2.evaluate(() => ({ cls: document.body.className.includes('team-mon'), only: document.body.classList.contains('team-only'), simple: simpleOn, tri: tripleMode,
    sel: [leftSel, midSel, rightSel].join('·'), ck: ckCamOn(), btns: [...document.querySelectorAll('#team-bar [data-tm^="v:"]')].map(b => b.dataset.tm.slice(2)).join(',') }));
  t.ok(M.cls && !M.only && !M.simple && M.tri && M.sel === 'm3d·msn·atc' && M.ck, `모니터 ⊞ — 3분할 ${M.sel} · 3D 는 1인칭 조종석 시야(${M.ck})`);
  await p2.click('#team-bar [data-tm="v:ck"]');
  const M2 = await p2.evaluate(() => ({ ck: !!window._cockpitOn && _soloActive && _soloCurrent === 'm3d', sim: typeof simModeOn !== 'undefined' && simModeOn, on: team.view }));
  await p2.click('#team-bar [data-tm="v:atc"]');
  const M3 = await p2.evaluate(() => ({ scr: window._simpleScr, simple: simpleOn, solo: _soloActive }));
  await p2.click('#team-bar [data-tm="v:all"]');
  const M4 = await p2.evaluate(() => ({ tri: tripleMode, sel: [leftSel, midSel, rightSel].join('·'), simple: simpleOn }));
  t.ok(M.btns === 'all,ck,msn,atc' && M2.ck && !M2.sim && M3.simple && M3.scr === 'atc' && !M3.solo && M4.tri && M4.sel === 'm3d·msn·atc' && !M4.simple,
    `모니터 화면 바꾸기 — 🛩 칵핏(SIM 조종 없이 ${M2.ck}) · 📡 ATC · ⊞ 다시 셋(${M4.sel})`);
  // 모니터는 보기만 — VENDOR 를 만져도 이끌지 않는다 · 따라 본다
  const MV = await p2.evaluate(() => { const was = team.vMaster; teamVendorTouch(); return team.vMaster === was && team.vMaster !== team.id; });
  const tgt2 = await p1.evaluate(() => { S.lat -= 0.01; return { lat: S.lat, lon: S.lon }; });
  await p2.waitForFunction(T => Math.abs(S.lat - T.lat) < 1e-4, tgt2, { timeout: 8000 }).catch(() => {});
  const MF = await p2.evaluate(T => Math.abs(S.lat - T.lat) < 1e-4, tgt2);
  t.ok(MV && MF, `모니터는 보기만(VENDOR 를 이끌지 않음 ${MV}) · 조종사 기체를 따라 본다(${MF})`);

  // ── 8 인터콤 — 🎙 마이크(헤드셋) · 양쪽이 함께 말하는 연결(sendrecv) · 신호는 방 글(암호)로 ──
  await p1.evaluate(fakeMic); await p2.evaluate(fakeMic);
  await p2.click('#team-bar [data-tm="mic"]');
  await p1.evaluate(() => teamMic(true));
  await p1.evaluate(() => { team.voiceT = 0; }); await p2.evaluate(() => { team.voiceT = 0; });
  const rtcOk = () => {
    const ids = Object.keys(team.pcs); if (!ids.length) return false;
    const r = team.pcs[ids[0]]; return r.pc.signalingState === 'stable' && !!r.pc.remoteDescription && !!r.pc.localDescription &&
      team.micOn && !!(r.tr && r.tr.sender.track);   // 마이크 소리가 실린 뒤(replaceTrack 은 비동기 — 바쁘면 늦다)
  };
  await p1.waitForFunction(rtcOk, null, { timeout: 15000 }).catch(() => {});
  await p2.waitForFunction(rtcOk, null, { timeout: 15000 }).catch(() => {});
  const vinfo = () => {
    const r = Object.values(team.pcs)[0]; if (!r) return null;
    const dir = s => (/a=(sendrecv|sendonly|recvonly|inactive)/.exec(s || '') || [])[1];
    return { sig: r.pc.signalingState, loc: dir(r.pc.localDescription && r.pc.localDescription.sdp), rem: dir(r.pc.remoteDescription && r.pc.remoteDescription.sdp),
      tr: !!(r.tr && r.tr.sender.track), mic: team.micOn, bar: (document.querySelector('#team-bar .tm-mic') || {}).className || '' };
  };
  const V_1 = await p1.evaluate(vinfo), V_2 = await p2.evaluate(vinfo);
  t.ok(V_1 && V_2 && V_1.sig === 'stable' && V_2.sig === 'stable' && V_1.loc === 'sendrecv' && V_1.rem === 'sendrecv' && V_2.loc === 'sendrecv' && V_2.rem === 'sendrecv',
    `인터콤 — 무전기처럼 한쪽씩이 아니라 양쪽이 함께(sendrecv ↔ sendrecv · ${V_1 && V_1.sig}/${V_2 && V_2.sig})`);
  t.ok(V_1.tr && V_2.tr && V_1.mic && V_2.mic && /live/.test(V_2.bar), `🎙 켜면 두 쪽 모두 마이크 소리를 싣는다(막대 ${V_2.bar})`);
  const leakR = await p1.evaluate(() => window.__tmPubs.some(p => /v=0|a=sendrecv|candidate/.test(p.text)));
  t.ok(!leakR, '음성 신호(SDP · ICE)도 방 열쇠로 암호화해 보낸다');
  await p2.evaluate(() => teamMic(false));
  const off = await p2.evaluate(() => ({ on: team.micOn, en: team.mic.getAudioTracks().every(x => !x.enabled) }));
  t.ok(!off.on && off.en, '🎙 끄면 내 소리만 멈춘다(듣기는 그대로)');

  // ── 9 나가기 — 상대 쪽에서 사라지고 · 화면은 원래대로 · 마지막 사람이 나가면 목록에서도 지운다 ──
  await p2.evaluate(() => toggleTeam(true));
  await p2.click('#team-wrap [data-tm="leave"]');
  await p1.waitForFunction(() => !Object.keys(team.mem).length, null, { timeout: 8000 }).catch(() => {});
  const G = await p2.evaluate(() => ({ room: !!team.room, cls: document.body.classList.contains('team-mon') || document.body.classList.contains('team-only'),
    bar: (document.getElementById('team-bar') || {}).style?.display, pcs: Object.keys(team.pcs).length, mic: !!team.mic, auto: sessionStorage.getItem('teamAuto') }));
  const G1 = await p1.evaluate(() => ({ mem: Object.keys(team.mem).length, pcs: Object.keys(team.pcs).length }));
  t.ok(!G.room && !G.cls && G.bar === 'none' && !G.pcs && !G.mic && !G.auto && G1.mem === 0 && G1.pcs === 0,
    `나가기 — 조종사 쪽에서 사라지고(${G1.mem}명) · 화면 · 막대 · 음성 · 마이크 정리`);
  await p1.evaluate(() => teamLeave());
  const E = await p1.evaluate(() => ({ room: !!team.room, ret: JSON.parse(localStorage.getItem('__fakemqRet') || '{}') }));
  t.ok(!E.room && !Object.keys(E.ret).some(k => k.startsWith('shinesong/teamwork/v1/rooms/')), '마지막 사람이 나가면 방 목록에서도 지운다');
  // 🧰 도구 메뉴 · 기능 찾기에서도 연다
  const T2 = await p1.evaluate(() => ({ tool: TOOLS.some(x => x[1] === 'toggleTeam'), find: FIND_ITEMS.some(x => x[1] === 'toggleTeam') }));
  t.ok(T2.tool && T2.find, '🧰 도구 메뉴 · 🔎 기능 찾기에 👥 TEAM WORK');

  await p2.close();
  await p1.evaluate(() => { delete window._teamLinkFactory; localStorage.removeItem('__fakemqRet'); localStorage.removeItem('teamRole'); localStorage.removeItem('teamName'); appSet.callsign = 'Coastguard zero one'; });
  const errs = [...(p1.errors || []), ...errs2].filter(e => !/Failed to fetch|NetworkError|tile|WebGL|context lost/i.test(e));
  t.eq(errs.length, 0, `페이지 오류 없음${errs.length ? ' — ' + errs[0] : ''}`);
}
