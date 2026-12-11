#!/usr/bin/env node
// shinesong → Flightsimulator 복사 — 두 저장소는 같은 앱 파일이다(CLAUDE.md '두 저장소는 같은 코드다').
//   node tools/sync-fs.mjs ../flightsimulator           → 다른 파일만 복사 · shinesong 에 없는 파일은 지운다
//   node tools/sync-fs.mjs ../flightsimulator --dry     → 무엇이 바뀔지만 보인다
//   node tools/sync-fs.mjs ../flightsimulator --verify  → 복사하지 않고 같은지만 본다(다르면 1 로 끝난다)
// 복사한 뒤에도 늘 다시 견줘 본다 — 하나라도 다르면 1 로 끝난다.
// shinesong 쪽은 git 이 아는 파일만 옮긴다(손으로 만든 임시 파일 · 검사 찌꺼기가 넘어가지 않게).
// 그 저장소 것을 그대로 두는 것: .git · .github · .nojekyll · .gitignore · CLAUDE.md · node_modules · package-lock.json
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { HASH_RE } from './content-hash.mjs';
const SRC = process.cwd(), DST = path.resolve(process.argv[2] || '../flightsimulator'), VERIFY = process.argv.includes('--verify'), DRY = VERIFY || process.argv.includes('--dry');
const KEEP = new Set(['.git', '.github', '.nojekyll', '.gitignore', 'CLAUDE.md', 'node_modules', 'package-lock.json']);
if (!fs.existsSync(path.join(DST, '.git'))) { console.error('대상이 git 저장소가 아닙니다: ' + DST); process.exit(1); }
const walk = (root, rel = '') => fs.readdirSync(path.join(root, rel), { withFileTypes: true }).flatMap(d => {
  const r = path.join(rel, d.name);
  if (!rel && KEEP.has(d.name)) return [];
  return d.isDirectory() ? walk(root, r) : [r];
});
// sw.js · index.html 은 자동 복사(sync-fs.yml)가 캐시 번호에 꼬리(.sN)를 붙이고 파일마다 지문을 적는다(tools/stamp-cache.mjs —
//   sw.js HASH · 스크립트 꼬리표 ?v=<지문> · <meta name="app-ver">) — --verify 는 그것을 떼고 견준다
const _unstamp = t => t.replace(/(vfr-flight-v\d+)\.[0-9A-Za-z-]+'/, "$1'").replace(HASH_RE, 'const HASH = #;')
  .replace(/\?v=[0-9A-Za-z.-]+"/g, '?v=#"').replace(/<meta name="app-ver" content="[^"]*">\n?/, '');
const same = (a, b) => {
  try {
    const x = fs.readFileSync(a), y = fs.readFileSync(b);
    if (x.equals(y)) return true;
    return VERIFY && /(^|\/)(sw\.js|index\.html|remote\.html)$/.test(a) && !a.includes('/js/') && _unstamp(x.toString()) === _unstamp(y.toString());
  } catch (e) { return false; }
};
// shinesong 쪽 목록 — git 이 아는 파일(지운 것은 빼고) · git 이 없으면 폴더를 훑는다
let src;
try {
  const ls = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: SRC }).toString().split('\0').filter(Boolean);
  src = ls.filter(r => !KEEP.has(r.split('/')[0]) && fs.existsSync(path.join(SRC, r)));
} catch (e) { src = walk(SRC); }
const srcSet = new Set(src);
let copied = 0, deleted = 0;
for (const r of src) {
  const a = path.join(SRC, r), b = path.join(DST, r);
  if (same(a, b)) continue;
  copied++; console.log('  복사 ' + r);
  if (!DRY) { fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(a, b); }
}
for (const r of walk(DST)) if (!srcSet.has(r)) { deleted++; console.log('  지움 ' + r); if (!DRY) fs.unlinkSync(path.join(DST, r)); }
console.log(`${VERIFY ? '(검증) 다른 파일 ' : DRY ? '(미리보기) 복사 ' : '복사 '}${copied} · ${VERIFY ? '남는 파일 ' : '지움 '}${deleted} → ${DST}`);
if (VERIFY) process.exit(copied + deleted ? 1 : 0);
if (!DRY) {
  // 다시 견줘 본다 — 복사가 덜 됐거나 지워지지 않은 파일이 있으면 알린다
  const bad = src.filter(r => !same(path.join(SRC, r), path.join(DST, r)));
  const extra = walk(DST).filter(r => !srcSet.has(r));
  if (bad.length || extra.length) { console.error(`✗ 복사 뒤에도 다르다 — 다른 ${bad.length} · 남은 ${extra.length}`, bad.concat(extra).slice(0, 10)); process.exit(1); }
  console.log(`✓ 검증 — 파일 ${src.length}개가 같다`);
}
