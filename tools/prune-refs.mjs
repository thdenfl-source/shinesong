#!/usr/bin/env node
// 관리 15 — 다 머지된 브랜치 · 오래된 배포 태그 정리(gh api — 사용자 토큰)
//   node tools/prune-refs.mjs            → 지울 것 목록만(아무것도 지우지 않는다 · 월간 건강검진 tools/health.mjs 도 이것을 본다)
//   node tools/prune-refs.mjs --apply    → 지운다 — 지운 것마다 '이름 커밋' 을 찍는다(되살리기: 아래 RESTORE 줄을 그대로 돌린다)
//   브랜치: main 보다 앞선 커밋이 없고(ahead 0 — 내용이 모두 main 에 있다) 열린 PR 이 없는 것 · main 과 KEEP_BRANCH 는 두지 않고 남긴다
//   배포 태그(deploy-YYYYMMDD-rN · 번호는 실행 번호라 지워도 겹치지 않는다 · 되돌리기 docs/OPERATIONS.md):
//     최근 KEEP_DAYS(14)일은 모두 · 그 앞 90일은 날마다 마지막 것 · 더 앞은 달마다 마지막 것만 남긴다(하루 10번 넘게 배포해도 되돌릴 자리가 남게)
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const REPO = process.env.REPO || 'thdenfl-source/shinesong';
const KEEP_DAYS = +(process.env.KEEP_DAYS || 14);
const KEEP_BRANCH = new Set(['main', 'gh-pages', ...(process.env.KEEP_BRANCH || '').split(',').filter(Boolean)]);
const APPLY = process.argv.includes('--apply'), JSON_OUT = process.argv.includes('--json');
const gh = (...a) => execFileSync('gh', ['api', ...a], { encoding: 'utf8', maxBuffer: 64 << 20 });
const ghJson = (...a) => JSON.parse(gh(...a));

export function pickTags(names, today = new Date(), keepDays = KEEP_DAYS) {
  const day0 = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const rows = names.map(n => { const m = n.match(/^deploy-(\d{4})(\d{2})(\d{2})-r(\d+)$/); return m && { n, day: m[1] + m[2] + m[3], r: +m[4], age: (day0 - Date.UTC(+m[1], m[2] - 1, +m[3])) / 864e5 }; })
    .filter(Boolean).sort((a, b) => b.r - a.r);   // 새것부터(실행 번호)
  const last = new Map();   // 묶음(날 · 달)마다 마지막(번호가 가장 큰) 것
  for (const t of rows) { const k = t.age <= 90 ? t.day : t.day.slice(0, 6); if (!last.has(k)) last.set(k, t.n); }
  const keepSet = new Set([...rows.filter(t => t.age <= keepDays).map(t => t.n), ...last.values()]);
  return { keep: rows.filter(t => keepSet.has(t.n)).map(t => t.n), drop: rows.filter(t => !keepSet.has(t.n)).map(t => t.n) };
}

export function plan() {
  const branches = JSON.parse(execFileSync('gh', ['api', '--paginate', '--slurp', `repos/${REPO}/branches?per_page=100`], { encoding: 'utf8', maxBuffer: 64 << 20 })).flat();
  const open = new Set(JSON.parse(execFileSync('gh', ['api', '--paginate', '--slurp', `repos/${REPO}/pulls?state=open&per_page=100`], { encoding: 'utf8', maxBuffer: 64 << 20 })).flat().map(p => p.head.ref));
  const dropB = [], keepB = [];
  for (const b of branches) {
    if (KEEP_BRANCH.has(b.name) || open.has(b.name) || b.protected) { keepB.push(b.name); continue; }
    const c = ghJson(`repos/${REPO}/compare/main...${b.commit.sha}`);
    if (c.ahead_by === 0) dropB.push({ name: b.name, sha: b.commit.sha, behind: c.behind_by });
    else keepB.push(`${b.name}(main 에 없는 커밋 ${c.ahead_by}개)`);
  }
  const refs = ghJson(`repos/${REPO}/git/matching-refs/tags/deploy-`);
  const sha = new Map(refs.map(r => [r.ref.replace('refs/tags/', ''), r.object.sha]));
  const t = pickTags([...sha.keys()]);
  return { branches: { drop: dropB, keep: keepB }, tags: { total: sha.size, keep: t.keep, drop: t.drop.map(n => ({ name: n, sha: sha.get(n) })) } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const p = plan();
  if (JSON_OUT) { console.log(JSON.stringify(p, null, 1)); process.exit(0); }
  console.log(`${APPLY ? '지운다' : '지울 것(미리 보기 — --apply 로 지운다)'} — ${REPO}`);
  console.log(`브랜치 ${p.branches.drop.length}개 지움 · ${p.branches.keep.length}개 둠(${p.branches.keep.join(' · ')})`);
  for (const b of p.branches.drop) console.log(`  - ${b.name}  ${b.sha.slice(0, 7)} (main 보다 ${b.behind}커밋 뒤 · 내용은 모두 main 에)`);
  console.log(`배포 태그 ${p.tags.total}개 중 ${p.tags.drop.length}개 지움 · ${p.tags.keep.length}개 둠(최근 ${KEEP_DAYS}일 모두 · 90일까지 날마다 · 그 앞은 달마다 마지막 것)`);
  if (p.tags.drop.length) console.log(`  - ${p.tags.drop.map(t => t.name).join(' · ')}`);
  if (APPLY) {
    const done = [];
    for (const b of p.branches.drop) { gh('-X', 'DELETE', `repos/${REPO}/git/refs/heads/${b.name}`); done.push(['heads/' + b.name, b.sha]); }
    for (const t of p.tags.drop) { gh('-X', 'DELETE', `repos/${REPO}/git/refs/tags/${t.name}`); done.push(['tags/' + t.name, t.sha]); }
    console.log(`\n지웠다 ${done.length}개 — 되살리기(RESTORE):`);
    for (const [ref, s] of done) console.log(`  gh api repos/${REPO}/git/refs -f ref=refs/${ref} -f sha=${s}`);
  }
}
