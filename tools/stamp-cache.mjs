#!/usr/bin/env node
// 관리 11 — 배포할 때 캐시 번호에 꼬리를 붙인다(손으로 올리지 않아도 배포마다 새 번호가 된다).
//   node tools/stamp-cache.mjs <폴더> <꼬리>     예) node tools/stamp-cache.mjs "$RUNNER_TEMP/site" 57
//   sw.js     const CACHE = 'vfr-flight-v859'  → 'vfr-flight-v859.57'
//   index.html js/…js?v=859"                   → js/…js?v=859.57"
// 저장소 파일은 그대로 두고 배포본(.github/workflows/deploy.yml) · Flightsimulator 복사본(sync-fs.yml)에만 쓴다.
// 꼬리가 이미 붙어 있으면 바꾼다(같은 폴더에 두 번 돌려도 된다).
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2], tail = String(process.argv[3] || '').trim();
if (!dir || !/^[0-9A-Za-z-]{1,40}$/.test(tail)) { console.error('쓰는 법: node tools/stamp-cache.mjs <폴더> <꼬리(숫자 · 영문 · -)>'); process.exit(2); }
const swF = path.join(dir, 'sw.js'), ixF = path.join(dir, 'index.html');
const sw = fs.readFileSync(swF, 'utf8'), ix = fs.readFileSync(ixF, 'utf8');
const m = sw.match(/const CACHE\s*=\s*'vfr-flight-v(\d+)(?:\.[0-9A-Za-z-]+)?'/);
if (!m) { console.error('sw.js 에서 CACHE 를 찾지 못했습니다'); process.exit(1); }
const num = m[1], stamp = `${num}.${tail}`;
const sw2 = sw.replace(m[0], `const CACHE = 'vfr-flight-v${stamp}'`);
let n = 0;
const ix2 = ix.replace(/(<script src="js\/[^"?]+\.js)\?v=\d+(?:\.[0-9A-Za-z-]+)?"/g, (s, a) => { n++; return `${a}?v=${stamp}"`; });
if (!n) { console.error('index.html 에서 ?v= 꼬리표를 찾지 못했습니다'); process.exit(1); }
fs.writeFileSync(swF, sw2); fs.writeFileSync(ixF, ix2);
// 📱 휴대 기기 화면(remote.html)도 같은 번호로
const rvF = path.join(dir, 'remote.html');
if (fs.existsSync(rvF)) fs.writeFileSync(rvF, fs.readFileSync(rvF, 'utf8').replace(/(<script src="js\/[^"?]+\.js)\?v=\d+(?:\.[0-9A-Za-z-]+)?"/g, (s, a) => `${a}?v=${stamp}"`));
console.log(`캐시 번호 ${num} → ${stamp} (sw.js · index.html 스크립트 ${n}개)`);
