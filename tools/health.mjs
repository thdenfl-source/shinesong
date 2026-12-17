#!/usr/bin/env node
// 관리 16 — 월간 건강검진. 저장소 · CI · 자료 · 라이브러리 상태를 한 장(마크다운)으로 모은다.
//   node tools/health.mjs                 → 화면에 표(마크다운)
//   node tools/health.mjs --md out.md     → 파일로(.github/workflows/health.yml 이 매달 1일 이슈로 올린다)
//   --offline                              → 망을 쓰는 것(gh · npm 조회)은 건너뛴다
//   빨강(✗)이 하나라도 있으면 맨 위 요약에 적는다 — 이 도구 자체는 늘 0 으로 끝난다(보고서이지 검사가 아니다 · 검사는 npm run check · CI)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, execSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), OFFLINE = args.includes('--offline');
const mdOut = args.includes('--md') ? args[args.indexOf('--md') + 1] : null;
const REPO = process.env.REPO || 'thdenfl-source/shinesong';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const KB = n => (n / 1024).toFixed(0) + 'KB';
const out = [], bad = [], warn = [];
const sec = t => out.push('', `## ${t}`, '');
const sh = cmd => { try { return { ok: true, txt: execSync(cmd, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 32 << 20 }) }; } catch (e) { return { ok: false, txt: (e.stdout || '') + (e.stderr || '') }; } };
const gh = p => JSON.parse(execFileSync('gh', ['api', p], { encoding: 'utf8', maxBuffer: 32 << 20 }));
const today = new Date(), ymd = today.toISOString().slice(0, 10);

// ① 정적 점검 — package.json 'check' 를 하나씩 돌려 결과 줄을 모은다
sec('정적 점검(npm run check)');
out.push('| 점검 | 결과 | 요약 |', '|---|---|---|');
for (const cmd of JSON.parse(rd('package.json')).scripts.check.split('&&').map(s => s.trim())) {
  const r = sh(cmd), name = cmd.replace(/^node /, '');
  const lines = r.txt.split('\n').map(l => l.trim()).filter(l => /^[✓✗!]|상한|개 —|— /.test(l)).slice(0, 3);
  const w = lines.some(l => l.startsWith('! '));   // '! …' 는 경고 줄('!important' 는 아니다)
  if (!r.ok) bad.push(`정적 점검 ${name}`); else if (w) warn.push(`${name}: ${lines.find(l => l.startsWith('! ')).slice(2)}`);
  out.push(`| \`${name}\` | ${r.ok ? (w ? '⚠' : '✓') : '✗'} | ${(lines.join(' · ') || (r.ok ? '통과' : r.txt.trim().split('\n').slice(-1)[0])).replace(/\|/g, '/').slice(0, 220)} |`);
}

// ② 파일 크기 — 상한(120KB)에 가까운 것
sec('큰 파일(js — 상한 120KB)');
const CAP = 120 * 1024;
const js = fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js')).map(f => ({ f, n: fs.statSync(path.join(ROOT, 'js', f)).size })).sort((a, b) => b.n - a.n);
out.push('| 파일 | 크기 | 상한 대비 |', '|---|---|---|');
for (const x of js.slice(0, 6)) { const p = Math.round(x.n / CAP * 100); if (p >= 90) warn.push(`js/${x.f} 가 상한의 ${p}% — 미리 나눈다`); out.push(`| js/${x.f} | ${KB(x.n)} | ${p}%${p >= 90 ? ' ⚠' : ''} |`); }
const dirKB = d => { let s = 0; const walk = p => { for (const e of fs.readdirSync(p, { withFileTypes: true })) { const q = path.join(p, e.name); if (e.isDirectory()) walk(q); else s += fs.statSync(q).size; } }; if (fs.existsSync(path.join(ROOT, d))) walk(path.join(ROOT, d)); return s; };
out.push('', `앱 코드 js/ ${KB(dirKB('js'))}(파일 ${js.length}개) · 소리 sounds/ ${KB(dirKB('sounds'))} · 라이브러리 vendor/ ${KB(dirKB('vendor'))}`);

// ③ 검사 — 묶음 수 · 시간표에 없는 묶음 · 지켜보는 불안정 검사
sec('검사');
let names = [];
try {
  const dir = path.join(ROOT, 'tests', 'cases');
  const mods = await Promise.all(fs.readdirSync(dir).filter(f => f.endsWith('.mjs')).map(f => import(pathToFileURL(path.join(dir, f)).href)));
  names = mods.flatMap(m => m.suites ? m.suites : [m]).map(s => s.name).filter(Boolean);
} catch (e) { out.push(`(검사 목록을 읽지 못했다 — ${e.message})`); }
const tim = JSON.parse(rd('tests/timings.json'));
const noTime = names.filter(n => !(n in tim) && !['스모크', '액션 위임'].includes(n));
const total = Object.values(tim).reduce((s, v) => s + v, 0);
out.push(`- 검사 묶음 ${names.length}개 · 시간표 합 ${Math.round(total / 60)}분(혼자 돌릴 때 · CI 는 조각으로 나눈다)`);
out.push(`- 시간표에 없는 묶음 ${noTime.length}개${noTime.length ? ' — ' + noTime.slice(0, 8).join(' · ') + (noTime.length > 8 ? ' …' : '') : ''}`);
if (noTime.length > 5) warn.push(`시간표에 없는 묶음 ${noTime.length}개 — node tools/update-timings.mjs --ci`);
const flaky = rd('tests/flaky.md').split('\n').filter(l => l.startsWith('| ') && !l.startsWith('| 검사 |') && !l.startsWith('|---'));
const watch = flaky.filter(l => (l.split('|')[5] || '').includes('지켜봄'));
out.push(`- 불안정 검사 기록 ${flaky.length}건 · 지켜보는 것 ${watch.length}건${watch.length ? ' — ' + watch.map(l => l.split('|')[1].trim().slice(0, 40)).join(' · ') : ''}`);

// ④ 항공 자료 — 확인일
sec('항공 자료(js/data/aip-meta.js)');
const meta = [...rd('js/data/aip-meta.js').matchAll(/file:\s*'([^']+)'[^\n]*?checked:\s*'([^']*)'([^\n]*)/g)].map(m => ({ f: m[1], c: m[2], pub: /aip:\s*false/.test(m[3]) }));
const old = meta.filter(m => !m.pub && (!m.c || (today - new Date(m.c)) / 864e5 > 180));   // 공개 자료(aip:false)는 뺀다
out.push(`- 자료 파일 ${meta.length}개(공개 자료 ${meta.filter(m => m.pub).length}개는 AIRAC 점검 대상 아님) · AIP 와 맞춰 본 날이 없거나 180일 넘은 것 ${old.length}개${old.length ? ' — ' + old.map(m => `${m.f}(${m.c || '기록 없음'})`).join(' · ') : ''}`);
out.push('- AIRAC 개정이 나오면 바뀐 자료를 고치고 `amdt` · `checked` 를 적는다(⚙ 설정 → 항공 자료 에서 보인다)');

// ⑤ 라이브러리 — 새 판 · 취약점(망)
sec('외부 라이브러리(vendor/vendor.json)');
if (OFFLINE) out.push('(망 없이 — 건너뜀)');
else { const r = sh('node tools/check-vendor.mjs --online --md --strict'); out.push(r.txt.trim() || '(조회 결과 없음)'); if (!r.ok) bad.push('외부 라이브러리 — 막지 않은 high · critical 취약점(또는 조회 실패)'); }

// ⑥ CI · 배포 — 최근 결과(gh)
sec('CI · 배포(최근)');
if (OFFLINE) out.push('(망 없이 — 건너뜀)');
else {
  try {
    out.push('| 워크플로 | 최근 | 성공 / 전체 | 마지막 |', '|---|---|---|---|');
    for (const [file, label, q] of [['ci.yml', 'CI(main)', 'branch=main&event=push&'], ['deploy.yml', '배포', ''], ['live.yml', '실제 사이트 점검', ''], ['slow.yml', '느린 환경 · Safari', ''], ['sync-fs.yml', 'Flightsimulator 복사', '']]) {
      const runs = gh(`repos/${REPO}/actions/workflows/${file}/runs?${q}per_page=10`).workflow_runs.filter(r => r.status === 'completed');
      const okN = runs.filter(r => r.conclusion === 'success').length, last = runs[0];
      if (last && last.conclusion !== 'success') {
        if (file !== 'slow.yml') bad.push(`${label} 마지막 실행 ${last.conclusion}`);
        else {
          // 한 실행에 '느린 환경' 여덟 조각과 'Safari 스모크' 가 함께 돈다 — 어느 쪽이 깨졌는지 갈라 적는다
          // (예전에는 느린 환경 한 조각만 깨져도 'Safari 마지막 실행 failure' 로 읽혔다)
          let jobs = [];
          try { jobs = gh(`repos/${REPO}/actions/runs/${last.id}/jobs?per_page=30`).jobs || []; } catch (e) { /* 아래에서 통째로 적는다 */ }
          const badJ = jobs.filter(j => j.conclusion && !['success', 'skipped'].includes(j.conclusion));
          const saf = badJ.filter(j => /Safari|WebKit/i.test(j.name)), slow = badJ.filter(j => !/Safari|WebKit/i.test(j.name));
          if (!jobs.length) warn.push(`${label} 마지막 실행 ${last.conclusion}`);
          if (slow.length) warn.push(`느린 환경 마지막 실행 — ${slow.map(j => j.name).join(' · ')} ${slow[0].conclusion}`);
          if (saf.length) warn.push(`Safari 마지막 실행 ${saf[0].conclusion}`);
        }
      }
      out.push(`| ${label} | ${runs.map(r => r.conclusion === 'success' ? '🟢' : r.conclusion === 'cancelled' ? '⚪' : '🔴').join('')} | ${okN} / ${runs.length} | ${last ? `[${last.conclusion}](${last.html_url}) ${last.created_at.slice(0, 10)}` : '—'} |`);
    }
  } catch (e) { out.push(`(CI 를 읽지 못했다 — ${e.message.split('\n')[0]})`); }
}

// ⑦ 저장소 정리 — 다 머지된 브랜치 · 오래된 배포 태그(tools/prune-refs.mjs)
sec('저장소 정리(tools/prune-refs.mjs)');
if (OFFLINE) out.push('(망 없이 — 건너뜀)');
else {
  try {
    const { plan } = await import(pathToFileURL(path.join(ROOT, 'tools', 'prune-refs.mjs')).href);
    const p = plan();
    out.push(`- 다 머지된 브랜치 ${p.branches.drop.length}개${p.branches.drop.length ? ' — ' + p.branches.drop.map(b => b.name).join(' · ') : ''} · 남는 브랜치 ${p.branches.keep.length}개`);
    out.push(`- 배포 태그 ${p.tags.total}개 · 정리 대상 ${p.tags.drop.length}개(최근 14일 모두 · 90일까지 날마다 · 그 앞은 달마다 마지막 것만 남긴다)`);
  } catch (e) { out.push(`(읽지 못했다 — ${e.message.split('\n')[0]})`); }
}

const head = [`# 월간 건강검진 ${ymd}`, '',
  bad.length ? `**✗ 손볼 것 ${bad.length}** — ${bad.join(' · ')}` : '**✓ 막힌 것 없음**',
  warn.length ? `\n**⚠ 살펴볼 것 ${warn.length}** — ${warn.join(' · ')}` : '',
  '', '_tools/health.mjs 가 만들었다 · 손으로: `node tools/health.mjs` · 정리는 Actions → 월간 건강검진 → Run workflow(정리 켬)_'];
const md = [...head, ...out, ''].join('\n');
if (mdOut) { fs.writeFileSync(mdOut, md); console.log(`${mdOut} — 손볼 것 ${bad.length} · 살펴볼 것 ${warn.length}`); } else console.log(md);
