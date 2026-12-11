#!/usr/bin/env node
// 최적화 27 — 검사의 고정 대기(page.waitForTimeout)는 더 늘리지 않는다(상한 · 래칫 · CI · npm run check)
//   고정 대기는 빠른 기계에서는 시간을 버리고, 바쁜 CI 에서는 모자라 가끔 실패한다 — 새 검사는 조건 대기를 쓴다:
//     page.waitForFunction(조건) · __mapsIdle()(3D 지도) · appStarted(page)(도움말 닫기 · tests/lib/env.mjs)
//     · ticks(page, ms)(앱 박자 — 간격 ms 이하 작업이 한 번 더 돈 뒤) · frames(page, n)(그림 n 박자 — 창 크기를 바꾼 뒤)
//   남은 것은 깜빡임 · 누르고 있기 · 소리 · 타이머처럼 '시간 자체'를 재는 곳이 많다. 줄였으면 아래 숫자도 내린다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAX = 68;    // 2026-12 — 184 → 167(openApp · '시작하기' 다시 누르기 29곳을 조건 대기로) → 164(C-5000 PUSH ON 깜빡임을 그릴 때마다 적어 잰다) → 87(4 고정 대기 줄이기 — 앱 박자 ticks · 그림 박자 frames(lib/env.mjs) · 그렇게 될 때까지) → 76(27 — 스모크 · 환경 탭 · 지도 끌기의 창 크기 · 화면 바꿈 뒤 대기를 그림 박자 · 상태 확인으로) → 75(단순화 1 — 기종별 화면 검사의 0.5초를 배치 되살리기 · 함수 감싸기가 끝난 것으로) → 68(관리 11 — UPPER · NPX 창 · 출발 공항 창을 뜨고 닫힌 것으로)
const rows = [];
for (const dir of ['tests/cases', 'tests/lib']) {
  for (const f of fs.readdirSync(path.join(ROOT, dir))) {
    if (!/\.m?js$/.test(f)) continue;
    const n = (fs.readFileSync(path.join(ROOT, dir, f), 'utf8').match(/\.waitForTimeout\(/g) || []).length;
    if (n) rows.push([`${dir}/${f}`, n]);
  }
}
const total = rows.reduce((s, r) => s + r[1], 0);
rows.sort((a, b) => b[1] - a[1]);
if (total > MAX) {
  console.error(`✗ 검사 고정 대기(waitForTimeout) ${total}곳 — 상한 ${MAX}곳을 넘었다(조건 대기를 쓴다 · 많은 파일: ${rows.slice(0, 5).map(r => `${r[0]} ${r[1]}`).join(' · ')})`);
  process.exit(1);
}
console.log(`✓ 검사 고정 대기 ${total}곳 (상한 ${MAX}${total < MAX ? ' — 줄었으면 MAX 도 내린다' : ''})`);
