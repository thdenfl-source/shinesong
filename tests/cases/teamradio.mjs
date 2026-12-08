// 📻 TEAM WORK · 무전(72-radio.js) — 🌐 같은 하늘 방들끼리 무전기 주파수로 PTT 음성 교신
//   두 창이 서로 다른 방(팀)을 만들고, 같은 주파수(CDU COM1 118.850)에서:
//   PTT 누르는 동안 송신 → 다른 팀이 듣는다(콜사인 · 방 · 소리) · 놓으면 끝 · 교신 기록 · 듣는 사람 수 ·
//   주파수가 다르면 안 들림 · 감시(MON) 무전기로 듣기 · 한쪽씩(송신 중엔 못 받음) · 동시 송신 혼신 · 전파 거리 ·
//   관제사(사람)는 창에서 고른 주파수로 · 키보드 V · 사람 관제사가 들으면 가상 관제는 비킴 · 마이크 눌림 끊기 · 쉬면 마이크 놓기 ·
//   같은 하늘을 끈 방은 무전 없음 · 🔐 보안 무전(우리 방만 · 암구호 — 열쇠가 없으면 암호 잡음)
//   인터넷 중계는 team.mjs 의 가짜 중계(fakeLink) · 마이크는 소리 만드는 것(fakeMic)으로 바꿔 낀다
import { netGuard } from '../lib/env.mjs';
import { fakeLink, fakeMic } from './team.mjs';

export const name = 'TEAM WORK · 무전';

export async function run(page, t) {
  await page.waitForFunction(() => typeof teamCreate === 'function' && typeof rvc === 'object' && typeof rvcAdpcmEnc === 'function', null, { timeout: 30000 });
  const p1 = page;
  await p1.context().addInitScript(fakeLink);
  await p1.context().addInitScript(fakeMic);
  await p1.evaluate(fakeLink); await p1.evaluate(fakeMic);
  await p1.context().addInitScript(() => {
    if (!window.opener) return;
    try { sessionStorage.setItem('vfrUnlocked', '1'); sessionStorage.setItem('vfrStartApt', '1'); } catch (e) { /* 그만 */ }
  });
  await p1.evaluate(() => { localStorage.removeItem('__fakemqRet'); localStorage.setItem('teamRole', 'pilot'); localStorage.removeItem('radioVoice'); });

  // ── 0 소리 틀 — IMA ADPCM(4bit) 토막은 따로 풀리고 원래 소리에 가깝다 ──
  const C = await p1.evaluate(() => {
    const n = 800, pcm = new Int16Array(n); for (let k = 0; k < n; k++) pcm[k] = Math.round(12000 * Math.sin(2 * Math.PI * 440 * k / 8000));
    const st = { p: 0, i: 0 }, b = rvcAdpcmEnc(pcm, st), out = rvcAdpcmDec(b, 0, 0, n);
    let e = 0, s = 0; for (let k = 200; k < n; k++) { e += (out[k] * 32768 - pcm[k]) ** 2; s += pcm[k] ** 2; }
    const pcm2 = new Int16Array(n); for (let k = 0; k < n; k++) pcm2[k] = Math.round(12000 * Math.sin(2 * Math.PI * 440 * (k + n) / 8000));
    const p2 = st.p, i2 = st.i, b2 = rvcAdpcmEnc(pcm2, st), out2 = rvcAdpcmDec(b2, p2, i2, n);   // 둘째 토막만 따로 풀어도
    let e2 = 0; for (let k = 0; k < n; k++) e2 += (out2[k] * 32768 - pcm2[k]) ** 2;
    return { bytes: b.length, snr: 10 * Math.log10(s / e), snr2: 10 * Math.log10(s / e2 * (n - 200) / n) };
  });
  t.ok(C.bytes === 400 && C.snr > 20 && C.snr2 > 20, `ADPCM 0.1초 토막 400바이트(32 kbps) · 원음 대비 ${C.snr.toFixed(1)} dB · 둘째 토막만 따로 풀어도 ${C.snr2.toFixed(1)} dB`);

  // ── 1 두 팀(방) — 같은 하늘 · 둘 다 조종사 · CDU COM1 118.850 ──
  const [p2] = await Promise.all([p1.waitForEvent('popup'), p1.evaluate(() => { window.open(location.href, '_blank'); })]);
  await netGuard(p2).catch(() => {});
  const errs2 = []; p2.on('pageerror', e => errs2.push(e.message));
  await p2.setViewportSize({ width: 1400, height: 900 });
  await p2.waitForFunction(() => typeof toggleTeam === 'function' && typeof rvc === 'object' && typeof S === 'object', null, { timeout: 60000 });
  const mk = async (p, o) => {
    await p.evaluate(o => { S.lat = o.lat; S.lon = o.lon; S.alt = o.alt; S.spd = 0; S.vs = 0; toggleTeam(true); }, o);
    await p.fill('#team-wrap [data-tmv="nm"]', o.nm);
    await p.click('#team-wrap [data-tm="role:pilot"]');
    await p.fill('#team-wrap [data-tmv="rname"]', o.room);
    await p.fill('#team-wrap [data-tmv="rcs"]', o.cs);
    await p.click('#team-wrap [data-tm="create"]');
    await p.waitForFunction(() => !!team.room && tmSky.on && rvc.on, null, { timeout: 15000 });
  };
  const pre0 = await p1.evaluate(() => ({ on: rvc.on, bar: !!document.querySelector('[data-rvc="ptt"]') }));
  t.ok(!pre0.on && !pre0.bar, '방에 들어가기 전에는 무전이 꺼져 있다');
  await mk(p1, { lat: 35.10, lon: 129.10, alt: 1000, nm: '조종 A', room: '부산 순찰 1팀', cs: 'Coastguard 501' });
  await mk(p2, { lat: 35.20, lon: 129.20, alt: 1500, nm: '조종 B', room: '목포 순찰 2팀', cs: 'Coastguard 502' });
  const K = 118850, TOPIC = `shinesong/teamwork/v1/radio/${K}`;
  const R0 = await p1.evaluate(k => ({ rx: [...rvc.rxK], tx: (_rvcTxTarget() || {}).f, bar: (document.querySelector('#team-bar [data-rvc="ptt"]') || {}).textContent || '' }), K);
  t.ok(R0.rx.includes(K) && Math.round(R0.tx * 1000) === K && /118\.850/.test(R0.bar), `조종사는 기체 무전기대로 — 송신 COM1 ${R0.tx} · 수신 ${R0.rx.map(k => (k / 1000).toFixed(3)).join(' · ')} · 막대 '${R0.bar}'`);

  // ── 2 누가 듣는지 — 같은 주파수를 듣는 다른 팀이 보인다 ──
  await p1.waitForFunction(() => Object.values(rvc.pres).some(P => P.cs === 'Coastguard 502'), null, { timeout: 10000 }).catch(() => {});
  await p1.evaluate(() => toggleTeam(true));
  const L1 = await p1.evaluate(k => ({ n: _rvcListeners(k).length, st: (document.getElementById('rvc-st') || {}).textContent || '', big: !!document.querySelector('#team-wrap .rvc-big'), dev: !!document.querySelector('#team-wrap [data-rvc="dev"]') }), K);
  t.ok(L1.n === 1 && /듣는 사람 1/.test(L1.st) && /Coastguard 502\(목포 순찰 2팀\)/.test(L1.st) && L1.big && L1.dev, `📻 무전 줄 — ${L1.st.replace(/\s+/g, ' ').slice(0, 110)}`);

  // ── 3 PTT 누르는 동안 송신 → 다른 팀이 듣는다 ──
  const n0 = await p1.evaluate(() => window.__tmPubs.length);
  await p1.hover('#team-wrap .rvc-big');
  await p1.mouse.down();
  await p1.waitForFunction(() => !!(rvc.tx && rvc.tx.live) && rvc.stat.txFrames > 2, null, { timeout: 10000 }).catch(() => {});
  await p2.waitForFunction(() => Object.keys(rvc.rx).length === 1 && rvc.stat.rxFrames > 3, null, { timeout: 10000 }).catch(() => {});
  const T1 = await p1.evaluate(n => ({ tx: !!rvc.tx && rvc.tx.live, kuh: kuhTxOn(), lvl: rvc.lvl, cls: (document.querySelector('#team-bar [data-rvc="ptt"]') || {}).className || '',
    st: (document.getElementById('rvc-st') || {}).textContent || '', pubs: window.__tmPubs.slice(n).filter(p => p.t.startsWith('shinesong/teamwork/v1/radio/') && /"k":"v"/.test(p.text)), key: team.key }), n0);
  const V = T1.pubs.length ? JSON.parse(T1.pubs[0].text) : {};
  t.ok(T1.tx && T1.kuh && /\btx\b/.test(T1.cls) && /송신 중 118\.850/.test(T1.st) && T1.lvl > 0.01, `송신 — 흰수리 PTT 와 함께(${T1.kuh}) · 막대 빨강 · 마이크 소리 ${T1.lvl.toFixed(2)}`);
  t.ok(T1.pubs.length > 0 && T1.pubs.every(p => p.t === TOPIC && !p.retain) && V.cs === 'Coastguard 501' && V.rn === '부산 순찰 1팀' && V.n === 800 && !T1.pubs.some(p => p.text.includes(T1.key)),
    `주파수 하나 = 통로 하나(${TOPIC.split('/').slice(-2).join('/')}) · 남겨 두지 않음 · 토막 ${V.n} 표본 · 방 열쇠는 나가지 않음`);
  const R1 = await p2.evaluate(() => { const s = Object.values(rvc.rx)[0] || {}; return { cs: s.cs, rn: s.rn, f: s.f, nm: s.name, rms: rvc.stat.rxRms, n: rvc.stat.rxFrames, cls: (document.querySelector('#team-bar [data-rvc="ptt"]') || {}).className || '', bar: (document.querySelector('#team-bar [data-rvc="ptt"]') || {}).textContent || '', bus: !!rvc.bus }; });
  t.ok(R1.cs === 'Coastguard 501' && R1.rn === '부산 순찰 1팀' && R1.f === K && R1.nm === 'COM1' && R1.rms > 0.05 && R1.bus,
    `다른 팀이 듣는다 — ${R1.cs}(${R1.rn}) · ${R1.nm} ${(R1.f / 1000).toFixed(3)} · 소리 세기 ${R1.rms.toFixed(2)} · 무전기 소리 장치`);
  t.ok(/\brx\b/.test(R1.cls) && /Coastguard 501/.test(R1.bar), `받는 쪽 막대 초록 — '${R1.bar}'`);

  // ── 4 놓으면 송신 끝 — 받는 쪽도 곧바로 닫히고 교신 기록에 남는다 ──
  await p1.mouse.up();
  await p2.waitForFunction(() => !Object.keys(rvc.rx).length, null, { timeout: 5000 }).catch(() => {});
  const E1 = await p1.evaluate(() => ({ tx: !!rvc.tx, kuh: kuhTxOn(), n: rvc.stat.txFrames, log: (document.getElementById('rvc-log') || {}).textContent || '' }));
  const E2 = await p2.evaluate(() => ({ rx: Object.keys(rvc.rx).length, n: rvc.stat.rxFrames, log: rvc.log.map(e => `${e.me ? '나' : e.cs}(${e.rn}) ${(e.f / 1000).toFixed(3)}`).join(' / '), cls: (document.querySelector('#team-bar [data-rvc="ptt"]') || {}).className || '' }));
  t.ok(!E1.tx && !E1.kuh && /▶ 나 · 118\.850/.test(E1.log), `놓으면 송신 끝 · 기록 '${E1.log.replace(/\s+/g, ' ').slice(0, 40)}'`);
  t.ok(E2.rx === 0 && /Coastguard 501\(부산 순찰 1팀\) 118\.850/.test(E2.log) && !/\b(rx|tx)\b/.test(E2.cls), `받는 쪽도 끝(스켈치 꼬리) · 기록 '${E2.log}'`);
  t.ok(E2.n > 0 && E2.n <= E1.n, `같은 토막을 두 길(창끼리 · 중계)로 받아도 한 번만 튼다(보냄 ${E1.n} · 틂 ${E2.n})`);

  // ── 4b 🔐 보안 무전 — 우리 방만(다른 방은 암호 잡음) · 같은 방은 풀어 듣는다 · 암구호(다른 방과도) · 암구호는 저장하지 않는다 ──
  await p1.evaluate(() => toggleTeam(true));
  await p1.selectOption('#team-wrap [data-rvc="sec"]', 'room');
  const z0 = await p1.evaluate(() => ({ n: window.__tmPubs.length, bar: (document.querySelector('#team-bar [data-rvc="ptt"]') || {}).textContent || '', st: (document.getElementById('rvc-st') || {}).textContent || '', sec: rvc.cfg.sec }));
  t.ok(z0.sec === 'room' && /🔐/.test(z0.bar) && /🔐 우리 방만/.test(z0.st), `🔐 우리 방만 — 막대 '${z0.bar}' · 무전 줄에 표시`);
  const g0 = await p2.evaluate(() => rvc.stat.garble);
  await p1.evaluate(() => radioPtt(true));
  await p2.waitForFunction(n => rvc.stat.garble > n + 3, g0, { timeout: 10000 }).catch(() => {});
  const Z1 = await p2.evaluate(() => { const s = Object.values(rvc.rx)[0] || {}; return { cs: s.cs, sec: s.sec, st: _rvcStHtml(), rms: rvc.stat.rxRms }; });
  const Z1p = await p1.evaluate(n => window.__tmPubs.slice(n).filter(p => p.t.includes('/radio/') && /"k":"v"/.test(p.text)).map(p => p.text), z0.n);
  const V1 = Z1p.length ? JSON.parse(Z1p[0]) : {};
  t.ok(Z1p.length > 0 && Z1p.every(x => !/"d":|"cs":|"rn":|"la":|Coastguard/.test(x)) && typeof V1.x === 'string' && typeof V1.z === 'string' && V1.f === K,
    `보내는 토막에는 소리 · 콜사인 · 자리가 드러나지 않는다(싼 글 z · 열쇠 표지 x=${V1.x})`);
  t.ok(Z1.sec === 2 && /암호 신호/.test(Z1.cs) && Z1.rms > 0.01 && /해독 불가/.test(Z1.st), `다른 방(목포 2팀)은 풀지 못한다 — '${Z1.cs}' · 암호 잡음 ${(Z1.rms || 0).toFixed(2)}`);
  await p1.evaluate(() => radioPtt(false));
  await p2.waitForFunction(() => !Object.keys(rvc.rx).length, null, { timeout: 5000 }).catch(() => {});
  const Z2 = await p2.evaluate(() => ({ rx: Object.keys(rvc.rx).length, log: rvc.log[0] ? rvc.log[0].cs : '' }));
  t.ok(Z2.rx === 0 && /암호 신호/.test(Z2.log), `끝 글도 푸는 차례 뒤에 — 받는 쪽 닫힘 · 기록 '${Z2.log}'`);
  const Z3 = await p2.evaluate(async K => {   // 같은 방 팀원(가짜 id)이 방 열쇠로 싸 보낸 토막
    const R = (await _rvcSecKeys()).find(k => k.kind === 'room');
    const pcm = new Int16Array(800); for (let k = 0; k < 800; k++) pcm[k] = Math.round(9000 * Math.sin(k / 3));
    const inner = { p: 0, i: 0, n: 800, d: btoa(String.fromCharCode(...rvcAdpcmEnc(pcm, { p: 0, i: 0 }))), cs: 'Coastguard 777', rn: team.room.name, r: 'pilot' };
    const z = await rtcEncU8(R.kb, new TextEncoder().encode(JSON.stringify(inner))), d0 = rvc.stat.dec, tp = `shinesong/teamwork/v1/radio/${K}`;
    _rvcMsg(tp, JSON.stringify({ v: 1, id: 'mate77', k: 'v', f: K, t: 'mt77', s: 1, rid: team.room.id, x: R.tag, z }));
    await rvc.dq['mate77:mt77'];
    const s = rvc.rx['mate77:mt77'] || {}, r = { cs: s.cs, sec: s.sec, same: s.same, dec: rvc.stat.dec - d0, rms: rvc.stat.rxRms };
    _rvcMsg(tp, JSON.stringify({ v: 1, id: 'mate77', k: 'e', f: K, t: 'mt77', s: 2 }));
    return r;
  }, K);
  t.ok(Z3.dec === 1 && Z3.sec === 1 && Z3.cs === 'Coastguard 777' && Z3.same && Z3.rms > 0.05, `같은 방(팀)은 방 열쇠로 풀어 듣는다 — ${Z3.cs} 🔐 · 소리 ${(Z3.rms || 0).toFixed(2)}`);
  const PW = 'pw' + Math.random().toString(36).slice(2, 10);   // 시험마다 새로 만든 암구호
  for (const p of [p1, p2]) {
    await p.evaluate(() => toggleTeam(true));
    await p.fill('#team-wrap [data-rvcv="pass"]', PW);
    await p.press('#team-wrap [data-rvcv="pass"]', 'Enter');
    await p.waitForFunction(() => !!rvc.cfg.pk && !!document.querySelector('#team-wrap .rvc-tag'), null, { timeout: 15000 }).catch(() => {});
  }
  const P1 = await p1.evaluate(() => ({ pt: rvc.cfg.pt, sec: rvc.cfg.sec, ls: localStorage.getItem('radioVoice') || '', sel: (document.querySelector('#team-wrap [data-rvc="sec"]') || {}).value, inp: (document.querySelector('#team-wrap [data-rvcv="pass"]') || {}).value }));
  const P2 = await p2.evaluate(() => rvc.cfg.pt);
  t.ok(!!P1.pt && P1.pt === P2 && P1.sec === 'pass' && P1.sel === 'pass' && !P1.ls.includes(PW) && P1.inp === '', `암구호 — 두 방의 표지가 같다(🔑 ${P1.pt}) · 저장한 곳에 암구호 글이 없다 · 입력칸 비움`);
  const d1 = await p2.evaluate(() => rvc.stat.dec);
  await p1.evaluate(() => radioPtt(true));
  await p2.waitForFunction(n => rvc.stat.dec > n + 3, d1, { timeout: 10000 }).catch(() => {});
  const P3 = await p2.evaluate(() => { const s = Object.values(rvc.rx)[0] || {}; return { cs: s.cs, rn: s.rn, sec: s.sec, rms: rvc.stat.rxRms }; });
  t.ok(P3.sec === 1 && P3.cs === 'Coastguard 501' && P3.rn === '부산 순찰 1팀' && P3.rms > 0.05, `같은 암구호면 다른 방이라도 풀어 듣는다 — ${P3.cs}(${P3.rn}) 🔐 · 소리 ${(P3.rms || 0).toFixed(2)}`);
  await p1.evaluate(() => radioPtt(false));
  await p2.waitForFunction(() => !Object.keys(rvc.rx).length, null, { timeout: 5000 }).catch(() => {});
  await p1.click('#team-wrap [data-rvc="passclr"]');
  const P4 = await p1.evaluate(() => ({ pk: rvc.cfg.pk, sec: rvc.cfg.sec, dis: !!(document.querySelector('#team-wrap [data-rvc="sec"] option[value="pass"]') || {}).disabled }));
  t.ok(!P4.pk && P4.sec === 'room' && P4.dis, `암구호를 지우면 '우리 방만'으로(평문으로 새지 않게) · 암구호 고르기 막힘`);
  await p1.selectOption('#team-wrap [data-rvc="sec"]', '');
  await p2.evaluate(() => { rvcPassClear(); rvc.cfg.sec = ''; _rvcSave(); });

  // ── 5 주파수가 다르면 안 들린다 · 감시(MON)를 켠 COM2 로는 들린다 ──
  await p2.evaluate(() => { cduSetRadio('com1', 121.5); cduSetRadio('com2', 118.85); if (cduMonOn('com2')) CDU_ACT.toggleMon('com2'); });
  await p2.waitForFunction(k => !rvc.rxK.has(k), K, { timeout: 5000 }).catch(() => {});
  const m0 = await p2.evaluate(() => rvc.stat.rxFrames);
  await p1.evaluate(() => radioPtt(true));
  const tn = await p1.evaluate(() => rvc.stat.txFrames);
  await p1.waitForFunction(n => rvc.stat.txFrames > n + 6, tn, { timeout: 8000 }).catch(() => {});
  const M1 = await p2.evaluate(n => ({ got: rvc.stat.rxFrames - n, rx: [...rvc.rxK].map(k => (k / 1000).toFixed(3)), sub: [...rvc.subs] }), m0);
  t.ok(M1.got === 0 && !M1.sub.includes(K) && M1.rx.includes('121.500'), `COM1 121.500 · COM2 감시 끔 — 118.850 송신이 들리지 않는다(받은 토막 ${M1.got} · 듣는 ${M1.rx.join(' · ')})`);
  await p2.evaluate(() => CDU_ACT.toggleMon('com2'));
  await p2.waitForFunction(() => Object.keys(rvc.rx).length === 1, null, { timeout: 6000 }).catch(() => {});
  const M2 = await p2.evaluate(() => { const s = Object.values(rvc.rx)[0] || {}; return { nm: s.name, cs: s.cs }; });
  t.ok(M2.nm === 'COM2' && M2.cs === 'Coastguard 501', `COM2(118.850) 감시를 켜면 그 무전기로 듣는다(${M2.nm} · ${M2.cs})`);

  // ── 6 무전기는 한쪽씩 — 내가 송신하는 동안에는 받지 못한다 ──
  await p2.evaluate(() => { cduSetRadio('com1', 118.85); radioPtt(true); });
  await p2.waitForFunction(() => !!(rvc.tx && rvc.tx.live), null, { timeout: 8000 }).catch(() => {});
  const h0 = await p2.evaluate(() => ({ n: rvc.stat.rxFrames, rx: Object.keys(rvc.rx).length }));
  const tn2 = await p1.evaluate(() => rvc.stat.txFrames);
  await p1.waitForFunction(n => rvc.stat.txFrames > n + 5, tn2, { timeout: 8000 }).catch(() => {});
  const H = await p2.evaluate(n => ({ got: rvc.stat.rxFrames - n, rx: Object.keys(rvc.rx).length, tx: !!rvc.tx }), h0.n);
  const H1 = await p1.evaluate(() => Object.keys(rvc.rx).length);
  t.ok(H.tx && H.got === 0 && H.rx === 0 && h0.rx === 0 && H1 === 0, `송신 중에는 받지 못한다 — 둘이 함께 눌러도 서로 듣지 않음(받은 토막 ${H.got} · ${H1})`);
  await p2.evaluate(() => radioPtt(false)); await p1.evaluate(() => radioPtt(false));
  await p2.waitForFunction(() => !rvc.tx && !Object.keys(rvc.rx).length, null, { timeout: 5000 }).catch(() => {});

  // ── 7 셋째 · 넷째 기체가 같은 주파수에 함께 송신 → 혼신(맥놀이) · 전파 거리 밖은 안 들림 ──
  const B = await p2.evaluate(K => {
    const fr = (id, s, la) => { const pcm = new Int16Array(800); for (let k = 0; k < 800; k++) pcm[k] = 8000 * Math.sin(k / 3); const st = { p: 0, i: 0 }; return JSON.stringify({ v: 1, id, k: 'v', f: K, t: 'zz' + id.slice(-2), s, p: 0, i: 0, n: 800, d: btoa(String.fromCharCode(...rvcAdpcmEnc(pcm, st))), cs: 'Other ' + id.slice(-2), rn: '울산', rid: 'rr' + id, r: 'pilot', la: la, lo: 129.2, al: 1000 }); };
    const tp = `shinesong/teamwork/v1/radio/${K}`;
    _rvcMsg(tp, fr('aaaa11', 1, 35.21)); _rvcMsg(tp, fr('bbbb22', 1, 35.22));
    _rvcBusTick();
    const st = document.getElementById('rvc-st'); if (!st) toggleTeam(true); _rvcUi();
    const r = { n: Object.keys(rvc.rx).length, het: rvc.bus ? rvc.bus.het.gain.value : -1, st: (document.getElementById('rvc-st') || {}).textContent || '' };
    rvc.cfg.range = true; const d0 = rvc.stat.drop;
    _rvcMsg(tp, fr('cccc33', 1, 37.5));     // 140 NM 밖 · 1000ft — 가시선(약 86 NM) 밖
    r.far = Object.keys(rvc.rx).length; r.drop = rvc.stat.drop - d0;
    rvc.cfg.range = false;
    return r;
  }, K);
  await p2.waitForFunction(() => rvc.bus && rvc.bus.het.gain.value > 0.01, null, { timeout: 3000 }).catch(() => {});
  const het = await p2.evaluate(() => rvc.bus ? rvc.bus.het.gain.value : -1);
  t.ok(B.n === 2 && het > 0.01 && /동시 송신 — 혼신/.test(B.st), `한 주파수에 둘이 함께 — 맥놀이 잡음(${het.toFixed(3)}) · '⚠ 동시 송신 — 혼신'`);
  t.ok(B.far === 2 && B.drop === 1, `📡 전파 거리를 켜면 가시선 밖(140 NM · 1000 ft) 기체 소리는 끊긴다(버림 ${B.drop})`);
  await p2.waitForFunction(() => !Object.keys(rvc.rx).length, null, { timeout: 5000 }).catch(() => {});

  // ── 8 관제사(사람) — 창에서 고른 주파수 하나로 · 키보드 V 로 송신 · 그 주파수의 가상 관제는 비킨다 ──
  await p2.evaluate(() => toggleTeam(true));
  await p2.click('#team-wrap [data-tm="role:atc"]');
  await p2.evaluate(() => toggleTeam(true));
  await p2.waitForSelector('#team-wrap [data-rvcv="freq"]', { timeout: 8000 });
  await p2.fill('#team-wrap [data-rvcv="freq"]', '118.850');
  await p2.click('#team-wrap [data-rvc="freq"]');
  await p2.waitForFunction(k => rvc.rxK.size === 1 && rvc.rxK.has(k), K, { timeout: 5000 }).catch(() => {});   // 다음 박자에 듣는 주파수가 바뀐다
  const A0 = await p2.evaluate(() => ({ f: rvc.freq, set: rvc.freqSet, rx: [...rvc.rxK], tx: (_rvcTxTarget() || {}).f, role: team.role }));
  t.ok(A0.role === 'atc' && A0.f === 118.85 && A0.set && A0.rx.length === 1 && A0.rx[0] === K && A0.tx === 118.85, `관제사 — 고른 주파수 하나로 송수신(${A0.f} · 듣는 ${A0.rx.length}개)`);
  await p1.waitForFunction(k => Object.values(rvc.pres).some(P => P.role === 'atc' && P.rx.includes(k)), K, { timeout: 10000 }).catch(() => {});
  const A1 = await p1.evaluate(() => ({ hum: appHookPipe('atcHuman', false, 118.85), other: appHookPipe('atcHuman', false, 124.6), fac: atcOnTx(118.85, 1) }));
  t.ok(A1.hum && !A1.other && A1.fac === null, `그 주파수를 사람 관제사가 들으면 가상 관제는 답하지 않는다(118.850 ${A1.hum} · 124.600 ${A1.other})`);
  await p2.evaluate(() => { if (document.activeElement) document.activeElement.blur(); });   // 입력칸에서 빠져나와서
  await p2.keyboard.down('v');
  await p1.waitForFunction(() => Object.values(rvc.rx).some(s => s.atc), null, { timeout: 10000 }).catch(() => {});
  const A2 = await p1.evaluate(() => { const s = Object.values(rvc.rx)[0] || {}; return { cs: s.cs, atc: s.atc, same: s.same }; });
  const A3 = await p2.evaluate(() => ({ tx: !!rvc.tx, key: rvc.keyPtt }));
  t.ok(A3.tx && A3.key && A2.cs === '조종 B' && A2.atc && !A2.same, `키보드 V(누르는 동안) — 관제사 '${A2.cs}' 📡 의 목소리가 조종사에게`);
  await p2.keyboard.up('v');
  await p2.waitForFunction(() => !rvc.tx && !rvc.keyPtt, null, { timeout: 5000 }).catch(() => {});
  await p1.waitForFunction(() => !Object.keys(rvc.rx).length, null, { timeout: 5000 }).catch(() => {});
  const A4 = await p2.evaluate(() => ({ tx: !!rvc.tx, log: rvc.log[0] && rvc.log[0].me }));
  t.ok(!A4.tx && A4.log, 'V 를 떼면 송신 끝');

  // ── 9 마이크 눌림(90초 넘는 송신)은 끊고 · 쉬면 마이크를 놓는다 ──
  await p1.evaluate(() => radioPtt(true));
  await p1.waitForFunction(() => !!(rvc.tx && rvc.tx.live), null, { timeout: 8000 }).catch(() => {});
  await p1.evaluate(() => { rvc.tx.t0 = Date.now() - 91000; });
  await p1.waitForFunction(() => !rvc.tx, null, { timeout: 5000 }).catch(() => {});
  const S1 = await p1.evaluate(() => ({ tx: !!rvc.tx, kuh: kuhTxOn(), mic: !!rvc.mic }));
  t.ok(!S1.tx && !S1.kuh && S1.mic, `90초 넘게 눌린 PTT 는 끊는다(무전기 · 흰수리 PTT 함께 · 마이크는 아직 ${S1.mic})`);
  await p1.evaluate(() => { rvc.txEnd = Date.now() - 20000; });
  await p1.waitForFunction(() => !rvc.mic, null, { timeout: 5000 }).catch(() => {});
  t.ok(await p1.evaluate(() => !rvc.mic), '송신이 끝나고 한동안 쉬면 마이크를 놓는다(휴대폰은 마이크가 열려 있으면 소리가 수화기로 갈 수 있다)');

  // ── 10 같은 하늘을 끈 방 — 무전 없음 · 나가면 꺼진다 ──
  await p2.evaluate(() => teamLeave());
  await p2.waitForFunction(() => !rvc.on, null, { timeout: 5000 }).catch(() => {});
  await p2.evaluate(() => toggleTeam(true));
  await p2.click('#team-wrap [data-tm="role:pilot"]');
  await p2.fill('#team-wrap [data-tmv="rname"]', '혼자 연습');
  await p2.uncheck('#team-wrap [data-tmv="rsky"]');
  await p2.click('#team-wrap [data-tm="create"]');
  await p2.waitForFunction(() => !!team.room, null, { timeout: 15000 });
  await p2.evaluate(() => toggleTeam(true));
  const O = await p2.evaluate(() => ({ on: rvc.on, bar: !!document.querySelector('#team-bar [data-rvc="ptt"]'), row: !!document.getElementById('rvc-st') }));
  const pn = await p2.evaluate(() => window.__tmPubs.length);
  await p2.evaluate(() => radioPtt(true)); await p2.evaluate(() => radioPtt(false));
  const O2 = await p2.evaluate(n => window.__tmPubs.slice(n).some(p => p.t.includes('/radio/')), pn);
  t.ok(!O.on && !O.bar && !O.row && !O2, `같은 하늘을 끈 방 — 📻 무전 없음(막대 · 창 · 보냄 ${O2})`);

  // ── 정리 ──
  await p2.evaluate(() => teamLeave());
  await p1.evaluate(() => { toggleTeam(false); teamLeave(); });
  await p1.waitForFunction(() => !rvc.on, null, { timeout: 5000 }).catch(() => {});
  const Z = await p1.evaluate(() => ({ on: rvc.on, bar: !!document.querySelector('#team-bar [data-rvc="ptt"]'), subs: rvc.subs.size }));
  t.ok(!Z.on && Z.subs === 0, `방을 나오면 무전도 닫힌다(구독 ${Z.subs})`);
  await p2.close();
  await p1.evaluate(() => { delete window._teamLinkFactory; localStorage.removeItem('__fakemqRet'); localStorage.removeItem('teamRole'); localStorage.removeItem('teamName'); localStorage.removeItem('radioVoice'); appSet.callsign = 'Coastguard zero one'; });
  const errs = [...(p1.errors || []), ...errs2].filter(e => !/Failed to fetch|NetworkError|tile|WebGL|context lost/i.test(e));
  t.eq(errs.length, 0, `페이지 오류 없음${errs.length ? ' — ' + errs[0] : ''}`);
}
