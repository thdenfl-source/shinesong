'use strict';
// 검사 손잡이(최적화 15) — 앱 안에서는 부르지 않고 검사(tests/)에서만 부르는 함수들. 예전에는 앱 파일에 두었다(관리 24 ·
//   tests/test-hooks.json) — 사용자 기기에는 필요 없는 글이라 검사 쪽으로 옮겼다.
//   tests/run.mjs 가 모든 검사 창(브라우저 문맥)에 '먼저 읽는 글'(addInitScript)로 넣는다 — Playwright 가 함수로 감싸 돌리므로
//   tests/lib/env.mjs appHooksScript 가 맨 위 function 이름마다 window 에 붙인다(맨 위에는 function 만 둔다).
//   앱 파일보다 먼저 정의되지만 불릴 때(검사가 page.evaluate 로 부를 때) 앱의 맨 위 이름(let · const · 함수)을 그대로 본다(같은 전역 범위).
//   새 손잡이는 앱 파일이 아니라 여기에 둔다(파일 · 이름이 바뀌면 함께 고친다). 앱 함수와 이름이 겹치면 안 된다(check-globals 가 본다).

// ── js/00-aircraft.js ──
// 기종 전용 파일을 어떻게 읽었는지(효율 1 · 코드 위험)
function acLoadInfo() {
  return [...document.querySelectorAll('script[data-ac]')].map(s => ({ src: s.getAttribute('src'), ac: s.dataset.ac, st: s.dataset.acdone || '' }));
}

// ── js/00-style-c.js ──
// 기종 전용 꾸밈이 그 기종 것만 붙었는지(검사 infra8 · acmix4)
function appStyleTags() { return [..._appStyleAc]; }

// ── js/01b-state-nav.js ──
// 함정 TACAN 접근 단계 읽기
function shipNavPhase() { return _shipNavPhase; }

// ── js/04-map.js ──
// 지형 일꾼(Web Worker) 처리 수(효율 12)
function demWorkerStats() { return { on: !!_demW.w, off: _demW.off, done: _demW.n, waiting: _demW.wait.size }; }

// ── js/06-nav.js ──
// Flight Plan 지점 옮기기 — 끌어 옮기기와 같은 결과를 검사가 직접
function fpMoveWp(from, to) {
  const n = S.wps.length;
  if (!(from >= 0 && from < n && to >= 0 && to < n) || from === to) return false;
  const order = S.wps.map((_, i) => i);
  order.splice(to, 0, order.splice(from, 1)[0]);
  return fpReorder(order);
}

// ── js/07b-fcp.js ──
// PFD 소프트키 쪽 바로 가기
function pfdSkGo(m) {
  _skStack = m === 'TOP' ? [] : _skStack;
  skMenu = m; pfdSkRender(); _skArmIdle();
}

// ── js/12-joystick.js ──
// 조이스틱 읽기 멈춤 — 검사가 가짜 조종 장치를 끼운다
function joyStop() { frameOff('joy'); _joyOn = false; joyReleaseAll(); }

// ── js/14b-simgnd.js ──
// 기종별 최대 상승률
function simClimbMax() { return simVsForTq(CLIMB_REF_TQ - tqRequired()); }

// ── js/14c-simrotor.js ──
// 흰수리 HUMS 가감속 · 승강 응답(TUNE.kuhHums.dyn)을 잠시 끈다(off=false 면 되돌린다) — 종전 식(다른 기종 · 흰수리 30kt 아래 ·
//   GSPD · 엔진 고장 자동회전이 쓰는 식)의 모양을 보는 검사용. 흰수리 HUMS 응답 자체는 kuh-hums.mjs 가 본다
function kuhDynOff(off = true) {
  if (!KUH_HUMS) return false;
  if (off && KUH_HUMS.dyn) { window.__kuhDyn = KUH_HUMS.dyn; KUH_HUMS.dyn = null; }
  else if (!off && window.__kuhDyn) { KUH_HUMS.dyn = window.__kuhDyn; window.__kuhDyn = null; }
  return !KUH_HUMS.dyn;
}

// ── js/16-sound.js ──
// 소리 자동 켜짐 여부
function sndAutoOn() {
  if (!sndOn) {
    sndOn = true;
    lsSet(SND_PREF, '1');
    updateSoundBtn();
  }
  sndStart();
  if (_snd && _snd.ctx.state === 'suspended') {
    const go = () => { document.removeEventListener('pointerdown', go, true); document.removeEventListener('keydown', go, true); if (sndOn) sndStart(); };
    document.addEventListener('pointerdown', go, true); document.addEventListener('keydown', go, true);
  }
}

// ── js/17-upper.js ──
// 오버헤드 스위치 덮개 열림 여부
function ovhdGuardOpen(id) { return !!_ovhdGuard[id]; }
// 콘솔 판 확대 여부
function consoleZoomed(key) { const C = OVHD_CONSOLES[key], p = C && C.Z && C.Z.cur; return p ? (p.nodeType === 1 ? 99 : C.plates.indexOf(p)) : -1; }
function consoleZoomBusy(key) { const C = OVHD_CONSOLES[key]; return !!(C && C.Z && C.Z.busy); }

// ── js/19-lower.js ──
// 블레이드 방빙 가열 중인지
function bdiHeating() { return bdiHeat().mr > 0; }

// ── js/25-b206panel.js ──
// Bell 206 유압 고장 넣기
function b206HydFail(on) { b206Hyd.fail = !!on; try { if (typeof fdrNote === 'function' && on) fdrNote('유압 고장(HYD PRESS)', 'err'); } catch (e) { /* 그만 */ } }

// ── js/26-b206radio.js ──
// Bell 206 송신 중인지
function b206TxOn() { return _b206Tx; }

// ── js/27-b206coll.js ──
// Bell 206 엔진 고장 넣기
function b206cEngFail(kind, on) {
  if (kind === 'gov') { b206c.govFail = on ? (on === 'LO' ? 'LO' : 'HI') : null; }
  else if (kind === 'chip') { b206c.chip = !!on; b206c.chipT = 0; }
  else if (kind === 'thStuck') b206c.thStuck = !!on;
  const nm = { gov: `거버너 고장(${b206c.govFail || ''})`, chip: 'ENG CHIP', thStuck: '스로틀 고착' }[kind];
  try { if (typeof fdrNote === 'function') fdrNote(`${nm} ${on ? '걸림' : '풀림'}`, on ? 'err' : ''); } catch (e) { _swallow(e); }
  if (on) _b206cToast(kind === 'gov' ? `거버너 고장(${b206c.govFail}) — GOV RPM INCR/DECR 로 NR 을 손으로 맞추십시오` : kind === 'chip' ? 'ENG CHIP — 가까운 곳에 내려앉으십시오' : '스로틀 고착 — 스로틀이 움직이지 않습니다', 'err');
  b206cRender();
}

// ── js/28b-hums.js · js/80-maint.js ──
// 가짜 흰수리 HUMS(MFLIT.HSD) — 실제 HUMS 자료(정부 항공기 운항 기록)는 저장소에 넣지 않는다. 같은 형식으로 만들어 읽힌다(검사 'HUMS 변환' · '🔧 정비 분석').
//   땅 20초 · 제자리 40초(100ft) · 북쪽 90kt 순항 100초(선회 · 상승 포함) · 내려앉기 · 200점(1초).
//   엔진: 1번 시동(0~2초 NG 30 → 68) · 2번 시동(8초) · 5~14초 1번만 거는 지상 점검(TQ1 48 · TQ2 1) · 제자리 66% · 순항 52% · 내려앉아 15% ·
//   190초부터 두 엔진 정지(NG 30). 돌면 NG 68 + 0.35·TQ · TOT 300 + 4·TQ · 연료 130 + 7·TQ pph.
//   o: ses(세션) · day([년, 월, 일]) · hour(HUMS 시계 · 시) · tgtOff([1번, 2번] TOT 더함) · mod(i, E, p)(점마다 고치기 — E 엔진 둘 · p 기체 값) ·
//      end(끝 표지 — false 면 다른 세션을 이어 붙인다) · tail(IDENT 기체 번호)
function humsFakeMake(o = {}) {
  const put = (u8, of, b, w, v) => {   // 큰 자리부터 비트 쓰기(_humsBits 의 반대)
    v = ((v % 2 ** w) + 2 ** w) % 2 ** w;
    for (let k = 0; k < w; k++) { const bit = Math.floor(v / 2 ** (w - 1 - k)) % 2, s = of * 8 + b + k; if (bit) u8[s >> 3] |= 0x80 >> (s & 7); else u8[s >> 3] &= ~(0x80 >> (s & 7)); }
  };
  const N = 200, T0 = 0x0ba6, SES = o.ses ?? 7, chunks = [], [Y, M, D] = o.day || [2026, 12, 2], off = o.tgtOff || [0, 0];
  const rec = (kind, t, payload) => { const h = new Uint8Array(16 + payload.length + 4), dv = new DataView(h.buffer);
    dv.setUint32(0, 0x00010000 | kind); dv.setUint32(4, SES); dv.setUint32(8, t); dv.setUint32(12, payload.length); h.set(payload, 16); chunks.push(h); };
  // 세션 시작 — 시계(1/100 s) · DOS 날짜
  const st = new Uint8Array(8), sv = new DataView(st.buffer); sv.setUint32(0, Math.round((o.hour ?? 9.5) * 3600 * 100)); sv.setUint32(4, ((Y - 1980) << 9) | (M << 5) | D);
  rec(0x1fe1, T0, st);
  let lat = 34.2, lon = 128.6, alt = 0, fuel = o.fq0 ?? 2000;   // 땅에서 GPS 고도가 떠돈다(0 → 95ft) · 지상 활주 토크 25% — 그래도 땅
  const prof = [];
  for (let i = 0; i < N; i++) {
    let gs = 0, ias = 0, vs = 0, pit = 0, bnk = 0, tq = 15, nr = 100;
    if (i < 20) alt = i * 5;
    if (i >= 20 && i < 60) { alt = 100; ias = 4; pit = 5; tq = 66; }
    else if (i >= 60 && i < 160) { gs = 90; ias = 92; pit = 2; tq = 52; alt = 100 + Math.min(400, (i - 60) * 10); vs = i < 100 ? 600 : 0; bnk = i >= 120 && i < 130 ? 20 : 0; }
    else if (i >= 160 && i < 180) { gs = 30; ias = 30; pit = 6; tq = 40; alt = Math.max(0, 500 - (i - 160) * 25); vs = -1500; }
    else if (i >= 180) { alt = 0; tq = 15; }
    const run = n => (n === 1 ? i >= 2 : i >= 8) && i < 190, chk = i >= 5 && i < 15;
    const tqn = n => !run(n) ? 0 : chk ? (n === 1 ? 48 : 1) : tq;
    const E = [1, 2].map(n => ({ tq: tqn(n), ng: run(n) ? 68 + 0.35 * tqn(n) : i >= 190 ? 30 : n === 1 ? 30 : 0,
      np: run(n) ? 100 : 0, tgt: run(n) ? 300 + 4 * tqn(n) + off[n - 1] : n === 1 || i >= 190 ? 150 : 17, ff: run(n) ? 130 + 7 * tqn(n) : 0,
      op: run(n) ? 60 : 0, ot: run(n) ? 40 + Math.min(30, i * 0.2) : 20 }));
    // 외기(T1) 15°C − 2°C/1000ft · 정압은 표준 대기 · 전파 고도 = 고도 · 연료량 = 2000lb 에서 연료 흐름만큼 준다(모두 지어낸 둥근 값)
    const p = { lat, lon, alt, gs, ias, vs, pit, bnk, nr, coll: i >= 20 && i < 180 ? tq * 0.8 : chk ? 28 : 2.6, oat: (o.oat ?? 15) - 2 * alt / 1000, ralt: alt, fq: fuel };
    if (o.mod) o.mod(i, E, p);
    fuel -= (E[0].ff + E[1].ff) / 3600;
    prof.push({ lat: p.lat, lon: p.lon, alt: p.alt, gs: p.gs, ias: p.ias, vs: p.vs, pit: p.pit, bnk: p.bnk, tq: Math.max(E[0].tq, E[1].tq), E, coll: p.coll, oat: p.oat, ralt: p.ralt, fq: p.fq });
    const ts = 32 * i + (i >= 100 ? 128 : 0);   // i = 100 에서 헛 증가(+128) — 실제 시간은 1초만 흐른다
    const f06 = new Uint8Array(180), f66 = new Uint8Array(164), f46 = new Uint8Array(104);
    [[f06, 0x06], [f66, 0x66], [f46, 0x46]].forEach(([f, ty]) => { f[0] = ty; f[1] = ts >> 16; f[2] = (ts >> 8) & 255; f[3] = ts & 255; });
    put(f06, 4, 936, 32, Math.round(p.lat * 2 ** 18)); put(f06, 4, 968, 32, Math.round(p.lon * 2 ** 18));
    put(f06, 4, 1000, 24, Math.round(p.alt * 2)); put(f06, 4, 1044, 16, p.vs);
    put(f06, 4, 1060, 16, Math.round((p.vE ?? 0) * 8)); put(f06, 4, 1076, 16, Math.round((p.vN ?? p.gs) * 8));   // 대지속도 동 · 북(kt) — mod 가 p.vE · p.vN 을 주면(선회 · 바람) 그대로
    put(f66, 4, 1032, 16, (i % 2 ? 0x8000 : 0) | Math.round(p.ias * 16));   // 맨 윗 비트는 표지(깜빡임) — 빼고 읽어야 한다
    put(f66, 4, 1124, 16, Math.round(p.pit * 2 ** 15 / 180)); put(f66, 4, 1140, 16, Math.round(p.bnk * 2 ** 15 / 180));
    put(f66, 4, 1080, 16, Math.round(p.nr * 256)); put(f46, 4, 388, 16, Math.round(p.coll * 256));
    const p0 = 14.696 * (1 - 6.8756e-6 * p.alt) ** 5.2559;
    [513, 881].forEach(b => put(f66, 4, b, 16, Math.round(p.oat * 128))); [368, 736].forEach(b => put(f66, 4, b, 16, Math.round(p0 * 1024)));
    put(f46, 4, 726, 14, Math.max(0, Math.round(p.ralt))); put(f06, 4, 847, 12, Math.max(0, Math.round(p.fq)));
    E.forEach((e, k) => { const b = 260 + 321 * k;   // 엔진 한 벌 — 16비트 여덟 칸(1번 260 · 2번 581)
      put(f46, 4, b + 16, 16, Math.round(e.ng * 128)); put(f46, 4, b + 32, 16, Math.round(e.np * 128));
      put(f46, 4, b + 80, 16, Math.round(e.tq * 128)); put(f46, 4, b + 112, 16, Math.round(e.tgt * 32));
      put(f66, 4, 646 + 368 * k, 16, Math.round(e.ff * 2));
      put(f06, 4, [401, 610][k], 16, Math.round(e.op * 128)); put(f06, 4, [417, 626][k], 16, Math.round(e.ot * 64)); });
    const pl = new Uint8Array(180 + 164 + 104 + 1); pl.set(f06, 0); pl.set(f66, 180); pl.set(f46, 344); pl[448] = 0xff;
    if (!(o.skip && o.skip(i))) rec(0x1122, T0 + 16 * i, pl);   // 기록 시각(1/16 s) = 틀 시각/2 + k · o.skip(i) — 그 초의 기록을 빼서 끊긴 곳을 만든다
    lat += (p.vN ?? gs) / 3600 / 60; lon += (p.vE ?? 0) / 3600 / 60 / Math.cos(lat * Math.PI / 180);
  }
  if (o.end !== false) chunks.push(new Uint8Array(16).fill(0xff));
  const tot = chunks.reduce((s, c) => s + c.length, 0), u8 = new Uint8Array(tot); let at = 0; chunks.forEach(c => { u8.set(c, at); at += c.length; });
  return { u8, prof, ident: new TextEncoder().encode(`ACFT KUH-1CG\nTAIL ${o.tail || 'KUH 1001'}\n`) };
}
// ── js/80d-maint-vib.js ──
// 가짜 HUMS 진동 파일(RTBACI · TRNACI · ENGACI) — humsFakeMake 와 같은 세션 · 시계(받은 때 = 비행 i 초). 숫자는 모두 지어낸 둥근 값:
//   주로터 1R 0.05 · 4R VERT 0.3(GND 지상 i=5 · SLOW 저속 i=110) · 트랙 높이 [1, 0.2, −1.5, −0.3] → 벌어짐 2.5 · 래그 [3, −6, 0, 4] → 10
//   꼬리로터 1T 0.05 × o.tr · 4T 0.1 · 행어 1~6 SIG 1 · SO1 0.2(o.hang 번 행어만 × o.hangX) · SO2 0.05 · IGB · TGB · MGB 입력 기어 M6 15 · 엔진 BB 0.3 × o.eng
function humsVibFake(o = {}) {
  const SES = o.ses ?? 7, clk0 = Math.round((o.hour ?? 9.5) * 3600 * 100), at = i => clk0 + i * 100;
  const file = () => { const ch = []; return { ch, rec(kind, words, tail) {   // words = [['u', 값] | ['f', 값]] · tail = 뒤에 붙일 바이트
    const body = new Uint8Array(words.length * 4 + (tail ? tail.length : 0)), dv = new DataView(body.buffer);
    words.forEach(([ty, v], j) => { if (ty === 'f') dv.setFloat32(j * 4, v); else dv.setUint32(j * 4, v >>> 0); });
    if (tail) body.set(tail, words.length * 4);
    const h = new Uint8Array(16 + body.length + 4), hv = new DataView(h.buffer);
    hv.setUint32(0, 0x00010000 | kind); hv.setUint32(4, SES); hv.setUint32(8, 0x0ba6); hv.setUint32(12, body.length); h.set(body, 16); ch.push(h);
  }, bytes() { ch.push(new Uint8Array(16).fill(0xff)); const n = ch.reduce((s, c) => s + c.length, 0), u8 = new Uint8Array(n); let k = 0; ch.forEach(c => { u8.set(c, k); k += c.length; }); return u8; } }; };
  const U = v => ['u', v], Fl = v => ['f', v];
  // 로터
  const R = file(), trk = () => {
    const w = [U(1), U(0x456), U(0), U(0), U(0), U(0x40), U(0x40), U(1), Fl(2000), Fl(300), Fl(2.5), Fl(10)], H = [1, 0.2, -1.5, -0.3], L = [3, -6, 0, 4];
    H.forEach((h, b) => w.push(U(0x456), U(0x457 + b), Fl(h), Fl(0.8), Fl(L[b]), U(0), U(0)));
    return w;
  };
  for (const [reg, i] of [[1, 5], [3, 110]]) {
    const w = [U(1), U(reg), U(23938), U(at(i)), U(18), U(1), U(4)];
    for (const ch of [22, 21, 20]) for (let k = 6; k >= 1; k--) w.push(U(ch), U(ch - 19), U(k), U(0), Fl(k === 1 ? 0.05 * (o.mr ?? 1) : k === 4 ? (ch === 21 ? 0.3 : 0.2) : 0.01), Fl(100 + ch));
    R.rec(0x3203, w.concat(trk()));
    const t = [U(1), U(reg), U(23938), U(at(i + 2)), U(12), U(0), U(0)];
    for (const ch of [24, 23]) for (let k = 12; k >= 7; k--) t.push(U(ch), U(ch - 19), U(k), U(0), Fl(k === 7 ? 0.05 * (o.tr ?? 1) : k === 10 ? 0.1 : 0.01), Fl(40));
    R.rec(0x3203, t);
  }
  // 구동계 — [부품, 센서, 지표 묶음]
  const T = file(), gear = (c, so1 = 0.2) => [[3, 1], [4, 0], [101, so1], [102, 0.05], [15, 15], [16, 3]], shaft = () => [[5, 20], [301, 0.3], [30, 40]];
  const parts = [[100, 1, gear(100)], [300, 1, shaft()], [133, 16, gear(133)], [134, 16, gear(134)], [135, 17, gear(135)], [136, 17, gear(136)], [320, 16, shaft()], [322, 17, shaft()]];
  for (let h = 0; h < 6; h++) parts.push([137 + h, 10 + h, gear(137 + h, h + 1 === o.hang ? 0.2 * (o.hangX ?? 1) : 0.2).filter(([c]) => [3, 4, 101, 102].includes(c))], [324 + h, 10 + h, shaft()]);
  for (const [reg, i] of [[1, 8], [5, 120]]) parts.forEach(([c, acc, ind]) => {
    const w = [U(1), U(reg), U(acc), U(c), U(23938), U(at(i)), U(1), U(0x800 + c), U(1), U(1), U(1), U(0), U(0x800 + c), U(ind.length)];
    ind.forEach(([code, v]) => w.push(U(code), Fl(v))); w.push(U(0));
    T.rec(0x3302, w);
  });
  // 엔진
  const N = file();
  for (const [reg, i] of [[1, 6], [5, 125]]) for (const [en, ks] of [[1, [10, 5, 4, 3, 2, 1]], [2, [10, 9, 8, 7, 6, 1]]]) {
    const w = [U(1), U(reg), U(5 + en), U(23938), U(at(i)), U(6)];
    ks.forEach(k => w.push(U(17 + en), U(k), U(0), Fl(k === 1 ? 0.3 * (o.eng ?? 1) : 0.1)));
    N.rec(0x3102, w);
  }
  return { rtb: R.bytes(), trn: T.bytes(), eng: N.bytes() };
}
// ── js/80h-maint-report.js ──
// 가짜 HUMS 자체 기록(STATUS · ERROR · ALERT) — humsFakeMake 와 같은 세션 · 시계(사건 i = 비행 i 초). ev: [[i, 글, 'status'|'error'|'alert'], …]
//   ALERT 는 형식을 몰라 o.alertRaw(바이트 배열)를 그대로 넣는다
function humsLogFake(o = {}) {
  const SES = o.ses ?? 7, [Y, M, D] = o.day || [2026, 12, 2], clk0 = Math.round((o.hour ?? 9.5) * 3600 * 100), dd = ((Y - 1980) << 9) | (M << 5) | D;
  const ev = o.ev || [[20, 'Takeoff event', 'status'], [180, 'Landing event', 'status'], [3, 'MCR_Driver.Write Error, Try=1', 'error'], [9, 'MCR_Driver.Write Error, Try=1', 'error'], [120, 'Invalid FDR Buffer write request', 'error']];
  const F = { status: [], error: [], alert: [] };
  const rec = (arr, kind, body) => { const h = new Uint8Array(16 + body.length + 4), dv = new DataView(h.buffer); dv.setUint32(0, 0x00010000 | kind); dv.setUint32(4, SES); dv.setUint32(8, 0x0ba6); dv.setUint32(12, body.length); h.set(body, 16); arr.push(h); };
  const start = () => { const b = new Uint8Array(8), v = new DataView(b.buffer); v.setUint32(0, clk0); v.setUint32(4, dd); return b; };
  Object.values(F).forEach(a => rec(a, 0x1fe1, start()));
  ev.forEach(([i, txt, src]) => { const b = new Uint8Array(40).fill(32), v = new DataView(b.buffer); v.setUint32(0, clk0 + i * 100); v.setUint32(4, dd); for (let k = 0; k < Math.min(32, txt.length); k++) b[8 + k] = txt.charCodeAt(k); rec(F[src], 0x1101, b); });
  if (o.alertRaw) rec(F.alert, 0x1201, new Uint8Array(o.alertRaw));
  const bytes = a => { a.push(new Uint8Array(16).fill(0xff)); const n = a.reduce((s, c) => s + c.length, 0), u8 = new Uint8Array(n); let k = 0; a.forEach(c => { u8.set(c, k); k += c.length; }); return u8; };
  return { status: bytes(F.status), error: bytes(F.error), alert: bytes(F.alert) };
}
// 가짜 CONFIG.HSD — 지어낸 둥근 문턱: 주로터 1R(LAT · VERT · AV) 지상 L2 0.1 · L3 0.15 · 제자리 · 저속 · 순항 L2 0.08 · L3 0.12 ·
//   꼬리로터 1T RAD L2 0.08 · L3 0.12 · 트랙 벌어짐 L2 2 · L3 3 · 엔진 BB L2 0.4(지상 · 순항) · 구동계 L INPUT GEAR(100) SO1 지상 0.5 · 순항 0.15 ·
//   한계 초과 표 둘(NR >110% 씀 · NG LIMIT 2 안 씀). 진동 문턱은 TI TMS320C3x 부동소수(80h _mtTiF 의 반대)
function humsCfgFake() {
  const ti = v => { if (v == null) return 0x137423f0; if (v === 0) return 0x80000000; const e = Math.floor(Math.log2(v)), m = Math.round((v / 2 ** e - 1) * 2 ** 23); return (((e & 0xff) << 24) | m) >>> 0; };
  const ch = [], rec = (kind, body) => { const h = new Uint8Array(16 + body.length + 4), dv = new DataView(h.buffer); dv.setUint32(0, 0x00010000 | kind); dv.setUint32(12, body.length); h.set(body, 16); ch.push(h); };
  const u32 = a => { const b = new Uint8Array(a.length * 4), v = new DataView(b.buffer); a.forEach((x, j) => v.setUint32(j * 4, x >>> 0)); return b; };
  const txt = (s, n = 32) => { const b = new Uint8Array(n).fill(32); for (let k = 0; k < Math.min(n, s.length); k++) b[k] = s.charCodeAt(k); return b; };
  const names = [], nm = (id, s) => { names.push([id, s]); return id; };
  let id = 200; const trio = base => { const a = id; id += 3; nm(a, base + ' L1'); nm(a + 1, base + ' L2'); nm(a + 2, base + ' L3'); return [a + 2, a + 1, a]; };   // [idL3 · idL2 · idL1]
  const RG = [[1, 'GND'], [2, 'HOV'], [3, 'SLOW'], [4, 'NORM'], [201, 'VH']], rot = []; let row = 1;
  for (const [base, g, a] of [['1R LAT', [0.1, 0.15], [0.08, 0.12]], ['1R VERT', [0.1, 0.15], [0.08, 0.12]], ['1R AV', [0.1, 0.15], [0.08, 0.12]], ['1T RAD', [0.08, 0.12], [0.08, 0.12]]])
    for (const [r, rn] of RG) { const v = r === 201 ? [null, null] : r === 1 ? g : a; rot.push(row++, r, 1, ti(v[1]), ti(v[0]), ti(null), ...trio(`${base} ${rn}`), 0); }
  for (const [r, rn] of RG) { const v = r === 201 ? [null, null] : [2, 3]; rot.push(row++, r, 1, 1, ti(v[1]), ti(v[0]), ti(null), ...trio(`TK SPD ${rn}`), 0); }
  rec(0x3200, u32(rot));
  const eng = [1, 4, 8, 1, 2];
  for (const [sen, en] of [[18, 1], [19, 2]]) for (const r of [1, 5]) { eng.push(sen, r, 1, 1, 1, 0, 0, 3); const ids = trio(`BB ENG${en} ${r === 1 ? 'GND' : 'CR'}`); eng.push(ti(null), 0, ids[2], ti(0.4), 0, ids[1], ti(null), 0, ids[0]); }
  rec(0x3100, u32(eng));
  // 구동계 — 부품 100 하나 · 받기 하나 · 자리 1(함께 보는 값 코드 6) · 자리 2(SO1 코드 101) · 파생 10 = (1, 2)
  const B = [1, 100, 1, 41, 1, 0, 0, 2, 2, 0xbf000000], regl = Array(40).fill(0); regl[0] = 1; regl[4] = 5;
  B.push(...regl, 1, 10, 1, 10, 2, 1, 6, 1, 0, 2, 101, 1, 0);
  const sl = B.length; B.push(...Array(42).fill(0));
  const mo = B.length; B.push(1, 10, 1, nm(630, 'L INPUT GEAR FSA_SO1'), 1);
  const t1 = B.length; B.push(2, 1, ti(1), 2, ti(0.5)); const t5 = B.length; B.push(2, 1, ti(1), 2, ti(0.15));
  B[sl] = mo; B[sl + 2] = t1; B[sl + 6] = t5;
  rec(0x3303, u32([1, 100, 3, ...B]));
  const ex = []; [[1, 110, 1, 'NR >110%'], [8, 99, 4, 'ENGINE 1 NG LIMIT 2 (NO USE)']].forEach(([i, thr, use, n]) => { const b = new Uint8Array(44), v = new DataView(b.buffer); v.setUint32(0, i); v.setFloat32(4, thr); v.setUint32(8, use); b.set(txt(n), 12); ex.push(b); });
  rec(0x1023, new Uint8Array(ex.flatMap(b => [...b])));
  rec(0x1026, new Uint8Array(names.flatMap(([i, s]) => [...u32([i, 4]), ...txt(s)])));
  ch.push(new Uint8Array(16).fill(0xff));
  const n = ch.reduce((s, c) => s + c.length, 0), u8 = new Uint8Array(n); let k = 0; ch.forEach(c => { u8.set(c, k); k += c.length; });
  return u8;
}
// ── js/80c-maint-rec.js ──
// 가짜 기록 폴더(File System Access 의 폴더 손잡이 모양 · 하위 폴더도) — 💾 기록 저장 · 다시 읽기 · 지우기를 디스크 없이 본다.
//   files: 폴더 안 자리(예: 'KCG-B521/2026-12-02/HUMS_….json') → 글(글로 쓴 것) · Blob(압축 자료) · dirs: 만든 하위 폴더 자리
function mtFakeDir(name = 'HUMS 기록') {
  const files = new Map(), dirs = new Set();
  const kids = pre => {
    const f = [], d = new Set();
    for (const k of files.keys()) if (k.startsWith(pre)) { const r = k.slice(pre.length), i = r.indexOf('/'); if (i < 0) f.push(r); else d.add(r.slice(0, i)); }
    for (const k of dirs) if (k.startsWith(pre)) { const r = k.slice(pre.length); if (r && !r.includes('/')) d.add(r); }
    return { f, d: [...d] };
  };
  const base = p => p.slice(p.lastIndexOf('/') + 1);
  const fh = p => ({ kind: 'file', name: base(p), getFile: async () => new File([files.get(p) ?? ''], base(p)),
    createWritable: async () => { const parts = []; return { write: async d => { parts.push(d); }, close: async () => { files.set(p, parts.every(x => typeof x === 'string') ? parts.join('') : new Blob(parts)); } }; } });
  const dh = (pre, nm) => ({ kind: 'directory', name: nm,
    getFileHandle: async (n, o) => { const p = pre + n; if (!files.has(p)) { if (!(o && o.create)) throw new DOMException('없음', 'NotFoundError'); files.set(p, ''); } return fh(p); },
    getDirectoryHandle: async (n, o) => { if (!kids(pre).d.includes(n)) { if (!(o && o.create)) throw new DOMException('없음', 'NotFoundError'); dirs.add(pre + n); } return dh(pre + n + '/', n); },
    removeEntry: async (n, o) => {
      const p = pre + n; if (files.delete(p)) return;
      if (!kids(pre).d.includes(n)) throw new DOMException('없음', 'NotFoundError');
      const sub = kids(p + '/'); if ((sub.f.length || sub.d.length) && !(o && o.recursive)) throw new DOMException('비어 있지 않음', 'InvalidModificationError');
      for (const k of [...files.keys()]) if (k.startsWith(p + '/')) files.delete(k);
      for (const k of [...dirs]) if (k === p || k.startsWith(p + '/')) dirs.delete(k);
    },
    values: async function* () { const { f, d } = kids(pre); for (const n of d) yield dh(pre + n + '/', n); for (const n of f) yield fh(pre + n); },
    queryPermission: async () => 'granted', requestPermission: async () => 'granted' });
  const root = dh('', name); root.files = files; root.dirs = dirs;
  return root;
}
// 가짜 기록 폴더의 요약 파일(.json — 설정 백업 빼고) 자리들
function mtFakeRecs(fd) { return [...fd.files.keys()].filter(k => /\.json$/.test(k) && !/(^|\/)HUMS_설정\.json$/.test(k)); }
// 이 기기 보관함(IndexedDB mtStore)을 비운다 — 검사마다 깨끗하게
async function mtStoreWipe() {
  await new Promise(ok => { const q = indexedDB.deleteDatabase('mtStore'); q.onsuccess = q.onerror = q.onblocked = () => ok(); });
}

// ── js/33-train4.js ──
// 바로 띄운 교통은 ENV 교통량에 더해진다 — 그만큼 교통량 칸을 넓혀 두어 지우지 않게
function _tfcEnvSync() { try { if (typeof env !== 'undefined') env.traffic = Math.max(env.traffic || 0, traffic.length); } catch (e) { _swallow(e); } }
// 계기 고장 넣기
function instFailSet(kind, on, val) {
  if (kind === 'asi') instFail.asi = on ? S.spd : null;
  else if (kind === 'alt') instFail.alt = on ? S.alt : null;
  else if (kind === 'vsi') instFail.vsi = on ? S.vs : null;
  else if (kind === 'ahrs') instFail.ahrs = on ? { pit: S.pit, bnk: S.bnk } : null;
  else if (kind === 'hdg') instFail.hdg = on ? (Number.isFinite(+val) ? +val : 25) : 0;
  try { fdrNote(`계기 고장 ${kind} ${on ? '걸림' : '풀림'}`, on ? 'err' : ''); } catch (e) { _swallow(e); }
}
// 교통(TCAS) 표적 넣기
function trafficAdd(o = {}) {
  const ac = o.ac === 'b206' ? 'b206' : 'kuh', id = ++_tfcSeq;
  if (o.pat) { const nr = _tfcNearRwy(); if (nr) { const t = _tfcPatOne(nr, ac, id, 0); t.byIos = true; traffic.push(t); _tfcEnvSync(); return t; } }
  const b = (+o.brg || 0) * D2R, r = Math.max(0.2, +o.nm || 3);
  const t = { id, ac, mode: 'rte', byIos: true, lat: S.lat + r * Math.cos(b) / 60, lon: S.lon + r * Math.sin(b) / 60 / Math.cos(S.lat * D2R),
              alt: Math.max(100, S.alt + (+o.rel || 0)), hdg: normA(+o.hdg || 0), spd: +o.spd || (ac === 'kuh' ? 130 : 105), vs: 0, bnk: 0, pit: -3, st: 'OT' };
  traffic.push(t); _tfcEnvSync(); return t;
}
// 교통 표적 지우기
function trafficClear() { for (let i = traffic.length - 1; i >= 0; i--) if (!traffic[i].remote) traffic.splice(i, 1); try { if (typeof env !== 'undefined') env.traffic = 0; } catch (e) { _swallow(e); } }

// ── js/34-infra.js ──
// 진단 이름표가 없는 읽힌 파일(진단 · 코드 묶음 2)
function diagLabelMissing() {
  return [...document.querySelectorAll('script[src]')].map(e => (e.getAttribute('src') || '').match(/js\/([^/?]+)\.js/)).filter(Boolean).map(m => m[1])
    .filter(k => !/^data$/.test(k) && !DIAG_FILE_LABEL[k]);
}

// ── js/36-kuhsys.js ──
// FADEC 고장 넣기
function fadecFault(n, f, on) {
  const e = fadec.e[n]; if (!e) return;
  e.fault = on ? f : null; e.faultAlt = _ks(() => S.alt, 0);
  try { fdrNote(`ENG${n} ${f} ${on ? '고장' : '풀림'}`, on ? 'err' : ''); } catch (er) { _swallow(er); }
}
// MFD 고장 넣기
function mfdFailSet(k, on) { mfdSys.fail[k] = !!on; if (on) { mfdSys.revDue = 8; mfdSys.revT = 0; } else mfdSys.recT = 17.5; }

// ── js/37-mission.js ──
// 레이더 전원 상태
function rdrPower(on) { rdr.pwr = !!on; if (rdr.pwr) rdr.warm = RDR_WARM_S; else { rdr.tx = false; rdr.warm = 0; } }

// ── js/37c-msn-light.js ──
// Vendor 화면 확대 배율 · 옮김 읽기(두 손가락 벌리기 · ＋ − 단추)
function msnZoomGet() { return { k: mz.k, tx: mz.x, ty: mz.y }; }

// ── js/37b-msnview.js ──
// 전탐석이 패널 안에 열렸는지
function msnInPanel() { return _msnInPanel; }

// ── js/38-mirror.js ──
// 미러로 연결된 창 목록
function mirrorList() { return [..._mirrors.values()].map(r => ({ k: r.k, host: r.host.id || r.host.className, src: r.src.id })); }

// ── js/49-arc210.js ──
// ARC-210 자체 시험(BIT) 결과 넣기
function arcSetBit(u, code) { if (arc[u] && ARC_BIT.includes(code)) { arc[u].bit = code; _arcSave(); arcRender(); } }

// ── js/62b-ka32con.js ──
// KA-32 콘솔 판 확대 여부
function kaConZoomed() { return KC_ZM.cur; }

// ── js/63-s92.js ──
// S-92 예비 계기 그리기(그림 비교)
function s92StbyDraw(c) {
  const g = c.getContext('2d'); if (!g) return;
  const W = c.width, H = c.height, k = Math.min(W, H) / 200;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#050607'; g.fillRect(0, 0, W, H);
  g.setTransform(k, 0, 0, k, (W - 200 * k) / 2, (H - 200 * k) / 2);
  _s92EsisPaint(g);
}

// ── js/63f-s92con-ped.js ──
// S-92 콘솔 판 확대 여부
function s92ConZoomed(hid) { const SH = S9_SHEETS[hid]; return SH ? SH.zm.cur : null; }

// ── js/51-touch.js ──
// PFD 계기판 — 화면 좌표 (cx, cy) 를 붙박고 배율을 k 로(두 손가락 벌리기와 같은 셈 · 00-console.js zoomXf)
function tzZoomAt(k, cx, cy) { TZ.at(k, cx, cy); }

// ── js/59-tapzoom.js ──
// 판 확대(탭 확대) 여부
function tzkZoomed(id) { const w = document.getElementById(id); return !!(w && w._tzk); }

// ── js/00-console.js · js/00-sched.js(단순화 15 · 16 · 17) ──
// 콘솔 저장 — 쓴 횟수 · 미뤄 둔 열쇠
function consoleSaveStat() { return { n: _cs.n, q: [..._cs.q.keys()] }; }
// 경고등 그림이 예전과 같은가 — 두 캔버스에 같은 자리 · 같은 값으로 그려 다른 화소 수를 센다(0 이면 같다)
function lampDiff(a, b, W = 140, H = 70) {
  const mk = f => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); f(g); return g.getImageData(0, 0, W, H).data; };
  const p = mk(a), q = mk(b); let n = 0;
  for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i] - q[i]) > 1 || Math.abs(p[i + 1] - q[i + 1]) > 1 || Math.abs(p[i + 2] - q[i + 2]) > 1 || Math.abs(p[i + 3] - q[i + 3]) > 1) n++;
  return n;
}
// 예전 그리기(단순화 17 앞 — 기종 파일마다 따로 있던 것)를 그대로 옮겨 둔다 — lampDraw 꼴이 같은 그림을 내는지 견준다
function lampOldB206(g, x, y, w, h, txt, on, col) {
  g.save(); g.fillStyle = on ? col : '#2a1d16'; g.fillRect(x, y, w, h); g.strokeStyle = '#111'; g.lineWidth = 2; g.strokeRect(x, y, w, h); g.restore();
  _b206Text(g, txt, x + w / 2, y + h / 2 + 1, Math.min(h * 0.5, 13), on ? '#1a0a00' : '#5a4434');
}
function lampOldCn(g, x, y, w, h, txt, on, col, fs) {
  g.save();
  g.fillStyle = '#151617'; g.fillRect(x - 3, y - 3, w + 6, h + 6);
  if (on && cn.ov && cn.ov.annLt === 'DIM') g.globalAlpha = 0.6;
  if (on) { g.shadowColor = col; g.shadowBlur = 10; }
  g.fillStyle = on ? col : _cnDim(col); g.fillRect(x, y, w, h); g.shadowBlur = 0;
  const L = String(txt).split('\n'), f = fs || Math.min(h * 0.42 / Math.max(1, L.length * 0.8), 15);
  L.forEach((t, i) => _cnT(g, t, x + w / 2, y + h / 2 + (i - (L.length - 1) / 2) * f * 1.05, f, on ? (col === '#ffd21a' || col === '#f39a1f' ? '#2a1600' : '#fff') : 'rgba(255,255,255,0.28)'));
  g.restore();
}
function lampOldPan(g, x, y, w, h, txt, lit, col, dim) {
  g.save();
  g.fillStyle = lit ? col : '#16181a'; g.globalAlpha = lit && dim ? 0.55 : 1; g.fillRect(x, y, w, h); g.globalAlpha = 1;
  g.strokeStyle = '#3a3f44'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  if (txt) {
    g.fillStyle = lit ? '#111' : '#7d858c'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = Math.min(h * 0.62, 12); g.font = `bold ${fs}px ${B206_FONT}`;
    while (fs > 6 && g.measureText(txt).width > w - 4) { fs -= 0.5; g.font = `bold ${fs}px ${B206_FONT}`; }
    g.fillText(txt, x + w / 2, y + h / 2 + 0.5);
  }
  g.restore();
}
function lampOldKa(g, x, y, w, h, txt, on, col) {
  g.save(); g.fillStyle = on ? col : '#2a2c2e'; g.strokeStyle = '#000'; g.lineWidth = 1.5; g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); g.restore();
  _kaText(g, txt, x + w / 2, y + h / 2 + 1, Math.min(10, h * 0.55), on ? '#111' : '#777');
}
function lampOldS92(g, x, y, w, h, t, on, col) {
  const T = (s, tx, ty, fs, c) => { g.fillStyle = c; g.font = `bold ${fs}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, tx, ty); };
  g.save();
  g.fillStyle = '#0a0b0c'; g.fillRect(x - 1.5, y - 1.5, w + 3, h + 3);
  g.fillStyle = on ? col : (col === '#ffb000' ? '#3c2c08' : '#3c0f0c'); g.fillRect(x, y, w, h);
  if (on) { g.shadowColor = col; g.shadowBlur = 8; g.fillRect(x, y, w, h); g.shadowBlur = 0; }
  T(t, x + w / 2, y + h * .42, 6.2, on ? '#1a0a00' : (col === '#ffb000' ? '#9a7420' : '#a8302a'));
  g.font = '3.2px Arial'; g.fillStyle = on ? '#3a1a00' : '#6a4a40'; g.fillText('PRESS TO RESET', x + w / 2, y + h * .82);
  g.restore();
}
// 한 기종의 경고등 몇 개(켜짐 · 꺼짐 · 색 · 글 길이)를 새 · 예전 그리기로 견준다 — 다른 화소 수의 합
function lampDiffAll(fNew, fOld, rows) {
  return rows.reduce((n, r) => n + lampDiff(g => fNew(g, 12, 12, ...r), g => fOld(g, 12, 12, ...r)), 0);
}

// ── js/63g-s92afcs.js ──
// S-92 MSP 소프트키 한 번 — 누르고 holdMs 뒤 놓기(PFLT BIT 는 0.5~2초)
function s92MspKey(n, row, i, holdMs = 0) { const t = Date.now(); s92MspPress(n, row, i, t); s92MspRelease(n, row, i, t + holdMs); _s9aSync(); }

// ── js/80l-maint-vtr.js ──
// 가짜 진동 요약(80d mtVibSum 모양) — 📊 진동 추세 검사용(tests/cases/maintvtr.mjs) · 실제 HUMS 자료가 아니다(둥근 값 + 작은 흔들림)
//   n 비행 · 마지막 rise 비행 동안 센서 12(TRDS 3) 기어 SO1 이 오른다
function vibFakeSums(base, n = 30, rise = 6) {
  const out = [], j = (i, k) => 1 + 0.04 * Math.sin(i * 1.7 + k * 2.3);
  for (let i = 0; i < n; i++) {
    const up = i >= n - rise ? 1 + 0.25 * (i - (n - rise) + 1) : 1, r6 = (a, k) => [a, a * 0.3, a * 0.2, a * 0.5, a * 0.1, a * 0.05].map((v, q) => +(v * j(i, k + q)).toFixed(3));
    const vib = { n: 12,
      mr: { 4: { c: 3, L: r6(0.12, 1), V: r6(0.15, 2), A: r6(0.10, 3), Lp: 40, Vp: Math.round((110 + i * (i >= n - rise ? 9 : 1)) % 360), Ap: 200, tk: +(0.6 * j(i, 4)).toFixed(3), lg: +(0.3 * j(i, 5)).toFixed(3) }, 2: { c: 2, L: r6(0.18, 6), V: r6(0.2, 7), A: r6(0.14, 8) } },
      tr: { 4: { c: 2, R: r6(0.3, 9), X: r6(0.25, 10), Rp: 300, Xp: 20 } },
      cp: { a: { 100: [1, 3.1, +(0.8 * j(i, 11)).toFixed(3), 0.5, 3.2], 139: [12, 3.0, +(0.9 * j(i, 12) * up).toFixed(3), 0.6, 3.1], 300: [1, +(0.4 * j(i, 13)).toFixed(3), 0.2] },
            g: { 139: [12, 3.0, +(0.7 * j(i, 14)).toFixed(3), 0.5, 3.0] } },
      en: { a: { 1: [+(1.1 * j(i, 15)).toFixed(3), 0.3, 0.2, 0.4, 0.1, 0.2], 2: [+(1.0 * j(i, 16)).toFixed(3), 0.3, 0.2, 0.4, 0.1, 0.2] } } };
    out.push({ ...base, id: 'VIB' + (base.tail || '') + i, t0: base.t0 - (n - i) * 2 * 864e5, vib });
  }
  return out;
}
// 가짜 계통 요약(분석 강화 — 🏥 · 🔬 · 🌀 검사용) — 진동 요약 + 엔진 추세 + s.ana · 실제 HUMS 자료가 아니다
//   마지막 6비행 동안 1번 엔진 TOT(마진이 줄어듦)와 TOT 차가 오른다
function anaFakeSums(base, n = 30) {
  return vibFakeSums(base, n, 6).map((s, i) => {
    const j = k => 1 + 0.03 * Math.sin(i * 1.3 + k * 1.9), up = i >= n - 6 ? (i - n + 7) * 15 : 0, r = v => +v.toFixed(1);
    return { ...s, id: 'ANA' + (base.tail || '') + i,
      pm: { ref: 60, oat: r(12 + 8 * Math.sin(i / 5)), pa: 0, e: [[r(820 * j(1) + up), 92], [r(815 * j(2)), 91.8]] },
      ffr: [r(2 * j(3) - 2), r(j(4) - 1)], oil: [{ p: r(92 * j(5)), t: 80 }, { p: r(91 * j(6)), t: 81 }],
      ana: { v: 1, rd: [r(42 * j(7)), r(41 * j(8))], ac: [2, 2], acn: 3,
        oil: [{ hi: r(95 * j(9)), lo: 60, tr: r(40 * j(10)), mx: 95 }, { hi: 94, lo: 60, tr: 41, mx: 96 }],
        pair: { dt: r(5 * j(11) + up), dn: 0.2, df: 3, sp: 0.5 },
        us: { tq: [[60, 300, 900, 600, 100, 5, 0], [60, 300, 900, 600, 100, 5, 0]], tg: [[100, 200, 800, 700, 100, 10, 0, 0], [100, 200, 800, 700, 100, 10, 0, 0]], tw: [0.4, 0.38] },
        fq: { u: 600, f: 610, d: r(-1.6 * j(12)) }, sx: { t1: r(0.3 * j(13)), p0: 0.02, n1: 0.1, n2: 0.1, ra: 10, rs: 4, sp: 2 },
        pw: { hv: r(66 * j(14)), co: 55, ha: 20, ht: r(12 + 8 * Math.sin(i / 5)), hf: Math.round(1800 * j(15)), cr: r(52 * j(16)), ci: r(115 * j(17)), cp: 1.5, fq0: Math.round(2000 * j(18)) },
        nr: { sd: 0.2, m: 100.5 }, hl: { mx: Math.round(250 * j(19)), n: 0, c: 2 }, hf: { ne: 3, na: 0, e: { 'SENSOR 12 FAIL': 2, 'MAG CHIP': i % 2 } } } };
  });
}
