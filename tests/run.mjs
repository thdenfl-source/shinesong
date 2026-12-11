#!/usr/bin/env node
// Flight Simulator — 회귀 테스트 러너
//   실행:  node tests/run.mjs            (전체)
//          node tests/run.mjs 홀딩 NAV   (이름으로 일부만)
// 필요:   npm i -D playwright   (라이브러리는 vendor/ 사본을 그대로 쓴다)
import os from 'node:os';
import { chromium, webkit } from 'playwright';
import { openApp, buildEnv, EDITION, netStats, withAppHooks, CPU_SLOW } from './lib/env.mjs';
import fs from 'node:fs';

// 단순화 29 — 검사 파일은 tests/cases/*.mjs 를 그대로 읽는다(예전에는 import 142줄 + 목록에 손으로 두 번 적어
//   새 검사를 넣을 때마다 이 파일이 바뀌고 · 그래서 PR 마다 전체 검사가 돌았다). 차례 — 스모크 · 액션 위임을 먼저(빨리 깨진 것을 알린다) · 나머지는 파일 이름 차례
const CASES_DIR = new URL('./cases/', import.meta.url);
const FIRST = ['smoke.mjs', 'actions.mjs'];
const caseFiles = fs.readdirSync(CASES_DIR).filter(f => f.endsWith('.mjs'))
  .sort((a, b) => (FIRST.indexOf(a) + 1 || 99) - (FIRST.indexOf(b) + 1 || 99) || a.localeCompare(b));
const SUITES0 = await Promise.all(caseFiles.map(f => import(new URL(f, CASES_DIR).href)));
// 여러 묶음으로 나뉜 검사(suites 를 내보내는 파일)는 펼친다
// 두 판(shinesong · Flightsimulator)은 비밀번호만 다르고 기능이 같다 — 모든 검사를 함께 돌린다
const SUITES = SUITES0.flatMap(m => m.suites ? m.suites : [m]);
const filter = process.argv.slice(2);

function makeT() {
  const rows = [];
  const T = {
    ok(cond, msg) { rows.push({ pass: !!cond, msg }); },
    eq(a, b, msg) { rows.push({ pass: a === b, msg: msg + (a === b ? '' : `  (실제 ${JSON.stringify(a)} ≠ 기대 ${JSON.stringify(b)})`) }); },
  };
  return [T, rows];
}

const EXE = process.env.CHROMIUM_PATH;   // 시스템 크로미움을 쓸 때
// 관리 14 — BROWSER=webkit 이면 Safari 엔진(WebKit)으로 돈다(아이패드 · 아이폰 사용자 — slow.yml 'Safari 스모크' · 주 1회)
const WEBKIT = process.env.BROWSER === 'webkit';
const browser = withAppHooks(await (WEBKIT ? webkit.launch({
  env: { ...process.env, LANG: process.env.LANG || 'C.UTF-8' },
}) : chromium.launch({
  ...(EXE ? { executablePath: EXE } : {}),
  args: ['--no-sandbox'],
  // 내려받는 파일 이름에 한글이 들어간다(🔧 정비 그림 등) — 로캘이 비면(C) Chromium 이 이름을 'download' 로 바꾼다
  env: { ...process.env, LANG: process.env.LANG || 'C.UTF-8' },
})));   // 검사 손잡이(tests/lib/app-hooks.js)를 모든 검사 창에 먼저 넣는다(최적화 15)
if (WEBKIT) console.log(`WebKit(Safari 엔진) ${browser.version()} 로 돈다`);

let total = 0, failed = 0;
const TIMES = [];   // 관리 30 — 묶음마다 걸린 시간
let FLAKY = [];
try { FLAKY = fs.readFileSync(new URL('./flaky.md', import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('| ') && !l.startsWith('| 검사 |')).map(l => l.split('|')[1].trim()); } catch (e) { FLAKY = []; }
try {
  buildEnv();   // Leaflet 등 사전 점검(문제가 있으면 여기서 명확히 실패)
  // JOBS=n 이면 n 개 묶음을 함께 돌린다(페이지가 따로라 서로 간섭하지 않는다 · 기본 1)
  let picked = SUITES.filter(s => !filter.length || filter.some(f => s.name.includes(f)));
  // SKIP_SUITES=이름,이름 — 다른 곳에서 이미 도는 묶음은 뺀다(CI 조각 — 스모크 · 액션 위임은 '필수' 작업이 두 판으로 돌린다)
  const skip = (process.env.SKIP_SUITES || '').split(',').map(x => x.trim()).filter(Boolean);
  if (skip.length) picked = picked.filter(s => !skip.includes(s.name));
  // 효율 16 — PR 에서는 바뀐 파일과 관련된 검사만(tools/pick-tests.mjs 가 고른 이름 목록 · 'ALL' 이면 전부)
  if (process.env.PICK_FILE) {
    let names = null; try { names = fs.readFileSync(process.env.PICK_FILE, 'utf8').split('\n').map(x => x.trim()).filter(Boolean); } catch (e) { names = null; }
    if (names && !names.includes('ALL')) { picked = picked.filter(s => names.includes(s.name)); console.log(`고른 검사 ${picked.length}개(바뀐 파일과 관련)`); }
  }
  // SHARD=i/n — 묶음을 n 조각으로 나눠 그 중 i 번째만(CI 에서 여러 일꾼이 나눠 돈다 · 1부터)
  const shard = (process.env.SHARD || '').match(/^(\d+)\/(\d+)$/);
  if (shard) {
    const i = +shard[1], n = +shard[2];
    if (!(n >= 1 && i >= 1 && i <= n)) { console.error(`SHARD=${process.env.SHARD} — i/n 꼴(1 ≤ i ≤ n)이어야 합니다`); process.exit(2); }
    // 시간표(tests/timings.json — tools/update-timings.mjs)가 있으면 긴 것부터 가장 덜 찬 조각에 넣어 조각마다 시간을 고르게
    //   (차례로 나누면 3D 함정 · 3D 모형처럼 긴 것이 한 조각에 몰려 그 조각만 12분 · 다른 조각은 2분이었다)
    let tim = null; try { tim = JSON.parse(fs.readFileSync(new URL('./timings.json', import.meta.url), 'utf8')); } catch (e) { tim = null; }
    if (tim) {
      const est = s => Number.isFinite(tim[s.name]) ? tim[s.name] : 20;      // 표에 없는 새 검사는 20초로 친다
      const miss = picked.filter(s => !Number.isFinite(tim[s.name])).length;
      if (miss > 5) console.log(`시간표에 없는 묶음 ${miss}개 — 조각이 고르지 않을 수 있다(node tools/update-timings.mjs --ci)`);
      const load = Array(n).fill(0), part = Array.from({ length: n }, () => []);
      picked.map((s, k) => ({ s, k, t: est(s) })).sort((a, b) => b.t - a.t || a.k - b.k).forEach(x => {
        let j = 0; for (let q = 1; q < n; q++) if (load[q] < load[j]) j = q;
        load[j] += x.t; part[j].push(x);
      });
      picked = part[i - 1].sort((a, b) => a.k - b.k).map(x => x.s);
      console.log(`조각 시간(예상) — ${load.map(v => Math.round(v)).join(' · ')}초`);
    } else picked = picked.filter((_, k) => k % n === i - 1);
    console.log(`조각 ${i}/${n} — 묶음 ${picked.length}개`);
  }
  // JOBS 를 안 주면 — CI 조각(SHARD)은 1, 손으로 돌릴 때는 CPU 절반(최대 3)까지 함께(검사 시간 줄이기)
  const autoJobs = shard ? 1 : Math.max(1, Math.min(3, Math.floor(os.cpus().length / 2)));
  const jobs = Math.max(1, parseInt(process.env.JOBS || String(autoJobs), 10) || 1);
  if (jobs > 1 && !process.env.JOBS) console.log(`묶음 ${jobs}개씩 함께 돌린다(JOBS=1 이면 하나씩)`);
  if (CPU_SLOW > 1) console.log(`느린 환경 — 검사 창 CPU 를 ${CPU_SLOW}배 늦춘다(CPU_SLOW · CI 일꾼 흉내)`);
  const runOne = async s => {
    const t0 = Date.now();
    // 앱을 못 열면(바깥 사정으로 page.goto 가 늦는 등) 한 번 더 열어 보고, 그래도 안 되면 그 묶음만 실패로 적는다(효율 17 — 전에는 실행 전체가 죽었다)
    let page;
    // 검사 파일이 export const ac(기종) · params(주소 꼬리)를 두면 처음부터 그렇게 연다(다시 불러오지 않는다)
    const o = { ac: s.ac || null, params: s.params || null };
    try { page = await openApp(browser, o); }
    catch (e1) {
      try { page = await openApp(browser, o); }
      catch (e2) { total++; failed++; console.log(`\n✗ ${s.name}  — 앱을 열지 못함: ${e2.message.split('\n')[0]}`); return; }
    }
    const [T, rows] = makeT();
    let err = null;
    try { await s.run(page, T); } catch (e) { err = e; }
    await page.context().close();   // 문맥째 닫는다(openApp 이 탭마다 문맥을 만든다)
    const bad = rows.filter(r => !r.pass).length + (err ? 1 : 0);
    total += rows.length + (err ? 1 : 0); failed += bad;
    console.log(`\n${bad ? '✗' : '✓'} ${s.name}  (${rows.length - rows.filter(r => !r.pass).length}/${rows.length})${process.env.TIMING ? `  ${((Date.now() - t0) / 1000).toFixed(0)}s` : ''}`);
    rows.forEach(r => { if (!r.pass) console.log(`    ✗ ${r.msg}`); });
    if (process.env.VERBOSE) rows.forEach(r => { if (r.pass) console.log(`    ✓ ${r.msg}`); });
    if (err) console.log(`    ✗ 예외: ${err.message}`);
    // 관리 29 — 가끔 실패하던 검사(tests/flaky.md)가 다시 실패하면 알려 준다(고친 것이 모자랐는지 보게)
    if (bad && FLAKY.some(f => f.startsWith(s.name) || s.name.startsWith(f.split(' — ')[0]))) console.log('    ↳ tests/flaky.md 에 있는 검사 — 다시 났으면 그 줄 \'다시 났나\' 칸에 적는다');
    TIMES.push({ name: s.name, sec: (Date.now() - t0) / 1000, bad });
  };
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(jobs, picked.length || 1) }, async () => {
    while (next < picked.length) await runOne(picked[next++]);
  }));
} finally {
  await browser.close();
}

// 관리 30 — 오래 걸린 묶음(TIMING=1 이면 늘 · 아니면 2분 넘는 것만) · TIMING_OUT=파일 이면 {이름: 초} 로 남긴다(tools/update-timings.mjs 가 읽는다)
{
  const slow = TIMES.slice().sort((a, b) => b.sec - a.sec), SLOW_S = 120;
  const show = process.env.TIMING ? slow.slice(0, 10) : slow.filter(x => x.sec > SLOW_S);
  if (show.length) console.log(`\n오래 걸린 묶음 — ${show.map(x => `${x.name} ${Math.round(x.sec)}초${x.sec > SLOW_S ? '(2분 넘음 — 나누거나 기다림을 줄인다)' : ''}`).join(' · ')}`);
  if (process.env.TIMING_OUT) { try { fs.writeFileSync(process.env.TIMING_OUT, JSON.stringify(Object.fromEntries(slow.map(x => [x.name, Math.round(x.sec)])), null, 1) + '\n'); } catch (e) { console.log(`TIMING_OUT 을 쓰지 못함: ${e.message}`); } }
  if (process.env.GITHUB_STEP_SUMMARY && slow.length) {
    try { fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### 오래 걸린 묶음(${process.env.SHARD || '전부'})\n${slow.slice(0, 10).map(x => `- ${x.name} — ${Math.round(x.sec)}초${x.bad ? ' ✗' : ''}`).join('\n')}\n`); } catch (e) { /* 그만 */ }
  }
}
if (process.env.TIMING) console.log(`바깥 요청 — 디스크에서 ${netStats.hit} · 새로 받음 ${netStats.got} · 브라우저로 넘김 ${netStats.miss} · 막음 ${netStats.block}`);
console.log(`\n${failed ? '실패' : '통과'}: ${total - failed}/${total}`);
process.exit(failed ? 1 : 0);
