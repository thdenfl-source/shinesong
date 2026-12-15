// 🔧 HUMS 분석 — 📁 폴더 열기(하위 폴더까지) · 폴더 끌어 놓기(js/28b-hums.js humsUnits · humsDropFiles · js/80b-maint-ui.js _mtLoadDir)
//   연도 · 날짜별 폴더에 모아 둔 HUMS 를 폴더 하나 골라 그 아래 모두 읽는다 — 폴더(HUMS 내려받기 하나)마다 한 묶음 · 몇 묶음씩 차례로 저장 ·
//   비밀번호는 한 번 · 이미 저장한 비행은 한 번 묻고 모두에 같은 답 · HUMS 가 아닌 파일은 읽지 않는다.
//   실제 HUMS 자료는 쓰지 않는다 — tests/lib/app-hooks.js humsFakeMake(지어낸 MFLIT)를 임시 폴더에 써서 고른다.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const name = '정비 HUMS 폴더 열기';

const ready = p => p.waitForFunction(() => typeof S === 'object' && S !== null && !!document.getElementById('gate-maint'), null, { timeout: 45000, polling: 100 });
const until = (p, f, arg, ms = 15000) => p.waitForFunction(f, arg, { timeout: ms, polling: 50 }).then(() => true).catch(() => false);

export async function run(page, t) {
  const url = page.url(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hums-dir-'));
  const ctx = await page.context().browser().newContext({ viewport: { width: 1280, height: 860 } });   // 새 저장소
  const errs = [];
  try {
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { if (window.top !== window) return; try { sessionStorage.setItem('vfrUnlocked', '1'); sessionStorage.setItem('vfrChooseAgain', '1'); } catch (e) { /* 그만 */ } });
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await ready(p);
    await p.click('#gate-ac .gate-ac-btn[data-ac="aw189"]'); await p.click('#gate-maint');
    await until(p, () => { const w = document.getElementById('mt-wrap'); return typeof _mtLoadDir === 'function' && !!w && w.style.display === 'flex'; }, null, 30000);

    // 가짜 HUMS 11 비행 — 연도/월/날짜_세션/ 폴더(깊이 여러 가지) + HUMS 가 아닌 파일
    const F = await p.evaluate(() => {
      const out = [], b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(s); };
      for (let k = 0; k < 10; k++) { const f = humsFakeMake({ day: [2026, 11, 1 + k], ses: 20 + k, hour: 9 }); const d = `2026/11/${String(1 + k).padStart(2, '0')}_S${20 + k}`;
        out.push([d + '/MFLIT.HSD', b64(f.u8)], [d + '/IDENT.HSD', b64(f.ident)]); }
      const g = humsFakeMake({ day: [2025, 12, 31], ses: 5, hour: 8 }); out.push(['2025/12/31/A/B/MFLIT.HSD', b64(g.u8)], ['2025/12/31/A/B/IDENT.HSD', b64(g.ident)]);
      return out;
    });
    const root = path.join(dir, 'HUMS');
    for (const [rel, b] of F) { const f = path.join(root, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(b, 'base64')); }
    fs.writeFileSync(path.join(root, 'readme.txt'), 'HUMS 가 아닌 파일');

    await p.evaluate(() => { self.mtPwAsk = async () => ({ s: 'test', h: 'test' }); self.__ask = 0; self.uiConfirm = async () => { self.__ask++; return false; }; });
    t.ok(await p.isVisible('#mt-wrap [data-mt="opendir"]'), '📁 폴더 열기 단추가 보인다');
    const pick = async () => { const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('#mt-wrap .mt-top [data-mt="opendir"]')]); await fc.setFiles(root); };
    await pick();
    const ok1 = await until(p, () => /📁 .*비행 11개를 읽었습니다/.test(_mt.msg), null, 60000);
    const a = await p.evaluate(() => ({ msg: _mt.msg, saved: mtStoreList().length, open: _mt.F.length, days: [...new Set(mtStoreList().map(m => m.day))].length, ask: self.__ask }));
    t.ok(ok1 && a.saved === 11 && a.days === 11 && a.open > 0 && a.open <= 12 && a.ask === 0, `📁 폴더 하나 → 하위 폴더 11곳의 비행 11개 저장(깊은 폴더 · 다른 파일은 건너뜀) ${JSON.stringify(a)}`);

    // 같은 폴더를 다시 — 이미 저장한 비행은 한 번만 묻고(묶음이 둘이어도) 모두 건너뛴다
    await p.evaluate(() => { _mt.msg = ''; });
    await pick();
    const ok2 = await until(p, () => /📁 .*비행 11개를 읽었습니다/.test(_mt.msg), null, 60000);
    const b = await p.evaluate(() => ({ msg: _mt.msg, saved: mtStoreList().length, ask: self.__ask }));
    t.ok(ok2 && b.ask === 1 && b.saved === 11 && /이미 저장한 11개/.test(b.msg), `다시 열면 한 번만 묻고 모두 건너뛴다 ${JSON.stringify(b)}`);

    // 폴더 끌어 놓기 — webkitGetAsEntry 로 하위 폴더까지 · 파일마다 경로(humsDir) · 폴더마다 한 묶음
    const d = await p.evaluate(async () => {
      const file = (n, txt = 'x') => ({ isFile: true, isDirectory: false, name: n, file: ok => ok(new File([txt], n)) });
      const folder = (n, kids) => ({ isFile: false, isDirectory: true, name: n, createReader: () => { let done = false; return { readEntries: ok => { const r = done ? [] : kids; done = true; setTimeout(() => ok(r)); } }; } });
      const tree = folder('HUMS', [folder('2026', [folder('01', [file('MFLIT.HSD'), file('IDENT.HSD')]), folder('02', [file('MFLIT.HSD'), file('note.txt')])]), file('INDEX.INX')]);
      const dt = { items: [{ kind: 'file', webkitGetAsEntry: () => tree }] };
      const L = await humsDropFiles(dt), U = humsUnits(L);
      return { n: L.length, paths: L.map(f => f.humsDir).sort(), units: U.map(u => u.map(f => f.name).join('+')), none: humsDropFiles({ items: [{ kind: 'file', webkitGetAsEntry: () => file('MFLIT.HSD') }] }) };
    });
    t.ok(d.n === 5 && d.paths.includes('HUMS/2026/02/MFLIT.HSD') && d.units.join() === 'INDEX.INX,MFLIT.HSD+IDENT.HSD,MFLIT.HSD' && d.none === null,
      `폴더 끌어 놓기 — 하위 폴더까지 · 폴더마다 한 묶음 · 낱 파일만이면 예전처럼 ${JSON.stringify(d)}`);
    await p.close();
  } finally { await ctx.close(); fs.rmSync(dir, { recursive: true, force: true }); }
  t.ok(!errs.length, `페이지 오류 없음 ${errs.join(' | ')}`);
}
