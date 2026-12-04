// 묶음 6 — 관리
//   26 큰 파일 나누기 — CDU TRACK & POINT(09d) · S-92 콘솔 둘째 조각(63f) · 팬더 하부 콘솔 둘째 조각(48f)
//   27 오프라인 첫 안내(67-offline.js) · 28 설정 QR 옮기기(58-help-qr.js — 옮기는 것 · 빠지는 것 · 도구 메뉴)
//   29 오류 자동 기록(34-infra.js — 이 기기에 남김 · 지난 실행 오류 · 파일로 저장)
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib/env.mjs';
export const name = '관리 묶음 6';

export async function run(page, t) {
  // ── 26 ──
  const kb = f => fs.statSync(path.join(ROOT, 'js', f)).size / 1024;
  const sz = { b: kb('09b-cdu-screens.js'), d: kb('09d-cdu-track.js'), s1: kb('63b-s92con.js'), s2: kb('63f-s92con-ped.js'), p1: kb('48d-panther-lowcon.js'), p2: kb('48f-panther-lowcon-op.js') };
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const order = (a, b) => html.indexOf(a) > 0 && html.indexOf(a) < html.indexOf(b);
  t.ok(sz.b < 205 && Math.max(sz.s1, sz.s2, sz.p1, sz.p2) < 80 && order('09d-cdu-track.js', '09b-cdu-screens.js') && order('63b-s92con.js', '63f-s92con-ped.js') && order('48d-panther-lowcon.js', '48f-panther-lowcon-op.js')
    && ['09d-cdu-track.js', '63f-s92con-ped.js', '48f-panther-lowcon-op.js', '67-offline.js'].every(f => sw.includes(`'./js/${f}'`)),
    `26 큰 파일 나누기 — CDU 화면 ${sz.b.toFixed(0)}KB(+트랙 ${sz.d.toFixed(0)}) · S-92 콘솔 ${sz.s1.toFixed(0)}+${sz.s2.toFixed(0)} · 팬더 하부 ${sz.p1.toFixed(0)}+${sz.p2.toFixed(0)}KB · 읽는 순서 · 오프라인 목록`);
  t.ok(/data-ac="s92"/.test(html.split('63f-s92con-ped.js')[1].slice(0, 60)) && /data-ac="as565"/.test(html.split('48f-panther-lowcon-op.js')[1].slice(0, 60)),
    '26 기종 전용 둘째 조각은 그 기종일 때만 읽는다(data-ac)');
  const TP = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    selectPanel('right', 'cdu'); await w(150);
    const o = { fn: typeof renderTrackPointScreen === 'function' && typeof tpSetTab === 'function' && typeof _tpRenderMapPoints === 'function' };
    switchMode('TRACKPOINT'); await w(100);
    o.mode = cduMode(); o.body = (document.getElementById('mainContentArea') || {}).textContent || '';
    tpSetTab('TRACK'); await w(100); o.track = cduMode() === 'TRACKPOINT';
    tpSetTab('POINT'); switchMode('HOME'); selectPanel('right', 'map');
    return o;
  });
  t.ok(TP.fn && TP.mode === 'TRACKPOINT' && TP.body.length > 20 && TP.track, `26 CDU TRACK & POINT(떼어 낸 파일) — 화면 · 탭이 그대로 돈다(${TP.body.slice(0, 30).trim()}…)`);

  // ── 27 ──
  const O = await page.evaluate(async () => {
    const keep = localStorage.getItem(OFFN_KEY);
    localStorage.removeItem(OFFN_KEY);
    const o = { autoTest: offlineNoteAuto() };               // 자동 검사에서는 저절로 띄우지 않는다
    o.auto = offlineNoteAuto(true); await new Promise(r => setTimeout(r, 300));
    const w = document.getElementById('offn-wrap');
    o.open = !!w && w.style.display === 'flex' && getComputedStyle(w).position === 'fixed';
    o.txt = w ? w.textContent : '';
    w.querySelector('[data-offn="ok"]').click();
    o.closed = w.style.display === 'none'; o.seen = offlineNoteSeen(); o.again = offlineNoteAuto(true);
    o.tool = TOOLS.some(x => x[1] === 'toggleOfflineNote') && FIND_ITEMS.some(x => x[1] === 'toggleOfflineNote');
    if (keep === null) localStorage.removeItem(OFFN_KEY); else localStorage.setItem(OFFN_KEY, keep);
    return o;
  });
  t.ok(!O.autoTest && O.auto && O.open && /앱 파일/.test(O.txt) && /위성 지도/.test(O.txt) && /실시간 기상/.test(O.txt),
    '27 오프라인 첫 안내 — 앱 파일 · 받아 둔 지도 · 인터넷이 있어야 하는 것(자동 검사에서는 저절로 뜨지 않는다)');
  t.ok(O.closed && O.seen && !O.again && O.tool, '27 알겠습니다 → 다시 뜨지 않는다 · 🧰 도구 · 기능 찾기에서 다시 본다');

  // ── 28 ──
  const Q = await page.evaluate(async () => {
    localStorage.setItem('sqrBigTest', 'x'.repeat(5000));          // 4,000자 넘는 항목 — QR 로는 옮기지 않는다
    const r = await sqrShow(); const w = document.getElementById('sqr-wrap');
    const o = { parts: r.parts.length, txt: w.textContent, left: sqrLeftOut(), tool: TOOLS.some(x => x[1] === 'sqrShow') && FIND_ITEMS.some(x => x[1] === 'sqrShow') };
    w.style.display = 'none'; localStorage.removeItem('sqrBigTest');
    return o;
  });
  t.ok(Q.parts >= 1 && /옮기는 것 —/.test(Q.txt) && /빠지는 것/.test(Q.txt) && Q.left.includes('sqrBigTest') && /sqrBigTest/.test(Q.txt) && Q.tool,
    `28 설정 QR 옮기기 — QR ${Q.parts}장 · 옮기는 것 · 빠지는 것(${Q.left.length}) · 🧰 도구 · 기능 찾기`);

  // ── 29 ──
  const E = await page.evaluate(() => {
    const n0 = _DIAG_ERR.length;
    window.dispatchEvent(new ErrorEvent('error', { message: 'diag-test-boom', filename: 'http://x/js/99-test.js', lineno: 7 }));
    diagLogSave();
    const saved = JSON.parse(localStorage.getItem(DIAG_LOG_KEY) || '[]');
    const o = { got: _DIAG_ERR.length === n0 + 1 && /diag-test-boom/.test(_DIAG_ERR[_DIAG_ERR.length - 1].msg),
      saved: saved.some(e => e.msg === 'diag-test-boom' && e.at === '99-test.js:7' && e.v && e.ac !== undefined),
      txt: /\[지난 실행 오류 \d+\]/.test(diagText()) && /diag-test-boom/.test(diagText()),
      name: diagFileName(new Date(2026, 11, 4, 9, 5)), skip: SET_SKIP.test(DIAG_LOG_KEY) };
    toggleDiag(); const w = document.getElementById('diag-wrap');
    o.ui = !!w.querySelector('[data-diag="save"]') && /지난 실행에서 남은 오류/.test(w.textContent);
    // 지우기 — 이 기기에 남긴 것까지
    w.querySelector('[data-diag="clear"]').click(); o.cleared = !localStorage.getItem(DIAG_LOG_KEY) && _DIAG_ERR.length === 0;
    w.style.display = 'none';
    return o;
  });
  t.ok(E.got && E.saved && E.txt, '29 화면 오류를 진단 기록에 · 이 기기에도 남긴다(판 · 기종과 함께) · 진단 글에 함께');
  t.ok(E.name === 'shinesong-diag-20261204-0905.txt' && E.skip && E.ui && E.cleared, `29 💾 파일로 저장(${E.name}) · 설정 옮기기에는 빠진다 · 지우면 남긴 것까지`);

  const errs = (page.errors || []).filter(e => !/Failed to fetch|NetworkError|tile|WebGL|webgl/i.test(e));
  t.ok(errs.length === 0, '오류 없음' + (errs.length ? ' — ' + errs.slice(0, 2).join(' / ') : ''));
}
