// 파일 크기 상한(2026-12 큰 파일 나누기 22) — js/ 아래 앱 파일이 너무 커지면 멈춘다(CI · npm run check)
//   한 파일이 커지면 읽기 · 고치기 · 검사 고르기(tools/pick-tests.mjs)가 무거워진다 — 넘으면 조각으로 나눈다
//   (나누는 법: 앞 조각 바로 뒤에 읽게 index.html 에 넣고 node tools/gen-core.mjs(sw.js CORE) · 34-infra.js 진단 이름표에 이름을 붙인다 ·
//    앞 조각이 읽히는 동안 뒤 조각 이름을 부르지 않는다)
//   js/data(항공 자료) · vendor 는 세지 않는다. 늘 큰 파일은 아래 LIMIT_KB 에 따로 적는다(줄이면 숫자도 내린다)
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const MAX_KB = 120;
const LIMIT_KB = {};   // 예외 없음 — 09b-cdu-screens.js 도 09g-cdu-cl-ctl.js 로 덜어 120KB 아래가 됐다(최적화 26)
const bad = [], rows = [];
for (const f of fs.readdirSync(path.join(ROOT, 'js'))) {
  if (!f.endsWith('.js')) continue;
  const kb = fs.statSync(path.join(ROOT, 'js', f)).size / 1024, lim = LIMIT_KB[f] || MAX_KB;
  rows.push([f, kb]);
  if (kb > lim) bad.push(`${f} ${kb.toFixed(0)}KB > ${lim}KB`);
}
rows.sort((a, b) => b[1] - a[1]);
if (bad.length) { console.error('✗ 파일이 너무 큽니다 — 조각으로 나누십시오:\n  ' + bad.join('\n  ')); process.exit(1); }
console.log(`✓ 파일 크기 — js ${rows.length}개 모두 ${MAX_KB}KB 아래(따로 적은 것 ${Object.keys(LIMIT_KB).length}개) · 가장 큰 것 ${rows.slice(0, 3).map(r => `${r[0]} ${r[1].toFixed(0)}KB`).join(' · ')}`);
