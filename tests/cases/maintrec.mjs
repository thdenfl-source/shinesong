// 🔧 MAINTENANCE — 💾 기록 저장(이 컴퓨터) · 📉 엔진 추세 · 🖼 그림 저장(js/80c-maint-rec.js)
//   HUMS 를 열면 저절로 이 기기 보관함(80j)에 저장되고 추세에 들어간다. 💾 기록 저장을 누르면 기록 폴더(크롬 · 엣지 — 검사는 가짜 폴더 mtFakeDir)를
//   고르고 호기/날짜/ 에 요약 · 자료 파일을 쓴다(폴더를 못 쓰는 브라우저는 요약 파일을 내려받는다). 탭은 PNG 로 저장 · 공유한다.
//   실제 HUMS 자료는 쓰지 않는다 — tests/lib/app-hooks.js humsFakeMake(가짜 MFLIT).
export const name = '정비 기록 · 그림';
import fs from 'node:fs';

const ready = p => p.waitForFunction(() => typeof S === 'object' && S !== null && !!document.getElementById('gate-maint'), null, { timeout: 45000, polling: 100 });
const until = (p, f, arg, ms = 15000) => p.waitForFunction(f, arg, { timeout: ms, polling: 50 }).then(() => true).catch(() => false);
const load = (p, o) => p.evaluate(async o => { const f = humsFakeMake(o); return _mtLoad([new File([f.u8], 'MFLIT.HSD'), new File([f.ident], 'IDENT.HSD')]); }, o);
// PNG 머리(IHDR)의 가로 · 세로
const pngWH = b => b.length > 24 && b.readUInt32BE(0) === 0x89504e47 ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null;

export async function run(page, t) {
  const url = page.url();
  const p = await page.context().browser().newPage({ viewport: { width: 1280, height: 860 }, acceptDownloads: true });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  try {
    // 맨 위 창에서만 — html2canvas 가 그림을 만들 때 잠깐 여는 iframe 에서 돌면 모아 둔 추세를 지운다
    await p.addInitScript(() => { if (window.top !== window) return; try { sessionStorage.setItem('vfrUnlocked', '1'); sessionStorage.setItem('vfrChooseAgain', '1'); localStorage.removeItem('mtTrend'); localStorage.removeItem('mtCfg'); } catch (e) { /* 그만 */ } });
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await ready(p);
    await p.click('#gate-ac .gate-ac-btn[data-ac="aw189"]'); await p.click('#gate-maint');
    // 창(mt-wrap)은 mtShow 가 처음 열 때 만든다 — 파일 넷이 다 읽히기 전에는 없다(조건이 던지면 기다림이 곧바로 끝난다)
    t.ok(await until(p, () => { const w = document.getElementById('mt-wrap'); return typeof mtRecSave === 'function' && !!w && w.style.display === 'flex'; }, null, 30000), '정비 프로그램이 뜬다(기록 · 그림 파일도 함께 읽음)');

    // ── 1 열기만 해도 — 이 기기 보관함에 저절로 저장되고 추세에 들어간다(폴더는 아직 고르지 않음 — 묻지 않는다) ──
    await p.evaluate(() => { window.__fd = mtFakeDir('HUMS 기록'); window.__asked = 0; window.showDirectoryPicker = async () => { window.__asked++; return window.__fd; }; });
    await load(p, {});
    const a = await p.evaluate(() => { const b = document.querySelector('#mt-wrap [data-mt="save"]'); return { trend: mtTrendAll().length, box: mtStoreList().length, save: b && b.textContent, done: b && b.classList.contains('mt-done'),
      snap: !!document.querySelector('#mt-wrap [data-mt="snap"]'), msg: document.getElementById('mt-msg').textContent, asked: window.__asked, files: window.__fd.files.size }; });
    t.ok(a.trend === 1 && a.box === 1 && /기록됨/.test(a.save) && a.done && a.snap && /이 기기 보관함/.test(a.msg) && /기록 조회/.test(a.msg) && a.asked === 0 && a.files === 0,
      `열면 저절로 저장 — 보관함 · 추세 · ✓ 기록됨(폴더는 묻지 않음) ${JSON.stringify(a)}`);

    // ── 2 💾 기록 저장 — 기록 폴더를 고르고 호기/날짜/ 에 요약(위치 없음) · 자료(.hums.gz) ──
    await p.click('#mt-wrap [data-mt="save"]');
    await until(p, () => mtFakeRecs(window.__fd).length === 1);
    const b = await p.evaluate(() => {
      const names = mtFakeRecs(window.__fd), J = names[0] ? JSON.parse(window.__fd.files.get(names[0])) : {}, F = _mtF(), gz = [...window.__fd.files.keys()].filter(k => /\.hums\.gz$/.test(k));
      return { names, gz, blob: gz[0] ? window.__fd.files.get(gz[0]) instanceof Blob : false, kind: J.kind, ac: J.ac, id: J.sum && J.sum.id === F.id, tgt: J.sum && J.sum.eng[0].b[60].tgt, txt: window.__fd.files.get(names[0]) || '',
        btn: document.querySelector('#mt-wrap [data-mt="save"]').textContent, opt: document.querySelector('#mt-wrap select[data-mtsel="f"] option:checked').textContent, msg: document.getElementById('mt-msg').textContent };
    });
    t.ok(b.names.length === 1 && /^KCG-B521\/2026-12-02\/HUMS_KCG-B521_20261202_\d{6}\.json$/.test(b.names[0]) && b.kind === 'mt-flight' && b.ac === 'aw189' && b.id && b.tgt === 564,
      `기록 폴더의 호기/날짜/ 에 요약 하나 — ${b.names[0]} · ${b.kind} · TOT ${b.tgt}°C`);
    t.ok(b.gz.length === 1 && b.gz[0] === b.names[0].replace(/\.json$/, '.hums.gz') && b.blob, `옆에 비행 자료 전체(압축) — ${b.gz[0]}`);
    t.ok(!/"lat"|"lon"|34\.2|128\.6/.test(b.txt) && b.txt.length < 5000, `요약 파일에는 위치 · 원자료가 없다(${b.txt.length}자)`);
    t.ok(/기록됨/.test(b.btn) && /^✓ /.test(b.opt) && /HUMS 기록/.test(b.msg) && /엔진 추세/.test(b.msg), `저장하면 ✓ 기록됨 · 비행 고르기에 ✓ · 알림 "${b.msg}"`);

    // ── 3 📉 엔진 추세 — 기록 폴더 줄 · 이 화면에서 지워도 폴더에서 다시 읽는다 ──
    await p.click('#mt-wrap [data-mt="tab:tr"]');
    const c = await p.evaluate(async () => {
      const bar = () => (document.querySelector('#mt-wrap .mt-rec') || {}).textContent || '', o = { bar: bar() };
      mtTrendClear(); _mtBody(); o.cleared = mtTrendAll().length;
      document.querySelector('#mt-wrap [data-mt="rec:read"]').click();
      const t0 = Date.now(); while (mtTrendAll().length < 1 && Date.now() - t0 < 5000) await new Promise(r => setTimeout(r, 30));
      o.back = mtTrendAll().length; o.rows = document.querySelectorAll('#mt-wrap [data-mt^="trdel:"]').length;
      return o;
    });
    t.ok(/HUMS 기록/.test(c.bar) && /기록 파일 1개/.test(c.bar) && c.cleared === 0 && c.back === 1 && c.rows === 1, `기록 폴더 줄 · 🔄 다시 읽기로 추세가 돌아온다 ${JSON.stringify(c)}`);

    // ── 4 여러 비행 — 폴더가 열려 있으면 저절로 폴더에도(날짜마다 폴더) · 하나 지우기(두 번 눌러 · 폴더 · 보관함도) ──
    await load(p, { ses: 8, day: [2026, 12, 4] }); await load(p, { ses: 9, day: [2026, 12, 6] });
    await until(p, () => mtFakeRecs(window.__fd).length === 3);
    await p.click('#mt-wrap [data-mt="tab:tr"]');
    const d = await p.evaluate(async () => {
      const fd = window.__fd, recs = () => mtFakeRecs(fd), gz = () => [...fd.files.keys()].filter(k => /\.hums\.gz$/.test(k)).length;
      const o = { files: recs().length, gz: gz(), days: [...fd.dirs].filter(k => /^KCG-B521\/\d{4}-\d\d-\d\d$/.test(k)).length, trend: mtTrendAll().length, box: mtStoreList().length, gone: !document.querySelector('#mt-wrap [data-mt="saveall"]') };
      const del = () => document.querySelector('#mt-wrap [data-mt^="trdel:"]');
      del().click();   // 묻는 창(🔒 기록 비밀번호가 없으면 확인 — 80k)에서 🗑 를 눌러야 지운다
      const t1 = Date.now(); while (!document.querySelector('.ui-dlg-ok') && Date.now() - t1 < 5000) await new Promise(r => setTimeout(r, 30));
      const ok = document.querySelector('.ui-dlg-ok'); o.ask = mtTrendAll().length === 3 && !!ok && /비행 기록 1개를 지울까요/.test(document.querySelector('.ui-dlg-msg').textContent);
      if (ok) ok.click();
      const t0 = Date.now(); while ((recs().length > 2 || mtStoreList().length > 2) && Date.now() - t0 < 5000) await new Promise(r => setTimeout(r, 30));
      o.files2 = recs().length; o.gz2 = gz(); o.trend2 = mtTrendAll().length; o.box2 = mtStoreList().length; o.day2 = [...fd.dirs].filter(k => /^KCG-B521\/\d{4}-\d\d-\d\d$/.test(k)).length;
      return o;
    });
    t.ok(d.files === 3 && d.gz === 3 && d.days === 3 && d.trend === 3 && d.box === 3 && d.gone, `열면 폴더에도 저절로 — 요약 3 · 자료 3 · 날짜 폴더 3 · 추세 3 ${JSON.stringify(d)}`);
    t.ok(d.ask && d.files2 === 2 && d.gz2 === 2 && d.trend2 === 2 && d.box2 === 2 && d.day2 === 2, '하나 지우기 — 묻는 창에서 눌러야 지우고, 기록 폴더(빈 날짜 폴더까지) · 보관함에서도 지운다');

    // ── 5 다시 연 브라우저 — 허용을 잊었으면 🔓 폴더 열기 · 누르면 읽는다 ──
    const e = await p.evaluate(async () => {
      let asked = 0; const fd = window.__fd;
      fd.queryPermission = async () => 'prompt'; fd.requestPermission = async () => { asked++; fd.queryPermission = async () => 'granted'; return 'granted'; };
      _mtRec.perm = 'prompt'; mtTrendClear(); _mtBody();
      const o = { hot: !!document.querySelector('#mt-wrap [data-mt="rec:open"].mt-hot') };
      document.querySelector('#mt-wrap [data-mt="rec:open"]').click();
      const t0 = Date.now(); while (mtTrendAll().length < 2 && Date.now() - t0 < 5000) await new Promise(r => setTimeout(r, 30));
      o.asked = asked; o.trend = mtTrendAll().length; o.perm = _mtRec.perm;
      return o;
    });
    t.ok(e.hot && e.asked === 1 && e.trend === 2 && e.perm === 'granted', `🔓 폴더 열기 — 허용을 묻고 기록을 읽는다 ${JSON.stringify(e)}`);

    // ── 6 폴더를 못 쓰는 브라우저 — 기록 파일을 내려받고, 📂 기록 파일 불러오기로 다시 읽는다 ──
    await p.evaluate(() => { window.showDirectoryPicker = undefined; _mtRec.dir = null; _mtRec.perm = ''; });
    await load(p, { ses: 10, day: [2026, 12, 8] });
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }), p.click('#mt-wrap [data-mt="save"]')]);
    const rec = fs.readFileSync(await dl.path(), 'utf8'), R = JSON.parse(rec);
    t.ok(/^HUMS_KCG-B521_20261208_\d{6}\.json$/.test(dl.suggestedFilename()) && R.kind === 'mt-flight' && R.sum && R.sum.ses === 10,
      `폴더를 못 쓰면 기록 파일을 내려받는다 — ${dl.suggestedFilename()}`);
    await p.click('#mt-wrap [data-mt="tab:tr"]');
    const g = await p.evaluate(() => ({ bar: document.querySelector('#mt-wrap .mt-rec').textContent, n: mtTrendAll().length }));
    await p.evaluate(() => { mtTrendClear(); _mtBody(); });
    const [fc] = await Promise.all([p.waitForEvent('filechooser', { timeout: 10000 }), p.click('#mt-wrap [data-mt="rec:file"]')]);
    t.ok(fc.isMultiple(), '📂 기록 파일 불러오기 — 여럿을 고른다');
    await fc.setFiles([{ name: 'rec.json', mimeType: 'application/json', buffer: Buffer.from(rec) }, { name: 'memo.txt', mimeType: 'text/plain', buffer: Buffer.from('메모') }]);
    await until(p, () => mtTrendAll().length === 1);
    const h = await p.evaluate(() => ({ n: mtTrendAll().length, ses: (mtTrendAll()[0] || {}).ses, msg: document.getElementById('mt-msg').textContent }));
    t.ok(/내려받습니다/.test(g.bar) && g.n === 3 && h.n === 1 && h.ses === 10 && /비행 1개/.test(h.msg) && /건넜습니다/.test(h.msg), `안내 · 불러오기(기록 아닌 파일은 건넘) ${JSON.stringify(h)}`);

    // ── 7 🖼 그림 저장 — 지금 탭을 PNG 로 · 공유할 수 있는 곳이면 📤 공유 ──
    await p.evaluate(() => { window.__shared = ''; navigator.canShare = () => true; navigator.share = async o => { window.__shared = o.files[0].name; }; });
    await p.click('#mt-wrap [data-mt="tab:ex"]');
    const [png] = await Promise.all([p.waitForEvent('download', { timeout: 45000 }), p.click('#mt-wrap [data-mt="snap"]')]);
    const wh = pngWH(fs.readFileSync(await png.path()));
    t.ok(/^HUMS_KCG-B521-2026-12-08-09-30-10_한계-초과\.png$/.test(png.suggestedFilename()) && wh && wh[0] >= 1000 && wh[1] >= 300,
      `한계 · 초과 탭 → ${png.suggestedFilename()} (${wh && wh.join('×')})`);
    await until(p, () => !!document.querySelector('#mt-msg [data-mt="share"]'), null, 5000);
    await p.click('#mt-msg [data-mt="share"]');
    t.ok(await until(p, n => window.__shared === n, png.suggestedFilename(), 5000), '📤 공유 — 저장한 그림 파일을 보낸다');
    const full = await p.evaluate(() => { const b = document.getElementById('mt-body'); return { sh: b.scrollHeight, ch: b.clientHeight }; });
    await p.click('#mt-wrap [data-mt="tab:tr"]');
    const [png2] = await Promise.all([p.waitForEvent('download', { timeout: 45000 }), p.click('#mt-wrap [data-mt="snap"]')]);
    const wh2 = pngWH(fs.readFileSync(await png2.path()));
    t.ok(/^HUMS_기체-KCG-B521-저장한-비행_엔진-추세\.png$/.test(png2.suggestedFilename()) && wh2 && wh2[0] >= 1000 && wh2[1] >= 600, `엔진 추세 탭도 그림으로 — ${png2.suggestedFilename()} (${wh2 && wh2.join('×')})`);
    t.ok(!wh || full.sh <= full.ch + 2 || wh[1] >= full.sh, `화면에서 넘치는 탭도 끝까지 담는다(내용 ${full.sh}px · 그림 ${wh && wh[1]}px)`);
    t.eq(errs.join(' | '), '', '페이지 오류 없음');
  } finally { await p.close(); }
}
