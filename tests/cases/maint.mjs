// 🔧 MAINTENANCE — HUMS 정비 · 데이터 분석(js/80-maint.js 계산 · js/80b-maint-ui.js 화면 · 입구 28b-hums.js maintOpen · 00-gate.js)
//   시작 화면에서 기종을 고르고 🔧 MAINTENANCE 를 누르면 시뮬과 따로 뜬다 — 한계 초과 · TQ 분할 · 접근 · 제자리 점수 · 구간별 연료 · 엔진 추세.
//   실제 HUMS 자료는 저장소에 넣지 않는다 — tests/lib/app-hooks.js humsFakeMake(가짜 MFLIT · 숫자는 거기 설명대로)로 읽힌다.
export const name = '정비 분석';

const ready = p => p.waitForFunction(() => typeof S === 'object' && S !== null && !!document.getElementById('gate-maint'), null, { timeout: 45000, polling: 100 });
const until = (p, f, arg, ms = 15000) => p.waitForFunction(f, arg, { timeout: ms, polling: 50 }).then(() => true).catch(() => false);

export async function run(page, t) {
  const url = page.url();
  // 처음 화면(화면 · 기종 고르기 — 비밀번호 단계를 지난 잠금)으로 새 탭을 연다
  const p = await page.context().browser().newPage({ viewport: { width: 1280, height: 860 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  try {
    await p.addInitScript(() => { if (window.top !== window) return; try { sessionStorage.setItem('vfrUnlocked', '1'); sessionStorage.setItem('vfrChooseAgain', '1'); localStorage.removeItem('mtTrend'); localStorage.removeItem('mtCfg'); } catch (e) { /* 그만 */ } });
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await ready(p);

    // ── 1 입구 — 처음 화면 기종 아래 🔧 MAINTENANCE · 프로그램은 누를 때 읽는다 · 시작 잠금 덮개 위에 뜬다 ──
    const g = await p.evaluate(() => {
      const b = document.getElementById('gate-maint'), f = document.getElementById('gate-box');
      return { locked: window.gateLocked === true, choose: f.classList.contains('choose'), vis: b.offsetParent !== null, inMode: !!b.closest('#gate-mode'),
        after: !!(document.getElementById('gate-ac').compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING), notMode: !b.classList.contains('gate-mode-btn'),
        lazy: typeof mtShow === 'undefined' && typeof mtAnalyze === 'undefined' && [...document.querySelectorAll('script[data-lazy="maint"]')].filter(s => s.type === 'text/plain' && /\/80[a-z]?-maint/.test(s.getAttribute('src'))).length >= 2 };
    });
    t.ok(g.locked && g.choose && g.vis && g.inMode && g.after && g.notMode, `처음 화면 기종 고르기 아래 🔧 MAINTENANCE 단추 ${JSON.stringify(g)}`);
    t.ok(g.lazy, '정비 프로그램(80-maint · 80b-maint-ui)은 처음에 읽지 않는다 — 누를 때 읽는다');
    await p.click('#gate-ac .gate-ac-btn[data-ac="aw189"]');
    await p.click('#gate-maint');
    t.ok(await until(p, () => { const w = document.getElementById('mt-wrap'); return w && w.style.display === 'flex'; }), '누르면 정비 프로그램이 뜬다');
    const o = await p.evaluate(() => {
      const w = document.getElementById('mt-wrap'), cs = getComputedStyle(w);
      return { z: +cs.zIndex, gz: +getComputedStyle(document.getElementById('gate-overlay')).zIndex, tabs: w.querySelectorAll('.mt-tabs [data-mt^="tab:"]').length, ntab: MT_TABS.length,
        ac: (w.querySelector('.mt-ac .on') || {}).textContent, drop: !!w.querySelector('.mt-drop'), locked: window.gateLocked === true, sim: typeof simModeOn !== 'undefined' && !!simModeOn,
        full: w.getBoundingClientRect().width >= innerWidth - 1 && w.getBoundingClientRect().height >= innerHeight - 1 };
    });
    t.ok(o.z > o.gz && o.full && o.tabs === o.ntab && o.ntab >= 11 && /KUH-1CG/.test(o.ac) && o.drop && o.locked && !o.sim,
      `잠금 덮개 위 온 화면(z ${o.z} > ${o.gz}) · 탭 ${o.tabs} · 기종 ${o.ac} · 비행(시뮬)은 시작하지 않는다 ${JSON.stringify(o)}`);

    // ── 2 키 — 뒤의 앱에 닿지 않는다 · Esc 로 처음 화면으로 · 다시 열기 ──
    await p.evaluate(() => { window.__keyHit = 0; window.addEventListener('keydown', () => { window.__keyHit++; }); });
    await p.keyboard.press('KeyA'); await p.keyboard.press('Space');
    t.eq(await p.evaluate(() => window.__keyHit), 0, '정비 프로그램이 떠 있는 동안 글쇠는 뒤의 앱에 닿지 않는다');
    await p.keyboard.press('Escape');
    const esc = await p.evaluate(() => ({ off: document.getElementById('mt-wrap').style.display !== 'flex', gate: getComputedStyle(document.getElementById('gate-overlay')).display !== 'none', locked: window.gateLocked === true }));
    t.ok(esc.off && esc.gate && esc.locked, `Esc — 닫고 처음 화면 그대로 ${JSON.stringify(esc)}`);
    await p.click('#gate-ac .gate-ac-btn[data-ac="b206"]'); await p.click('#gate-maint');
    await until(p, () => document.getElementById('mt-wrap').style.display === 'flex');
    const b206 = await p.evaluate(() => ({ ac: document.querySelector('#mt-wrap .mt-ac .on').textContent, body: document.getElementById('mt-body').textContent, open: !!document.querySelector('#mt-wrap [data-mt="open"]') }));
    t.ok(/Bell/.test(b206.ac) && /준비 중/.test(b206.body) && !b206.open, `다른 기종은 '준비 중'(흰수리 HUMS 만 읽는다) — ${b206.ac}`);
    await p.click('#mt-wrap .mt-ac [data-mt="ac:aw189"]');

    // ── 3 한 비행 읽기 — 숫자(가짜 HUMS: 제자리 40초 66% · 순항 52% · 강하 −1500fpm 30kt 로 내려앉음 · 정지 전 식힘 10초) ──
    const A = await p.evaluate(async () => {
      const f = humsFakeMake(), n = await _mtLoad([new File([f.u8], 'MFLIT.HSD'), new File([f.ident], 'IDENT.HSD')]);
      const F = _mtF(), a = F.A, fu = a.fuel, msg = document.getElementById('mt-msg').textContent, pre = mtTrendAll().length;
      _mtRec.dir = mtFakeDir(); _mtRec.perm = 'granted'; await mtRecSave([F]);   // 확인한 뒤 💾 기록 저장(가짜 기록 폴더 — 80c-maint-rec.js · 검사 '정비 기록 · 그림')
      return { n, name: F.name, ev: a.ev.map(e => `${e.lv}:${e.k}:${e.n}`), st: a.starts.map(s => [s.n, s.a, s.t60, Math.round(s.pk)]), sh: a.shuts.map(s => [s.n, s.cool]),
        mx: [a.mx[1].tq, Math.round(a.mx[1].tgt), Math.round(a.mx[2].ff)], ph: Object.fromEntries(Object.entries(fu.F).map(([k, v]) => [k, v.s])),
        hovFuel: fu.F.hov.f1 + fu.F.hov.f2, tot: fu.tot, legs: fu.legs.length, appr: a.appr.map(x => ({ kind: x.kind, s: x.s, e: x.e, score: x.score, maxRod: x.maxRod, tdKt: Math.round(x.tdKt) })),
        hov: a.hov.map(h => ({ score: h.score, r95: h.r95, tq: h.tq, dur: h.dur })), split: [a.split.m, a.split.sd, a.split.idx.length], msg, pre,
        sum: mtTrendAll(), body: document.getElementById('mt-body').textContent };
    });
    t.ok(A.n === 1 && /^KCG B521 2026-12-02 09:30 #7$/.test(A.name), `비행 하나 — "${A.name}"`);
    t.eq(A.ev.join(' '), 'cau:cool:1 cau:cool:2', '사건 — 한계 초과 없음 · 두 엔진 정지 전 식힘이 짧다(주의)');
    t.eq(JSON.stringify(A.st), '[[1,0,2,360],[2,8,0,304]]', '시동 — 1번 0초(NG 60% 까지 2초 · TOT 360°C) · 2번 8초(0초 · 304°C)');
    t.ok(A.sh.length === 2 && A.sh.every(([, c]) => c === 10), `정지 전 식힘 10초(엔진마다) ${JSON.stringify(A.sh)}`);
    t.ok(A.mx[0] === 66 && A.mx[1] === 564 && A.mx[2] === 592, `엔진 최대 — TQ ${A.mx[0]}% · TOT ${A.mx[1]}°C · 연료 흐름 ${A.mx[2]} pph`);
    t.eq(JSON.stringify(A.ph), '{"gnd":28,"hov":40,"clb":40,"crz":60,"loi":0,"dsc":20}', '구간 시간 — 지상 28 · 제자리 40 · 상승 40 · 순항 60 · 강하 20초');
    t.ok(Math.abs(A.hovFuel - 592 * 2 * 40 / 3600) < 0.01 && A.legs === 1 && Math.abs(A.tot.s - 188) < 1e-9, `제자리 연료 ${A.hovFuel.toFixed(2)} lb(592 pph × 2 × 40초)`);
    t.ok(A.appr.length === 1 && A.appr[0].kind === 'ldg' && A.appr[0].s === 160 && A.appr[0].e === 179 && A.appr[0].maxRod === 1500 && A.appr[0].tdKt === 30 && A.appr[0].score === 35,
      `접근 — 착륙 하나(160~179초) · 강하율 1500 · 접지 30kt → ${A.appr[0] && A.appr[0].score}점(강하율 −40 · 접지 강하 −15 · 접지 속도 −10) · 이륙해 바로 뜬 제자리는 접근이 아니다`);
    t.ok(A.hov.length === 1 && A.hov[0].score === 100 && A.hov[0].r95 < 0.01 && Math.abs(A.hov[0].tq - 66) < 0.01, `제자리 — 흔들림 없음 100점 ${JSON.stringify(A.hov)}`);
    t.ok(A.split[0] === 0 && A.split[1] === 0 && A.split[2] === 160, `TQ 분할 — 공중 두 엔진 160초 · 차 0 ${JSON.stringify(A.split)}`);
    const s0 = A.sum[0] || { eng: [] };
    t.ok(A.pre === 1 && A.sum.length === 1 && s0.eng[0].b[60].tgt === 564 && s0.eng[0].b[50].tgt === 508 && s0.eng[1].b[40].tgt === 460 && s0.dTgt[50] === 0 &&
      s0.eng[0].st.pk === 360 && s0.eng[1].st.t60 === 0 && s0.appr === 35 && s0.hov === 100 && s0.cau === 2 && s0.exc === 0,
      `엔진 추세 요약 — 열면 저절로 저장돼 들어가고(${A.pre}) 💾 기록 저장은 덮어쓴다 · 토크 띠 60/50/40% 의 TOT 564/508/460°C · 시동 · 점수`);
    const js = JSON.stringify(A.sum);
    t.ok(!/"lat"|"lon"|34\.2|128\.6/.test(js) && js.length < 4000, `엔진 추세 요약에는 위치 · 원자료가 없다(${js.length}자)`);
    t.ok(/초과 0/.test(A.msg) && /주의 2/.test(A.msg) && /이 기기 보관함에 날짜별로 저장/.test(A.msg) && /항적/.test(A.body) && /엔진 최대/.test(A.body), `읽은 뒤 알림 · 개요 — ${A.msg}`);

    // ── 4 탭마다 그림 · 표 ──
    const T = await p.evaluate(async () => {
      const w = document.getElementById('mt-wrap'), out = {};
      const ink = id => { const c = document.getElementById(id); if (!c || !c.width) return 0; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 16) if (d[i] + d[i + 1] + d[i + 2] > 200) n++; return n; };
      out.trk = ink('mt-trk');
      for (const k of ['hr', 'ts', 'ex', 'q', 'fu', 'vb', 'ep', 'tr', 'hs', 'cf']) {
        w.querySelector(`[data-mt="tab:${k}"]`).click();
        await new Promise(r => requestAnimationFrame(() => r()));
        out[k] = { txt: document.getElementById('mt-body').textContent.length, on: w.querySelector(`[data-mt="tab:${k}"]`).classList.contains('on') };
      }
      out.inkTs = 0; w.querySelector('[data-mt="tab:ts"]').click(); out.inkTs = ink('mt-ts');
      out.lanes = w.querySelectorAll('[data-mt^="ln:"]').length; out.nlane = _mtTsLanes(_mtF()).length; out.allLane = MT_LANES.length;
      w.querySelector('[data-mt="tab:q"]').click(); out.inkHv = ink('mt-hv'); out.qT = document.getElementById('mt-body').textContent;
      w.querySelector('[data-mt="tab:fu"]').click(); out.fuT = document.getElementById('mt-body').textContent;
      w.querySelector('[data-mt="tab:ex"]').click(); out.exT = document.getElementById('mt-body').textContent; out.inkSp = ink('mt-sp');
      return out;
    });
    t.ok(T.trk > 50 && T.inkTs > 200 && T.inkHv > 20 && T.inkSp > 50 && T.lanes === T.nlane && T.nlane === T.allLane, `그림 — 항적 · 시계열(채널 ${T.lanes}/${T.allLane} — 가짜 자료에 T1 · 오일 · 연료량 · 전파 고도도 있다) · 제자리 흩어짐 · TQ1·TQ2 분포 ${JSON.stringify([T.trk, T.inkTs, T.inkHv, T.inkSp])}`);
    t.ok(['hr', 'ts', 'ex', 'q', 'fu', 'vb', 'ep', 'tr', 'hs', 'cf'].every(k => T[k].on && T[k].txt > 100), '탭 열이 모두 열린다(🌀 진동 · 🩺 HUMS 상태는 파일이 없다는 안내 · 🔥 엔진 성능)');
    t.ok(/착륙/.test(T.qT) && /35/.test(T.qT) && /제자리 1번/.test(T.qT) && /13\.2/.test(T.fuT) && /순항/.test(T.fuT) && /시동 · 정지/.test(T.exT) && /교범 FLM/.test(T.exT),
      '비행 품질 · 연료 · 한계 표에 값과 출처');

    // ── 5 한계 초과 — 1번 엔진 TQ 118%(순항 · 10초) · TOT 960°C(3초) · 공중 NR 86% ──
    const X = await p.evaluate(async () => {
      const f = humsFakeMake({ ses: 9, mod: (i, E, q) => { if (i >= 140 && i < 150) E[0].tq = 118; if (i >= 140 && i < 143) E[0].tgt = 960; if (i >= 150 && i < 153) q.nr = 86; } });
      await _mtLoad([new File([f.u8], 'MFLIT.HSD'), new File([f.ident], 'IDENT.HSD')]);
      const a = _mtF().A;
      document.querySelector('#mt-wrap [data-mt="tab:ex"]').click();
      const row = document.querySelector('#mt-wrap tr[data-mt^="ev:"]'), ev0 = a.ev[+row.dataset.mt.slice(3)];
      row.click();
      return { ev: a.ev.map(e => `${e.lv}:${e.k}:${e.n}`).sort(), names: a.ev.map(e => e.name), tab: document.querySelector('#mt-wrap .mt-tabs .on').dataset.mt, win: _mt.win, P0: _mtF().H.pts[0].t, ev0: [ev0.a, ev0.b],
        sp: a.split.max, n: _mt.F.length };
    });
    t.eq(X.ev.join(' '), 'cau:cool:1 cau:cool:2 cau:nrLo:0 cau:split:0 exc:tgt:1 exc:tq5:1 exc:tqc:1', '사건 — TQ 114% 넘음 · 100% 넘음(70kt 이상) · TOT 951°C 넘음(초과) · 공중 NR 88% 아래 · TQ 분할(주의)');
    t.ok(X.names.some(n => /TQ 100% 넘음 — 70kt 이상에서 10초/.test(n)) && X.names.some(n => /TOT 951°C 넘음 — T45 LIMIT 1/.test(n)) && X.sp === 66 && X.n === 2,
      `사건 이름 · TQ 분할 최대 ${X.sp}% · 비행 ${X.n}개 열림`);
    t.ok(X.tab === 'tab:ts' && X.win[0] <= X.P0 + X.ev0[0] * 1000 - 29e3 && X.win[1] >= X.P0 + X.ev0[1] * 1000 + 29e3, `사건 줄을 누르면 시계열에서 그 구간(앞뒤 30초) ${JSON.stringify(X.win.map(v => (v - X.P0) / 1000))}`);
    // 시계열 — ←/→ 로 옮긴다(정비 프로그램이 글쇠를 받는다) · 전체
    const w0 = await p.evaluate(() => _mt.win.slice());
    await p.keyboard.press('ArrowRight');
    const w1 = await p.evaluate(() => _mt.win.slice());
    t.ok(w1[0] > w0[0] && Math.abs((w1[1] - w1[0]) - (w0[1] - w0[0])) < 1, `→ 글쇠로 시간 창을 옮긴다(${(w1[0] - w0[0]) / 1000}초)`);
    await p.click('#mt-wrap [data-mt="z:all"]');
    t.ok(await p.evaluate(() => { const P = _mtF().H.pts; return _mt.win[0] === P[0].t && _mt.win[1] === P[P.length - 1].t; }), '전체 — 기록 전체');

    // ── 6 제자리 흔들림(±8m) · 한 MFLIT 에 비행 둘(세션 나눔) · TOT 차(엔진 추세) ──
    const Y = await p.evaluate(async () => {
      const d = 8 / 111320, a = humsFakeMake({ ses: 11, day: [2026, 12, 3], end: false, mod: (i, E, q) => { if (i >= 20 && i < 60) q.lat += (i % 2 ? d : -d); } });
      const b = humsFakeMake({ ses: 12, day: [2026, 12, 3], hour: 13, tgtOff: [6, 0], mod: (i, E, q) => { if (i >= 20 && i < 60) q.lat += (i - 20) / 111320; } });   // 제자리에서 북으로 1m/s 흐름(배 위 · 제자리 이동)
      const u8 = new Uint8Array(a.u8.length + b.u8.length); u8.set(a.u8, 0); u8.set(b.u8, a.u8.length);
      const R = await mtReadFiles([new File([u8], 'MFLIT.HSD'), new File([a.ident], 'IDENT.HSD')]);
      const n = await _mtLoad([new File([u8], 'MFLIT.HSD'), new File([a.ident], 'IDENT.HSD')]);
      const F1 = _mt.F.find(f => f.H.session === 11), F2 = _mt.F.find(f => f.H.session === 12), h = F1.A.hov[0];
      return { ses: humsSessions(u8), names: R.flights.map(f => f.name), n, r95: h.r95, score: h.score, pen: h.pen.pos, h2: [F2.A.hov[0].r95, F2.A.hov[0].drift, F2.A.hov[0].score, F1.A.hov[0].drift], d2: F2.sum.dTgt[50], t2: F2.sum.eng[0].b[50].tgt, cur: _mtF().H.session,
        opts: document.querySelectorAll('#mt-wrap select[data-mtsel="f"] option').length };
    });
    t.ok(Y.ses.join() === '11,12' && Y.n === 2 && Y.names.join(' | ') === 'KUH 1001 2026-12-03 09:30 #11 | KUH 1001 2026-12-03 13:00 #12', `한 MFLIT 의 세션 둘 → 비행 둘 ${JSON.stringify(Y.names)}`);
    t.ok(Y.r95 > 7.5 && Y.r95 < 10.5 && Y.score === Math.round(100 - (Y.r95 - 5) * 2) && Y.score < 100, `제자리 위치 흔들림 95% ${Y.r95.toFixed(2)}m → ${Y.score}점(기준 5m 넘은 만큼 × 2)`);
    t.ok(Y.h2[0] < 0.3 && Math.abs(Y.h2[1] - 3600 / 1852) < 0.05 && Y.h2[2] === 100 && Y.h2[3] < 0.2, `일정하게 흘러간 제자리(1m/s) — 흐름 ${Y.h2[1].toFixed(2)}kt 를 빼면 흔들림 ${Y.h2[0].toFixed(2)}m · ${Y.h2[2]}점`);
    t.ok(Y.d2 === 6 && Y.t2 === 514 && Y.cur === 12 && Y.opts === 4, `엔진 추세 — 1번 TOT +6°C 비행의 TOT 차 ${Y.d2}°C · 비행 고르기 ${Y.opts}개`);

    // ── 7 엔진 추세 — 비행 여섯(같은 기체) · 마지막 비행 TOT 가 앞 비행들 2σ 밖이면 표시 · 내보내기 · 지우기 · 들여오기 ──
    const Z = await p.evaluate(async () => {
      mtTrendClear();
      const parts = [0, 1, 0, 1, 0, 15].map((o, k) => humsFakeMake({ ses: 20 + k, day: [2026, 11, 20 + k], tgtOff: [o, 0], end: k === 5 }).u8);
      const u8 = new Uint8Array(parts.reduce((s, x) => s + x.length, 0)); let at = 0; parts.forEach(x => { u8.set(x, at); at += x.length; });
      await _mtLoad([new File([u8], 'MFLIT.HSD'), new File([humsFakeMake().ident], 'IDENT.HSD')]);
      await mtRecSave(_mt.F.filter(f => f.H.session >= 20));
      const all = mtTrendAll(), st = mtTrendStat(all.map(s => s.dTgt[50]));
      const w = document.getElementById('mt-wrap'); w.querySelector('[data-mt="tab:tr"]').click();
      const o = { n: all.length, st, flag: /2σ 밖/.test(document.getElementById('mt-body').textContent), cv: w.querySelectorAll('canvas[id^="mt-tr-"]').length, ncv: MT_TR.length, sq: !!w.querySelector('#mt-body h3') && /시동 · 정지 품질/.test(document.getElementById('mt-body').textContent), rows: w.querySelectorAll('[data-mt^="trdel:"]').length };
      const dl = [], keep = window.appDownload; window.appDownload = (n, d) => dl.push([n, String(d)]);
      try { w.querySelector('[data-mt="tr:exp"]').click(); } finally { window.appDownload = keep; }
      o.file = dl[0] && dl[0][0]; const J = dl[0] ? JSON.parse(dl[0][1]) : {}; o.kind = J.kind; o.list = (J.list || []).length;
      const c = w.querySelector('[data-mt="tr:clr"]'); c.click(); o.ask = mtTrendAll().length === 6 && /한 번 더/.test(c.textContent);
      w.querySelector('[data-mt="tr:clr"]').click(); o.cleared = mtTrendAll().length;
      o.imp = mtTrendImport(dl[0][1]); o.after = mtTrendAll().length; o.bad = mtTrendImport('{"x":1}');
      w.querySelector('[data-mt="tab:tr"]').click(); w.querySelector('[data-mt^="trdel:"]').click(); o.del1 = mtTrendAll().length;   // 묻는 창(🔒 비밀번호가 없으면 확인)에서 눌러야 지운다(80k)
      const wait = async f => { const t0 = Date.now(); while (!f() && Date.now() - t0 < 5000) await new Promise(r => setTimeout(r, 30)); };
      await wait(() => document.querySelector('.ui-dlg-ok')); o.dlg = !!document.querySelector('.ui-dlg-ok'); if (o.dlg) document.querySelector('.ui-dlg-ok').click();
      await wait(() => mtTrendAll().length === 5); o.del = mtTrendAll().length;
      return o;
    });
    t.ok(Z.n === 6 && Z.st.flag && Z.st.last === 15 && Z.flag && Z.cv === Z.ncv && Z.cv >= 8 && Z.sq && Z.rows === 6, `엔진 추세 — 비행 6 · TOT 차 마지막 ${Z.st.last}°C(앞 ${Z.st.m.toFixed(1)} ± ${Z.st.sd.toFixed(2)}) ⚠ 2σ 밖 · 그래프 ${Z.cv}(항목 수만큼) · 시동 · 정지 품질 표`);
    t.ok(/\.json$/.test(Z.file) && Z.kind === 'mt-trend' && Z.list === 6 && Z.ask && Z.cleared === 0 && Z.imp === 6 && Z.after === 6 && Z.bad === -1 && Z.del1 === 6 && Z.dlg && Z.del === 5,
      `내보내기(${Z.file}) · 화면에서 지우기(두 번 눌러) · 들여오기 · 하나 지우기(묻는 창에서 🗑) ${JSON.stringify(Z)}`);

    // ── 8 기준 — 바꾸면 이 기기에 남고 다시 분석 · 기본값으로 ──
    const C = await p.evaluate(() => {
      const w = document.getElementById('mt-wrap'); _mt.cur = _mt.F.findIndex(f => f.H.session === 7); w.querySelector('[data-mt="tab:cf"]').click();
      const inp = w.querySelector('input[data-mtcf="tqCont"]'), o = { def: +inp.value, rows: w.querySelectorAll('input[data-mtcf]').length, src: /교범 FLM/.test(w.textContent) && /FADEC/.test(w.textContent) && /교범 값이 아님/.test(w.textContent) };
      inp.value = '60'; inp.dispatchEvent(new Event('change', { bubbles: true }));
      const F = _mt.F.find(f => f.H.session === 7);
      o.cfg = mtCfg().tqCont; o.ev = F.A.ev.filter(e => e.k === 'tqc').length; o.chg = w.querySelector('input[data-mtcf="tqCont"]').classList.contains('mt-chg');
      w.querySelector('[data-mt="cf:reset"]').click(); o.reset = JSON.stringify(mtCfg()); o.ev2 = _mt.F.find(f => f.H.session === 7).A.ev.filter(e => e.k === 'tqc').length;
      o.pip = mtLim().nrHi === PIP_EXC.nr && mtLim().tq5 === TUNE.kuhFlm.mgb.aeo5 && mtLim().tgt1 === FADEC.tgtLim;
      return o;
    });
    t.ok(C.def === 100 && C.rows > 30 && C.src && C.pip, `기준 표 — 엔진 TQ 연속 ${C.def}%(교범 FLM) · 한계는 앱 안 한 곳(PIP · FLM · FADEC)에서 · 항목 ${C.rows}`);
    t.ok(C.cfg === 60 && C.ev >= 2 && C.chg && C.reset === '{}' && C.ev2 === 0, `기준을 60% 로 바꾸면 다시 분석(사건 ${C.ev}) · 기본값으로 되돌림 ${JSON.stringify(C)}`);

    // ── 9 ✕ 처음 화면 — 닫으면 시작 화면 · 다시 열면 읽은 비행이 남아 있다 ──
    await p.click('#mt-wrap [data-mt="x"]');
    const E = await p.evaluate(() => ({ off: document.getElementById('mt-wrap').style.display !== 'flex', locked: window.gateLocked === true }));
    await p.click('#gate-ac .gate-ac-btn[data-ac="aw189"]'); await p.click('#gate-maint'); await until(p, () => document.getElementById('mt-wrap').style.display === 'flex');
    const E2 = await p.evaluate(() => ({ F: _mt.F.length, sel: !!document.querySelector('#mt-wrap select[data-mtsel="f"]'), scripts: document.querySelectorAll('script[src*="80-maint.js"]:not([type])').length }));
    t.ok(E.off && E.locked && E2.F >= 4 && E2.sel && E2.scripts === 1, `✕ 처음 화면 → 다시 열면 그대로(비행 ${E2.F} · 파일은 한 번만 읽음) ${JSON.stringify([E, E2])}`);
    t.eq(errs.join(' | '), '', '페이지 오류 없음');
  } finally { await p.close(); }
}
