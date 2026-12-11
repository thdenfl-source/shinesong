#!/usr/bin/env node
// index.html 이 바뀐 PR 인데 sw.js 의 캐시 버전이 그대로면 경고한다.
// 버전을 안 올리면 서비스워커가 옛 파일을 계속 내주어 "고쳤는데 반영이 안 된다"가 된다.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { hashPlan, hashApply } from '../tools/content-hash.mjs';

const base = process.argv[2];
if (!base) { console.log('기준 커밋이 없어 건너뜁니다.'); process.exit(0); }

const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
let changed = '';
try { changed = git('diff', '--name-only', base, 'HEAD'); }
catch (e) { console.log('diff 실패 — 건너뜁니다:', e.message); process.exit(0); }

const files = changed.split('\n').filter(Boolean);
if (!files.includes('index.html') && !files.includes('remote.html') && !files.some(f => f.startsWith('js/'))) {
  console.log('앱 파일 변경 없음 — 확인 불필요.'); process.exit(0);
}

const ver = s => (s.match(/const CACHE\s*=\s*'([^']+)'/) || [])[1];
const now = ver(fs.readFileSync('sw.js', 'utf8'));
let before = null;
try { before = ver(git('show', `${base}:sw.js`)); } catch (e) { /* 새 파일 */ }

// --auto — 배포가 번호에 꼬리를 붙인다(.github/workflows/deploy.yml · tools/stamp-cache.mjs) → 올리지 않아도 된다
const AUTO = process.argv.includes('--auto');
if (before && now === before && AUTO) console.log(`캐시 번호 ${now} 그대로 — 배포할 때 꼬리가 붙습니다(--auto)`);
else if (before && now === before) {
  console.error(`✗ 앱 파일이 바뀌었는데 sw.js 캐시 버전이 그대로입니다 (${now}).\n` +
                `  sw.js 의 CACHE 값을 올려 주세요 — 안 올리면 사용자에게 갱신이 가지 않습니다.`);
  process.exit(1);
}
// index.html 의 앱 스크립트 꼬리표(?v=)는 그 파일의 내용 지문(sw.js HASH — 관리 1 · tools/content-hash.mjs)이어야 한다 —
// 배포 직후 새 index.html 이 옛 JS(브라우저 캐시)와 섞이면 버튼이 옛 함수를 불러 아무 일도 없다(3D FCP 버튼이 그랬다).
// 파일을 고치면 지문이 바뀌어 주소도 바뀐다 · 꼬리표가 없는 것도 다르다고 본다 · 판 번호는 <meta name="app-ver"> 가 CACHE 와 같아야 한다.
{
  const ver = (fs.readFileSync('sw.js', 'utf8').match(/const CACHE\s*=\s*'vfr-flight-v([^']+)'/) || [])[1];
  let stale = [];
  try { stale = hashApply('.', hashPlan('.', ver), false); } catch (e) { stale = [e.message]; }
  if (stale.length) {
    console.error(`✗ 파일 내용 지문(sw.js HASH · 스크립트 꼬리표 ?v= · app-ver ${ver})이 지금 파일과 다릅니다 — ${stale.join(' · ')}\n` +
                  `  node tools/gen-core.mjs(지문만) 또는 node tools/bump-cache.mjs(번호까지) 로 다시 적어 주세요.`);
    process.exit(1);
  }
}
console.log(`✓ 캐시 버전 ${before || '(신규)'} → ${now}`);
