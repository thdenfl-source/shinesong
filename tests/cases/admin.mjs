// 관리 6 · 7 · 8 · 9 · 19 · 20 — 고지 · AIRAC · 자료 출처 · NOTAM 신선도 · 훈련 기록부 · 전체 백업
export const name = '관리 기록부 · AIRAC · 자료 출처 · 백업';
import fs from 'node:fs';
import path from 'node:path';

export async function run(page, t) {
  await page.waitForFunction(() => typeof airacAt === 'function' && typeof toggleTrainLog === 'function' && typeof AIP_META !== 'undefined', null, { timeout: 30000 });

  // ── ⑦ AIRAC — 알려진 발효일과 맞나 ──
  const ac = await page.evaluate(() => [
    airacAt(Date.UTC(2025, 0, 23, 1)), airacAt(Date.UTC(2026, 0, 22, 1)), airacAt(Date.UTC(2026, 11, 3)), airacAt(Date.UTC(2026, 0, 21)),
  ].map(a => ({ id: a.id, eff: new Date(a.eff).toISOString().slice(0, 10) })));
  t.ok(ac[0].id === '2501' && ac[0].eff === '2025-01-23' && ac[1].id === '2601' && ac[1].eff === '2026-01-22', `AIRAC — 2501 2025-01-23 · 2601 2026-01-22 (${ac[0].id} ${ac[0].eff} · ${ac[1].id} ${ac[1].eff})`);
  t.ok(ac[2].id === '2612' && ac[2].eff === '2026-11-26' && ac[3].id === '2513', `AIRAC — 2026-12-03 은 2612(11-26 발효) · 2026-01-21 은 2513 (${ac[2].id} · ${ac[3].id})`);

  // ── ⑧ 자료 출처 — js/data 파일마다 줄이 있다 ──
  const files = fs.readdirSync(path.resolve('js/data')).filter(f => f.endsWith('.js') && f !== 'aip-meta.js');
  const meta = await page.evaluate(() => AIP_META.map(m => m.file));
  const miss = files.filter(f => !meta.includes(f));
  t.ok(!miss.length, `자료 출처 표 — js/data ${files.length}개 파일 모두 줄이 있다${miss.length ? ' (빠짐: ' + miss.join(', ') + ')' : ''}`);
  const st = await page.evaluate(() => {
    const save = AIP_META.map(m => m.checked);
    const cur = airacAt();
    AIP_META.forEach(m => { m.checked = ''; }); const a = aipMetaStatus();
    AIP_META[0].checked = new Date(cur.eff + 864e5).toISOString().slice(0, 10); AIP_META[1].checked = new Date(cur.eff - 60 * 864e5).toISOString().slice(0, 10);
    const b = aipMetaStatus();
    localStorage.removeItem('airacSeen');
    const c1 = adminAiracCheck(false), c2 = adminAiracCheck(false);
    const pubN = AIP_META.filter(m => m.aip === false).length, aipOld = aipMetaStatus().filter(m => m.aip !== false && (m.behind == null || m.behind > 0)).length, oldN = aipMetaOld().length;
    AIP_META.forEach((m, i) => { m.checked = save[i]; });
    toggleAdminInfo(); const w = document.getElementById('adm-wrap');
    const r = { pubN, aipOld, oldN, c1old: c1.old, none: a.every(m => m.behind == null), now: b[0].behind, old: b[1].behind, c1: c1.shown, c2: c2.shown, rows: w.querySelectorAll('.adm-t tr').length, notice: /훈련 · 연습용 비공식/.test(w.textContent), airac: w.textContent.includes(cur.id) };
    w.style.display = 'none';
    return r;
  });
  t.ok(st.oldN === st.aipOld, `aipMetaOld — 이번 주기에 확인 안 된 AIP 자료 ${st.oldN}개(주기 알림 · 메뉴 ⚠ · CI 노란 경고가 같은 셈 — 개선 17)`);
  t.ok(st.pubN >= 1 && st.c1old === st.aipOld, `공개 자료(aip:false ${st.pubN}개)는 AIRAC 알림 수(${st.c1old})에서 빠진다`);
  t.ok(st.none && st.now === 0 && st.old >= 2, `확인일 — 없으면 '기록 없음' · 이번 주기 0 · 60일 전은 ${st.old}주기 지남`);
  t.ok(st.c1 === true && st.c2 === false, 'AIRAC 알림 — 주기마다 한 번만');
  t.ok(st.rows === files.length + 1 && st.notice && st.airac, `📚 창 — 자료 ${st.rows - 1}줄 · 지금 주기 · 고지`);

  // ── ⑨ NOTAM — 오래된 자료면 단추에 표시 · 조용히 다시 받기는 창을 열지 않는다 ──
  const nt = await page.evaluate(async () => {
    const r = {};
    const old = { generated: new Date(Date.now() - 9 * 3600e3).toISOString(), notams: [] };
    _notamDraw(old, { quiet: true });
    r.stale = document.getElementById('notam-btn').classList.contains('stale');
    r.panelOpen = document.getElementById('notam-panel').classList.contains('open');
    r.fresh = notamFreshness().stale;
    _notamDraw({ generated: new Date().toISOString(), notams: [] }, { quiet: true });
    r.cleared = !document.getElementById('notam-btn').classList.contains('stale');
    _notamClear(); _notamSetActive(false); _notamBtnMark();
    return r;
  });
  t.ok(nt.stale && nt.fresh && nt.cleared && !nt.panelOpen, `NOTAM — 9시간 전 자료는 단추에 표시 · 새 자료면 지운다 · 조용히 받으면 창은 닫힌 채 (${JSON.stringify(nt)})`);

  // ── ⑲ 훈련 · 평가 기록부 ──
  const tl = await page.evaluate(() => {
    const r = {};
    localStorage.removeItem('trainLog');
    fdrClear(); fdr.on = true;
    for (let i = 0; i < 120; i++) fdr.rows.push({ t: i, lat: 37, lon: 126, alt: i < 60 ? 500 : 0, ias: 60, hdg: 90, vs: i === 59 ? -400 : 0, tq: 60, nr: 100, bnk: 0, pit: 0, gnd: i >= 60, modes: '', eng: '' });
    fdrNote('오토로테이션 착지 — 좋음 · 강하 300fpm', '');
    fdrNote('토크 한계 넘음', 'err');
    toggleTrainLog();
    const w = document.getElementById('tlog-wrap');
    r.open = w.style.display === 'flex';
    r.noName = tlogAdd({ trainee: '' });
    w.querySelector('[data-tlv="trainee"]').value = '교육생가';
    w.querySelector('[data-tlv="instructor"]').value = '평가관나';
    w.querySelector('[data-tlv="subject"]').value = '비상절차, "오토"';
    w.querySelector('input[name="tl-res"][value="S"]').checked = true;
    w.querySelector('[data-tl="add"]').click();
    tlogAdd({ trainee: '교육생다', subject: '해상 호버', result: 'U' });
    const a = tlogList(); r.n = a.length; r.rec = a[1];
    _tlogRender(); r.items = w.querySelectorAll('.tl-item').length;
    r.filter = tlogFilter('교육생가').length;
    r.csv = tlogCsv(tlogFilter('교육생가'));
    r.html = tlogReport('교육생가');
    r.last = JSON.parse(localStorage.getItem('tlogLast') || '{}');
    tlogDelete(a[0].id); r.afterDel = tlogList().length;
    w.style.display = 'none'; fdrClear();
    return r;
  });
  t.ok(tl.open && tl.noName === null, '기록부 창 — 열린다 · 이름 없으면 올리지 않는다');
  t.ok(tl.n === 2 && tl.rec.trainee === '교육생가' && tl.rec.instructor === '평가관나' && tl.rec.result === 'S' && tl.rec.landings === 1 && tl.rec.hard === 1 && tl.rec.exceed === 1 && tl.rec.ev.length === 2,
    `기록 한 건 — 교육생 · 교관 · 판정 · 착륙 ${tl.rec.landings}(거친 ${tl.rec.hard}) · 한계 ${tl.rec.exceed} · 사건 ${tl.rec.ev.length}`);
  t.ok(tl.items === 2 && tl.filter === 1, `목록 ${tl.items}건 · 이름으로 거르기 ${tl.filter}건`);
  t.ok(tl.csv.charCodeAt(0) === 0xFEFF && /"비상절차, ""오토"""/.test(tl.csv) && tl.csv.split('\r\n').length === 2 && /만족/.test(tl.csv), 'CSV — BOM · 쉼표/따옴표 감싸기 · 한 줄');
  t.ok(tl.html && /훈련 · 평가 기록부/.test(tl.html) && /교육생가/.test(tl.html) && !/교육생다/.test(tl.html) && /서명/.test(tl.html), '기록부 인쇄 — 거른 교육생만 · 서명란');
  t.ok(tl.last.trainee === '교육생다' && tl.afterDel === 1, '마지막 이름을 기억 · 지우기');

  // ── ⑳ 전체 백업 — 기록부가 들어가고 · 백업 시각 · 알림 · 설정 창 줄 ──
  const bk = await page.evaluate(async () => {
    const r = {};
    localStorage.removeItem('backupLastAt'); localStorage.removeItem('backupNag');
    const b0 = await backupStatus(); r.never = b0.last === 0 && b0.newer >= 1;   // 기록부(+ 기능 12 — 기록부에 올리며 강평 비행도 저장하면 저장 비행)
    const n1 = await adminBackupRemind(false), n2 = await adminBackupRemind(false); r.nag = n1.shown && !n2.shown;
    const o = settingsExport(); r.inExport = typeof o.trainLog === 'string' && JSON.parse(o.trainLog).length === 1;
    const b1 = await backupStatus(); r.stamped = b1.last > 0 && b1.days === 0 && b1.newer === 0;
    toggleSettings(); const w = document.getElementById('set-wrap');
    const adm = w.querySelector('[data-sid="adm"]');   // 설정 줄(33-train4.js SET_ROWS — 61-admin 이 더한 줄)
    r.row = !!adm && !!adm.querySelector(`[data-arg='["adm","tlog"]']`) && !!adm.querySelector(`[data-arg='["adm","aip"]']`);
    r.label = [...w.querySelectorAll('.set-row > span')].some(s => s.textContent === '전체 백업');
    await new Promise(res => setTimeout(res, 300));
    r.st = (w.querySelector('[data-sid="backupSt"]') || {}).textContent || '';
    adm.querySelector(`[data-arg='["adm","tlog"]']`).click(); r.jump = document.getElementById('tlog-wrap').style.display === 'flex' && w.style.display === 'none';
    document.getElementById('tlog-wrap').style.display = 'none';
    r.hint = adminInstallHint(true) && !!document.getElementById('inst-hint');
    document.querySelector('#inst-hint [data-ih]').click(); r.hintGone = !document.getElementById('inst-hint') && JSON.parse(localStorage.getItem('installHintSeen'));
    r.tools = TOOLS.some(x => x[1] === 'toggleTrainLog') && TOOLS.some(x => x[1] === 'toggleAdminInfo');
    const admT = TOOLS.find(x => x[1] === 'toggleAdminInfo'), n0 = aipMetaOld().length;   // 개선 17 — 확인 안 된 자료가 있으면 메뉴에 ⚠ 수
    r.toolMark = n0 ? admT[0].endsWith(` ⚠${n0}`) : !/⚠/.test(admT[0]);
    localStorage.removeItem('trainLog'); localStorage.removeItem('installHintSeen');
    return r;
  });
  t.ok(bk.never && bk.nag, '백업 알림 — 한 적 없고 새 기록이 있으면 하루 한 번');
  t.ok(bk.inExport && bk.stamped, '전체 백업 — 기록부가 들어가고 백업 시각을 적는다');
  t.ok(bk.row && bk.label && /전체 백업: \d{4}-\d\d-\d\d/.test(bk.st) && /저장 보존/.test(bk.st) && bk.jump, `⚙ 설정 — 기록 · 자료 줄 · '전체 백업' · 상태 (${bk.st.slice(0, 70)})`);
  t.ok(bk.hint && bk.hintGone && bk.tools && bk.toolMark, '홈 화면 안내 — 띄우고 닫으면 다시 안 띄운다 · 🧰 메뉴에 두 항목(항공 자료는 확인 안 된 수 ⚠)');
}
