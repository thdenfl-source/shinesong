// 기능 10 — 공역 · 항로 자료 안쪽 대조(AIP ENR 원문 대조 전에 자료끼리 맞는지)
//   항로(enr-routes.js): 경유점마다 좌표가 있는가(VOR · ENR 픽스 · 터미널 픽스) · 한 구간이 터무니없이 길지 않은가 · 같은 점이 잇달아 겹치지 않는가
//   공역(airspace.js): id 가 겹치지 않는가 · 다각형이 셋 이상의 점 · 한반도 둘레 안 · 원은 반지름이 있는가
//   node tools/check-airdata.mjs [--json]  — 어긋남이 있으면 1 로 끝난다(npm run check)
//   ⚙ 설정 → 항공 자료 의 '자료끼리 대조' 줄이 이 결과(airdataCheck 와 같은 셈 — js/data/aip-meta.js)
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const root = new URL('../', import.meta.url);
const ctx = vm.createContext({});
for (const f of ['enr-vors.js', 'ifr-fixes.js', 'terminal-fixes.js', 'enr-routes.js', 'airspace.js', 'aip-meta.js'])
  vm.runInContext(readFileSync(new URL(`js/data/${f}`, root), 'utf8'), ctx, { filename: f });
const r = vm.runInContext('airdataCheck()', ctx);
if (process.argv.includes('--json')) { console.log(JSON.stringify(r, null, 1)); process.exit(r.bad.length ? 1 : 0); }
const head = `항로 ${r.routes}개 · 경유점 ${r.wps}곳 · 공역 ${r.zones}개`;
if (!r.bad.length) { console.log(`✓ 공역 · 항로 자료끼리 대조 — ${head} · 어긋남 없음`); process.exit(0); }
console.log(`✗ 공역 · 항로 자료끼리 대조 — ${head} · 어긋남 ${r.bad.length}`);
r.bad.forEach(b => console.log('  ' + b));
process.exit(1);
