// 🔧 MAINTENANCE — 🌀 진동(js/80d-maint-vib.js): HUMS 진동 파일(RTBACI 로터 · TRNACI 구동계 · ENGACI 엔진)을 읽어
//   주로터 · 꼬리로터 · 꼬리 구동축 행어 · IGB · TGB · 엔진 · 센서 24개의 이 비행 값 · 저장 비행 추세 · 이상 진동(평소보다 튐 · 행어끼리 · ⚙ 한계)을 본다.
//   실제 HUMS 자료는 쓰지 않는다 — tests/lib/app-hooks.js humsFakeMake(가짜 MFLIT) · humsVibFake(가짜 진동 — 둥근 지어낸 숫자).
export const name = '정비 진동';
import fs from 'node:fs';

const ready = p => p.waitForFunction(() => typeof S === 'object' && S !== null && !!document.getElementById('gate-maint'), null, { timeout: 45000, polling: 100 });
const until = (p, f, arg, ms = 15000) => p.waitForFunction(f, arg, { timeout: ms, polling: 50 }).then(() => true).catch(() => false);
// 한 비행 읽기(+ 진동 파일) · 저장 — o: humsFakeMake 설정 · v: humsVibFake 설정(null 이면 진동 파일 없이)
const load = (p, o, v, save = false) => p.evaluate(async ([o, v, save]) => {
  const f = humsFakeMake(o), files = [new File([f.u8], 'MFLIT.HSD'), new File([f.ident], 'IDENT.HSD')];
  if (v) { const z = humsVibFake({ ses: o.ses, ...v }); files.push(new File([z.rtb], 'RTBACI.HSD'), new File([z.trn], 'TRNACI.HSD'), new File([z.eng], 'ENGACI.HSD')); }
  const n = await _mtLoad(files);
  if (save) await mtRecSave([_mtF()]);
  return n;
}, [o, v, save]);
const ink = (p, id) => p.evaluate(id => { const c = document.getElementById(id); if (!c || !c.width) return 0; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 16) if (d[i] + d[i + 1] + d[i + 2] > 200) n++; return n; }, id);
const pngWH = b => b.length > 24 && b.readUInt32BE(0) === 0x89504e47 ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null;

export async function run(page, t) {
  const url = page.url();
  const p = await page.context().browser().newPage({ viewport: { width: 1280, height: 860 }, acceptDownloads: true });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  try {
    await p.addInitScript(() => { if (window.top !== window) return; try { sessionStorage.setItem('vfrUnlocked', '1'); sessionStorage.setItem('vfrChooseAgain', '1'); localStorage.removeItem('mtTrend'); localStorage.removeItem('mtCfg'); } catch (e) { /* 그만 */ } });
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await ready(p);
    await p.click('#gate-ac .gate-ac-btn[data-ac="aw189"]');
    // 파일 하나를 못 읽으면 알리고 열지 않는다 · 다시 누르면 못 읽은 파일만 다시 받아 연다(읽힌 파일을 또 돌리면 맨 위 const 가 겹친다)
    const tag = 'script[data-lazy="maint"][data-probe]';
    const src = await p.evaluate(() => { const g = document.querySelector('script[data-lazy="maint"][src*="80d-maint-vib"]'), s = g.getAttribute('src'); g.dataset.probe = '1'; g.setAttribute('src', 'js/80d-none.js'); return s; });
    await p.click('#gate-maint');
    const bad = await until(p, () => /읽지 못했습니다/.test(document.querySelector('#gate-maint span').textContent), null, 30000);
    const f1 = await p.evaluate(([tag, src]) => { const w = document.getElementById('mt-wrap'), o = { show: typeof mtShow === 'function', vib: typeof mtVibParse === 'function', open: !!w && w.style.display === 'flex' };
      document.querySelector(tag).setAttribute('src', src); return o; }, [tag, src]);
    await p.click('#gate-maint');
    const ok = await until(p, () => { const w = document.getElementById('mt-wrap'); return typeof mtVibParse === 'function' && !!w && w.style.display === 'flex'; }, null, 30000);
    const sub = await p.evaluate(() => document.querySelector('#gate-maint span').textContent);
    t.ok(bad && f1.show && !f1.vib && !f1.open && ok && !/읽지 못/.test(sub),
      `정비 프로그램이 뜬다 — 진동 파일을 못 읽으면 알리고 열지 않음 · 다시 누르면 그 파일만 받아 연다 ${JSON.stringify({ bad, ...f1, ok })}`);
    await p.evaluate(() => { _mtRec.dir = mtFakeDir(); _mtRec.perm = 'granted'; });

    // ── 1 읽기 — 같은 세션의 진동 받기 · 체제마다 요약 · 받은 때의 IAS ──
    await load(p, { ses: 1, day: [2026, 11, 1] }, {});
    const a = await p.evaluate(() => {
      const F = _mtF(), V = F.V, S = F.sum.vib;
      return { n: V.n, mr: V.mr.length, tr: V.tr.length, trn: V.trn.length, eng: V.eng.length, msg: document.getElementById('mt-msg').textContent,
        v4: S.mr[3].V[3], r1: S.mr[1].L[0], tk: S.mr[3].tk, lg: S.mr[3].lg, bh: S.mr[3].bh, t1: S.tr[3].R[0], t4: S.tr[3].X[3], han: S.cp.a[137], igb: S.cp.a[133], sh: S.cp.a[324],
        en: S.en.a[1][0], en2g: S.en.g[2][0], regs: [Object.keys(S.mr), Object.keys(S.tr)], other: mtVibParse({ rtb: humsVibFake({ ses: 1 }).rtb }, 2).n };
    });
    t.ok(a.n === 48 && a.mr === 2 && a.tr === 2 && a.trn === 40 && a.eng === 4 && /🌀 진동 자료 48건/.test(a.msg), `진동 받기 48건(로터 4 · 구동계 40 · 엔진 4) · 알림 "${a.msg}"`);
    t.ok(a.v4 === 0.3 && a.r1 === 0.05 && a.tk === 2.5 && a.lg === 10 && JSON.stringify(a.bh) === '[1,0.2,-1.5,-0.3]' && a.t1 === 0.05 && a.t4 === 0.1,
      `로터 — 주 4R VERT ${a.v4} · 1R ${a.r1} · 트랙 벌어짐 ${a.tk} · 래그 ${a.lg} · 블레이드 ${a.bh} · 꼬리 1T ${a.t1} · 4T ${a.t4}`);
    t.ok(JSON.stringify(a.han) === '[10,1,0.2,0.05,null]' && JSON.stringify(a.igb) === '[16,1,0.2,0.05,15]' && JSON.stringify(a.sh) === '[10,20,0.3]' && a.en === 0.3 && a.en2g === 0.3 && a.other === 0,
      `구동계 · 엔진 — 행어 1 ${a.han} · IGB ${a.igb} · 축 ${a.sh} · 엔진 BB ${a.en} · 다른 세션은 빼고 읽음 ${a.other}`);
    t.ok(JSON.stringify(a.regs) === '[["1","3"],["1","3"]]', `체제 — GND · SLOW ${JSON.stringify(a.regs)}`);

    // ── 2 🌀 진동 탭 — 이상 없음 · 센서 24개 · 꼬리 쪽 · 주로터(받은 때 IAS) · 추세 그림 ──
    await p.click('#mt-wrap [data-mt="tab:vb"]');
    await until(p, () => !!document.getElementById('mt-vb-tr'));
    const b = await p.evaluate(() => {
      const w = document.getElementById('mt-body'), T = w.textContent;
      return { tiles: w.querySelectorAll('.mv-s').length, nd: w.querySelectorAll('.mv-s.nd').length, ok: w.querySelectorAll('.mv-s.ok').length, none: /이상 진동 — 찾지 못함/.test(T),
        tail: /꼬리 쪽 — 수평 안정판/.test(T), kt: /\b92kt/.test(T), hang: w.querySelectorAll('[data-mt^="vb:cp|a|13"]').length, sel: (w.querySelector('select[data-mtsel="vb"]') || {}).value,
        hist: /저장 비행 0개/.test(T), tabs: document.querySelectorAll('#mt-wrap .mt-tabs [data-mt^="tab:"]').length, ntab: MT_TABS.length };
    });
    t.ok(b.tiles === 24 && b.ok === 16 && b.nd === 8 && b.none && b.tail && b.kt && b.hang >= 12 && b.hist && b.tabs === b.ntab,
      `탭 — 센서 ${b.tiles}(자료 ${b.ok}) · 이상 없음 · 꼬리 쪽 표 · 받은 때 92kt · 추세 항목 ${b.sel} ${JSON.stringify(b)}`);
    t.ok(await ink(p, 'mt-vb-tr') > 10, '추세 그림 — 이 비행 하나도 점으로 그린다');

    // ── 3 저장 비행이 쌓이면 — 꼬리로터 1T 가 네 배 · 행어 3 SO1 네 배 → 이상 진동 · 센서 칸 색 ──
    await p.evaluate(() => { const ids = new Set(mtTrendAll().map(s => s.id)); return ids.has(_mtF().id) || mtRecSave([_mtF()]); });
    for (let d = 2; d <= 5; d++) await load(p, { ses: d, day: [2026, 11, d] }, { tr: 1 + 0.02 * d, eng: 1 - 0.01 * d }, true);
    await load(p, { ses: 6, day: [2026, 11, 6] }, { tr: 4, hang: 3, hangX: 4 });
    await p.click('#mt-wrap [data-mt="tab:vb"]');
    const c = await p.evaluate(() => {
      const w = document.getElementById('mt-body'), E = _mvEval(_mtF()), f = k => E.flags.find(x => x.k === k) || {};
      return { hist: E.hist.length, saved: mtTrendAll().filter(s => s.vib).length, tr1: f('tr|3|R|1').lv, tr1w: f('tr|3|R|1').why, h3: f('cp|a|139|1').lv, h3w: f('cp|a|139|1').why,
        mr: E.flags.filter(x => x.k.startsWith('mr|')).length, first: E.flags[0] && E.flags[0].k, t23: w.querySelector('.mv-s:nth-child(23)').className, t12: w.querySelector('.mv-s:nth-child(12)').className,
        t20: w.querySelector('.mv-s:nth-child(20)').className, head: w.querySelector('.mt-card h3').textContent, rows: w.querySelectorAll('tr[data-mt^="vb:"]').length,
        hot: w.querySelectorAll('td.mv-hot').length, sel: w.querySelector('select[data-mtsel="vb"]').value };
    });
    t.ok(c.hist === 5 && c.saved === 6 && c.tr1 === 'exc' && /σ 높음/.test(c.tr1w) && c.h3 === 'exc' && /다른 행어/.test(c.h3w) && c.mr === 0,
      `이상 진동 — 꼬리로터 1T ${c.tr1}(${c.tr1w}) · 행어 3 SO1 ${c.h3}(${c.h3w}) · 주로터는 그대로(${c.mr}) · 저장 ${c.saved}(이 비행도 저절로) · 앞 비행 ${c.hist}`);
    t.ok(/exc/.test(c.t23) && /exc/.test(c.t12) && /ok/.test(c.t20) && /초과 \d+/.test(c.head) && c.rows >= 4 && c.hot >= 4 && c.sel === c.first,
      `센서 칸 — 23 TAIL RAD · 12 TRDS 3 빨강 · 20 MAIN LAT 초록 · 표에 빨강 칸 ${c.hot} · 추세는 첫 이상 항목(${c.sel}) ${JSON.stringify(c)}`);
    const inkC = await ink(p, 'mt-vb-tr');
    // 줄을 누르면 그 항목의 추세
    await p.click('#mt-wrap tr[data-mt="vb:cp|a|139|1"]');
    const d = await p.evaluate(() => ({ m: _mt.vbM, sel: document.querySelector('#mt-wrap select[data-mtsel="vb"]').value, note: document.querySelector('#mv-trend .mt-note').textContent }));
    t.ok(d.m === 'cp|a|139|1' && d.sel === d.m && /앞 5번 평균 0\.2/.test(d.note) && inkC > 100 && await ink(p, 'mt-vb-tr') > 100,
      `이상 줄을 누르면 그 항목 추세 — ${d.m} · "${d.note.slice(0, 60)}" · 그림 ${inkC}`);
    // 항목 고르기(select)
    await p.selectOption('#mt-wrap select[data-mtsel="vb"]', 'mr|3|V|4');
    t.eq(await p.evaluate(() => _mt.vbM), 'mr|3|V|4', '추세 항목을 골라 바꾼다');

    // ── 4 ⚙ 기준 — 진동 한계(기본은 끔) · 넣으면 넘은 것을 초과로 ──
    const e = await p.evaluate(() => {
      const off = _mvEval(_mtF()).flags.some(f => f.k === 'en|a|1|0');
      mtCfgSet('vEng', 0.2); _mtReanalyze(); const E = _mvEval(_mtF()), f = E.flags.find(x => x.k === 'en|a|1|0') || {};
      document.querySelector('#mt-wrap [data-mt="tab:cf"]').click();
      const T = document.getElementById('mt-body').textContent; mtCfgSet('vEng', null); _mtReanalyze();
      return { off, lv: f.lv, why: f.why, row: /엔진 진동 BB/.test(T) && /꼬리 구동축 행어 SO1/.test(T) && /진동 한계/.test(T) };
    });
    t.ok(!e.off && e.lv === 'exc' && /한계 0\.2 넘음/.test(e.why) && e.row, `진동 한계 — 끔이면 판정 없음 · 0.2 넣으면 엔진 BB ${e.lv}(${e.why}) · ⚙ 기준에 줄`);

    // ── 5 저장 요약 · 기록 파일 — 진동 요약은 들어가고 원자료 · 위치는 없다 ──
    await p.evaluate(() => mtRecSave([_mtF()]));
    const s = await p.evaluate(() => { const fd = _mtRec.dir, P = mtRecPath(_mtF().sum), n = P.sub.join("/") + "/" + P.name, txt = fd.files.get(n) || '', J = JSON.parse(txt); return { has: !!(J.sum && J.sum.vib && J.sum.vib.tr), len: txt.length, raw: /"h":\[\[|"clk"/.test(txt), loc: /"lat"|"lon"/.test(txt), vlen: JSON.stringify(J.sum.vib).length }; });
    t.ok(s.has && !s.raw && !s.loc && s.vlen < 3000, `기록 파일에 진동 요약(${s.vlen}자) — 받기 원자료 · 위치 없음 ${JSON.stringify(s)}`);

    // ── 6 진동 파일 없이 · zip 에서 함께 읽기 ──
    await load(p, { ses: 9, day: [2026, 11, 9] }, null);
    await p.click('#mt-wrap [data-mt="tab:vb"]');
    const g = await p.evaluate(() => ({ V: _mtF().V, vib: _mtF().sum.vib, txt: document.getElementById('mt-body').textContent }));
    t.ok(g.V === null && g.vib === null && /진동 자료가 없습니다/.test(g.txt) && /zip/.test(g.txt), '진동 파일이 없으면 — 안내(HUMS 폴더 zip 을 여세요)');
    const z = await p.evaluate(async () => {
      await libNeed('zip');
      const f = humsFakeMake({ ses: 11, day: [2026, 11, 11] }), v = humsVibFake({ ses: 11 }), Z = new JSZip();
      Z.file('HUMS/MFLIT.HSD', f.u8); Z.file('HUMS/IDENT.HSD', f.ident); Z.file('HUMS/RTBACI.HSD', v.rtb); Z.file('HUMS/TRNACI.HSD', v.trn); Z.file('HUMS/ENGACI.HSD', v.eng); Z.file('HUMS/CONFIG.HSD', new Uint8Array(8));
      const blob = await Z.generateAsync({ type: 'blob' }), G = await humsGather([new File([blob], 'hums.zip')]);
      await _mtLoad([new File([blob], 'hums.zip')]);
      return { n: _mtF().V && _mtF().V.n, keys: Object.keys(G.groups[0].vib || {}).sort().join(',') };
    });
    t.ok(z.n === 48 && z.keys === 'eng,rtb,trn', `HUMS 폴더 zip 에서 진동 파일도 함께 — ${z.keys} · ${z.n}건`);

    // ── 7 🖼 그림 저장 — 🌀 진동 탭도 PNG 로 ──
    await p.click('#mt-wrap [data-mt="tab:vb"]');
    const [png] = await Promise.all([p.waitForEvent('download', { timeout: 45000 }), p.click('#mt-wrap [data-mt="snap"]')]);
    const wh = pngWH(fs.readFileSync(await png.path()));
    t.ok(/^HUMS_KCG-B521-2026-11-11-.*_진동\.png$/.test(png.suggestedFilename()) && wh && wh[0] >= 1000 && wh[1] >= 800, `진동 탭 그림 — ${png.suggestedFilename()} (${wh && wh.join('×')})`);
    t.eq(errs.join(' | '), '', '페이지 오류 없음');
  } finally { await p.close(); }
}
