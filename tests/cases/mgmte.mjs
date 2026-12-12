// 관리 E — 17 🆕 새 소식(js/31-help.js HELP_NEWS · newsNotify) · 18 기능 사용 횟수(js/34-infra.js useCount — 'act' · 'modal' 걸이) ·
//   19 💡 오류 보내기(diagBrief · diagReportSend → js/73-feedback.js fbOpenWith — 칸만 채우고 보내지 않는다) ·
//   20 시작 화면 쓰는 사람(js/00-gate.js roleSet · gateRole · gateLastMode · 교관이면 🎬 시나리오 창 — js/30-scenario.js)
export const name = '관리 E — 새 소식 · 사용 횟수 · 오류 보내기 · 역할';
import { frames } from '../lib/env.mjs';

const until = (p, f, arg, ms = 15000) => p.waitForFunction(f, arg, { timeout: ms, polling: 50 }).then(() => true).catch(() => false);
const gateReady = p => p.waitForFunction(() => typeof S === 'object' && S !== null && window.gateLocked === true
  && document.getElementById('gate-box').classList.contains('choose'), null, { timeout: 45000, polling: 100 });

export async function run(page, t) {
  await page.waitForFunction(() => typeof newsNotify === 'function' && typeof useCount === 'function' && typeof diagReportSend === 'function', null, { timeout: 30000 });

  // ── 17 새 소식 ──
  const n = await page.evaluate(() => {
    const o = {};
    o.sorted = HELP_NEWS.every((x, i) => i === 0 || HELP_NEWS[i - 1][0] >= x[0]) && HELP_NEWS.every(x => /^\d{4}-\d\d-\d\d$/.test(x[0]) && x[1] && x[2].length);
    lsDel('newsSeen'); o.first = newsNotify(); o.firstSeen = lsGet('newsSeen', null) === newsLatest();   // 처음 쓰는 기기는 조용히
    lsSet('newsSeen', '2000-01-01'); document.querySelectorAll('.ui-toast').forEach(e => e.remove());
    o.unseen = newsUnseen().length; o.notify = newsNotify();
    o.toast = [...document.querySelectorAll('.ui-toast')].some(e => /새 소식/.test(e.textContent));
    helpOpen('guide');
    const tab = document.querySelector('#help-tabs [data-ht="new"]');
    o.dot = !!tab && tab.classList.contains('dot');
    helpOpen('new');
    o.items = document.querySelectorAll('#help-overlay .hc-news-item').length; o.newMark = document.querySelectorAll('#help-overlay .hc-news-item.new').length;
    o.seen = lsGet('newsSeen', null) === newsLatest(); o.dotOff = !tab.classList.contains('dot');
    o.after = newsNotify();
    closeHelp();
    return o;
  });
  t.ok(n.sorted, '새 소식은 날짜 차례(새것부터) · 날짜 · 제목 · 바뀐 것이 있다');
  t.ok(n.first === 0 && n.firstSeen, '처음 쓰는 기기에는 알리지 않고 지금까지를 본 것으로 둔다');
  t.ok(n.unseen > 0 && n.notify === n.unseen && n.toast && n.dot, `안 본 소식이 있으면 켤 때 알린다(알림 줄 · 🆕 탭 점) ${JSON.stringify(n)}`);
  t.ok(n.items === n.unseen && n.newMark === n.unseen && n.seen && n.dotOff && n.after === 0, `🆕 탭을 열면 본 것으로 — 점이 지워지고 다시 알리지 않는다 ${JSON.stringify(n)}`);

  // ── 18 기능 사용 횟수 — 사람이 누른 단추(data-act) · 창 열기를 이 기기에만 센다 ──
  await page.evaluate(() => { useClear(); });
  const btn = await page.evaluate(() => {
    const b = [...document.querySelectorAll('[data-act="toggleDiag"]')].find(x => x.offsetParent !== null);
    if (b) b.setAttribute('data-mgmte', '1');
    return !!b;
  });
  if (btn) await page.click('[data-mgmte="1"]'); else await page.evaluate(() => toggleDiag());
  await until(page, () => { const w = document.getElementById('diag-wrap'); return !!w && getComputedStyle(w).display !== 'none'; });
  const u = await page.evaluate(() => {
    const c = useCounts().c, o = { act: c.toggleDiag || 0, win: c['창 diag-wrap'] || 0 };
    document.querySelectorAll('[data-act="toggleDiag"]').forEach(b => b.dispatchEvent(new MouseEvent('click', { bubbles: true })));   // 스크립트가 누른 것(isTrusted 아님)은 세지 않는다
    o.actAfterSynthetic = useCounts().c.toggleDiag || 0;
    if (!document.getElementById('diag-wrap') || document.getElementById('diag-wrap').style.display === 'none') toggleDiag();
    o.row = /자주 쓰는 기능/.test(document.getElementById('diag-wrap').textContent);
    o.text = /\[자주 쓰는 기능/.test(diagText());
    o.saved = consoleSaveFlush(), o.ls = !!lsJson('vfrUse', null);
    for (let i = 0; i < 320; i++) useCount('k' + i);
    o.cap = Object.keys(useCounts().c).length;
    return o;
  });
  t.ok((!btn || u.act === 1) && u.win >= 1 && u.actAfterSynthetic === u.act, `사람이 누른 단추 · 창을 센다(스크립트 클릭은 세지 않는다) ${JSON.stringify(u)} · 단추 ${btn}`);
  t.ok(u.row && u.text && u.ls, '🩺 진단 창과 진단 기록에 자주 쓰는 기능 · localStorage vfrUse 에 모아 쓴다');
  t.ok(u.cap <= 300, `센 이름은 300개까지(적게 쓴 것부터 버린다) — ${u.cap}`);

  // ── 19 💡 오류 보내기 — 진단 요약을 건의사항 '오류 · 고장' 칸에 채운다(보내지 않는다) ──
  const r = await page.evaluate(() => {
    let sent = 0; const f0 = window.fetch; window.fetch = (...a) => { sent++; return f0(...a); };
    const prevMq = typeof fbSend === 'function' ? fbSend : null; let fbSent = 0;
    if (prevMq) window.fbSend = (...a) => { fbSent++; };
    const brief = diagBrief();
    document.querySelector('#diag-wrap [data-diag="report"]').click();
    const w = document.getElementById('fb-wrap');
    const o = { open: !!w && w.style.display !== 'none', diagClosed: document.getElementById('diag-wrap').style.display === 'none',
      cat: (w.querySelector('[data-fbv="cat"]') || {}).value, text: (w.querySelector('[data-fbv="text"]') || {}).value || '',
      brief: brief.slice(0, 40), noName: !/vfrUse|자주 쓰는 기능/.test(brief) };
    o.same = o.text === brief.slice(0, o.text.length) && o.text.length > 20;
    window.fetch = f0; if (prevMq) window.fbSend = prevMq;
    o.fbSent = fbSent; o.sent = sent;
    fbClose();
    return o;
  });
  t.ok(r.open && r.diagClosed && r.cat === '오류 · 고장' && r.same && /^\[오류 보고\]/.test(r.text), `💡 오류 보내기 — 진단 창을 닫고 건의사항 '오류 · 고장' 칸에 요약을 채운다 ${JSON.stringify({ ...r, text: r.text.slice(0, 40) })}`);
  t.ok(r.fbSent === 0 && r.noName, '채우기만 하고 보내지 않는다 · 요약에 사용 횟수는 넣지 않는다');

  // ── 20 시작 화면 쓰는 사람 ──
  const url = page.url();
  const p = await page.context().browser().newPage({ viewport: { width: 1280, height: 860 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  try {
    // 새 창(새 맥락)이라 gateRole · gateLastMode 는 처음부터 비어 있다 — 처음 화면은 주소 ?choose=1 로 연다
    //   (예전에는 sessionStorage 표시로 '처음 한 번만' 저장소를 지웠는데, 부하가 있으면 다시 열 때 그 표시가 사라져 역할 · 지난번 화면까지 지웠다)
    await p.addInitScript(() => { if (window.top !== window) return; try { sessionStorage.setItem('vfrUnlocked', '1'); } catch (e) { /* 그만 */ } });
    const first = (u => { u.searchParams.set('choose', '1'); return u.toString(); })(new URL(url));
    await p.goto(first, { waitUntil: 'domcontentloaded', timeout: 60000 }); await gateReady(p);
    const g = await p.evaluate(() => {
      const box = document.getElementById('gate-mode'), btns = [...box.querySelectorAll('.gate-role-btn')];
      const o = { n: btns.length, def: box.classList.contains('role-pilot') && btns.find(b => b.dataset.role === 'pilot').getAttribute('aria-checked') === 'true',
        top: document.getElementById('gate-role').getBoundingClientRect().top <= Math.min(...[...box.querySelectorAll('.gate-mode-btn')].map(b => b.getBoundingClientRect().top)),
        hint: document.getElementById('gate-role-hint').textContent.length > 0, noLast: !box.querySelector('.gate-mode-btn.last') };
      btns.find(b => b.dataset.role === 'maint').click();
      const m = document.getElementById('gate-maint'), firstMode = Math.min(...[...box.querySelectorAll('.gate-mode-btn')].map(b => b.getBoundingClientRect().top));
      o.maint = box.classList.contains('role-maint') && !box.classList.contains('role-pilot') && localStorage.getItem('gateRole') !== null
        && m.getBoundingClientRect().top < firstMode && /HUMS|MAINTENANCE/.test(document.getElementById('gate-role-hint').textContent);
      o.stillLocked = window.gateLocked === true;   // 역할을 골라도 들어가지 않는다
      btns.find(b => b.dataset.role === 'instr').click();
      o.instr = box.classList.contains('role-instr') && lsGet('gateRole', '') === 'instr';
      return o;
    });
    t.ok(g.n === 3 && g.def && g.top && g.hint && g.noLast, `화면 고르기 맨 위에 쓰는 사람 셋 — 처음은 조종 훈련 ${JSON.stringify(g)}`);
    t.ok(g.maint && g.stillLocked, '🔧 정비를 고르면 MAINTENANCE 가 비행 화면보다 앞에 · 고르기만으로는 들어가지 않는다');
    t.ok(g.instr, '🎓 교관을 고르면 기억한다(gateRole)');
    // 교관으로 PC 화면에 들어가면 — 앱이 뜬 뒤 🎬 시나리오 창이 한 번 열린다 · 지난번 화면을 기억한다
    await p.evaluate(() => document.getElementById('gate-mode-pc').click());
    const opened = await until(p, () => !window.gateLocked && !!window.vfrStartDone && (() => { const w = document.getElementById('scn-wrap'); return !!w && getComputedStyle(w).display !== 'none'; })(), null, 20000);
    const s = await p.evaluate(() => ({ role: sessionStorage.getItem('vfrRole'), last: lsGet('gateLastMode', null) }));
    t.ok(opened && s.role === null && s.last === 'pc', `교관 — 들어가면 🎬 시나리오 창이 열린다(한 번 · vfrRole 은 지운다) · 지난번 화면 pc ${JSON.stringify(s)} · ${opened}`);
    // 처음 화면으로 다시 오면 — 고른 역할 그대로 · 지난번 화면에 표시 · Enter 가 그 단추로
    //   (새로 고치기 직전에 쓴 저장소는 부하가 있으면 늦게 닿는다 — 시작 잠금 검사와 같이 몇 박자 뒤 · 주소 ?choose=1 로 다시 연다)
    await frames(p, 6);
    const again = await p.evaluate(() => { sessionStorage.setItem('vfrChooseAgain', '1'); const u = new URL(location.href); u.searchParams.set('choose', '1'); return u.toString(); });
    await p.goto(again, { waitUntil: 'domcontentloaded', timeout: 60000 }); await gateReady(p);
    const a = await p.evaluate(() => ({ instr: document.getElementById('gate-mode').classList.contains('role-instr'),
      last: [...document.querySelectorAll('.gate-mode-btn.last')].map(b => b.dataset.mode).join(','), focus: document.activeElement && document.activeElement.dataset.mode,
      mark: (b => b ? getComputedStyle(b, '::after').content : `(없음 — 저장 ${lsGet('gateLastMode', null)})`)(document.querySelector('.gate-mode-btn.last b')) }));
    t.ok(a.instr && a.last === 'pc' && a.focus === 'pc' && /지난번/.test(a.mark), `다시 오면 — 역할 그대로 · 지난번 화면 표시 · 포커스 ${JSON.stringify(a)}`);
    t.ok(!errs.length, `시작 화면 오류 없음 ${errs.join(' | ')}`);
  } finally { await p.close(); }
}
