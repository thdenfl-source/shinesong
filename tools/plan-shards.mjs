#!/usr/bin/env node
// 단순화 29 — CI 회귀 검사를 몇 조각으로 나눌지 정한다(.github/workflows/ci.yml 'plan' 작업).
//   node tools/plan-shards.mjs <pick 파일>   → GitHub 출력 꼴(n=… · shards=[…] · pick<<…)을 내보낸다
//   pick 파일은 tools/pick-tests.mjs 가 쓴 것(묶음 이름 줄마다 · 또는 ALL).
//   조각 수 = 고른 묶음의 예상 시간(tests/timings.json · 없으면 20초) ÷ 200초(1 ~ 12)
//   — 예전에는 묶음 몇 개만 골라도 늘 12 조각을 띄워 조각마다 준비(30초 안팎)만 하다 끝났다
//   스모크 · 액션 위임은 '필수' 작업이 두 판으로 이미 돌리므로 셈에서 뺀다(ci.yml SKIP_SUITES 와 같은 목록)
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = ['스모크', '액션 위임'];
const PER = 200, MAX = 12;
const file = process.argv[2];
//   파일이 없으면 전부(ALL) · 파일이 비었으면 고른 검사가 없다(문서만 고친 PR — run.mjs 도 아무것도 돌리지 않는다)
const lines = (fs.existsSync(file || '') ? fs.readFileSync(file, 'utf8') : 'ALL').split('\n').map(x => x.trim()).filter(Boolean);
const all = lines.includes('ALL');
let names;
if (all) {
  const dir = path.join(ROOT, 'tests', 'cases');
  names = [];
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.mjs'))) {
    const m = await import(pathToFileURL(path.join(dir, f)).href);
    names.push(...(m.suites ? m.suites.map(s => s.name) : [m.name]));
  }
} else names = lines;
names = names.filter(n => n && !SKIP.includes(n));
let tim = {}; try { tim = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'timings.json'), 'utf8')); } catch (e) { tim = {}; }
const est = names.reduce((a, n) => a + (Number.isFinite(tim[n]) ? tim[n] : 20), 0);
const n = Math.max(1, Math.min(MAX, names.length, Math.ceil(est / PER)));
const out = [
  `n=${n}`,
  `shards=${JSON.stringify(Array.from({ length: n }, (_, i) => i + 1))}`,
  `skip=${SKIP.join(',')}`,
  'pick<<PICK_END', ...(all ? ['ALL'] : lines), 'PICK_END',
];
console.log(out.join('\n'));
console.error(`묶음 ${names.length}개 · 예상 ${Math.round(est)}초 → ${n} 조각`);
