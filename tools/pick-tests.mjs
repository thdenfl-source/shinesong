// 효율 16 — 바뀐 파일과 관련된 검사 묶음만 고른다(PR 에서 · main 에 들어간 뒤에는 전부 돈다).
//   node tools/pick-tests.mjs <기준 커밋> [출력 파일]   → 고른 묶음 이름(줄마다) 또는 ALL
//   고르는 법:
//   · 여러 곳에 두루 걸치는 파일(index.html · sw.js · 상태 · 수학 · PFD · 시뮬 · CDU 본체 · 00-* · vendor · 검사 도구)이 바뀌면 ALL
//   · 그 밖의 js/ 파일이 바뀌면 — 그 파일이 정의한 전역 이름(function · const · let)이나 파일 이름을 쓰는 검사 파일을 고른다
//   · tests/cases/X.mjs 가 바뀌면 그 파일의 묶음
//   · 늘 함께: 스모크 · 액션 위임 · 효율 20가지
//   · 고른 것이 전체의 60% 를 넘으면 ALL(나눠 돌리는 편이 낫다)
//   손으로(관리 5 — 고친 파일 → 돌릴 검사):
//   node tools/pick-tests.mjs --local          → origin/main 에서 갈라진 뒤 바뀐 것 + 아직 커밋 안 한 것 + 새 파일로 고른다
//   node tools/pick-tests.mjs --local --why    → 묶음마다 왜 골랐는지(어느 파일 · 어느 이름 때문인지)
//   node tools/pick-tests.mjs --local --run    → 고른 묶음을 바로 돌린다(EDITION · JOBS 는 그대로 넘긴다)
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { execSync, spawnSync } from 'node:child_process';

const flags = new Set(process.argv.slice(2).filter(a => a.startsWith('--')));
const pos = process.argv.slice(2).filter(a => !a.startsWith('--'));
const LOCAL = flags.has('--local') || flags.has('--run'), WHY = flags.has('--why'), RUN = flags.has('--run');
const base = pos[0] || 'origin/main', out = pos[1];
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const sh = c => execSync(c, { cwd: ROOT, encoding: 'utf8' });
const lines = x => x.split('\n').map(v => v.trim()).filter(Boolean);
let changed = [];
if (LOCAL) {
  // 갈라진 곳(merge-base)에서 지금 작업 폴더까지 — 커밋한 것 · 안 한 것 · 아직 git 에 없는 새 파일
  try {
    const mb = sh(`git merge-base ${base} HEAD`).trim();
    changed = [...new Set([...lines(sh(`git diff --name-only ${mb}`)), ...lines(sh('git ls-files --others --exclude-standard'))])];
  } catch (e) { changed = null; }
} else {
  try { changed = lines(sh(`git diff --name-only ${base}...HEAD`)); }
  catch (e) { try { changed = lines(sh(`git diff --name-only ${base} HEAD`)); } catch (e2) { changed = null; } }
}
// 단순화 28 — 캐시 번호(sw.js vfr-flight-vNNN · <meta name="app-ver">) · 파일 지문(sw.js HASH 줄 · index.html/remote.html 의 ?v=<지문> — 관리 1)만
//   바뀐 화면 파일은 바뀐 것으로 치지 않는다(번호 · 지문은 고친 파일을 따라 바뀔 뿐 — 검사할 코드는 그대로다 · 고친 파일 자체로 고른다)
const VER_ONLY = new Set(['index.html', 'sw.js', 'remote.html']);
const verStrip = l => l.replace(/\?v=(?:[0-9a-f]{12}|\d+(?:\.[0-9A-Za-z-]+)?)/g, '?v=#').replace(/vfr-flight-v\d+(?:\.[0-9A-Za-z-]+)?/g, 'vfr-flight-v#')
  .replace(/(<meta name="app-ver" content=")[^"]*"/, '$1#"').replace(/^(\s*"\.\/[^"]+": )"[0-9a-f]{12}"/, '$1"#"');
function versionOnly(f) {
  if (!VER_ONLY.has(f)) return false;
  let d;
  try { d = LOCAL ? sh(`git diff -U0 ${sh(`git merge-base ${base} HEAD`).trim()} -- ${f}`) : sh(`git diff -U0 ${base}...HEAD -- ${f}`); }
  catch (e) { return false; }
  const rows = d.split('\n').filter(l => /^[-+]/.test(l) && !/^(---|\+\+\+) /.test(l));
  if (!rows.length) return false;
  const minus = rows.filter(l => l[0] === '-').map(l => verStrip(l.slice(1))).sort();
  const plus = rows.filter(l => l[0] === '+').map(l => verStrip(l.slice(1))).sort();
  return minus.length === plus.length && minus.every((l, i) => l === plus[i]);
}
let verOnly = [];
if (changed) { verOnly = changed.filter(versionOnly); changed = changed.filter(f => !verOnly.includes(f)); }
const why = new Map();   // 묶음 파일 → 까닭
const because = (c, r) => { if (!why.has(c)) why.set(c, []); if (why.get(c).length < 3) why.get(c).push(r); };
const finish = list => {
  if (out) fs.writeFileSync(out, list + '\n');
  if (process.env.GITHUB_STEP_SUMMARY) {      // CI — 무엇을 왜 골랐는지 작업 요약에 남긴다(관리 28)
    const rows = list === 'ALL' ? [`전부(ALL) — ${allWhy || '고른 것이 많다'}`] : [...why].map(([c, r]) => `\`${c}\` ← ${r.join(' · ')}`);
    try { fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### 돌릴 검사 고르기\n바뀐 파일 ${changed ? changed.length : '?'}개${verOnly.length ? ` (캐시 번호만 바뀐 ${verOnly.join(' · ')} 는 뺐다)` : ''}\n\n${rows.map(r => '- ' + r).join('\n')}\n`); } catch (e) { /* 그만 */ }
  }
  if (WHY) { if (list === 'ALL') console.log(`ALL — ${allWhy}`); else for (const [c, r] of why) console.log(`${c}  ← ${r.join(' · ')}`); }
  else console.log(list);
  if (RUN) {
    const names = list === 'ALL' ? [] : lines(list);
    if (list !== 'ALL' && !names.length) { console.log('고른 검사가 없습니다'); process.exit(0); }
    console.log(`\n→ node tests/run.mjs ${list === 'ALL' ? '(전부)' : names.map(n => `'${n}'`).join(' ')}`);
    const r = spawnSync(process.execPath, [path.join(ROOT, 'tests', 'run.mjs'), ...names], { cwd: ROOT, stdio: 'inherit', env: process.env });
    process.exit(r.status == null ? 1 : r.status);
  }
};
let allWhy = '';
const write = s => finish(s);
if (!changed) { allWhy = 'git 으로 바뀐 파일을 알 수 없다'; write('ALL'); process.exit(0); }

const BROAD = [/^index\.html$/, /^sw\.js$/, /^package(-lock)?\.json$/, /^vendor\//, /^tests\/lib\//, /^tests\/run\.mjs$/,
  /^js\/00-/, /^js\/01b?-state/, /^js\/02-math\.js$/, /^js\/03b?-pfd/, /^js\/07[ab]?-/, /^js\/09-cdu\.js$/, /^js\/data\//];
{ const b = changed.find(f => BROAD.some(r => r.test(f))); if (b) { allWhy = `${b} 는 여러 곳에 두루 걸친다`; write('ALL'); if (!RUN) process.exit(0); } }

const casesDir = path.join(ROOT, 'tests', 'cases');
const caseFiles = fs.readdirSync(casesDir).filter(f => f.endsWith('.mjs'));
const caseSrc = Object.fromEntries(caseFiles.map(f => [f, fs.readFileSync(path.join(casesDir, f), 'utf8')]));
// 검사 파일 → 묶음 이름(export const name · suites 의 name)
// 검사 파일을 읽어 들여(node 모듈만 쓴다 — 브라우저 없이) export name · suites[].name 을 그대로 쓴다
//   (글자로 'name:' 을 찾으면 검사 안의 자료(함정 이름 등)까지 묶음 이름으로 잘못 잡았다)
const NAMES = {};
for (const f of caseFiles) {
  try { const m = await import(pathToFileURL(path.join(casesDir, f)).href); NAMES[f] = m.suites ? m.suites.map(x => x.name) : [m.name].filter(Boolean); }
  catch (e) { NAMES[f] = [...caseSrc[f].matchAll(/export const name\s*=\s*['`]([^'`]+)['`]/g)].map(x => x[1]); }
}
const suiteNames = f => NAMES[f] || [];
const pick = new Set();
for (const f of changed) {
  if (f.startsWith('tests/cases/') && caseSrc[path.basename(f)]) { pick.add(path.basename(f)); because(path.basename(f), '검사 파일을 고침'); continue; }
  if (!/^js\/.+\.js$/.test(f) || !fs.existsSync(path.join(ROOT, f))) continue;
  const src = fs.readFileSync(path.join(ROOT, f), 'utf8'), base0 = path.basename(f);
  const names = new Set([...src.matchAll(/^(?:async\s+)?(?:function\s+|const\s+|let\s+)([A-Za-z_$][\w$]{3,})/gm)].map(m => m[1]));
  for (const c of caseFiles) {
    const s = caseSrc[c];
    if (s.includes(base0)) { pick.add(c); because(c, `${base0} 이름`); continue; }
    for (const n of names) { if (new RegExp(`(?<![\\w$])${n.replace(/\$/g, '\\$')}(?![\\w$])`).test(s)) { pick.add(c); because(c, `${base0} 의 ${n}`); break; } }
  }
}
for (const c of ['smoke.mjs', 'actions.mjs', 'effic.mjs']) if (caseSrc[c]) { pick.add(c); because(c, '늘 함께'); }
if (pick.size > caseFiles.length * 0.6) { allWhy = `고른 것 ${pick.size}개가 전체 ${caseFiles.length}개의 60% 넘음`; write('ALL'); process.exit(0); }
// 묶음 이름으로 — why 도 묶음 이름으로 옮긴다
for (const c of [...why.keys()]) { const r = why.get(c); why.delete(c); for (const n of suiteNames(c)) why.set(n, r); }
write([...pick].flatMap(suiteNames).join('\n'));
