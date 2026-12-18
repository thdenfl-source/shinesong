// 🔧 HUMS 분석 20가지 — 🏥 기체 건강 · 🔬 계통 분석 · 🌀 로터 · 구동계(KUH-1CG 앱에서 가져온 것)
//   계통 카드 · 호기 × 계통 지도 · 이상 달력 · 평소와 다른 비행 · 🔧 정비 기록(mtMx · 정비 앞뒤 견줌) · 갈래마다 그림 · 구동계 지도 · 진단 길잡이 · HUMS 를 열면 계통 요약(s.ana).
//   실제 HUMS 자료는 쓰지 않는다 — tests/lib/app-hooks.js humsFakeMake · anaFakeSums(지어낸 값).
export const name = '정비 HUMS 분석 20가지';

const ready = p => p.waitForFunction(() => typeof S === 'object' && S !== null && !!document.getElementById('gate-maint'), null, { timeout: 45000, polling: 100 });
const until = (p, f, arg, ms = 15000) => p.waitForFunction(f, arg, { timeout: ms, polling: 50 }).then(() => true).catch(() => false);

export async function run(page, t) {
  const url = page.url();
  const ctx = await page.context().browser().newContext({ viewport: { width: 1400, height: 900 } });   // 새 저장소
  const errs = [];
  try {
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { if (window.top !== window) return; try { sessionStorage.setItem('vfrUnlocked', '1'); sessionStorage.setItem('vfrChooseAgain', '1'); } catch (e) { /* 그만 */ } });
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await ready(p);
    await p.click('#gate-ac .gate-ac-btn[data-ac="aw189"]'); await p.click('#gate-maint');
    await until(p, () => { const w = document.getElementById('mt-wrap'); return typeof mtHlHtml === 'function' && typeof mtStoreList === 'function' && !!w && w.style.display === 'flex'; }, null, 30000);
    await p.evaluate(async () => { await mtTrendInit(); await mtStoreInit(); });

    // ── 1 HUMS 를 열면 비행 요약에 계통 요약(s.ana) ──
    const s = await p.evaluate(async () => { const f = humsFakeMake(); await _mtLoad([new File([f.u8], 'MFLIT.HSD'), new File([f.ident], 'IDENT.HSD')]);
      const a = mtTrendAll()[0].ana || {}; return { keys: Object.keys(a).sort().join(), sx: !!a.sx, pw: !!a.pw, us: !!(a.us && a.us.tq) }; });
    t.ok(s.sx && s.pw && s.us, `HUMS 를 열면 계통 요약 s.ana — ${s.keys}`);

    // ── 2 🏥 기체 건강 — 카드 · 지도 · 달력 · 이상 점수 · 자세히 ──
    const h = await p.evaluate(async () => {
      const t = mtTl() + ' A', raf = () => new Promise(r => requestAnimationFrame(r)), q = s => document.querySelectorAll('#mt-body ' + s);
      mtTrendPutAll(anaFakeSums({ ...mtTrendAll()[0], tail: t }));
      _mt.trTail = t; _mt.tab = 'hl'; _mtRender(); await raf();
      const out = { cards: q('.hl-c').length, e1: (document.querySelector('#mt-body [data-mt="hl:sys:e1"] em') || {}).textContent || '', cal: q('.hl-cal button').length, map: q('.hl-map td.hl-cell').length, an: q('#mt-hl-an').length };
      document.querySelector('#mt-body [data-mt="hl:sys:e1"]').click(); await raf();
      out.det = q('canvas[id^="mt-hl-m"]').length;
      // 🚁 입체 기체 — 고른 계통의 부위 · 센서(점을 누르면 판정 · 근거 · 보기 단추)
      const c3 = document.getElementById('mt-3d-hl'); out.c3 = !!c3 && c3.width > 100; out.s3 = q('.m3-list button').length;
      document.querySelector('#mt-body .m3-list button').click(); await raf(); out.i3 = (document.getElementById('mt-3d-info-hl') || {}).textContent || '';
      document.querySelector('#mt-body [data-mt="hl:v3:top"]').click(); await raf(); out.v3 = !!document.getElementById('mt-3d-hl');
      mtHlPick('dt'); await raf(); out.dt3 = q('.m3-list button').length;
      mtHlPick('fu'); await raf(); out.fu3 = [...q('.m3-list span')].map(e => e.textContent).filter(t => /^(FWD|FT1|FT2|AFT|F5) 셀|EXT AUX/.test(t)).length;
      mtHlPick('oil'); await raf(); const ob = [...q('.m3-list button')]; out.oil3 = ob.length; (ob.find(b => /MAIN P/.test(b.textContent)) || {}).click?.(); await raf(); out.oilI = (document.getElementById('mt-3d-info-hl') || {}).textContent || ''; mtHlPick('e1'); await raf();
      out.hyB = !!q('[data-mt="hl:v3:sys-hy"]').length; mtHlPick('hy'); await raf(); const hb = [...q('.m3-list button')]; out.hy3 = hb.length; out.hyT = [...q('.mt-card h3')].some(h => /유압 부위/.test(h.textContent)); (hb.find(b => /1 HYD PUMP/.test(b.textContent)) || {}).click?.(); await raf(); out.hyI = (document.getElementById('mt-3d-info-hl') || {}).textContent || ''; mtHlPick('e1'); await raf();
      out.elB = !!q('[data-mt="hl:v3:sys-el"]').length; mtHlPick('el'); await raf(); const eb = [...q('.m3-list button')]; out.el3 = eb.length; out.elT = [...q('.mt-card h3')].some(h => /전기 부위/.test(h.textContent)); (eb.find(b => /1 GEN/.test(b.textContent)) || {}).click?.(); await raf(); out.elI = (document.getElementById('mt-3d-info-hl') || {}).textContent || ''; mtHlPick('e1'); await raf();
      mtHlPick('fu'); await raf(); out.fuL = [...q('.mt-note')].some(e => /교차공급\(X-FEED\)/.test(e.textContent)); ([...q('.m3-list button')].find(b => /1 F\/L PRES/.test(b.textContent)) || {}).click?.(); await raf(); out.fuI = (document.getElementById('mt-3d-info-hl') || {}).textContent || ''; mtHlPick('e1'); await raf();
      out.ecB = !!q('[data-mt="hl:v3:sys-ec"]').length; mtHlPick('ec'); await raf(); const cb = [...q('.m3-list button')]; out.ec3 = cb.length; out.ecT = [...q('.mt-card h3')].some(h => /공조 부위/.test(h.textContent)); (cb.find(b => /냉방 압축기/.test(b.textContent)) || {}).click?.(); await raf(); out.ecI = (document.getElementById('mt-3d-info-hl') || {}).textContent || ''; mtHlPick('e1'); await raf();
      out.aiB = !!q('[data-mt="hl:v3:sys-ai"]').length; mtHlPick('ai'); await raf(); const ib = [...q('.m3-list button')]; out.ai3 = ib.length; out.aiT = [...q('.mt-card h3')].some(h => /방빙 부위/.test(h.textContent)); (ib.find(b => /NO1/.test(b.textContent)) || {}).click?.(); await raf(); out.aiI = (document.getElementById('mt-3d-info-hl') || {}).textContent || ''; mtHlPick('e1'); await raf();
      return out;
    });
    t.ok(h.cards === 10 && /주의|초과|관찰/.test(h.e1) && h.cal > 0 && h.map >= 10 && h.an === 1 && h.det >= 4, `🏥 기체 건강 — 계통 카드 10 · 1번 엔진 '${h.e1}' · 달력 · 호기 × 계통 · 이상 점수 · 자세히 그림 ${h.det}`);

    t.ok(h.c3 && h.s3 >= 5 && /1번/.test(h.i3) && h.v3 && h.dt3 >= 17 && h.fu3 === 7 && h.oil3 >= 10 && /50 psi/.test(h.oilI) && h.hyB && h.hyT && h.hy3 >= 8 && /2,200 psi/.test(h.hyI) && h.elB && h.elT && h.el3 >= 8 && /108 ~ 118 V/.test(h.elI) && h.fuL && /5 ± 0.5 psi/.test(h.fuI) && h.ecB && h.ecT && h.ec3 >= 7 && /2\.0 bar/.test(h.ecI) && h.aiB && h.aiT && h.ai3 >= 8 && /NG 87 %/.test(h.aiI), `🚁 입체 기체 — 1번 엔진 센서 ${h.s3} · 구동계 ${h.dt3} · 연료 셀 · 보조탱크 ${h.fu3} · 오일 ${h.oil3} '${h.oilI.slice(0, 50)}' · 유압 ${h.hy3} '${h.hyI.slice(0, 50)}' · 전기 ${h.el3} '${h.elI.slice(0, 40)}' · 연료 배관 '${h.fuI.slice(0, 40)}' · 공조 ${h.ec3} '${h.ecI.slice(0, 40)}' · 방빙 ${h.ai3} '${h.aiI.slice(0, 40)}' · 고른 센서 '${h.i3.slice(0, 60)}'`);

    // ── 3 🔧 정비 기록 — mtMx 에 저장 · 정비 앞뒤 견줌 · 엔진 추세 그림에도 ──
    const m = await p.evaluate(async () => {
      const t = mtTl() + ' A', raf = () => new Promise(r => requestAnimationFrame(r)), q = s => document.querySelectorAll('#mt-body ' + s), w = document.getElementById('mt-wrap');
      const tt = mtTrendAll().filter(s => s.tail === t), at = tt[tt.length - 6].t0 - 3600e3;
      w.querySelector('[data-mtxin="t"]').value = new Date(at - new Date(at).getTimezoneOffset() * 60e3).toISOString().slice(0, 16);
      w.querySelector('[data-mtxin="sys"]').value = 'e1'; w.querySelector('[data-mtxin="txt"]').value = '1번 엔진 압축기 세척';
      w.querySelector('[data-mt="hl:mxadd"]').click(); await raf();
      return { n: mxLog().filter(e => e.tail === t).length, ls: !!localStorage.getItem('mtMx'), ba: [...q('.mt-card')].find(e => /정비 기록 · 정비 앞뒤/.test(e.textContent))?.querySelector('table')?.textContent || '' };
    });
    t.ok(m.n === 1 && m.ls && /세척/.test(m.ba) && /→/.test(m.ba), `🔧 정비 기록 — mtMx 에 저장 · 정비 앞뒤 견줌 ${m.ba.slice(0, 100)}`);

    // ── 4 🔬 계통 분석 · 🌀 로터 · 구동계 — 갈래마다 그림 · 지도 · 진단 길잡이 ──
    const r = await p.evaluate(async () => {
      const raf = () => new Promise(r => requestAnimationFrame(r)), q = s => document.querySelectorAll('#mt-body ' + s), out = {};
      for (const s of ['eng', 'oil', 'use', 'sen', 'af']) { _mt.tab = 'an'; mtAnClick('sec:' + s); await raf(); out['an_' + s] = q('canvas[id^="mt-an-"]').length; }
      for (const s of ['pol', 'bl', 'map', 'gm', 'cd', 'dx']) { _mt.tab = 'ra'; mtRaClick('sec:' + s); await raf(); out['ra_' + s] = q('.mt-card').length; }
      out.dx = [...q('.ra-dx b')].map(e => e.textContent).join(' | ');
      mtRaClick('sec:pol'); await raf(); out.pol = (document.querySelector('#mt-body .mt-card h3') || {}).textContent || '';
      mtRaClick('sec:map'); await raf(); out.loc = q('.ra-map g.lc').length;
      return out;
    });
    t.ok(r.an_eng >= 10 && r.an_oil >= 6 && r.an_use >= 3 && r.an_sen === 5 && r.an_af === 6, `🔬 계통 분석 — 갈래마다 그림 ${JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k]) => k.startsWith('an_'))))}`);
    t.ok(r.ra_pol >= 2 && r.ra_bl >= 1 && r.ra_gm >= 1 && r.ra_cd >= 3 && r.loc === 11 && /30비행/.test(r.pol) && /엔진 성능|행어/.test(r.dx), `🌀 로터 · 구동계 — 극좌표 '${r.pol}' · 구동계 지도 ${r.loc}곳 · 진단 '${r.dx}'`);
    t.ok(!errs.length, `페이지 오류 없음 ${errs.join(' | ')}`);
  } finally { await ctx.close(); }
}
