// 🔧 HUMS 분석 묶음 B — 🔥 엔진 성능(OAT 보정 TOT · NG 마진 · 1번 · 2번 견줌 · 오일) · ⛽ PERF 연료 모델 대비 · 📈 추세 예측 · 🎯 RTB 조정 도우미
//   (js/80f-maint-eng.js · js/80d-maint-vib.js) · HUMS 새 칸(T1 · P0 · 전파 고도 · 오일 · 연료량 — js/28b-hums.js).
//   실제 HUMS 자료는 쓰지 않는다 — tests/lib/app-hooks.js humsFakeMake · humsVibFake(지어낸 둥근 숫자).
export const name = 'HUMS 엔진 성능 · 예측 · RTB';

const ready = p => p.waitForFunction(() => typeof S === 'object' && S !== null && !!document.getElementById('gate-maint'), null, { timeout: 45000, polling: 100 });
const until = (p, f, arg, ms = 15000) => p.waitForFunction(f, arg, { timeout: ms, polling: 50 }).then(() => true).catch(() => false);
const tab = (p, k) => p.evaluate(k => { document.querySelector(`#mt-wrap [data-mt="tab:${k}"]`).click(); }, k);
const ink = (p, id) => p.evaluate(id => { const c = document.getElementById(id); if (!c || !c.width) return 0; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 16) if (d[i] + d[i + 1] + d[i + 2] > 200) n++; return n; }, id);
const rtb = (p, k, v) => p.evaluate(([k, v]) => { const e = document.querySelector(`#mt-body [data-mtrtb="${k}"]`); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, [k, v]);

export async function run(page, t) {
  const url = page.url();
  const p = await page.context().browser().newPage({ viewport: { width: 1280, height: 860 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  try {
    await p.addInitScript(() => { if (window.top !== window) return; try { sessionStorage.setItem('vfrUnlocked', '1'); sessionStorage.setItem('vfrChooseAgain', '1'); ['mtTrend', 'mtCfg', 'mtHours', 'mtFont', 'mtRtb'].forEach(k => localStorage.removeItem(k)); } catch (e) { /* 그만 */ } });
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await ready(p);
    await p.click('#gate-maint');
    t.ok(await until(p, () => { const w = document.getElementById('mt-wrap'); return typeof mtEngHtml === 'function' && typeof mtRtbSet === 'function' && !!w && w.style.display === 'flex'; }, null, 30000), '🔧 HUMS 분석이 뜬다(엔진 성능 파일까지)');
    // 순항(i 60~160) 토크를 45 → 65% 로 천천히 올린다(OAT 보정 직선을 맞출 만큼 퍼지게) · oilUp: 2번 엔진 오일 압력을 그만큼 높게
    await p.evaluate(() => {
      _mtRec.dir = mtFakeDir(); _mtRec.perm = 'granted';
      window.__epMod = (oilUp = 0) => (i, E) => {
        if (i >= 60 && i < 160) { const T = 45 + (i - 60) * 0.2; E.forEach(e => { if (!(e.tq > 0)) return; const d = T - e.tq; e.tq = T; e.ng += 0.35 * d; e.tgt += 4 * d; e.ff += 7 * d; }); }
        if (oilUp && E[1].op > 0) E[1].op += oilUp;
      };
    });

    // ── 1 HUMS 새 칸 — T1(외기 15°C − 2°C/1000ft) · 정압 P0(표준 대기) · 전파 고도 · 오일 압력 · 온도 · 연료량 ──
    await p.evaluate(async () => { const f = humsFakeMake({ ses: 7, tgtOff: [0, 50], mod: __epMod(20) }); await _mtLoad([new File([f.u8], 'MFLIT.HSD'), new File([f.ident], 'IDENT.HSD')]); });
    const a = await p.evaluate(() => {
      const P = _mtF().H.pts, hi = P.reduce((m, q) => ((q.x.ralt || 0) > (m.x.ralt || 0) ? q : m), P[0]).x, Q = P.filter(q => Number.isFinite(q.x.fq));
      return { t11: hi.t11, t12: hi.t12, p0: hi.p0, ralt: hi.ralt, op1: hi.op1, op2: hi.op2, ot1: hi.ot1, fq0: Q[0].x.fq, fq1: Q[Q.length - 1].x.fq, lanes: _mtTsLanes(_mtF()).map(l => l.k), all: MT_LANES.length };
    });
    const p500 = 14.696 * (1 - 6.8756e-6 * 500) ** 5.2559;
    t.ok(Math.abs(a.t11 - 14) < 0.05 && Math.abs(a.t12 - 14) < 0.05 && Math.abs(a.p0 - p500) < 0.005 && a.ralt === 500 && Math.abs(a.op1 - 60) < 0.05 && Math.abs(a.op2 - 80) < 0.05 && a.ot1 > 40 && a.ot1 <= 70,
      `HUMS 새 칸 — 500ft 에서 T1 ${a.t11} · ${a.t12}°C · P0 ${a.p0.toFixed(3)}psia · 전파 고도 ${a.ralt}ft · 오일 ${a.op1} · ${a.op2}psi · ${a.ot1}°C`);
    t.ok(a.fq0 === 2000 && a.fq1 < a.fq0 - 30 && a.lanes.length === a.all && ['oat', 'oilp', 'oilt', 'fq', 'ralt'].every(k => a.lanes.includes(k)),
      `연료량 ${a.fq0} → ${a.fq1}lb · 📈 시계열 줄 ${a.lanes.length}/${a.all}(T1 · 오일 · 연료량 · 전파 고도 줄이 생긴다)`);

    // ── 2 OAT 보정 마진 — 외기 · 기압 고도 · 맞춘 직선 · 기준 토크 60% 에서 읽기(같은 식을 검사가 따로 셈) ──
    const b = await p.evaluate(() => {
      const F = _mtF(), pf = mtPerfOf(F), L = F.A.L, s = mtPerfSum(F, L);
      const th = (pf.oat + 273.15) / 288.15, de = (1 - 6.8756e-6 * pf.pa) ** 5.2559, tq = L.pmTq * de * Math.sqrt(th);
      const want = n => ((300 + 4 * tq + [0, 50][n] + 273.15) / th - 273.15);
      return { oat: pf.oat, pa: pf.pa, n: pf.I.length, lo: pf.e[0].lo, hi: pf.e[0].hi, r2: pf.e[0].fT.r2, ref: L.pmTq, s, want: [want(0), want(1)], tgt1: L.tgt1, ng1: L.ng1,
        ngWant: (68 + 0.35 * tq) / Math.sqrt(th), sum: F.sum.pm, ffr: F.sum.ffr, oil: F.sum.oil };
    });
    const ram = (92 * 0.5144) ** 2 / 2010;
    t.ok(Math.abs(b.oat - (14 - ram)) < 0.3 && Math.abs(b.pa - 500) < 20 && b.n >= 60 && b.lo < 48 && b.hi > 62 && b.r2 > 0.99 && b.ref === 60,
      `외기 ${b.oat.toFixed(2)}°C(T1 − 램 ${ram.toFixed(2)}) · 기압 고도 ${Math.round(b.pa)}ft · 앞으로 난 고른 점 ${b.n} · 보정 토크 ${b.lo.toFixed(1)}~${b.hi.toFixed(1)}% · R² ${b.r2.toFixed(3)}`);
    t.ok(b.s && b.s.ref === 60 && Math.abs(b.s.e[0][0] - b.want[0]) < 3 && Math.abs(b.s.e[1][0] - b.want[1]) < 3 && Math.abs(b.s.e[0][1] - b.ngWant) < 0.3,
      `보정 TOT@60% ${b.s && b.s.e.map(e => e[0])} ≈ 따로 셈 ${b.want.map(Math.round)} · 보정 NG ${b.s && b.s.e[0][1]} ≈ ${b.ngWant.toFixed(2)}`);
    t.ok(JSON.stringify(b.sum) === JSON.stringify(b.s) && b.ffr.every(v => v > 5 && v < 20) && b.ffr[0] === b.ffr[1] && b.oil[0].p === 60 && b.oil[1].p === 80,
      `기록 요약에 마진 · PERF 대비 ${b.ffr}% · 오일 ${JSON.stringify(b.oil)} 이 든다(📉 추세용)`);

    // ── 3 🔥 엔진 성능 탭 — 마진 표 · 약한 엔진 · 산점도 · 1번 · 2번 견줌(TOT 차 −50 주황) · 오일 차 ──
    await tab(p, 'ep');
    const c = await p.evaluate(() => { const w = document.getElementById('mt-body');
      return { txt: w.textContent, cau: [...w.querySelectorAll('td.mt-cau')].map(x => x.textContent.trim()), canvas: !!document.getElementById('mt-ep-sc') }; });
    const mT = b.s.e.map(e => Math.round(b.tgt1 - e[0]));
    t.ok(/외기 · 기압 — 앞으로 날 때/.test(c.txt) && /출력 마진 — OAT 보정 · 기준 토크 60%/.test(c.txt) && c.txt.includes(`${mT[0]}°C`) && /2번 엔진의 TOT 마진이 5\d°C 적습니다/.test(c.txt),
      `🔥 출력 마진 표 — TOT 마진 ${mT.join(' · ')}°C · 2번 엔진이 약하다고 알림`);
    t.ok(c.cau.includes('-50°C') && /두 엔진 오일 압력 가운데값이 20 psi 다릅니다/.test(c.txt) && /⚖ 1번 · 2번 엔진 견줌/.test(c.txt),
      `⚖ 견줌 — TOT 차 −50°C 주황(⚙ 40) · 오일 압력 차 20psi 알림 ${JSON.stringify(c.cau)}`);
    const inkE = await ink(p, 'mt-ep-sc');
    t.ok(c.canvas && inkE > 50, `보정 TOT 산점도를 그린다(${inkE})`);
    // ⚙ 기준 토크를 자료 밖(90%)으로 — 읽지 못함 알림 · 되돌리기
    await p.evaluate(() => { mtCfgSet('pmTq', 90); _mtReanalyze(); document.querySelector('#mt-wrap [data-mt="tab:ep"]').click(); });
    const c2 = await p.evaluate(() => ({ txt: document.getElementById('mt-body').textContent, s: mtPerfSum(_mtF(), mtLim()) }));
    await p.evaluate(() => { mtCfgSet('pmTq', null); _mtReanalyze(); });
    t.ok(/기준 토크 90% 근처 자료가 없어 읽지 못한 엔진/.test(c2.txt) && c2.s.e.every(v => v === null), '⚙ 기준 토크를 자료 밖으로 옮기면 — 읽지 못한 엔진을 알린다');

    // ── 4 ⛽ PERF 연료 모델 대비 — 가짜 연료 흐름 130 + 7 × TQ 대 모델 a + b × TQ · 탱크 연료량 대 연료 흐름 쌓은 값 ──
    await tab(p, 'fu');
    const d = await p.evaluate(() => { const F = _mtF(), o = mtFfOf(F), M = TUNE.kuhHums.ff, w = document.getElementById('mt-body').textContent;
      return { M, tot: o.tot, fq: o.fq, txt: w }; });
    t.ok(/📐 PERF 연료 모델 대비/.test(d.txt) && d.txt.includes(`${d.M.a} + ${d.M.b} × TQ`) && d.tot.act[0] > d.tot.mod[0] && Math.abs(d.tot.act[0] - d.tot.act[1]) < 1e-9,
      `⛽ 연료 탭에 PERF 대비 표 — 실제 ${d.tot.act.map(v => v.toFixed(1))} lb · 모델 ${d.tot.mod.map(v => v.toFixed(1))} lb`);
    t.ok(d.fq && d.fq.a > d.fq.b && Math.abs(d.fq.used - d.fq.ff) / d.fq.ff < 0.15 && /탱크 연료량/.test(d.txt),
      `탱크 연료량 ${d.fq && Math.round(d.fq.used)}lb ≈ 연료 흐름 쌓은 값 ${d.fq && Math.round(d.fq.ff)}lb(계기끼리 맞는지)`);

    // ── 5 📈 추세 예측 — 계산(한계 쪽 · 멀어짐 · 이미 넘음 · 5번 아래) ──
    const e = await p.evaluate(() => {
      const T = [0, 1, 2, 3, 4, 5].map(k => Date.UTC(2026, 10, 1 + k)), r = (v, l, dir) => mtTrendPred(v, T.slice(0, v.length), l, dir);
      const up = r([1, 2, 3, 4, 5], 10, 1), dn = r([10, 8, 6, 4, 2], 0, -1), away = r([5, 4, 3, 2, 1], 10, 1), over = r([8, 9, 10, 11, 12], 10, 1), few = r([1, 2, 3, 4], 10, 1), gap = r([1, NaN, 2, 3, 4, 5], 10, 1);
      return { up, dn, away, over, few, gap, dayUp: (up.day - T[4]) / 864e5, t4: mtPredTxt([1, 2, 3, 4], T, 10, 1, ''), t1: mtPredTxt([1], T, 10, 1, ''), tUp: mtPredTxt([1, 2, 3, 4, 5], T, 10, 1, '°C') };
    });
    t.ok(e.up.ok && Math.abs(e.up.left - 5) < 1e-9 && Math.abs(e.dayUp - 5) < 1e-6 && Math.abs(e.dn.left - 1) < 1e-9 && e.away.away && e.over.over && !e.few.ok && e.few.n === 4 && e.gap.ok && e.gap.n === 5,
      `예측 — 1,2,3,4,5 → 한계 10 까지 ${e.up.left} 비행 · ${e.dayUp} 일 · 작아지는 쪽 ${e.dn.left} · 멀어짐 · 이미 넘음 · 4번은 아직 · 빈 값은 건너뜀`);
    t.ok(/예측은 비행 5번부터\(지금 4번\)/.test(e.t4) && e.t1 === '' && /이대로면 약 5 비행 뒤 한계 10°C · 지금 빈도로 2026-11-10 쯤/.test(e.tUp),
      `예측 글 — "${e.tUp.replace(/<[^>]+>/g, '').trim()}"`);

    // ── 6 📉 엔진 추세 — 비행 여섯(하루 한 번) · 1번 TOT 가 비행마다 +10°C → TOT 마진 예측 · 2번은 멀어짐(그대로) ──
    const f = await p.evaluate(async () => {
      mtTrendClear();
      const parts = [0, 10, 20, 30, 40, 50].map((o, k) => humsFakeMake({ ses: 20 + k, day: [2026, 11, 20 + k], tgtOff: [o, 0], mod: __epMod(), end: k === 5 }).u8);
      const u8 = new Uint8Array(parts.reduce((s, x) => s + x.length, 0)); let at = 0; parts.forEach(x => { u8.set(x, at); at += x.length; });
      await _mtLoad([new File([u8], 'MFLIT.HSD'), new File([humsFakeMake().ident], 'IDENT.HSD')]);
      await mtRecSave(_mt.F.filter(x => x.H.session >= 20));
      const all = mtTrendAll(), L = mtLim(), m = all.map(r => mtPerfTr(r, 0, L)), T = all.map(r => r.t0);
      document.querySelector('#mt-wrap [data-mt="tab:tr"]').click();
      const card = k => { const c = document.getElementById('mt-tr-' + k); return c ? c.closest('.mt-card').textContent : ''; };
      return { n: all.length, m, pred: mtTrendPred(m.map(x => x[0]), T, 0, -1), T, tgtm: card('tgtm'), ngm: card('ngm'), oat: card('oat'), ffr: card('ffr'), oilp: card('oilp'),
        head: [...document.querySelectorAll('#mt-body table th')].map(x => x.textContent) };
    });
    const dm = f.m.slice(1).map((x, k) => f.m[k][0] - x[0]);
    t.ok(f.n === 6 && dm.every(v => Math.abs(v - 10) <= 1) && f.m.every(x => x[1] === f.m[0][1]),
      `저장한 여섯 비행의 TOT 마진 — 1번 ${f.m.map(x => x[0])} · 2번 ${f.m[0][1]} 그대로`);
    const left = Math.ceil(f.pred.left), dayOk = Math.abs((f.pred.day - f.T[5]) / 864e5 - f.pred.left) < 0.5;
    t.ok(f.pred.ok && left > 30 && left <= 60 && dayOk && new RegExp(`이대로면 약 ${left} 비행 뒤 한계 0°C · 지금 빈도로 \\d{4}-\\d\\d-\\d\\d 쯤`).test(f.tgtm) && /멀어지는 중/.test(f.tgtm),
      `📉 TOT 마진 카드 — 1번 약 ${left} 비행 뒤 한계 · 하루 한 번이니 날짜도 같은 만큼 · 2번 멀어지는 중`);
    t.ok(/멀어지는 중/.test(f.ngm) && /마지막/.test(f.oat) && /마지막/.test(f.ffr) && /마지막/.test(f.oilp) && f.head.includes('외기') && f.head.includes('TOT 마진 1 · 2'),
      '📉 NG 마진 · 외기 · PERF 대비 · 오일 압력 줄과 저장 표의 외기 · TOT 마진 칸');
    t.ok(await ink(p, 'mt-tr-tgtm') > 50, 'TOT 마진 추세 그림(예측 점선 포함)');

    // ── 7 🎯 RTB 조정 도우미 — 주로터 1R VERT 0.05 ∠121°(GND · SLOW) · 무게 계수 0.01 ips/g ∠0° → 4번 +4g · 1번 +3g ──
    await p.evaluate(async () => { const f = humsFakeMake({ ses: 9 }), z = humsVibFake({ ses: 9 });
      await _mtLoad([new File([f.u8], 'MFLIT.HSD'), new File([f.ident], 'IDENT.HSD'), new File([z.rtb], 'RTBACI.HSD'), new File([z.trn], 'TRNACI.HSD'), new File([z.eng], 'ENGACI.HSD')]); });
    await tab(p, 'vb');
    const g0 = await p.evaluate(() => { const S = _mvEval(_mtF()).S, c = document.getElementById('mv-rtb'); return { regs: Object.keys(S.mr), v: S.mr[1].V[0], vp: S.mr[1].Vp, txt: c ? c.textContent : '' }; });
    t.ok(g0.regs.join() === '1,3' && g0.v === 0.05 && g0.vp === 121 && /영향 계수를 넣으면 조정량을 셈합니다/.test(g0.txt), `🎯 카드 — 1R VERT ${g0.v} ∠${g0.vp}° · 계수 없으면 넣으라고 안내`);
    for (const r of [1, 3]) { await rtb(p, `ic|w|${r}|a`, '0.01'); await rtb(p, `ic|w|${r}|p`, '0'); }
    await rtb(p, 'st|w', '1');
    const sol = () => p.evaluate(() => { const R = mvRtbSolve(_mvEval(_mtF()).S, _mvRtbCfg()), w = R.sol && R.sol.find(o => o.j === 'w'), c = document.getElementById('mv-rtb');
      return { parts: w ? w.parts : null, before: R.V.map(z => Math.hypot(...z)), after: (R.after || []).map(z => Math.hypot(...z)), txt: c ? c.textContent : '', ls: JSON.parse(localStorage.getItem('mtRtb') || '{}') }; });
    const g1 = await sol();
    t.ok(JSON.stringify(g1.parts) === '[{"k":4,"u":4},{"k":1,"u":3}]' && g1.after.every(v => v < 0.01) && g1.before.every(v => Math.abs(v - 0.05) < 1e-6)
      && /4번 \+4 g · 1번 \+3 g/.test(g1.txt) && g1.ls.c['w|1'][0] === 0.01 && g1.ls.st.w === 1,
      `무게 조정 — ${JSON.stringify(g1.parts)} · 1R ${g1.before.map(v => v.toFixed(3))} → 예상 ${g1.after.map(v => v.toFixed(4))} ips · 이 기기에 저장`);
    t.ok(await ink(p, 'mt-rtb') > 50, '1R 극좌표 그림(지금 · 조정 뒤 예상)');
    await rtb(p, 'nb', '3');
    const g2 = await sol();
    await rtb(p, 'nb', '4');
    await p.selectOption('#mt-body select[data-mtrtb="dir"]', '-1');
    const g3 = await sol();
    t.ok(JSON.stringify(g2.parts.map(o => o.k)) === '[3,1]' && JSON.stringify(g3.parts.map(o => o.k)) === '[2,1]' && g3.after.every(v => v < 0.01),
      `블레이드 셋이면 3번 · 1번 / 넷 · 차례 반대면 2번 · 1번에 나눈다 ${JSON.stringify([g2.parts, g3.parts])}`);
    const g4 = await p.evaluate(() => { const keep = localStorage.getItem('mtRtb'); mtRtbSet('ic|w|1|a', 'abc'); return { msg: document.getElementById('mt-msg').textContent, same: localStorage.getItem('mtRtb') === keep }; });
    t.ok(/숫자를 적습니다/.test(g4.msg) && g4.same, '숫자가 아니면 알리고 그대로');
    await rtb(p, 'ic|w|1|a', ''); await rtb(p, 'ic|w|1|p', ''); await rtb(p, 'ic|w|3|a', ''); await rtb(p, 'ic|w|3|p', '');
    const g5 = await sol();
    t.ok(g5.parts === null && !g5.ls.c['w|1'] && /영향 계수를 넣으면/.test(g5.txt), '계수를 지우면 셈도 지운다');

    t.eq(errs.length, 0, `페이지 오류 없음 ${errs.slice(0, 3).join(' | ')}`);
  } finally { await p.close(); }
}
