// 기능 10 — 공역 · 항로 자료 안쪽 대조(AIP ENR 원문 대조 전에 자료끼리 맞는지)
//   항로(enr-routes.js): 경유점마다 좌표가 있는가(VOR · ENR 픽스 · 터미널 픽스) · 한 구간이 터무니없이 길지 않은가 · 같은 점이 잇달아 겹치지 않는가
//   공역(airspace.js): id 가 겹치지 않는가 · 다각형이 셋 이상의 점 · 한반도 둘레 안 · 원은 반지름이 있는가
//   node tools/check-airdata.mjs [--json]  — 어긋남이 있으면 1 로 끝난다(npm run check)
//   ⚙ 설정 → 항공 자료 의 '자료끼리 대조' 줄이 이 결과(airdataCheck 와 같은 셈 — js/data/aip-meta.js)
//   + 이번 AIRAC 주기에 확인 안 된 AIP 자료를 노란 경고로(실패시키지 않는다 — 개선 17)
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const root = new URL('../', import.meta.url);
const ctx = vm.createContext({});
for (const f of ['enr-vors.js', 'ifr-fixes.js', 'terminal-fixes.js', 'enr-routes.js', 'airspace.js', 'aip-meta.js'])
  vm.runInContext(readFileSync(new URL(`js/data/${f}`, root), 'utf8'), ctx, { filename: f });
const r = vm.runInContext('airdataCheck()', ctx);

// 개선 17 — AIRAC 주기 알림을 CI 에도: 이번 주기에 AIP 와 맞춰 보지 않은 자료(aip-meta.js checked 가 없거나 지난 주기)를
//   노란 경고(GitHub Actions ::warning — 실패시키지 않는다)로 띄운다 · 셈은 앱(61-admin.js airacAt · aipMetaOld)과 같다(28일 주기 · 2024-01-25 기준)
const REF0 = Date.UTC(2024, 0, 25), CYC_MS = 28 * 864e5;
const cyc = t => Math.floor((t - REF0) / CYC_MS);
const airacId = n => { const eff = REF0 + n * CYC_MS, y = new Date(eff).getUTCFullYear(), n0 = Math.ceil((Date.UTC(y, 0, 1) - REF0) / CYC_MS);
  return String(y % 100).padStart(2, '0') + String(n - n0 + 1).padStart(2, '0'); };
const now = cyc(Date.now());
const old = vm.runInContext('AIP_META', ctx).filter(m => m.aip !== false)
  .map(m => ({ m, n: m.checked ? cyc(Date.parse(m.checked + 'T00:00:00Z')) : null }))
  .filter(x => x.n == null || x.n < now);
const oldTxt = old.map(x => `${x.m.file}(${x.n == null ? '확인일 없음' : `${now - x.n}주기 지남`})`).join(' · ');
if (!process.argv.includes('--json')) {
  if (old.length) {
    console.log(`⚠ AIRAC ${airacId(now)} — 이번 주기에 AIP 와 맞춰 보지 않은 자료 ${old.length}개: ${oldTxt}`);
    if (process.env.GITHUB_ACTIONS) console.log(`::warning title=AIRAC ${airacId(now)} 항공 자료 확인::이번 주기에 AIP 와 맞춰 보지 않은 자료 ${old.length}개 — ${oldTxt} (js/data/aip-meta.js checked · 실패는 아님)`);
  } else console.log(`✓ AIRAC ${airacId(now)} — AIP 자료 모두 이번 주기에 확인됨`);
}
if (process.argv.includes('--json')) { console.log(JSON.stringify(r, null, 1)); process.exit(r.bad.length ? 1 : 0); }
const head = `항로 ${r.routes}개 · 경유점 ${r.wps}곳 · 공역 ${r.zones}개`;
if (!r.bad.length) { console.log(`✓ 공역 · 항로 자료끼리 대조 — ${head} · 어긋남 없음`); process.exit(0); }
console.log(`✗ 공역 · 항로 자료끼리 대조 — ${head} · 어긋남 ${r.bad.length}`);
r.bad.forEach(b => console.log('  ' + b));
process.exit(1);
