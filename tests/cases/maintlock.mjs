// 🔧 HUMS 분석 — 🔒 기록 비밀번호 · 🗑 골라 지우기 · 🌐 비행시간 웹 남기기(js/80k-maint-lock.js)
//   HUMS 를 고르면(사람이 연 길 — _mtLoad ask) 기록 비밀번호를 먼저 묻는다: 처음이면 두 번 넣어 정하고, 다음부터는 맞아야 저장한다(그만두면 보기만).
//   지울 때는 그 비밀번호를 알아야 지운다(하나든 ☑ 여럿이든 한 번). 비밀번호는 PBKDF2 지문만 남는다(글 그대로는 어디에도 없다).
//   비행시간 표는 공유 비밀번호로 암호화해 인터넷 중계에 남긴다 — 다른 기기(비운 저장소)가 같은 비밀번호를 넣으면 받는다(검사는 가짜 중계 fakeLink).
//   비밀번호는 검사마다 무작위로 만든다(코드에 적지 않는다) · 실제 HUMS 자료는 쓰지 않는다 — humsFakeMake(가짜 MFLIT).
export const name = '정비 기록 비밀번호 · 비행시간 웹';
import { fakeLink } from './team.mjs';

const ready = p => p.waitForFunction(() => typeof S === 'object' && S !== null && !!document.getElementById('gate-maint'), null, { timeout: 45000, polling: 100 });
const until = (p, f, arg, ms = 15000) => p.waitForFunction(f, arg, { timeout: ms, polling: 50 }).then(() => true).catch(() => false);
const rnd = c => c + Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
// 사람이 고른 HUMS — 기다리지 않고 시작해(비밀번호 창이 뜬다) 끝은 window.__ld 로 받는다
const loadAsk = (p, o) => p.evaluate(o => { const f = humsFakeMake(o); window.__ld = _mtLoad([new File([f.u8], 'MFLIT.HSD'), new File([f.ident], 'IDENT.HSD')], { ask: true }); }, o);
// 묻는 창 하나에 답하기 — 글(비밀번호) · true(확인만) · null(취소) → 창의 글
async function answer(p, v) {
  const d = await p.waitForSelector('.ui-dlg', { timeout: 15000 }), msg = await d.$eval('.ui-dlg-msg', e => e.textContent);
  if (v === null) await d.$eval('.ui-dlg-btns button:not(.ui-dlg-ok)', b => b.click());
  else { if (v !== true) await d.$eval('.ui-dlg-in', (e, x) => { e.value = x; }, v); await d.$eval('.ui-dlg-ok', b => b.click()); }
  await d.waitForElementState('hidden');
  return msg;
}

export async function run(page, t) {
  const url = page.url();
  const ctx = await page.context().browser().newContext({ viewport: { width: 1280, height: 860 } });   // 새 저장소(보관함 · 비밀번호가 비어 있다)
  const errs = [];
  try {
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { if (window.top !== window) return; try { sessionStorage.setItem('vfrUnlocked', '1'); sessionStorage.setItem('vfrChooseAgain', '1'); } catch (e) { /* 저장소 없음 */ } });
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await ready(p);
    await p.click('#gate-ac .gate-ac-btn[data-ac="aw189"]'); await p.click('#gate-maint');
    t.ok(await until(p, () => { const w = document.getElementById('mt-wrap'); return typeof mtRecDelMany === 'function' && !!w && w.style.display === 'flex'; }, null, 30000), '🔧 HUMS 분석이 뜬다(비밀번호 파일도 함께 읽음)');
    const pw = rnd('p'), pw2 = rnd('q'), bad = rnd('z');

    // ── 1 처음 — 비밀번호를 정한다(두 번) · 저장한 비행에 잠금 · 지문만 남는다 ──
    await loadAsk(p, { ses: 7, day: [2026, 12, 4] });
    const m1 = await answer(p, pw), m2 = await answer(p, pw);
    const n1 = await p.evaluate(() => window.__ld);
    const a = await p.evaluate(pw => { const L = mtPwLock(), m = mtStoreList()[0] || {};
      let all = ''; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); all += k + (localStorage.getItem(k) || ''); }
      return { L: !!L && /^[0-9a-f]{64}$/.test(L.h), same: !!m.lock && m.lock.h === (L || {}).h, n: mtStoreList().length, plain: all.includes(pw) }; }, pw);
    t.ok(/정하세요/.test(m1) && /한 번 더/.test(m2) && n1 === 1 && a.L && a.same && a.n === 1 && !a.plain, `처음 열면 기록 비밀번호를 정한다(두 번) — 비행에 잠금 · 지문만(글 그대로 없음) ${JSON.stringify(a)}`);

    // ── 2 다음 — 틀리면 다시 묻고 · 맞으면 저장 · 그만두면 보기만(저장 안 함) ──
    await loadAsk(p, { ses: 8, day: [2026, 12, 4], hour: 14 });
    const w1 = await answer(p, bad), w2 = await answer(p, pw);
    await p.evaluate(() => window.__ld);
    await loadAsk(p, { ses: 9, day: [2026, 12, 6] });
    await answer(p, null);
    await p.evaluate(() => window.__ld);
    const b = await p.evaluate(() => ({ F: _mt.F.length, n: mtStoreList().length, lk: mtStoreList().every(m => m.lock && m.lock.h === mtPwLock().h), msg: document.getElementById('mt-msg').textContent }));
    t.ok(/넣으세요/.test(w1) && /맞지 않습니다\(1\/3\)/.test(w2) && b.n === 2 && b.lk, `틀리면 다시 묻고(${w2.split('\n').pop()}) 맞으면 잠가 저장 — 보관함 ${b.n}`);
    t.ok(b.F === 3 && /저장하지 못했습니다/.test(b.msg) && /비밀번호/.test(b.msg), `비밀번호를 그만두면 보기만 하고 저장하지 않는다 — 열린 비행 ${b.F} · "${b.msg.slice(-60)}"`);

    // ── 3 📅 기록 조회 — 🔒 표시 · 틀린 비밀번호로는 못 지운다 · ☑ 모두 고르기 → 고른 것 지우기(비밀번호 한 번) ──
    await p.click('#mt-wrap [data-mt="tab:ar"]');
    await p.click('#mt-wrap [data-mt="ar:d:2026-12-04"]');
    const c = await p.evaluate(() => { const B = document.getElementById('mt-body');
      return { ck: B.querySelectorAll('.mt-ar-list input[data-mtck]').length, all: !!B.querySelector('input[data-mt="ar:sel:all"]'), xs: !!B.querySelector('[data-mt="ar:sel:xs"]'), lock: (B.querySelector('.mt-ar-list').textContent.match(/🔒/g) || []).length, txt: B.textContent }; });
    t.ok(c.ck === 2 && c.all && c.xs && c.lock === 2 && /기록 비밀번호 걸림/.test(c.txt), `그날 비행 ${c.ck}개에 ☑ · 모두 고르기 · 🗑 고른 것 지우기 · 🔒 ${c.lock}`);
    await p.click('#mt-wrap [data-mt^="ar:x:"]');
    const x1 = await answer(p, bad);
    await until(p, () => /맞지 않아 지우지 않았습니다/.test(document.getElementById('mt-msg').textContent));
    const d = await p.evaluate(() => ({ n: mtStoreList().length, trend: mtTrendAll().length }));
    t.ok(/비행 기록 1개를 지웁니다/.test(x1) && d.n === 2 && d.trend === 2, `틀린 비밀번호로는 지우지 못한다 — 보관함 ${d.n} · 추세 ${d.trend}`);
    await p.click('#mt-wrap input[data-mt="ar:sel:all"]');
    const on = await until(p, () => { const L = [...document.querySelectorAll('#mt-body .mt-ar-list input[data-mtck]')]; return L.length > 0 && L.every(e => e.checked); });   // 고르기는 위임 처리 — 다음 박자에 걸릴 수 있다
    await p.click('#mt-wrap [data-mt="ar:sel:xs"]');
    const x2 = await answer(p, pw);
    // 보관함이 0 이 되는 것(마지막 지우기 안)과 '지웠습니다' 알림(그 뒤 한 박자)은 따로 온다 — 둘 다 기다린다(부하 때 알림 전에 읽던 것)
    await until(p, () => mtStoreList().length === 0 && /지웠습니다/.test(document.getElementById('mt-msg').textContent));
    const e = await p.evaluate(() => ({ n: mtStoreList().length, trend: mtTrendAll().length, msg: document.getElementById('mt-msg').textContent }));
    t.ok(on && /비행 기록 2개를 지웁니다/.test(x2) && e.n === 0 && e.trend === 0 && /2개를 지웠습니다/.test(e.msg), `☑ 모두 고르고 한꺼번에 지운다(비밀번호 한 번) — 보관함 ${e.n} · 추세 ${e.trend}`);

    // ── 4 🔑 비밀번호 바꾸기 — 지금 것을 알아야 · 새것 두 번 ──
    const h0 = await p.evaluate(() => mtPwLock().h);
    await p.click('#mt-wrap [data-mt="ar:sel:pw"]');
    await answer(p, pw); await answer(p, pw2); await answer(p, pw2);
    const pwOk = await until(p, h0 => { const L = mtPwLock(); return !!L && L.h !== h0 && /바꿨습니다/.test(document.getElementById('mt-msg').textContent); }, h0);   // 바꾸는 동안은 잠깐 비어 있다
    t.ok(pwOk, '🔑 지금 비밀번호를 넣고 새 비밀번호로 바꾼다');

    // ── 5 🌐 비행시간 웹 남기기 — 적은 누계를 암호화해 남기고, 비운 기기가 같은 비밀번호로 받는다 ──
    await p.evaluate(fakeLink);
    const sp = rnd('w'), sp2 = rnd('v');
    await p.click('#mt-wrap [data-mt="tab:hr"]');
    for (const [k, v] of [['oh', '100+00'], ['fh', '90+30'], ['ldg', '50']]) await p.evaluate(([k, v]) => { const i = document.querySelector(`#mt-body [data-mthr="${k}"]`); i.value = v; i.dispatchEvent(new Event('change', { bubbles: true })); }, [k, v]);
    const tail = await p.evaluate(() => _mtF().tail);
    await p.click('#mt-wrap [data-mt="tab:ar"]');
    const f = await p.evaluate(() => (document.querySelector('#mt-body .mt-hrw') || {}).textContent || '');
    t.ok(f.includes(tail) && /100\+00/.test(f) && /90\+30/.test(f) && /웹 남기기 꺼짐/.test(f), `📅 기록 조회에 호기별 비행시간 · 잔여(비행을 열지 않아도) — ${tail}`);
    await p.click('#mt-wrap [data-mt="ar:sy:on"]');
    await answer(p, sp);
    await until(p, () => window.__tmPubs.length > 0, null, 20000);
    const g = await p.evaluate(([sp, tail]) => { const x = window.__tmPubs[0] || {}; return { tp: x.t, ret: x.retain, plain: (x.text || '').includes(tail) || (x.text || '').includes('6000') || (x.t || '').includes(sp), cfg: localStorage.getItem('mtSync') || '' }; }, [sp, tail]);
    t.ok(/^shinesong\/mthr\/v1\/[0-9a-f]{32}$/.test(g.tp) && g.ret && !g.plain && !g.cfg.includes(sp), `켜면 암호화해 남긴다(남김 글 · 주제도 비밀번호에서) — ${g.tp}`);
    // 다른 기기 — 비행시간 · 설정을 비우고 같은 비밀번호를 넣으면 받는다
    await p.evaluate(() => { mtSyncClick('off'); localStorage.removeItem('mtHours'); _mtBody(); });
    await p.click('#mt-wrap [data-mt="ar:sy:on"]');
    await answer(p, sp);
    const got = await until(p, tail => { const h = (lsJson('mtHours', {}) || {})[tail]; return !!h && h.oh === 6000 && h.fh === 5430 && h.ldg === 50; }, tail, 20000);
    await until(p, () => /받음/.test((document.querySelector('#mt-body .mt-hrw') || {}).textContent || ''));
    const h = await p.evaluate(() => (document.querySelector('#mt-body .mt-hrw') || {}).textContent || '');
    t.ok(got && /100\+00/.test(h) && /웹 남기기 켬/.test(h), `비운 기기가 같은 비밀번호로 비행시간을 받는다 — OH 100+00 · FH 90+30 · Landing 50`);
    // 다른 비밀번호 — 다른 주제라 아무것도 받지 못한다
    const k0 = await p.evaluate(() => { mtSyncClick('off'); localStorage.removeItem('mtHours'); _mtBody(); return window.__tmPubs.length; });
    await p.click('#mt-wrap [data-mt="ar:sy:on"]');
    await answer(p, sp2);
    await until(p, k0 => window.__tmPubs.length > k0, k0, 20000);
    const i = await p.evaluate(tp => ({ other: window.__tmPubs[window.__tmPubs.length - 1].t !== tp, empty: !Object.keys(lsJson('mtHours', {}) || {}).length }), g.tp);
    t.ok(i.other && i.empty, '다른 비밀번호는 다른 주제 — 남은 비행시간을 받지 못한다');
    await p.evaluate(() => { mtSyncClick('off'); delete window._teamLinkFactory; });
    t.eq(errs.join(' | '), '', '페이지 오류 없음');
  } finally { await ctx.close(); }
}
