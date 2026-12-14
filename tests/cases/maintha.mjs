// 🔧 HUMS 분석 묶음 A — ⏱ 엔진 시동 · 사이클 · 점검 여럿(js/80e-maint-hours.js) · 🩺 HUMS 상태(STATUS · ERROR · ALERT · CONFIG — js/80h-maint-report.js) ·
//   CONFIG 진동 문턱으로 🌀 진동 판정(js/80d-maint-vib.js) · 📉 시동 · 정지 품질 표.
//   실제 HUMS 자료는 쓰지 않는다 — tests/lib/app-hooks.js humsFakeMake · humsVibFake · humsLogFake · humsCfgFake(지어낸 둥근 숫자).
export const name = 'HUMS 상태 · 사이클';

const ready = p => p.waitForFunction(() => typeof S === 'object' && S !== null && !!document.getElementById('gate-maint'), null, { timeout: 45000, polling: 100 });
const until = (p, f, arg, ms = 15000) => p.waitForFunction(f, arg, { timeout: ms, polling: 50 }).then(() => true).catch(() => false);
// 한 비행 읽기 — o: humsFakeMake · v: humsVibFake(없으면 진동 파일 없이) · lg: humsLogFake(없으면 없이) · cfg: CONFIG 넣기
const load = (p, o, v = null, lg = null, cfg = false) => p.evaluate(async ([o, v, lg, cfg]) => {
  const f = humsFakeMake(o), files = [new File([f.u8], 'MFLIT.HSD'), new File([f.ident], 'IDENT.HSD')];
  if (v) { const z = humsVibFake({ ses: o.ses, ...v }); files.push(new File([z.rtb], 'RTBACI.HSD'), new File([z.trn], 'TRNACI.HSD'), new File([z.eng], 'ENGACI.HSD')); }
  if (lg) { const z = humsLogFake({ ses: o.ses, day: o.day, ...lg }); files.push(new File([z.status], 'STATUS.HSD'), new File([z.error], 'ERROR.HSD'), new File([z.alert], 'ALERT.HSD')); }
  if (cfg) files.push(new File([humsCfgFake()], 'CONFIG.HSD'));
  return _mtLoad(files);
}, [o, v, lg, cfg]);
const put = (p, k, v) => p.evaluate(([k, v]) => { const e = document.querySelector(`#mt-body [data-mthr="${k}"]`); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, [k, v]);
const tab = (p, k) => p.evaluate(k => { document.querySelector(`#mt-wrap [data-mt="tab:${k}"]`).click(); }, k);
const body = p => p.evaluate(() => document.getElementById('mt-body').textContent);

export async function run(page, t) {
  const url = page.url();
  const p = await page.context().browser().newPage({ viewport: { width: 1280, height: 860 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  try {
    await p.addInitScript(() => { if (window.top !== window) return; try { sessionStorage.setItem('vfrUnlocked', '1'); sessionStorage.setItem('vfrChooseAgain', '1'); ['mtTrend', 'mtCfg', 'mtHours', 'mtFont'].forEach(k => localStorage.removeItem(k)); } catch (e) { /* 그만 */ } });
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await ready(p);
    await p.click('#gate-maint');
    t.ok(await until(p, () => { const w = document.getElementById('mt-wrap'); return typeof mtHsHtml === 'function' && !!w && w.style.display === 'flex'; }, null, 30000), '🔧 HUMS 분석이 뜬다');
    await p.evaluate(() => { _mtRec.dir = mtFakeDir(); _mtRec.perm = 'granted'; });

    // ── 1 엔진 시동 · 사이클(이번 비행) — 1번 엔진 NG 가 순항 중 70% 로 내려갔다가 92% 로: 부분 사이클 하나(⚙ 기본 높음 88 · 낮음 75) ──
    await p.evaluate(async () => { const f = humsFakeMake({ ses: 7, mod: (i, E) => { if (i >= 100 && i < 105) E[0].ng = 70; if (i >= 105 && i < 111) E[0].ng = 92; } }); await _mtLoad([new File([f.u8], 'MFLIT.HSD'), new File([f.ident], 'IDENT.HSD')]); });
    const c = await p.evaluate(() => { const r = mtHrOf(_mtF()); return { cyc: r.cyc, sum: _mtF().sum.eng.map(e => e.cyc), lo: _mtF().sum.eng.map(e => e.st && e.st.lo), cool: _mtF().sum.eng.map(e => e.cool), hr: _mtF().sum.hr }; });
    t.ok(c.cyc[0].st === 1 && c.cyc[0].fc === 1 && c.cyc[0].pc === 1 && c.cyc[1].st === 1 && c.cyc[1].fc === 1 && c.cyc[1].pc === 0 && c.cyc[0].run >= 2 && c.cyc[1].run >= 2,
      `엔진마다 시동 · 완전 · 부분 사이클 · 가동 — 1번 NG 내렸다 올림 = 부분 1 ${JSON.stringify(c.cyc)}`);
    t.ok(JSON.stringify(c.sum) === JSON.stringify(c.cyc) && c.lo.every(Number.isFinite) && c.hr && c.hr.ldg === 1, `기록 요약에 사이클 · 점화 시간 · 시간이 든다(추세 · 기간 요약용) ${JSON.stringify({ lo: c.lo, cool: c.cool, hr: c.hr })}`);
    await tab(p, 'cf');
    await p.evaluate(() => { const e = document.querySelector('#mt-body [data-mtcf="cycHi"]'); e.value = '95'; e.dispatchEvent(new Event('change', { bubbles: true })); });
    const c2 = await p.evaluate(() => mtHrOf(_mtF()).cyc[0].pc);
    await p.evaluate(() => { const e = document.querySelector('#mt-body [data-mtcf="cycHi"]'); e.value = ''; e.dispatchEvent(new Event('change', { bubbles: true })); });
    t.ok(c2 === 0 && await p.evaluate(() => mtHrOf(_mtF()).cyc[0].pc === 1), `⚙ 부분 사이클 높음 95% 로 바꾸면 92% 는 세지 않는다(${c2}) · 되돌리면 1`);

    // ── 2 ⏱ 엔진 이전 누계 → 누계 · 반영 · 취소 ──
    await tab(p, 'hr');
    await until(p, () => !!document.querySelector('#mt-body [data-mthr="e1|st"]'));
    await put(p, 'oh', '100+00'); await put(p, 'e1|st', '100'); await put(p, 'e1|fc', '98'); await put(p, 'e1|pc', '40'); await put(p, 'e1|run', '250+30'); await put(p, 'e2|fc', '90');
    const eg = () => p.evaluate(() => { const tb = document.querySelector('#mt-body .mh-eng'), rows = [...tb.querySelectorAll('tr')].slice(1).map(r => [...r.querySelectorAll('td')].map(td => td.querySelector('input') ? td.querySelector('input').value : td.textContent.trim()));
      return { rows, ls: JSON.parse(localStorage.getItem('mtHours'))[_mtF().tail] }; });
    const e1 = await eg(), run1 = c.cyc[0].run;
    t.ok(e1.rows[0][5] === '101' && e1.rows[1][5] === '99' && e1.rows[2][5] === '41' && e1.rows[1][6] === '91' && e1.rows[0][6] === '—' && e1.rows[3][3] === '250+30'
      && e1.ls.eng[0].run === 250 * 60 + 30 && e1.ls.eng[1].fc === 90 && e1.ls.eng[1].st === null,
      `엔진 표 — 이전(적은 칸) + 이번 = 누계 · 안 적은 칸은 — ${JSON.stringify(e1.rows.map(r => r.slice(1, 7)))}`);
    await put(p, 'e2|st', '1.5');
    t.ok(/정수/.test(await p.evaluate(() => document.getElementById('mt-msg').textContent)) && (await eg()).ls.eng[1].st === null, '시동 · 사이클에 소수 — 알리고 그대로');
    await p.click('#mt-body [data-mt="hr:apply"]');
    const e2 = await eg();
    t.ok(e2.ls.eng[0].st === 101 && e2.ls.eng[0].fc === 99 && e2.ls.eng[0].pc === 41 && e2.ls.eng[0].run === 250 * 60 + 30 + run1 && e2.ls.eng[1].fc === 91 && e2.ls.eng[1].st === null && e2.rows[0][5] === '101',
      `✓ 반영 — 엔진 이전 값에도 이번 비행이 더해진다(누계는 그대로) ${JSON.stringify(e2.ls.eng)}`);
    await p.click('#mt-body [data-mt="hr:undo"]');
    const e3 = await eg();
    t.ok(e3.ls.eng[0].st === 100 && e3.ls.eng[0].fc === 98 && e3.ls.eng[0].run === 250 * 60 + 30 && e3.ls.eng[1].fc === 90, '↩ 반영 취소 — 엔진 값도 돌아온다');

    // ── 3 점검 여럿 — 시간 · 횟수 · 날짜 · 사이클 · 가장 급한 것이 큰 칸에 ──
    const day = d => p.evaluate(d => { const x = new Date(); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() + d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; }, d);
    const look = () => p.evaluate(() => { const w = document.getElementById('mt-body'), t3 = w.querySelectorAll('.mh-t')[3];
      return { lab: t3.querySelector('span').textContent, v: t3.querySelector('b').textContent, cls: t3.className, rows: [...w.querySelectorAll('.mh-ins tr')].slice(1).map(r => ({ rem: r.querySelector('td.n b').textContent, cls: r.className, due: (r.querySelector('[data-mthr$="|due"]') || {}).type })),
        ins: (JSON.parse(localStorage.getItem('mtHours'))[_mtF().tail] || {}).ins || [] }; });
    await put(p, 'ldg', '10');
    await put(p, 'i0|what', '100시간 점검'); await put(p, 'i0|due', '200+00');   // OH 기준 아님 — FH 이전이 비어 잔여 —
    await p.click('#mt-body [data-mt="hr:add"]');
    await put(p, 'i1|what', '착륙 장치'); await put(p, 'i1|basis', 'ldg'); await put(p, 'i1|due', '15');
    await p.click('#mt-body [data-mt="hr:add"]');
    await put(p, 'i2|what', '연간 점검'); await put(p, 'i2|basis', 'date');
    await put(p, 'i2|due', await day(30));
    await p.click('#mt-body [data-mt="hr:add"]');
    await put(p, 'i3|what', '1번 엔진 LCF'); await put(p, 'i3|basis', 'c1'); await put(p, 'i3|due', '105');
    const k1 = await look();
    t.ok(k1.ins.length === 4 && k1.rows.length === 4 && k1.rows[0].rem === '—' && k1.rows[1].rem === '4회' && k1.rows[2].rem === 'D-30' && k1.rows[3].rem === '6회' && k1.rows[2].due === 'date'
      && /cau/.test(k1.rows[1].cls) && /cau/.test(k1.rows[3].cls) && !k1.rows[2].cls,
      `점검 넷 — FH(이전 FH 없음 —) · Landing 15회까지 4회 · 날짜 D-30 · 1번 엔진 사이클 105 까지 6회 ${JSON.stringify(k1.rows)}`);
    t.ok(/착륙 장치/.test(k1.lab) && k1.v === '4회' && /cau/.test(k1.cls), `큰 칸 — 가장 급한 점검(4/10 < 6/10) '${k1.lab} ${k1.v}'`);
    await put(p, 'i2|due', await day(-2));
    const k2 = await look();
    t.ok(/연간 점검/.test(k2.lab) && k2.v === 'D+2' && /exc/.test(k2.cls) && /exc/.test(k2.rows[2].cls), `날짜가 지나면 — '${k2.lab} ${k2.v}'(빨강)`);
    const bad = await p.evaluate(() => { mtHrSet('i2|due', '2026/12/1'); return { msg: document.getElementById('mt-msg').textContent, due: JSON.parse(localStorage.getItem('mtHours'))[_mtF().tail].ins[2].due }; });
    t.ok(/날짜는/.test(bad.msg) && /^\d{4}-\d\d-\d\d$/.test(bad.due), `날짜 형식이 틀리면 알리고 앞 값 그대로 ${JSON.stringify(bad)}`);
    await put(p, 'i1|basis', 'oh');
    const k3 = await look();
    t.ok(k3.ins[1].basis === 'oh' && k3.ins[1].due === null && k3.rows[1].rem === '—', '기준을 단위가 다른 것으로 바꾸면 시기는 비운다(횟수 15 → 시간 아님)');
    await p.click('#mt-body [data-mt="hr:del|2"]');
    const k4 = await look();
    t.ok(k4.ins.length === 3 && !k4.ins.some(x => x.what === '연간 점검') && /LCF/.test(k4.lab), `🗑 지우기 — 셋 남고 다음으로 급한 '${k4.lab} ${k4.v}'`);
    // 예전 저장(점검 하나 — due · what · basis)은 첫 줄로 읽는다
    const mig = await p.evaluate(() => { const all = JSON.parse(localStorage.getItem('mtHours')), k = _mtF().tail, keep = all[k];
      all[k] = { oh: 6000, fh: 5000, ldg: 10, due: 5100, what: '옛 점검', basis: 'fh', done: [] }; localStorage.setItem('mtHours', JSON.stringify(all)); _mtBody();
      const w = document.getElementById('mt-body'), o = { what: w.querySelector('[data-mthr="i0|what"]').value, due: w.querySelector('[data-mthr="i0|due"]').value, n: w.querySelectorAll('.mh-ins tr').length - 1 };
      all[k] = keep; localStorage.setItem('mtHours', JSON.stringify(all)); _mtBody(); return o; });
    t.ok(mig.what === '옛 점검' && mig.due === '85+00' && mig.n === 1, `예전 저장(점검 하나)도 읽힌다 ${JSON.stringify(mig)}`);

    // ── 4 🩺 HUMS 상태 — STATUS 이착륙 · ERROR 묶음 · ALERT · 파일 목록 ──
    await load(p, { ses: 9, day: [2026, 12, 4] }, null, { alertRaw: [0, 0, 0, 1, 0x41, 0x4c, 0x45, 0x52, 0x54, 0x20, 0x54, 0x45, 0x53, 0x54, 0] }, false);
    await tab(p, 'hs');
    await until(p, () => /이착륙 사건/.test(document.getElementById('mt-body').textContent));
    const h = await p.evaluate(() => { const F = _mtF(), w = document.getElementById('mt-body');
      return { ev: F.log.ev.map(e => `${e.src}:${e.ko || e.txt}`), n: F.log.n, legs: mtLogLegs(F), on: [...w.querySelectorAll('.hs-files .on')].map(e => e.textContent.trim()), txt: w.textContent, go: w.querySelectorAll('[data-mt^="hsgo:"]').length }; });
    t.ok(h.ev.filter(x => x.startsWith('status')).join() === 'status:이륙,status:착륙' && h.legs.to === 1 && h.legs.ld === 1 && /✓ 같음/.test(h.txt),
      `STATUS — 이륙 · 착륙이 분석 구간과 같다 ${JSON.stringify(h.legs)}`);
    t.ok(/메모리 카드 쓰기 재시도/.test(h.txt) && /MCR_Driver\.Write Error, Try=1\s*메모리 카드 쓰기 재시도\s*2/.test(h.txt) && /FDR 기록 버퍼/.test(h.txt) && h.n.error === 3,
      `ERROR — 같은 글은 묶어 횟수(쓰기 재시도 2번) · 뜻 · 할 일 ${JSON.stringify(h.n)}`);
    t.ok(/ALERT TEST/.test(h.txt) && /0x1201/.test(h.txt) && h.n.alert === 1 && h.on.some(x => /STATUS/.test(x)) && h.on.some(x => /ALERT/.test(x)) && !h.on.some(x => /CONFIG/.test(x)),
      `ALERT — 모르는 형식도 글자는 옮긴다 · 파일 목록(${h.on.join(' ')})`);
    const g = await p.evaluate(() => { document.querySelector('#mt-body [data-mt^="hsgo:"]').click(); return { tab: _mt.tab, ct: _mt.ct, t0: _mtF().log.ev.find(e => e.ko === '이륙').t }; });
    t.ok(g.tab === 'ts' && Math.abs(g.ct - g.t0) <= 1500, `📈 — 사건 시각의 시계열로 간다(${g.ct - g.t0}ms 차)`);
    await tab(p, 'hr');
    t.ok(/HUMS 자체 기록\(STATUS\) — 이륙 1 · 착륙 1회 · 분석과 같음/.test(await body(p)), '⏱ 비행시간 관리에도 HUMS 이착륙 수와 견줌');

    // ── 5 CONFIG — 문턱 표 · 🌀 진동을 체제별 L2 · L3 로 판정 ──
    await load(p, { ses: 10, day: [2026, 12, 5] }, { mr: 3 }, {}, true);
    const C = await p.evaluate(() => { const C = _mtF().log.cfg; return { rot: C.rot['1R LAT|3'], gnd: C.rot['1R LAT|1'], vh: C.rot['1R LAT|201'], tk: C.rot['TK SPD|2'], eng: C.eng['2|5|1'], gear: C.gear['100|101'], exc: C.exc.map(x => `${x.name}:${x.thr}:${x.used}`) }; });
    t.ok(C.rot.L2 === 0.08 && C.rot.L3 === 0.12 && C.rot.L1 === null && C.gnd.L2 === 0.1 && C.vh.L2 === null && C.tk.L2 === 2 && C.tk.L3 === 3 && C.eng.L2 === 0.4 && C.gear.r1 === 0.5 && C.gear.r5 === 0.15,
      `CONFIG 읽기 — TI 부동소수 · 1e6 = 꺼짐 · 로터 · 트랙 · 엔진 · 구동계 ${JSON.stringify(C)}`);
    t.ok(C.exc.join() === 'NR >110%:110:true,ENGINE 1 NG LIMIT 2 (NO USE):99:false', `한계 초과 표 ${C.exc.join(' | ')}`);
    const V = await p.evaluate(() => { const E = _mvEval(_mtF()), L = (E && E.flags) || [];
      const why = k => [].concat((L.find(o => o.k === k) || { why: [] }).why).join(' / '), lv = k => (L.find(o => o.k === k) || {}).lv || '';
      return { slow: [lv('mr|3|L|1'), why('mr|3|L|1')], gnd: [lv('mr|1|V|1'), why('mr|1|V|1')], tk: [lv('mr|3|tk'), why('mr|3|tk')], so1: [lv('cp|a|100|1'), why('cp|a|100|1')], tr: lv('tr|3|R|1'), bb: lv('en|a|1|0') }; });
    t.ok(V.slow[0] === 'exc' && /HUMS 설정 L3 0\.12/.test(V.slow[1]) && V.gnd[0] === 'cau' && /HUMS 설정 L2 0\.1/.test(V.gnd[1]),
      `주로터 1R 0.15 — 저속은 L3 0.12 넘어 초과 · 지상은 L2 0.1 넘어 주의 ${JSON.stringify([V.slow, V.gnd])}`);
    t.ok(V.tk[0] === 'cau' && /L2 2/.test(V.tk[1]) && V.so1[0] === 'cau' && /HUMS 설정 경보 0\.15/.test(V.so1[1]) && !V.tr && !V.bb,
      `트랙 벌어짐 2.5 > L2 2 · 구동계 SO1 0.2 > 순항 0.15 · 꼬리로터 · 엔진은 문턱 아래 ${JSON.stringify(V)}`);
    await tab(p, 'hs');
    const hc = await body(p);
    t.ok(/HUMS 설정 — 경보 문턱/.test(hc) && /1R LAT\s*0\.1 \/ 0\.15\s*0\.08 \/ 0\.12/.test(hc) && /구동계 문턱 1개/.test(hc) && /한계 초과 문턱 2개/.test(hc), '🩺 CONFIG 표 — 로터 체제별 L2 / L3 · 구동계 · 한계 초과');
    await tab(p, 'vb');
    t.ok(/HUMS 설정 L3/.test(await body(p)), '🌀 진동 탭에 HUMS 설정 문턱 판정이 보인다');

    // ── 6 📉 시동 · 정지 품질 — 저장한 비행마다 · 2σ 밖 ⚠ (앞에서 연 비행도 저절로 저장되므로 그 뒤 날짜로) ──
    await p.evaluate(async () => {
      const L = [];
      for (let k = 0; k < 6; k++) { const f = humsFakeMake({ ses: 30 + k, day: [2026, 12, 10 + k], mod: (i, E) => { if (k === 5 && i >= 2 && i < 6) E[0].tgt += 400; } }); L.push(new File([f.u8], `F${k}.HSD`)); }
      for (const f of L) { await _mtLoad([new File([f], 'MFLIT.HSD'), new File([humsFakeMake().ident], 'IDENT.HSD')]); await mtRecSave([_mtF()]); }
    });
    await tab(p, 'tr');
    const q = await p.evaluate(() => { const w = document.getElementById('mt-body'), h = [...w.querySelectorAll('h3')].find(x => /시동 · 정지 품질/.test(x.textContent)), tb = h && h.parentElement.querySelector('table');
      return { head: h ? h.textContent : '', rows: tb ? tb.querySelectorAll('tr').length - 2 : 0, first: tb ? tb.querySelectorAll('tr')[2].textContent : '', warn: tb ? (tb.textContent.match(/⚠/g) || []).length : 0, cv: ['stlo', 'cool'].every(k => !!document.getElementById('mt-tr-' + k)) }; });
    t.ok(q.rows >= 6 && /⚠/.test(q.first) && q.warn >= 1 && q.cv, `시동 · 정지 품질 표 — 마지막 비행의 높은 시동 TOT ⚠ · 점화 · 식힘 그래프 ${JSON.stringify(q)}`);
    t.eq(errs.join(' | '), '', '페이지 오류 없음');
  } finally { await p.close(); }
}
