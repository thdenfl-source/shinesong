// 🔧 HUMS 분석 — ⏱ 비행시간 관리(js/80e-maint-hours.js) · 글씨 크기 − 100% ＋(js/80b-maint-ui.js mtFont) · 시작 화면 'HUMS 분석' 가로 단추.
//   이번 비행의 OH(첫 시동 ~ 마지막 정지) · FH(이륙 ~ 착륙) · Landing · 잔여시간 — 이전 누계를 적으면 저절로 셈한다(기체마다 localStorage mtHours).
//   실제 HUMS 자료는 쓰지 않는다 — tests/lib/app-hooks.js humsFakeMake(가짜 MFLIT · 1초 200점 · 내려앉기 한 번).
export const name = '정비 비행시간 · 글씨';
import fs from 'node:fs';

const ready = p => p.waitForFunction(() => typeof S === 'object' && S !== null && !!document.getElementById('gate-maint'), null, { timeout: 45000, polling: 100 });
const until = (p, f, arg, ms = 15000) => p.waitForFunction(f, arg, { timeout: ms, polling: 50 }).then(() => true).catch(() => false);
const load = (p, o) => p.evaluate(async o => { const f = humsFakeMake(o); return _mtLoad([new File([f.u8], 'MFLIT.HSD'), new File([f.ident], 'IDENT.HSD')]); }, o);
const open = async p => {
  await p.click('#gate-maint');
  return until(p, () => { const w = document.getElementById('mt-wrap'); return typeof mtHrHtml === 'function' && !!w && w.style.display === 'flex'; }, null, 30000);
};
// 칸에 적고 change(벗어남 · Enter 와 같다)
const put = (p, k, v) => p.evaluate(([k, v]) => { const e = document.querySelector(`#mt-body [data-mthr="${k}"]`); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, [k, v]);
// 큰 칸 넷 · 누계 넷 · 칸 값 · 저장 값
const look = p => p.evaluate(() => {
  const w = document.getElementById('mt-body'), tiles = [...w.querySelectorAll('.mh-t')].map(e => ({ lab: e.querySelector('span').textContent, v: e.querySelector('b').textContent, sub: e.querySelector('small:last-child').textContent, cls: e.className.replace('mh-t', '').trim() }));
  const kv = [...w.querySelectorAll('.mt-kv .mt-big')].map(e => ({ v: e.textContent, cls: e.className.replace('mt-big', '').trim() }));
  const inp = Object.fromEntries([...w.querySelectorAll('[data-mthr]')].map(e => [e.dataset.mthr, e.value]));
  return { tiles, kv, inp, ls: JSON.parse(localStorage.getItem('mtHours') || '{}'), msg: document.getElementById('mt-msg').textContent, err: document.getElementById('mt-msg').className,
    apply: !!w.querySelector('[data-mt="hr:apply"]'), undo: !!w.querySelector('[data-mt="hr:undo"]'), tail: _mtF().tail, id: _mtF().id };
});
const pngWH = b => b.length > 24 && b.readUInt32BE(0) === 0x89504e47 ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null;

export async function run(page, t) {
  const url = page.url();
  const p = await page.context().browser().newPage({ viewport: { width: 1280, height: 860 }, acceptDownloads: true });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  try {
    await p.addInitScript(() => { if (window.top !== window) return; try { sessionStorage.setItem('vfrUnlocked', '1'); sessionStorage.setItem('vfrChooseAgain', '1'); ['mtTrend', 'mtCfg', 'mtHours', 'mtFont'].forEach(k => localStorage.removeItem(k)); } catch (e) { /* 그만 */ } });
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await ready(p);

    // ── 1 시작 화면 — 'HUMS 분석' 머리글 · 단추는 한 줄 가득 가로로 ──
    const g = await p.evaluate(() => {
      const b = document.getElementById('gate-maint'), m = document.getElementById('gate-mode'), h = b.previousElementSibling, cs = getComputedStyle(b), r = b.getBoundingClientRect();
      const ac = document.getElementById('gate-ac').getBoundingClientRect();
      return { head: h && h.classList.contains('gate-sub') ? h.textContent.trim() : '', old: /정비 · 데이터/.test(m.textContent), w: Math.round(r.width), acw: Math.round(ac.width), flex: cs.display, dir: cs.flexDirection, sub: /비행시간 관리/.test(b.textContent), h: Math.round(r.height) };
    });
    t.ok(g.head === 'HUMS 분석' && !g.old && g.sub, `시작 화면 머리글 'HUMS 분석'(예전 '정비 · 데이터 분석' 없음) ${JSON.stringify(g)}`);
    t.ok(g.flex === 'flex' && g.dir === 'row' && g.w >= g.acw - 4 && g.w > 300 && g.h < 90, `🔧 MAINTENANCE 단추 — 기종 줄만큼 가로로 길게(${g.w} / ${g.acw}px · 높이 ${g.h}px)`);

    await p.click('#gate-ac .gate-ac-btn[data-ac="aw189"]');
    t.ok(await open(p), '🔧 HUMS 분석이 뜬다');
    const tb = await p.evaluate(() => [...document.querySelectorAll('#mt-wrap .mt-tabs [data-mt^="tab:"]')].map(b => b.textContent)), ntab = await p.evaluate(() => MT_TABS.length);
    t.ok(tb.length === ntab && tb.indexOf(tb.find(x => /개요/.test(x))) + 1 === tb.findIndex(x => /비행시간 관리/.test(x)), `탭 — 개요 다음 ⏱ 비행시간 관리 (${tb.join(' · ')})`);

    // ── 2 ⏱ 비행시간 관리 — 이번 비행의 OH · FH · Landing(HUMS 기록으로) ──
    await load(p, { ses: 7, day: [2026, 12, 2] });
    await p.click('#mt-wrap [data-mt="tab:hr"]');
    await until(p, () => document.querySelectorAll('#mt-body .mh-t').length === 4);
    const r = await p.evaluate(() => { const r = mtHrOf(_mtF()); return { min: r.min, legs: r.legs.length, land: r.legs.map(l => l.land), e1: !!r.eng[0], e2: !!r.eng[1], oh: mtHm(r.min.oh), fh: mtHm(r.min.fh) }; });
    const a = await look(p);
    t.ok(r.min.oh >= 2 && r.min.oh <= 4 && r.min.fh >= 2 && r.min.fh <= r.min.oh && r.min.ldg === 1 && r.legs === 1 && r.e1 && r.e2,
      `가짜 비행(200초) — OH ${r.oh} · FH ${r.fh} · Landing ${r.min.ldg} · 구간 ${r.legs} ${JSON.stringify(r)}`);
    t.ok(a.tiles.length === 4 && a.tiles[0].v === r.oh && a.tiles[1].v === r.fh && a.tiles[2].v === '1회' && a.tiles[3].v === '—' && /OH/.test(a.tiles[0].lab) && /FH/.test(a.tiles[1].lab) && /잔여/.test(a.tiles[3].lab),
      `한눈에 — ${a.tiles.map(x => x.lab + ' ' + x.v).join(' · ')}`);
    t.ok(a.kv.every(x => x.v === '—') && a.apply && !a.undo && Object.keys(a.ls).length === 0, `이전 누계를 안 적으면 누계 — · ✓ 이 비행 반영 단추 ${JSON.stringify(a.kv)}`);
    t.ok(await p.evaluate(() => [['1234+05', 74045], ['1234:05', 74045], ['1234 05', 74045], ['1,234+05', 74045], ['1234.5', 74070], ['0', 0], ['', null], ['12+60', NaN], ['abc', NaN]]
      .every(([s, m]) => Object.is(mtHmParse(s), m)) && mtHm(74045) === '1234+05' && mtHm(-130) === '−02+10' && mtHm(0) === '00+00'), '시간 읽기 · 쓰기 — 1234+05 · 1234:05 · 1234.5 시간 · 분 60 은 틀림 · 음수 −02+10');

    // ── 3 이전 누계 · 다음 점검 적기 → 누계 · 잔여시간 저절로 ──
    await put(p, 'oh', '1234+58'); await put(p, 'fh', '1000.5'); await put(p, 'ldg', '10'); await put(p, 'i0|what', '100시간 점검'); await put(p, 'i0|due', '1003+00');
    const b = await look(p), E = b.ls[b.tail] || {};
    const ex = await p.evaluate(r => ({ oh: mtHm(74098 + r.min.oh), fh: mtHm(60030 + r.min.fh), rem: 60180 - 60030 - r.min.fh, remS: mtHm(60180 - 60030 - r.min.fh) }), r);
    const I0 = (E.ins || [])[0] || {};
    t.ok(E.oh === 74098 && E.fh === 60030 && E.ldg === 10 && I0.due === 60180 && I0.what === '100시간 점검' && I0.basis === 'fh' && b.inp.fh === '1000+30' && b.inp.oh === '1234+58' && b.inp['i0|due'] === '1003+00',
      `칸 → 기체 ${b.tail} 에 기억(분) · 1000.5 시간은 1000+30 으로 ${JSON.stringify(E)}`);
    t.ok(b.kv[0].v === ex.oh && b.kv[1].v === ex.fh && b.kv[2].v === '11회' && b.kv[3].v === ex.remS && b.tiles[3].v === ex.remS && ex.rem > 0 && ex.rem < 600 && /cau/.test(b.tiles[3].cls) && /mt-cau/.test(b.kv[3].cls),
      `누계 OH ${b.kv[0].v} · FH ${b.kv[1].v} · Landing ${b.kv[2].v} · 잔여(FH) ${b.kv[3].v} — 10시간 안이라 노랑`);
    // 틀린 값은 알리고 그대로 둔다
    await put(p, 'oh', 'abc');
    const c = await look(p);
    await put(p, 'ldg', '2.5');
    const c2 = await look(p);
    t.ok(c.ls[c.tail].oh === 74098 && c.inp.oh === '1234+58' && /시\+분/.test(c.msg) && c2.ls[c2.tail].ldg === 10 && /정수/.test(c2.msg), `틀린 값 — 알리고 앞 값 그대로 ("${c.msg}" · "${c2.msg}")`);
    // 기준을 OH 로 → 이미 넘었음(빨강)
    await put(p, 'i0|basis', 'oh');
    const d = await look(p), exo = await p.evaluate(r => mtHm(60180 - 74098 - r.min.oh), r);
    t.ok(d.inp['i0|basis'] === 'oh' && d.ls[d.tail].ins[0].due === 60180 && /100시간 점검/.test(d.tiles[3].lab) && d.tiles[3].v === exo && /exc/.test(d.tiles[3].cls) && /mt-exc/.test(d.kv[3].cls) && /넘었/.test(d.tiles[3].sub),
      `기준 OH — 잔여 ${d.tiles[3].v}(넘음 · 빨강)`);
    await put(p, 'i0|basis', 'fh');

    // ── 4 ✓ 이 비행 반영 — 누계를 다음 비행의 이전 값으로 · 두 번 더하지 않음 · ↩ 반영 취소 ──
    await p.click('#mt-body [data-mt="hr:apply"]');
    const e = await look(p), E2 = e.ls[e.tail];
    const twice = await p.evaluate(() => mtHrApply(false));
    const e2 = await look(p);
    t.ok(E2.oh === 74098 + r.min.oh && E2.fh === 60030 + r.min.fh && E2.ldg === 11 && E2.done.includes(e.id) && e.undo && !e.apply && /반영했습니다/.test(e.msg)
      && e.kv[0].v === ex.oh && e.kv[1].v === ex.fh && e.kv[2].v === '11회' && e.inp.oh === ex.oh && e.tiles[3].v === ex.remS,
      `반영 — 이전 값이 누계가 되고 누계는 그대로(${e.inp.oh} · ${e.inp.fh} · ${e.inp.ldg}회) · "${e.msg}"`);
    t.ok(twice === false && e2.ls[e2.tail].oh === E2.oh && e2.ls[e2.tail].ldg === 11, '같은 비행은 두 번 더하지 않는다');
    await p.click('#mt-body [data-mt="hr:undo"]');
    const f = await look(p), E3 = f.ls[f.tail];
    t.ok(E3.oh === 74098 && E3.fh === 60030 && E3.ldg === 10 && !E3.done.includes(f.id) && f.apply && f.kv[2].v === '11회', `↩ 반영 취소 — 이전 값이 돌아온다 ${JSON.stringify({ oh: E3.oh, fh: E3.fh, ldg: E3.ldg })}`);
    // 이전 누계가 비었으면 반영하지 않는다(다른 기체)
    const empty = await p.evaluate(() => { const all = JSON.parse(localStorage.getItem('mtHours')), k = _mtF().tail, keep = all[k]; delete all[k]; localStorage.setItem('mtHours', JSON.stringify(all));
      const ok = mtHrApply(false), msg = document.getElementById('mt-msg').textContent; all[k] = keep; localStorage.setItem('mtHours', JSON.stringify(all)); _mtBody(); return { ok, msg }; });
    t.ok(empty.ok === false && /먼저 적으세요/.test(empty.msg), `이전 누계가 없으면 반영하지 않고 알린다 ("${empty.msg}")`);

    // ── 5 비행을 둘 열면 — 비행마다 · 합 ──
    await load(p, { ses: 8, day: [2026, 12, 3] });
    await p.click('#mt-wrap [data-mt="tab:hr"]');
    const m = await p.evaluate(() => { const w = document.getElementById('mt-body'), h = [...w.querySelectorAll('.mt-card h3')].find(x => /열어 둔 비행/.test(x.textContent));
      const tb = h && h.parentElement.querySelector('table'); return { n: _mt.F.length, head: h ? h.textContent : '', rows: tb ? tb.querySelectorAll('tr').length : 0, sum: tb ? tb.querySelector('tr:last-child').textContent : '', cur: tb ? (tb.textContent.match(/▶/g) || []).length : 0 }; });
    t.ok(m.n === 2 && /2개/.test(m.head) && m.rows === 4 && /^합/.test(m.sum) && m.cur === 1 && m.sum.includes('2'), `비행 둘 — 비행마다 · 합 ${JSON.stringify(m)}`);

    // ── 6 글씨 − 100% ＋ — 70~200% · 그림도 선명하게 · 이 기기에 기억 ──
    await p.click('#mt-wrap [data-mt="tab:ts"]');
    await until(p, () => { const c = document.querySelector('#mt-body canvas'); return !!c && c.width > 0; });
    const fz = () => p.evaluate(() => { const w = document.getElementById('mt-wrap'), b = document.getElementById('mt-body'), c = b.querySelector('canvas'), v = w.querySelector('[data-mt="fs:0"]');
      return { z: w.style.getPropertyValue('--mt-z'), cz: +getComputedStyle(b).zoom, lab: v.textContent, ls: localStorage.getItem('mtFont'), fz: _mt.fz,
        minus: w.querySelector('[data-mt="fs:-"]').disabled, plus: w.querySelector('[data-mt="fs:+"]').disabled, k: c ? c.width / c.clientWidth : 0, dpr: devicePixelRatio,
        head: +getComputedStyle(w.querySelector('.mt-fs')).zoom || 1 }; });
    const f0 = await fz();
    await p.click('#mt-wrap [data-mt="fs:+"]'); await p.click('#mt-wrap [data-mt="fs:+"]');
    await until(p, () => { const c = document.querySelector('#mt-body canvas'); return _mt.fz === 1.2 && c && Math.abs(c.width / c.clientWidth - 1.2 * devicePixelRatio) < 0.05; }, null, 5000);
    const f1 = await fz();
    t.ok(f0.lab === '100%' && f0.cz === 1 && !f0.minus && !f0.plus && f0.ls === null, `처음 100% ${JSON.stringify(f0)}`);
    t.ok(f1.lab === '120%' && f1.z === '1.2' && Math.abs(f1.cz - 1.2) < 0.001 && f1.ls === '1.2' && Math.abs(f1.k - 1.2 * f1.dpr) < 0.05 && f1.head === 1,
      `＋ 두 번 → 120% · 본문 확대 · 그림 화소도 1.2배(흐리지 않게) · 머리줄은 그대로 ${JSON.stringify(f1)}`);
    await p.click('#mt-wrap [data-mt="fs:0"]');
    const f2 = await fz();
    t.ok(f2.lab === '100%' && f2.cz === 1 && f2.ls === null, `가운데(100%)를 누르면 처음 크기 · 기억도 지움 ${JSON.stringify(f2)}`);
    for (let i = 0; i < 4; i++) await p.click('#mt-wrap [data-mt="fs:-"]', { force: true });
    const f3 = await fz();
    for (let i = 0; i < 14; i++) await p.evaluate(() => mtFont(1));
    const f4 = await fz();
    t.ok(f3.lab === '70%' && f3.minus && !f3.plus && f4.lab === '200%' && f4.plus && !f4.minus && Math.abs(f4.cz - 2) < 0.001, `끝 — 70% 에서 − 꺼짐 · 200% 에서 ＋ 꺼짐 (${f3.lab} · ${f4.lab})`);
    // 🖼 그림 저장 — 보이는 대로(150% 면 글씨가 큰 그림 · 화소 너비는 화면과 같다)
    await p.evaluate(() => mtFont(0));
    const [s1] = await Promise.all([p.waitForEvent('download', { timeout: 45000 }), p.click('#mt-wrap [data-mt="snap"]')]);
    const w1 = pngWH(fs.readFileSync(await s1.path()));
    await p.evaluate(() => { mtFont(1); mtFont(1); mtFont(1); mtFont(1); mtFont(1); });
    const [s2] = await Promise.all([p.waitForEvent('download', { timeout: 45000 }), p.click('#mt-wrap [data-mt="snap"]')]);
    const w2 = pngWH(fs.readFileSync(await s2.path()));
    t.ok(w1 && w2 && Math.abs(w2[0] - w1[0]) < w1[0] * 0.03 && w2[1] > w1[1] * 1.2, `🖼 그림 — 150% 도 화면 너비 그대로 · 글씨가 커서 길어진다(${w1 && w1.join('×')} → ${w2 && w2.join('×')})`);
    // 닫았다 다시 열어도 그 크기
    await p.keyboard.press('Escape');
    await until(p, () => { const w = document.getElementById('mt-wrap'); return !w || w.style.display !== 'flex'; });
    await open(p);
    const f5 = await fz();
    t.ok(f5.lab === '150%' && Math.abs(f5.cz - 1.5) < 0.001 && f5.ls === '1.5', `다시 열어도 150% — 이 기기에 기억 ${JSON.stringify({ lab: f5.lab, ls: f5.ls })}`);
    await p.evaluate(() => mtFont(0));
    t.eq(errs.join(' | '), '', '페이지 오류 없음');
  } finally { await p.close(); }
}
