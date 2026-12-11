// 🔧 HUMS 분석 묶음 D — 🗂 보고 · 자료: 🖨 한 장 보고서 · ⬇ CSV(시계열 · 비행별 · 기간) · 📅 기간 요약(월 · 분기) · 🧪 자료 상태 점검 · 💾 백업 하나로
//   (js/80i-maint-data.js · 기록 폴더 80c-maint-rec.js).
//   실제 HUMS 자료는 쓰지 않는다 — tests/lib/app-hooks.js humsFakeMake(지어낸 둥근 숫자) · 조종사 이름 · 점검 이름도 지어낸 것.
export const name = 'HUMS 보고 · 자료';

const ready = p => p.waitForFunction(() => typeof S === 'object' && S !== null && !!document.getElementById('gate-maint'), null, { timeout: 45000, polling: 100 });
const until = (p, f, arg, ms = 15000) => p.waitForFunction(f, arg, { timeout: ms, polling: 50 }).then(() => true).catch(() => false);
const tab = (p, k) => p.evaluate(k => { document.querySelector(`#mt-wrap [data-mt="tab:${k}"]`).click(); }, k);
const ink = (p, id) => p.evaluate(id => { const c = document.getElementById(id); if (!c || !c.width) return 0; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 16) if (d[i] + d[i + 1] + d[i + 2] > 200) n++; return n; }, id);
// 누르고 내려받은 것을 잡는다(appDownload 를 잠시 바꿔 끼운다) → [[이름, 글]]
const grab = (p, sel) => p.evaluate(async sel => {
  const dl = [], keep = window.appDownload; window.appDownload = (n, d) => dl.push([n, typeof d === 'string' ? d : '']);
  try { document.querySelector(sel).click(); await new Promise(r => setTimeout(r, 0)); } finally { window.appDownload = keep; }
  return dl;
}, sel);
const KEYS = ['mtTrend', 'mtCfg', 'mtHours', 'mtFont', 'mtEval', 'mtRtb'];

export async function run(page, t) {
  const url = page.url();
  const p = await page.context().browser().newPage({ viewport: { width: 1280, height: 860 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  try {
    await p.addInitScript(keys => { if (window.top !== window) return; try { sessionStorage.setItem('vfrUnlocked', '1'); sessionStorage.setItem('vfrChooseAgain', '1'); keys.forEach(k => localStorage.removeItem(k)); } catch (e) { /* 그만 */ } }, KEYS);
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await ready(p);
    await p.click('#gate-maint');
    t.ok(await until(p, () => { const w = document.getElementById('mt-wrap'); return typeof mtRpHtml === 'function' && !!w && w.style.display === 'flex'; }, null, 30000), '🔧 HUMS 분석이 뜬다(보고 · 자료 파일까지)');
    t.ok(await p.evaluate(() => !!document.querySelector('#mt-wrap [data-mt="tab:rp"]') && MT_NOF.has('rp')), '🗂 보고 · 자료 탭이 있다(비행 없이도 보임)');

    // 비행 A(1월) — i 40~59 기록을 빼 끊긴 곳 · i 120~124 IAS 400kt(범위 밖 · 튐) / 비행 B(2월) — 1번 엔진 TQ 를 공중 내내 55% 로 묶어 멈춤
    await p.evaluate(async () => {
      _mtRec.dir = mtFakeDir(); _mtRec.perm = 'granted';
      const a = humsFakeMake({ ses: 7, day: [2026, 1, 15], skip: i => i >= 40 && i < 60, mod: (i, E, q) => { if (i >= 120 && i < 125) q.ias = 400; } });
      await _mtLoad([new File([a.u8], 'MFLIT.HSD'), new File([a.ident], 'IDENT.HSD')]);
      const b = humsFakeMake({ ses: 8, day: [2026, 2, 10], mod: (i, E) => { if (i >= 20 && i < 180) E[0].tq = 55; } });
      await _mtLoad([new File([b.u8], 'MFLIT.HSD'), new File([b.ident], 'IDENT.HSD')]);
    });

    // ── 1 🧪 자료 상태 점검 ──
    const q = await p.evaluate(() => {
      const pick = F => { const Q = mtQual(F), r = k => Q.rows.find(x => x.k === k), c = k => Q.ch.find(x => x.k === k);
        return { lv: Q.lv, gap: r('gap').lv, gaps: Q.gaps, gMax: Q.gMax, back: Q.back, clk: r('clk').lv, edge: r('edge').lv, eng: r('eng').lv,
          ias: c('ias'), tq1: c('tq1'), tq2: c('tq2'), alt: c('alt'), bad: Q.ch.filter(x => x.lv !== 'ok').map(x => x.k) }; };
      return { A: pick(_mt.F[0]), B: pick(_mt.F[1]), n: _mt.F.length };
    });
    t.ok(q.n === 2 && q.A.gaps === 1 && q.A.gMax >= 10 && q.A.gMax <= 25 && q.A.gap === 'cau' && !q.A.back && q.A.clk === 'ok' && q.A.edge === 'ok' && q.A.eng === 'ok',
      `비행 A — 끊긴 곳 ${q.A.gaps}곳 · 가장 긴 ${Math.round(q.A.gMax)}초(⚠) · 시각 거꾸로 ${q.A.back} · 시작 시각 ${q.A.clk} · 땅 → 땅 ${q.A.edge}`);
    t.ok(q.A.ias.oor === 5 && q.A.ias.sp >= 2 && q.A.ias.lv === 'cau' && q.A.alt.lv === 'ok' && q.A.lv === 'cau',
      `비행 A — IAS 범위 밖 ${q.A.ias.oor} · 튐 ${q.A.ias.sp} → ⚠ · 종합 ${q.A.lv} · 걸린 항목 ${q.A.bad.join(',')}`);
    t.ok(!q.B.gaps && q.B.tq1.st >= 120 && q.B.tq1.lv === 'cau' && q.B.tq2.st < 120 && !q.B.ias.oor && q.B.lv === 'cau',   // 지어낸 자료는 계단(제자리 → 순항)이라 튐은 견주지 않는다
      `비행 B — 1번 TQ 공중에서 ${q.B.tq1.st}초 그대로(멈춤 ⚠) · 2번 ${q.B.tq2.st}초 · 끊긴 곳 ${q.B.gaps} · 종합 ${q.B.lv}`);

    // 📋 개요의 '자료' 줄 → 🧪 점검 보기
    await p.evaluate(() => { _mt.cur = 0; _mtRender(); });
    await tab(p, 'ov');
    const ov = await p.evaluate(() => { const b = document.querySelector('#mt-body [data-mt="tab:rp"]'), txt = document.getElementById('mt-body').textContent; b && b.click(); return { txt, has: !!b, tab: _mt.tab }; });
    t.ok(ov.has && /자료/.test(ov.txt) && /살펴볼 것/.test(ov.txt) && ov.tab === 'rp', `📋 개요에 자료 상태(⚠ 살펴볼 것) · 🧪 점검 보기 → 🗂 탭(${ov.tab})`);
    const rp = await p.evaluate(() => ({ txt: document.getElementById('mt-body').textContent, q: document.querySelectorAll('#mt-body tr[data-q]').length, ch: document.querySelectorAll('#mt-body tr[data-ch]').length, n: MI_CH.length,
      btn: ['print', 'tscsv', 'bk', 'load'].every(k => document.querySelector(`#mt-body [data-mt="rp:${k}"]`)), top: !!document.querySelector('#mt-wrap .mt-top [data-mt="rp:print"]') }));
    t.ok(rp.q >= 7 && rp.ch === rp.n && rp.btn && rp.top && /자료 상태 점검/.test(rp.txt) && /끊긴 곳/.test(rp.txt) && /백업 하나로/.test(rp.txt),
      `🗂 탭 — 점검 ${rp.q}줄 · 항목 ${rp.ch}/${rp.n}줄 · 보고서 · CSV · 백업 단추 · 위 막대 🖨 보고서`);

    // ── 2 🖨 한 장 보고서 — 꾸민 누계 · 점검 · 평가(지어낸 값)로 ──
    const rep = await p.evaluate(() => {
      const F = _mtF(), r = mtHrOf(F);
      localStorage.setItem('mtHours', JSON.stringify({ [F.tail]: { fh: 6000, oh: 7000, ldg: 3000, ins: [{ what: '정기 점검 가', basis: 'fh', due: 6100 }] } }));
      localStorage.setItem('mtEval', JSON.stringify({ [F.id]: { kind: '정기 평가', pic: '조종사 가', sic: '조종사 나', ev: '평가관 다', ov: {} } }));
      let url = null; const keep = window.uiOpenExternal; window.uiOpenExternal = u => { url = u; };
      try { document.querySelector('#mt-wrap .mt-top [data-mt="rp:print"]').click(); } finally { window.uiOpenExternal = keep; }
      return { html: mtReportHtml(F), url, fh: mtHm(6000 + r.min.fh), rem: mtHm(6100 - 6000 - r.min.fh), msg: document.getElementById('mt-msg').textContent, tail: F.tail };
    });
    t.ok(/^blob:/.test(rep.url || '') && /한 장 보고서/.test(rep.msg), `🖨 보고서 — 새 창(blob) · 알림 '${rep.msg.slice(0, 30)}'`);
    t.ok(rep.html.includes('HUMS 비행 보고서') && rep.html.includes(rep.tail) && /size: A4/.test(rep.html) && rep.html.includes(rep.fh) && rep.html.includes('정기 점검 가') && rep.html.includes(rep.rem)
      && rep.html.includes('조종사 가') && rep.html.includes('평가관 다') && /정비사 의견/.test(rep.html) && /살펴볼 것/.test(rep.html) && /주요 사건/.test(rep.html),
      `보고서 — 기체 · FH 누계 ${rep.fh} · 점검 잔여 ${rep.rem} · 평가(기장 · 평가관) · 자료 상태 · 정비사 의견 칸`);
    t.ok(!/34\.2\d|128\.6\d|"lat"|위도/.test(rep.html), '보고서에 위치(위도 · 경도)가 없다');
    const pq = await p.context().browser().newPage();
    try {
      await pq.setContent(rep.html, { waitUntil: 'load' });
      const pdf = await pq.pdf({ format: 'A4' }), pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
      t.ok(pages === 1, `보고서 PDF 가 A4 한 장 — ${pages}쪽`);
    } finally { await pq.close(); }

    // ── 3 ⬇ CSV — 시계열(1초 · 위치 없음) ──
    const ts = await grab(p, '#mt-body [data-mt="rp:tscsv"]');
    const tsr = ts[0] ? ts[0][1].split('\r\n') : [], n1 = await p.evaluate(() => _mtF().H.pts.length);
    t.ok(ts.length === 1 && /_시계열\.csv$/.test(ts[0][0]) && tsr[0].charCodeAt(0) === 0xfeff && /시각\(한국\),경과\(초\),공중,고도\(ft\)/.test(tsr[0]) && /TQ1\(%\),TQ2\(%\)/.test(tsr[0])
      && Math.abs(tsr.length - 1 - n1) <= 2 && /^\d\d:\d\d:\d\d,0,/.test(tsr[1]), `시계열 CSV — ${ts[0] && ts[0][0]} · ${tsr.length - 1}줄(점 ${n1}) · BOM · 머리줄`);
    t.ok(!/위도|경도|lat|lon/i.test(tsr[0]) && !/34\.2\d|128\.6\d/.test(ts[0] ? ts[0][1] : ''), '시계열 CSV 에 위치가 없다');

    // ── 4 📅 기간 요약 — 비행 A · B 를 💾 저장 + 지어낸 셋째 비행(5월 · 다른 기체) ──
    await p.evaluate(async () => { await mtRecSave(_mt.F);
      const s = JSON.parse(JSON.stringify(_mt.F[1].sum)); s.id = 'KUH 1002|9|x'; s.tail = 'KUH 1002'; s.t0 = Date.UTC(2026, 4, 3, 1); s.exc = 2; mtTrendPutAll([s]); _mtBody(); });
    const pd = await p.evaluate(() => {
      const L = mtTrendAll(), fh = L.reduce((a, s) => a + (s.hr ? s.hr.fh : 0), 0), rows = [...document.querySelectorAll('#mt-body tr[data-pd]')].map(r => r.dataset.pd);
      const tot = document.querySelector('#mt-body tr.rp-tot'), m = mtPeriod(L, 'm'), qq = mtPeriod(L, 'q');
      return { n: L.length, rows, tot: tot && tot.textContent, fh: mtHm(fh), m: m.map(g => [g.k, g.n, g.exc]), q: qq.map(g => [g.k, g.n]), sel: !!document.querySelector('#mt-body [data-mtrp="tail"]'),
        fhOk: mtPeriod(L, 'all')[0].fh === fh, file: [...(_mtRec.dir.files.keys())].filter(k => /^HUMS_KUH/.test(k)).length };
    });
    t.ok(pd.n === 3 && pd.file === 2 && JSON.stringify(pd.m.map(x => x[0])) === '["2026-01","2026-02","2026-05"]' && pd.rows.length === 4 && pd.rows[3] === '합계' && pd.fhOk && pd.tot.includes(pd.fh),
      `월 요약 ${pd.m.map(x => x.join('·')).join(' / ')} + 합계(FH ${pd.fh}) · 기록 폴더 파일 ${pd.file}`);
    t.ok(JSON.stringify(pd.q) === '[["2026 1분기",2],["2026 2분기",1]]' && pd.sel, `분기 묶음 ${JSON.stringify(pd.q)} · 기체 고르기`);
    await p.evaluate(() => document.querySelector('#mt-body [data-mt="rp:per:q"]').click());
    const pq2 = await p.evaluate(() => [...document.querySelectorAll('#mt-body tr[data-pd]')].map(r => r.dataset.pd));
    t.ok(JSON.stringify(pq2) === '["2026 1분기","2026 2분기","합계"]', `분기 단추 → ${pq2.join(' · ')}`);
    t.ok(await ink(p, 'mt-pd') > 30, '기간별 FH 막대 그림이 그려진다');
    await p.evaluate(() => { const e = document.querySelector('#mt-body [data-mtrp="tail"]'); e.value = 'KUH 1002'; e.dispatchEvent(new Event('change', { bubbles: true })); });
    const one = await p.evaluate(() => [...document.querySelectorAll('#mt-body tr[data-pd]')].map(r => r.dataset.pd));
    t.ok(JSON.stringify(one) === '["2026 2분기"]', `기체 KUH 1002 만 → ${one.join(' · ')}`);
    await p.evaluate(() => { const e = document.querySelector('#mt-body [data-mtrp="tail"]'); e.value = ''; e.dispatchEvent(new Event('change', { bubbles: true })); });
    const pc = await grab(p, '#mt-body [data-mt="rp:pcsv"]'), fc = await grab(p, '#mt-body [data-mt="rp:fcsv"]');
    const pcr = pc[0] ? pc[0][1].split('\r\n') : [], fcr = fc[0] ? fc[0][1].split('\r\n') : [];
    t.ok(pcr.length === 4 && /기간,비행,FH\(분\)/.test(pcr[0]) && /^2026 1분기,2,/.test(pcr[1]) && /^합계,3,/.test(pcr[3]), `기간 요약 CSV — ${pcr.length - 1}줄(분기 2 + 합계)`);
    t.ok(fcr.length === 4 && /날짜,시작\(한국\),기체,세션/.test(fcr[0]) && /^2026-01-15,/.test(fcr[1]) && /KUH 1002/.test(fcr[3]) && !/34\.2\d|128\.6\d/.test(fc[0][1]), `비행별 CSV — ${fcr.length - 1}줄 · 날짜 순 · 위치 없음`);

    // ── 5 💾 백업 하나로 — 저장 · 기록 폴더 HUMS_설정.json · 되살리기 · 폴더에서 채우기 ──
    await p.evaluate(() => { mtCfgSet('evPass', 75); localStorage.setItem('mtRtb', JSON.stringify({ s: 'V', nb: 4, dir: 1, c: {}, st: { 'w|1': 10 } })); _mtBody(); });
    const bk = await grab(p, '#mt-body [data-mt="rp:bk"]');
    const B = bk[0] ? JSON.parse(bk[0][1]) : {};
    t.ok(/^HUMS_백업_\d{8}_\d{6}\.json$/.test(bk[0] && bk[0][0]) && B.kind === 'mt-backup' && B.trend.length === 3 && B.cfg.evPass === 75 && Object.keys(B.hours).length === 1 && Object.keys(B.eval).length === 1 && B.rtb && B.rtb.nb === 4,
      `💾 백업 파일 — ${bk[0] && bk[0][0]} · 비행 ${B.trend && B.trend.length} · 기준 · 누계 · 평가 · RTB`);
    t.ok(!/34\.2\d|128\.6\d|"lat"|"lon"/.test(bk[0] ? bk[0][1] : ''), '백업에 위치가 없다');
    t.ok(await until(p, () => { const f = _mtRec.dir.files.get(MT_BK_FILE); if (!f) return false; const o = JSON.parse(f); return o.kind === 'mt-cfg' && !o.trend && o.cfg.evPass === 75; }, null, 5000),
      '기록 폴더에 HUMS_설정.json(설정만 · 비행 없음)이 함께 남는다');
    const rs = await p.evaluate(async ([txt, keys]) => {
      keys.forEach(k => localStorage.removeItem(k));
      const n = await mtRecFiles([new File([txt], 'HUMS_백업.json')]);
      return { n, trend: mtTrendAll().length, cfg: mtCfg().evPass, hours: Object.keys(JSON.parse(localStorage.getItem('mtHours') || '{}')).length, ev: Object.keys(mtEvalAll()).length,
        rtb: JSON.parse(localStorage.getItem('mtRtb') || 'null'), msg: document.getElementById('mt-msg').textContent, L: _mtF().A.L.evPass };
    }, [bk[0] ? bk[0][1] : '{}', KEYS]);
    t.ok(rs.n === 3 && rs.trend === 3 && rs.cfg === 75 && rs.L === 75 && rs.hours === 1 && rs.ev === 1 && rs.rtb && rs.rtb.nb === 4 && /설정도 되살렸습니다/.test(rs.msg),
      `📂 백업 되살리기 — 비행 ${rs.trend} · 기준 ${rs.cfg}(다시 분석 ${rs.L}) · 누계 ${rs.hours} · 평가 ${rs.ev} · RTB · '${rs.msg.slice(0, 40)}…'`);
    // 새 브라우저처럼(이 기기에 설정 없음 · 기준 하나만 다름) 기록 폴더를 다시 읽으면 — 없는 것만 채우고 이 기기 값이 먼저
    const fr = await p.evaluate(async keys => {
      keys.forEach(k => localStorage.removeItem(k)); mtCfgSet('evPass', 80);
      const n = await mtRecRead();
      return { n, cfg: mtCfg().evPass, hours: Object.keys(JSON.parse(localStorage.getItem('mtHours') || '{}')).length, ev: Object.keys(mtEvalAll()).length, rtb: !!localStorage.getItem('mtRtb') };
    }, KEYS);
    t.ok(fr.n === 2 && fr.cfg === 80 && fr.hours === 1 && fr.ev === 1 && fr.rtb, `기록 폴더 다시 읽기 — 비행 ${fr.n} · 기준은 이 기기 값(${fr.cfg}) · 누계 · 평가 · RTB 는 채움`);
    // ⚙ 기준을 화면에서 고치면 1.5초 뒤 HUMS_설정.json 도 따라간다
    await tab(p, 'cf');
    await p.evaluate(() => { const e = document.querySelector('#mt-body [data-mtcf="evPass"]'); e.value = '85'; e.dispatchEvent(new Event('change', { bubbles: true })); });
    t.ok(await until(p, () => { const f = _mtRec.dir.files.get(MT_BK_FILE); return !!f && JSON.parse(f).cfg.evPass === 85; }, null, 6000), '⚙ 기준을 고치면 기록 폴더의 HUMS_설정.json 도 바뀐다');

    // ── 6 비행 없이 🗂 탭 — 기간 요약 · 백업은 보이고 보고서 · 점검은 안내 ──
    await tab(p, 'rp');
    const nf = await p.evaluate(() => { const cur = _mt.cur; _mt.cur = -1; _mtBody(); const txt = document.getElementById('mt-body').textContent, q = !!document.querySelector('#mt-body tr[data-q]'); _mt.cur = cur; _mtBody(); return { txt, q }; });
    t.ok(/비행을 열면/.test(nf.txt) && /기간 요약/.test(nf.txt) && /백업 하나로/.test(nf.txt) && !nf.q, '비행 없이도 🗂 탭 — 기간 요약 · 백업은 보이고 보고서 · 점검은 안내');
    t.ok(!errs.length, `페이지 오류 없음 ${errs.slice(0, 3).join(' | ')}`);
  } finally { await p.close(); }
}
