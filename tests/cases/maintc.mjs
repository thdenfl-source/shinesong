// 🔧 HUMS 분석 묶음 C — 🛟 자동회전 · 한 엔진 훈련 · 해상 제자리 · 호이스트 · 바람 추정 · 🎓 평가 채점표 · 조종사별 기록 · 🎬 그 순간 강평에서
//   (js/80g-maint-train.js · 강평 연결 js/28b-hums.js humsDbfQueue · js/28-debrief.js).
//   실제 HUMS 자료는 쓰지 않는다 — tests/lib/app-hooks.js humsFakeMake(지어낸 둥근 숫자) · 조종사 이름도 지어낸 것.
export const name = 'HUMS 훈련 · 평가 · 강평 연결';

const ready = p => p.waitForFunction(() => typeof S === 'object' && S !== null && !!document.getElementById('gate-maint'), null, { timeout: 45000, polling: 100 });
const until = (p, f, arg, ms = 15000) => p.waitForFunction(f, arg, { timeout: ms, polling: 50 }).then(() => true).catch(() => false);
const tab = (p, k) => p.evaluate(k => { document.querySelector(`#mt-wrap [data-mt="tab:${k}"]`).click(); }, k);
const ink = (p, id) => p.evaluate(id => { const c = document.getElementById(id); if (!c || !c.width) return 0; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 16) if (d[i] + d[i + 1] + d[i + 2] > 200) n++; return n; }, id);
const ev = (p, k, v) => p.evaluate(([k, v]) => { const e = document.querySelector(`#mt-body [data-mtev="${k}"]`); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, [k, v]);

export async function run(page, t) {
  const url = page.url();
  const p = await page.context().browser().newPage({ viewport: { width: 1280, height: 860 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  try {
    await p.addInitScript(() => { if (window.top !== window) return; try { sessionStorage.setItem('vfrUnlocked', '1'); sessionStorage.setItem('vfrChooseAgain', '1'); sessionStorage.removeItem('humsDbfAt'); ['mtTrend', 'mtCfg', 'mtHours', 'mtFont', 'mtEval'].forEach(k => localStorage.removeItem(k)); } catch (e) { /* 그만 */ } });
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await ready(p);
    await p.click('#gate-maint');
    t.ok(await until(p, () => { const w = document.getElementById('mt-wrap'); return typeof mtTnHtml === 'function' && typeof mtEvHtml === 'function' && !!w && w.style.display === 'flex'; }, null, 30000), '🔧 HUMS 분석이 뜬다(훈련 · 평가 파일까지)');
    // 순항(i 60~160) 안에 — 한 엔진 훈련(i 64~78: 2번 엔진 TQ 2 · 1번 100 · NR 70 초에 86 · 고도 300 → 230) ·
    //   선회(i 100~128: 기수 10°/초 · TAS 92 · 바람 270°에서 20kt → 대지속도 = 공기 + (20, 0)) ·
    //   자동회전(i 135~149: 두 엔진 TQ 3 · NR 102(처음 2초 93) · 강하 1500fpm · IAS 75 · 높이 1200 → 850) · 회복(i 150~155: TQ 70) ·
    //   제자리(i 20~60) 전파 고도 100 ± 4ft 흔들림
    await p.evaluate(() => {
      _mtRec.dir = mtFakeDir(); _mtRec.perm = 'granted';
      window.__cMod = (i, E, p) => {
        if (i >= 20 && i < 60) p.ralt = 100 + (i % 4 < 2 ? 4 : -4);
        if (i >= 64 && i <= 78) { E[1].tq = 2; E[0].tq = 100; p.alt = 300 - (i - 64) * 5; p.vs = -300; p.nr = i === 70 ? 86 : 100; p.ralt = p.alt; }
        if (i >= 100 && i <= 128) { const h = (i - 100) * 10 * Math.PI / 180; p.vE = 92 * Math.sin(h) + 20; p.vN = 92 * Math.cos(h); p.gs = Math.hypot(p.vE, p.vN); p.ias = 92; p.bnk = 25; }
        if (i >= 135 && i <= 149) { E.forEach(e => { e.tq = 3; }); p.nr = i < 137 ? 93 : 102; p.vs = -1500; p.ias = 75; p.gs = 75; p.alt = 1200 - (i - 135) * 25; p.ralt = p.alt; }
        if (i >= 150 && i <= 155) { E.forEach(e => { e.tq = 70; }); p.vs = 0; p.ias = 75; p.gs = 75; p.alt = 850; p.ralt = 850; }
      };
    });
    await p.evaluate(async () => { const f = humsFakeMake({ ses: 7, mod: __cMod }); await _mtLoad([new File([f.u8], 'MFLIT.HSD'), new File([f.ident], 'IDENT.HSD')]); });

    // ── 1 자동회전 · 한 엔진 훈련 — 구간 · 값 · 점수(검사가 따로 셈) ──
    const a = await p.evaluate(() => {
      const F = _mtF(), T = mtTnOf(F), L = F.A.L, au = T.au[0], oe = T.oe[0];
      return { nAu: T.au.length, nOe: T.oe.length, L: { atNrLo: L.atNrLo, atNrHi: L.atNrHi, otAlt: L.otAlt, nrLo: L.nrLo, nrLoR: L.nrLoR, oeiCont: L.oeiCont, oei25: L.oei25 },
        au: au && { a: au.a, b: au.b, ra: au.ra, h0: au.h0, h1: au.h1, nrMin: au.nrMin, nrMax: au.nrMax, nrIn: au.nrIn, iasIn: au.iasIn, maxRod: au.maxRod, recTq: au.recTq, td: au.td, score: au.score },
        oe: oe && { a: oe.a, b: oe.b, n: oe.n, liveMax: oe.liveMax, nrMin: oe.nrMin, lost: oe.lost, score: oe.score, pen: oe.pen }, sum: F.sum.tr };
    });
    const nrIn = 13 / 15, auWant = Math.round(100 - 40 * (1 - nrIn));
    t.ok(a.nAu === 1 && a.au.a === 135 && a.au.b === 149 && a.au.ra && a.au.h0 === 1200 && a.au.h1 === 850 && a.au.nrMin === 93 && a.au.nrMax === 102 && Math.abs(a.au.nrIn - nrIn) < 1e-6,
      `자동회전 한 번 — i ${a.au && a.au.a}~${a.au && a.au.b} · RA 높이 ${a.au && a.au.h0} → ${a.au && a.au.h1}ft · NR ${a.au && a.au.nrMin}~${a.au && a.au.nrMax}% · 띠(${a.L.atNrLo}~${a.L.atNrHi}) 안 ${a.au && (a.au.nrIn * 100).toFixed(1)}%`);
    t.ok(a.au.iasIn === 1 && a.au.maxRod === 1500 && a.au.recTq === 70 && !a.au.td && a.au.score === auWant,
      `자동회전 점수 ${a.au.score} = 100 − 40 × (1 − 13/15) = ${auWant} · IAS 목표 안 ${a.au.iasIn * 100}% · 최대 강하율 ${a.au.maxRod} · 회복 TQ ${a.au.recTq}%`);
    const oeWant = 100 - (a.oe.liveMax > a.L.oei25 ? 30 : a.oe.liveMax > a.L.oeiCont ? 10 : 0) - (86 < a.L.nrLoR ? 30 : 86 < a.L.nrLo ? 15 : 0);
    t.ok(a.nOe === 1 && a.oe.a === 64 && a.oe.b === 78 && a.oe.n === 2 && a.oe.liveMax === 100 && a.oe.nrMin === 86 && a.oe.lost === 70 && a.oe.score === oeWant,
      `한 엔진 훈련 한 번 — i ${a.oe.a}~${a.oe.b} · 쉰 엔진 ${a.oe.n}번 · 일한 엔진 TQ ${a.oe.liveMax}% · NR 최저 ${a.oe.nrMin}%(띠 ${a.L.nrLo}) · 고도 잃음 ${a.oe.lost}ft · 점수 ${a.oe.score}(따로 셈 ${oeWant})`);
    t.ok(a.sum && a.sum.au === a.au.score && a.sum.oe === a.oe.score && a.sum.nAu === 1 && a.sum.nOe === 1, `비행 요약(📉 · 조종사 기록용)에 훈련 점수 ${JSON.stringify(a.sum)}`);

    // ── 2 바람 추정 · 해상 제자리 · 호이스트(⚙ 호이스트 시간 20초로) ──
    const b = await p.evaluate(() => {
      const F = _mtF(), T = mtTnOf(F), w = T.wind[0], s = T.sea[0];
      mtCfgSet('hoDur', 20); _mtReanalyze(); const s2 = mtTnOf(_mtF()).sea[0];
      return { nW: T.wind.length, w: w && { from: w.from, kt: w.kt, tas: w.tas, rms: w.rms, turn: w.turn, a: w.a, b: w.b }, s: s && { ra: s.ra, raSd: s.raSd, elev: s.elev, sea: s.sea, hoist: s.hoist, n: s.n, wind: !!s.wind },
        s2: { hoist: s2.hoist, score: s2.score, pen: s2.pen }, L: mtLim() };
    });
    t.ok(b.nW === 1 && Math.abs(b.w.from - 270) < 3 && Math.abs(b.w.kt - 20) < 1.5 && Math.abs(b.w.tas - 92) < 1.5 && b.w.rms < 1 && b.w.turn >= 200,
      `바람 추정 — 선회(i ${b.w && b.w.a}~${b.w && b.w.b} · ${b.w && Math.round(b.w.turn)}°)의 대지속도 원에서 ${b.w && b.w.from.toFixed(1)}° / ${b.w && b.w.kt.toFixed(1)}kt(넣은 값 270° / 20kt) · TAS ${b.w && b.w.tas.toFixed(1)} · RMS ${b.w && b.w.rms.toFixed(2)}`);
    const sd = b.s.raSd, hoWant = Math.round(100 - Math.min(50, Math.max(0, sd - b.L.hoSd) * 10));
    t.ok(b.s.n >= 10 && Math.abs(b.s.ra - 100) < 1 && sd > 3.5 && sd < 4.5 && Math.abs(b.s.elev) <= 4 && b.s.sea && !b.s.hoist && b.s.wind,
      `해상 제자리 — 전파 고도 ${b.s.ra.toFixed(1)}ft(σ ${sd.toFixed(2)}) · 수면 높이 ${b.s.elev}ft(GPS 100 − RA 100 ± 4) → 수면 · 바람은 가까운 선회에서 · 호이스트 후보 아님(제자리 40초 < 기본 60초)`);
    t.ok(b.s2.hoist && b.s2.score === hoWant && b.s2.pen.ra > 0, `⚙ 호이스트 시간 20초 → 후보 · 점수 ${b.s2.score}(전파 고도 σ 감점 ${b.s2.pen.ra.toFixed(1)} · 따로 셈 ${hoWant})`);
    await p.evaluate(() => { mtCfgSet('hoDur', null); _mtReanalyze(); });

    // ── 3 🛟 탭 — 표 · 바람 그림 · 📈 로 시계열 ──
    await tab(p, 'tn');
    const c = await p.evaluate(() => { const w = document.getElementById('mt-body'), txt = w.textContent;
      return { txt, rows: w.querySelectorAll('tr').length, dbf: w.querySelectorAll('[data-mt^="dbf:"]').length, go: w.querySelectorAll('[data-mt^="tn:au:"], [data-mt^="tn:oe:"]').length }; });
    t.ok(/자동회전 1번/.test(c.txt) && /한 엔진 훈련 1번/.test(c.txt) && /바람 추정 1번/.test(c.txt) && /270°T \/ 20kt/.test(c.txt) && /수면/.test(c.txt) && c.dbf >= 3 && c.go === 2,
      `🛟 훈련 · 해상 탭 — 자동회전 · 한 엔진 · 해상 제자리 · 바람 표 · 🎬 ${c.dbf} · 📈 ${c.go}`);
    t.ok(await ink(p, 'mt-wd') > 30, '바람 그림 — 대지속도 점 · 맞춘 원 · 바람 화살');
    const g = await p.evaluate(() => { document.querySelector('#mt-body [data-mt="tn:au:0"]').click(); const F = _mtF(); return { tab: _mt.tab, ct: (_mt.ct - F.H.pts[0].t) / 1000 }; });
    t.ok(g.tab === 'ts' && Math.abs(g.ct - 135) < 1.5, `📈 — 자동회전 시작(${g.ct}초)에 시계열 커서`);

    // ── 4 🎓 평가 채점표 — 자동 판정 · 이름 · 평가관 판정 · 종합 · 인쇄 ──
    await tab(p, 'ev');
    await ev(p, 'pic', '조종사 가'); await ev(p, 'sic', '조종사 나'); await ev(p, 'ev', '평가관 다');
    const d = await p.evaluate(() => {
      const F = _mtF(), R = mtEvalRes(F), rec = mtEvalAll()[F.id], w = document.getElementById('mt-body');
      return { items: R.items.map(x => `${x.k}:${x.auto}`), nU: R.nU, res: R.res, rec: rec && { pic: rec.pic, sic: rec.sic, ev: rec.ev, res: rec.res }, U: R.items.filter(x => x.auto === 'U').map(x => x.k),
        sel: w.querySelectorAll('select[data-mtev^="ov:"]').length, resTxt: document.getElementById('ev-res').textContent, dl: document.querySelectorAll('#mt-pl-dl option').length };
    });
    const want = { hovPos: 'S', hovAlt: 'S', hovTq: 'S', lim: 'S', auto: 'S', oei: 'S' };
    t.ok(Object.entries(want).every(([k, v]) => d.items.includes(`${k}:${v}`)) && d.items.includes('apRod:U') && d.U.length >= 1 && d.res === 'U' && d.sel === d.items.length,
      `자동 판정 — ${d.items.join(' · ')} → 종합 ${d.res}(불만족 ${d.nU})`);
    t.ok(d.rec && d.rec.pic === '조종사 가' && d.rec.sic === '조종사 나' && d.rec.ev === '평가관 다' && d.rec.res === 'U' && /불만족/.test(d.resTxt),
      `이름 · 평가관을 적으면 이 기기에(mtEval) — ${JSON.stringify(d.rec)}`);
    for (const k of d.U) await ev(p, 'ov:' + k, 'S');
    await ev(p, 'note', '지어낸 메모');
    const e = await p.evaluate(() => {
      const F = _mtF(), R = mtEvalRes(F), rec = mtEvalAll()[F.id];
      let url = null; const keep = window.uiOpenExternal; window.uiOpenExternal = u => { url = u; };
      let html = ''; try { document.querySelector('#mt-body [data-mt="evp:print"]').click(); html = mtEvalPrint(F); } finally { window.uiOpenExternal = keep; }
      return { res: R.res, nS: R.nS, ov: rec.ov, note: rec.note, recRes: rec.res, url: !!url, html: html.length, print: /비행 평가표/.test(html) && /조종사 가/.test(html) && /평가관 다/.test(html) && /지어낸 메모/.test(html) && /\(평가관\)/.test(html),
        noPos: !/34\.\d{3}|128\.\d{3}/.test(html), resTxt: document.getElementById('ev-res').textContent };
    });
    t.ok(e.res === 'S' && e.recRes === 'S' && Object.keys(e.ov).length === d.U.length && e.note === '지어낸 메모' && /만족\(S\)/.test(e.resTxt),
      `평가관이 불만족 ${d.U.length}개를 만족으로 바꾸면 종합 만족 — ${JSON.stringify(e.ov)}`);
    t.ok(e.url && e.print && e.noPos, `🖨 평가표 — 새 창(인쇄 · PDF) · 이름 · 판정 · 메모가 들고 위치는 없다(${e.html}자)`);

    // ── 5 조종사별 기록 — 두 번째 비행(다른 날 · 기장 바꿈) · 표 · 점수 흐름 그림 · 비행 없이도 ──
    await p.evaluate(async () => { const f = humsFakeMake({ ses: 8, day: [2026, 12, 5], mod: __cMod }); await _mtLoad([new File([f.u8], 'MFLIT.HSD'), new File([f.ident], 'IDENT.HSD')]); });
    await tab(p, 'ev');
    await ev(p, 'pic', '조종사 나'); await ev(p, 'sic', '조종사 가'); await ev(p, 'kind', '정기 평가');
    const f = await p.evaluate(() => {
      const w = document.getElementById('mt-body'), rows = mtPilotRows('조종사 가');
      return { names: mtPilots(), rows: rows.map(x => `${x.r.day}:${x.role}:${x.r.res}:${x.s ? x.s.appr : '-'}`), kind: mtEvalAll()[_mtF().id].kind, who: w.querySelector('select[data-mtev="who"]').value, txt: w.textContent };
    });
    t.ok(f.names.join(',') === '조종사 가,조종사 나' && f.rows.length === 2 && /^2026-12-02:기장:S:\d+$/.test(f.rows[0]) && /^2026-12-05:부기장:U:\d+$/.test(f.rows[1]) && f.kind === '정기 평가' && /정기 평가/.test(f.txt),
      `조종사별 — 이름 ${f.names} · ${f.who}: ${f.rows.join(' / ')}`);
    t.ok(await ink(p, 'mt-pl') > 30, '조종사 점수 흐름 그림(접근 · 제자리 · 자동회전 · 한 엔진)');
    await ev(p, 'who', '조종사 나');
    const h = await p.evaluate(() => ({ who: document.querySelector('#mt-body select[data-mtev="who"]').value, rows: mtPilotRows('조종사 나').map(x => x.role) }));
    t.ok(h.who === '조종사 나' && h.rows.join(',') === '부기장,기장', `조종사를 바꿔 본다 — ${h.who}: ${h.rows}`);
    const k = await p.evaluate(() => { const cur = _mt.cur; _mt.cur = -1; _mtBody(); const txt = document.getElementById('mt-body').textContent; _mt.cur = cur; _mtBody(); return txt; });
    t.ok(/조종사별 기록/.test(k) && !/평가 채점표/.test(k), '비행을 고르지 않아도 🎓 탭에 조종사별 기록이 보인다');
    // 지우기 — 두 번 눌러
    const del = await p.evaluate(() => { const id = _mtF().id, b = () => document.querySelector('#mt-body [data-mt="evp:del"]'); b().click(); const one = !!mtEvalAll()[id]; b().click(); return { one, two: !!mtEvalAll()[id], n: Object.keys(mtEvalAll()).length }; });
    t.ok(del.one && !del.two && del.n === 1, `평가 지우기 — 한 번 더 눌러야 지운다(남은 평가 ${del.n})`);

    // ── 6 🎬 그 순간 강평에서 — 사건 줄 · 접근 · 제자리 · 시계열에 단추 · 누르면 강평 저장 목록 · 시작 화면 · 화면을 고르면 그 시각에서 강평 ──
    await tab(p, 'ex');
    const m = await p.evaluate(() => ({ ex: document.querySelectorAll('#mt-body tr[data-mt^="ev:"] [data-mt^="dbf:"]').length, ev: _mtF().A.ev.length }));
    await tab(p, 'q');
    const q = await p.evaluate(() => document.querySelectorAll('#mt-body [data-mt^="dbf:"]').length);
    await tab(p, 'ts');
    const ts = await p.evaluate(() => !!document.querySelector('#mt-body [data-mt="dbf:ct"]'));
    t.ok(m.ex === m.ev && m.ev > 0 && q >= 2 && ts, `🎬 단추 — 사건 ${m.ex}/${m.ev} · 비행 품질 ${q} · 시계열 커서 1`);
    await tab(p, 'tn');
    await p.click('#mt-body [data-mt="dbf:135"]');
    t.ok(await until(p, () => document.getElementById('mt-wrap').style.display !== 'flex' && !!sessionStorage.getItem('humsDbfAt'), null, 15000), '🎬 을 누르면 강평에 올려 두고 시작 화면으로');
    const r = await p.evaluate(() => { const q = JSON.parse(sessionStorage.getItem('humsDbfAt')), L = fdrSavedList(), rec = L.find(x => x.name === q.name), n = document.getElementById('gate-dbf');
      return { q, saved: !!rec, f: rec && rec.f.includes('tq1') && rec.f.includes('tgt2'), n: rec && rec.rows.length, ev: rec && rec.ev.some(e => /🎬/.test(e.txt)), note: n && n.textContent, ac: (document.querySelector('#gate-ac .gate-ac-btn.on') || {}).dataset?.ac, locked: window.gateLocked }; });
    t.ok(r.saved && r.f && r.n >= 190 && r.ev && Math.abs(r.q.at - 135) < 1.5 && r.locked && r.ac === 'aw189' && /강평 준비/.test(r.note || ''),
      `강평 저장 목록에 "${r.q.name}"(${r.n}줄 · 엔진 칸까지 · 🎬 사건) · ${r.q.at}초 · 시작 화면 안내 · 흰수리 골라 둠`);
    await p.click('#gate-mode-pc');
    t.ok(await until(p, () => !sessionStorage.getItem('humsDbfAt') && typeof _dbf === 'object' && _dbf.open && fdr.rows.length > 100, null, 30000), '화면을 고르면 앱이 뜬 뒤 강평이 열린다');
    const s = await p.evaluate(() => ({ cur: _dbf.cur, t: fdr.rows[_dbf.cur].t, loaded: _dbf.loaded, tq1: fdr.rows[_dbf.cur].tq1, eng: fdr.rows.some(r => Number.isFinite(r.ng1)) }));
    t.ok(Math.abs(s.t - 135) < 1.5 && /^HUMS /.test(s.loaded) && s.tq1 === 3 && s.eng, `강평 커서가 그 순간(${s.t}초 · TQ1 ${s.tq1}%) — "${s.loaded}"`);

    t.ok(!errs.length, `페이지 오류 없음 ${errs.slice(0, 3).join(' | ')}`);
  } finally { await p.close(); }
}
