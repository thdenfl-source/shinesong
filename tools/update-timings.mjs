#!/usr/bin/env node
// 검사 시간표(tests/timings.json) 고치기 — CI 조각 나누기(tests/run.mjs SHARD)가 이 표로 조각마다 시간을 고르게 맞춘다.
//   TIMING=1 node tests/run.mjs > out.txt   (또는 CI 회귀 검사 로그를 받아서)
//   node tools/update-timings.mjs out.txt [다른 로그 …]      → 이름마다 초를 적는다(있던 값은 새 값으로)
//   TIMING_OUT=t.json node tests/run.mjs 로 남긴 JSON({이름: 초})도 읽는다(관리 30)
//   node tools/update-timings.mjs --ci [CI 실행 번호]   → main 의 마지막 CI(전체 회귀 검사) 조각 로그를 gh 로 받아 고친다(30 검사 시간 단축)
//     전체 실행 로그이므로 거기 없는 이름(지운 · 이름 바꾼 검사)은 표에서 뺀다
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const F = path.join(ROOT, 'tests', 'timings.json');
const tab = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : {};
let n = 0;
let files = process.argv.slice(2), prune = false;
if (files[0] === '--ci') {
  const gh = (...a) => execFileSync('gh', ['api', ...a], { encoding: 'utf8', maxBuffer: 64 << 20 });
  const repo = JSON.parse(gh('repos/{owner}/{repo}')).full_name;
  let run = files[1];
  if (!run) run = gh(`repos/${repo}/actions/workflows/ci.yml/runs?branch=main&event=push&status=success&per_page=1`, '--jq', '.workflow_runs[0].id').trim();
  if (!run) { console.error('main 의 성공한 CI 실행을 찾지 못했다'); process.exit(1); }
  const jobs = gh(`repos/${repo}/actions/runs/${run}/jobs?per_page=50`, '--jq', '.jobs[] | select(.name | test("회귀 검사")) | .id').split('\n').filter(Boolean);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'timings-'));
  files = jobs.map(j => { const f = path.join(dir, `${j}.txt`); fs.writeFileSync(f, gh(`repos/${repo}/actions/jobs/${j}/logs`)); return f; });
  console.log(`CI 실행 ${run} — 회귀 검사 조각 ${files.length}개 로그`);
  prune = true;
}
const seen = new Set();
for (const f of files) {
  const txt = fs.readFileSync(f, 'utf8');
  if (/^\s*\{/.test(txt)) { try { for (const [k, v] of Object.entries(JSON.parse(txt))) if (Number.isFinite(v)) { tab[k] = v; n++; } continue; } catch (e) { /* 글로 읽는다 */ } }
  for (const line of txt.split('\n')) {
    const m = line.match(/[✓✗] (.+?)  \(\d+\/\d+\)  (\d+)s\s*$/);
    if (m) { tab[m[1]] = +m[2]; seen.add(m[1]); n++; }
  }
}
if (prune && seen.size) for (const k of Object.keys(tab)) if (!seen.has(k)) { delete tab[k]; console.log(`  뺌(전체 실행에 없음): ${k}`); }
const out = Object.fromEntries(Object.entries(tab).sort((a, b) => b[1] - a[1]));
fs.writeFileSync(F, JSON.stringify(out, null, 1) + '\n');
console.log(`시간표 ${n}줄 읽음 → ${Object.keys(out).length}개 · 합 ${Object.values(out).reduce((a, b) => a + b, 0)}초`);
