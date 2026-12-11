#!/usr/bin/env node
// 관리 6 — 외부 라이브러리(vendor/) 점검. 목록은 vendor/vendor.json 하나.
//   node tools/check-vendor.mjs            저장소 안에서만 본다(npm run check · CI) — 망 없이 돈다
//     · vendor/ 의 .js · .css · 그림이 모두 목록에 있나 · 목록의 파일이 있나 · 내용(sha256)이 목록과 같나
//       (파일을 바꾸고 판 번호를 안 고치면 여기서 걸린다 — 판을 올렸으면 version · license 를 고친 뒤 --write)
//     · 라이선스 파일이 있나 · 막아 둔 취약점의 조치가 코드에 그대로 있나(아래 FIX)
//   node tools/check-vendor.mjs --online   npm 에서 새 판 · 알려진 취약점을 조회해 표로 보인다(월간 건강검진 · 손으로)
//     --strict 를 더하면 막지 않은 high · critical 취약점이 있을 때 실패한다 · --md 는 표를 마크다운으로
//   node tools/check-vendor.mjs --write    목록의 해시를 지금 파일로 다시 적는다(판을 올린 뒤)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const VD = path.join(ROOT, 'vendor');
const LIST = path.join(VD, 'vendor.json');
const arg = new Set(process.argv.slice(2));
const man = JSON.parse(fs.readFileSync(LIST, 'utf8'));
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(VD, f))).digest('hex').slice(0, 16);

// 막아 둔 취약점 — 조치가 코드에서 빠지면 점검이 실패한다
const jsFiles = () => fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js')).map(f => path.join(ROOT, 'js', f));
const FIX = {
  // pdf.js CVE-2024-4367 — getDocument 를 부르는 곳마다 isEvalSupported: false
  isEvalSupported(srcs = jsFiles().map(f => [path.basename(f), fs.readFileSync(f, 'utf8')])) {
    const bad = [];
    for (const [f, src] of srcs) {
      src.split('\n').forEach((l, i) => { if (/getDocument\(/.test(l) && !/isEvalSupported\s*:\s*false/.test(l)) bad.push(`${f}:${i + 1} ${l.trim().slice(0, 70)}`); });   // 한 줄에 함께 쓴다
    }
    return bad;
  },
};

if (arg.has('--selftest')) {   // 조치 확인 규칙이 제대로 잡나(검사 '관리 B')
  const miss = FIX.isEvalSupported([['a.js', 'x = pdfjsLib.getDocument({ data: buf }).promise;']]).length;
  const ok = FIX.isEvalSupported([['b.js', 'x = pdfjsLib.getDocument({ data: await b.arrayBuffer(), isEvalSupported: false }).promise;']]).length;
  console.log(miss === 1 && ok === 0 ? '✓ selftest — 빠진 줄 1 · 있는 줄 0' : `✗ selftest — 빠진 줄 ${miss} · 있는 줄 ${ok}`);
  process.exit(miss === 1 && ok === 0 ? 0 : 1);
}
if (arg.has('--write')) {
  for (const L of man.libs) for (const f of Object.keys(L.files)) L.files[f] = sha(f);
  fs.writeFileSync(LIST, JSON.stringify(man, null, 2) + '\n');
  console.log(`vendor/vendor.json 해시를 다시 적었다 — 라이브러리 ${man.libs.length}개`);
  process.exit(0);
}

const err = [];
const listed = new Set();
for (const L of man.libs) {
  if (!L.npm || !L.version) err.push(`이름 · 판이 없는 줄: ${JSON.stringify(L).slice(0, 80)}`);
  if (!L.license || !fs.existsSync(path.join(VD, L.license))) err.push(`${L.npm}: 라이선스 파일이 없다(${L.license})`);
  else if (!L.license.includes(L.version)) err.push(`${L.npm}: 라이선스 파일 이름(${L.license})의 판이 ${L.version} 와 다르다`);
  for (const [f, h] of Object.entries(L.files)) {
    listed.add(f);
    if (!fs.existsSync(path.join(VD, f))) { err.push(`${L.npm}: ${f} 가 없다`); continue; }
    if (sha(f) !== h) err.push(`${L.npm} ${L.version}: ${f} 내용이 목록과 다르다 — 판을 올렸으면 vendor.json 의 version · license 를 고치고 node tools/check-vendor.mjs --write`);
  }
  for (const [id, how] of Object.entries(L.mitigated || {})) {
    if (!FIX[how]) { err.push(`${L.npm}: ${id} 조치 '${how}' 를 점검할 방법이 없다(tools/check-vendor.mjs FIX)`); continue; }
    for (const b of FIX[how]()) err.push(`${L.npm} ${id}: 조치(${how})가 빠졌다 — ${b}`);
  }
}
const walk = d => fs.readdirSync(path.join(VD, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? (e.name === 'licenses' ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)]);
for (const f of walk('').map(f => f.split(path.sep).join('/'))) {
  if (/^(README\.md|vendor\.json)$/.test(f)) continue;
  if (!listed.has(f)) err.push(`vendor/${f} 가 vendor/vendor.json 목록에 없다(어느 라이브러리의 몇 판인지 적는다)`);
}

if (!arg.has('--online')) {
  if (err.length) { console.log(`✗ vendor 점검 ${err.length}건`); err.forEach(e => console.log('  · ' + e)); process.exit(1); }
  console.log(`✓ vendor 라이브러리 ${man.libs.length}개 — 파일 ${listed.size}개 해시 · 라이선스 · 보안 조치 확인`);
  process.exit(0);
}

// ── --online — npm 새 판 · 알려진 취약점(GitHub 보안 권고 · npm 대량 조회) ──
const reg = 'https://registry.npmjs.org';
const get = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`${u} ${r.status}`); return r.json(); };
const body = Object.fromEntries(man.libs.map(L => [L.npm, [L.version]]));
let adv = {};
try {
  const r = await fetch(`${reg}/-/npm/v1/security/advisories/bulk`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
  adv = r.ok ? await r.json() : {};
  if (!r.ok) err.push(`취약점 조회 실패 ${r.status}`);
} catch (e) { err.push('취약점 조회 실패 — ' + e.message); }
const rows = [];
let open = 0;
for (const L of man.libs) {
  let latest = '?', sameMajor = '?';
  try {
    const j = await get(`${reg}/${encodeURIComponent(L.npm)}`);
    latest = j['dist-tags'].latest;
    const maj = L.version.split('.')[0];
    sameMajor = Object.keys(j.versions).filter(v => v.split('.')[0] === maj && /^\d+\.\d+\.\d+$/.test(v)).sort((a, b) => a.split('.').map(Number).reduce((s, x, i) => s || x - b.split('.').map(Number)[i], 0)).pop() || L.version;
  } catch (e) { err.push(`${L.npm} 판 조회 실패 — ${e.message}`); }
  const list = (adv[L.npm] || []).map(a => {
    const id = (a.url || '').split('/').pop();
    const fixed = L.mitigated && L.mitigated[id];
    if (!fixed && /high|critical/.test(a.severity)) open++;
    return `${fixed ? '🛡' : a.severity === 'critical' || a.severity === 'high' ? '🔴' : '🟡'} ${a.severity} ${id}${fixed ? ' (막음: ' + fixed + ')' : ''}`;
  });
  rows.push([L.npm, L.version, sameMajor === L.version ? '최신' : sameMajor, latest === L.version ? '' : latest, list.join(' · ') || '없음']);
}
const head = ['라이브러리', '지금 판', '같은 큰 판 최신', '가장 새 판', '알려진 취약점'];
if (arg.has('--md')) {
  console.log(`| ${head.join(' | ')} |\n|${head.map(() => '---').join('|')}|`);
  rows.forEach(r => console.log(`| ${r.join(' | ')} |`));
} else rows.forEach(r => console.log(r.map((c, i) => String(c).padEnd([18, 10, 12, 10, 0][i])).join(' ')));
if (err.length) { console.log(`\n점검 ${err.length}건`); err.forEach(e => console.log('  · ' + e)); }
console.log(open ? `\n🔴 막지 않은 high · critical 취약점 ${open}건 — 판을 올리거나 조치를 더한다` : '\n✓ 막지 않은 high · critical 취약점 없음');
if (arg.has('--strict') && (open || err.length)) process.exit(1);
