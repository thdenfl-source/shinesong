// 효율 16 — 바뀐 파일과 관련된 검사 묶음만 고른다(PR 에서 · main 에 들어간 뒤에는 전부 돈다).
//   node tools/pick-tests.mjs <기준 커밋> [출력 파일]   → 고른 묶음 이름(줄마다) 또는 ALL
//   고르는 법:
//   · 여러 곳에 두루 걸치는 파일(index.html · sw.js · 상태 · 수학 · PFD · 시뮬 · CDU 본체 · 00-* · vendor · 검사 도구)이 바뀌면 ALL
//   · 그 밖의 js/ 파일이 바뀌면 — 그 파일이 정의한 전역 이름(function · const · let)이나 파일 이름을 쓰는 검사 파일을 고른다
//   · tests/cases/X.mjs 가 바뀌면 그 파일의 묶음
//   · 늘 함께: 스모크 · 액션 위임 · 효율 20가지
//   · 고른 것이 전체의 60% 를 넘으면 ALL(나눠 돌리는 편이 낫다)
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const base = process.argv[2] || 'origin/main', out = process.argv[3];
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const sh = c => execSync(c, { cwd: ROOT, encoding: 'utf8' });
let changed = [];
try { changed = sh(`git diff --name-only ${base}...HEAD`).split('\n').filter(Boolean); }
catch (e) { try { changed = sh(`git diff --name-only ${base} HEAD`).split('\n').filter(Boolean); } catch (e2) { changed = null; } }
const write = s => { if (out) fs.writeFileSync(out, s + '\n'); console.log(s); };
if (!changed) { write('ALL'); process.exit(0); }

const BROAD = [/^index\.html$/, /^sw\.js$/, /^package(-lock)?\.json$/, /^vendor\//, /^tests\/lib\//, /^tests\/run\.mjs$/,
  /^js\/00-/, /^js\/01-state\.js$/, /^js\/02-math\.js$/, /^js\/03b?-pfd/, /^js\/07[ab]?-/, /^js\/09-cdu\.js$/, /^js\/data\//];
if (changed.some(f => BROAD.some(r => r.test(f)))) { write('ALL'); process.exit(0); }

const casesDir = path.join(ROOT, 'tests', 'cases');
const caseFiles = fs.readdirSync(casesDir).filter(f => f.endsWith('.mjs'));
const caseSrc = Object.fromEntries(caseFiles.map(f => [f, fs.readFileSync(path.join(casesDir, f), 'utf8')]));
// 검사 파일 → 묶음 이름(export const name · suites 의 name)
const suiteNames = f => [...caseSrc[f].matchAll(/(?:export const name|name:)\s*=?\s*['`]([^'`]+)['`]/g)].map(m => m[1]);
const pick = new Set();
for (const f of changed) {
  if (f.startsWith('tests/cases/') && caseSrc[path.basename(f)]) { pick.add(path.basename(f)); continue; }
  if (!/^js\/.+\.js$/.test(f) || !fs.existsSync(path.join(ROOT, f))) continue;
  const src = fs.readFileSync(path.join(ROOT, f), 'utf8'), base0 = path.basename(f);
  const names = new Set([...src.matchAll(/^(?:async\s+)?(?:function\s+|const\s+|let\s+)([A-Za-z_$][\w$]{3,})/gm)].map(m => m[1]));
  for (const c of caseFiles) {
    const s = caseSrc[c];
    if (s.includes(base0)) { pick.add(c); continue; }
    for (const n of names) { if (new RegExp(`(?<![\\w$])${n.replace(/\$/g, '\\$')}(?![\\w$])`).test(s)) { pick.add(c); break; } }
  }
}
for (const c of ['smoke.mjs', 'actions.mjs', 'effic.mjs']) if (caseSrc[c]) pick.add(c);
if (pick.size > caseFiles.length * 0.6) { write('ALL'); process.exit(0); }
write([...pick].flatMap(suiteNames).join('\n'));
