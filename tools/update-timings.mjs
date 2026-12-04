#!/usr/bin/env node
// 검사 시간표(tests/timings.json) 고치기 — CI 조각 나누기(tests/run.mjs SHARD)가 이 표로 조각마다 시간을 고르게 맞춘다.
//   TIMING=1 node tests/run.mjs > out.txt   (또는 CI 회귀 검사 로그를 받아서)
//   node tools/update-timings.mjs out.txt [다른 로그 …]      → 이름마다 초를 적는다(있던 값은 새 값으로)
//   TIMING_OUT=t.json node tests/run.mjs 로 남긴 JSON({이름: 초})도 읽는다(관리 30)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const F = path.join(ROOT, 'tests', 'timings.json');
const tab = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : {};
let n = 0;
for (const f of process.argv.slice(2)) {
  const txt = fs.readFileSync(f, 'utf8');
  if (/^\s*\{/.test(txt)) { try { for (const [k, v] of Object.entries(JSON.parse(txt))) if (Number.isFinite(v)) { tab[k] = v; n++; } continue; } catch (e) { /* 글로 읽는다 */ } }
  for (const line of txt.split('\n')) {
    const m = line.match(/[✓✗] (.+?)  \(\d+\/\d+\)  (\d+)s\s*$/);
    if (m) { tab[m[1]] = +m[2]; n++; }
  }
}
const out = Object.fromEntries(Object.entries(tab).sort((a, b) => b[1] - a[1]));
fs.writeFileSync(F, JSON.stringify(out, null, 1) + '\n');
console.log(`시간표 ${n}줄 읽음 → ${Object.keys(out).length}개 · 합 ${Object.values(out).reduce((a, b) => a + b, 0)}초`);
