// 관리 B — 5 pdf.js 보안(isEvalSupported) · 3D 지도 라이브러리 고친 판 · 6 라이브러리 목록 점검 · 7 저장 형식 번호 · 8 저장 공간 · 백업 알림
//   (js/00-sched.js lsMigrate · _lsErr · js/33-train4.js settingsImport · js/61-admin.js backupStatus · js/80i-maint-data.js mtBkApply · tools/check-vendor.mjs)
export const name = '관리 B — 보안 · 자료 안전';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const toasts = p => p.evaluate(() => [...document.querySelectorAll('.ui-toast')].map(e => e.textContent));
const clearToasts = p => p.evaluate(() => document.querySelectorAll('.ui-toast').forEach(e => e.remove()));

export async function run(page, t) {
  await page.waitForFunction(() => typeof lsMigrate === 'function' && typeof settingsImport === 'function' && typeof backupStatus === 'function', null, { timeout: 30000 });

  // ── 5 · 6 라이브러리 — 목록 점검(파일 해시 · 라이선스 · 조치)이 통과하고, 3D 지도는 고친 판 ──
  let out = '';
  try { out = execFileSync(process.execPath, ['tools/check-vendor.mjs'], { encoding: 'utf8' }); } catch (e) { out = String(e.stdout || e.message); }
  t.ok(/^✓ vendor/m.test(out), `tools/check-vendor.mjs — 파일 해시 · 라이선스 · 보안 조치 통과 (${out.trim().split('\n')[0]})`);
  const man = JSON.parse(fs.readFileSync('vendor/vendor.json', 'utf8'));
  const ml = man.libs.find(l => l.npm === 'maplibre-gl');
  const vNum = v => String(v || '').split('.').reduce((a, x) => a * 1000 + (+x || 0), 0);
  t.ok(ml && vNum(ml.version) >= vNum('5.24.1'), `MapLibre 는 XSS 를 고친 5.24.1 이상(GHSA-jrc7-96c5-q579 · 5.24.0 까지) — ${ml && ml.version}`);
  t.ok(ml && fs.readFileSync('vendor/maplibre-gl.js', 'utf8').slice(0, 300).includes('v' + ml.version), `vendor/maplibre-gl.js 머리글이 목록의 판(${ml && ml.version})`);
  const pd = man.libs.find(l => l.npm === 'pdfjs-dist');
  t.ok(pd && pd.mitigated && pd.mitigated['GHSA-wgrm-67xf-hhpq'] === 'isEvalSupported', 'pdf.js 알려진 취약점(CVE-2024-4367)은 막은 것으로 적혀 있다');
  const calls = ['js/11b-charts-pdf.js', 'js/08-ifrdb.js'].flatMap(f => fs.readFileSync(f, 'utf8').split('\n').filter(l => l.includes('getDocument(')));
  t.ok(calls.length >= 2 && calls.every(l => /isEvalSupported:\s*false/.test(l)), `PDF 를 여는 곳(${calls.length}곳) 모두 isEvalSupported: false`);
  // 조치를 빼면 점검이 실패한다 — 도구 스스로 지어낸 줄로 확인(--selftest)
  let st = '';
  try { st = execFileSync(process.execPath, ['tools/check-vendor.mjs', '--selftest'], { encoding: 'utf8' }); } catch (e) { st = String(e.stdout || e.message); }
  t.ok(/^✓ selftest/m.test(st), `조치 확인 규칙 — 빠진 줄은 잡고 있는 줄은 통과 (${st.trim()})`);
  const pdf = await page.evaluate(async () => {
    await libNeed('pdf');
    const doc = await pdfjsLib.getDocument({ data: new Uint8Array([37, 80, 68, 70]), isEvalSupported: false }).promise.then(() => 'ok', e => e.name || 'err');
    return { ver: pdfjsLib.version, doc };
  });
  t.ok(pdf.ver === '3.11.174' && /InvalidPDF|err/.test(pdf.doc), `pdf.js 가 그대로 읽히고 isEvalSupported 를 받는다 (${pdf.ver} · 깨진 PDF → ${pdf.doc})`);

  // ── 7 저장 형식 번호 ──
  const mg = await page.evaluate(() => {
    const o = { now: lsGet(LS_SCHEMA_KEY, ''), schema: LS_SCHEMA };
    const T = { 1: () => {}, 2: () => lsSet('zzMgA', 'a'), 3: () => lsSet('zzMgB', JSON.stringify((lsGet('zzMgA', '') || '') + 'b')) };
    lsSet(LS_SCHEMA_KEY, '1');
    o.r1 = lsMigrate(T, 3); o.a = lsGet('zzMgA', ''); o.b = lsJson('zzMgB', ''); o.after = lsGet(LS_SCHEMA_KEY, '');
    o.r2 = lsMigrate(T, 3);   // 다시 부르면 할 일이 없다
    // 한 단계가 실패하면 거기서 멈추고 번호를 올리지 않는다(다음에 다시)
    lsSet(LS_SCHEMA_KEY, '3');
    o.r3 = lsMigrate({ 4: () => { throw new Error('일부러'); }, 5: () => lsSet('zzMgC', 'c') }, 5); o.stuck = lsGet(LS_SCHEMA_KEY, ''); o.c = lsGet('zzMgC', null);
    // 기기 번호가 더 새것이면(옛 배포로 되돌림) 건드리지 않는다
    lsSet(LS_SCHEMA_KEY, '9'); o.r4 = lsMigrate(); o.kept = lsGet(LS_SCHEMA_KEY, '');
    ['zzMgA', 'zzMgB', 'zzMgC'].forEach(k => lsDel(k)); lsSet(LS_SCHEMA_KEY, String(LS_SCHEMA));
    return o;
  });
  t.eq(mg.now, String(mg.schema), `시작할 때 기기에 형식 번호를 적는다(appSchema = ${mg.schema})`);
  t.ok(mg.r1.done.join() === '2,3' && mg.a === 'a' && mg.b === 'ab' && mg.after === '3', `옮김 표를 차례로 돈다(1 → 2 → 3 · ${mg.r1.done.join()})`);
  t.eq(mg.r2.done.length, 0, '다시 부르면 할 일이 없다');
  t.ok(mg.r3.done.length === 0 && mg.stuck === '3' && mg.c === null, '한 단계가 실패하면 멈추고 번호를 올리지 않는다(다음 단계도 건너뛴다)');
  t.ok(mg.r4.newer && mg.kept === '9', '더 새 판 번호면 건드리지 않는다');

  const imp = await page.evaluate(() => {
    const o = {};
    document.querySelectorAll('.ui-toast').forEach(e => e.remove());
    o.newerN = settingsImport(JSON.stringify({ [LS_SCHEMA_KEY]: String(LS_SCHEMA + 5), zzImpNew: 'x' }));
    o.newerKey = lsGet('zzImpNew', null);
    o.newerToast = [...document.querySelectorAll('.ui-toast')].some(e => /새 판에서 만든 백업/.test(e.textContent));
    lsSet(LS_SCHEMA_KEY, '7');   // 옛 백업(번호 없음) — 들인 뒤 1 로 맞추고 옮김을 다시 돈다
    o.oldN = settingsImport(JSON.stringify({ zzImpOld: 'y' }));
    o.oldKey = lsGet('zzImpOld', null); o.sch = lsGet(LS_SCHEMA_KEY, '');
    lsDel('zzImpOld'); lsSet(LS_SCHEMA_KEY, String(LS_SCHEMA));
    return o;
  });
  t.ok(imp.newerN === 0 && imp.newerKey === null && imp.newerToast, '더 새 판에서 만든 백업은 들이지 않고 알린다');
  t.ok(imp.oldN === 1 && imp.oldKey === 'y' && imp.sch === String(mg.schema), `옛 백업(번호 없음)은 들인 뒤 1 에서 지금 번호까지 옮긴다(appSchema ${imp.sch})`);
  t.ok(fs.readFileSync('js/33-train4.js', 'utf8').includes('schema: LS_SCHEMA'), '전체 백업 머리(_meta)에 형식 번호');

  // ── 8 저장 공간이 차면 한 번 알린다 ──
  await clearToasts(page);
  const full = await page.evaluate(async () => {
    const keep = Storage.prototype.setItem;
    _lsFullSaid = false;
    Storage.prototype.setItem = function () { throw new DOMException('가득', 'QuotaExceededError'); };
    let a, b;
    try { a = lsSet('zzFull', '1'); b = lsSetJson('zzFull', { x: 1 }); } finally { Storage.prototype.setItem = keep; }
    await new Promise(r => setTimeout(r, 30));
    return { a, b, said: _lsFullSaid };
  });
  const ft = (await toasts(page)).filter(x => /저장 공간이 모자라/.test(x));
  t.ok(full.a === false && full.b === false && full.said, '저장 공간이 차면 저장 함수는 false 를 돌려준다');
  t.eq(ft.length, 1, '저장 공간 알림은 한 번만 뜬다(두 번 실패해도)');
  const other = await page.evaluate(async () => {
    const keep = Storage.prototype.setItem; _lsFullSaid = false;
    Storage.prototype.setItem = function () { throw new DOMException('막힘', 'SecurityError'); };
    try { lsSet('zzFull', '1'); } finally { Storage.prototype.setItem = keep; }
    await new Promise(r => setTimeout(r, 30)); const s = _lsFullSaid; _lsFullSaid = false; return s;
  });
  t.ok(!other, '저장이 막힌 다른 까닭(사생활 모드 등)에는 공간 알림을 띄우지 않는다');

  // ── 8 백업 알림 — 기록부 말고 HUMS 비행 · 평가도 센다 ──
  await clearToasts(page);
  const bk = await page.evaluate(async () => {
    const keep = Object.fromEntries(['mtTrend', 'mtEval', BACKUP_KEY, BACKUP_CNT_KEY, 'backupNag'].map(k => [k, lsGet(k, null)]));
    const o = {};
    try {
      lsSetJson('mtTrend', [{ id: 'a' }, { id: 'b' }, { id: 'c' }]);
      lsSetJson('mtEval', { a: {}, b: {} });
      lsSetJson(BACKUP_KEY, Date.now() - 20 * 864e5); lsSetJson(BACKUP_CNT_KEY, { hums: 1, eval: 2, fdr: 0 });
      const b = await backupStatus(); o.newer = b.newer; o.what = b.what;
      const r = await adminBackupRemind(true); o.shown = r.shown;
      o.toast = [...document.querySelectorAll('.ui-toast')].map(e => e.textContent).find(x => /백업한 지/.test(x)) || '';
      appHookRun('settingsExport', {});   // 전체 백업을 한 셈 — 시각 · 개수를 적는다(내려받기는 하지 않는다)
      const b2 = await backupStatus(); o.after = b2.newer; o.cnt = lsJson(BACKUP_CNT_KEY, {});
    } finally { for (const [k, v] of Object.entries(keep)) { if (v === null) lsDel(k); else lsSet(k, v); } }
    return o;
  });
  t.ok(bk.newer === 2 && /HUMS 비행 2건/.test(bk.what) && !/평가/.test(bk.what), `백업 뒤 늘어난 HUMS 비행을 센다(${bk.what})`);
  t.ok(bk.shown && /HUMS 비행 2건/.test(bk.toast) && /20일/.test(bk.toast), `백업 알림에 HUMS 비행이 나온다 — ${bk.toast.slice(0, 60)}`);
  t.ok(bk.after === 0 && bk.cnt.hums === 3 && bk.cnt.eval === 2, '전체 백업을 하면 그때 개수를 적어 다시 0건');

  // ── 7 HUMS 백업 형식 번호 — 더 새 판 백업의 설정은 들이지 않는다 ──
  const mt = await page.evaluate(async () => {
    await maintOpen();
    const keep = lsGet('mtHours', null), o = {};
    try {
      o.v = mtBkMake(false).v;
      o.newer = mtBkApply({ kind: 'mt-cfg', v: MI_BK_V + 1, hours: { T1: { oh: 1 } }, cfg: {}, eval: {}, rtb: null }, true);
      o.cur = mtBkApply({ kind: 'mt-cfg', v: MI_BK_V, hours: { T1: { oh: 1 } }, cfg: {}, eval: {}, rtb: null }, true);
    } finally { if (keep === null) lsDel('mtHours'); else lsSet('mtHours', keep); try { mtClose(); } catch (e) { /* 그만 */ } }
    return o;
  });
  t.ok(mt.v === 1 && mt.newer === null && mt.cur && mt.cur.hours === 1, 'HUMS 백업 — 형식 번호 1 · 더 새 판 백업은 들이지 않고 · 같은 판은 들인다');
}
